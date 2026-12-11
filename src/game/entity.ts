import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  DoorBlockQuery,
  ENTITY_SPAWN_GRID,
  EXIT_GRID,
  findPathAStar,
  gridToWorld,
  hasLineOfSight,
  isWallTile,
  PATROL_WAYPOINTS,
  TILE_SIZE,
  worldToGrid,
} from './map';
import { DifficultyConfig, EntityAIState, GridPoint } from './types';

export interface SoundEvent {
  x: number;
  z: number;
  radius: number;
  priority: number; // bottle=10, fuse/power=9, gasp=8, door=6, sprint=5, walk=3
  kind: 'bottle' | 'fuse' | 'power' | 'gasp' | 'door' | 'sprint' | 'walk';
}

export interface EntityUpdateContext {
  dt: number;
  elapsed: number;
  playerX: number;
  playerZ: number;
  playerHiding: boolean;
  playerLockerId: string | null;
  playerLockerFrontPos: { x: number; z: number } | null;
  playerHoldingBreath: boolean;
  playerFlashlightOn: boolean;
  playerCrouching: boolean;
  playerBreathExhausted: boolean;
  fusesInstalled: number;
  powerActivated: boolean;
  config: DifficultyConfig;
  doorQuery: DoorBlockQuery;
  onOpenDoor: (gx: number, gz: number) => void;
  onFootstep: (x: number, z: number, isChase: boolean) => void;
  onChaseStart: () => void;
  onAttackPlayer: (fromLocker: boolean) => void;
  onToast?: (msg: string, tone: 'neutral' | 'warn' | 'danger') => void;
}

export class HorrorEntity {
  public readonly root: THREE.Group;
  private readonly torsoPivot: THREE.Group;
  private readonly headPivot: THREE.Group;
  private readonly jawMesh: THREE.Mesh;
  private readonly leftArm: THREE.Group;
  private readonly rightArm: THREE.Group;
  private readonly leftForearm: THREE.Group;
  private readonly rightForearm: THREE.Group;
  private readonly leftLeg: THREE.Group;
  private readonly rightLeg: THREE.Group;
  private readonly eyeMat: THREE.MeshBasicMaterial;
  private readonly auraLight: THREE.PointLight;
  private readonly wisps: { mesh: THREE.Mesh; phase: number; radius: number; speed: number; y: number }[] = [];

  // Rigged 3D GLB entity model & skeletal animation mixer (Scope 1)
  private mixer: THREE.AnimationMixer | null = null;
  private animActions = new Map<string, THREE.AnimationAction>();
  private activeAnimName = '';
  private glbLoaded = false;
  private lastTitleTime = 0;

  // Position & yaw
  public x = 0;
  public z = 0;
  public yaw = 0;

  // AI State Machine
  public state: EntityAIState = 'patrol';
  public detectionMeter = 0; // 0..1
  public canSeePlayer = false;
  public currentPriority = 0;

  private path: GridPoint[] = [];
  private pathRecalcTimer = 0;
  private targetWorld: { x: number; z: number } | null = null;
  private lastKnownPlayerPos: { x: number; z: number } | null = null;
  private knownLockerId: string | null = null;
  private knownLockerPos: { x: number; z: number } | null = null;

  private searchTimer = 0;
  private searchSubPoints = 0;
  private loseSightTimer = 0;
  private recoilTimer = 0;
  private doorBashTimer = 0;
  private doorBashTile: GridPoint | null = null;
  private directorTimer = 18;
  private breathAlertCooldown = 0;
  private stuckTimer = 0;
  private lastProgressX = 0;
  private lastProgressZ = 0;

  // Waypoint recency tracking (timestamp of last visit)
  private waypointVisitedAt: number[] = PATROL_WAYPOINTS.map(() => -999);
  private currentWaypointIdx = 0;

  // Animation timers
  private walkPhase = 0;
  private stepAccum = 0;
  // Co-op client: pose received from host
  private netTx = 0;
  private netTz = 0;
  private netTyaw = 0;
  private netInit = false;
  private twitchTimer = 1.5;
  private twitchRoll = 0;
  private twitchYaw = 0;

  // For tracking direct locker entry witness
  private prevPlayerHiding = false;

