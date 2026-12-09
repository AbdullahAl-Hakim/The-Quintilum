import * as THREE from 'three';
import { GlbAssetKey, GlbAssetLibrary } from './assets';
import { HorrorAudioEngine } from './audio';
import { HorrorEntity, SoundEvent } from './entity';
import {
  ACTIVE_FLOOR,
  DoorBlockQuery,
  EXIT_FACING,
  EXIT_GRID,
  extractDoors,
  FLOOR_CONFIGS,
  FUSE_BOX_FACING,
  FUSE_BOX_GRID,
  generateRunItems,
  getRoomNameAt,
  GLASS_PATCHES,
  gridToWorld,
  hasLineOfSight,
  isWallTile,
  LAMP_SPECS,
  LOCKED_DOOR_GRID,
  LOCKED_DOOR_GRIDS,
  LOCKER_DEFS,
  LockerDef,
  MAP_HEIGHT,
  MAP_WIDTH,
  PLAYER_SPAWN_GRID,
  PROPS,
  RAW_MAP,
  ROOM_ZONES,
  setActiveFloor,
  SpawnedItemDef,
  STAIR_UP_GRID,
  TILE_SIZE,
  WALL_HEIGHT,
  WALL_SIGNS,
  WATER_PUDDLES,
  worldToGrid,
} from './map';
import { createTextureBundle, TextureBundle } from './textures';
import { NetMessage, NetSnapshot, P2PNetworkManager, RemotePlayerState } from './network';
import { FLOOR_PUZZLE_ANCHORS, PuzzleActionPayload, PuzzleManager } from './puzzles';
import {
  DIFFICULTY_CONFIGS,
  Difficulty,
  FloorId,
  FloorRuntimeState,
  GamePhase,
  GameStats,
  GraphicsQuality,
  HudSnapshot,
  InteractPrompt,
  LoreNote,
  PuzzleRuntimeState,
} from './types';

interface AABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  tag?: string;
}

interface StairwellZone {
  mode: 'down' | 'up';
  originX: number; // world X of lx = 0 doorway face
  originZ: number; // world Z of lz = 0 centerline
  yOffset: number; // 0 for 'down' (0 -> -3.5), +3.5 for 'up' (0 -> +3.5)
  rotY: number;    // 0 for East ('down'), Math.PI for West ('up')
}

interface CullableProp {
  group: THREE.Group;
  wx: number;
  wz: number;
}

interface CachedFloorScene {
  group: THREE.Group;
  staticColliders: AABB[];
  stairwells: StairwellZone[];
  doors: DoorInstance[];
  doorMap: Map<string, DoorInstance>;
  lockers: LockerInstance[];
  containers: ContainerInstance[];
  lootAnchors: WorldLootAnchor[];
  cullableProps: CullableProp[];
  ceilingLamps: CeilingLamp[];
  lampLightPool: THREE.PointLight[];
  fuseSlotMeshes: THREE.Mesh[];
  fuseLedMats: THREE.MeshBasicMaterial[];
  breakerPivot: THREE.Group | null;
  fuseBoxLight: THREE.PointLight | null;
  fuseBoxHit: THREE.Mesh | null;
  conduitMat: THREE.MeshBasicMaterial | null;
  exitLeftDoor: THREE.Mesh | null;
  exitRightDoor: THREE.Mesh | null;
  exitLight: THREE.PointLight | null;
  freedomLight: THREE.PointLight | null;
  puzzlePanels: PuzzlePanelInstance[];
  cachedLockerPositions: { x: number; z: number; roomId: string }[];
}

interface PuzzlePanelInstance {
  puzzleId: string;
  wx: number;
  wz: number;
  hitMesh: THREE.Mesh;
  ledMat: THREE.MeshBasicMaterial;
}

interface DoorInstance {
  id: string;
  gx: number;
  gz: number;
  orientation: 'H' | 'V';
  locked: boolean;
  unlocked: boolean;
  isOpen: boolean;
  angle: number;
  targetAngle: number;
  pivot: THREE.Group;
  hitMesh: THREE.Mesh;
  wx: number;
  wz: number;
}

interface LockerInstance {
  def: LockerDef;
  wx: number;
  wz: number;
  insidePos: THREE.Vector3;
  frontPos: THREE.Vector3;
  outYaw: number;
  doorPivot: THREE.Group;
  doorAngle: number;
  hitMesh: THREE.Mesh;
  aabb: AABB;
}

interface ContainerInstance {
  id: string;
  label: string;
  wx: number;
  wz: number;
  isOpen: boolean;
  openProgress: number;
  drawerObj: THREE.Object3D;
  baseZ: number;
  slideDist: number;
  hitMesh: THREE.Mesh;
  insideAnchorLocal: THREE.Vector3 | null;
  cachedAabb: AABB | null;
}

interface WorldLootAnchor {
  id: string;
  gx: number;
  gz: number;
  roomName: string;
  isLockedRoom: boolean;
  kind: 'inside' | 'surface';
  containerId: string | null;
  worldPos: THREE.Vector3;
}

interface PickupInstance {
  id: string;
  kind: 'fuse' | 'doctor_key' | 'battery' | 'bottle' | 'medkit' | 'note';
  collected: boolean;
  read?: boolean;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  glowMat?: THREE.MeshBasicMaterial | THREE.MeshStandardMaterial;
  baseY: number;
  note?: LoreNote;
  roomName: string;
  containerId?: string | null;
}

interface CeilingLamp {
  bulbMat: THREE.MeshBasicMaterial;
  baseColor: THREE.Color;
  baseIntensity: number;
  hasLight: boolean;
  wx: number;
  wz: number;
  flickerSeed: number;
  isAlwaysRedOnAlarm: boolean;
  broken: boolean;
  currentIntensity: number;
  currentColorHex: number;
}

interface ThrownBottle {
  mesh: THREE.Group;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  alive: boolean;
}

interface GlassShard {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
}

interface RemoteAvatar {
  peerId: string;
  state: RemotePlayerState;
  group: THREE.Group;
  body: THREE.Group;
  hasModel: boolean;
  light: THREE.SpotLight;
  label: THREE.Sprite;
  lastUpdate: number;
  walkPhase: number;
  initialized: boolean;
}

interface EntityTarget {
  peerId: string | null;
  x: number;
  z: number;
  hiding: boolean;
  lockerId: string | null;
  lockerFront: { x: number; z: number } | null;
  holdingBreath: boolean;
  flashlightOn: boolean;
  crouching: boolean;
  breathExhausted: boolean;
}

export class HorrorGameEngine {
  private container: HTMLElement;
  private onHudUpdate: (snap: HudSnapshot) => void;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: TextureBundle;
  private assetLib: GlbAssetLibrary;
  private audio: HorrorAudioEngine;
  private entity: HorrorEntity;

  // Dynamic run group (cleared & rebuilt on restart for fresh random spawns)
  private dynamicGroup: THREE.Group;
  private levelGroup: THREE.Group;

  // Lighting & player flashlight
  private ambientLight: THREE.AmbientLight;
  private hemiLight: THREE.HemisphereLight;
  private flashlight: THREE.SpotLight;
  private flashlightTarget: THREE.Object3D;
  private flashlightFill: THREE.PointLight;
  private flashlightCone: THREE.Mesh;
  private flashlightHand: THREE.Group;
  private dustPoints: THREE.Points;
  private ceilingLamps: CeilingLamp[] = [];
  private lampLightPool: THREE.PointLight[] = [];
  private activeLampPoolCount = 3;
  private freedomLight: THREE.PointLight | null = null;

  // Fuse box & Exit Gate meshes (null on open-stairwell floors like Floor 3!)
  private fuseSlotMeshes: THREE.Mesh[] = [];
  private fuseLedMats: THREE.MeshBasicMaterial[] = [];
  private breakerPivot: THREE.Group | null = null;
  private breakerAngle = -0.65;
  private fuseBoxLight: THREE.PointLight | null = null;
  private fuseBoxHit: THREE.Mesh | null = null;
  private conduitMat: THREE.MeshBasicMaterial | null = null;
  private exitLeftDoor: THREE.Mesh | null = null;
  private exitRightDoor: THREE.Mesh | null = null;
  private exitLight: THREE.PointLight | null = null;
  private exitOpenOffset = 0;
  private floorSceneCache = new Map<FloorId, CachedFloorScene>();

  // World instances
  private staticColliders: AABB[] = [];
  private dynamicColliders: AABB[] = [];
  private stairwells: StairwellZone[] = [];
  private doors: DoorInstance[] = [];
  private doorMap = new Map<string, DoorInstance>();
  private lockers: LockerInstance[] = [];
  private containers: ContainerInstance[] = [];
  private lootAnchors: WorldLootAnchor[] = [];
  private cullableProps: CullableProp[] = [];
  private cullAccum = 0;
  private pickups: PickupInstance[] = [];
  private thrownBottles: ThrownBottle[] = [];
  private glassShards: GlassShard[] = [];

  // Phase & settings
  private phase: GamePhase = 'title';
  private difficulty: Difficulty = 'normal';
  private graphicsQuality: GraphicsQuality = 'medium';
  private startFloorId: FloorId = 'floor3';
  private currentFloorId: FloorId = 'floor3';
  private floorStates: Partial<Record<FloorId, FloorRuntimeState>> = {};
  private floorItemCache: Partial<
    Record<
      FloorId,
      {
        items: (SpawnedItemDef & { anchorWorldPos?: { x: number; y: number; z: number }; containerId?: string | null })[];
        keyRoomName: string;
        totalNotes: number;
      }
    >
  > = {};
  private stairCooldown = 0;
  private devDisableEnemy = false;
  private devFullbright = false;
  private devUnlimitedStamina = false;
  private showBlueprint = false;
  private pointerLocked = false;
  private activeNote: LoreNote | null = null;
  private activePuzzleId: string | null = null;
  private puzzles = new PuzzleManager();
  private puzzlePanels: PuzzlePanelInstance[] = [];
  private isDowned = false;
  private spectatePeerId: string | null = null;
  private revivesRemaining = 2;
  private readNoteIds = new Set<string>();
  private totalNotes = 5;

  // Player state
  private px = 0;
  private pz = 0;
  private py = 1.66;
  private yaw = 0;
  private pitch = 0;
  private flashYaw = 0;
  private flashPitch = 0;
  private bobPhase = 0;
  private stepDistAccum = 0;
  private glassCrunchCooldown = 0;
  private screenShake = 0;
  private damageFlash = 0;
  private adrenalineTimer = 0;

  private health = 2;
  private maxHealth = 2;
  private stamina = 100;
  private staminaExhausted = false;
  private battery = 100;
  private spareBatteries = 1;
  private flashlightOn = true;
  private isCrouching = false;
  private isSprinting = false;
  private isHiding = false;
  private currentLocker: LockerInstance | null = null;
  private hidePeekYaw = 0;
  private hidePeekPitch = 0;
  private holdingBreath = false;
  private breath = 100;
  private breathExhausted = false;
  private noiseLevel = 0;

  // Inventory & progress
  private fusesCarried = 0;
  private fusesInstalled = 0;
  private readonly fusesTotal = 4;
  private hasDoctorKey = false;
  private bottles = 1;
  private readonly maxBottles = 3;
  private medkits = 0;
  private powerActivated = false;
  private exitUnlockProgress = 0;
  private exitOpen = false;
  private keyRoomHint = '';

  // Discovery fog-of-war for blueprint map
  private discoveredTiles: boolean[][] = [];

  // Toast feedback
  private toastText: string | null = null;
  private toastTone: 'neutral' | 'warn' | 'danger' | 'success' = 'neutral';
  private toastTimer = 0;

  // Current raycast target & reusable scratch objects (zero per-frame GC!)
  private focusedAction: { prompt: InteractPrompt; execute: () => void } | null = null;
  private raycaster = new THREE.Raycaster();
  private readonly raycastCenter = new THREE.Vector2(0, 0);
  private readonly raycastTargets: THREE.Object3D[] = [];
  private readonly tempColor = new THREE.Color();
  private readonly drawerBox = new THREE.Box3();
  private readonly _flashDir = new THREE.Vector3();
  private readonly _flashRight = new THREE.Vector3();
  private readonly _flashEuler = new THREE.Euler(0, 0, 0, 'YXZ');
  private readonly _yawEuler = new THREE.Euler(0, 0, 0, 'YXZ');
  private readonly _drawerPosScratch = new THREE.Vector3();
  private cachedLockerPositions = LOCKER_DEFS.map((l) => ({
    x: l.x,
    z: l.z,
    roomId: l.roomId,
  }));
  private interactAccum = 0;

  // Stats
  private runElapsed = 0;
  private bottlesThrown = 0;
  private timesHid = 0;
  private timesSpotted = 0;
  private distanceMeters = 0;
  private damageTaken = 0;
  private causeOfDeath = 'Tertangkap Entitas 09';

  // Jumpscare timer
  private jumpscareTimer = 0;
  private jumpscareStartYaw = 0;

  // Input states
  private keys = new Set<string>();
  private isDraggingLook = false;
  private lastDragX = 0;
  private lastDragY = 0;
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchSprint = false;
  private touchHoldBreath = false;

  // Loop
  private rafId = 0;
  private lastFrameTime = 0;
  private globalTime = 0;
  private hudEmitAccum = 0;
  private disposed = false;

  // Cached sensor values for HUD
  private cachedEntityDist = 50;
  private cachedEmf = 0;
  private cachedStatic = 0;
  private cachedHeartbeat = 0;

  // P2P Co-op
  private net: P2PNetworkManager;
  private netSnap: NetSnapshot = { role: 'offline', status: 'idle', roomCode: '', peerCount: 0, errorText: null };
  private remoteAvatars = new Map<string, RemoteAvatar>();
  private netSendAccum = 0;
  private netEntityAccum = 0;
  private netEntityFloor: FloorId | null = null;
  private netEntityLastAt = -99;
  private netEntityVisible = true;
  private entityTargetPeer: string | null = null;
  private netFloorItems: Partial<Record<FloorId, NonNullable<HorrorGameEngine['floorItemCache'][FloorId]>>> = {};
  private netCollected = new Map<FloorId, Set<string>>();
  private netDoorOverrides = new Map<FloorId, Map<string, { isOpen: boolean; unlocked: boolean; targetAngle: number }>>();
  private netContainerOverrides = new Map<FloorId, Map<string, boolean>>();
  private netFuseProgress = new Map<FloorId, { fusesInstalled: number; powerActivated: boolean }>();

  constructor(container: HTMLElement, onHudUpdate: (snap: HudSnapshot) => void) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.net = new P2PNetworkManager(
      (snap) => {
        this.netSnap = snap;
        if (!this.disposed) this.emitHud();
      },
      (msg, from) => this.handleNetMessage(msg, from),
      (peerId) => {
        this.removeRemoteAvatar(peerId);
        if (this.phase === 'playing') this.showToast('Rekan co-op terputus.', 'warn', 3.0);
      }
    );

    // Renderer (optimized for smooth 60FPS across laptops & iGPUs)
    this.renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    container.appendChild(this.renderer.domElement);

    // Scene & lighter eerie atmospheric fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x05080a);
    this.scene.fog = new THREE.FogExp2(0x06090c, 0.048);

    // Camera (far plane = 48 matches FogExp2 visibility limit for clean frustum trimming!)
    this.camera = new THREE.PerspectiveCamera(
      72,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.08,
      48
    );
    this.scene.add(this.camera);

    // Balanced low cold moonlight/moldy sanatorium ambient (legible silhouettes, never harsh pitch soup!)
    this.ambientLight = new THREE.AmbientLight(0x28363c, 0.62);
    this.scene.add(this.ambientLight);
    this.hemiLight = new THREE.HemisphereLight(0x3a4d54, 0x161a18, 0.4);
    this.scene.add(this.hemiLight);

    // Textures, GLB 3D Asset Library & Audio
    this.textures = createTextureBundle();
    this.assetLib = new GlbAssetLibrary();
    this.audio = new HorrorAudioEngine();

    // Dynamic Flashlight (Warm tungsten beam with optimized 512x512 shadows + subtle volumetric cone)
    this.flashlight = new THREE.SpotLight(0xfff0d4, 7.6, 29, Math.PI * 0.27, 0.58, 1.3);
    this.flashlight.castShadow = true;
    this.flashlight.shadow.mapSize.width = 512;
    this.flashlight.shadow.mapSize.height = 512;
    this.flashlight.shadow.camera.near = 0.25;
    this.flashlight.shadow.camera.far = 22;
    this.flashlight.shadow.bias = -0.0005;
    this.flashlight.shadow.normalBias = 0.04;
    this.flashlightTarget = new THREE.Object3D();
    this.scene.add(this.flashlight, this.flashlightTarget);
    this.flashlight.target = this.flashlightTarget;

    // Gentle spill fill light near player so adjacent doorframe/wall reads naturally when flashlight is ON
    this.flashlightFill = new THREE.PointLight(0xffebd0, 0.85, 6.2, 1.9);
    this.scene.add(this.flashlightFill);

    // Subtle volumetric cone attached to flashlight beam
    const coneGeo = new THREE.ConeGeometry(1.7, 8.2, 16, 1, true);
    coneGeo.translate(0, -4.1, 0);
    coneGeo.rotateX(Math.PI / 2);
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0xffefd2,
      transparent: true,
      opacity: 0.028,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.flashlightCone = new THREE.Mesh(coneGeo, coneMat);
    this.scene.add(this.flashlightCone);

    // Held 3D metallic flashlight in lower-right viewport
    this.flashlightHand = this.buildHeldFlashlight();
    this.camera.add(this.flashlightHand);

    // Floating dust motes across the wing
    this.dustPoints = this.buildDustParticles();
    this.scene.add(this.dustPoints);

    // Build static hospital architecture & props (cached per floor for 0ms glitch-free swaps!)
    this.levelGroup = new THREE.Group();
    this.dynamicGroup = new THREE.Group();
    this.scene.add(this.dynamicGroup);
    this.activateCachedFloorScene(this.currentFloorId);

    // Preload 3D GLB furniture assets and pre-upload all textures + compile shaders once (0ms door/corner stutter!)
    this.assetLib.preloadAll().then(() => {
      if (this.disposed) return;
      this.assetLib.warmUpTextures(this.renderer);
      this.floorSceneCache.forEach((cached) => {
        this.scene.remove(cached.group);
      });
      this.floorSceneCache.clear();
      this.floorItemCache = {};
      this.activateCachedFloorScene(this.currentFloorId);
      this.renderer.compile(this.scene, this.camera);
      if (this.phase === 'playing') {
        this.spawnRunPickups();
      }
    });