  constructor(fabricTex: THREE.Texture) {
    this.root = new THREE.Group();

    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xa7a399,
      roughness: 0.78,
      metalness: 0.06,
    });
    const darkFleshMat = new THREE.MeshStandardMaterial({
      color: 0x241d1c,
      roughness: 0.85,
      metalness: 0.08,
    });
    const gownMat = new THREE.MeshStandardMaterial({
      map: fabricTex,
      color: 0x5c665f,
      roughness: 0.94,
      side: THREE.DoubleSide,
    });
    const boneMat = new THREE.MeshStandardMaterial({
      color: 0xbcb6a6,
      roughness: 0.72,
    });
    this.eyeMat = new THREE.MeshBasicMaterial({ color: 0xffe4b8 });

    // Legs (tall & gaunt)
    this.leftLeg = this.makeLeg(skinMat, darkFleshMat);
    this.leftLeg.position.set(-0.16, 1.02, 0);
    this.rightLeg = this.makeLeg(skinMat, darkFleshMat);
    this.rightLeg.position.set(0.16, 1.02, 0);
    this.root.add(this.leftLeg, this.rightLeg);

    // Pelvis / tattered skirt base
    const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.28, 8), gownMat);
    pelvis.position.y = 1.02;
    this.root.add(pelvis);

    // Tattered trailing patient gown strips
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.62 + (i % 2) * 0.16), gownMat);
      strip.position.set(Math.sin(ang) * 0.24, 0.64, Math.cos(ang) * 0.24);
      strip.rotation.y = ang;
      strip.rotation.x = 0.08;
      this.root.add(strip);
    }

    // Torso pivot (hunched forward!)
    this.torsoPivot = new THREE.Group();
    this.torsoPivot.position.set(0, 1.12, 0);
    this.root.add(this.torsoPivot);

    const lowerTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.42, 8), darkFleshMat);
    lowerTorso.position.y = 0.2;
    this.torsoPivot.add(lowerTorso);

    const upperChest = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.19, 0.46, 9), gownMat);
    upperChest.position.set(0, 0.56, 0.04);
    upperChest.scale.set(1.12, 1, 0.72);
    this.torsoPivot.add(upperChest);

    // Subtle protruding curved ribs across chest front
    for (let r = 0; r < 4; r++) {
      const rib = new THREE.Mesh(
        new THREE.TorusGeometry(0.18 - r * 0.014, 0.016, 5, 10, Math.PI * 0.9),
        boneMat
      );
      rib.position.set(0, 0.66 - r * 0.095, 0.11);
      rib.rotation.x = Math.PI * 0.5 + 0.18;
      rib.rotation.z = Math.PI * 0.05;
      this.torsoPivot.add(rib);
    }

    // Protruding spinal nodules on back
    for (let s = 0; s < 5; s++) {
      const sp = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 5), boneMat);
      sp.position.set(0, 0.26 + s * 0.12, -0.14 - Math.sin(s * 0.5) * 0.05);
      this.torsoPivot.add(sp);
    }

    // Gaunt elongated neck + head pivot
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.24, 7), skinMat);
    neck.position.set(0, 0.86, 0.1);
    neck.rotation.x = 0.32;
    this.torsoPivot.add(neck);

    this.headPivot = new THREE.Group();
    this.headPivot.position.set(0, 0.98, 0.17);
    this.torsoPivot.add(this.headPivot);

    // Elongated pale skull
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.185, 12, 12), skinMat);
    skull.scale.set(0.84, 1.24, 0.96);
    skull.position.y = 0.12;
    this.headPivot.add(skull);

    // Cheekbone shadows / sunken eye sockets
    const socketGeo = new THREE.SphereGeometry(0.048, 8, 8);
    const leftSocket = new THREE.Mesh(socketGeo, darkFleshMat);
    leftSocket.scale.set(1.1, 0.95, 0.6);
    leftSocket.position.set(-0.064, 0.15, 0.142);
    const rightSocket = leftSocket.clone();
    rightSocket.position.x = 0.064;
    this.headPivot.add(leftSocket, rightSocket);

    // Tiny pinprick reflective eyes inside hollow sockets
    const eyeGeo = new THREE.SphereGeometry(0.014, 6, 6);
    const leftEye = new THREE.Mesh(eyeGeo, this.eyeMat);
    leftEye.position.set(-0.064, 0.15, 0.168);
    const rightEye = leftEye.clone();
    rightEye.position.x = 0.064;
    this.headPivot.add(leftEye, rightEye);

    // Nasal cavity slit
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.048, 0.02), darkFleshMat);
    nose.position.set(0, 0.095, 0.168);
    this.headPivot.add(nose);

    // Gaping dark mouth cavity + hinged lower jaw!
    const mouthCavity = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.07), darkFleshMat);
    mouthCavity.position.set(0, 0.0, 0.13);
    this.headPivot.add(mouthCavity);

    this.jawMesh = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.09, 0.14), skinMat);
    this.jawMesh.position.set(0, -0.05, 0.105);
    this.headPivot.add(this.jawMesh);

    // Faint jagged teeth silhouette
    for (let t = -2; t <= 2; t++) {
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.028, 4), boneMat);
      tooth.position.set(t * 0.02, 0.055, 0.162);
      tooth.rotation.x = Math.PI;
      this.headPivot.add(tooth);
    }

    // Wispy dark hair strands draped asymmetrically over scalp
    const hairMat = new THREE.MeshStandardMaterial({
      color: 0x111211,
      roughness: 0.96,
      side: THREE.DoubleSide,
    });
    for (let h = 0; h < 7; h++) {
      const ang = Math.PI * 0.55 + (h / 6) * Math.PI * 1.1;
      const strand = new THREE.Mesh(new THREE.PlaneGeometry(0.065, 0.42 + (h % 3) * 0.08), hairMat);
      strand.position.set(Math.sin(ang) * 0.155, 0.14, Math.cos(ang) * 0.155);
      strand.rotation.y = ang;
      this.headPivot.add(strand);
    }

    // Bandage wrap remnant around forehead
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.162, 0.16, 0.065, 10, 1, true), gownMat);
    band.position.set(0, 0.25, 0.0);
    band.rotation.z = 0.18;
    band.scale.set(0.86, 1, 0.98);
    this.headPivot.add(band);

    // Elongated arms & claws
    const la = this.makeArm(skinMat, darkFleshMat, -1);
    this.leftArm = la.upper;
    this.leftForearm = la.fore;
    this.leftArm.position.set(-0.34, 0.72, 0.05);

    const ra = this.makeArm(skinMat, darkFleshMat, 1);
    this.rightArm = ra.upper;
    this.rightForearm = ra.fore;
    this.rightArm.position.set(0.34, 0.72, 0.05);
    this.torsoPivot.add(this.leftArm, this.rightArm);

    // Subtle cold sickly aura light so silhouette reads hauntingly even in fog
    this.auraLight = new THREE.PointLight(0x883832, 0.42, 4.5, 2);
    this.auraLight.position.set(0, 1.85, 0.2);
    this.root.add(this.auraLight);

    // Floating dark shadow wisps
    const wispGeo = new THREE.SphereGeometry(0.07, 5, 5);
    const wispMat = new THREE.MeshBasicMaterial({
      color: 0x0b0e10,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    for (let i = 0; i < 8; i++) {
      const wm = new THREE.Mesh(wispGeo, wispMat);
      this.root.add(wm);
      this.wisps.push({
        mesh: wm,
        phase: (i / 8) * Math.PI * 2,
        radius: 0.34 + (i % 3) * 0.12,
        speed: 0.9 + (i % 4) * 0.25,
        y: 0.8 + (i % 5) * 0.28,
      });
    }

    this.reset();
    this.loadRiggedGlbModel();
  }

  private loadRiggedGlbModel(): void {
    const loader = new GLTFLoader();
    loader
      .loadAsync('./models/mutant_entity.glb')
      .then((gltf) => {
        const model = gltf.scene;
        model.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            mesh.castShadow = false;
            mesh.receiveShadow = true;
            mesh.frustumCulled = false;
          }
        });

        // Auto-scale to ~1.92m standing height and ground minY = 0
        model.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(model);
        const rawH = Math.max(0.1, box.max.y - box.min.y);
        const scale = 1.92 / rawH;
        model.scale.setScalar(scale);
        model.updateMatrixWorld(true);
        const scaledBox = new THREE.Box3().setFromObject(model);
        model.position.set(
          -(scaledBox.min.x + scaledBox.max.x) * 0.5,
          -scaledBox.min.y,
          -(scaledBox.min.z + scaledBox.max.z) * 0.5
        );

        const wrapper = new THREE.Group();
        wrapper.add(model);

        // Hide primitive procedural meshes while keeping auraLight & floating shadow wisps
        const wispSet = new Set<THREE.Object3D>(this.wisps.map((w) => w.mesh));
        this.root.children.forEach((child) => {
          if (child !== this.auraLight && !wispSet.has(child)) {
            child.visible = false;
          }
        });

        this.root.add(wrapper);

        if (gltf.animations && gltf.animations.length > 0) {
          this.mixer = new THREE.AnimationMixer(model);
          for (const clip of gltf.animations) {
            const action = this.mixer.clipAction(clip);
            if (clip.name === 'Hit_Reaction' || clip.name === 'Death_Fall') {
              action.setLoop(THREE.LoopOnce, 1);
              action.clampWhenFinished = true;
            }
            this.animActions.set(clip.name, action);
          }
          this.playAnim('Standing_Idle', 0.05);
        }
        this.glbLoaded = true;
      })
      .catch((err) => {
        console.warn('[HorrorEntity] Failed to load rigged GLB, keeping procedural fallback:', err);
      });
  }

  private playAnim(name: string, fadeSec = 0.2, timeScale = 1.0): void {
    if (!this.mixer) return;
    const next = this.animActions.get(name) ?? this.animActions.get('Standing_Idle');
    if (!next) return;
    next.timeScale = timeScale;
    if (this.activeAnimName === name) return;
    const prev = this.animActions.get(this.activeAnimName);
    next.reset().play();
    if (prev && prev !== next) {
      prev.crossFadeTo(next, fadeSec, false);
    }
    this.activeAnimName = name;
  }

  private makeLeg(skinMat: THREE.Material, darkMat: THREE.Material): THREE.Group {
    const g = new THREE.Group();
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.055, 0.52, 7), darkMat);
    thigh.position.y = -0.26;
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.036, 0.52, 7), skinMat);
    shin.position.set(0, -0.76, -0.02);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.24), darkMat);
    foot.position.set(0, -1.0, 0.06);
    g.add(thigh, shin, foot);
    return g;
  }

  private makeArm(
    skinMat: THREE.Material,
    darkMat: THREE.Material,
    side: number
  ): { upper: THREE.Group; fore: THREE.Group } {
    const upper = new THREE.Group();
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.085, 7, 7), skinMat);
    const humerus = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.038, 0.54, 7), skinMat);
    humerus.position.y = -0.27;
    upper.add(shoulder, humerus);

    const fore = new THREE.Group();
    fore.position.set(0, -0.54, 0);
    upper.add(fore);

    const radius = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.028, 0.58, 7), darkMat);
    radius.position.y = -0.29;
    fore.add(radius);

    // Long crooked clawed fingers!
    for (let f = -1; f <= 2; f++) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.19, 4), darkMat);
      claw.position.set(f * 0.022 * side, -0.64, 0.025 + (f === 0 ? 0.015 : 0));
      claw.rotation.x = Math.PI + 0.25;
      fore.add(claw);
    }

    return { upper, fore };
  }

  public reset(): void {
    const spawn = gridToWorld(ENTITY_SPAWN_GRID.x, ENTITY_SPAWN_GRID.z);
    this.x = spawn.x;
    this.z = spawn.z;
    this.yaw = 0; // Facing south (+z)
    this.root.position.set(this.x, 0, this.z);
    this.root.rotation.set(0, this.yaw, 0);

    this.state = 'patrol';
    this.detectionMeter = 0;
    this.canSeePlayer = false;
    this.currentPriority = 0;
    this.path = [];
    this.pathRecalcTimer = 0.2;
    this.targetWorld = null;
    this.lastKnownPlayerPos = null;
    this.knownLockerId = null;
    this.knownLockerPos = null;
    this.searchTimer = 0;
    this.searchSubPoints = 0;
    this.loseSightTimer = 0;
    this.recoilTimer = 0;
    this.doorBashTimer = 0;
    this.doorBashTile = null;
    this.directorTimer = 18;
    this.breathAlertCooldown = 0;
    this.waypointVisitedAt = PATROL_WAYPOINTS.map(() => -999);
    this.currentWaypointIdx = 0;
    this.prevPlayerHiding = false;
    this.walkPhase = 0;
    this.stepAccum = 0;
    this.netInit = false;
  }

  /**
   * Position entity for atmospheric attract-mode title screen silhouette
   */
  public setTitleShowcasePose(wx: number, wz: number, yaw: number, t: number): void {
    this.x = wx;
    this.z = wz;
    this.root.position.set(wx, 0, wz);
    this.root.rotation.set(0, yaw, 0);
    this.torsoPivot.rotation.x = 0.24 + Math.sin(t * 1.4) * 0.03;
    const twitch = Math.sin(t * 19) > 0.94 ? (Math.sin(t * 47) * 0.35) : 0;
    this.headPivot.rotation.z = 0.26 + twitch;
    this.headPivot.rotation.y = Math.sin(t * 0.8) * 0.22;
    this.jawMesh.position.y = -0.055 - Math.abs(Math.sin(t * 1.2)) * 0.025;
    this.leftArm.rotation.x = 0.18 + Math.sin(t * 1.1) * 0.06;
    this.rightArm.rotation.x = 0.22 - Math.sin(t * 1.1) * 0.06;
    this.leftForearm.rotation.x = -0.35;
    this.rightForearm.rotation.x = -0.35;
    this.leftLeg.rotation.x = 0;
    this.rightLeg.rotation.x = 0;
    this.eyeMat.color.setHex(0xffd79e);
    this.auraLight.color.setHex(0x6b2824);
    this.auraLight.intensity = 0.45 + Math.sin(t * 3.1) * 0.1;
    if (this.glbLoaded && this.mixer) {
      const dt = this.lastTitleTime > 0 ? Math.min(0.05, Math.max(0.001, t - this.lastTitleTime)) : 0.016;
      this.lastTitleTime = t;
      this.playAnim('Standing_Idle', 0.25, 0.9);
      this.mixer.update(dt);
    }
    this.updateWisps(t);
  }

  /**
   * Pose entity right in front of the player camera for dramatic jumpscare!
   */
  public setJumpscarePose(camPos: THREE.Vector3, camYaw: number, progress: number): void {
    const dist = 0.92 - progress * 0.18;
    const fx = -Math.sin(camYaw);
    const fz = -Math.cos(camYaw);
    this.root.position.set(camPos.x + fx * dist, camPos.y - 2.18, camPos.z + fz * dist);
    this.root.rotation.set(0, camYaw, (Math.random() - 0.5) * 0.12);
    this.torsoPivot.rotation.x = 0.12;
    this.headPivot.rotation.set(-0.08 + (Math.random() - 0.5) * 0.1, (Math.random() - 0.5) * 0.24, (Math.random() - 0.5) * 0.36);
    this.jawMesh.position.y = -0.145; // Wide horrified scream!
    this.jawMesh.rotation.x = 0.48;
    this.leftArm.rotation.set(-1.35, 0, -0.25);
    this.rightArm.rotation.set(-1.35, 0, 0.25);
    this.leftForearm.rotation.x = -0.5;
    this.rightForearm.rotation.x = -0.5;
    this.eyeMat.color.setHex(0xff3322);
    this.auraLight.color.setHex(0xff3222);
    this.auraLight.intensity = 3.2;
    if (this.glbLoaded && this.mixer) {
      this.root.position.y = camPos.y - 1.55;
      this.playAnim('Bite_Attack', 0.06, 1.45);
      this.mixer.update(0.024);
    }
  }

  /**
   * Enter temporary recoil/stagger after striking player on non-lethal hit
   */
  /** Co-op client: store latest host-authoritative pose. */
  public setNetworkTarget(x: number, z: number, yaw: number, state: EntityAIState): void {
    if (!this.netInit || Math.hypot(x - this.x, z - this.z) > 4) {
      this.x = x;
      this.z = z;
      this.yaw = yaw;
      this.netInit = true;
    }
    this.netTx = x;
    this.netTz = z;
    this.netTyaw = yaw;
    this.state = state;
  }

  /** Co-op client: interpolate toward host pose and animate (no local AI). */
  public updateFromNetwork(
    dt: number,
    elapsed: number,
    onFootstep: (x: number, z: number, isChase: boolean) => void
  ): void {
    const prevX = this.x;
    const prevZ = this.z;
    const k = Math.min(1, dt * 10);
    this.x += (this.netTx - this.x) * k;
    this.z += (this.netTz - this.z) * k;
    let dy = this.netTyaw - this.yaw;
    while (dy > Math.PI) dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    this.yaw += dy * k;
    const speed = Math.hypot(this.x - prevX, this.z - prevZ) / Math.max(dt, 0.0001);

    this.root.position.set(this.x, 0, this.z);
    this.root.rotation.y = this.yaw;
    this.animateBody(dt, elapsed, speed, false);

    if (speed > 0.25) {
      this.stepAccum += speed * dt;
      const stride = this.state === 'chase' ? 1.55 : 1.35;
      if (this.stepAccum >= stride) {
        this.stepAccum = 0;
        onFootstep(this.x, this.z, this.state === 'chase');
      }
    }
  }

  /** Dev Mode Preview: keep entity visible & idle-animated in place without chasing/attacking */
  public updateIdlePreview(dt: number, elapsed: number): void {
    this.state = 'patrol';
    this.detectionMeter = 0;
    this.canSeePlayer = false;
    this.root.position.set(this.x, 0, this.z);
    this.root.rotation.y = this.yaw;
    this.animateBody(dt, elapsed, 0, false);
  }

  public triggerRecoil(duration = 3.8): void {
    this.state = 'recoil';
    this.recoilTimer = duration;
    this.detectionMeter = 0;
    this.canSeePlayer = false;
    this.knownLockerId = null;
    this.knownLockerPos = null;
    this.path = [];
    this.currentPriority = 0;
  }

  public applyStun(duration: number): void {
    this.triggerRecoil(duration);
    this.auraLight.color.setHex(0x38bdf8);
    this.auraLight.intensity = 2.6;
  }

  public getStunRemaining(): number {
    return this.state === 'recoil' ? Math.max(0, this.recoilTimer) : 0;
  }

  /**
   * Submit a world sound event to the entity's auditory perception system
   */
  public hearSound(
    ev: SoundEvent,
    config: DifficultyConfig,
    fusesInstalled: number,
    doorQuery: DoorBlockQuery
  ): void {
    if (this.state === 'recoil') return;

    const dist = Math.hypot(ev.x - this.x, ev.z - this.z);
    const escalation = 1 + fusesInstalled * 0.08;
    const effectiveRadius = ev.radius * config.entityHearingMultiplier * escalation;

    // Slight attenuation through multiple walls (bottle shatter & fuse spark punch through strongly!)
    const los = hasLineOfSight(this.x, this.z, ev.x, ev.z, doorQuery);
    const wallPenalty = ev.kind === 'bottle' || ev.kind === 'fuse' || ev.kind === 'power' ? 0.08 : 0.16;
    const muffledRadius = effectiveRadius * Math.max(0.45, 1 - los.wallHits * wallPenalty);

    if (dist > muffledRadius) return;

    // During active visual chase, only a very close shattering bottle can momentarily pull focus when LOS is broken
    if (this.state === 'chase') {
      if (this.canSeePlayer) return;
      if (ev.kind === 'bottle' && ev.priority >= 10) {
        this.lastKnownPlayerPos = { x: ev.x, z: ev.z };
        this.targetWorld = { x: ev.x, z: ev.z };
        this.pathRecalcTimer = 0;
        this.state = 'investigate';
        this.currentPriority = ev.priority;
        return;
      }
      if (ev.kind === 'sprint' || ev.kind === 'door' || ev.kind === 'gasp') {
        this.lastKnownPlayerPos = { x: ev.x, z: ev.z };
        this.pathRecalcTimer = 0;
      }
      return;
    }

    // In patrol / search / investigate: adopt higher priority OR fresher equal-priority sounds
    if (ev.priority >= this.currentPriority || this.state !== 'investigate') {
      this.state = 'investigate';
      this.currentPriority = ev.priority;
      this.targetWorld = { x: ev.x, z: ev.z };
      this.knownLockerId = null;
      this.knownLockerPos = null;
      this.path = [];
      this.pathRecalcTimer = 0;
      this.searchTimer = 0;
    }
  }

  public update(ctx: EntityUpdateContext): void {
    const { dt, elapsed } = ctx;
    if (this.breathAlertCooldown > 0) this.breathAlertCooldown -= dt;

    // Handle recoil stagger state (post-hit grace window)
    if (this.state === 'recoil') {
      this.recoilTimer -= dt;
      this.animateBody(dt, elapsed, 0, true);
      if (this.recoilTimer <= 0) {
        this.state = 'patrol';
        this.pickNextPatrolWaypoint(ctx, false);
      }
      this.prevPlayerHiding = ctx.playerHiding;
      return;
    }

    // Track if the entity DIRECTLY WITNESSED the player climbing into a locker!
    const justEnteredLocker = ctx.playerHiding && !this.prevPlayerHiding;
    if (justEnteredLocker && ctx.playerLockerId && ctx.playerLockerFrontPos) {
      const dist = Math.hypot(ctx.playerX - this.x, ctx.playerZ - this.z);
      const los = hasLineOfSight(this.x, this.z, ctx.playerX, ctx.playerZ, ctx.doorQuery);
      const witnessRange = 14.5 * ctx.config.entityVisionMultiplier;
      if (los.clear && dist < witnessRange && (this.canSeePlayer || this.isInVisionCone(ctx.playerX, ctx.playerZ, 0.88))) {
        this.knownLockerId = ctx.playerLockerId;
        this.knownLockerPos = { ...ctx.playerLockerFrontPos };
        this.state = 'chase';
        this.detectionMeter = 1;
        this.pathRecalcTimer = 0;
        ctx.onToast?.('IA MELIHATMU MASUK KE LOKER!', 'danger');
      } else {
        // Broke line of sight cleanly before hiding!
        this.knownLockerId = null;
        this.knownLockerPos = null;
      }
    }
    if (!ctx.playerHiding) {
      this.knownLockerId = null;
      this.knownLockerPos = null;
    }
    this.prevPlayerHiding = ctx.playerHiding;

    // 1. VISION PERCEPTION
    const distToPlayer = Math.hypot(ctx.playerX - this.x, ctx.playerZ - this.z);
    const losToPlayer = hasLineOfSight(this.x, this.z, ctx.playerX, ctx.playerZ, ctx.doorQuery);
    const prevState = this.state;

    let seesNow = false;
    if (!ctx.playerHiding && losToPlayer.clear) {
      const escalation = 1 + ctx.fusesInstalled * 0.06 + (ctx.powerActivated ? 0.16 : 0);
      let maxSight = ctx.playerFlashlightOn ? 18.8 : 7.6;
      if (ctx.playerCrouching) maxSight *= 0.7;
      if (ctx.powerActivated) maxSight = Math.max(maxSight, 13.5);
      maxSight *= ctx.config.entityVisionMultiplier * escalation;

      // Very close proximity (within 2.6m with LOS) gives 360° awareness
      const inCone = distToPlayer < 2.6 || this.isInVisionCone(ctx.playerX, ctx.playerZ, this.state === 'chase' ? 0.92 : 0.72);

      if (inCone && distToPlayer <= maxSight) {
        seesNow = true;
        const closeness = Math.max(0.25, 1 - distToPlayer / maxSight);
        const lightBonus = ctx.playerFlashlightOn ? 1.75 : 0.72;
        const crouchFactor = ctx.playerCrouching ? 0.65 : 1.0;
        const fillRate = (0.75 + closeness * 2.4) * lightBonus * crouchFactor * ctx.config.entityVisionMultiplier;
        this.detectionMeter = Math.min(1, this.detectionMeter + fillRate * dt);

        if (this.detectionMeter >= 1 || distToPlayer < 3.4) {
          this.state = 'chase';
          this.detectionMeter = 1;
          this.lastKnownPlayerPos = { x: ctx.playerX, z: ctx.playerZ };
          this.loseSightTimer = 0;
        } else if (this.detectionMeter > 0.35 && this.state === 'patrol') {
          this.state = 'investigate';
          this.targetWorld = { x: ctx.playerX, z: ctx.playerZ };
          this.currentPriority = Math.max(this.currentPriority, 7);
          this.pathRecalcTimer = 0;
        }
      }
    }
    this.canSeePlayer = seesNow;

    if (!seesNow) {
      const decay = this.state === 'chase' ? 0.16 : 0.36;
      this.detectionMeter = Math.max(0, this.detectionMeter - decay * dt);
    }

    // Breathing check when player hides right beside entity without holding breath!
    if (ctx.playerHiding && !this.knownLockerId && distToPlayer < 3.4) {
      if (ctx.playerBreathExhausted && this.breathAlertCooldown <= 0) {
        // Desperate gasp right next to monster -> exposed!
        this.breathAlertCooldown = 4;
        if (ctx.playerLockerId && ctx.playerLockerFrontPos) {
          this.knownLockerId = ctx.playerLockerId;
          this.knownLockerPos = { ...ctx.playerLockerFrontPos };
          this.state = 'chase';
          ctx.onToast?.('IA MENDENGAR NAPASMU!', 'danger');
        }
      } else if (!ctx.playerHoldingBreath && this.state !== 'chase' && distToPlayer < 2.65) {
        // Monster pauses suspiciously outside locker!
        this.detectionMeter = Math.min(1, this.detectionMeter + dt * 0.42);
        if (this.detectionMeter >= 0.98 && ctx.playerLockerId && ctx.playerLockerFrontPos) {
          this.knownLockerId = ctx.playerLockerId;
          this.knownLockerPos = { ...ctx.playerLockerFrontPos };
          this.state = 'chase';
          ctx.onToast?.('KAU LUPA MENAHAN NAPAS!', 'danger');
        }
      }
    }

    if (prevState !== 'chase' && this.state === 'chase') {
      ctx.onChaseStart();
    }

    // 2. ESCALATING SPEED TABLE (Player walk=3.2, sprint=5.75, crouch=1.75)
    const fuseBoost = 1 + ctx.fusesInstalled * 0.045;
    const finaleBoost = ctx.powerActivated ? 1.12 : 1.0;
    const spdMul = ctx.config.entitySpeedMultiplier * fuseBoost * finaleBoost;

    let moveSpeed = 2.05 * spdMul;
    if (this.state === 'investigate') moveSpeed = 2.95 * spdMul;
    if (this.state === 'search') moveSpeed = 1.55 * spdMul;
    if (this.state === 'chase') moveSpeed = 4.35 * spdMul; // Fast & terrifying, but outrunnable with smart sprinting, doors & bottles!

    // 3. DOOR-BASHING PAUSE (rewards player shutting doors mid-chase!)
    if (this.doorBashTimer > 0) {
      this.doorBashTimer -= dt;
      if (this.doorBashTimer <= 0 && this.doorBashTile) {
        ctx.onOpenDoor(this.doorBashTile.x, this.doorBashTile.z);
        this.doorBashTile = null;
      }
      this.animateBody(dt, elapsed, 0.25, false);
      return;
    }

    // 4. STATE MACHINE BEHAVIOR
    this.pathRecalcTimer -= dt;
    this.directorTimer -= dt;

    let actualSpeed = 0;

    if (this.state === 'chase') {
      // Case A: Chasing player who was witnessed entering a locker
      if (ctx.playerHiding && this.knownLockerId && this.knownLockerPos) {
        const dLock = Math.hypot(this.knownLockerPos.x - this.x, this.knownLockerPos.z - this.z);
        if (dLock < 1.15) {
          ctx.onAttackPlayer(true);
          return;
        }
        actualSpeed = this.followWorldTarget(this.knownLockerPos, moveSpeed, ctx);
      } else if (seesNow) {
        this.lastKnownPlayerPos = { x: ctx.playerX, z: ctx.playerZ };
        this.loseSightTimer = 0;
        if (distToPlayer < 1.18) {
          ctx.onAttackPlayer(false);
          return;
        }
        // Move directly if super close with clear path, otherwise follow A*
        if (distToPlayer < 3.6 && losToPlayer.clear) {
          actualSpeed = this.steerDirectly(ctx.playerX, ctx.playerZ, moveSpeed, dt, ctx);
        } else {
          actualSpeed = this.followWorldTarget(this.lastKnownPlayerPos, moveSpeed, ctx);
        }
      } else {
        // Lost direct line of sight -> pursue Last Known Position!
        this.loseSightTimer += dt;
        if (this.lastKnownPlayerPos) {
          const dLkp = Math.hypot(this.lastKnownPlayerPos.x - this.x, this.lastKnownPlayerPos.z - this.z);
          if (dLkp < 0.85 || this.loseSightTimer > 7.5) {
            this.enterSearchState(this.lastKnownPlayerPos);
          } else {
            actualSpeed = this.followWorldTarget(this.lastKnownPlayerPos, moveSpeed * 0.94, ctx);
          }
        } else {
          this.enterSearchState({ x: this.x, z: this.z });
        }
      }
    } else if (this.state === 'investigate') {
      if (!this.targetWorld) {
        this.state = 'patrol';
      } else {
        const d = Math.hypot(this.targetWorld.x - this.x, this.targetWorld.z - this.z);
        if (d < 0.9) {
          this.enterSearchState(this.targetWorld);
        } else {
          actualSpeed = this.followWorldTarget(this.targetWorld, moveSpeed, ctx);
        }
      }
    } else if (this.state === 'search') {
      this.searchTimer -= dt;
      if (this.targetWorld) {
        const d = Math.hypot(this.targetWorld.x - this.x, this.targetWorld.z - this.z);
        if (d > 0.7) {
          actualSpeed = this.followWorldTarget(this.targetWorld, moveSpeed, ctx);
        } else {
          // Pause & look side to side eerily!
          this.targetWorld = null;
        }
      } else if (this.searchSubPoints > 0 && this.searchTimer < 4.2) {
        this.searchSubPoints--;
        const g = worldToGrid(this.x, this.z);
        const adj = this.pickRandomAdjacentOpenTile(g, ctx.doorQuery);
        if (adj) {
          this.targetWorld = gridToWorld(adj.x, adj.z);
          this.path = [];
          this.pathRecalcTimer = 0;
        }
      } else {
        // Sweep yaw while standing still searching
        this.yaw += Math.sin(elapsed * 1.9) * dt * 0.95;
      }

      if (this.searchTimer <= 0) {
        this.state = 'patrol';
        this.currentPriority = 0;
        this.pickNextPatrolWaypoint(ctx, ctx.powerActivated);
      }
    } else {
      // PATROL (with AI Tension Director)
      if (!this.targetWorld || Math.hypot(this.targetWorld.x - this.x, this.targetWorld.z - this.z) < 0.95) {
        this.waypointVisitedAt[this.currentWaypointIdx] = elapsed;
        const pressureBias = ctx.powerActivated || this.directorTimer <= 0;
        if (this.directorTimer <= 0) {
          this.directorTimer = Math.max(11, 24 - ctx.fusesInstalled * 2.5);
        }
        this.pickNextPatrolWaypoint(ctx, pressureBias);
      }
      if (this.targetWorld) {
        actualSpeed = this.followWorldTarget(this.targetWorld, moveSpeed, ctx);
      }
    }

    // Sync Three.js transform
    this.root.position.set(this.x, 0, this.z);
    this.root.rotation.y = this.yaw;

    // 5. PROCEDURAL CREEPY ANIMATION & FOOTSTEPS
    this.animateBody(dt, elapsed, actualSpeed, false);

    if (actualSpeed > 0.25) {
      this.stepAccum += actualSpeed * dt;
      const stride = this.state === 'chase' ? 1.55 : 1.35;
      if (this.stepAccum >= stride) {
        this.stepAccum = 0;
        ctx.onFootstep(this.x, this.z, this.state === 'chase');
      }
    }
  }

  private enterSearchState(center: { x: number; z: number }): void {
    this.state = 'search';
    this.currentPriority = 0;
    this.searchTimer = 5.6;
    this.searchSubPoints = 2;
    this.targetWorld = null;
    this.path = [];
    this.lastKnownPlayerPos = { ...center };
  }

  private pickNextPatrolWaypoint(ctx: EntityUpdateContext, biasTowardPlayer: boolean): void {
    const curGrid = worldToGrid(this.x, this.z);
    let bestIdx = 0;
    let bestScore = -Infinity;

    for (let i = 0; i < PATROL_WAYPOINTS.length; i++) {
      if (i === this.currentWaypointIdx) continue;
      const wp = PATROL_WAYPOINTS[i];
      const wpos = gridToWorld(wp.x, wp.z);
      const age = Math.min(80, ctx.elapsed - this.waypointVisitedAt[i]);
      const dSelf = Math.hypot(wp.x - curGrid.x, wp.z - curGrid.z);
      const dPlayer = Math.hypot(wpos.x - ctx.playerX, wpos.z - ctx.playerZ);

      let score = age * 0.55 + Math.random() * 14;
      if (dSelf < 3) score -= 20;

      if (ctx.powerActivated) {
        // During finale red-alert, converge aggressively toward the active floor's exit gate!
        const dExit = Math.hypot(wp.x - EXIT_GRID.x, wp.z - EXIT_GRID.z);
        score += Math.max(0, 34 - dExit * 2.2);
      } else if (biasTowardPlayer) {
        // Sweet spot tension zone: 9m..20m from player (creates dread without cheap spawn-camping!)
        const idealDelta = Math.abs(dPlayer - 13);
        score += Math.max(0, 26 - idealDelta * 1.4);
      }

      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }

    this.currentWaypointIdx = bestIdx;
    const chosen = PATROL_WAYPOINTS[bestIdx];
    this.targetWorld = gridToWorld(chosen.x, chosen.z);
    this.path = [];
    this.pathRecalcTimer = 0;
  }

  private pickRandomAdjacentOpenTile(center: GridPoint, doorQuery: DoorBlockQuery): GridPoint | null {
    const candidates: GridPoint[] = [];
    for (let dz = -2; dz <= 2; dz++) {
      for (let dx = -2; dx <= 2; dx++) {
        if (dx === 0 && dz === 0) continue;
        const nx = center.x + dx;
        const nz = center.z + dz;
        if (isWallTile(nx, nz)) continue;
        if (doorQuery(nx, nz) === 'locked') continue;
        candidates.push({ x: nx, z: nz });
      }
    }
    if (candidates.length === 0) return null;
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  private followWorldTarget(
    target: { x: number; z: number },
    speed: number,
    ctx: EntityUpdateContext
  ): number {
    const myGrid = worldToGrid(this.x, this.z);
    const goalGrid = worldToGrid(target.x, target.z);

    if (this.pathRecalcTimer <= 0 || this.path.length === 0) {
      this.path = findPathAStar(myGrid, goalGrid, ctx.doorQuery, true);
      this.pathRecalcTimer = this.state === 'chase' ? 0.35 : 0.9;
    }

    if (this.path.length === 0) {
      // If target is on a different tile and A* found NO valid path (e.g. behind a locked door),
      // abandon the unreachable target instead of walking into walls!
      if (myGrid.x !== goalGrid.x || myGrid.z !== goalGrid.z) {
        this.targetWorld = null;
        if (this.state === 'investigate' || this.state === 'chase') {
          this.enterSearchState({ x: this.x, z: this.z });
        } else if (this.state === 'patrol') {
          this.pickNextPatrolWaypoint(ctx, false);
        }
        return 0;
      }
      return this.steerDirectly(target.x, target.z, speed, ctx.dt, ctx);
    }

    // Stuck-recovery watchdog: if entity fails to advance > 0.12m over 1.3s, re-route cleanly
    const movedSinceCheck = Math.hypot(this.x - this.lastProgressX, this.z - this.lastProgressZ);
    if (movedSinceCheck > 0.14) {
      this.lastProgressX = this.x;
      this.lastProgressZ = this.z;
      this.stuckTimer = 0;
    } else {
      this.stuckTimer += ctx.dt;
      if (this.stuckTimer > 1.35) {
        this.stuckTimer = 0;
        this.path = [];
        this.pathRecalcTimer = 0;
        if (this.state === 'patrol') {
          this.pickNextPatrolWaypoint(ctx, false);
        } else if (this.state === 'investigate') {
          this.enterSearchState({ x: this.x, z: this.z });
        }
        return 0;
      }
    }

    const nextTile = this.path[0];
    // If next tile is a CLOSED door, pause briefly to bash/open it!
    const dState = ctx.doorQuery(nextTile.x, nextTile.z);
    if (dState === 'closed') {
      const doorWorld = gridToWorld(nextTile.x, nextTile.z);
      const distDoor = Math.hypot(doorWorld.x - this.x, doorWorld.z - this.z);
      if (distDoor < TILE_SIZE * 0.72) {
        this.doorBashTile = { ...nextTile };
        this.doorBashTimer = this.state === 'chase' ? 0.62 : 0.95;
        this.faceToward(doorWorld.x, doorWorld.z, ctx.dt * 12);
        return 0;
      }
    } else if (dState === 'locked') {
      // Cannot enter locked room
      this.path = [];
      this.targetWorld = null;
      return 0;
    }

    const wp = gridToWorld(nextTile.x, nextTile.z);
    const distWp = Math.hypot(wp.x - this.x, wp.z - this.z);
    if (distWp < 0.42) {
      this.path.shift();
      if (this.path.length === 0) {
        return this.steerDirectly(target.x, target.z, speed, ctx.dt, ctx);
      }
    }
    return this.steerDirectly(wp.x, wp.z, speed, ctx.dt, ctx);
  }

  private steerDirectly(
    tx: number,
    tz: number,
    speed: number,
    dt: number,
    ctx: EntityUpdateContext
  ): number {
    const dx = tx - this.x;
    const dz = tz - this.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.05) return 0;

    const step = Math.min(dist, speed * dt);
    const nx = this.x + (dx / dist) * step;
    const nz = this.z + (dz / dist) * step;

    // Body-radius wall & locked-door clearance check (prevents shoulder clipping on doorframes)
    const bodyR = 0.26;
    const isBlocked = (wx: number, wz: number): boolean => {
      const checks = [
        worldToGrid(wx - bodyR, wz - bodyR),
        worldToGrid(wx + bodyR, wz - bodyR),
        worldToGrid(wx - bodyR, wz + bodyR),
        worldToGrid(wx + bodyR, wz + bodyR),
      ];
      for (let i = 0; i < checks.length; i++) {
        const c = checks[i];
        if (isWallTile(c.x, c.z) || ctx.doorQuery(c.x, c.z) === 'locked') return true;
      }
      return false;
    };

    if (!isBlocked(nx, this.z)) {
      this.x = nx;
    }
    if (!isBlocked(this.x, nz)) {
      this.z = nz;
    }

    this.faceToward(tx, tz, dt * (this.state === 'chase' ? 9.5 : 5.5));
    return step / Math.max(0.0001, dt);
  }

  private faceToward(tx: number, tz: number, lerpSpeed: number): void {
    const desired = Math.atan2(tx - this.x, tz - this.z);
    let diff = desired - this.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.yaw += diff * Math.min(1, lerpSpeed);
  }

  private isInVisionCone(tx: number, tz: number, halfAngleCosThreshold: number): boolean {
    const dx = tx - this.x;
    const dz = tz - this.z;
    const len = Math.hypot(dx, dz);
    if (len < 0.01) return true;
    const fx = Math.sin(this.yaw);
    const fz = Math.cos(this.yaw);
    const dot = (dx * fx + dz * fz) / len;
    // Lower threshold => wider cone. Convert friendly 0.72 -> cos(~68deg) = 0.37
    const minDot = 1 - halfAngleCosThreshold;
    return dot >= minDot;
  }

  private animateBody(dt: number, elapsed: number, speed: number, recoiling: boolean): void {
    const isChase = this.state === 'chase';
    this.walkPhase += dt * (speed > 0.15 ? speed * 2.55 : 1.4);

    if (this.glbLoaded && this.mixer) {
      this.root.position.y = 0;
      if (recoiling) {
        this.playAnim('Hit_Reaction', 0.1, 1.0);
        this.auraLight.color.setHex(0x883322);
        this.auraLight.intensity = 0.25;
      } else if (this.doorBashTimer > 0) {
        this.playAnim('Claw_Attack', 0.1, 1.35);
        this.auraLight.color.setHex(0xc92c22);
        this.auraLight.intensity = 1.05;
      } else if (isChase) {
        this.playAnim('Crawl_Fast', 0.14, Math.max(1.0, speed / 3.4));
        this.auraLight.color.setHex(0xc92c22);
        this.auraLight.intensity = 1.15 + Math.sin(elapsed * 16) * 0.25;
      } else if (speed > 0.25) {
        const clip = this.state === 'search' ? 'Crawl_Slow' : 'Standing_Walk';
        this.playAnim(clip, 0.22, Math.max(0.75, speed / 2.1));
        this.auraLight.color.setHex(this.state === 'patrol' ? 0x523632 : 0x8c4424);
        this.auraLight.intensity = this.state === 'patrol' ? 0.35 : 0.58;
      } else {
        this.playAnim('Standing_Idle', 0.25, 1.0);
        this.auraLight.color.setHex(0x523632);
        this.auraLight.intensity = 0.35;
      }
      this.mixer.update(dt);
      this.updateWisps(elapsed);
      return;
    }

    // Random unsettling head twitches!
    this.twitchTimer -= dt;
    if (this.twitchTimer <= 0) {
      this.twitchTimer = isChase ? 0.25 + Math.random() * 0.4 : 0.8 + Math.random() * 2.2;
      this.twitchRoll = (Math.random() - 0.5) * (isChase ? 0.55 : 0.38);
      this.twitchYaw = (Math.random() - 0.5) * (isChase ? 0.4 : 0.28);
    } else {
      this.twitchRoll *= Math.exp(-dt * 8);
      this.twitchYaw *= Math.exp(-dt * 8);
    }

    if (recoiling) {
      this.torsoPivot.rotation.x = -0.25 + Math.sin(elapsed * 22) * 0.08;
      this.headPivot.rotation.set(-0.3, Math.sin(elapsed * 30) * 0.45, Math.cos(elapsed * 26) * 0.45);
      this.leftArm.rotation.x = -0.8;
      this.rightArm.rotation.x = -0.9;
      this.jawMesh.position.y = -0.12;
      this.eyeMat.color.setHex(0xaa6655);
      this.auraLight.intensity = 0.25;
      this.updateWisps(elapsed);
      return;
    }

    const strideAmp = Math.min(0.62, speed * 0.14);
    this.leftLeg.rotation.x = Math.sin(this.walkPhase) * strideAmp;
    this.rightLeg.rotation.x = -Math.sin(this.walkPhase) * strideAmp;

    // Slight uneven limp/bob
    this.root.position.y = Math.abs(Math.sin(this.walkPhase)) * (isChase ? 0.08 : 0.035);
    this.torsoPivot.rotation.x = (isChase ? 0.42 : 0.22) + Math.sin(this.walkPhase * 2) * 0.04;
    this.torsoPivot.rotation.z = Math.sin(this.walkPhase) * 0.075;

    // Head tilts unnaturally to one side
    const searchScan = this.state === 'search' ? Math.sin(elapsed * 2.4) * 0.42 : 0;
    this.headPivot.rotation.set(
      isChase ? -0.25 : 0.05,
      searchScan + this.twitchYaw,
      0.24 + this.twitchRoll
    );

    // Jaw opens wider when hunting/chasing!
    const targetJawY = isChase ? -0.125 - Math.abs(Math.sin(elapsed * 12)) * 0.025 : -0.055;
    this.jawMesh.position.y += (targetJawY - this.jawMesh.position.y) * Math.min(1, dt * 8);
    this.jawMesh.rotation.x = isChase ? 0.34 : 0.05;

    // Arms: dangling creepily during patrol, clawing forward during chase!
    if (isChase) {
      this.leftArm.rotation.x = -1.18 + Math.sin(this.walkPhase + 0.5) * 0.28;
      this.rightArm.rotation.x = -1.18 - Math.sin(this.walkPhase + 0.5) * 0.28;
      this.leftArm.rotation.z = -0.14;
      this.rightArm.rotation.z = 0.14;
      this.leftForearm.rotation.x = -0.42;
      this.rightForearm.rotation.x = -0.42;
    } else {
      this.leftArm.rotation.x = 0.12 - Math.sin(this.walkPhase) * strideAmp * 0.6;
      this.rightArm.rotation.x = 0.12 + Math.sin(this.walkPhase) * strideAmp * 0.6;
      this.leftArm.rotation.z = 0.06;
      this.rightArm.rotation.z = -0.06;
      this.leftForearm.rotation.x = -0.3;
      this.rightForearm.rotation.x = -0.3;
    }

    // Eye glint color shifts from cold pale-amber to crimson during chase
    if (isChase) {
      this.eyeMat.color.setHex(0xff4230);
      this.auraLight.color.setHex(0xc92c22);
      this.auraLight.intensity = 1.15 + Math.sin(elapsed * 16) * 0.25;
    } else if (this.state === 'investigate' || this.state === 'search') {
      this.eyeMat.color.setHex(0xffb566);
      this.auraLight.color.setHex(0x8c4424);
      this.auraLight.intensity = 0.58;
    } else {
      this.eyeMat.color.setHex(0xffe7c2);
      this.auraLight.color.setHex(0x523632);
      this.auraLight.intensity = 0.35;
    }

    this.updateWisps(elapsed);
  }

  private updateWisps(t: number): void {
    for (const w of this.wisps) {
      const a = t * w.speed + w.phase;
      w.mesh.position.set(
        Math.cos(a) * w.radius,
        w.y + Math.sin(a * 1.7) * 0.14,
        Math.sin(a) * w.radius
      );
      const s = 0.75 + Math.sin(a * 2.3) * 0.35;
      w.mesh.scale.setScalar(s);
    }
  }
}