    // Auto-optimize default preset to 'low' on touchscreens/mobile Android for smooth 60FPS!
    if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
      this.setGraphicsQuality('low');
    }

    // Instantiate Entity 09
    this.entity = new HorrorEntity(this.textures.fabricDirtyMap);
    this.scene.add(this.entity.root);

    this.initDiscoveredGrid();
    this.bindEvents();

    // Start loop
    this.lastFrameTime = performance.now();
    this.emitHud();
    this.loop(this.lastFrameTime);
  }

  private buildHeldFlashlight(): THREE.Group {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x222628,
      roughness: 0.42,
      metalness: 0.82,
    });
    const gripMat = new THREE.MeshStandardMaterial({
      color: 0x121415,
      roughness: 0.9,
      metalness: 0.15,
    });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.024, 0.24, 12), gripMat);
    body.rotation.x = Math.PI / 2;
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.039, 0.028, 0.07, 12), bodyMat);
    head.rotation.x = Math.PI / 2;
    head.position.z = -0.14;
    const lens = new THREE.Mesh(
      new THREE.CircleGeometry(0.034, 12),
      new THREE.MeshBasicMaterial({ color: 0xfff2d6 })
    );
    lens.position.z = -0.176;
    lens.rotation.y = Math.PI;
    lens.name = 'flash_lens';

    const btn = new THREE.Mesh(
      new THREE.BoxGeometry(0.014, 0.01, 0.026),
      new THREE.MeshStandardMaterial({ color: 0x8f2c24, roughness: 0.5 })
    );
    btn.position.set(0, 0.028, -0.05);

    g.add(body, head, lens, btn);
    g.position.set(0.28, -0.25, -0.38);
    g.rotation.set(0.04, 0.08, 0);
    return g;
  }

  private buildDustParticles(): THREE.Points {
    const count = 180;
    const pos = new Float32Array(count * 3);
    const span = MAP_WIDTH * TILE_SIZE * 0.48;
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * span * 2;
      pos[i * 3 + 1] = 0.25 + Math.random() * (WALL_HEIGHT - 0.5);
      pos[i * 3 + 2] = (Math.random() - 0.5) * span * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xc9d2cf,
      size: 0.042,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    return new THREE.Points(geo, mat);
  }

  private isInsideDownStairBay(gx: number, gz: number): boolean {
    if (EXIT_FACING !== 'W' || !ACTIVE_FLOOR.nextFloorId) return false;
    return gx > EXIT_GRID.x && gx <= EXIT_GRID.x + 3 && Math.abs(gz - EXIT_GRID.z) <= 1;
  }

  private isInsideUpStairBay(gx: number, gz: number): boolean {
    if (!STAIR_UP_GRID) return false;
    return gx >= STAIR_UP_GRID.x - 1 && gx <= STAIR_UP_GRID.x + 1 && Math.abs(gz - STAIR_UP_GRID.z) <= 1;
  }

  private buildStaticHospital(): void {
    const isBasement = ACTIVE_FLOOR.theme === 'basement';
    const activeFloorMap = isBasement ? this.textures.basementFloorMap : this.textures.floorMap;
    const activeFloorBump = isBasement ? this.textures.basementFloorBump : this.textures.floorBump;
    const activeFloorRough = isBasement ? this.textures.basementFloorRough : this.textures.floorRough;
    const activeCeilMap = isBasement ? this.textures.basementCeilingMap : this.textures.ceilingMap;
    const activeCeilBump = isBasement ? this.textures.basementCeilingBump : this.textures.ceilingBump;
    const activeWallMap = isBasement ? this.textures.basementWallMap : this.textures.wallMap;
    const activeWallBump = isBasement ? this.textures.basementWallBump : this.textures.wallBump;
    const activeWallRough = isBasement ? this.textures.basementWallRough : this.textures.wallRough;

    // Instanced floor & ceiling tiles (1 draw call each!) with clean cutouts for vertical stairwells!
    activeFloorMap.repeat.set(1, 1);
    activeFloorBump.repeat.set(1, 1);
    activeFloorRough.repeat.set(1, 1);
    const floorMat = new THREE.MeshStandardMaterial({
      map: activeFloorMap,
      bumpMap: activeFloorBump,
      bumpScale: isBasement ? 0.05 : 0.035,
      roughnessMap: activeFloorRough,
      roughness: isBasement ? 0.72 : 0.85,
      metalness: isBasement ? 0.18 : 0.12,
    });
    activeCeilMap.repeat.set(1, 1);
    activeCeilBump.repeat.set(1, 1);
    const ceilMat = new THREE.MeshStandardMaterial({
      map: activeCeilMap,
      bumpMap: activeCeilBump,
      bumpScale: 0.035,
      roughness: 0.94,
    });

    const floorTiles: { x: number; z: number }[] = [];
    const ceilTiles: { x: number; z: number }[] = [];
    const wallCoords: { x: number; z: number }[] = [];

    for (let z = 0; z < MAP_HEIGHT; z++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        if (RAW_MAP[z][x] === '#') {
          wallCoords.push({ x, z });
          const wp = gridToWorld(x, z);
          const half = TILE_SIZE / 2;
          this.staticColliders.push({
            minX: wp.x - half,
            maxX: wp.x + half,
            minZ: wp.z - half,
            maxZ: wp.z + half,
          });
        } else {
          if (!this.isInsideDownStairBay(x, z)) floorTiles.push({ x, z });
          if (!this.isInsideUpStairBay(x, z)) ceilTiles.push({ x, z });
        }
      }
    }

    const tileDummy = new THREE.Object3D();
    const floorGeo = new THREE.PlaneGeometry(TILE_SIZE, TILE_SIZE);
    floorGeo.rotateX(-Math.PI / 2);
    const floorInst = new THREE.InstancedMesh(floorGeo, floorMat, floorTiles.length);
    floorInst.receiveShadow = true;
    floorTiles.forEach((t, idx) => {
      const wp = gridToWorld(t.x, t.z);
      tileDummy.position.set(wp.x, 0, wp.z);
      tileDummy.rotation.set(0, 0, 0);
      tileDummy.updateMatrix();
      floorInst.setMatrixAt(idx, tileDummy.matrix);
    });
    floorInst.instanceMatrix.needsUpdate = true;
    this.levelGroup.add(floorInst);

    const ceilGeo = new THREE.PlaneGeometry(TILE_SIZE, TILE_SIZE);
    ceilGeo.rotateX(Math.PI / 2);
    const ceilInst = new THREE.InstancedMesh(ceilGeo, ceilMat, ceilTiles.length);
    ceilTiles.forEach((t, idx) => {
      const wp = gridToWorld(t.x, t.z);
      tileDummy.position.set(wp.x, WALL_HEIGHT, wp.z);
      tileDummy.rotation.set(0, 0, 0);
      tileDummy.updateMatrix();
      ceilInst.setMatrixAt(idx, tileDummy.matrix);
    });
    ceilInst.instanceMatrix.needsUpdate = true;
    this.levelGroup.add(ceilInst);

    // Solid Wall tiles (InstancedMesh for crisp 60FPS!)
    const wallMat = new THREE.MeshStandardMaterial({
      map: activeWallMap,
      bumpMap: activeWallBump,
      bumpScale: isBasement ? 0.055 : 0.04,
      roughnessMap: activeWallRough,
      roughness: 0.88,
      metalness: 0.06,
    });
    const wallGeo = new THREE.BoxGeometry(TILE_SIZE, WALL_HEIGHT, TILE_SIZE);
    const wallInst = new THREE.InstancedMesh(wallGeo, wallMat, wallCoords.length);
    wallInst.receiveShadow = true;
    wallInst.castShadow = true;
    const dummy = new THREE.Object3D();
    wallCoords.forEach((wc, idx) => {
      const wp = gridToWorld(wc.x, wc.z);
      dummy.position.set(wp.x, WALL_HEIGHT / 2, wp.z);
      dummy.updateMatrix();
      wallInst.setMatrixAt(idx, dummy.matrix);
    });
    wallInst.instanceMatrix.needsUpdate = true;
    this.levelGroup.add(wallInst);

    // Doors (with full architectural frames & top lintels)
    this.buildDoors();

    // Hiding Lockers
    this.buildLockers();

    // Fuse Box Panel & Exit Gate
    this.buildFuseBoxAndExit();

    // Modular Floor Puzzle Panels (Keypad / Sequence / Timed Hold)
    this.buildPuzzlePanels();

    // Continuous U-Turn School Stairwells (Downward East & Upward West!)
    this.buildSchoolStairwells();

    // Room Furniture & Environmental Props
    this.buildFurnitureAndProps();

    // Decals (blood smears, wall warnings, scratch tallies)
    this.buildDecalsAndSignage();

    // Fluorescent ceiling lamps & subtle atmospheric room accents
    this.buildCeilingLamps();
  }

  /**
   * Builds centered continuous U-Turn Switchback School Stairwells (2 parallel flights + 180° Bordes Tengah)
   * Tightly centered right in the middle of the stairwell archway (width = 3.7m):
   *   lx = 0..1.4 : Upper vestibule (lz = -1.72..-0.10, ly = 0) & Lower vestibule (lz = +0.10..+1.72, ly = -3.5)
   *   lx = 1.4..5.8 : Flight 1 North-center (lz = -1.72..-0.10, ly = 0 -> -1.75) & Flight 2 South-center (lz = +0.10..+1.72, ly = -1.75 -> -3.5)
   *   lx = 5.8..8.3 : Mid-Landing Bordes Tengah (lz = -1.8..+1.8, ly = -1.75)
   */
  private buildSchoolStairwells(): void {
    const stepNosMat = new THREE.MeshStandardMaterial({
      color: 0xd9a832, // High-contrast yellow safety anti-slip nosing strip!
      roughness: 0.55,
      metalness: 0.2,
    });
    const stepDarkEdgeMat = new THREE.MeshStandardMaterial({
      color: 0x1c2022,
      roughness: 0.8,
    });
    const railMat = new THREE.MeshStandardMaterial({
      color: 0x74858a,
      roughness: 0.38,
      metalness: 0.82,
    });

    // Helper: creates wall material with exact world-scale UV repeat matching corridor walls (3.0m x 3.5m per tile!)
    const makeTiledWallMat = (theme: 'clinical' | 'basement', repeatX: number, repeatY: number) => {
      const texSrc = theme === 'basement' ? this.textures.basementWallMap : this.textures.wallMap;
      const mapClone = texSrc.clone();
      mapClone.wrapS = THREE.RepeatWrapping;
      mapClone.wrapT = THREE.RepeatWrapping;
      mapClone.repeat.set(repeatX, repeatY);
      mapClone.needsUpdate = true;
      return new THREE.MeshStandardMaterial({
        map: mapClone,
        roughness: 0.88,
        metalness: 0.06,
      });
    };

    const addSchoolStaircase = (zone: StairwellZone) => {
      this.stairwells.push(zone);
      const g = new THREE.Group();
      g.position.set(zone.originX, zone.yOffset, zone.originZ);
      g.rotation.y = zone.rotY;

      // Resolve exact upper & lower floor themes so BOTH sides of a stairwell look 100% identical during floor swap!
      const upperTheme: 'clinical' | 'basement' =
        zone.mode === 'down'
          ? ACTIVE_FLOOR.theme
          : ACTIVE_FLOOR.prevFloorId
            ? FLOOR_CONFIGS[ACTIVE_FLOOR.prevFloorId].theme
            : ACTIVE_FLOOR.theme;
      const lowerTheme: 'clinical' | 'basement' =
        zone.mode === 'down'
          ? ACTIVE_FLOOR.nextFloorId
            ? FLOOR_CONFIGS[ACTIVE_FLOOR.nextFloorId].theme
            : ACTIVE_FLOOR.theme
          : ACTIVE_FLOOR.theme;

      const stairFloorTex = lowerTheme === 'basement' ? this.textures.basementFloorMap : this.textures.floorMap;
      const concreteMat = new THREE.MeshStandardMaterial({
        map: stairFloorTex,
        color: lowerTheme === 'basement' ? 0x9ca3a0 : 0x8b9496,
        roughness: 0.85,
        metalness: 0.1,
      });

      const upperLongWallMat = makeTiledWallMat(upperTheme, 8.6 / TILE_SIZE, 1);
      const lowerLongWallMat = makeTiledWallMat(lowerTheme, 8.6 / TILE_SIZE, 1);
      const upperCenterSideMat = makeTiledWallMat(upperTheme, 5.85 / TILE_SIZE, 1);
      const lowerCenterSideMat = makeTiledWallMat(lowerTheme, 5.85 / TILE_SIZE, 1);
      const upperEndCapMat = new THREE.MeshStandardMaterial({
        color: upperTheme === 'basement' ? 0x2c302e : 0x5c645a,
        roughness: 0.9,
      });
      const lowerEndCapMat = new THREE.MeshStandardMaterial({
        color: lowerTheme === 'basement' ? 0x2c302e : 0x5c645a,
        roughness: 0.9,
      });
      const upperCenterMats = [
        upperEndCapMat, upperEndCapMat, upperEndCapMat, upperEndCapMat,
        upperCenterSideMat, upperCenterSideMat,
      ];
      const lowerCenterMats = [
        lowerEndCapMat, lowerEndCapMat, lowerEndCapMat, lowerEndCapMat,
        lowerCenterSideMat, lowerCenterSideMat,
      ];
      const upperBackWallMat = makeTiledWallMat(upperTheme, 4.0 / TILE_SIZE, 1);
      const lowerBackWallMat = makeTiledWallMat(lowerTheme, 4.0 / TILE_SIZE, 1);
      const upperHalfFrontMat = makeTiledWallMat(upperTheme, 1.9 / TILE_SIZE, 1);
      const lowerHalfFrontMat = makeTiledWallMat(lowerTheme, 1.9 / TILE_SIZE, 1);
      const upperFullFrontMat = makeTiledWallMat(upperTheme, 4.0 / TILE_SIZE, 1);
      const lowerFullFrontMat = makeTiledWallMat(lowerTheme, 4.0 / TILE_SIZE, 1);

      const upperCeilMat = new THREE.MeshStandardMaterial({
        map: upperTheme === 'basement' ? this.textures.basementCeilingMap : this.textures.ceilingMap,
        roughness: 0.92,
      });
      const lowerCeilMat = new THREE.MeshStandardMaterial({
        map: lowerTheme === 'basement' ? this.textures.basementCeilingMap : this.textures.ceilingMap,
        roughness: 0.92,
      });

      const flightW = 1.62;
      const halfShaft = 1.85; // total stairwell width = 3.7m (perfectly centered in doorway!)

      // 1. Upper Entry Landing slab (lx: 0..1.4, lz: -1.8..+0.08, ly = 0)
      const upperLanding = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.22, 1.9), concreteMat);
      upperLanding.position.set(0.72, -0.11, -0.86);
      upperLanding.receiveShadow = true;
      g.add(upperLanding);

      // 2. Lower Floor Landing slab — ONLY on mode === 'down' (mode === 'up' uses the real floorInst at y=0 to avoid Z-fighting!)
      if (zone.mode === 'down') {
        const lowerLanding = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 1.9), concreteMat);
        lowerLanding.position.set(0.72, -3.61, 0.86);
        lowerLanding.receiveShadow = true;
        g.add(lowerLanding);
      }

      // 3 & 5. Instanced Stairwell Steps (Flight 1 + Flight 2 = 20 steps in just 3 draw calls instead of 60!)
      const steps = 10;
      const runTotal = 4.4;
      const stepRun = runTotal / steps;
      const stepRise = 1.75 / steps;
      const stepInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(stepRun + 0.04, 0.22, flightW),
        concreteMat,
        steps * 2
      );
      stepInst.receiveShadow = true;
      const riserInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.04, stepRise, flightW),
        stepDarkEdgeMat,
        steps * 2
      );
      const nosingInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.065, 0.025, flightW - 0.06),
        stepNosMat,
        steps * 2
      );
      const sDummy = new THREE.Object3D();
      for (let i = 0; i < steps; i++) {
        // Flight 1 (North-center going East)
        const sx1 = 1.4 + (i + 0.5) * stepRun;
        const sy1 = -(i + 1) * stepRise;
        sDummy.position.set(sx1, sy1 - 0.11, -0.92);
        sDummy.updateMatrix();
        stepInst.setMatrixAt(i, sDummy.matrix);
        sDummy.position.set(sx1 - stepRun * 0.49, sy1 + stepRise * 0.5, -0.92);
        sDummy.updateMatrix();
        riserInst.setMatrixAt(i, sDummy.matrix);
        sDummy.position.set(sx1 - stepRun * 0.44, sy1 + 0.008, -0.92);
        sDummy.updateMatrix();
        nosingInst.setMatrixAt(i, sDummy.matrix);

        // Flight 2 (South-center going West)
        const sx2 = 5.8 - (i + 0.5) * stepRun;
        const sy2 = -1.75 - (i + 1) * stepRise;
        sDummy.position.set(sx2, sy2 - 0.11, 0.92);
        sDummy.updateMatrix();
        stepInst.setMatrixAt(steps + i, sDummy.matrix);
        sDummy.position.set(sx2 + stepRun * 0.49, sy2 + stepRise * 0.5, 0.92);
        sDummy.updateMatrix();
        riserInst.setMatrixAt(steps + i, sDummy.matrix);
        sDummy.position.set(sx2 + stepRun * 0.44, sy2 + 0.008, 0.92);
        sDummy.updateMatrix();
        nosingInst.setMatrixAt(steps + i, sDummy.matrix);
      }
      stepInst.instanceMatrix.needsUpdate = true;
      riserInst.instanceMatrix.needsUpdate = true;
      nosingInst.instanceMatrix.needsUpdate = true;
      g.add(stepInst, riserInst, nosingInst);

      // 4. Mid-Landing / Bordes Tengah (lx: 5.8..8.35, lz: -1.8..+1.8, ly = -1.75)
      const bordes = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.26, halfShaft * 2), concreteMat);
      bordes.position.set(7.08, -1.88, 0);
      bordes.receiveShadow = true;
      g.add(bordes);

      // 6. Two-Story Center Dividing Wall (Upper = upperTheme, Lower = lowerTheme, solid end caps!)
      const centerWallUpper = new THREE.Mesh(new THREE.BoxGeometry(5.85, WALL_HEIGHT, 0.22), upperCenterMats);
      centerWallUpper.position.set(2.92, WALL_HEIGHT / 2, 0);
      const centerWallLower = new THREE.Mesh(new THREE.BoxGeometry(5.85, WALL_HEIGHT, 0.22), lowerCenterMats);
      centerWallLower.position.set(2.92, -WALL_HEIGHT / 2, 0);
      g.add(centerWallUpper, centerWallLower);

      // Continuous sloped stairwell ceilings: Upper Floor -> Flight 1 -> Bordes -> Flight 2 -> Lower Floor!
      const railLen = Math.hypot(runTotal, 1.75);
      const slopeAng = Math.atan2(1.75, runTotal);
      const upperDoorCeiling = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.22, flightW + 0.24), upperCeilMat);
      upperDoorCeiling.position.set(0.75, WALL_HEIGHT, -0.92);
      const soffit1 = new THREE.Mesh(new THREE.BoxGeometry(railLen + 0.2, 0.22, flightW + 0.24), upperCeilMat);
      soffit1.rotation.z = -slopeAng;
      soffit1.position.set(3.6, 2.625, -0.92);
      const bordesCeiling = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.22, halfShaft * 2 + 0.3), upperCeilMat);
      bordesCeiling.position.set(7.15, 1.75, 0);
      const soffit2 = new THREE.Mesh(new THREE.BoxGeometry(railLen + 0.2, 0.22, flightW + 0.24), lowerCeilMat);
      soffit2.rotation.z = slopeAng;
      soffit2.position.set(3.6, 0.875, 0.92);
      const lowerDoorCeiling = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.22, flightW + 0.24), lowerCeilMat);
      lowerDoorCeiling.position.set(0.75, 0.0, 0.92);
      g.add(upperDoorCeiling, soffit1, bordesCeiling, soffit2, lowerDoorCeiling);

      // Sloped wall-mounted steel handrails along both walls of Flight 1 & Flight 2
      const rail1 = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, railLen, 6), railMat);
      rail1.rotation.z = Math.PI / 2 - slopeAng;
      rail1.position.set(3.6, -0.88 + 0.92, -0.18);
      const rail2 = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, railLen, 6), railMat);
      rail2.rotation.z = Math.PI / 2 + slopeAng;
      rail2.position.set(3.6, -2.62 + 2.85 - 1.93, 0.18);
      const rail1Out = rail1.clone();
      rail1Out.position.z = -halfShaft + 0.1;
      const rail2Out = rail2.clone();
      rail2Out.position.z = halfShaft - 0.1;
      g.add(rail1, rail2, rail1Out, rail2Out);

      // 7. Tight Enclosed Stairwell Shaft Walls — Split into Upper (WALL_HEIGHT) & Lower (WALL_HEIGHT) stories!
      const backWallUpper = new THREE.Mesh(new THREE.BoxGeometry(0.24, WALL_HEIGHT, halfShaft * 2 + 0.3), upperBackWallMat);
      backWallUpper.position.set(8.42, WALL_HEIGHT / 2, 0);
      const backWallLower = new THREE.Mesh(new THREE.BoxGeometry(0.24, WALL_HEIGHT, halfShaft * 2 + 0.3), lowerBackWallMat);
      backWallLower.position.set(8.42, -WALL_HEIGHT / 2, 0);

      const northShaftUpper = new THREE.Mesh(new THREE.BoxGeometry(8.6, WALL_HEIGHT, 0.24), upperLongWallMat);
      northShaftUpper.position.set(4.25, WALL_HEIGHT / 2, -halfShaft - 0.08);
      const northShaftLower = new THREE.Mesh(new THREE.BoxGeometry(8.6, WALL_HEIGHT, 0.24), lowerLongWallMat);
      northShaftLower.position.set(4.25, -WALL_HEIGHT / 2, -halfShaft - 0.08);

      const southShaftUpper = northShaftUpper.clone();
      southShaftUpper.position.z = halfShaft + 0.08;
      const southShaftLower = northShaftLower.clone();
      southShaftLower.position.z = halfShaft + 0.08;

      const topSlab = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.2, halfShaft * 2 + 0.3), upperCeilMat);
      topSlab.position.set(4.25, WALL_HEIGHT + 0.05, 0);

      // Front closing wall sealing the non-corridor story + half-wall sealing the unused under-stair/over-stair bay!
      const frontWall = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, WALL_HEIGHT, halfShaft * 2 + 0.3),
        zone.mode === 'up' ? upperFullFrontMat : lowerFullFrontMat
      );
      frontWall.position.set(0.02, zone.mode === 'up' ? WALL_HEIGHT / 2 : -WALL_HEIGHT / 2, 0);
      const frontHalfSeal = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, WALL_HEIGHT, halfShaft + 0.15),
        zone.mode === 'up' ? lowerHalfFrontMat : upperHalfFrontMat
      );
      if (zone.mode === 'up') {
        // Seal the unused under-stair space on the left (lz < 0, ly = -3.5..0) so ONLY the ascending stairs are open!
        frontHalfSeal.position.set(0.02, -WALL_HEIGHT / 2, -halfShaft / 2 - 0.02);
      } else {
        // Seal the unused right bay above Flight 2 (lz > 0, ly = 0..+3.5) so ONLY the descending stairs are open!
        frontHalfSeal.position.set(0.02, WALL_HEIGHT / 2, halfShaft / 2 + 0.02);
      }
      g.add(frontHalfSeal);
      // Warm stairwell wall lamp on Bordes back wall
      const lampBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.2, 1.3),
        new THREE.MeshBasicMaterial({ color: 0xffd28a })
      );
      lampBar.position.set(8.26, 0.45, 0);
      // Unobstructed directional school stairwell sign at Bordes Tengah!
      const upNum = zone.mode === 'down' ? ACTIVE_FLOOR.floorNumber : ACTIVE_FLOOR.floorNumber + 1;
      const downNum = zone.mode === 'down' ? ACTIVE_FLOOR.floorNumber - 1 : ACTIVE_FLOOR.floorNumber;
      const signTex = this.textures.makeRoomSign(
        `↑ LANTAI ${upNum}   |   ↓ LANTAI ${downNum}`,
        'TANGGA UTAMA • BORDES TENGAH',
        '#c28238'
      );
      const signMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(2.5, 0.62),
        new THREE.MeshBasicMaterial({ map: signTex })
      );
      signMesh.position.set(8.28, -0.35, 0);
      signMesh.rotation.y = -Math.PI / 2;

      g.add(
        backWallUpper, backWallLower,
        northShaftUpper, northShaftLower,
        southShaftUpper, southShaftLower,
        topSlab, frontWall, lampBar, signMesh
      );
      this.levelGroup.add(g);

      // 8. Static AABB Colliders in World Space
      const addLocalBoxCollider = (minLx: number, maxLx: number, minLz: number, maxLz: number) => {
        if (zone.rotY === 0) {
          this.staticColliders.push({
            minX: zone.originX + minLx,
            maxX: zone.originX + maxLx,
            minZ: zone.originZ + minLz,
            maxZ: zone.originZ + maxLz,
          });
        } else {
          this.staticColliders.push({
            minX: zone.originX - maxLx,
            maxX: zone.originX - minLx,
            minZ: zone.originZ - maxLz,
            maxZ: zone.originZ - minLz,
          });
        }
      };

      // Full-length center wall divider between Flight 1 & Flight 2 (lx = 0..5.85)
      addLocalBoxCollider(0.0, 5.85, -0.15, 0.15);
      // Back wall behind Bordes Tengah + North/South stairwell shaft walls
      addLocalBoxCollider(8.28, 8.65, -halfShaft - 0.2, halfShaft + 0.2);
      addLocalBoxCollider(0.0, 8.65, -halfShaft - 0.25, -halfShaft + 0.05);
      addLocalBoxCollider(0.0, 8.65, halfShaft - 0.05, halfShaft + 0.25);
      // Upper/Lower entry balcony guardrail so player enters the right flight!
      if (zone.mode === 'down') {
        addLocalBoxCollider(0.0, 1.4, 0.06, halfShaft);
      } else {
        addLocalBoxCollider(0.0, 1.4, -halfShaft, -0.06);
      }
    };

    // East Downward Stairwell behind EXIT_GRID (only on floors that connect down to nextFloorId!)
    if (EXIT_FACING === 'W' && ACTIVE_FLOOR.nextFloorId) {
      const ep = gridToWorld(EXIT_GRID.x, EXIT_GRID.z);
      addSchoolStaircase({
        mode: 'down',
        originX: ep.x + TILE_SIZE / 2,
        originZ: ep.z + 0.35,
        yOffset: 0,
        rotY: 0,
      });
    }

    // West Upward Stairwell at STAIR_UP_GRID (originZ + 0.35 aligns outer shaft wall flush at su.z - 1.50!)
    if (STAIR_UP_GRID) {
      const su = gridToWorld(STAIR_UP_GRID.x, STAIR_UP_GRID.z);
      addSchoolStaircase({
        mode: 'up',
        originX: su.x + TILE_SIZE * 1.5,
        originZ: su.z + 0.35,
        yOffset: 3.5,
        rotY: Math.PI,
      });
    }
  }

  /**
   * Computes exact vertical surface height (floor Y) when walking on any flight or Bordes of a School Stairwell!
   */
  private computeStairwellSurfaceY(wx: number, wz: number): number {
    for (let i = 0; i < this.stairwells.length; i++) {
      const sw = this.stairwells[i];
      const lx = sw.rotY === 0 ? wx - sw.originX : sw.originX - wx;
      const lz = sw.rotY === 0 ? wz - sw.originZ : sw.originZ - wz;
      if (lx < -0.1 || lx > 8.6 || Math.abs(lz) > 4.3) continue;

      let ly = 0;
      if (lx >= 5.8) {
        // Mid-Landing / Bordes Tengah (flat -1.75m)
        ly = -1.75;
      } else if (lz < 0) {
        // Flight 1 (North): ly = 0 at lx <= 1.4 -> -1.75 at lx = 5.8
        const t = Math.max(0, Math.min(1, (lx - 1.4) / 4.4));
        ly = -1.75 * t;
      } else {
        // Flight 2 (South): ly = -1.75 at lx = 5.8 -> -3.50 at lx <= 1.4
        const t = Math.max(0, Math.min(1, (5.8 - lx) / 4.4));
        ly = -1.75 - 1.75 * t;
      }
      return sw.yOffset + ly;
    }
    return 0;
  }

  private buildDoors(): void {
    const defs = extractDoors();
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x1e2421,
      roughness: 0.72,
      metalness: 0.35,
    });
    const lintelMat = new THREE.MeshStandardMaterial({
      map: this.textures.wallMap,
      color: 0x6f7468,
      roughness: 0.9,
    });

    const doorW = 1.48;
    const doorH = 2.48;
    const doorThick = 0.09;
    const sideWallW = (TILE_SIZE - doorW) / 2;

    defs.forEach((d) => {
      const wp = gridToWorld(d.x, d.z);
      const holder = new THREE.Group();
      holder.position.set(wp.x, 0, wp.z);
      if (d.orientation === 'V') {
        holder.rotation.y = Math.PI / 2;
      }

      // Narrow side walls bridging doorway gap cleanly to adjacent tile walls
      const leftJamb = new THREE.Mesh(
        new THREE.BoxGeometry(sideWallW, WALL_HEIGHT, 0.32),
        lintelMat
      );
      leftJamb.position.set(-(doorW / 2 + sideWallW / 2), WALL_HEIGHT / 2, 0);
      leftJamb.receiveShadow = true;
      const rightJamb = leftJamb.clone();
      rightJamb.position.x = doorW / 2 + sideWallW / 2;

      // Top transom above door
      const transomH = WALL_HEIGHT - doorH;
      const transom = new THREE.Mesh(
        new THREE.BoxGeometry(doorW, transomH, 0.32),
        lintelMat
      );
      transom.position.set(0, doorH + transomH / 2, 0);

      // Metal frame strips
      const fLeft = new THREE.Mesh(new THREE.BoxGeometry(0.08, doorH, 0.36), frameMat);
      fLeft.position.set(-doorW / 2, doorH / 2, 0);
      const fRight = fLeft.clone();
      fRight.position.x = doorW / 2;
      const fTop = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.16, 0.09, 0.36), frameMat);
      fTop.position.set(0, doorH, 0);

      holder.add(leftJamb, rightJamb, transom, fLeft, fRight, fTop);

      // Door hinge pivot on left side
      const pivot = new THREE.Group();
      pivot.position.set(-doorW / 2 + 0.04, 0, 0);
      holder.add(pivot);

      const doorMat = new THREE.MeshStandardMaterial({
        map: d.locked ? this.textures.doorLockedMap : this.textures.doorWoodMap,
        roughness: 0.72,
        metalness: 0.18,
      });
      const leaf = new THREE.Mesh(
        new THREE.BoxGeometry(doorW - 0.08, doorH - 0.04, doorThick),
        doorMat
      );
      leaf.position.set((doorW - 0.08) / 2, doorH / 2, 0);
      leaf.castShadow = true;
      leaf.receiveShadow = true;
      leaf.userData = { interactType: 'door', id: d.id };
      pivot.add(leaf);

      // Add red/amber status indicator above locked Ruang Dokter door
      if (d.locked) {
        const badge = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.08, 0.42),
          new THREE.MeshBasicMaterial({ color: 0xcc3322 })
        );
        badge.position.set(0, doorH + 0.14, 0);
        badge.name = 'lock_led';
        holder.add(badge);
      }

      // Add static colliders for the narrow side jambs so player cleanly walks through door opening
      const jambThick = 0.22;
      if (d.orientation === 'H') {
        this.staticColliders.push(
          {
            minX: wp.x - TILE_SIZE / 2,
            maxX: wp.x - doorW / 2 + 0.05,
            minZ: wp.z - jambThick,
            maxZ: wp.z + jambThick,
          },
          {
            minX: wp.x + doorW / 2 - 0.05,
            maxX: wp.x + TILE_SIZE / 2,
            minZ: wp.z - jambThick,
            maxZ: wp.z + jambThick,
          }
        );
      } else {
        this.staticColliders.push(
          {
            minX: wp.x - jambThick,
            maxX: wp.x + jambThick,
            minZ: wp.z - TILE_SIZE / 2,
            maxZ: wp.z - doorW / 2 + 0.05,
          },
          {
            minX: wp.x - jambThick,
            maxX: wp.x + jambThick,
            minZ: wp.z + doorW / 2 - 0.05,
            maxZ: wp.z + TILE_SIZE / 2,
          }
        );
      }

      this.levelGroup.add(holder);

      const inst: DoorInstance = {
        id: d.id,
        gx: d.x,
        gz: d.z,
        orientation: d.orientation,
        locked: d.locked,
        unlocked: !d.locked,
        isOpen: false,
        angle: 0,
        targetAngle: 0,
        pivot,
        hitMesh: leaf,
        wx: wp.x,
        wz: wp.z,
      };
      this.doors.push(inst);
      this.doorMap.set(`${d.x},${d.z}`, inst);
    });
  }

  private buildLockers(): void {
    const sideMat = new THREE.MeshStandardMaterial({
      map: this.textures.lockerSideMap,
      roughness: 0.62,
      metalness: 0.55,
      side: THREE.DoubleSide,
    });
    const frontMat = new THREE.MeshStandardMaterial({
      map: this.textures.lockerFrontMap,
      roughness: 0.56,
      metalness: 0.58,
    });
    const slatMat = new THREE.MeshStandardMaterial({
      color: 0x161b1c,
      roughness: 0.52,
      metalness: 0.78,
    });
    const botMat = new THREE.MeshStandardMaterial({
      color: 0x0b0f10,
      roughness: 0.9,
    });
    const tagGlowMat = new THREE.MeshBasicMaterial({ color: 0x678a7f });
    const invisibleHitMat = new THREE.MeshBasicMaterial({ visible: false });

    const lW = 0.88;
    const lH = 2.18;
    const lD = 0.72;
    const wallPush = TILE_SIZE / 2 - lD / 2 - 0.04;

    LOCKER_DEFS.forEach((def) => {
      const tileW = gridToWorld(def.x, def.z);
      let wx = tileW.x;
      let wz = tileW.z;
      let rotY = 0; // local +Z is front
      let outYaw = 0; // Three.js camera forward is -Z when yaw=0!
      let fx = 0;
      let fz = 0;

      if (def.facing === 'S') {
        wz -= wallPush;
        rotY = 0;
        fx = 0; fz = 1;
        outYaw = Math.PI;
      } else if (def.facing === 'N') {
        wz += wallPush;
        rotY = Math.PI;
        fx = 0; fz = -1;
        outYaw = 0;
      } else if (def.facing === 'E') {
        wx -= wallPush;
        rotY = Math.PI / 2;
        fx = 1; fz = 0;
        outYaw = -Math.PI / 2;
      } else {
        wx += wallPush;
        rotY = -Math.PI / 2;
        fx = -1; fz = 0;
        outYaw = Math.PI / 2;
      }

      const g = new THREE.Group();
      g.position.set(wx, 0, wz);
      g.rotation.y = rotY;

      // Hollow 5-sided locker shell (no front inner wall so camera sees cleanly out through 3D louver slats!)
      const back = new THREE.Mesh(new THREE.BoxGeometry(lW, lH, 0.04), sideMat);
      back.position.set(0, lH / 2, -lD / 2 + 0.02);
      const left = new THREE.Mesh(new THREE.BoxGeometry(0.04, lH, lD), sideMat);
      left.position.set(-lW / 2 + 0.02, lH / 2, 0);
      const right = left.clone();
      right.position.x = lW / 2 - 0.02;
      const top = new THREE.Mesh(new THREE.BoxGeometry(lW, 0.04, lD), sideMat);
      top.position.set(0, lH - 0.02, 0);
      const bot = new THREE.Mesh(new THREE.BoxGeometry(lW, 0.04, lD), botMat);
      bot.position.set(0, 0.02, 0);
      g.add(back, left, right, top, bot);

      // Hinged 3D front door with REAL open peek window (y = 1.42..1.82) & 3 horizontal louver slats (from (1)!)
      const doorPivot = new THREE.Group();
      doorPivot.position.set(-lW / 2 + 0.02, 0, lD / 2 - 0.02);
      const dw = lW - 0.04;

      // Lower solid door section (y = 0..1.42)
      const lower = new THREE.Mesh(new THREE.BoxGeometry(dw, 1.42, 0.04), frontMat);
      lower.position.set(dw / 2, 0.71, 0);
      lower.receiveShadow = true;
      // Upper solid door section (y = 1.82..2.18)
      const upper = new THREE.Mesh(new THREE.BoxGeometry(dw, 0.36, 0.04), frontMat);
      upper.position.set(dw / 2, 2.0, 0);
      // Left & right narrow pillars flanking peek window
      const pL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.04), sideMat);
      pL.position.set(0.07, 1.62, 0);
      const pR = pL.clone();
      pR.position.x = dw - 0.07;
      doorPivot.add(lower, upper, pL, pR);

      // 3 horizontal 3D metal louver slats across eye-level peek window!
      for (let s = 0; s < 3; s++) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(dw - 0.24, 0.024, 0.045), slatMat);
        slat.position.set(dw / 2, 1.5 + s * 0.115, 0);
        doorPivot.add(slat);
      }

      // Faint sage reflection strip so player spots lockers cleanly in low light
      const tagGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.045), tagGlowMat);
      tagGlow.position.set(dw / 2, 1.28, 0.024);
      doorPivot.add(tagGlow);

      // Invisible full-door hit box for effortless crosshair interaction
      const hitBox = new THREE.Mesh(new THREE.BoxGeometry(dw, lH, 0.06), invisibleHitMat);
      hitBox.position.set(dw / 2, lH / 2, 0);
      hitBox.userData = { interactType: 'locker', id: def.id };
      doorPivot.add(hitBox);

      g.add(doorPivot);
      this.levelGroup.add(g);

      const halfX = def.facing === 'E' || def.facing === 'W' ? lD / 2 : lW / 2;
      const halfZ = def.facing === 'E' || def.facing === 'W' ? lW / 2 : lD / 2;

      const inst: LockerInstance = {
        def,
        wx,
        wz,
        insidePos: new THREE.Vector3(wx + fx * 0.08, 1.61, wz + fz * 0.08),
        frontPos: new THREE.Vector3(wx + fx * 0.96, 1.66, wz + fz * 0.96),
        outYaw,
        doorPivot,
        doorAngle: 0,
        hitMesh: hitBox,
        aabb: {
          minX: wx - halfX,
          maxX: wx + halfX,
          minZ: wz - halfZ,
          maxZ: wz + halfZ,
          tag: def.id,
        },
      };
      this.lockers.push(inst);
    });
  }

  private buildFuseBoxAndExit(): void {
    // Open-stairwell floors (like Floor 3) have NO iron gate or fuse box blocking the stairs!
    if (!ACTIVE_FLOOR.hasExitGate) {
      this.breakerPivot = null;
      this.fuseBoxLight = null;
      this.fuseBoxHit = null;
      this.conduitMat = null;
      this.exitLeftDoor = null;
      this.exitRightDoor = null;
      this.exitLight = null;
      this.freedomLight = null;
      return;
    }

    // 1. PANEL SEKERING (supports any cardinal wall via FUSE_BOX_FACING!)
    const fp = gridToWorld(FUSE_BOX_GRID.x, FUSE_BOX_GRID.z);
    const panelGroup = new THREE.Group();
    const wallOff = TILE_SIZE / 2 - 0.14;
    let pOffX = 0;
    let pOffZ = 0;
    let pRotY = 0; // local -Z faces into the room!
    let lOffX = 0;
    let lOffZ = 0;
    if (FUSE_BOX_FACING === 'N') {
      pOffZ = wallOff;
      pRotY = 0;
      lOffZ = -0.65;
    } else if (FUSE_BOX_FACING === 'S') {
      pOffZ = -wallOff;
      pRotY = Math.PI;
      lOffZ = 0.65;
    } else if (FUSE_BOX_FACING === 'W') {
      pOffX = wallOff;
      pRotY = Math.PI / 2;
      lOffX = -0.65;
    } else {
      pOffX = -wallOff;
      pRotY = -Math.PI / 2;
      lOffX = 0.65;
    }
    panelGroup.position.set(fp.x + pOffX, 1.48, fp.z + pOffZ);
    panelGroup.rotation.y = pRotY;

    const boxMat = new THREE.MeshStandardMaterial({
      color: 0x2a3133,
      roughness: 0.55,
      metalness: 0.72,
    });
    const casing = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.02, 0.24), boxMat);
    casing.userData = { interactType: 'fusebox' };
    panelGroup.add(casing);
    this.fuseBoxHit = casing;

    const recess = new THREE.Mesh(
      new THREE.BoxGeometry(0.98, 0.72, 0.05),
      new THREE.MeshStandardMaterial({ color: 0x101415, roughness: 0.85 })
    );
    recess.position.set(0, -0.02, -0.11);
    panelGroup.add(recess);

    const signTex = this.textures.makeRoomSign('PANEL DAYA', 'PASANG 4 SEKERING UTAMA', '#a86b24');
    const signMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 0.38),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.65 })
    );
    signMesh.position.set(0, 0.76, -0.02);
    signMesh.rotation.y = Math.PI;
    panelGroup.add(signMesh);

    this.fuseSlotMeshes = [];
    this.fuseLedMats = [];
    for (let i = 0; i < 4; i++) {
      const sx = -0.34 + i * 0.19;
      const clipMat = new THREE.MeshStandardMaterial({ color: 0x8f6b3a, metalness: 0.85, roughness: 0.35 });
      const topClip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.08), clipMat);
      topClip.position.set(sx, 0.12, -0.14);
      const botClip = topClip.clone();
      botClip.position.y = -0.16;
      panelGroup.add(topClip, botClip);

      const fuseMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.036, 0.28, 10),
        new THREE.MeshStandardMaterial({
          color: 0x3bd4a7,
          emissive: 0x1ca880,
          emissiveIntensity: 0.9,
          roughness: 0.3,
        })
      );
      fuseMesh.position.set(sx, -0.02, -0.15);
      fuseMesh.visible = false;
      panelGroup.add(fuseMesh);
      this.fuseSlotMeshes.push(fuseMesh);

      const ledMat = new THREE.MeshBasicMaterial({ color: 0xcc2b22 });
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), ledMat);
      led.position.set(sx, 0.25, -0.13);
      panelGroup.add(led);
      this.fuseLedMats.push(ledMat);
    }

    this.breakerPivot = new THREE.Group();
    this.breakerPivot.position.set(0.38, -0.02, -0.14);
    const arm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.32, 8),
      new THREE.MeshStandardMaterial({ color: 0x8e9597, metalness: 0.85, roughness: 0.3 })
    );
    arm.position.set(0, 0.14, -0.04);
    const grip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 0.14, 10),
      new THREE.MeshStandardMaterial({ color: 0xb52b21, roughness: 0.45 })
    );
    grip.rotation.z = Math.PI / 2;
    grip.position.set(0, 0.29, -0.04);
    this.breakerPivot.add(arm, grip);
    this.breakerPivot.rotation.x = this.breakerAngle;
    panelGroup.add(this.breakerPivot);

    this.fuseBoxLight = new THREE.PointLight(0xff9b3d, 1.55, 6.5, 1.8);
    this.fuseBoxLight.position.set(fp.x + pOffX + lOffX, 2.05, fp.z + pOffZ + lOffZ);
    this.levelGroup.add(panelGroup, this.fuseBoxLight);

    // Visual power conduit pipe routed cleanly HIGH ABOVE the door frame (y = 2.95, never across the doorway!)
    const ep = gridToWorld(EXIT_GRID.x, EXIT_GRID.z);
    this.conduitMat = new THREE.MeshBasicMaterial({ color: 0x5c201a });
    const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.35, 8), this.conduitMat);
    riser.position.set(fp.x + pOffX, 2.28, fp.z + pOffZ);
    this.levelGroup.add(riser);
    if (EXIT_FACING === 'W' || EXIT_FACING === 'E') {
      const conduitLen = Math.max(1.2, Math.abs(ep.z - fp.z));
      const conduit = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.032, conduitLen, 8),
        this.conduitMat
      );
      conduit.rotation.x = Math.PI / 2;
      conduit.position.set(fp.x + pOffX, 2.95, (fp.z + ep.z) / 2);
      this.levelGroup.add(conduit);
    } else {
      const conduitLen = Math.max(1.2, Math.abs(ep.x - fp.x));
      const conduit = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.032, conduitLen, 8),
        this.conduitMat
      );
      conduit.rotation.z = Math.PI / 2;
      conduit.position.set((fp.x + ep.x) / 2, 2.95, fp.z + pOffZ);
      this.levelGroup.add(conduit);
    }

    // 2. HEAVY IRON EXIT / STAIRWELL GATE (local group rotated by EXIT_FACING!)
    const exitGroup = new THREE.Group();
    exitGroup.position.set(ep.x, 0, ep.z);
    if (EXIT_FACING === 'W') {
      exitGroup.rotation.y = Math.PI / 2;
    } else if (EXIT_FACING === 'E') {
      exitGroup.rotation.y = -Math.PI / 2;
    } else if (EXIT_FACING === 'S') {
      exitGroup.rotation.y = Math.PI;
    }

    const localGateZ = -TILE_SIZE / 2 + 0.24;
    const gateMat = new THREE.MeshStandardMaterial({
      map: this.textures.exitGateMap,
      roughness: 0.58,
      metalness: 0.65,
    });
    const halfW = TILE_SIZE * 0.5;
    const gateH = 2.85;
    const gateBaseMat = new THREE.MeshStandardMaterial({
      color: 0x24292b,
      roughness: 0.62,
      metalness: 0.68,
    });

    const makeGateFacePlane = (uStart: number, uEnd: number) => {
      const pGeo = new THREE.PlaneGeometry(halfW, gateH);
      const uv = pGeo.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        uv.setX(i, uStart + uv.getX(i) * (uEnd - uStart));
      }
      const pMesh = new THREE.Mesh(pGeo, gateMat);
      pMesh.rotation.y = Math.PI;
      pMesh.position.z = -0.116;
      return pMesh;
    };

    const leftGeo = new THREE.BoxGeometry(halfW, gateH, 0.22);
    this.exitLeftDoor = new THREE.Mesh(leftGeo, gateBaseMat);
    this.exitLeftDoor.position.set(-halfW / 2, gateH / 2, localGateZ);
    this.exitLeftDoor.userData = { interactType: 'exit' };
    this.exitLeftDoor.add(makeGateFacePlane(0.5, 1.0));

    const rightGeo = new THREE.BoxGeometry(halfW, gateH, 0.22);
    this.exitRightDoor = new THREE.Mesh(rightGeo, gateBaseMat);
    this.exitRightDoor.position.set(halfW / 2, gateH / 2, localGateZ);
    this.exitRightDoor.userData = { interactType: 'exit' };
    this.exitRightDoor.add(makeGateFacePlane(0.0, 0.5));

    this.freedomLight = new THREE.PointLight(0x7ee8d4, 0, 9.0);
    this.freedomLight.position.set(0, 2.2, 0.9);

    const exitTransom = new THREE.Mesh(
      new THREE.BoxGeometry(TILE_SIZE, WALL_HEIGHT - gateH, 0.4),
      new THREE.MeshStandardMaterial({ color: 0x1a1e1f, roughness: 0.8 })
    );
    exitTransom.position.set(0, gateH + (WALL_HEIGHT - gateH) / 2, localGateZ);

    const exitSign = new THREE.Mesh(
      new THREE.BoxGeometry(1.12, 0.38, 0.14),
      new THREE.MeshBasicMaterial({ map: this.textures.exitSignMap })
    );
    exitSign.position.set(0, gateH + 0.25, localGateZ - 0.22);

    this.exitLight = new THREE.PointLight(0xff2c22, 1.8, 7.5, 1.8);
    this.exitLight.position.set(0, 2.85, localGateZ - 0.55);

    exitGroup.add(
      this.exitLeftDoor,
      this.exitRightDoor,
      exitTransom,
      exitSign,
      this.exitLight,
      this.freedomLight
    );

    // Bright misty outdoor freedom backdrop behind the final Basement Exit Door!
    if (!ACTIVE_FLOOR.nextFloorId) {
      const freedomBack = new THREE.Mesh(
        new THREE.PlaneGeometry(TILE_SIZE + 0.8, WALL_HEIGHT),
        new THREE.MeshBasicMaterial({ color: 0xb7d8e0 })
      );
      freedomBack.position.set(0, WALL_HEIGHT / 2, TILE_SIZE * 1.1);
      freedomBack.rotation.y = Math.PI;
      exitGroup.add(freedomBack);
    }

    this.levelGroup.add(exitGroup);
  }

  private buildPuzzlePanels(): void {
    const defs = FLOOR_PUZZLE_ANCHORS[this.currentFloorId] ?? [];
    for (const def of defs) {
      // item_slot fusebox uses the dedicated fusebox geometry built in buildFuseBoxAndExit()
      if (def.kind === 'item_slot') continue;

      const wp = gridToWorld(def.gx, def.gz);
      const wallOff = TILE_SIZE / 2 - 0.14;
      let offX = 0;
      let offZ = 0;
      let rotY = 0;
      if (def.facing === 'N') {
        offZ = wallOff;
        rotY = 0;
      } else if (def.facing === 'S') {
        offZ = -wallOff;
        rotY = Math.PI;
      } else if (def.facing === 'W') {
        offX = wallOff;
        rotY = Math.PI / 2;
      } else {
        offX = -wallOff;
        rotY = -Math.PI / 2;
      }

      const group = new THREE.Group();
      group.position.set(wp.x + offX, 1.44, wp.z + offZ);
      group.rotation.y = rotY;

      const bodyMat = new THREE.MeshStandardMaterial({
        color: def.kind === 'keypad' ? 0x202c32 : def.kind === 'sequence' ? 0x382820 : 0x2a2f2a,
        roughness: 0.52,
        metalness: 0.68,
      });
      const casing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.14), bodyMat);
      casing.userData = { interactType: 'puzzle', id: def.id };
      group.add(casing);

      // Attach PSX alarm/padlock GLB detail if preloaded
      const panelGlbKey: GlbAssetKey = def.kind === 'keypad' ? 'psx_combo_padlock' : 'psx_alarm_panel';
      if (this.assetLib.isLoaded(panelGlbKey)) {
        const inst = this.assetLib.instantiate(panelGlbKey);
        inst.root.position.set(0, -0.22, -0.1);
        inst.root.rotation.y = Math.PI;
        group.add(inst.root);
      }

      const screenMat = new THREE.MeshStandardMaterial({
        color: 0x0b1618,
        emissive: 0x0d3630,
        emissiveIntensity: 0.65,
        roughness: 0.35,
      });
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.16), screenMat);
      screen.position.set(0, 0.12, -0.075);
      screen.rotation.y = Math.PI;
      group.add(screen);

      const ledMat = new THREE.MeshBasicMaterial({ color: 0xe68a2e });
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), ledMat);
      led.position.set(0.15, 0.21, -0.075);
      group.add(led);

      this.levelGroup.add(group);
      this.puzzlePanels.push({
        puzzleId: def.id,
        wx: wp.x + offX,
        wz: wp.z + offZ,
        hitMesh: casing,
        ledMat,
      });
    }
  }

  private updatePuzzlePanelVisuals(): void {
    for (const panel of this.puzzlePanels) {
      const st = this.puzzles.getPuzzle(panel.puzzleId);
      if (!st) continue;
      panel.ledMat.color.setHex(st.status === 'solved' ? 0x36f59e : 0xe68a2e);
    }
  }

  private buildFurnitureAndProps(): void {
    const steelMat = new THREE.MeshStandardMaterial({
      map: this.textures.metalRustMap,
      color: 0x5c6768,
      roughness: 0.52,
      metalness: 0.72,
    });
    const darkMetal = new THREE.MeshStandardMaterial({
      color: 0x222728,
      roughness: 0.55,
      metalness: 0.78,
    });
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x3f3328,
      roughness: 0.85,
      metalness: 0.06,
    });
    const sheetMat = new THREE.MeshStandardMaterial({
      map: this.textures.fabricDirtyMap,
      roughness: 0.94,
    });
    const crtGlow = new THREE.MeshBasicMaterial({ color: 0x4bc6d9 });
    const turbineMat = new THREE.MeshStandardMaterial({
      color: 0x5d4c2c,
      roughness: 0.58,
      metalness: 0.65,
    });

    const glbPropMap: Partial<Record<(typeof PROPS)[number]['kind'], GlbAssetKey>> = {
      glb_file_cabinet: 'file_cabinet_larger',
      glb_bookcase: 'book_case_with_back',
      glb_desk: 'desk2_alt3_weathered',
      glb_desk_corner: 'desk2_corner_weathered',
      bed: 'hospital_bed',
      wheelchair: 'wheelchair',
      cart: 'medicine_trolley',
      stretcher: 'stretcher_trolley',
      bench: 'waiting_chairs_row',
      iv_stand: 'iv_stand',
      bp_monitor: 'bp_monitor_stand',
      oxygen_trolley: 'oxygen_cylinder_trolley',
      overbed_table: 'overbed_table',
      ward_locker: 'ward_locker',
      privacy_screen: 'privacy_screen',
      debris_pile: 'debris_pile',
      // Scope 1: Replace procedural lab, hospital, and utility props with real GLB models
      cryo_tank: 'psx_specimen_tank',
      server_rack: 'server_rack',
      crt_desk: 'psx_microscope_station',
      chem_shelf: 'lab_cabinet_hazard',
      operating_table: 'lab_table_island',
      morgue_rack: 'psx_sample_freezer',
      generator: 'gas_cylinder_rack',
      cabinet: 'lab_fume_hood',
      desk: 'lab_desk',
    };

    for (const p of PROPS) {
      const base = gridToWorld(p.gx, p.gz);
      const px = base.x + (p.offsetX ?? 0);
      const pz = base.z + (p.offsetZ ?? 0);
      const g = new THREE.Group();
      g.position.set(px, 0, pz);
      g.rotation.y = p.rotY;

      const glbKey = glbPropMap[p.kind];
      if (glbKey) {
        const inst = this.assetLib.instantiate(glbKey);
        g.add(inst.root);
        g.updateMatrixWorld(true);

        const roomName = getRoomNameAt(p.gx, p.gz);
        const isLockedRoom = ROOM_ZONES.some(
          (r) => r.isLocked && p.gx >= r.minX && p.gx <= r.maxX && p.gz >= r.minZ && p.gz <= r.maxZ
        );

        inst.drawers.forEach((d, dIdx) => {
          const containerId = `cnt_${ACTIVE_FLOOR.id}_${p.gx}_${p.gz}_${d.name}_${this.containers.length}`;
          const hitBox = new THREE.Mesh(
            new THREE.BoxGeometry(d.frontHitSize.x, d.frontHitSize.y, d.frontHitSize.z),
            new THREE.MeshBasicMaterial({ visible: false })
          );
          hitBox.position.copy(d.frontHitCenter);
          hitBox.userData = { interactType: 'container', id: containerId };
          d.object.add(hitBox);

          const drawerWorldCenter = d.frontHitCenter.clone().applyMatrix4(d.object.matrixWorld);
          this.containers.push({
            id: containerId,
            label: `${d.label}`,
            wx: drawerWorldCenter.x,
            wz: drawerWorldCenter.z,
            isOpen: false,
            openProgress: 0,
            drawerObj: d.object,
            baseZ: d.baseZ,
            slideDist: d.slideDist,
            hitMesh: hitBox,
            insideAnchorLocal: d.insideAnchorLocal,
            cachedAabb: null,
          });

          if (d.insideAnchorLocal) {
            const worldPos = d.insideAnchorLocal.clone().applyMatrix4(d.object.matrixWorld);
            this.lootAnchors.push({
              id: `anc_${ACTIVE_FLOOR.id}_${p.gx}_${p.gz}_${d.name}_${dIdx}`,
              gx: p.gx,
              gz: p.gz,
              roomName,
              isLockedRoom,
              kind: 'inside',
              containerId,
              worldPos,
            });
          }
        });

        inst.surfaceAnchors.forEach((a, aIdx) => {
          const worldPos = a.localPos.clone().applyMatrix4(g.matrixWorld);
          this.lootAnchors.push({
            id: `anc_${ACTIVE_FLOOR.id}_${p.gx}_${p.gz}_${a.name}_${aIdx}`,
            gx: p.gx,
            gz: p.gz,
            roomName,
            isLockedRoom,
            kind: 'surface',
            containerId: null,
            worldPos,
          });
        });

        this.levelGroup.add(g);
        this.cullableProps.push({ group: g, wx: px, wz: pz });
        if (p.collides) {
          // Exact world-space AABB matching the GLB model's real width, depth & rotation (no clipping edges!)
          const propBox = new THREE.Box3().setFromObject(inst.root);
          if (!propBox.isEmpty()) {
            const pad = 0.04;
            this.staticColliders.push({
              minX: propBox.min.x + pad,
              maxX: propBox.max.x - pad,
              minZ: propBox.min.z + pad,
              maxZ: propBox.max.z - pad,
            });
          } else if (p.radius) {
            this.staticColliders.push({
              minX: px - p.radius,
              maxX: px + p.radius,
              minZ: pz - p.radius,
              maxZ: pz + p.radius,
            });
          }
        }
        continue;
      }

      switch (p.kind) {
        case 'bed': {
          const frame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.1, 1.9), steelMat);
          frame.position.y = 0.5;
          const mattress = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.16, 1.82), sheetMat);
          mattress.position.y = 0.62;
          mattress.receiveShadow = true;
          const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.11, 0.34), sheetMat);
          pillow.position.set(0.05, 0.73, -0.64);
          pillow.rotation.y = 0.14;
          const headB = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.65, 0.06), darkMetal);
          headB.position.set(0, 0.78, -0.94);
          const footB = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.45, 0.06), darkMetal);
          footB.position.set(0, 0.66, 0.94);
          g.add(frame, mattress, pillow, headB, footB);
          for (const [lx, lz] of [[-0.42, -0.88], [0.42, -0.88], [-0.42, 0.88], [0.42, 0.88]]) {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), darkMetal);
            leg.position.set(lx, 0.25, lz);
            g.add(leg);
          }
          break;
        }
        case 'desk':
        case 'crt_desk': {
          const top = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.08, 0.72), woodMat);
          top.position.y = 0.78;
          top.receiveShadow = true;
          const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.74, 0.66), darkMetal);
          sideL.position.set(-0.48, 0.37, 0);
          const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.74, 0.66), darkMetal);
          sideR.position.set(0.6, 0.37, 0);
          g.add(top, sideL, sideR);

          if (p.kind === 'crt_desk') {
            [-0.28, 0.26].forEach((mx, i) => {
              const mon = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.36), darkMetal);
              mon.position.set(mx, 0.99, -0.08);
              mon.rotation.y = i === 0 ? 0.18 : -0.14;
              g.add(mon);
              const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.25), crtGlow);
              scr.position.set(0, 0.01, 0.185);
              mon.add(scr);
            });
          }
          break;
        }
        case 'cabinet': {
          const body = new THREE.Mesh(new THREE.BoxGeometry(0.64, 1.62, 0.58), steelMat);
          body.position.y = 0.81;
          g.add(body);
          for (let d = 0; d < 4; d++) {
            const handle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.04), darkMetal);
            handle.position.set(0, 0.24 + d * 0.36, 0.3);
            g.add(handle);
          }
          break;
        }
        case 'cart': {
          const t1 = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.04, 0.48), steelMat);
          t1.position.y = 0.78;
          const t2 = t1.clone();
          t2.position.y = 0.32;
          g.add(t1, t2);
          for (const [lx, lz] of [[-0.34, -0.2], [0.34, -0.2], [-0.34, 0.2], [0.34, 0.2]]) {
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.84, 6), darkMetal);
            post.position.set(lx, 0.42, lz);
            g.add(post);
          }
          break;
        }
        case 'operating_table': {
          const baseCol = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.72, 10), darkMetal);
          baseCol.position.y = 0.36;
          const slab = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.1, 1.88), steelMat);
          slab.position.y = 0.78;
          const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.15, 8), darkMetal);
          rod.position.y = WALL_HEIGHT - 0.58;
          const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.46, 0.16, 12), steelMat);
          dish.position.y = WALL_HEIGHT - 1.18;
          const bulb = new THREE.Mesh(
            new THREE.CylinderGeometry(0.36, 0.36, 0.04, 12),
            new THREE.MeshBasicMaterial({ color: 0xa6ede2 })
          );
          bulb.position.y = WALL_HEIGHT - 1.26;
          g.add(baseCol, slab, rod, dish, bulb);
          break;
        }
        case 'morgue_rack': {
          const block = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.25, 0.75), steelMat);
          block.position.y = 1.125;
          g.add(block);
          for (let row = 0; row < 3; row++) {
            for (let col = 0; col < 2; col++) {
              const door = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.58, 0.05), darkMetal);
              door.position.set(col === 0 ? -0.42 : 0.42, 0.44 + row * 0.68, 0.38);
              const bar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.035, 0.05), steelMat);
              bar.position.set(col === 0 ? -0.42 : 0.42, 0.44 + row * 0.68, 0.43);
              g.add(door, bar);
            }
          }
          break;
        }
        case 'generator': {
          const body = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.32, 1.45), turbineMat);
          body.position.y = 0.66;
          const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.25, 12), darkMetal);
          cyl.rotation.x = Math.PI / 2;
          cyl.position.set(0, 1.42, 0);
          const pilot = new THREE.Mesh(
            new THREE.SphereGeometry(0.06, 8, 8),
            new THREE.MeshBasicMaterial({ color: 0xf59e0b })
          );
          pilot.position.set(0.35, 1.1, 0.74);
          g.add(body, cyl, pilot);
          break;
        }
        case 'bench': {
          const seat = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.08, 0.44), woodMat);
          seat.position.y = 0.46;
          const legL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.4), darkMetal);
          legL.position.set(-0.56, 0.22, 0);
          const legR = legL.clone();
          legR.position.x = 0.56;
          g.add(seat, legL, legR);
          break;
        }
        case 'wheelchair': {
          const seat = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.06, 0.48), darkMetal);
          seat.position.y = 0.48;
          const back = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.56, 0.05), darkMetal);
          back.position.set(0, 0.76, -0.22);
          const wGeo = new THREE.TorusGeometry(0.31, 0.028, 6, 14);
          const wL = new THREE.Mesh(wGeo, steelMat);
          wL.rotation.y = Math.PI / 2;
          wL.position.set(-0.3, 0.32, -0.02);
          const wR = wL.clone();
          wR.position.x = 0.3;
          g.add(seat, back, wL, wR);
          break;
        }
        case 'cryo_tank': {
          // Glowing cyan cylindrical specimen tank (Main Chamber centerpiece!)
          const baseCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.62, 0.42, 12), darkMetal);
          baseCyl.position.y = 0.21;
          const capCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.58, 0.32, 12), darkMetal);
          capCyl.position.y = 2.46;
          const glass = new THREE.Mesh(
            new THREE.CylinderGeometry(0.46, 0.46, 1.9, 12),
            new THREE.MeshStandardMaterial({
              color: 0x3ef2ff,
              emissive: 0x16a8bf,
              emissiveIntensity: 0.85,
              transparent: true,
              opacity: 0.52,
              roughness: 0.15,
            })
          );
          glass.position.y = 1.36;
          const core = new THREE.Mesh(
            new THREE.CylinderGeometry(0.18, 0.14, 1.15, 8),
            new THREE.MeshBasicMaterial({ color: 0x8ef9ff, transparent: true, opacity: 0.38 })
          );
          core.position.y = 1.35;
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.54, 0.03, 6, 14),
            new THREE.MeshBasicMaterial({ color: 0x5be7f5 })
          );
          ring.rotation.x = Math.PI / 2;
          ring.position.y = 0.45;
          const ringTop = ring.clone();
          ringTop.position.y = 2.28;
          g.add(baseCyl, capCyl, glass, core, ring, ringTop);
          break;
        }
        case 'server_rack': {
          // Tall matte-black server cabinet with glowing LED rows
          const cab = new THREE.Mesh(new THREE.BoxGeometry(0.82, 2.28, 0.72), darkMetal);
          cab.position.y = 1.14;
          const frame = new THREE.Mesh(new THREE.BoxGeometry(0.86, 2.32, 0.66), steelMat);
          frame.position.y = 1.16;
          g.add(frame, cab);
          const ledCyan = new THREE.MeshBasicMaterial({ color: 0x38e8ff });
          const ledAmber = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
          for (let r = 0; r < 6; r++) {
            const strip = new THREE.Mesh(
              new THREE.BoxGeometry(0.56, 0.035, 0.02),
              r % 3 === 0 ? ledAmber : ledCyan
            );
            strip.position.set(0, 0.42 + r * 0.3, 0.37);
            g.add(strip);
          }
          break;
        }
        case 'chem_shelf': {
          // Industrial steel shelf with glowing emerald/amber chemical drums & flasks
          const backRack = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.05, 0.56), darkMetal);
          backRack.position.y = 1.025;
          g.add(backRack);
          const chemGreen = new THREE.MeshStandardMaterial({
            color: 0x3ee082,
            emissive: 0x16783c,
            emissiveIntensity: 0.7,
            roughness: 0.35,
          });
          const chemAmber = new THREE.MeshStandardMaterial({
            color: 0xe69f35,
            emissive: 0x7a480d,
            emissiveIntensity: 0.65,
            roughness: 0.35,
          });
          for (let i = 0; i < 3; i++) {
            const drum = new THREE.Mesh(
              new THREE.CylinderGeometry(0.16, 0.16, 0.44, 8),
              i === 1 ? chemAmber : chemGreen
            );
            drum.position.set(-0.46 + i * 0.46, 0.65, 0.18);
            const jar = new THREE.Mesh(
              new THREE.CylinderGeometry(0.09, 0.11, 0.3, 8),
              i === 2 ? chemAmber : chemGreen
            );
            jar.position.set(-0.4 + i * 0.42, 1.48, 0.18);
            g.add(drum, jar);
          }
          break;
        }
        case 'decon_arch': {
          // Full 2-tile wide (6.0m) clinical decontamination portal frame (lit by centered flickering ceiling lamp!)
          const postL = new THREE.Mesh(new THREE.BoxGeometry(0.28, WALL_HEIGHT, 0.42), steelMat);
          postL.position.set(-2.86, WALL_HEIGHT / 2, 0);
          const postR = postL.clone();
          postR.position.x = 2.86;
          const beam = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.34, 0.46), darkMetal);
          beam.position.set(0, WALL_HEIGHT - 0.18, 0);
          g.add(postL, postR, beam);
          break;
        }
        case 'leaking_pipe': {
          // Heavy industrial basement overhead sewer/steam pipe with red shutoff valve & flange rings
          const pipeMat = new THREE.MeshStandardMaterial({
            map: this.textures.metalRustMap,
            color: 0x5c5349,
            roughness: 0.62,
            metalness: 0.72,
          });
          const valveMat = new THREE.MeshStandardMaterial({
            color: 0xa82820,
            roughness: 0.48,
            metalness: 0.4,
          });
          const mainPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.95, 10), pipeMat);
          mainPipe.rotation.z = Math.PI / 2;
          mainPipe.position.set(0, WALL_HEIGHT - 0.48, 0);
          const subPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.95, 8), pipeMat);
          subPipe.rotation.z = Math.PI / 2;
          subPipe.position.set(0, WALL_HEIGHT - 0.76, 0.14);
          const flangeL = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 10), darkMetal);
          flangeL.rotation.z = Math.PI / 2;
          flangeL.position.set(-0.9, WALL_HEIGHT - 0.48, 0);
          const flangeR = flangeL.clone();
          flangeR.position.x = 0.9;
          const valve = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 6, 12), valveMat);
          valve.position.set(0, WALL_HEIGHT - 0.82, 0.26);
          g.add(mainPipe, subPipe, flangeL, flangeR, valve);
          break;
        }
        case 'glb_file_cabinet':
        case 'glb_bookcase':
        case 'glb_desk':
        case 'glb_desk_corner': {
          const keyMap: Record<
            'glb_file_cabinet' | 'glb_bookcase' | 'glb_desk' | 'glb_desk_corner',
            GlbAssetKey
          > = {
            glb_file_cabinet: 'file_cabinet_larger',
            glb_bookcase: 'book_case_with_back',
            glb_desk: 'desk2_alt3_weathered',
            glb_desk_corner: 'desk2_corner_weathered',
          };
          const assetKey = keyMap[p.kind];
          const inst = this.assetLib.instantiate(assetKey);
          g.add(inst.root);
          g.updateMatrixWorld(true);

          const roomName = getRoomNameAt(p.gx, p.gz);
          const isLockedRoom = ROOM_ZONES.some(
            (r) => r.isLocked && p.gx >= r.minX && p.gx <= r.maxX && p.gz >= r.minZ && p.gz <= r.maxZ
          );

          // Register each individual sliding drawer with a thin front-face-only hitbox (never on desk top!)
          inst.drawers.forEach((d, dIdx) => {
            const containerId = `cnt_${ACTIVE_FLOOR.id}_${p.gx}_${p.gz}_${d.name}_${this.containers.length}`;
            const hitBox = new THREE.Mesh(
              new THREE.BoxGeometry(d.frontHitSize.x, d.frontHitSize.y, d.frontHitSize.z),
              new THREE.MeshBasicMaterial({ visible: false })
            );
            hitBox.position.copy(d.frontHitCenter);
            hitBox.userData = { interactType: 'container', id: containerId };
            d.object.add(hitBox);

            const drawerWorldCenter = d.frontHitCenter.clone().applyMatrix4(d.object.matrixWorld);
            this.containers.push({
              id: containerId,
              label: `${d.label}`,
              wx: drawerWorldCenter.x,
              wz: drawerWorldCenter.z,
              isOpen: false,
              openProgress: 0,
              drawerObj: d.object,
              baseZ: d.baseZ,
              slideDist: d.slideDist,
              hitMesh: hitBox,
              insideAnchorLocal: d.insideAnchorLocal,
              cachedAabb: null,
            });

            if (d.insideAnchorLocal) {
              const worldPos = d.insideAnchorLocal.clone().applyMatrix4(d.object.matrixWorld);
              this.lootAnchors.push({
                id: `anc_${ACTIVE_FLOOR.id}_${p.gx}_${p.gz}_${d.name}_${dIdx}`,
                gx: p.gx,
                gz: p.gz,
                roomName,
                isLockedRoom,
                kind: 'inside',
                containerId,
                worldPos,
              });
            }
          });

          inst.surfaceAnchors.forEach((a, aIdx) => {
            const worldPos = a.localPos.clone().applyMatrix4(g.matrixWorld);
            this.lootAnchors.push({
              id: `anc_${ACTIVE_FLOOR.id}_${p.gx}_${p.gz}_${a.name}_${aIdx}`,
              gx: p.gx,
              gz: p.gz,
              roomName,
              isLockedRoom,
              kind: 'surface',
              containerId: null,
              worldPos,
            });
          });
          break;
        }
        case 'stair_down': {
          // Descending concrete staircase in East stairwell (Tangga Turun -> Lantai 2)
          const stairMat = new THREE.MeshStandardMaterial({ color: 0x3b4447, roughness: 0.85 });
          for (let s = 0; s < 8; s++) {
            const step = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 2.3), stairMat);
            step.position.set(-1.1 + s * 0.44, -0.08 - s * 0.22, 0);
            g.add(step);
          }
          const railL = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.07, 0.07), steelMat);
          railL.position.set(0.4, 0.42, -1.12);
          railL.rotation.z = -0.45;
          const railR = railL.clone();
          railR.position.z = 1.12;
          const signTex = this.textures.makeRoomSign('TANGGA TURUN', ACTIVE_FLOOR.nextFloorId ? 'MENUJU LANTAI 2' : 'MENUJU BASEMENT', '#2f9e79');
          const sign = new THREE.Mesh(
            new THREE.PlaneGeometry(1.8, 0.5),
            new THREE.MeshBasicMaterial({ map: signTex })
          );
          sign.position.set(2.2, 2.1, 0);
          sign.rotation.y = -Math.PI / 2;
          g.add(railL, railR, sign);
          break;
        }
        case 'stair_up': {
          // Ascending concrete staircase in West stairwell (Tangga Naik -> Lantai 3)
          const stairMat = new THREE.MeshStandardMaterial({ color: 0x3b4447, roughness: 0.85 });
          for (let s = 0; s < 8; s++) {
            const step = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 2.3), stairMat);
            step.position.set(1.1 - s * 0.44, 0.12 + s * 0.22, 0);
            g.add(step);
          }
          const railL = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.07, 0.07), steelMat);
          railL.position.set(-0.4, 1.35, -1.12);
          railL.rotation.z = -0.45;
          const railR = railL.clone();
          railR.position.z = 1.12;
          const signTex = this.textures.makeRoomSign('TANGGA NAIK', 'KEMBALI KE LANTAI 3', '#3c859e');
          const sign = new THREE.Mesh(
            new THREE.PlaneGeometry(1.8, 0.5),
            new THREE.MeshBasicMaterial({ map: signTex })
          );
          sign.position.set(-2.2, 2.35, 0);
          sign.rotation.y = Math.PI / 2;
          g.add(railL, railR, sign);
          break;
        }
      }

      this.levelGroup.add(g);
      if (p.collides) {
        const r = p.radius ?? 0.52;
        this.staticColliders.push({
          minX: px - r,
          maxX: px + r,
          minZ: pz - r,
          maxZ: pz + r,
        });
      }
    }
  }

  private buildDecalsAndSignage(): void {
    // 1. Floor blood pools (eerie storytelling breadcrumbs across the new wings!)
    const bloodMat = new THREE.MeshStandardMaterial({
      map: this.textures.bloodPoolMap,
      transparent: true,
      roughness: 0.28,
      depthWrite: false,
    });
    const bloodSpots = ACTIVE_FLOOR.bloodSpots;
    bloodSpots.forEach((b) => {
      const p = gridToWorld(b.gx, b.gz);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(b.s, b.s), bloodMat);
      m.rotation.x = -Math.PI / 2;
      m.rotation.z = b.r;
      m.position.set(p.x, 0.012, p.z);
      this.levelGroup.add(m);
    });

    // 2. Broken Glass Floor Patches — single InstancedMesh (120 shards -> 1 draw call!)
    const shardMat = new THREE.MeshStandardMaterial({
      color: 0xd9f7fa,
      roughness: 0.08,
      metalness: 0.85,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
    });
    const shardsPerPatch = 12;
    const tinyShardGeo = new THREE.ConeGeometry(0.06, 0.032, 3);
    const shardInst = new THREE.InstancedMesh(
      tinyShardGeo,
      shardMat,
      GLASS_PATCHES.length * shardsPerPatch
    );
    const shardDummy = new THREE.Object3D();
    let shardIdx = 0;
    for (const gp of GLASS_PATCHES) {
      const p = gridToWorld(gp.gx, gp.gz);
      for (let i = 0; i < shardsPerPatch; i++) {
        const ang = (i / shardsPerPatch) * Math.PI * 2 + gp.gx * 1.1;
        const r = 0.14 + ((i * 37) % 10) * 0.075 * gp.radius;
        shardDummy.position.set(p.x + Math.cos(ang) * r, 0.015, p.z + Math.sin(ang) * r);
        shardDummy.rotation.set((i % 3) * 0.45, ang, 0.38);
        shardDummy.updateMatrix();
        shardInst.setMatrixAt(shardIdx++, shardDummy.matrix);
      }
    }
    shardInst.instanceMatrix.needsUpdate = true;
    this.levelGroup.add(shardInst);

    // 2b. Glossy Reflective Water Puddles (Basement stealth hazard — crouching = silent!)
    if (WATER_PUDDLES.length > 0) {
      const puddleMat = new THREE.MeshStandardMaterial({
        color: 0x1a3542,
        roughness: 0.06,
        metalness: 0.65,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      });
      for (const wp of WATER_PUDDLES) {
        const p = gridToWorld(wp.gx, wp.gz);
        const puddle = new THREE.Mesh(new THREE.CircleGeometry(wp.radius, 18), puddleMat);
        puddle.rotation.x = -Math.PI / 2;
        puddle.position.set(p.x, 0.011, p.z);
        this.levelGroup.add(puddle);
      }
    }

    // 3. Dramatic red warning across Koridor Melingkar Selatan facing player spawn
    const wpWarn = gridToWorld(10, 11);
    const warnMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.45, 0.92),
      new THREE.MeshStandardMaterial({
        map: this.textures.warningDecalMap,
        transparent: true,
        roughness: 0.45,
        depthWrite: false,
      })
    );
    warnMesh.position.set(wpWarn.x, 1.85, wpWarn.z + TILE_SIZE / 2 + 0.018);
    this.levelGroup.add(warnMesh);

    // Scratch tally marks in Ruang Server
    const scratchMat = new THREE.MeshStandardMaterial({
      map: this.textures.scratchDecalMap,
      transparent: true,
      depthWrite: false,
    });
    const sc1 = gridToWorld(0, 3);
    const sm1 = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.8), scratchMat);
    sm1.rotation.y = Math.PI / 2;
    sm1.position.set(sc1.x + TILE_SIZE / 2 + 0.018, 1.62, sc1.z);
    this.levelGroup.add(sm1);

    // 4. Data-driven institutional Indonesian wall signage from (1)'s mapping
    const half = TILE_SIZE / 2 - 0.025;
    for (const s of WALL_SIGNS) {
      const p = gridToWorld(s.gx, s.gz);
      const accent =
        s.style === 'exit'
          ? '#2e8b65'
          : s.style === 'warning'
          ? '#a8422b'
          : '#496e75';
      const tex = this.textures.makeRoomSign(s.title, s.subtitle ?? '', accent);
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(1.48, 0.42),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.58 })
      );
      let dx = 0;
      let dz = 0;
      if (s.facing === 'S') dz = 1;
      else if (s.facing === 'N') dz = -1;
      else if (s.facing === 'E') dx = 1;
      else dx = -1;

      mesh.position.set(p.x - dx * half, s.height ?? 2.25, p.z - dz * half);
      mesh.rotation.y = Math.atan2(dx, dz);
      this.levelGroup.add(mesh);
    }
  }

  private buildCeilingLamps(): void {
    const housingMat = new THREE.MeshStandardMaterial({ color: 0x222626, roughness: 0.7 });
    const housingGeo = new THREE.BoxGeometry(1.18, 0.08, 0.24);
    const tubeGeo = new THREE.BoxGeometry(1.06, 0.04, 0.12);

    LAMP_SPECS.forEach((s, idx) => {
      const p = gridToWorld(s.gx, s.gz);
      const housing = new THREE.Mesh(housingGeo, housingMat);
      housing.position.set(p.x, WALL_HEIGHT - 0.04, p.z);
      const baseColor = new THREE.Color(s.broken ? 0x2a2f2e : s.color);
      const bulbMat = new THREE.MeshBasicMaterial({ color: baseColor.clone() });
      const tube = new THREE.Mesh(tubeGeo, bulbMat);
      tube.position.set(p.x, WALL_HEIGHT - 0.09, p.z);
      this.levelGroup.add(housing, tube);

      this.ceilingLamps.push({
        bulbMat,
        baseColor,
        baseIntensity: s.intensity,
        hasLight: s.hasLight && !s.broken,
        wx: p.x,
        wz: p.z,
        flickerSeed: idx * 7.31 + Math.random() * 12,
        isAlwaysRedOnAlarm: Boolean(s.alarmRed),
        broken: Boolean(s.broken),
        currentIntensity: s.intensity,
        currentColorHex: s.color,
      });
    });

    // Dynamic Light Pool (max 4 pooled PointLights instead of 15 static PointLights!)
    this.lampLightPool = [];
    for (let i = 0; i < 4; i++) {
      const pl = new THREE.PointLight(0xffffff, 0, 12.5, 1.85);
      pl.position.set(0, WALL_HEIGHT - 0.28, 0);
      this.levelGroup.add(pl);
      this.lampLightPool.push(pl);
    }
  }

  private initDiscoveredGrid(): void {
    this.discoveredTiles = Array.from({ length: MAP_HEIGHT }, () =>
      Array.from({ length: MAP_WIDTH }, () => false)
    );
  }

  private markDiscoveredAround(gx: number, gz: number, radius = 2): void {
    for (let dz = -radius; dz <= radius; dz++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const nx = gx + dx;
        const nz = gz + dz;
        if (nx >= 0 && nx < MAP_WIDTH && nz >= 0 && nz < MAP_HEIGHT) {
          this.discoveredTiles[nz][nx] = true;
        }
      }
    }
  }

  private activateCachedFloorScene(floorId: FloorId): void {
    // Hide currently visible floor group (0ms, no geometry destroy!)
    if (this.levelGroup) {
      this.levelGroup.visible = false;
    }

    const cached = this.floorSceneCache.get(floorId);
    if (cached) {
      this.levelGroup = cached.group;
      this.levelGroup.visible = true;
      this.staticColliders = cached.staticColliders;
      this.stairwells = cached.stairwells;
      this.doors = cached.doors;
      this.doorMap = cached.doorMap;
      this.lockers = cached.lockers;
      this.containers = cached.containers;
      this.lootAnchors = cached.lootAnchors;
      this.cullableProps = cached.cullableProps;
      this.ceilingLamps = cached.ceilingLamps;
      this.lampLightPool = cached.lampLightPool;
      this.fuseSlotMeshes = cached.fuseSlotMeshes;
      this.fuseLedMats = cached.fuseLedMats;
      this.breakerPivot = cached.breakerPivot;
      this.fuseBoxLight = cached.fuseBoxLight;
      this.fuseBoxHit = cached.fuseBoxHit;
      this.conduitMat = cached.conduitMat;
      this.exitLeftDoor = cached.exitLeftDoor;
      this.exitRightDoor = cached.exitRightDoor;
      this.exitLight = cached.exitLight;
      this.freedomLight = cached.freedomLight;
      this.puzzlePanels = cached.puzzlePanels;
      this.cachedLockerPositions = cached.cachedLockerPositions;
      this.updatePuzzlePanelVisuals();
      return;
    }

    // First time visiting this floor: build once and cache in GPU memory!
    const newGroup = new THREE.Group();
    this.scene.add(newGroup);
    this.levelGroup = newGroup;
    this.staticColliders = [];
    this.stairwells = [];
    this.doors = [];
    this.doorMap = new Map();
    this.lockers = [];
    this.containers = [];
    this.lootAnchors = [];
    this.cullableProps = [];
    this.ceilingLamps = [];
    this.lampLightPool = [];
    this.fuseSlotMeshes = [];
    this.fuseLedMats = [];
    this.breakerPivot = null;
    this.fuseBoxLight = null;
    this.fuseBoxHit = null;
    this.conduitMat = null;
    this.exitLeftDoor = null;
    this.exitRightDoor = null;
    this.exitLight = null;
    this.freedomLight = null;
    this.puzzlePanels = [];
    this.cachedLockerPositions = LOCKER_DEFS.map((l) => ({
      x: l.x,
      z: l.z,
      roomId: l.roomId,
    }));

    this.buildStaticHospital();

    this.floorSceneCache.set(floorId, {
      group: newGroup,
      staticColliders: this.staticColliders,
      stairwells: this.stairwells,
      doors: this.doors,
      doorMap: this.doorMap,
      lockers: this.lockers,
      containers: this.containers,
      lootAnchors: this.lootAnchors,
      cullableProps: this.cullableProps,
      ceilingLamps: this.ceilingLamps,
      lampLightPool: this.lampLightPool,
      fuseSlotMeshes: this.fuseSlotMeshes,
      fuseLedMats: this.fuseLedMats,
      breakerPivot: this.breakerPivot,
      fuseBoxLight: this.fuseBoxLight,
      fuseBoxHit: this.fuseBoxHit,
      conduitMat: this.conduitMat,
      exitLeftDoor: this.exitLeftDoor,
      exitRightDoor: this.exitRightDoor,
      exitLight: this.exitLight,
      freedomLight: this.freedomLight,
      puzzlePanels: this.puzzlePanels,
      cachedLockerPositions: this.cachedLockerPositions,
    });
    this.updatePuzzlePanelVisuals();
  }

  private rebuildActiveFloorGeometry(): void {
    this.activateCachedFloorScene(this.currentFloorId);

    // Preload 3D GLB furniture assets and pre-upload all textures + compile shaders once (0ms door/corner stutter!)
    this.assetLib.preloadAll().then(() => {
      if (this.disposed) return;
      this.assetLib.warmUpTextures(this.renderer);
      this.floorSceneCache.forEach((cached) => {
        this.scene.remove(cached.group);
      });
      this.floorSceneCache.clear();
      this.floorItemCache = {};
      this.activateCachedFloorScene(this.currentFloorId);
      this.renderer.compile(this.scene, this.camera);
      if (this.phase === 'playing') {
        this.spawnRunPickups();
      }
    });

    // Auto-optimize default preset to 'low' on touchscreens/mobile Android for smooth 60FPS!
    if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
      this.setGraphicsQuality('low');
    }
  }

  private clearDynamicRunObjects(): void {
    while (this.dynamicGroup.children.length > 0) {
      this.dynamicGroup.remove(this.dynamicGroup.children[0]);
    }
    this.pickups = [];
    this.dynamicColliders = [];
    this.thrownBottles = [];
    this.glassShards = [];
  }

  private spawnRunPickups(collectedIds?: Set<string>, readNoteIds?: Set<string>): void {
    this.clearDynamicRunObjects();
    const netCol = this.netCollected.get(this.currentFloorId);
    if (netCol && netCol.size > 0) {
      collectedIds = new Set([...(collectedIds ?? []), ...netCol]);
    }
    let cached = this.floorItemCache[this.currentFloorId] ?? this.netFloorItems[this.currentFloorId];
    if (cached) this.floorItemCache[this.currentFloorId] = cached;
    if (!cached) {
      const raw = generateRunItems(this.difficulty);
      const assignedItems: (SpawnedItemDef & {
        anchorWorldPos?: { x: number; y: number; z: number };
        containerId?: string | null;
      })[] = raw.items.map((it) => ({ ...it }));
      let resolvedKeyRoomName = raw.keyRoomName;

      // Randomly bind items to GLB furniture anchors (inside file cabinets, on bookcases, on weathered desks!)
      if (this.lootAnchors.length > 0) {
        const shuffledAnchors = [...this.lootAnchors].sort(() => Math.random() - 0.5);
        const usedAnchorIds = new Set<string>();
        const isLockedGrid = (gx: number, gz: number) =>
          ROOM_ZONES.some(
            (r) => r.isLocked && gx >= r.minX && gx <= r.maxX && gz >= r.minZ && gz <= r.maxZ
          );

        const pickAnchor = (preferInside: boolean, lockedOnly: boolean): WorldLootAnchor | null => {
          const candidates = shuffledAnchors.filter(
            (a) => !usedAnchorIds.has(a.id) && a.isLockedRoom === lockedOnly
          );
          if (candidates.length === 0) return null;
          const preferred = candidates.filter((a) =>
            preferInside ? a.kind === 'inside' : a.kind === 'surface'
          );
          const chosen = preferred.length > 0 ? preferred[0] : candidates[0];
          usedAnchorIds.add(chosen.id);
          return chosen;
        };

        for (const item of assignedItems) {
          const origLocked = isLockedGrid(item.gx, item.gz);
          // Fuses, keys, medkits & most batteries prefer INSIDE interactive cabinets; notes & bottles prefer surfaces!
          const preferInside =
            item.kind === 'fuse' ||
            item.kind === 'doctor_key' ||
            item.kind === 'medkit' ||
            (item.kind === 'battery' && Math.random() < 0.72);
          const anchor = pickAnchor(preferInside, origLocked);
          if (anchor) {
            const liftY =
              item.kind === 'note'
                ? 0.012
                : item.kind === 'doctor_key'
                  ? 0.025
                  : item.kind === 'bottle'
                    ? 0.1
                    : 0.075;
            item.anchorWorldPos = {
              x: anchor.worldPos.x,
              y: anchor.worldPos.y + liftY,
              z: anchor.worldPos.z,
            };
            item.containerId = anchor.containerId;
            item.gx = anchor.gx;
            item.gz = anchor.gz;
            item.roomName = anchor.roomName;
            if (item.kind === 'doctor_key') {
              resolvedKeyRoomName = anchor.roomName;
            }
          }
        }

        // Sync Lore Note clue text if key moved into a different room's cabinet/desk!
        if (resolvedKeyRoomName !== raw.keyRoomName) {
          for (const item of assignedItems) {
            if (item.kind === 'note' && item.note) {
              item.note = {
                ...item.note,
                body: item.note.body.map((line) => line.replace(raw.keyRoomName, resolvedKeyRoomName)),
                highlight: item.note.highlight
                  ? item.note.highlight
                      .replace(raw.keyRoomName.toUpperCase(), resolvedKeyRoomName.toUpperCase())
                      .replace(raw.keyRoomName, resolvedKeyRoomName)
                  : item.note.highlight,
              };
            }
          }
        }
      }

      cached = { items: assignedItems, keyRoomName: resolvedKeyRoomName, totalNotes: raw.totalNotes };
      this.floorItemCache[this.currentFloorId] = cached;
      this.netSendFloorItems(this.currentFloorId);
    }
    const { items, keyRoomName, totalNotes } = cached;
    this.keyRoomHint = keyRoomName;
    this.totalNotes = totalNotes;

    const cartMat = new THREE.MeshStandardMaterial({
      color: 0x3b4442,
      roughness: 0.65,
      metalness: 0.55,
    });
    const standTilesPlaced = new Set<string>();

    // Helper: small medical steel stand directly underneath table-height items so NOTHING ever floats!
    const ensureStand = (wx: number, wz: number, topY: number, keyTag: string) => {
      if (standTilesPlaced.has(keyTag)) return;
      // Skip placing extra stand if an existing static table/bed already covers this exact coordinate
      const alreadyOnProp = this.staticColliders.some(
        (c) => wx >= c.minX - 0.15 && wx <= c.maxX + 0.15 && wz >= c.minZ - 0.15 && wz <= c.maxZ + 0.15
      );
      if (alreadyOnProp) return;
      standTilesPlaced.add(keyTag);

      const standH = Math.max(0.45, topY - 0.04);
      const sg = new THREE.Group();
      sg.position.set(wx, 0, wz);
      const tray = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.05, 0.52), cartMat);
      tray.position.y = standH;
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.03, 0.46), cartMat);
      shelf.position.y = standH * 0.38;
      sg.add(tray, shelf);
      for (const lx of [-0.28, 0.28]) {
        for (const lz of [-0.21, 0.21]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, standH, 6), cartMat);
          leg.position.set(lx, standH / 2, lz);
          sg.add(leg);
        }
      }
      this.dynamicGroup.add(sg);
      this.dynamicColliders.push({
        minX: wx - 0.34,
        maxX: wx + 0.34,
        minZ: wz - 0.27,
        maxZ: wz + 0.27,
      });
    };

    items.forEach((item) => {
      const tp = gridToWorld(item.gx, item.gz);
      const wx = item.anchorWorldPos ? item.anchorWorldPos.x : tp.x + item.offsetX;
      const wy = item.anchorWorldPos ? item.anchorWorldPos.y : item.y;
      const wz = item.anchorWorldPos ? item.anchorWorldPos.z : tp.z + item.offsetZ;

      if (!item.anchorWorldPos && item.y >= 0.72) {
        ensureStand(wx, wz, item.y - 0.02, `${item.gx},${item.gz}`);
      }

      const g = new THREE.Group();
      g.position.set(wx, wy, wz);
      let glowMat: THREE.MeshBasicMaterial | THREE.MeshStandardMaterial | undefined;

      if (item.kind === 'fuse') {
        const capMat = new THREE.MeshStandardMaterial({ color: 0xc2984c, metalness: 0.85, roughness: 0.25 });
        glowMat = new THREE.MeshStandardMaterial({
          color: 0x3ef2be,
          emissive: 0x1fc496,
          emissiveIntensity: 1.15,
          roughness: 0.22,
        });
        const core = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.28, 12), glowMat);
        core.rotation.z = Math.PI / 2;
        const c1 = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.065, 12), capMat);
        c1.rotation.z = Math.PI / 2;
        c1.position.x = -0.14;
        const c2 = c1.clone();
        c2.position.x = 0.14;
        // Lightweight additive glow halo (0 extra PointLights in fragment shader!)
        const halo = new THREE.Mesh(
          new THREE.SphereGeometry(0.16, 8, 8),
          new THREE.MeshBasicMaterial({
            color: 0x38e8b5,
            transparent: true,
            opacity: 0.24,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          })
        );
        g.add(core, c1, c2, halo);
      } else if (item.kind === 'doctor_key') {
        const halo = new THREE.Mesh(
          new THREE.SphereGeometry(0.15, 8, 8),
          new THREE.MeshBasicMaterial({
            color: 0xffcf5c,
            transparent: true,
            opacity: 0.24,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          })
        );
        if (this.assetLib.isLoaded('psx_key')) {
          const inst = this.assetLib.instantiate('psx_key');
          inst.root.rotation.x = Math.PI / 2;
          g.add(inst.root, halo);
        } else {
          glowMat = new THREE.MeshStandardMaterial({
            color: 0xf2c95e,
            emissive: 0xb88622,
            emissiveIntensity: 0.95,
            metalness: 0.88,
            roughness: 0.22,
          });
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.016, 8, 14), glowMat);
          ring.rotation.x = Math.PI / 2;
          ring.position.x = -0.09;
          const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.22, 8), glowMat);
          shaft.rotation.z = Math.PI / 2;
          shaft.position.x = 0.05;
          const bit1 = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.015, 0.055), glowMat);
          bit1.position.set(0.11, 0, 0.03);
          const bit2 = bit1.clone();
          bit2.position.x = 0.15;
          const tag = new THREE.Mesh(
            new THREE.BoxGeometry(0.11, 0.012, 0.05),
            new THREE.MeshStandardMaterial({ color: 0xa62620, emissive: 0x4a0e0c, roughness: 0.6 })
          );
          tag.position.set(-0.2, 0, 0.02);
          g.add(ring, shaft, bit1, bit2, tag, halo);
        }
      } else if (item.kind === 'battery') {
        glowMat = new THREE.MeshStandardMaterial({
          color: 0xe6a835,
          emissive: 0x704808,
          emissiveIntensity: 0.55,
          metalness: 0.5,
          roughness: 0.35,
        });
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.16, 10), glowMat);
        const darkBand = new THREE.Mesh(
          new THREE.CylinderGeometry(0.049, 0.049, 0.08, 10),
          new THREE.MeshStandardMaterial({ color: 0x1a1e20, roughness: 0.5 })
        );
        darkBand.position.y = -0.025;
        const nub = new THREE.Mesh(
          new THREE.CylinderGeometry(0.02, 0.02, 0.025, 8),
          new THREE.MeshStandardMaterial({ color: 0xd9dde0, metalness: 0.9 })
        );
        nub.position.y = 0.09;
        g.add(cyl, darkBand, nub);
      } else if (item.kind === 'bottle') {
        if (this.assetLib.isLoaded('reagent_bottle_amber')) {
          const inst = this.assetLib.instantiate('reagent_bottle_amber');
          inst.root.position.y = -0.08;
          g.add(inst.root);
        } else {
          const glassMat = new THREE.MeshStandardMaterial({
            color: 0x6ea88c,
            emissive: 0x163828,
            emissiveIntensity: 0.45,
            transparent: true,
            opacity: 0.82,
            roughness: 0.15,
            metalness: 0.1,
          });
          glowMat = glassMat;
          const body = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.2, 10), glassMat);
          const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.036, 0.11, 10), glassMat);
          neck.position.y = 0.14;
          g.add(body, neck);
        }
      } else if (item.kind === 'medkit') {
        if (this.assetLib.isLoaded('first_aid_wall_kit')) {
          const inst = this.assetLib.instantiate('first_aid_wall_kit');
          inst.root.rotation.x = -Math.PI / 2;
          g.add(inst.root);
        } else {
          const box = new THREE.Mesh(
            new THREE.BoxGeometry(0.32, 0.12, 0.24),
            new THREE.MeshStandardMaterial({ color: 0xd4d0c5, emissive: 0x262420, roughness: 0.45 })
          );
          const crossMat = new THREE.MeshBasicMaterial({ color: 0xd92b24 });
          const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.015, 0.04), crossMat);
          c1.position.y = 0.065;
          const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.015, 0.14), crossMat);
          c2.position.y = 0.065;
          glowMat = crossMat;
          g.add(box, c1, c2);
        }
      } else if (item.kind === 'note') {
        if (this.assetLib.isLoaded('clipboard_notes')) {
          const inst = this.assetLib.instantiate('clipboard_notes');
          inst.root.rotation.y = (Math.random() - 0.5) * 0.55;
          g.add(inst.root);
        } else {
          glowMat = new THREE.MeshStandardMaterial({
            map: this.textures.notePaperMap,
            emissive: 0x3b3525,
            emissiveIntensity: 0.55,
            roughness: 0.85,
          });
          const paper = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.012, 0.34), glowMat);
          paper.rotation.y = (Math.random() - 0.5) * 0.55;
          g.add(paper);
        }
      }

      // Generous invisible hit sphere for effortless crosshair selection
      const hitMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 6, 6),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.userData = { interactType: 'pickup', id: item.id };
      g.add(hitMesh);

      const alreadyCollected = collectedIds ? collectedIds.has(item.id) : false;
      const alreadyRead = readNoteIds ? readNoteIds.has(item.id) : false;
      if (alreadyCollected && item.kind !== 'note') {
        g.visible = false;
      }

      this.dynamicGroup.add(g);
      this.pickups.push({
        id: item.id,
        kind: item.kind,
        collected: alreadyCollected,
        read: alreadyRead,
        group: g,
        hitMesh,
        glowMat,
        baseY: wy,
        note: item.note,
        roomName: item.roomName,
        containerId: item.containerId ?? null,
      });
    });
    this.applyNetFloorOverrides();
  }

  // ==================== PUBLIC CONTROLS ====================

  public setDifficulty(diff: Difficulty): void {
    this.difficulty = diff;
    this.emitHud();
  }

  public toggleDevDisableEnemy(): void {
    this.devDisableEnemy = !this.devDisableEnemy;
    this.entity.root.visible = !this.devDisableEnemy;
    if (this.devDisableEnemy) {
      this.entity.detectionMeter = 0;
      this.entity.state = 'patrol';
      this.cachedEntityDist = 99;
      this.cachedEmf = 0;
      this.cachedStatic = 0;
      this.cachedHeartbeat = 0;
      this.showToast('DEV: Musuh DIMATIKAN (bebas eksplorasi)', 'success', 2.8);
    } else {
      this.showToast('DEV: Musuh DIAKTIFKAN kembali', 'warn', 2.6);
    }
    this.emitHud();
  }

  public toggleDevFullbright(): void {
    this.devFullbright = !this.devFullbright;
    this.applyDevLighting();
    this.showToast(
      this.devFullbright
        ? 'DEV: Kecerahan Maksimal (Fullbright) AKTIF'
        : 'DEV: Pencahayaan Horor Normal',
      this.devFullbright ? 'success' : 'neutral',
      2.6
    );
    this.emitHud();
  }

  public toggleDevUnlimitedStamina(): void {
    this.devUnlimitedStamina = !this.devUnlimitedStamina;
    if (this.devUnlimitedStamina) {
      this.stamina = 100;
      this.staminaExhausted = false;
    }
    this.showToast(
      this.devUnlimitedStamina
        ? 'DEV: Lari Unlimited (Stamina Penuh) AKTIF'
        : 'DEV: Stamina Normal',
      this.devUnlimitedStamina ? 'success' : 'neutral',
      2.6
    );
    this.emitHud();
  }

  private applyDevLighting(): void {
    const fog = this.scene.fog as THREE.FogExp2 | null;
    if (this.devFullbright) {
      this.ambientLight.color.setHex(0xffffff);
      this.ambientLight.intensity = 2.65;
      this.hemiLight.intensity = 1.4;
      if (fog) fog.density = 0.002;
      this.renderer.toneMappingExposure = 1.38;
    } else {
      this.ambientLight.color.setHex(0x28363c);
      this.ambientLight.intensity = 0.62;
      this.hemiLight.intensity = 0.4;
      if (fog) fog.density = 0.048;
      this.renderer.toneMappingExposure = 1.08;
    }
  }

  public devUnlockAll(): void {
    this.hasDoctorKey = true;
    for (const d of this.doors) {
      d.unlocked = true;
      d.locked = false;
      const led = d.pivot.parent?.getObjectByName('lock_led') as THREE.Mesh | undefined;
      if (led) (led.material as THREE.MeshBasicMaterial).color.setHex(0x2fd68a);
    }
    this.fusesInstalled = this.fusesTotal;
    this.fuseSlotMeshes.forEach((m) => (m.visible = true));
    this.fuseLedMats.forEach((mat) => mat.color.setHex(0x36f5b0));
    this.powerActivated = true;
    this.exitUnlockProgress = 1;
    this.exitOpen = true;
    if (this.conduitMat) this.conduitMat.color.setHex(0x3cf0a5);
    if (this.fuseBoxLight) this.fuseBoxLight.color.setHex(0x52ebb3);
    if (this.exitLight) this.exitLight.color.setHex(0x36f59e);
    if (this.freedomLight) this.freedomLight.intensity = 2.2;
    this.showToast('DEV: Semua pintu & gerbang tangga TERBUKA!', 'success', 3.2);
    this.emitHud();
  }

  public setStartFloor(floorId: FloorId): void {
    this.startFloorId = floorId;
    if (this.phase === 'title') {
      this.currentFloorId = floorId;
      setActiveFloor(floorId);
      this.rebuildActiveFloorGeometry();
      this.initDiscoveredGrid();
    }
    this.emitHud();
  }

  private saveCurrentFloorState(): void {
    this.floorStates[this.currentFloorId] = {
      floorId: this.currentFloorId,
      fusesInstalled: this.fusesInstalled,
      hasFloorKey: this.hasDoctorKey,
      powerActivated: this.powerActivated,
      exitUnlockProgress: this.exitUnlockProgress,
      exitOpen: this.exitOpen,
      unlockedDoorIds: this.doors.filter((d) => d.unlocked).map((d) => d.id),
      openDoorIds: this.doors.filter((d) => d.isOpen).map((d) => d.id),
      openContainerIds: this.containers.filter((c) => c.isOpen).map((c) => c.id),
      collectedItemIds: this.pickups.filter((p) => p.collected).map((p) => p.id),
      readNoteIds: Array.from(this.readNoteIds),
      discoveredTiles: this.discoveredTiles.map((row) => [...row]),
      keyRoomHint: this.keyRoomHint,
      puzzles: this.puzzles.serializeFloor(this.currentFloorId),
    };
  }

  /**
   * Seamless Real-Time Stairwell Floor Swap (NO fade-to-black, NO pointer-lock loss!)
   * Preserves player HP, battery, bottles, medkits, and serializable per-floor state.
   */
  private swapToFloor(
    targetFloorId: FloorId,
    entryMode: 'from_above' | 'from_below',
    stairRel?: { lx: number; lz: number; yaw: number; eyeOffset: number }
  ): void {
    this.saveCurrentFloorState();
    this.currentFloorId = targetFloorId;
    setActiveFloor(targetFloorId);
    this.rebuildActiveFloorGeometry();
    this.cullAccum = 0.1;

    const saved = this.floorStates[targetFloorId];
    if (saved) {
      this.fusesInstalled = saved.fusesInstalled;
      this.hasDoctorKey = saved.hasFloorKey;
      this.powerActivated = saved.powerActivated;
      this.exitUnlockProgress = saved.exitUnlockProgress;
      this.exitOpen = saved.exitOpen;
      this.exitOpenOffset = saved.exitOpen ? TILE_SIZE * 0.48 : 0;
      this.discoveredTiles = saved.discoveredTiles.map((r) => [...r]);
      this.keyRoomHint = saved.keyRoomHint;
      this.puzzles.hydrateFloor(targetFloorId, saved.puzzles);
      this.updatePuzzlePanelVisuals();

      const unlockedSet = new Set(saved.unlockedDoorIds);
      const openSet = new Set(saved.openDoorIds);
      for (const d of this.doors) {
        if (unlockedSet.has(d.id)) {
          d.unlocked = true;
          d.locked = false;
          const led = d.pivot.parent?.getObjectByName('lock_led') as THREE.Mesh | undefined;
          if (led) (led.material as THREE.MeshBasicMaterial).color.setHex(0x2fd68a);
        }
        if (openSet.has(d.id)) {
          d.isOpen = true;
          d.angle = Math.PI * 0.54;
          d.targetAngle = Math.PI * 0.54;
          d.pivot.rotation.y = d.angle;
        }
      }
      const openCntSet = new Set(saved.openContainerIds ?? []);
      for (const c of this.containers) {
        c.isOpen = openCntSet.has(c.id);
        c.openProgress = c.isOpen ? 1 : 0;
        c.drawerObj.position.z = c.baseZ + c.slideDist * c.openProgress;
        c.drawerObj.updateMatrixWorld(false);
      }
      this.spawnRunPickups(new Set(saved.collectedItemIds), new Set(saved.readNoteIds));
    } else {
      for (const c of this.containers) {
        c.isOpen = false;
        c.openProgress = 0;
        c.drawerObj.position.z = c.baseZ;
        c.drawerObj.updateMatrixWorld(false);
      }
      this.fusesInstalled = 0;
      this.hasDoctorKey = false;
      this.powerActivated = false;
      this.exitUnlockProgress = 0;
      this.exitOpen = false;
      this.exitOpenOffset = 0;
      this.initDiscoveredGrid();
      this.spawnRunPickups();
    }

    // Apply fuse box & exit gate visual state for this floor
    this.fusesCarried = 0;
    this.fuseSlotMeshes.forEach((m, i) => {
      m.visible = i < this.fusesInstalled;
    });
    this.fuseLedMats.forEach((mat, i) => {
      mat.color.setHex(i < this.fusesInstalled ? 0x36f5b0 : 0xcc2b22);
    });
    if (this.conduitMat) {
      this.conduitMat.color.setHex(
        this.powerActivated ? 0x3cf0a5 : this.fusesInstalled >= this.fusesTotal ? 0xe8a832 : 0x5c201a
      );
    }
    if (this.fuseBoxLight) {
      this.fuseBoxLight.color.setHex(this.fusesInstalled >= this.fusesTotal ? 0x52ebb3 : 0xff9b3d);
    }
    if (this.exitLight) this.exitLight.color.setHex(this.exitOpen ? 0x36f59e : 0xff2c22);
    if (this.freedomLight) this.freedomLight.intensity = this.exitOpen ? 2.2 : 0;
    this.breakerAngle = this.powerActivated ? 0.68 : -0.65;
    if (this.breakerPivot) this.breakerPivot.rotation.x = this.breakerAngle;
    if (this.exitLeftDoor) this.exitLeftDoor.position.x = -TILE_SIZE * 0.25 - this.exitOpenOffset;
    if (this.exitRightDoor) this.exitRightDoor.position.x = TILE_SIZE * 0.25 + this.exitOpenOffset;

    // Position player with MILLIMETER-EXACT continuity inside the destination school stairwell!
    if (stairRel) {
      const targetSw = this.stairwells.find((s) =>
        entryMode === 'from_above' ? s.mode === 'up' : s.mode === 'down'
      );
      if (targetSw) {
        if (targetSw.rotY === 0) {
          this.px = targetSw.originX + stairRel.lx;
          this.pz = targetSw.originZ + stairRel.lz;
        } else {
          this.px = targetSw.originX - stairRel.lx;
          this.pz = targetSw.originZ - stairRel.lz;
        }
        this.yaw = stairRel.yaw + Math.PI;
        this.flashYaw = this.yaw;
        this.py = this.computeStairwellSurfaceY(this.px, this.pz) + stairRel.eyeOffset;
      }
    } else if (entryMode === 'from_above' && STAIR_UP_GRID) {
      const su = gridToWorld(STAIR_UP_GRID.x, STAIR_UP_GRID.z);
      this.px = su.x + 1.6;
      this.pz = su.z;
      this.yaw = -Math.PI / 2;
      this.flashYaw = this.yaw;
    } else if (entryMode === 'from_below') {
      const ep = gridToWorld(EXIT_GRID.x, EXIT_GRID.z);
      this.px = ep.x + 1.2;
      this.pz = ep.z;
      this.yaw = Math.PI / 2;
      this.flashYaw = this.yaw;
    } else {
      const sp = gridToWorld(PLAYER_SPAWN_GRID.x, PLAYER_SPAWN_GRID.z);
      this.px = sp.x;
      this.pz = sp.z;
      this.yaw = ACTIVE_FLOOR.playerSpawnYaw;
      this.flashYaw = this.yaw;
    }

    this.stairCooldown = 1.6;
    this.isHiding = false;
    this.currentLocker = null;
    const pg = worldToGrid(this.px, this.pz);
    this.markDiscoveredAround(pg.x, pg.z, 2);

    // Spawn Entity 09 on the far side of this floor
    this.entity.reset();
    this.entity.root.visible = !this.devDisableEnemy;
    this.applyDevLighting();

    // CRITICAL ZERO-GLITCH SYNC: immediately sync camera, flashlight & pooled lights in this EXACT frame!
    this.camera.position.set(this.px, this.py, this.pz);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.set(this.pitch, this.yaw, 0);
    this.flashlight.position.set(this.px, this.py - 0.1, this.pz);
    const flFx = -Math.sin(this.yaw) * Math.cos(this.pitch);
    const flFy = Math.sin(this.pitch);
    const flFz = -Math.cos(this.yaw) * Math.cos(this.pitch);
    this.flashlightTarget.position.set(this.px + flFx * 10, this.py + flFy * 10, this.pz + flFz * 10);
    this.flashlightFill.position.copy(this.camera.position);
    this.updateDustAndLamps(0, 50, false);

    this.showToast(`MEMASUKI ${ACTIVE_FLOOR.title}`, 'success', 4.5);
    this.emitHud();
  }

  public setGraphicsQuality(quality: GraphicsQuality): void {
    this.graphicsQuality = quality;
    const dpr = window.devicePixelRatio || 1;
    if (quality === 'low') {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      this.flashlight.castShadow = false;
      this.activeLampPoolCount = 2;
      this.dustPoints.visible = false;
    } else if (quality === 'medium') {
      this.renderer.setPixelRatio(Math.min(dpr, 1.25));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFShadowMap;
      this.flashlight.castShadow = true;
      this.flashlight.shadow.mapSize.set(512, 512);
      if (this.flashlight.shadow.map) {
        this.flashlight.shadow.map.dispose();
        this.flashlight.shadow.map = null;
      }
      this.activeLampPoolCount = 3;
      this.dustPoints.visible = true;
    } else {
      this.renderer.setPixelRatio(Math.min(dpr, 1.5));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.flashlight.castShadow = true;
      this.flashlight.shadow.mapSize.set(1024, 1024);
      if (this.flashlight.shadow.map) {
        this.flashlight.shadow.map.dispose();
        this.flashlight.shadow.map = null;
      }
      this.activeLampPoolCount = 4;
      this.dustPoints.visible = true;
    }
    this.renderer.shadowMap.needsUpdate = true;
    this.emitHud();
  }

  public toggleMute(): void {
    this.audio.init();
    this.audio.setMuted(!this.audio.isMuted());
    this.emitHud();
  }

  public toggleBlueprint(): void {
    if (this.phase !== 'playing') return;
    this.showBlueprint = !this.showBlueprint;
    this.audio.playPickup('note');
    this.emitHud();
  }

  public startNewGame(diff?: Difficulty): void {
    if (this.net.getRole() === 'client' && this.net.isConnected()) {
      this.showToast('Menunggu Host memulai ulang sesi co-op...', 'neutral', 3.0);
      this.emitHud();
      return;
    }
    this.beginRun(diff);
  }

  private beginRun(diff?: Difficulty, forcedSeed?: number): void {
    if (diff) this.difficulty = diff;
    this.resetNetRunState();
    this.removeAllRemoteAvatarsVisual();
    this.audio.init();

    // Reset modular PuzzleManager with deterministic session seed (shared in Co-op!)
    this.puzzles.resetAll(forcedSeed);
    this.activePuzzleId = null;
    this.isDowned = false;
    this.spectatePeerId = null;
    this.revivesRemaining = this.difficulty === 'nightmare' ? 1 : 2;

    // Co-op: host tells every client to start the same run (sent BEFORE items so clients don't wipe them)
    if (this.net.getRole() === 'host' && this.net.isConnected()) {
      this.net.send({
        type: 'start_game',
        difficulty: this.difficulty,
        startFloorId: this.startFloorId,
        sessionSeed: this.puzzles.getSessionSeed(),
      });
    }

    // Reset all persistent multi-floor states and load the selected starting floor
    this.floorStates = {};
    this.floorItemCache = {};
    this.floorSceneCache.forEach((cached) => {
      for (const c of cached.containers) {
        c.isOpen = false;
        c.openProgress = 0;
        c.drawerObj.position.z = c.baseZ;
        c.drawerObj.updateMatrixWorld(false);
      }
    });
    this.currentFloorId = this.startFloorId;
    setActiveFloor(this.currentFloorId);
    this.rebuildActiveFloorGeometry();
    this.stairCooldown = 0;

    const cfg = DIFFICULTY_CONFIGS[this.difficulty];
    this.phase = 'playing';
    this.showBlueprint = false;
    this.activeNote = null;
    this.readNoteIds.clear();

    // Reset player at active floor spawn
    const sp = gridToWorld(PLAYER_SPAWN_GRID.x, PLAYER_SPAWN_GRID.z);
    this.px = sp.x;
    this.pz = sp.z;
    this.py = 1.66;
    this.yaw = ACTIVE_FLOOR.playerSpawnYaw;
    this.pitch = -0.02;
    this.flashYaw = this.yaw;
    this.flashPitch = -0.02;
    this.bobPhase = 0;
    this.stepDistAccum = 0;
    this.screenShake = 0;
    this.damageFlash = 0;
    this.adrenalineTimer = 0;

    this.health = cfg.maxHealth;
    this.maxHealth = cfg.maxHealth;
    this.stamina = 100;
    this.staminaExhausted = false;
    this.battery = 100;
    this.spareBatteries = cfg.startSpareBatteries;
    this.flashlightOn = true;
    this.isCrouching = false;
    this.isSprinting = false;
    this.isHiding = false;
    this.currentLocker = null;
    this.holdingBreath = false;
    this.breath = 100;
    this.breathExhausted = false;
    this.noiseLevel = 0;

    // Reset inventory & objective
    this.fusesCarried = 0;
    this.fusesInstalled = 0;
    this.hasDoctorKey = false;
    this.bottles = cfg.startBottles;
    this.medkits = 0;
    this.powerActivated = false;
    this.exitUnlockProgress = 0;
    this.exitOpen = false;
    this.exitOpenOffset = 0;
    if (this.freedomLight) this.freedomLight.intensity = 0;
    this.breakerAngle = -0.65;

    // Reset fuse panel & exit gate visuals (guarded for open-stairwell floors)
    this.fuseSlotMeshes.forEach((m) => (m.visible = false));
    this.fuseLedMats.forEach((m) => m.color.setHex(0xcc2b22));
    if (this.breakerPivot) this.breakerPivot.rotation.x = this.breakerAngle;
    if (this.conduitMat) this.conduitMat.color.setHex(0x5c201a);
    if (this.fuseBoxLight) this.fuseBoxLight.color.setHex(0xff9b3d);
    if (this.exitLight) this.exitLight.color.setHex(0xff2c22);
    if (this.exitLeftDoor) this.exitLeftDoor.position.x = -TILE_SIZE * 0.25;
    if (this.exitRightDoor) this.exitRightDoor.position.x = TILE_SIZE * 0.25;

    // Reset all doors
    this.doors.forEach((d) => {
      d.isOpen = false;
      d.angle = 0;
      d.targetAngle = 0;
      d.pivot.rotation.y = 0;
      d.unlocked = !d.locked;
      const led = d.pivot.parent?.getObjectByName('lock_led') as THREE.Mesh | undefined;
      if (led) {
        (led.material as THREE.MeshBasicMaterial).color.setHex(0xcc3322);
      }
    });

    // Reset locker doors
    this.lockers.forEach((l) => {
      l.doorAngle = 0;
      l.doorPivot.rotation.y = 0;
      l.hitMesh.visible = true;
    });

    // Discovery map: reveal spawn room at start
    this.initDiscoveredGrid();
    this.markDiscoveredAround(PLAYER_SPAWN_GRID.x, PLAYER_SPAWN_GRID.z, 2);

    // Spawn randomized run items + entity reset
    this.spawnRunPickups();
    this.entity.reset();

    // Reset stats
    this.runElapsed = 0;
    this.bottlesThrown = 0;
    this.timesHid = 0;
    this.timesSpotted = 0;
    this.distanceMeters = 0;
    this.damageTaken = 0;
    this.causeOfDeath = 'Tertangkap Entitas 09';
    this.keys.clear();

    this.showToast('Temukan 4 sekering & pasang di Panel Lobi di belakangmu.', 'neutral', 5.5);
    this.requestPointerLock();
    this.emitHud();
  }

  public resumeGame(): void {
    if (this.phase === 'paused' || this.phase === 'note' || this.phase === 'puzzle') {
      this.audio.init();
      this.activeNote = null;
      this.activePuzzleId = null;
      this.phase = 'playing';
      this.keys.clear();
      this.requestPointerLock();
      this.emitHud();
    }
  }

  public pauseGame(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.showBlueprint = false;
      this.keys.clear();
      this.exitPointerLock();
      this.emitHud();
    }
  }

  public returnToTitle(): void {
    this.phase = 'title';
    this.activeNote = null;
    this.activePuzzleId = null;
    this.isDowned = false;
    this.spectatePeerId = null;
    this.showBlueprint = false;
    this.keys.clear();
    this.exitPointerLock();
    this.emitHud();
  }

  public closeNote(): void {
    if (this.phase === 'note') {
      this.activeNote = null;
      this.phase = 'playing';
      this.requestPointerLock();
      this.emitHud();
    }
  }

  public closePuzzle(): void {
    if (this.phase === 'puzzle') {
      this.activePuzzleId = null;
      this.phase = 'playing';
      this.requestPointerLock();
      this.emitHud();
    }
  }

  private openPuzzle(puzzleId: string): void {
    const st = this.puzzles.getPuzzle(puzzleId);
    if (!st) return;
    this.activePuzzleId = puzzleId;
    this.phase = 'puzzle';
    this.keys.clear();
    this.exitPointerLock();
    this.emitHud();
  }

  public performPuzzleAction(puzzleId: string, action: PuzzleActionPayload): void {
    const boostedAction: PuzzleActionPayload =
      action.type === 'timed_hold_step'
        ? {
            ...action,
            coopActive:
              this.net.isConnected() &&
              Array.from(this.remoteAvatars.values()).some(
                (a) =>
                  a.state.alive &&
                  a.state.floorId === this.currentFloorId &&
                  Math.hypot(a.state.x - this.px, a.state.z - this.pz) < 4.5
              ),
          }
        : action;

    const res = this.puzzles.applyAction(puzzleId, boostedAction);
    if (!res) return;

    if (res.feedbackText) {
      this.showToast(res.feedbackText, res.feedbackTone ?? 'neutral', 3.4);
    }
    if (res.mistakeNow) {
      this.audio.playPuzzleSfx('error');
      this.screenShake = Math.max(this.screenShake, 0.2);
    } else if (res.solvedNow) {
      this.audio.playPuzzleSfx('solve');
      this.applyPuzzleSolvedReward(res.state);
      if (this.phase === 'puzzle' && this.activePuzzleId === puzzleId) {
        this.activePuzzleId = null;
        this.phase = 'playing';
        this.requestPointerLock();
      }
    } else if (res.changed && boostedAction.type !== 'timed_hold_step') {
      this.audio.playPuzzleSfx(boostedAction.type === 'sequence_press' ? 'valve' : 'beep');
    }

    if (res.noiseRadius && res.noiseRadius > 0) {
      this.emitSound({
        x: this.px,
        z: this.pz,
        radius: res.noiseRadius,
        priority: res.mistakeNow ? 8 : 6,
        kind: res.mistakeNow ? 'door' : 'fuse',
      });
    }

    if (res.changed && this.net.isConnected()) {
      this.net.send({
        type: 'puzzle_sync',
        floorId: res.state.floorId,
        puzzle: res.state,
        byName: this.net.localName,
      });
    }

    this.updatePuzzlePanelVisuals();
    this.emitHud();
  }

  private applyPuzzleSolvedReward(state: PuzzleRuntimeState): void {
    if (state.floorId !== this.currentFloorId) return;
    if (state.rewardType === 'unlock_door') {
      for (const d of this.doors) {
        if (!d.unlocked) {
          d.unlocked = true;
          d.locked = false;
          const led = d.pivot.parent?.getObjectByName('lock_led') as THREE.Mesh | undefined;
          if (led) (led.material as THREE.MeshBasicMaterial).color.setHex(0x2fd68a);
          this.netSendDoor(d);
        }
      }
      this.hasDoctorKey = true;
    }
    this.updatePuzzlePanelVisuals();
  }

  public requestPointerLock(): void {
    try {
      const el = this.renderer.domElement;
      if (el && el.requestPointerLock && document.pointerLockElement !== el) {
        const res = el.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') res.catch(() => {});
      }
    } catch {
      // Fallback drag look remains active seamlessly
    }
  }

  private exitPointerLock(): void {
    try {
      if (document.pointerLockElement && document.exitPointerLock) {
        document.exitPointerLock();
      }
    } catch {
      // ignore
    }
  }

  // Mobile/fallback action triggers callable from HUD buttons if desired
  public triggerInteract(): void {
    if (this.phase !== 'playing') return;
    if (this.isDowned) return;
    if (this.isHiding) {
      this.exitLocker();
      return;
    }
    if (this.focusedAction) {
      this.focusedAction.execute();
    }
  }

  public toggleFlashlight(): void {
    if (this.phase !== 'playing') return;
    if (!this.flashlightOn && this.battery <= 0.1) {
      if (this.spareBatteries > 0) {
        this.reloadBattery();
        this.flashlightOn = true;
        this.audio.playFlashlightClick(true);
      } else {
        this.showToast('Baterai habis! Cari baterai cadangan.', 'warn', 2.4);
        this.audio.playFlashlightClick(false);
      }
      return;
    }
    this.flashlightOn = !this.flashlightOn;
    this.audio.playFlashlightClick(this.flashlightOn);
    this.emitHud();
  }

  public reloadBattery(): void {
    if (this.phase !== 'playing') return;
    if (this.spareBatteries <= 0) {
      this.showToast('Tidak ada baterai cadangan.', 'neutral', 1.8);
      return;
    }
    if (this.battery >= 94) {
      this.showToast('Baterai senter masih penuh.', 'neutral', 1.5);
      return;
    }
    this.spareBatteries--;
    this.battery = Math.min(100, this.battery + 62);
    this.audio.playPickup('battery');
    this.showToast(`Baterai diganti (${Math.round(this.battery)}%)`, 'success', 2.0);
    this.emitHud();
  }

  public useMedkit(): void {
    if (this.phase !== 'playing') return;
    if (this.medkits <= 0) return;
    if (this.health >= this.maxHealth) {
      this.showToast('Kondisi fisik sudah pulih.', 'neutral', 1.6);
      return;
    }
    this.medkits--;
    this.health = this.maxHealth;
    this.damageFlash = 0;
    this.audio.playPickup('medkit');
    this.showToast('Luka dibalut dengan P3K.', 'success', 2.4);
    this.emitHud();
  }

  public throwBottle(): void {
    if (this.phase !== 'playing' || this.isHiding) return;
    if (this.bottles <= 0) {
      this.showToast('Tidak ada botol kaca untuk dilempar.', 'neutral', 1.8);
      return;
    }
    this.bottles--;
    this.bottlesThrown++;
    this.audio.playBottleThrow();

    const dir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ')).normalize();
    const start = new THREE.Vector3(this.px, this.py - 0.1, this.pz).addScaledVector(dir, 0.55);

    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x7bc2a0,
      transparent: true,
      opacity: 0.85,
      roughness: 0.15,
    });
    const bm = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.19, 8), glassMat);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.032, 0.1, 8), glassMat);
    neck.position.y = 0.13;
    bm.add(body, neck);
    bm.position.copy(start);
    this.dynamicGroup.add(bm);

    const speed = 12.2;
    const vel = dir.multiplyScalar(speed);
    vel.y += 2.6;

    this.thrownBottles.push({
      mesh: bm,
      pos: start.clone(),
      vel,
      rotVel: new THREE.Vector3(8 + Math.random() * 6, 4, 6 + Math.random() * 5),
      alive: true,
    });
    this.emitHud();
  }

  public setTouchMove(mx: number, my: number): void {
    this.touchMoveX = mx;
    this.touchMoveY = my;
  }

  public setTouchSprint(active: boolean): void {
    this.touchSprint = active;
  }

  public setTouchHoldBreath(active: boolean): void {
    this.touchHoldBreath = active;
  }

  public toggleCrouch(): void {
    if (this.phase !== 'playing' || this.isHiding) return;
    this.isCrouching = !this.isCrouching;
    this.emitHud();
  }

  // ==================== INPUT EVENTS ====================

  private onKeyDown = (e: KeyboardEvent) => {
    const code = e.code;

    if (code === 'Tab' && this.phase === 'playing') {
      e.preventDefault();
      this.toggleBlueprint();
      return;
    }

    if (code === 'Escape') {
      if (this.phase === 'note') {
        e.preventDefault();
        this.closeNote();
      } else if (this.phase === 'playing' && this.showBlueprint) {
        e.preventDefault();
        this.showBlueprint = false;
        this.emitHud();
      } else if (this.phase === 'playing') {
        this.pauseGame();
      } else if (this.phase === 'paused') {
        this.resumeGame();
      }
      return;
    }

    if (this.phase === 'note') {
      if (code === 'KeyE' || code === 'Space' || code === 'Enter') {
        e.preventDefault();
        this.closeNote();
      }
      return;
    }

    if (this.phase !== 'playing') return;

    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
      e.preventDefault();
    }

    if (e.repeat) return;
    this.keys.add(code);

    if (code === 'KeyF') this.toggleFlashlight();
    if (code === 'KeyE') this.triggerInteract();
    if (code === 'KeyR') this.reloadBattery();
    if (code === 'KeyG' || code === 'KeyQ') this.throwBottle();
    if (code === 'KeyH') this.useMedkit();
    if (code === 'F2') {
      e.preventDefault();
      this.toggleDevDisableEnemy();
    }
    if (code === 'F3') {
      e.preventDefault();
      this.toggleDevFullbright();
    }
    if (code === 'F4') {
      e.preventDefault();
      this.devUnlockAll();
    }
    if (code === 'F5') {
      e.preventDefault();
      this.toggleDevUnlimitedStamina();
    }
    if (code === 'KeyM') this.toggleBlueprint();
    if (code === 'KeyC') {
      this.isCrouching = !this.isCrouching;
    }
    if (code === 'KeyP') this.pauseGame();
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onMouseMove = (e: MouseEvent) => {
    if (this.phase !== 'playing') return;
    const sens = 0.0021;
    if (this.pointerLocked) {
      this.applyLookDelta(e.movementX * sens, e.movementY * sens);
    } else if (this.isDraggingLook) {
      const dx = e.clientX - this.lastDragX;
      const dy = e.clientY - this.lastDragY;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      this.applyLookDelta(dx * 0.0042, dy * 0.0042);
    }
  };

  private onMouseDown = (e: MouseEvent) => {
    if (this.phase !== 'playing') return;
    this.audio.init();
    if (e.button === 2) {
      // Right-click throws a glass bottle distraction!
      this.throwBottle();
      return;
    }
    if (e.button === 0) {
      if (!this.pointerLocked) {
        this.requestPointerLock();
        this.isDraggingLook = true;
        this.lastDragX = e.clientX;
        this.lastDragY = e.clientY;
      }
    }
  };

  private onMouseUp = () => {
    this.isDraggingLook = false;
  };

  private activeTouchId: number | null = null;
  private lastTouchX = 0;
  private lastTouchY = 0;

  private onTouchStart = (e: TouchEvent) => {
    if (this.phase !== 'playing') return;
    this.audio.init();
    if (this.activeTouchId === null && e.changedTouches.length > 0) {
      const t = e.changedTouches[0];
      this.activeTouchId = t.identifier;
      this.lastTouchX = t.clientX;
      this.lastTouchY = t.clientY;
    }
  };

  private onTouchMove = (e: TouchEvent) => {
    if (this.phase !== 'playing' || this.activeTouchId === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === this.activeTouchId) {
        const dx = t.clientX - this.lastTouchX;
        const dy = t.clientY - this.lastTouchY;
        this.lastTouchX = t.clientX;
        this.lastTouchY = t.clientY;
        this.applyLookDelta(dx * 0.0052, dy * 0.0052);
        break;
      }
    }
  };

  private onTouchEnd = (e: TouchEvent) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === this.activeTouchId) {
        this.activeTouchId = null;
        break;
      }
    }
  };

  private onContextMenu = (e: MouseEvent) => {
    if (this.phase === 'playing') e.preventDefault();
  };

  private onPointerLockChange = () => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    // Note: we intentionally do NOT force-pause on pointer lock loss so players in iframes/drag-look can still play smoothly!
    // Players can pause anytime with ESC or P.
    this.emitHud();
  };

  private onResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth;
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousemove', this.onMouseMove);
    this.renderer.domElement.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    this.renderer.domElement.addEventListener('touchstart', this.onTouchStart, { passive: true });
    this.renderer.domElement.addEventListener('touchmove', this.onTouchMove, { passive: true });
    window.addEventListener('touchend', this.onTouchEnd);
    window.addEventListener('touchcancel', this.onTouchEnd);
    this.renderer.domElement.addEventListener('contextmenu', this.onContextMenu);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    window.addEventListener('resize', this.onResize);
  }

  private applyLookDelta(dyaw: number, dpitch: number): void {
    if (this.isDowned) return;
    if (this.isHiding) {
      this.hidePeekYaw = Math.max(-0.46, Math.min(0.46, this.hidePeekYaw - dyaw));
      this.hidePeekPitch = Math.max(-0.32, Math.min(0.32, this.hidePeekPitch - dpitch));
    } else {
      this.yaw -= dyaw;
      this.pitch = Math.max(-1.22, Math.min(1.22, this.pitch - dpitch));
    }
  }

  // ==================== WORLD HELPERS ====================

  private doorQuery: DoorBlockQuery = (gx: number, gz: number) => {
    const d = this.doorMap.get(`${gx},${gz}`);
    if (!d) return 'open';
    if (!d.unlocked) return 'locked';
    return d.isOpen ? 'open' : 'closed';
  };

  private computeStereoPan(wx: number, wz: number): number {
    const dx = wx - this.px;
    const dz = wz - this.pz;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) return 0;
    // Camera right vector for YXZ yaw: (cos(yaw), 0, -sin(yaw))
    const rx = Math.cos(this.yaw);
    const rz = -Math.sin(this.yaw);
    return (dx * rx + dz * rz) / len;
  }

  private emitSound(ev: SoundEvent): void {
    const cfg = DIFFICULTY_CONFIGS[this.difficulty];
    this.entity.hearSound(ev, cfg, this.fusesInstalled, this.doorQuery);
    // Co-op client: forward noise to host, whose Entitas 09 AI is authoritative
    if (this.net.getRole() === 'client' && this.net.isConnected()) {
      this.net.send({ type: 'sound_alert', floorId: this.currentFloorId, ...ev });
    }
  }

  private showToast(
    text: string,
    tone: 'neutral' | 'warn' | 'danger' | 'success' = 'neutral',
    duration = 3.0
  ): void {
    this.toastText = text;
    this.toastTone = tone;
    this.toastTimer = duration;
  }

  private enterLocker(locker: LockerInstance): void {
    this.isHiding = true;
    this.currentLocker = locker;
    this.hidePeekYaw = 0;
    this.hidePeekPitch = 0;
    this.isCrouching = false;
    this.isSprinting = false;
    this.timesHid++;
    locker.doorAngle = 1.15; // quick open animation then swings shut
    this.audio.playLockerDoor(true);

    // Auto-switch off flashlight when stepping inside for natural stealth intuition
    if (this.flashlightOn) {
      this.flashlightOn = false;
      this.audio.playFlashlightClick(false);
    }

    this.px = locker.insidePos.x;
    this.pz = locker.insidePos.z;
    this.yaw = locker.outYaw;
    this.pitch = 0;

    // Slight metallic latch sound (entity hears only if very close)
    this.emitSound({
      x: locker.frontPos.x,
      z: locker.frontPos.z,
      radius: 5.5,
      priority: 4,
      kind: 'door',
    });
    this.emitHud();
  }

  private exitLocker(): void {
    if (!this.currentLocker) return;
    const lk = this.currentLocker;
    lk.doorAngle = 1.25;
    this.px = lk.frontPos.x;
    this.pz = lk.frontPos.z;
    this.yaw = lk.outYaw;
    this.pitch = 0;
    this.isHiding = false;
    this.holdingBreath = false;
    this.currentLocker = null;
    this.audio.playLockerDoor(false);
    this.emitHud();
  }

  private interactDoor(door: DoorInstance, byEntity = false): void {
    if (!door.unlocked) {
      if (byEntity) return;
      if (this.hasDoctorKey) {
        // Unlock ALL magnetic doors of Sayap Isolasi B-2 simultaneously!
        for (const lg of LOCKED_DOOR_GRIDS) {
          const ld = this.doorMap.get(`${lg.x},${lg.z}`);
          if (ld && !ld.unlocked) {
            ld.unlocked = true;
            ld.locked = false;
            const led = ld.pivot.parent?.getObjectByName('lock_led') as THREE.Mesh | undefined;
            if (led) (led.material as THREE.MeshBasicMaterial).color.setHex(0x2fd68a);
          }
        }
        door.isOpen = true;
        door.targetAngle = Math.PI * 0.56;
        this.audio.playKeyUnlock();
        this.showToast(`Kunci magnetik ${ACTIVE_FLOOR.lockedRoomLabel} terbuka!`, 'success', 3.4);
        this.emitSound({ x: door.wx, z: door.wz, radius: 13, priority: 6, kind: 'door' });
        this.netSendDoor(door);
      } else {
        this.audio.playDoorLockedRattle();
        this.showToast(`Terkunci! Butuh ${ACTIVE_FLOOR.keyLabel}.`, 'warn', 3.4);
      }
      return;
    }

    door.isOpen = !door.isOpen;
    if (door.isOpen) {
      // Swing away from whoever opened it for smooth doorway motion
      const ox = byEntity ? this.entity.x : this.px;
      const oz = byEntity ? this.entity.z : this.pz;
      const side = door.orientation === 'H' ? oz - door.wz : ox - door.wx;
      door.targetAngle = side >= 0 ? -Math.PI * 0.54 : Math.PI * 0.54;
    } else {
      door.targetAngle = 0;
    }
    // Client-side entity never opens doors locally (host is authoritative), so always safe to sync
    this.netSendDoor(door);

    const dist = Math.hypot(door.wx - this.px, door.wz - this.pz);
    const pan = this.computeStereoPan(door.wx, door.wz);
    this.audio.playDoorCreak(door.isOpen, byEntity ? dist : 0, byEntity ? pan : 0);
    if (door.isOpen) {
      this.updatePropVisibilityCulling();
    }

    if (!byEntity) {
      this.emitSound({
        x: door.wx,
        z: door.wz,
        radius: 10.5,
        priority: 6,
        kind: 'door',
      });
    }
  }

  private interactContainer(c: ContainerInstance): void {
    c.isOpen = !c.isOpen;
    {
      let m = this.netContainerOverrides.get(this.currentFloorId);
      if (!m) {
        m = new Map();
        this.netContainerOverrides.set(this.currentFloorId, m);
      }
      m.set(c.id, c.isOpen);
    }
    this.net.send({ type: 'container_toggle', floorId: this.currentFloorId, containerId: c.id, isOpen: c.isOpen });
    this.audio.playDoorCreak(c.isOpen, 0, 0);
    this.emitSound({
      x: c.wx,
      z: c.wz,
      radius: 7.0,
      priority: 4,
      kind: 'door',
    });
    if (c.isOpen) {
      const hasLootInside = this.pickups.some(
        (p) => p.containerId === c.id && (!p.collected || p.kind === 'note')
      );
      if (!hasLootInside) {
        this.showToast(`${c.label} kosong.`, 'neutral', 1.8);
      }
    }
    this.emitHud();
  }

  private interactFuseBox(): void {
    if (this.powerActivated) {
      if (this.exitOpen) {
        this.showToast('Pintu keluar sudah terbuka! Lari keluar!', 'success', 2.5);
      } else {
        this.showToast('Daya aktif — tunggu pintu besi terbuka penuh!', 'warn', 2.2);
      }
      return;
    }

    if (this.fusesCarried > 0 && this.fusesInstalled < this.fusesTotal) {
      const toInstall = Math.min(this.fusesCarried, this.fusesTotal - this.fusesInstalled);
      for (let i = 0; i < toInstall; i++) {
        const slot = this.fusesInstalled;
        this.fuseSlotMeshes[slot].visible = true;
        this.fuseLedMats[slot].color.setHex(0x36f5b0);
        this.fusesInstalled++;
        this.fusesCarried--;
      }
      this.audio.playFuseInstall();
      if (this.currentFloorId === 'floor1') {
        const res = this.puzzles.applyAction('f1_main_fusebox', { type: 'item_install', amount: toInstall });
        if (res?.changed && this.net.isConnected()) {
          this.net.send({
            type: 'puzzle_sync',
            floorId: 'floor1',
            puzzle: res.state,
            byName: this.net.localName,
          });
        }
      }
      this.netSendFuseSync();
      this.screenShake = Math.max(this.screenShake, 0.25);

      // Loud electrical spark attracts Entitas 09!
      const fp = gridToWorld(FUSE_BOX_GRID.x, FUSE_BOX_GRID.z);
      this.emitSound({
        x: fp.x,
        z: fp.z,
        radius: 34,
        priority: 9,
        kind: 'fuse',
      });

      if (this.fusesInstalled >= this.fusesTotal) {
        if (this.conduitMat) this.conduitMat.color.setHex(0xe8a832);
        if (this.fuseBoxLight) this.fuseBoxLight.color.setHex(0x52ebb3);
        this.showToast('Semua sekering terpasang! Tarik tuas daya [E]!', 'success', 4.5);
      } else {
        this.showToast(
          `Sekering terpasang (${this.fusesInstalled}/${this.fusesTotal}) — Percikan terdengar keras!`,
          'warn',
          3.8
        );
      }
      return;
    }

    if (this.fusesInstalled >= this.fusesTotal && !this.powerActivated) {
      this.powerActivated = true;
      this.exitUnlockProgress = 0;
      if (this.conduitMat) this.conduitMat.color.setHex(0x3cf0a5);
      this.audio.playPowerSwitch();
      this.netSendFuseSync();
      this.screenShake = 0.45;
      this.showToast(
        'SIRENE DARURAT AKTIF! BERTAHAN SAMPAI GERBANG TERBUKA!',
        'danger',
        5.5
      );
      const fp = gridToWorld(FUSE_BOX_GRID.x, FUSE_BOX_GRID.z);
      this.emitSound({
        x: fp.x,
        z: fp.z,
        radius: 90,
        priority: 10,
        kind: 'power',
      });
      return;
    }

    this.showToast(
      `Butuh ${this.fusesTotal - this.fusesInstalled} sekering lagi. Cari di ruangan Bangsal 09.`,
      'neutral',
      2.6
    );
  }

  private interactPickup(p: PickupInstance): void {
    if (p.collected && p.kind !== 'note') return;

    if (p.kind === 'note' && p.note) {
      p.read = true;
      this.readNoteIds.add(p.note.id);
      this.activeNote = this.puzzles.enrichLoreNote(this.currentFloorId, p.note);
      this.phase = 'note';
      this.keys.clear();
      this.audio.playPickup('note');
      this.exitPointerLock();
      this.emitHud();
      return;
    }

    if (p.kind === 'bottle' && this.bottles >= this.maxBottles) {
      this.showToast(`Tas botol penuh (${this.bottles}/${this.maxBottles}). Lempar dengan [G].`, 'neutral', 2.2);
      return;
    }

    p.collected = true;
    p.group.visible = false;
    this.netMarkCollected(this.currentFloorId, p.id);
    this.net.send({
      type: 'item_pickup',
      floorId: this.currentFloorId,
      itemId: p.id,
      kind: p.kind,
      byName: this.net.localName,
    });

    if (p.kind === 'fuse') {
      this.fusesCarried++;
      this.audio.playPickup('fuse');
      const totalOwned = this.fusesCarried + this.fusesInstalled;
      this.showToast(
        `Sekering diambil (${totalOwned}/${this.fusesTotal}). Pasang di Panel Lobi!`,
        'success',
        3.2
      );
    } else if (p.kind === 'doctor_key') {
      this.hasDoctorKey = true;
      this.audio.playPickup('key');
      this.showToast(`${ACTIVE_FLOOR.keyLabel} ditemukan! Buka pintu ${ACTIVE_FLOOR.lockedRoomLabel}.`, 'success', 4.0);
    } else if (p.kind === 'battery') {
      if (this.battery < 40) {
        this.battery = Math.min(100, this.battery + 62);
        this.showToast('Baterai langsung terpasang ke senter.', 'success', 2.4);
      } else {
        this.spareBatteries++;
        this.showToast(`Baterai cadangan disimpan [R] (${this.spareBatteries}).`, 'success', 2.4);
      }
      this.audio.playPickup('battery');
    } else if (p.kind === 'bottle') {
      this.bottles++;
      this.audio.playPickup('bottle');
      this.showToast(`Botol kaca diambil (${this.bottles}/${this.maxBottles}) — [G] / Klik Kanan untuk lempar.`, 'neutral', 2.8);
    } else if (p.kind === 'medkit') {
      if (this.health < this.maxHealth) {
        this.health = this.maxHealth;
        this.showToast('P3K langsung digunakan — Luka pulih!', 'success', 2.8);
      } else {
        this.medkits++;
        this.showToast('Kotak P3K disimpan — tekan [H] saat terluka.', 'success', 2.8);
      }
      this.audio.playPickup('medkit');
    }
    this.emitHud();
  }

  private handleEntityAttack(fromLocker: boolean): void {
    if (this.phase !== 'playing') return;

    // Pulling player out of locker is always terrifying and forces player out
    if (fromLocker && this.currentLocker) {
      this.currentLocker.hitMesh.visible = true;
      this.currentLocker.doorAngle = 1.6;
      this.isHiding = false;
      this.holdingBreath = false;
      this.px = this.currentLocker.frontPos.x;
      this.pz = this.currentLocker.frontPos.z;
      this.currentLocker = null;
    }

    this.health--;
    this.damageTaken++;

    if (this.health > 0) {
      // Non-lethal survival hit (Normal mode 1st strike!) -> frantic adrenaline burst + entity recoils!
      this.damageFlash = 1.0;
      this.screenShake = 0.85;
      this.adrenalineTimer = 3.2;
      this.stamina = Math.max(this.stamina, 65);
      this.staminaExhausted = false;
      this.audio.playPlayerHit();
      this.entity.triggerRecoil(3.9);
      this.showToast(
        fromLocker
          ? 'IA MENARIKMU DARI LOKER! LARI SEKARANG!'
          : 'KAU TERLUKA PARAH! LARI & BERSEMBUNYI!',
        'danger',
        4.0
      );
      this.emitHud();
      return;
    }

    // Fatal capture -> trigger dramatic 3D Jumpscare!
    this.causeOfDeath = fromLocker
      ? 'Diseret keluar dari loker persembunyian'
      : this.powerActivated
      ? 'Gagal keluar saat sirene darurat berbunyi'
      : 'Tertangkap Entitas 09 di ' + getRoomNameAt(worldToGrid(this.px, this.pz).x, worldToGrid(this.px, this.pz).z);

    this.phase = 'jumpscare';
    this.showBlueprint = false;
    this.jumpscareTimer = 1.18;
    this.jumpscareStartYaw = Math.atan2(this.px - this.entity.x, this.pz - this.entity.z);
    this.yaw = this.jumpscareStartYaw;
    this.pitch = 0.06;
    this.audio.playJumpscare();
    this.keys.clear();
    this.emitHud();
  }

  // ==================== COLLISION RESOLUTION ====================

  private resolveCollisions(nx: number, nz: number, radius = 0.36): { x: number; z: number } {
    let x = nx;
    let z = nz;

    const pushOut = (box: AABB) => {
      const closestX = Math.max(box.minX, Math.min(x, box.maxX));
      const closestZ = Math.max(box.minZ, Math.min(z, box.maxZ));
      const dx = x - closestX;
      const dz = z - closestZ;
      const dSq = dx * dx + dz * dz;
      if (dSq < radius * radius) {
        const d = Math.sqrt(dSq);
        if (d > 0.0001) {
          const pen = radius - d;
          x += (dx / d) * pen;
          z += (dz / d) * pen;
        } else {
          // Center inside AABB: push along shallowest axis
          const penL = Math.abs(x - box.minX);
          const penR = Math.abs(box.maxX - x);
          const penT = Math.abs(z - box.minZ);
          const penB = Math.abs(box.maxZ - z);
          const m = Math.min(penL, penR, penT, penB);
          if (m === penL) x = box.minX - radius;
          else if (m === penR) x = box.maxX + radius;
          else if (m === penT) z = box.minZ - radius;
          else z = box.maxZ + radius;
        }
      }
    };

    // Two solver iterations guarantee buttery smooth corner sliding
    for (let iter = 0; iter < 2; iter++) {
      for (let i = 0; i < this.staticColliders.length; i++) pushOut(this.staticColliders[i]);
      for (let i = 0; i < this.dynamicColliders.length; i++) pushOut(this.dynamicColliders[i]);

      // Locker exteriors
      for (let i = 0; i < this.lockers.length; i++) {
        pushOut(this.lockers[i].aabb);
      }

      // Open sliding GLB drawers (cached AABB — slimmer padding prevents wedging in narrow aisles!)
      for (let i = 0; i < this.containers.length; i++) {
        const c = this.containers[i];
        if (c.openProgress > 0.25 && c.cachedAabb) {
          pushOut({
            minX: c.cachedAabb.minX + 0.04,
            maxX: c.cachedAabb.maxX - 0.04,
            minZ: c.cachedAabb.minZ + 0.04,
            maxZ: c.cachedAabb.maxZ - 0.04,
          });
        }
      }

      // Closed / locked door leaves (skip collision once door swings past 0.35 rad so player never snags)
      for (let i = 0; i < this.doors.length; i++) {
        const d = this.doors[i];
        if (!d.isOpen && Math.abs(d.angle) < 0.35) {
          const hw = d.orientation === 'H' ? 0.76 : 0.12;
          const hd = d.orientation === 'H' ? 0.12 : 0.76;
          pushOut({ minX: d.wx - hw, maxX: d.wx + hw, minZ: d.wz - hd, maxZ: d.wz + hd });
        }
      }

      // Sealed Exit Gate (only on floors with hasExitGate === true!)
      if (ACTIVE_FLOOR.hasExitGate && !this.exitOpen) {
        const ep = gridToWorld(EXIT_GRID.x, EXIT_GRID.z);
        if (EXIT_FACING === 'W' || EXIT_FACING === 'E') {
          const gateX = ep.x + (EXIT_FACING === 'W' ? -TILE_SIZE / 2 + 0.24 : TILE_SIZE / 2 - 0.24);
          pushOut({
            minX: gateX - 0.18,
            maxX: gateX + 0.18,
            minZ: ep.z - TILE_SIZE / 2,
            maxZ: ep.z + TILE_SIZE / 2,
          });
        } else {
          const gateZ = ep.z - TILE_SIZE / 2 + 0.24;
          pushOut({
            minX: ep.x - TILE_SIZE / 2,
            maxX: ep.x + TILE_SIZE / 2,
            minZ: gateZ - 0.18,
            maxZ: gateZ + 0.18,
          });
        }
      }
    }

    // Final static wall clamp pass guarantees dynamic props/drawers never push player into a wall
    for (let i = 0; i < this.staticColliders.length; i++) pushOut(this.staticColliders[i]);

    return { x, z };
  }

  // ==================== UPDATE LOOP ====================

  private loop = (now: number) => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);

    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;
    this.globalTime += dt;

    if (this.phase === 'title') {
      this.updateTitleShowcase(dt);
    } else if (this.phase === 'playing') {
      this.updatePlaying(dt);
    } else if (this.phase === 'jumpscare') {
      this.updateJumpscare(dt);
    } else {
      // paused / note / gameover / victory: gentle ambient dust & lamp hum
      this.updateDustAndLamps(dt, 99, false);
      this.audio.updateContinuous({
        playing: false,
        entityDist: 99,
        entityPan: 0,
        entityWallHits: 4,
        isChase: false,
        detection: 0,
        heartbeatIntensity: 0,
        emfLevel: 0,
        staticLevel: 0,
        powerAlarm: false,
      });
    }

    this.updateNetwork(dt);
    this.renderer.render(this.scene, this.camera);

    // Throttled HUD update (~12Hz during active play for silky UI with minimal React re-renders)
    if (this.phase === 'playing' || this.phase === 'jumpscare') {
      this.hudEmitAccum += dt;
      if (this.hudEmitAccum >= 0.085) {
        this.hudEmitAccum = 0;
        this.emitHud();
      }
    }
  };

  private updateTitleShowcase(dt: number): void {
    const t = this.globalTime;
    const sc = ACTIVE_FLOOR.titleShowcase;
    const base = gridToWorld(sc.camX, sc.camZ);
    const camX = base.x + Math.sin(t * 0.22) * 1.3;
    const camZ = base.z + Math.cos(t * 0.31) * 0.28;
    const camY = 1.56 + Math.sin(t * 0.7) * 0.04;
    this.camera.position.set(camX, camY, camZ);
    const lookTarget = gridToWorld(sc.lookX, sc.lookZ);
    this.camera.lookAt(lookTarget.x, 1.48 + Math.sin(t * 0.45) * 0.05, lookTarget.z);

    const entSpot = gridToWorld(sc.entX, sc.entZ);
    this.entity.setTitleShowcasePose(entSpot.x, entSpot.z, -Math.PI / 2, t);

    // Dim moody flashlight beam drifting along the wet checkered floor
    this.flashlightHand.visible = false;
    this.flashlight.position.set(camX, camY - 0.1, camZ);
    this.flashlightTarget.position.set(lookTarget.x, 1.15 + Math.sin(t * 0.6) * 0.15, lookTarget.z + Math.sin(t * 0.5) * 0.7);
    const titleFlicker = Math.sin(t * 17) > 0.92 ? 1.8 : 4.2;
    this.flashlight.intensity = titleFlicker;
    this.flashlightFill.position.copy(this.camera.position);
    this.flashlightFill.intensity = 0.45;
    this.flashlightCone.visible = true;
    this.flashlightCone.position.copy(this.flashlight.position);
    this.flashlightCone.lookAt(this.flashlightTarget.position);

    this.updateDustAndLamps(dt, 6.5, false);
    for (let i = 0; i < this.cullableProps.length; i++) {
      this.cullableProps[i].group.visible = true;
    }
  }

  private updateJumpscare(dt: number): void {
    this.jumpscareTimer -= dt;
    const prog = Math.min(1, 1 - this.jumpscareTimer / 1.18);
    this.flashlightHand.visible = false;

    const shakeX = (Math.random() - 0.5) * 0.14;
    const shakeY = (Math.random() - 0.5) * 0.14;
    this.camera.position.set(this.px + shakeX, 1.62 + shakeY, this.pz);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.set(
      0.08 + (Math.random() - 0.5) * 0.14,
      this.jumpscareStartYaw + (Math.random() - 0.5) * 0.14,
      (Math.random() - 0.5) * 0.22
    );

    this.entity.setJumpscarePose(this.camera.position, this.jumpscareStartYaw, prog);

    // Harsh strobe flashlight right onto the entity's screaming skull!
    this.flashlight.position.copy(this.camera.position);
    const fx = -Math.sin(this.jumpscareStartYaw);
    const fz = -Math.cos(this.jumpscareStartYaw);
    this.flashlightTarget.position.set(this.px + fx * 2, 1.55, this.pz + fz * 2);
    this.flashlight.intensity = Math.floor(this.globalTime * 28) % 2 === 0 ? 11 : 2.5;
    this.flashlightCone.visible = false;

    if (this.jumpscareTimer <= 0) {
      // Co-op Downed / Spectate: if any teammate is still alive, enter downed/spectate mode instead of instant gameover!
      const aliveTeammate = this.net.isConnected()
        ? Array.from(this.remoteAvatars.values()).find((a) => a.state.alive)
        : undefined;
      if (aliveTeammate) {
        this.isDowned = true;
        this.spectatePeerId = aliveTeammate.peerId;
        this.phase = 'playing';
        this.net.send({
          type: 'player_downed',
          peerId: this.net.getLocalPeerId(),
          name: this.net.localName,
          floorId: this.currentFloorId,
          x: this.px,
          z: this.pz,
        });
        this.showToast(
          `Kamu gugur! Menyaksikan ${aliveTeammate.state.name} — minta rekan melakukan Revive [E].`,
          'danger',
          5.0
        );
        this.emitHud();
        return;
      }

      if (this.net.isConnected()) {
        this.net.send({ type: 'coop_gameover', cause: this.causeOfDeath });
      }
      this.phase = 'gameover';
      this.exitPointerLock();
      this.emitHud();
    }
  }

  private updatePlaying(dt: number): void {
    const cfg = DIFFICULTY_CONFIGS[this.difficulty];
    this.runElapsed += dt;

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastText = null;
    }

    // Co-op Downed / Spectate camera mode: watch alive teammate while waiting for revive
    if (this.isDowned) {
      this.flashlightHand.visible = false;
      this.flashlight.intensity = 0;
      this.flashlightCone.visible = false;
      this.focusedAction = null;

      let target = this.spectatePeerId ? this.remoteAvatars.get(this.spectatePeerId) : undefined;
      if (!target || !target.state.alive) {
        target = Array.from(this.remoteAvatars.values()).find((a) => a.state.alive);
        this.spectatePeerId = target?.peerId ?? null;
      }

      if (target && target.state.alive) {
        const st = target.state;
        if (st.floorId === this.currentFloorId) {
          const backX = st.x + Math.sin(st.yaw) * 1.45;
          const backZ = st.z + Math.cos(st.yaw) * 1.45;
          this.camera.position.lerp(new THREE.Vector3(backX, st.y + 1.85, backZ), Math.min(1, dt * 6));
          this.camera.lookAt(st.x, st.y + 1.35, st.z);
        }
      } else {
        // All co-op players are downed -> trigger shared gameover
        this.isDowned = false;
        this.phase = 'gameover';
        this.exitPointerLock();
        this.emitHud();
      }
      this.updateDustAndLamps(dt, 99, this.powerActivated);
      return;
    }

    this.flashlightHand.visible = !this.isHiding;
    if (this.damageFlash > 0) this.damageFlash = Math.max(0, this.damageFlash - dt * 0.65);
    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt * 2.4);
    if (this.adrenalineTimer > 0) this.adrenalineTimer = Math.max(0, this.adrenalineTimer - dt);

    // Optional keyboard Arrow turn fallback (for players without mouse / touchpad)
    const turnSpeed = 2.05;
    if (this.keys.has('ArrowLeft')) this.applyLookDelta(-turnSpeed * dt, 0);
    if (this.keys.has('ArrowRight')) this.applyLookDelta(turnSpeed * dt, 0);

    // 1. PLAYER MOVEMENT OR LOCKER HIDING
    let moveMag = 0;
    let targetNoise = 0;

    if (this.isHiding && this.currentLocker) {
      this.px += (this.currentLocker.insidePos.x - this.px) * Math.min(1, dt * 12);
      this.pz += (this.currentLocker.insidePos.z - this.pz) * Math.min(1, dt * 12);
      const breathBob = this.holdingBreath
        ? 0
        : Math.sin(this.globalTime * (2.6 + this.cachedHeartbeat * 4)) * 0.012;
      this.py += (1.61 + breathBob - this.py) * Math.min(1, dt * 12);
      this.yaw = this.currentLocker.outYaw + this.hidePeekYaw;
      this.pitch = this.hidePeekPitch;

      // Recover stamina while hiding
      this.stamina = Math.min(100, this.stamina + 20 * dt);

      // Breath-hold mechanic ([SPACE] or mobile hold button)
      const wantsHold = (this.keys.has('Space') || this.touchHoldBreath) && !this.breathExhausted;
      this.holdingBreath = wantsHold;
      if (this.holdingBreath) {
        this.breath = Math.max(0, this.breath - 17.5 * dt);
        targetNoise = 0;
        if (this.breath <= 0) {
          this.holdingBreath = false;
          this.breathExhausted = true;
          this.audio.playBreathGasp();
          this.showToast('Napasmu habis! Kau terengah keras!', 'danger', 2.4);
          this.emitSound({
            x: this.currentLocker.frontPos.x,
            z: this.currentLocker.frontPos.z,
            radius: 12.5,
            priority: 8,
            kind: 'gasp',
          });
          targetNoise = 0.85;
        }
      } else {
        this.breath = Math.min(100, this.breath + (this.breathExhausted ? 18 : 26) * dt);
        if (this.breathExhausted && this.breath >= 45) {
          this.breathExhausted = false;
        }
        targetNoise = this.breathExhausted ? 0.5 : 0.14;
      }
    } else {
      this.holdingBreath = false;
      this.breath = Math.min(100, this.breath + 32 * dt);
      if (this.breathExhausted && this.breath >= 35) this.breathExhausted = false;

      const crouchHold = this.keys.has('ControlLeft') || this.keys.has('ControlRight');
      const crouchActive = this.isCrouching || crouchHold;

      let fwd = 0;
      let str = 0;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) fwd += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) fwd -= 1;
      if (this.keys.has('KeyD')) str += 1;
      if (this.keys.has('KeyA')) str -= 1;
      fwd += this.touchMoveY;
      str += this.touchMoveX;

      const inputLen = Math.hypot(fwd, str);
      if (inputLen > 1) {
        fwd /= inputLen;
        str /= inputLen;
      }

      const wantsSprint =
        (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchSprint) &&
        fwd > 0.15 &&
        !this.staminaExhausted;

      if (wantsSprint && crouchActive) {
        this.isCrouching = false;
      }

      this.isSprinting = wantsSprint && this.stamina > 0;
      const effCrouch = (this.isCrouching || crouchHold) && !this.isSprinting;

      if (this.devUnlimitedStamina) {
        this.stamina = 100;
        this.staminaExhausted = false;
      } else if (this.isSprinting && inputLen > 0.05) {
        this.stamina = Math.max(0, this.stamina - 24 * dt);
        if (this.stamina <= 0) {
          this.staminaExhausted = true;
          this.isSprinting = false;
        }
      } else {
        const regen = inputLen < 0.05 ? 21 : effCrouch ? 16 : 11;
        this.stamina = Math.min(100, this.stamina + regen * dt);
        if (this.staminaExhausted && this.stamina >= 28) {
          this.staminaExhausted = false;
        }
      }

      const injuredPenalty = this.health === 1 && this.maxHealth > 1 && this.adrenalineTimer <= 0 ? 0.9 : 1.0;
      const adrenBoost = this.adrenalineTimer > 0 ? 1.18 : 1.0;
      const baseSpeed = this.isSprinting ? 5.65 : effCrouch ? 1.82 : 3.25;
      const speed = baseSpeed * injuredPenalty * adrenBoost;

      const fx = -Math.sin(this.yaw);
      const fz = -Math.cos(this.yaw);
      const rx = Math.cos(this.yaw);
      const rz = -Math.sin(this.yaw);

      const dx = (fx * fwd + rx * str) * speed * dt;
      const dz = (fz * fwd + rz * str) * speed * dt;

      const prevX = this.px;
      const prevZ = this.pz;
      const resolved = this.resolveCollisions(this.px + dx, this.pz + dz, 0.36);
      this.px = resolved.x;
      this.pz = resolved.z;

      const moved = Math.hypot(this.px - prevX, this.pz - prevZ);
      this.distanceMeters += moved;
      moveMag = moved / Math.max(0.0001, dt);

      // Smooth eye height (standing vs crouching + exact continuous U-Turn School Stairwell elevation!)
      this.stairCooldown = Math.max(0, this.stairCooldown - dt);
      const surfaceY = this.computeStairwellSurfaceY(this.px, this.pz);
      const baseEye = effCrouch ? 1.08 : 1.66;
      const targetEyeY = surfaceY + baseEye;
      this.py += (targetEyeY - this.py) * Math.min(1, dt * 14);

      if (moveMag > 0.25) {
        const bobFreq = this.isSprinting ? 13.5 : effCrouch ? 5.6 : 8.5;
        this.bobPhase += dt * bobFreq;
        this.stepDistAccum += moved;

        const stride = this.isSprinting ? 1.85 : effCrouch ? 1.25 : 1.48;
        if (this.stepDistAccum >= stride) {
          this.stepDistAccum = 0;
          const mode = this.isSprinting ? 'sprint' : effCrouch ? 'crouch' : 'walk';
          let surface: 'tile' | 'concrete' | 'water' | 'glass' =
            this.currentFloorId === 'floor1' ? 'concrete' : 'tile';
          if (WATER_PUDDLES.some((wp) => {
            const wwp = gridToWorld(wp.gx, wp.gz);
            return Math.hypot(this.px - wwp.x, this.pz - wwp.z) < wp.radius;
          })) {
            surface = 'water';
          } else if (GLASS_PATCHES.some((gp) => {
            const gwp = gridToWorld(gp.gx, gp.gz);
            return Math.hypot(this.px - gwp.x, this.pz - gwp.z) < gp.radius;
          })) {
            surface = 'glass';
          }
          this.audio.playPlayerFootstep(mode, surface);
          if (mode === 'sprint') {
            this.emitSound({ x: this.px, z: this.pz, radius: 19.5, priority: 5, kind: 'sprint' });
          } else if (mode === 'walk') {
            this.emitSound({ x: this.px, z: this.pz, radius: 7.2, priority: 3, kind: 'walk' });
          }
        }
        targetNoise = this.isSprinting ? 0.95 : effCrouch ? 0.12 : 0.42;

        // Broken glass crunch & Basement water puddle splash check (silent while crouching!)
        this.glassCrunchCooldown = Math.max(0, this.glassCrunchCooldown - dt);
        if (!effCrouch && this.glassCrunchCooldown <= 0) {
          let triggeredHazard = false;
          for (const gp of GLASS_PATCHES) {
            const gwp = gridToWorld(gp.gx, gp.gz);
            if (Math.hypot(this.px - gwp.x, this.pz - gwp.z) < gp.radius) {
              this.glassCrunchCooldown = 1.6;
              this.audio.playBottleShatter(1.5, 0);
              this.emitSound({ x: this.px, z: this.pz, radius: 20, priority: 7, kind: 'sprint' });
              this.showToast('Kaca pecah berderak! Jongkok [C] agar senyap.', 'warn', 2.4);
              targetNoise = 0.96;
              triggeredHazard = true;
              break;
            }
          }
          if (!triggeredHazard && WATER_PUDDLES.length > 0) {
            for (const wp of WATER_PUDDLES) {
              const wwp = gridToWorld(wp.gx, wp.gz);
              if (Math.hypot(this.px - wwp.x, this.pz - wwp.z) < wp.radius) {
                this.glassCrunchCooldown = 1.4;
                this.audio.playPlayerFootstep('sprint', 'water');
                this.emitSound({ x: this.px, z: this.pz, radius: 17, priority: 6, kind: 'sprint' });
                this.showToast('Cipratan air! Jongkok [C] agar langkahmu senyap.', 'warn', 2.2);
                targetNoise = 0.85;
                break;
              }
            }
          }
        }
      } else {
        targetNoise = 0.04;
      }

      // Final Basement Exit Door Victory Escape (on Floor 1 where hasExitGate === true && nextFloorId === null!)
      if (ACTIVE_FLOOR.hasExitGate && !ACTIVE_FLOOR.nextFloorId && this.exitOpen) {
        const ep = gridToWorld(EXIT_GRID.x, EXIT_GRID.z);
        if (this.px > ep.x + 0.45 && Math.abs(this.pz - ep.z) < TILE_SIZE * 0.7) {
          this.phase = 'victory';
          this.showBlueprint = false;
          this.exitPointerLock();
          this.audio.playExitUnlocked();
          if (this.net.isConnected()) {
            this.net.send({ type: 'coop_victory', byName: this.net.localName });
          }
          this.emitHud();
          return;
        }
      }

      // Seamless Real-Time 3D School Stairwell Mid-Landing (Bordes Tengah) Floor Swap!
      if (this.stairCooldown <= 0) {
        for (let i = 0; i < this.stairwells.length; i++) {
          const sw = this.stairwells[i];
          const lx = sw.rotY === 0 ? this.px - sw.originX : sw.originX - this.px;
          const lz = sw.rotY === 0 ? this.pz - sw.originZ : sw.originZ - this.pz;
          if (lx < 0 || lx > 8.6 || Math.abs(lz) > 4.3) continue;

          if (sw.mode === 'down' && (!ACTIVE_FLOOR.hasExitGate || this.exitOpen)) {
            // Player walked down Flight 1 -> rounded 180° Bordes Tengah -> entered Flight 2 (lz > 0.35)!
            if (lx > 5.4 && lz > 0.35) {
              if (ACTIVE_FLOOR.nextFloorId) {
                this.swapToFloor(ACTIVE_FLOOR.nextFloorId, 'from_above', {
                  lx,
                  lz,
                  yaw: this.yaw,
                  eyeOffset: baseEye,
                });
                return;
              }
            }
            if (!ACTIVE_FLOOR.nextFloorId && lx < 2.2 && lz > 0.25) {
              this.phase = 'victory';
              this.showBlueprint = false;
              this.exitPointerLock();
              this.audio.playExitUnlocked();
              if (this.net.isConnected()) {
                this.net.send({ type: 'coop_victory', byName: this.net.localName });
              }
              this.emitHud();
              return;
            }
          } else if (sw.mode === 'up' && ACTIVE_FLOOR.prevFloorId) {
            // Player walked UP Flight 2 -> rounded 180° Bordes Tengah -> entered Flight 1 (lz < -0.35)!
            if (lx > 5.4 && lz < -0.35) {
              this.swapToFloor(ACTIVE_FLOOR.prevFloorId, 'from_below', {
                lx,
                lz,
                yaw: this.yaw,
                eyeOffset: baseEye,
              });
              return;
            }
          }
        }
      }
    }

    this.noiseLevel += (targetNoise - this.noiseLevel) * Math.min(1, dt * 6);

    // Reveal blueprint fog-of-war tiles
    const pGrid = worldToGrid(this.px, this.pz);
    this.markDiscoveredAround(pGrid.x, pGrid.z, 2);

    // 2. CAMERA & HELD FLASHLIGHT INERTIA
    const bobAmp = this.isHiding ? 0 : this.isSprinting ? 0.068 : moveMag > 0.3 ? 0.032 : 0.004;
    const bobY = Math.sin(this.bobPhase) * bobAmp;
    const bobX = Math.cos(this.bobPhase * 0.5) * bobAmp * 0.45;
    const sShakeX = (Math.random() - 0.5) * this.screenShake * 0.08;
    const sShakeY = (Math.random() - 0.5) * this.screenShake * 0.08;

    this.camera.position.set(this.px + bobX + sShakeX, this.py + bobY + sShakeY, this.pz);
    this.camera.rotation.order = 'YXZ';
    const roll = this.isHiding ? 0 : Math.cos(this.bobPhase * 0.5) * (this.isSprinting ? 0.018 : 0.006);
    this.camera.rotation.set(this.pitch, this.yaw, roll);

    // Flashlight slight lag sway feels tactile & cinematic!
    const lag = Math.min(1, dt * 11.5);
    this.flashYaw += (this.yaw - this.flashYaw) * lag;
    this.flashPitch += (this.pitch - this.flashPitch) * lag;

    // 3. BATTERY DRAIN & PROXIMITY FLICKER
    const entityDist = Math.hypot(this.entity.x - this.px, this.entity.z - this.pz);
    this.cachedEntityDist = entityDist;

    if (this.flashlightOn) {
      this.battery = Math.max(0, this.battery - 0.92 * cfg.batteryDrainMultiplier * dt);
      if (this.battery <= 0) {
        this.flashlightOn = false;
        this.audio.playFlashlightClick(false);
        this.showToast(
          this.spareBatteries > 0
            ? 'Baterai habis! Tekan [R] untuk ganti baterai.'
            : 'Baterai habis! Cari baterai di ruangan lain!',
          'warn',
          3.4
        );
      }
    }

    let flashMul = this.flashlightOn ? 1 : 0;
    if (this.flashlightOn) {
      // Low battery stutter
      if (this.battery < 18) {
        const s = Math.sin(this.globalTime * 27) * Math.sin(this.globalTime * 11.3);
        if (s > 0.55) flashMul *= 0.28;
      }
      // Entity electromagnetic interference flicker!
      if (entityDist < 12) {
        const prox = 1 - entityDist / 12;
        const glitch = Math.sin(this.globalTime * 39 + entityDist) * Math.cos(this.globalTime * 19.7);
        if (glitch > 0.88 - prox * 0.52) {
          flashMul *= 0.14 + Math.random() * 0.35;
        }
      }
    }

    this._flashEuler.set(this.flashPitch, this.flashYaw, 0, 'YXZ');
    const fDir = this._flashDir.set(0, 0, -1).applyEuler(this._flashEuler);
    this._yawEuler.set(0, this.yaw, 0, 'YXZ');
    const fRight = this._flashRight.set(1, 0, 0).applyEuler(this._yawEuler);
    this.flashlight.position
      .copy(this.camera.position)
      .addScaledVector(fRight, 0.14);
    this.flashlight.position.y -= 0.1;
    this.flashlightTarget.position.copy(this.flashlight.position).addScaledVector(fDir, 10);
    this.flashlight.intensity = 7.8 * flashMul;
    this.flashlightFill.position.copy(this.camera.position);
    this.flashlightFill.intensity = 1.05 * flashMul;

    this.flashlightCone.visible = flashMul > 0.08 && !this.isHiding;
    this.flashlightCone.position.copy(this.flashlight.position);
    this.flashlightCone.lookAt(this.flashlightTarget.position);
    (this.flashlightCone.material as THREE.MeshBasicMaterial).opacity = 0.028 * flashMul;

    const lens = this.flashlightHand.getObjectByName('flash_lens') as THREE.Mesh | undefined;
    if (lens) {
      (lens.material as THREE.MeshBasicMaterial).color.setHex(flashMul > 0.2 ? 0xfff0cc : 0x1e2022);
    }
    this.flashlightHand.position.set(
      0.27 + Math.cos(this.bobPhase * 0.5) * 0.012,
      -0.24 + Math.abs(Math.sin(this.bobPhase)) * (this.isSprinting ? -0.022 : -0.008),
      -0.37
    );

    // 4. UPDATE DOORS, LOCKERS, BREAKER, EXIT GATE
    this.doors.forEach((d) => {
      d.angle += (d.targetAngle - d.angle) * Math.min(1, dt * 8.5);
      d.pivot.rotation.y = d.angle;
    });

    this.lockers.forEach((lk) => {
      lk.doorAngle *= Math.exp(-dt * 7.5);
      lk.doorPivot.rotation.y = lk.doorAngle;
    });

    // Smooth slide animation for interactive GLB drawers + cache AABB ONLY while moving!
    let anyDrawerMoving = false;
    this.containers.forEach((c) => {
      const target = c.isOpen ? 1 : 0;
      const prev = c.openProgress;
      c.openProgress += (target - c.openProgress) * Math.min(1, dt * 9.5);
      const delta = Math.abs(c.openProgress - prev);
      if (delta > 0.0002) {
        c.drawerObj.position.z = c.baseZ + c.slideDist * c.openProgress;
        c.drawerObj.updateMatrixWorld(false);
        if (c.openProgress > 0.12) {
          this.drawerBox.setFromObject(c.drawerObj);
          if (!this.drawerBox.isEmpty()) {
            c.cachedAabb = {
              minX: this.drawerBox.min.x,
              maxX: this.drawerBox.max.x,
              minZ: this.drawerBox.min.z,
              maxZ: this.drawerBox.max.z,
            };
          }
        } else {
          c.cachedAabb = null;
        }
        if (c.isOpen && delta > 0.0005) anyDrawerMoving = true;
      }
    });
    if (anyDrawerMoving && !this.isHiding) {
      const pushed = this.resolveCollisions(this.px, this.pz, 0.36);
      this.px = pushed.x;
      this.pz = pushed.z;
    }
    for (let i = 0; i < this.pickups.length; i++) {
      const p = this.pickups[i];
      if (!p.containerId || (p.collected && p.kind !== 'note')) continue;
      const cnt = this.containers.find((c) => c.id === p.containerId);
      if (cnt && cnt.insideAnchorLocal) {
        this._drawerPosScratch.copy(cnt.insideAnchorLocal).applyMatrix4(cnt.drawerObj.matrixWorld);
        const liftY =
          p.kind === 'note'
            ? 0.012
            : p.kind === 'doctor_key'
              ? 0.025
              : p.kind === 'bottle'
                ? 0.1
                : 0.075;
        p.group.position.set(
          this._drawerPosScratch.x,
          this._drawerPosScratch.y + liftY,
          this._drawerPosScratch.z
        );
      }
    }

    const targetBreaker = this.powerActivated ? 0.68 : -0.65;
    this.breakerAngle += (targetBreaker - this.breakerAngle) * Math.min(1, dt * 7);
    if (this.breakerPivot) this.breakerPivot.rotation.x = this.breakerAngle;

    if (ACTIVE_FLOOR.hasExitGate && this.powerActivated && !this.exitOpen) {
      this.exitUnlockProgress = Math.min(1, this.exitUnlockProgress + dt / cfg.exitUnlockDuration);
      if (this.exitUnlockProgress >= 1) {
        this.exitOpen = true;
        if (this.exitLight) this.exitLight.color.setHex(0x36f59e);
        this.audio.playExitUnlocked();
        this.showToast('TANGGA TURUN TERBUKA! LARI KE KORIDOR TIMUR!', 'success', 6.0);
      }
    }
    if (ACTIVE_FLOOR.hasExitGate && this.exitOpen) {
      if (this.freedomLight) this.freedomLight.intensity = 2.2;
      this.exitOpenOffset = Math.min(TILE_SIZE * 0.48, this.exitOpenOffset + dt * 1.4);
      if (this.exitLeftDoor) this.exitLeftDoor.position.x = -TILE_SIZE * 0.25 - this.exitOpenOffset;
      if (this.exitRightDoor) this.exitRightDoor.position.x = TILE_SIZE * 0.25 + this.exitOpenOffset;
    }

    // Subtle idle float/shimmer on pickups (keeps keys & fuses gently legible without floating away from tables)
    this.pickups.forEach((p, idx) => {
      if (p.collected) return;
      if (p.kind === 'fuse' || p.kind === 'doctor_key') {
        p.group.rotation.y = Math.sin(this.globalTime * 1.4 + idx) * 0.22;
        if (p.glowMat && 'emissiveIntensity' in p.glowMat) {
          p.glowMat.emissiveIntensity = 0.85 + Math.sin(this.globalTime * 3.8 + idx) * 0.35;
        }
      }
    });

    // 5. THROWN GLASS BOTTLES & SHATTER SHARDS PHYSICS
    this.updateBottlesAndShards(dt);

    // 6. UPDATE ENTITY 09 AI (skipped when DEV Disable Enemy is active!)
    const netClient = this.net.getRole() === 'client' && this.net.isConnected();
    if (netClient) {
      // Co-op client: Entitas 09 pose is streamed from host
      const fresh = this.globalTime - this.netEntityLastAt < 2.0;
      if (fresh && this.netEntityVisible && this.netEntityFloor === this.currentFloorId) {
        this.entity.root.visible = true;
        this.entity.updateFromNetwork(dt, this.runElapsed, (ex, ez, isChase) => {
          const d = Math.hypot(ex - this.px, ez - this.pz);
          const pan = this.computeStereoPan(ex, ez);
          const los = hasLineOfSight(this.px, this.pz, ex, ez, this.doorQuery);
          this.audio.playEntityFootstep(d, pan, los.wallHits, isChase);
          if (d < 7.5 && isChase) {
            this.screenShake = Math.max(this.screenShake, (1 - d / 7.5) * 0.14);
          }
        });
      } else {
        this.entity.root.visible = false;
        this.entity.x = -999;
        this.entity.z = -999;
        this.entity.state = 'patrol';
      }
      this.entity.detectionMeter = 0;
    } else if (!this.devDisableEnemy) {
      const tgt = this.pickEntityTarget();
      this.entity.root.visible = true;
      this.entity.update({
      dt,
      elapsed: this.runElapsed,
      playerX: tgt.x,
      playerZ: tgt.z,
      playerHiding: tgt.hiding,
      playerLockerId: tgt.lockerId,
      playerLockerFrontPos: tgt.lockerFront,
      playerHoldingBreath: tgt.holdingBreath,
      playerFlashlightOn: tgt.flashlightOn,
      playerCrouching: tgt.crouching,
      playerBreathExhausted: tgt.breathExhausted,
      fusesInstalled: this.fusesInstalled,
      powerActivated: this.powerActivated,
      config: cfg,
      doorQuery: this.doorQuery,
      onOpenDoor: (gx, gz) => {
        const d = this.doorMap.get(`${gx},${gz}`);
        if (d && d.unlocked && !d.isOpen) {
          this.interactDoor(d, true);
        }
      },
      onFootstep: (ex, ez, isChase) => {
        const d = Math.hypot(ex - this.px, ez - this.pz);
        const pan = this.computeStereoPan(ex, ez);
        const los = hasLineOfSight(this.px, this.pz, ex, ez, this.doorQuery);
        this.audio.playEntityFootstep(d, pan, los.wallHits, isChase);
        if (d < 7.5 && isChase) {
          this.screenShake = Math.max(this.screenShake, (1 - d / 7.5) * 0.14);
        }
      },
      onChaseStart: () => {
        this.timesSpotted++;
        this.audio.playChaseSting();
        this.screenShake = Math.max(this.screenShake, 0.35);
      },
      onAttackPlayer: (fromLocker) => {
        if (tgt.peerId) {
          // Host's monster caught the co-op partner: tell their device, then recoil
          this.net.sendTo(tgt.peerId, { type: 'entity_attack', targetPeerId: tgt.peerId, fromLocker });
          this.entity.triggerRecoil(3.9);
        } else {
          this.handleEntityAttack(fromLocker);
        }
      },
      onToast: (msg, tone) => this.showToast(msg, tone, 3.0),
      });
    } else {
      this.entity.root.visible = false;
      this.entity.detectionMeter = 0;
    }

    // 7. SENSORS, CEILING LAMPS & CONTINUOUS AUDIO
    const postDist = this.devDisableEnemy
      ? 99
      : Math.hypot(this.entity.x - this.px, this.entity.z - this.pz);
    this.cachedEntityDist = postDist;
    const emf =
      postDist < 4.5 ? 5 : postDist < 8.5 ? 4 : postDist < 13 ? 3 : postDist < 18 ? 2 : postDist < 24 ? 1 : 0;
    this.cachedEmf = emf;

    const isChase = this.entity.state === 'chase';
    const staticRaw = Math.max(0, 1 - postDist / 11.5);
    this.cachedStatic = Math.min(1, staticRaw * staticRaw * (isChase ? 0.88 : 0.48) + this.damageFlash * 0.35);

    const injuredBeat = this.health === 1 && this.maxHealth > 1 ? 0.36 : 0;
    const breathBeat = this.isHiding && this.breath < 38 ? (1 - this.breath / 38) * 0.65 : 0;
    const proxBeat = Math.max(0, 1 - postDist / 16) * (isChase ? 1.0 : 0.72);
    this.cachedHeartbeat = Math.min(1, Math.max(proxBeat, injuredBeat, breathBeat));

    const los = hasLineOfSight(this.px, this.pz, this.entity.x, this.entity.z, this.doorQuery);
    this.audio.updateContinuous({
      playing: true,
      entityDist: postDist,
      entityPan: this.computeStereoPan(this.entity.x, this.entity.z),
      entityWallHits: los.wallHits,
      isChase,
      detection: this.entity.detectionMeter,
      heartbeatIntensity: this.cachedHeartbeat,
      emfLevel: emf,
      staticLevel: this.cachedStatic,
      powerAlarm: this.powerActivated && !this.exitOpen,
    });

    this.updateDustAndLamps(dt, postDist, this.powerActivated && !this.exitOpen);

    // 8. INTERACTION RAYCAST (throttled ~18Hz) & CAMERA VISIBILITY/OCCLUSION CULLING (~11Hz)
    this.interactAccum += dt;
    if (this.interactAccum >= 0.055) {
      this.interactAccum = 0;
      this.updateInteractFocus();
    }
    this.cullAccum += dt;
    if (this.cullAccum >= 0.09) {
      this.cullAccum = 0;
      this.updatePropVisibilityCulling();
    }
  }

  /**
   * 3-Layer Camera Visibility & Wall/Closed-Door Occlusion Culling:
   * Only renders 3D GLB props actually visible to the camera (cuts Floor 2 GPU load by ~75-80%!).
   */
  private updatePropVisibilityCulling(): void {
    const props = this.cullableProps;
    if (props.length === 0) return;

    const px = this.px;
    const pz = this.pz;
    const fx = -Math.sin(this.yaw);
    const fz = -Math.cos(this.yaw);
    const maxDist = this.graphicsQuality === 'low' ? 20 : this.graphicsQuality === 'medium' ? 26 : 32;
    const maxDistSq = maxDist * maxDist;

    for (let i = 0; i < props.length; i++) {
      const cp = props[i];
      const dx = cp.wx - px;
      const dz = cp.wz - pz;
      const distSq = dx * dx + dz * dz;

      // Always keep nearby props (< 5m) visible so turning around corners has zero pop-in
      if (distSq < 25) {
        cp.group.visible = true;
        continue;
      }
      if (distSq > maxDistSq) {
        cp.group.visible = false;
        continue;
      }

      const dist = Math.sqrt(distSq);
      const dot = (dx * fx + dz * fz) / dist;
      // Wide frustum cone (dot < -0.25 -> behind camera)
      if (dot < -0.25) {
        cp.group.visible = false;
        continue;
      }

      // Wall & closed-door occlusion check (with +/-0.85m side rays so wide beds/desks peeking past doorways never pop!)
      const centerLos = hasLineOfSight(px, pz, cp.wx, cp.wz, this.doorQuery);
      if (centerLos.clear) {
        cp.group.visible = true;
        continue;
      }
      const perpX = (-dz / dist) * 0.85;
      const perpZ = (dx / dist) * 0.85;
      const leftLos = hasLineOfSight(px, pz, cp.wx + perpX, cp.wz + perpZ, this.doorQuery);
      if (leftLos.clear) {
        cp.group.visible = true;
        continue;
      }
      const rightLos = hasLineOfSight(px, pz, cp.wx - perpX, cp.wz - perpZ, this.doorQuery);
      cp.group.visible = rightLos.clear;
    }
  }

  private updateBottlesAndShards(dt: number): void {
    for (let i = this.thrownBottles.length - 1; i >= 0; i--) {
      const b = this.thrownBottles[i];
      b.vel.y -= 14.8 * dt;
      const next = b.pos.clone().addScaledVector(b.vel, dt);
      b.mesh.rotation.x += b.rotVel.x * dt;
      b.mesh.rotation.y += b.rotVel.y * dt;
      b.mesh.rotation.z += b.rotVel.z * dt;

      const g = worldToGrid(next.x, next.z);
      const hitWall = isWallTile(g.x, g.z) || this.doorQuery(g.x, g.z) === 'closed' || this.doorQuery(g.x, g.z) === 'locked';
      const hitFloor = next.y <= 0.08;

      if (hitWall || hitFloor) {
        const impactX = hitWall ? b.pos.x : next.x;
        const impactZ = hitWall ? b.pos.z : next.z;
        const impactY = Math.max(0.1, hitWall ? b.pos.y : 0.12);

        this.dynamicGroup.remove(b.mesh);
        this.thrownBottles.splice(i, 1);

        // Spawn crystalline glass shard burst
        const shardMat = new THREE.MeshBasicMaterial({
          color: 0x9de6c4,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
        });
        for (let s = 0; s < 14; s++) {
          const sm = new THREE.Mesh(new THREE.BufferGeometry(), shardMat);
          const verts = new Float32Array([0, 0, 0, 0.06, 0.01, 0.02, 0.02, 0.06, -0.02]);
          sm.geometry.setAttribute('position', new THREE.BufferAttribute(verts, 3));
          sm.position.set(impactX, impactY, impactZ);
          this.dynamicGroup.add(sm);
          this.glassShards.push({
            mesh: sm,
            vel: new THREE.Vector3(
              (Math.random() - 0.5) * 4.5,
              1.4 + Math.random() * 2.8,
              (Math.random() - 0.5) * 4.5
            ),
            life: 1.6 + Math.random() * 1.1,
          });
        }

        const dist = Math.hypot(impactX - this.px, impactZ - this.pz);
        const pan = this.computeStereoPan(impactX, impactZ);
        this.audio.playBottleShatter(dist, pan);

        // Emit HIGH-PRIORITY sound distraction directly to Entity 09!
        this.emitSound({
          x: impactX,
          z: impactZ,
          radius: 36,
          priority: 10,
          kind: 'bottle',
        });
        this.showToast('Kaca pecah! Suara menarik perhatian Entitas 09.', 'neutral', 2.2);
      } else {
        b.pos.copy(next);
        b.mesh.position.copy(next);
      }
    }

    for (let i = this.glassShards.length - 1; i >= 0; i--) {
      const sh = this.glassShards[i];
      sh.life -= dt;
      sh.vel.y -= 11 * dt;
      sh.mesh.position.addScaledVector(sh.vel, dt);
      if (sh.mesh.position.y < 0.02) {
        sh.mesh.position.y = 0.02;
        sh.vel.multiplyScalar(0.35);
      }
      sh.mesh.rotation.x += dt * 7;
      sh.mesh.rotation.z += dt * 5;
      if (sh.life <= 0) {
        this.dynamicGroup.remove(sh.mesh);
        sh.mesh.geometry.dispose();
        this.glassShards.splice(i, 1);
      }
    }
  }

  private updateDustAndLamps(dt: number, _playerEntityDist: number, alarmMode: boolean): void {
    if (this.dustPoints.visible) {
      this.dustPoints.rotation.y += dt * 0.004;
      this.dustPoints.position.y = Math.sin(this.globalTime * 0.35) * 0.14;
    }

    const alarmPulse = 0.5 + 0.5 * Math.sin(this.globalTime * 5.2);
    const ex = this.entity.x;
    const ez = this.entity.z;
    const cx = this.camera.position.x;
    const cz = this.camera.position.z;

    // 1. Update emissive tubes & compute per-lamp intensity/color (zero allocations)
    for (let i = 0; i < this.ceilingLamps.length; i++) {
      const lamp = this.ceilingLamps[i];
      if (lamp.broken) continue;

      const dEnt = Math.hypot(lamp.wx - ex, lamp.wz - ez);
      let mul = 1.0;

      const idleWave =
        Math.sin(this.globalTime * 3.1 + lamp.flickerSeed) *
        Math.sin(this.globalTime * 23.4 + lamp.flickerSeed);
      if (idleWave > 0.94) mul *= 0.48;

      if (dEnt < 9.5) {
        const p = 1 - dEnt / 9.5;
        const f =
          Math.sin(this.globalTime * 42 + lamp.flickerSeed) *
          Math.cos(this.globalTime * 17.2);
        if (f > 0.72 - p * 0.55) {
          mul *= 0.08 + Math.random() * 0.25;
        }
      }

      if (alarmMode && lamp.isAlwaysRedOnAlarm) {
        this.tempColor.setRGB(0.95 * (0.35 + alarmPulse * 0.65), 0.12, 0.09);
        lamp.bulbMat.color.copy(this.tempColor);
        lamp.currentColorHex = 0xff261e;
        lamp.currentIntensity = lamp.baseIntensity * (0.45 + alarmPulse * 0.85) * mul;
      } else {
        lamp.bulbMat.color.copy(lamp.baseColor).multiplyScalar(0.35 + mul * 0.65);
        lamp.currentColorHex = -1;
        lamp.currentIntensity = lamp.baseIntensity * mul;
      }
    }

    // 2. Assign the pooled PointLights to the N closest active ceiling lamps to the camera
    const poolCount = Math.min(this.activeLampPoolCount, this.lampLightPool.length);
    const usedIndices: number[] = [];

    for (let p = 0; p < this.lampLightPool.length; p++) {
      const pl = this.lampLightPool[p];
      if (p >= poolCount) {
        pl.intensity = 0;
        continue;
      }

      let bestIdx = -1;
      let bestDistSq = 360; // ~19m max range
      for (let i = 0; i < this.ceilingLamps.length; i++) {
        const lamp = this.ceilingLamps[i];
        if (!lamp.hasLight || lamp.broken || usedIndices.includes(i)) continue;
        const dx = lamp.wx - cx;
        const dz = lamp.wz - cz;
        const dSq = dx * dx + dz * dz;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestIdx = i;
        }
      }

      if (bestIdx === -1) {
        pl.intensity = 0;
        continue;
      }

      usedIndices.push(bestIdx);
      const chosen = this.ceilingLamps[bestIdx];
      const dist = Math.sqrt(bestDistSq);
      // Smooth distance fade near cutoff so pooled light handoffs never pop
      const edgeFade = dist > 14 ? Math.max(0, 1 - (dist - 14) / 5) : 1;

      pl.position.set(chosen.wx, WALL_HEIGHT - 0.28, chosen.wz);
      if (chosen.currentColorHex >= 0) {
        pl.color.setHex(chosen.currentColorHex);
      } else {
        pl.color.copy(chosen.baseColor);
      }
      pl.intensity = chosen.currentIntensity * edgeFade;
    }
  }

  private updateInteractFocus(): void {
    this.focusedAction = null;
    if (this.isDowned) return;

    // Co-op Revive priority: if a downed teammate is within 2.4m on this floor and revives remain
    if (this.net.isConnected() && this.revivesRemaining > 0) {
      for (const a of this.remoteAvatars.values()) {
        if (!a.state.alive && a.state.floorId === this.currentFloorId) {
          const dPeer = Math.hypot(a.state.x - this.px, a.state.z - this.pz);
          if (dPeer < 2.4) {
            this.focusedAction = {
              prompt: {
                key: 'E',
                label: `Revive ${a.state.name}`,
                sublabel: `Sisa Revive Tim: ${this.revivesRemaining}`,
              },
              execute: () => {
                if (this.revivesRemaining <= 0) return;
                this.revivesRemaining--;
                a.state.alive = true;
                this.audio.playPickup('medkit');
                this.net.send({
                  type: 'player_revive',
                  targetPeerId: a.peerId,
                  byName: this.net.localName,
                  revivesRemaining: this.revivesRemaining,
                });
                this.showToast(`Berhasil me-revive ${a.state.name}!`, 'success', 3.0);
                this.emitHud();
              },
            };
            return;
          }
        }
      }
    }

    if (this.isHiding) {
      this.focusedAction = {
        prompt: {
          key: 'E',
          label: 'Keluar dari Loker',
          sublabel: this.holdingBreath ? 'Menahan napas...' : 'Tahan [SPASI] untuk tahan napas',
        },
        execute: () => this.exitLocker(),
      };
      return;
    }

    // Pre-filter raycast candidates by distance (< 3.4m) using reused array (zero GC!)
    const targets = this.raycastTargets;
    targets.length = 0;
    const maxDistSq = 11.56;
    const px = this.px;
    const pz = this.pz;

    if (this.fuseBoxHit) {
      const fp = gridToWorld(FUSE_BOX_GRID.x, FUSE_BOX_GRID.z);
      if ((fp.x - px) * (fp.x - px) + (fp.z - pz) * (fp.z - pz) < maxDistSq) {
        targets.push(this.fuseBoxHit);
      }
    }
    if (this.exitLeftDoor && this.exitRightDoor) {
      const ep = gridToWorld(EXIT_GRID.x, EXIT_GRID.z);
      if ((ep.x - px) * (ep.x - px) + (ep.z - pz) * (ep.z - pz) < maxDistSq + 4) {
        targets.push(this.exitLeftDoor, this.exitRightDoor);
      }
    }
    for (let i = 0; i < this.doors.length; i++) {
      const d = this.doors[i];
      const dx = d.wx - px;
      const dz = d.wz - pz;
      if (dx * dx + dz * dz < maxDistSq) targets.push(d.hitMesh);
    }
    for (let i = 0; i < this.lockers.length; i++) {
      const l = this.lockers[i];
      const dx = l.wx - px;
      const dz = l.wz - pz;
      if (dx * dx + dz * dz < maxDistSq) targets.push(l.hitMesh);
    }
    for (let i = 0; i < this.containers.length; i++) {
      const c = this.containers[i];
      const dx = c.wx - px;
      const dz = c.wz - pz;
      if (dx * dx + dz * dz < maxDistSq) targets.push(c.hitMesh);
    }
    for (let i = 0; i < this.puzzlePanels.length; i++) {
      const pz = this.puzzlePanels[i];
      const dx = pz.wx - px;
      const dz = pz.wz - this.pz;
      if (dx * dx + dz * dz < maxDistSq) targets.push(pz.hitMesh);
    }
    for (let i = 0; i < this.pickups.length; i++) {
      const p = this.pickups[i];
      if (p.collected && p.kind !== 'note') continue;
      if (p.containerId) {
        const cnt = this.containers.find((c) => c.id === p.containerId);
        if (cnt && (!cnt.isOpen || cnt.openProgress < 0.35)) continue;
      }
      const dx = p.group.position.x - px;
      const dz = p.group.position.z - pz;
      if (dx * dx + dz * dz < maxDistSq) targets.push(p.hitMesh);
    }

    if (targets.length === 0) return;

    this.raycaster.setFromCamera(this.raycastCenter, this.camera);
    this.raycaster.far = 2.65;
    const hits = this.raycaster.intersectObjects(targets, false);

    if (hits.length === 0) return;

    // Prioritize an unobstructed pickup inside an open drawer over the drawer's front hitbox
    let hit = hits[0];
    const firstType = (hit.object.userData as { interactType?: string }).interactType;
    if (firstType === 'container' && hits.length > 1) {
      const pickupHit = hits.find(
        (h) =>
          (h.object.userData as { interactType?: string }).interactType === 'pickup' &&
          h.distance - hit.distance < 0.55
      );
      if (pickupHit) hit = pickupHit;
    }
    // Prevent interacting through solid walls (pull target slightly back toward player for wall-mounted panels/gates)
    const rdx = hit.point.x - this.px;
    const rdz = hit.point.z - this.pz;
    const rlen = Math.hypot(rdx, rdz);
    const pull = Math.min(0.32, rlen * 0.45);
    const checkX = rlen > 0.01 ? hit.point.x - (rdx / rlen) * pull : hit.point.x;
    const checkZ = rlen > 0.01 ? hit.point.z - (rdz / rlen) * pull : hit.point.z;
    const los = hasLineOfSight(
      this.px,
      this.pz,
      checkX,
      checkZ,
      () => 'open' // Only check solid '#' wall tiles so doors themselves remain targetable!
    );
    if (!los.clear && hit.distance > 0.85) return;

    const ud = hit.object.userData as { interactType?: string; id?: string };

    if (ud.interactType === 'pickup' && ud.id) {
      const p = this.pickups.find((x) => x.id === ud.id);
      if (!p) return;
      if (p.kind === 'fuse') {
        this.focusedAction = {
          prompt: { key: 'E', label: 'Ambil Sekering', sublabel: 'Untuk Panel Lobi Utama' },
          execute: () => this.interactPickup(p),
        };
      } else if (p.kind === 'doctor_key') {
        this.focusedAction = {
          prompt: { key: 'E', label: `Ambil ${ACTIVE_FLOOR.keyLabel}`, sublabel: `Membuka ${ACTIVE_FLOOR.lockedRoomLabel}` },
          execute: () => this.interactPickup(p),
        };
      } else if (p.kind === 'battery') {
        this.focusedAction = {
          prompt: { key: 'E', label: 'Ambil Baterai Senter', sublabel: '+62% Daya [R]' },
          execute: () => this.interactPickup(p),
        };
      } else if (p.kind === 'bottle') {
        this.focusedAction = {
          prompt: {
            key: 'E',
            label: 'Ambil Botol Kaca',
            sublabel: `Pengalih perhatian (${this.bottles}/${this.maxBottles})`,
          },
          execute: () => this.interactPickup(p),
        };
      } else if (p.kind === 'medkit') {
        this.focusedAction = {
          prompt: { key: 'E', label: 'Ambil Kotak P3K', sublabel: 'Memulihkan luka [H]' },
          execute: () => this.interactPickup(p),
        };
      } else if (p.kind === 'note' && p.note) {
        this.focusedAction = {
          prompt: {
            key: 'E',
            label: p.read ? 'Baca Ulang Catatan' : 'Baca Catatan',
            sublabel: p.note.code,
          },
          execute: () => this.interactPickup(p),
        };
      }
    } else if (ud.interactType === 'container' && ud.id) {
      const c = this.containers.find((x) => x.id === ud.id);
      if (!c) return;
      this.focusedAction = {
        prompt: {
          key: 'E',
          label: c.isOpen ? `Tutup ${c.label}` : `Buka ${c.label}`,
          sublabel: c.isOpen ? 'Dorong laci kembali masuk' : 'Tarik laci untuk memeriksa isinya',
        },
        execute: () => this.interactContainer(c),
      };
    } else if (ud.interactType === 'door' && ud.id) {
      const d = this.doors.find((x) => x.id === ud.id);
      if (!d) return;
      if (!d.unlocked) {
        this.focusedAction = {
          prompt: {
            key: 'E',
            label: this.hasDoctorKey ? `Buka ${ACTIVE_FLOOR.lockedRoomLabel}` : `${ACTIVE_FLOOR.lockedRoomLabel} Terkunci`,
            sublabel: this.hasDoctorKey ? `Gunakan ${ACTIVE_FLOOR.keyLabel}` : `Butuh ${ACTIVE_FLOOR.keyLabel}`,
            locked: !this.hasDoctorKey,
          },
          execute: () => this.interactDoor(d, false),
        };
      } else {
        this.focusedAction = {
          prompt: {
            key: 'E',
            label: d.isOpen ? 'Tutup Pintu' : 'Buka Pintu',
          },
          execute: () => this.interactDoor(d, false),
        };
      }
    } else if (ud.interactType === 'locker' && ud.id) {
      const lk = this.lockers.find((x) => x.def.id === ud.id);
      if (!lk) return;
      this.focusedAction = {
        prompt: {
          key: 'E',
          label: 'Sembunyi di Loker',
          sublabel: 'Tahan [SPASI] di dalam jika ia dekat',
        },
        execute: () => this.enterLocker(lk),
      };
    } else if (ud.interactType === 'puzzle' && ud.id) {
      const st = this.puzzles.getPuzzle(ud.id);
      if (!st) return;
      this.focusedAction = {
        prompt: {
          key: 'E',
          label: st.status === 'solved' ? `${st.label} (Aktif)` : `Akses ${st.label}`,
          sublabel: st.status === 'solved' ? 'Sudah terselesaikan' : st.description,
        },
        execute: () => this.openPuzzle(st.id),
      };
    } else if (ud.interactType === 'fusebox') {
      if (this.powerActivated) {
        this.focusedAction = {
          prompt: {
            key: 'E',
            label: this.exitOpen ? 'Daya Aktif' : 'Mengisi Daya Gerbang...',
            sublabel: `${Math.round(this.exitUnlockProgress * 100)}%`,
          },
          execute: () => this.interactFuseBox(),
        };
      } else if (this.fusesCarried > 0) {
        this.focusedAction = {
          prompt: {
            key: 'E',
            label: `Pasang Sekering (+${this.fusesCarried})`,
            sublabel: `Terpasang ${this.fusesInstalled}/${this.fusesTotal} • Berisik!`,
          },
          execute: () => this.interactFuseBox(),
        };
      } else if (this.fusesInstalled >= this.fusesTotal) {
        this.focusedAction = {
          prompt: {
            key: 'E',
            label: 'Tarik Tuas Daya Utama',
            sublabel: 'Membuka Pintu Keluar • Memicu Sirene!',
          },
          execute: () => this.interactFuseBox(),
        };
      } else {
        this.focusedAction = {
          prompt: {
            key: 'E',
            label: `Panel Sekering (${this.fusesInstalled}/${this.fusesTotal})`,
            sublabel: 'Cari sekering di ruangan Bangsal 09',
            locked: true,
          },
          execute: () => this.interactFuseBox(),
        };
      }
    } else if (ud.interactType === 'exit') {
      if (!this.exitOpen) {
        this.focusedAction = {
          prompt: {
            key: '!',
            label: this.powerActivated
              ? `Membuka Gerbang (${Math.round(this.exitUnlockProgress * 100)}%)`
              : 'Pintu Keluar Tersegel',
            sublabel: this.powerActivated
              ? 'Tetap waspada!'
              : `Aktifkan Panel Sekering di sebelah kiri (${this.fusesInstalled}/${this.fusesTotal})`,
            locked: true,
          },
          execute: () => {
            this.audio.playDoorLockedRattle();
          },
        };
      }
    }
  }

  // ==================== HUD SNAPSHOT ====================

  private computeRating(): 'S' | 'A' | 'B' | 'C' | 'D' {
    if (this.phase !== 'victory') return 'D';
    let score = 100;
    if (this.runElapsed > 240) score -= 10;
    if (this.runElapsed > 380) score -= 12;
    score -= this.damageTaken * 22;
    score -= Math.max(0, this.timesSpotted - 1) * 8;
    score += this.readNoteIds.size * 4;
    if (this.difficulty === 'nightmare') score += 12;
    if (score >= 92) return 'S';
    if (score >= 76) return 'A';
    if (score >= 58) return 'B';
    return 'C';
  }

  private getObjectiveCopy(): { text: string; sub: string } {
    if (this.exitOpen) {
      return {
        text: `TURUN KE ${ACTIVE_FLOOR.exitLabel.toUpperCase()}!`,
        sub: 'Gerbang timur sudah terbuka — lari menuruni tangga!',
      };
    }
    if (this.powerActivated) {
      return {
        text: `BERTAHAN — TANGGA ${Math.round(this.exitUnlockProgress * 100)}%`,
        sub: `Tunggu gerbang ${ACTIVE_FLOOR.exitLabel} terbuka di ujung timur`,
      };
    }
    if (this.fusesInstalled >= this.fusesTotal) {
      return {
        text: 'TARIK TUAS DAYA UTAMA',
        sub: 'Di Panel Daya ujung timur (sebelah Tangga Turun)',
      };
    }
    if (this.fusesCarried > 0) {
      return {
        text: `PASANG SEKERING (${this.fusesInstalled}/${this.fusesTotal})`,
        sub: `Membawa ${this.fusesCarried} sekering • Pasang di Panel Timur`,
      };
    }
    const roomLocked = !this.doorMap.get(`${LOCKED_DOOR_GRID.x},${LOCKED_DOOR_GRID.z}`)?.unlocked;
    if (this.fusesInstalled === this.fusesTotal - 1 && roomLocked) {
      return {
        text: this.hasDoctorKey
          ? `BUKA ${ACTIVE_FLOOR.lockedRoomLabel.toUpperCase()}`
          : `CARI ${ACTIVE_FLOOR.keyLabel.toUpperCase()}`,
        sub: this.hasDoctorKey
          ? `Buka pintu terkunci ${ACTIVE_FLOOR.lockedRoomLabel}`
          : `1 sekering terakhir di dalam ${ACTIVE_FLOOR.lockedRoomLabel}`,
      };
    }
    return {
      text: `CARI SEKERING (${this.fusesInstalled}/${this.fusesTotal})`,
      sub: this.hasDoctorKey
        ? `Membawa ${ACTIVE_FLOOR.keyLabel}`
        : `Jelajahi ${ACTIVE_FLOOR.title} • [TAB] Denah`,
    };
  }

  private emitHud(): void {
    const pg = worldToGrid(this.px, this.pz);
    const obj = this.getObjectiveCopy();
    const stats: GameStats = {
      elapsedSeconds: this.runElapsed,
      fusesInstalled: this.fusesInstalled,
      notesFound: this.readNoteIds.size,
      totalNotes: this.totalNotes,
      bottlesThrown: this.bottlesThrown,
      timesHid: this.timesHid,
      timesSpotted: this.timesSpotted,
      distanceMeters: Math.round(this.distanceMeters),
      damageTaken: this.damageTaken,
      causeOfDeath: this.causeOfDeath,
      rating: this.computeRating(),
    };

    const snap: HudSnapshot = {
      phase: this.phase,
      difficulty: this.difficulty,
      graphicsQuality: this.graphicsQuality,
      floorId: this.currentFloorId,
      floorNumber: ACTIVE_FLOOR.floorNumber,
      floorTitle: ACTIVE_FLOOR.title,
      floorSubtitle: ACTIVE_FLOOR.subtitle,
      devDisableEnemy: this.devDisableEnemy,
      devFullbright: this.devFullbright,
      devUnlimitedStamina: this.devUnlimitedStamina,
      netRole: this.netSnap.role,
      netStatus: this.netSnap.status,
      netRoomCode: this.netSnap.roomCode,
      netPeerCount: this.netSnap.peerCount,
      netError: this.netSnap.errorText,
      remotePlayersInfo: Array.from(this.remoteAvatars.values()).map((a) => ({
        name: a.state.name,
        floorId: a.state.floorId,
        alive: a.state.alive,
      })),
      pointerLocked: this.pointerLocked,
      muted: this.audio.isMuted(),
      showBlueprint: this.showBlueprint,

      health: this.health,
      maxHealth: this.maxHealth,
      stamina: this.stamina,
      battery: this.battery,
      spareBatteries: this.spareBatteries,
      flashlightOn: this.flashlightOn,
      isCrouching: this.isCrouching || this.keys.has('ControlLeft'),
      isSprinting: this.isSprinting,
      isHiding: this.isHiding,
      holdingBreath: this.holdingBreath,
      breath: this.breath,
      breathExhausted: this.breathExhausted,
      noiseLevel: this.noiseLevel,
      damageFlash: this.damageFlash,

      fusesCarried: this.fusesCarried,
      fusesInstalled: this.fusesInstalled,
      fusesTotal: this.fusesTotal,
      hasDoctorKey: this.hasDoctorKey,
      hasCabinetKey: false,
      bottles: this.bottles,
      maxBottles: this.maxBottles,
      medkits: this.medkits,
      powerActivated: this.powerActivated,
      exitUnlockProgress: this.exitUnlockProgress,
      exitOpen: this.exitOpen,
      currentRoomName: getRoomNameAt(pg.x, pg.z),
      objectiveText: obj.text,
      objectiveSubtext: obj.sub,

      prompt: this.phase === 'playing' ? this.focusedAction?.prompt ?? null : null,
      toastText: this.toastText,
      toastTone: this.toastTone,
      activeNote: this.activeNote,
      activePuzzle: this.activePuzzleId ? this.puzzles.getPuzzle(this.activePuzzleId) : null,
      floorPuzzles: this.puzzles.getFloorSummaries(this.currentFloorId),
      isDowned: this.isDowned,
      spectateTargetName: this.spectatePeerId
        ? this.remoteAvatars.get(this.spectatePeerId)?.state.name ?? null
        : null,
      revivesRemaining: this.revivesRemaining,

      entityDistance: this.cachedEntityDist,
      emfLevel: this.cachedEmf,
      detectionMeter: this.entity.detectionMeter,
      entityState: this.entity.state,
      staticIntensity: this.cachedStatic,
      heartbeatRate: this.cachedHeartbeat,

      playerGridX: pg.x,
      playerGridZ: pg.z,
      playerYaw: this.yaw,
      discoveredTiles: this.discoveredTiles,
      lockerPositions: this.cachedLockerPositions,
      doorStates: this.doors.map((d) => ({
        x: d.gx,
        z: d.gz,
        locked: d.locked,
        unlocked: d.unlocked,
        open: d.isOpen,
      })),
      fuseBoxGrid: FUSE_BOX_GRID,
      exitGrid: EXIT_GRID,

      stats,
      notesFoundCount: this.readNoteIds.size,
      totalNotesCount: this.totalNotes,
    };

    this.onHudUpdate(snap);
  }

  // ==================== P2P CO-OP ====================

  public hostCoopRoom(): void {
    this.audio.init();
    this.net.hostRoom();
  }

  public joinCoopRoom(code: string): void {
    this.audio.init();
    this.net.joinRoom(code);
  }

  public leaveCoopRoom(): void {
    this.net.disconnect();
    for (const id of Array.from(this.remoteAvatars.keys())) this.removeRemoteAvatar(id);
    this.emitHud();
  }

  private resetNetRunState(): void {
    this.netFloorItems = {};
    this.netCollected.clear();
    this.netDoorOverrides.clear();
    this.netContainerOverrides.clear();
    this.netFuseProgress.clear();
    this.netEntityFloor = null;
    this.netEntityLastAt = -99;
    this.entityTargetPeer = null;
  }

  private netMarkCollected(floorId: FloorId, itemId: string): void {
    let set = this.netCollected.get(floorId);
    if (!set) {
      set = new Set();
      this.netCollected.set(floorId, set);
    }
    set.add(itemId);
  }

  private netSendFloorItems(floorId: FloorId): void {
    const data = this.floorItemCache[floorId];
    if (!data) return;
    // First generator wins; client always adopts host data on receipt
    if (!this.netFloorItems[floorId]) this.netFloorItems[floorId] = data;
    if (this.net.isConnected()) {
      this.net.send({ type: 'floor_items', floorId, data: this.netFloorItems[floorId] as never });
    }
  }

  private netSendDoor(door: DoorInstance): void {
    let m = this.netDoorOverrides.get(this.currentFloorId);
    if (!m) {
      m = new Map();
      this.netDoorOverrides.set(this.currentFloorId, m);
    }
    m.set(door.id, { isOpen: door.isOpen, unlocked: door.unlocked, targetAngle: door.targetAngle });
    this.net.send({
      type: 'door_toggle',
      floorId: this.currentFloorId,
      doorId: door.id,
      isOpen: door.isOpen,
      unlocked: door.unlocked,
      targetAngle: door.targetAngle,
    });
  }

  private netSendFuseSync(): void {
    const prev = this.netFuseProgress.get(this.currentFloorId);
    this.netFuseProgress.set(this.currentFloorId, {
      fusesInstalled: Math.max(prev?.fusesInstalled ?? 0, this.fusesInstalled),
      powerActivated: (prev?.powerActivated ?? false) || this.powerActivated,
    });
    this.net.send({
      type: 'fuse_sync',
      floorId: this.currentFloorId,
      fusesInstalled: this.fusesInstalled,
      powerActivated: this.powerActivated,
      exitOpen: this.exitOpen,
    });
  }

  /** Send full run state to a peer that joined while the host is already playing. */
  private netSendFullSync(peerId: string): void {
    this.net.sendTo(peerId, {
      type: 'start_game',
      difficulty: this.difficulty,
      startFloorId: this.currentFloorId,
      sessionSeed: this.puzzles.getSessionSeed(),
    });
    const fullPuzzles = this.puzzles.serializeAll();
    this.net.sendTo(peerId, {
      type: 'puzzle_full_sync',
      sessionSeed: fullPuzzles.sessionSeed,
      puzzles: fullPuzzles.puzzles,
    });
    (Object.keys(this.netFloorItems) as FloorId[]).forEach((fid) => {
      this.net.sendTo(peerId, { type: 'floor_items', floorId: fid, data: this.netFloorItems[fid] as never });
    });
    this.netCollected.forEach((set, fid) => {
      set.forEach((itemId) =>
        this.net.sendTo(peerId, { type: 'item_pickup', floorId: fid, itemId, kind: 'sync', byName: '' })
      );
    });
    this.netDoorOverrides.forEach((m, fid) => {
      m.forEach((st, doorId) => this.net.sendTo(peerId, { type: 'door_toggle', floorId: fid, doorId, ...st }));
    });
    this.netContainerOverrides.forEach((m, fid) => {
      m.forEach((isOpen, containerId) =>
        this.net.sendTo(peerId, { type: 'container_toggle', floorId: fid, containerId, isOpen })
      );
    });
    this.netFuseProgress.forEach((fp, fid) => {
      this.net.sendTo(peerId, { type: 'fuse_sync', floorId: fid, ...fp, exitOpen: false });
    });
  }

  private applyDoorState(
    door: DoorInstance,
    st: { isOpen: boolean; unlocked: boolean; targetAngle: number },
    instant: boolean
  ): void {
    if (st.unlocked && !door.unlocked) {
      door.unlocked = true;
      door.locked = false;
      const led = door.pivot.parent?.getObjectByName('lock_led') as THREE.Mesh | undefined;
      if (led) (led.material as THREE.MeshBasicMaterial).color.setHex(0x2fd68a);
    }
    const changed = door.isOpen !== st.isOpen;
    door.isOpen = st.isOpen;
    door.targetAngle = st.isOpen ? st.targetAngle : 0;
    if (instant) {
      door.angle = door.targetAngle;
      door.pivot.rotation.y = door.angle;
    } else if (changed) {
      const dist = Math.hypot(door.wx - this.px, door.wz - this.pz);
      this.audio.playDoorCreak(door.isOpen, dist, this.computeStereoPan(door.wx, door.wz));
    }
    if (door.isOpen) this.updatePropVisibilityCulling();
  }

  private applyFuseVisuals(): void {
    this.fuseSlotMeshes.forEach((m, i) => {
      m.visible = i < this.fusesInstalled;
    });
    this.fuseLedMats.forEach((mat, i) => {
      mat.color.setHex(i < this.fusesInstalled ? 0x36f5b0 : 0xcc2b22);
    });
    if (this.conduitMat) {
      this.conduitMat.color.setHex(
        this.powerActivated ? 0x3cf0a5 : this.fusesInstalled >= this.fusesTotal ? 0xe8a832 : 0x5c201a
      );
    }
    if (this.fuseBoxLight) {
      this.fuseBoxLight.color.setHex(this.fusesInstalled >= this.fusesTotal ? 0x52ebb3 : 0xff9b3d);
    }
  }

  /** Re-apply all co-op world changes known for the active floor (after spawn / floor swap / rebuild). */
  private applyNetFloorOverrides(): void {
    const fid = this.currentFloorId;
    const doors = this.netDoorOverrides.get(fid);
    if (doors) {
      for (const d of this.doors) {
        const st = doors.get(d.id);
        if (st) this.applyDoorState(d, st, true);
      }
    }
    const cnts = this.netContainerOverrides.get(fid);
    if (cnts) {
      for (const c of this.containers) {
        const open = cnts.get(c.id);
        if (open === undefined) continue;
        c.isOpen = open;
        c.openProgress = open ? 1 : 0;
        c.drawerObj.position.z = c.baseZ + c.slideDist * c.openProgress;
        c.drawerObj.updateMatrixWorld(false);
      }
    }
    const fp = this.netFuseProgress.get(fid);
    if (fp) {
      this.fusesInstalled = Math.max(this.fusesInstalled, fp.fusesInstalled);
      this.powerActivated = this.powerActivated || fp.powerActivated;
      this.applyFuseVisuals();
    }
  }

  private handleNetMessage(msg: NetMessage, from: string): void {
    const role = this.net.getRole();
    switch (msg.type) {
      case 'hello': {
        if (role === 'host' && this.phase !== 'title') this.netSendFullSync(from);
        break;
      }
      case 'start_game': {
        if (role !== 'client') break;
        this.difficulty = msg.difficulty;
        this.startFloorId = msg.startFloorId;
        this.beginRun(msg.difficulty, msg.sessionSeed);
        this.showToast('Sesi co-op dimulai oleh Host!', 'success', 3.5);
        break;
      }
      case 'floor_items': {
        const known = this.netFloorItems[msg.floorId];
        if (known && role === 'host') break; // host keeps its own generated loot
        const data = msg.data as unknown as NonNullable<HorrorGameEngine['floorItemCache'][FloorId]>;
        this.netFloorItems[msg.floorId] = data;
        this.floorItemCache[msg.floorId] = data;
        if (msg.floorId === this.currentFloorId && this.phase !== 'title') {
          const collected = new Set(this.pickups.filter((p) => p.collected).map((p) => p.id));
          this.spawnRunPickups(collected, new Set(this.readNoteIds));
        }
        break;
      }
      case 'player_state': {
        this.upsertRemoteAvatar(from, msg.state);
        break;
      }
      case 'entity_state': {
        if (role !== 'client') break;
        this.netEntityFloor = msg.floorId;
        this.netEntityVisible = msg.visible;
        this.netEntityLastAt = this.globalTime;
        this.entity.setNetworkTarget(msg.x, msg.z, msg.yaw, msg.aiState);
        break;
      }
      case 'entity_attack': {
        if (this.phase === 'playing') this.handleEntityAttack(msg.fromLocker);
        break;
      }
      case 'door_toggle': {
        let m = this.netDoorOverrides.get(msg.floorId);
        if (!m) {
          m = new Map();
          this.netDoorOverrides.set(msg.floorId, m);
        }
        const st = { isOpen: msg.isOpen, unlocked: msg.unlocked, targetAngle: msg.targetAngle };
        m.set(msg.doorId, st);
        if (msg.floorId === this.currentFloorId) {
          const d = this.doors.find((x) => x.id === msg.doorId);
          if (d) this.applyDoorState(d, st, false);
        }
        break;
      }
      case 'container_toggle': {
        let m = this.netContainerOverrides.get(msg.floorId);
        if (!m) {
          m = new Map();
          this.netContainerOverrides.set(msg.floorId, m);
        }
        m.set(msg.containerId, msg.isOpen);
        if (msg.floorId === this.currentFloorId) {
          const c = this.containers.find((x) => x.id === msg.containerId);
          if (c && c.isOpen !== msg.isOpen) {
            c.isOpen = msg.isOpen;
            this.audio.playDoorCreak(c.isOpen, Math.hypot(c.wx - this.px, c.wz - this.pz), this.computeStereoPan(c.wx, c.wz));
          }
        }
        break;
      }
      case 'item_pickup': {
        this.netMarkCollected(msg.floorId, msg.itemId);
        if (msg.floorId === this.currentFloorId) {
          const p = this.pickups.find((x) => x.id === msg.itemId);
          if (p && !p.collected && p.kind !== 'note') {
            p.collected = true;
            p.group.visible = false;
            if (msg.byName) {
              const label =
                p.kind === 'fuse' ? 'sekering' : p.kind === 'doctor_key' ? ACTIVE_FLOOR.keyLabel : p.kind === 'battery' ? 'baterai' : p.kind === 'bottle' ? 'botol' : 'P3K';
              this.showToast(`${msg.byName} mengambil ${label}.`, 'neutral', 2.4);
            }
          }
        }
        break;
      }
      case 'fuse_sync': {
        const prev = this.netFuseProgress.get(msg.floorId);
        this.netFuseProgress.set(msg.floorId, {
          fusesInstalled: Math.max(prev?.fusesInstalled ?? 0, msg.fusesInstalled),
          powerActivated: (prev?.powerActivated ?? false) || msg.powerActivated,
        });
        if (msg.floorId === this.currentFloorId && this.phase !== 'title') {
          const wasPowered = this.powerActivated;
          const prevFuses = this.fusesInstalled;
          this.fusesInstalled = Math.max(this.fusesInstalled, msg.fusesInstalled);
          if (msg.powerActivated && !wasPowered) {
            this.powerActivated = true;
            this.exitUnlockProgress = 0;
            this.audio.playPowerSwitch();
            this.showToast('Rekan menarik tuas daya! BERTAHAN SAMPAI GERBANG TERBUKA!', 'danger', 5.0);
          } else if (this.fusesInstalled > prevFuses) {
            this.audio.playFuseInstall();
            this.showToast(`Rekan memasang sekering (${this.fusesInstalled}/${this.fusesTotal}).`, 'success', 3.0);
          }
          this.applyFuseVisuals();
        }
        break;
      }
      case 'puzzle_full_sync': {
        this.puzzles.hydrateAll({ sessionSeed: msg.sessionSeed, puzzles: msg.puzzles });
        this.updatePuzzlePanelVisuals();
        break;
      }
      case 'puzzle_sync': {
        const prev = this.puzzles.getPuzzle(msg.puzzle.id);
        this.puzzles.hydrateSingle(msg.puzzle);
        if (msg.puzzle.status === 'solved' && prev?.status !== 'solved') {
          this.applyPuzzleSolvedReward(msg.puzzle);
          this.audio.playPowerSwitch();
          if (msg.byName) {
            this.showToast(`${msg.byName} menyelesaikan ${msg.puzzle.label}!`, 'success', 3.4);
          }
        }
        this.updatePuzzlePanelVisuals();
        break;
      }
      case 'player_downed': {
        const av = this.remoteAvatars.get(from);
        if (av) av.state.alive = false;
        this.showToast(`${msg.name} gugur! Dekati untuk Revive [E].`, 'danger', 4.0);
        // If local player is also downed and no teammates remain alive, trigger shared gameover
        if (this.isDowned && !Array.from(this.remoteAvatars.values()).some((a) => a.state.alive)) {
          this.isDowned = false;
          this.phase = 'gameover';
          this.exitPointerLock();
        }
        break;
      }
      case 'player_revive': {
        this.revivesRemaining = Math.min(this.revivesRemaining, msg.revivesRemaining);
        if (msg.targetPeerId === this.net.getLocalPeerId() && this.isDowned) {
          this.isDowned = false;
          this.spectatePeerId = null;
          this.health = 1;
          this.stamina = 65;
          this.audio.playPickup('medkit');
          this.showToast(`${msg.byName} berhasil me-revive kamu!`, 'success', 3.8);
          this.requestPointerLock();
        } else {
          const av = this.remoteAvatars.get(msg.targetPeerId);
          if (av) av.state.alive = true;
          this.showToast(`${msg.byName} me-revive rekan tim!`, 'success', 2.8);
        }
        break;
      }
      case 'coop_victory': {
        if (this.phase !== 'victory') {
          this.isDowned = false;
          this.phase = 'victory';
          this.showBlueprint = false;
          this.exitPointerLock();
          this.audio.playExitUnlocked();
          this.showToast(`${msg.byName} membuka jalan keluar — TIM BERHASIL LOLOS!`, 'success', 4.5);
        }
        break;
      }
      case 'coop_gameover': {
        if (this.phase !== 'gameover') {
          this.isDowned = false;
          this.causeOfDeath = msg.cause;
          this.phase = 'gameover';
          this.showBlueprint = false;
          this.exitPointerLock();
        }
        break;
      }
      case 'sound_alert': {
        if (role === 'host' && msg.floorId === this.currentFloorId && this.phase === 'playing') {
          const cfg = DIFFICULTY_CONFIGS[this.difficulty];
          this.entity.hearSound(
            { x: msg.x, z: msg.z, radius: msg.radius, priority: msg.priority, kind: msg.kind },
            cfg,
            this.fusesInstalled,
            this.doorQuery
          );
        }
        break;
      }
      default:
        break;
    }
    this.emitHud();
  }

  /** Host: Entitas 09 hunts whichever co-op player on this floor is closest. */
  private pickEntityTarget(): EntityTarget {
    const local: EntityTarget = {
      peerId: null,
      x: this.px,
      z: this.pz,
      hiding: this.isHiding,
      lockerId: this.currentLocker?.def.id ?? null,
      lockerFront: this.currentLocker ? { x: this.currentLocker.frontPos.x, z: this.currentLocker.frontPos.z } : null,
      holdingBreath: this.holdingBreath,
      flashlightOn: this.flashlightOn,
      crouching: this.isCrouching || this.keys.has('ControlLeft'),
      breathExhausted: this.breathExhausted,
    };
    if (this.net.getRole() !== 'host' || this.remoteAvatars.size === 0) {
      this.entityTargetPeer = null;
      return local;
    }
    const ex = this.entity.x;
    const ez = this.entity.z;
    let best = local;
    let bestDist = Math.hypot(local.x - ex, local.z - ez);
    let currentDist = this.entityTargetPeer === null ? bestDist : Infinity;
    let currentTarget: EntityTarget | null = this.entityTargetPeer === null ? local : null;
    this.remoteAvatars.forEach((a) => {
      const st = a.state;
      if (!st.alive || st.floorId !== this.currentFloorId || this.globalTime - a.lastUpdate > 2) return;
      const t: EntityTarget = {
        peerId: a.peerId,
        x: st.x,
        z: st.z,
        hiding: st.hiding,
        lockerId: st.lockerId,
        lockerFront: st.lockerId ? { x: st.lockerFrontX, z: st.lockerFrontZ } : null,
        holdingBreath: false,
        flashlightOn: st.flashlightOn,
        crouching: st.crouching,
        breathExhausted: false,
      };
      const d = Math.hypot(st.x - ex, st.z - ez);
      if (a.peerId === this.entityTargetPeer) {
        currentDist = d;
        currentTarget = t;
      }
      if (d < bestDist) {
        bestDist = d;
        best = t;
      }
    });
    // Hysteresis: only switch prey when the other player is clearly (3m) closer
    if (currentTarget && currentDist - bestDist < 3) best = currentTarget;
    this.entityTargetPeer = best.peerId;
    return best;
  }

  private makeNameLabel(name: string): THREE.Sprite {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(0, 8, 256, 48);
      ctx.font = 'bold 30px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#7ef0b8';
      ctx.fillText(name.toUpperCase(), 128, 33);
    }
    const tex = new THREE.CanvasTexture(canvas);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sprite.scale.set(0.9, 0.225, 1);
    sprite.position.y = 1.95;
    sprite.renderOrder = 10;
    return sprite;
  }

  private upsertRemoteAvatar(peerId: string, state: RemotePlayerState): void {
    let a = this.remoteAvatars.get(peerId);
    if (!a) {
      const group = new THREE.Group();
      group.name = `remote_${peerId}`;
      const body = new THREE.Group();
      const hasModel = this.assetLib.isLoaded('player_avatar');
      if (hasModel) {
        body.add(this.assetLib.instantiate('player_avatar').root);
      } else {
        const capsule = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.28, 1.1, 4, 8),
          new THREE.MeshStandardMaterial({ color: 0x5d6b66, roughness: 0.8 })
        );
        capsule.position.y = 0.84;
        body.add(capsule);
      }
      group.add(body);
      const light = new THREE.SpotLight(0xfff0d4, 0, 18, Math.PI * 0.22, 0.6, 1.4);
      light.castShadow = false;
      light.position.set(0.18, 1.45, -0.15);
      light.target.position.set(0.18, 1.2, -6);
      group.add(light);
      group.add(light.target);
      const label = this.makeNameLabel(state.name);
      group.add(label);
      group.position.set(state.x, state.y, state.z);
      group.rotation.y = state.yaw;
      this.scene.add(group);
      a = { peerId, state, group, body, hasModel, light, label, lastUpdate: this.globalTime, walkPhase: 0, initialized: true };
      this.remoteAvatars.set(peerId, a);
      this.showToast(`${state.name} bergabung di dunia ini.`, 'success', 2.6);
    }
    a.state = state;
    a.lastUpdate = this.globalTime;
  }

  private removeRemoteAvatar(peerId: string): void {
    const a = this.remoteAvatars.get(peerId);
    if (!a) return;
    this.scene.remove(a.group);
    a.label.material.map?.dispose();
    a.label.material.dispose();
    this.remoteAvatars.delete(peerId);
    if (this.entityTargetPeer === peerId) this.entityTargetPeer = null;
  }

  private removeAllRemoteAvatarsVisual(): void {
    this.remoteAvatars.forEach((a) => (a.group.visible = false));
  }

  private updateRemoteAvatars(dt: number): void {
    const k = Math.min(1, dt * 12);
    this.remoteAvatars.forEach((a) => {
      const st = a.state;
      const visible =
        this.phase !== 'title' && st.floorId === this.currentFloorId && !st.hiding && this.globalTime - a.lastUpdate < 5;
      a.group.visible = visible;
      if (!visible) return;
      const g = a.group;
      const prevX = g.position.x;
      const prevZ = g.position.z;
      g.position.x += (st.x - g.position.x) * k;
      g.position.z += (st.z - g.position.z) * k;
      g.position.y += (st.y - g.position.y) * k;
      let dy = st.yaw - g.rotation.y;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      g.rotation.y += dy * k;

      const speed = Math.hypot(g.position.x - prevX, g.position.z - prevZ) / Math.max(dt, 0.0001);
      const moving = speed > 0.3;
      a.walkPhase += dt * (moving ? speed * 3.2 : 0);
      const crouchScale = st.crouching ? 0.68 : 1;
      a.body.scale.y += (crouchScale - a.body.scale.y) * k;
      a.body.position.y = moving ? Math.abs(Math.sin(a.walkPhase)) * 0.045 : 0;
      a.body.rotation.z = moving ? Math.sin(a.walkPhase) * 0.035 : 0;
      a.label.position.y = 1.95 * a.body.scale.y + 0.05;
      a.light.intensity = st.flashlightOn && st.alive ? 5.5 : 0;
      a.light.position.y = 1.45 * a.body.scale.y;
    });
  }

  /** Per-frame co-op work: broadcast local player (20Hz), host broadcasts Entitas 09 (15Hz). */
  private updateNetwork(dt: number): void {
    this.updateRemoteAvatars(dt);
    if (!this.net.isConnected() || this.phase === 'title') return;

    this.netSendAccum += dt;
    if (this.netSendAccum >= 0.05) {
      this.netSendAccum = 0;
      this.net.send({
        type: 'player_state',
        state: {
          peerId: this.net.getLocalPeerId(),
          name: this.net.localName,
          floorId: this.currentFloorId,
          x: this.px,
          y: this.computeStairwellSurfaceY(this.px, this.pz),
          z: this.pz,
          yaw: this.yaw,
          crouching: this.isCrouching || this.keys.has('ControlLeft'),
          sprinting: this.isSprinting,
          flashlightOn: this.flashlightOn,
          hiding: this.isHiding,
          alive: !this.isDowned && this.phase !== 'gameover' && this.phase !== 'jumpscare',
          lockerId: this.currentLocker?.def.id ?? null,
          lockerFrontX: this.currentLocker?.frontPos.x ?? 0,
          lockerFrontZ: this.currentLocker?.frontPos.z ?? 0,
        },
      });
    }

    if (this.net.getRole() === 'host') {
      this.netEntityAccum += dt;
      if (this.netEntityAccum >= 0.066) {
        this.netEntityAccum = 0;
        this.net.send({
          type: 'entity_state',
          floorId: this.currentFloorId,
          x: this.entity.x,
          z: this.entity.z,
          yaw: this.entity.yaw,
          aiState: this.entity.state,
          visible: this.phase === 'playing' && !this.devDisableEnemy,
        });
      }
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.net.disconnect();
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    this.renderer.domElement.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    this.renderer.domElement.removeEventListener('touchstart', this.onTouchStart);
    this.renderer.domElement.removeEventListener('touchmove', this.onTouchMove);
    window.removeEventListener('touchend', this.onTouchEnd);
    this.renderer.domElement.removeEventListener('contextmenu', this.onContextMenu);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    window.removeEventListener('resize', this.onResize);
    this.exitPointerLock();
    this.audio.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

export { ROOM_ZONES };
