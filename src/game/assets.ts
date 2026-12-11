import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export type GlbAssetKey =
  | 'file_cabinet_larger'
  | 'book_case_with_back'
  | 'desk2_alt3_weathered'
  | 'desk2_corner_weathered'
  | 'office_chair_black'
  | 'office_chair_grey'
  | 'hospital_bed'
  | 'wheelchair'
  | 'medicine_trolley'
  | 'stretcher_trolley'
  | 'waiting_chairs_row'
  | 'iv_stand'
  | 'bp_monitor_stand'
  | 'oxygen_cylinder_trolley'
  | 'overbed_table'
  | 'ward_locker'
  | 'privacy_screen'
  | 'debris_pile'
  | 'player_avatar'
  | 'cryo_tank'
  | 'server_rack'
  | 'lab_cabinet_hazard'
  | 'lab_desk'
  | 'lab_table_island'
  | 'lab_fume_hood'
  | 'biohazard_barrel'
  | 'gas_cylinder_rack'
  | 'first_aid_wall_kit'
  | 'reagent_bottle_amber'
  | 'clipboard_notes'
  | 'psx_specimen_tank'
  | 'psx_alarm_panel'
  | 'psx_microscope_station'
  | 'psx_sample_freezer'
  | 'psx_lab_bench'
  | 'psx_key'
  | 'psx_keyed_padlock'
  | 'psx_combo_padlock'
  | 'safe_model';

export interface GlbAssetSpec {
  key: GlbAssetKey;
  url: string;
  label: string;
  scale: number;
  defaultColliderRadius: number;
  /** Optional top-surface Y (unscaled) for models without Blender Spawn_* Empties */
  surfaceAnchorY?: number;
  /** Auto-center X/Z & ground minY = 0 on load for third-party GLBs */
  autoGround?: boolean;
  /** Disable dynamic shadow casting on high-poly decorative GLBs for steady 60FPS */
  castShadow?: boolean;
}

export interface DrawerPartInfo {
  name: string;
  label: string;
  object: THREE.Object3D;
  baseZ: number;
  slideDist: number;
  /** Thin hitbox centered on the drawer's FRONT face only (in drawer's local space) */
  frontHitCenter: THREE.Vector3;
  frontHitSize: THREE.Vector3;
  /** Optional inside loot spawn point in drawer's local space */
  insideAnchorLocal: THREE.Vector3 | null;
}

export interface LootAnchorInfo {
  name: string;
  kind: 'inside' | 'surface';
  /** Position in the instantiated root's local space (already scaled) */
  localPos: THREE.Vector3;
}

export interface InstantiatedGlbAsset {
  root: THREE.Group;
  drawers: DrawerPartInfo[];
  surfaceAnchors: LootAnchorInfo[];
}

export const GLB_ASSET_SPECS: Record<GlbAssetKey, GlbAssetSpec> = {
  // Rigged Office Pack (interactive sliding drawers + shelves + desks)
  file_cabinet_larger: {
    key: 'file_cabinet_larger',
    url: './models/file_cabinet_larger.glb',
    label: 'Lemari Arsip',
    scale: 1.0,
    defaultColliderRadius: 0.6,
    castShadow: true,
  },
  book_case_with_back: {
    key: 'book_case_with_back',
    url: './models/book_case_with_back.glb',
    label: 'Rak Buku',
    scale: 0.95,
    defaultColliderRadius: 0.56,
    castShadow: true,
  },
  desk2_alt3_weathered: {
    key: 'desk2_alt3_weathered',
    url: './models/desk2_alt3_weathered.glb',
    label: 'Meja Kerja Tua',
    scale: 0.94,
    defaultColliderRadius: 0.72,
    castShadow: true,
  },
  office_chair_black: {
    key: 'office_chair_black',
    url: './models/office_chair_black.glb',
    label: 'Kursi Kantor Hitam',
    scale: 0.94,
    defaultColliderRadius: 0.36,
    castShadow: true,
    autoGround: true,
  },
  office_chair_grey: {
    key: 'office_chair_grey',
    url: './models/office_chair_grey.glb',
    label: 'Kursi Kantor Abu',
    scale: 0.94,
    defaultColliderRadius: 0.36,
    castShadow: true,
    autoGround: true,
  },
  desk2_corner_weathered: {
    key: 'desk2_corner_weathered',
    url: './models/desk2_corner_weathered.glb',
    label: 'Meja Sudut Tua',
    scale: 0.96,
    defaultColliderRadius: 0.78,
    castShadow: true,
  },
  // PSX Derelict Hospital Props Pack
  hospital_bed: {
    key: 'hospital_bed',
    url: './models/hospital_bed.glb',
    label: 'Ranjang Rumah Sakit',
    scale: 1.0,
    defaultColliderRadius: 0.72,
    autoGround: true,
  },
  wheelchair: {
    key: 'wheelchair',
    url: './models/wheelchair.glb',
    label: 'Kursi Roda',
    scale: 1.0,
    defaultColliderRadius: 0.45,
    autoGround: true,
  },
  medicine_trolley: {
    key: 'medicine_trolley',
    url: './models/medicine_trolley.glb',
    label: 'Troli Obat',
    scale: 1.0,
    defaultColliderRadius: 0.42,
    surfaceAnchorY: 0.96,
    autoGround: true,
  },
  stretcher_trolley: {
    key: 'stretcher_trolley',
    url: './models/stretcher_trolley.glb',
    label: 'Brankar Pasien',
    scale: 1.0,
    defaultColliderRadius: 0.68,
    surfaceAnchorY: 0.86,
    autoGround: true,
  },
  waiting_chairs_row: {
    key: 'waiting_chairs_row',
    url: './models/waiting_chairs_row.glb',
    label: 'Kursi Tunggu',
    scale: 1.0,
    defaultColliderRadius: 0.55,
    autoGround: true,
  },
  iv_stand: {
    key: 'iv_stand',
    url: './models/iv_stand.glb',
    label: 'Tiang Infus',
    scale: 1.0,
    defaultColliderRadius: 0.3,
    autoGround: true,
  },
  bp_monitor_stand: {
    key: 'bp_monitor_stand',
    url: './models/bp_monitor_stand.glb',
    label: 'Monitor Medis',
    scale: 1.0,
    defaultColliderRadius: 0.34,
    autoGround: true,
  },
  oxygen_cylinder_trolley: {
    key: 'oxygen_cylinder_trolley',
    url: './models/oxygen_cylinder_trolley.glb',
    label: 'Tabung Oksigen',
    scale: 1.0,
    defaultColliderRadius: 0.3,
    autoGround: true,
  },
  overbed_table: {
    key: 'overbed_table',
    url: './models/overbed_table.glb',
    label: 'Meja Pasien',
    scale: 1.0,
    defaultColliderRadius: 0.42,
    surfaceAnchorY: 0.98,
    autoGround: true,
  },
  ward_locker: {
    key: 'ward_locker',
    url: './models/ward_locker.glb',
    label: 'Nakas Pasien',
    scale: 1.0,
    defaultColliderRadius: 0.36,
    surfaceAnchorY: 0.8,
    autoGround: true,
  },
  privacy_screen: {
    key: 'privacy_screen',
    url: './models/privacy_screen.glb',
    label: 'Sekat Tirai',
    scale: 1.0,
    defaultColliderRadius: 0.52,
    autoGround: true,
  },
  debris_pile: {
    key: 'debris_pile',
    url: './models/debris_pile.glb',
    label: 'Puing Runtuhan',
    scale: 1.0,
    defaultColliderRadius: 0.45,
    autoGround: true,
  },
  player_avatar: {
    key: 'player_avatar',
    url: './models/player_avatar.glb',
    label: 'Karakter Pemain',
    scale: 1.0,
    defaultColliderRadius: 0.36,
    castShadow: false,
  },
  // LowPoly Lab Props & PSX Aftermath Research Lab Pack (Scope 1)
  cryo_tank: {
    key: 'cryo_tank',
    url: './models/cryo_tank.glb',
    label: 'Tabung Krio',
    scale: 1.0,
    defaultColliderRadius: 0.6,
    autoGround: true,
  },
  server_rack: {
    key: 'server_rack',
    url: './models/server_rack.glb',
    label: 'Rak Server',
    scale: 1.0,
    defaultColliderRadius: 0.52,
    autoGround: true,
  },
  lab_cabinet_hazard: {
    key: 'lab_cabinet_hazard',
    url: './models/lab_cabinet_hazard.glb',
    label: 'Lemari Bahan Kimia',
    scale: 1.0,
    defaultColliderRadius: 0.5,
    autoGround: true,
  },
  lab_desk: {
    key: 'lab_desk',
    url: './models/lab_desk.glb',
    label: 'Meja Terminal Lab',
    scale: 1.0,
    defaultColliderRadius: 0.65,
    surfaceAnchorY: 0.84,
    autoGround: true,
  },
  lab_table_island: {
    key: 'lab_table_island',
    url: './models/lab_table_island.glb',
    label: 'Meja Operasi / Lab',
    scale: 1.0,
    defaultColliderRadius: 0.72,
    surfaceAnchorY: 0.9,
    autoGround: true,
  },
  lab_fume_hood: {
    key: 'lab_fume_hood',
    url: './models/lab_fume_hood.glb',
    label: 'Lemari Asam Lab',
    scale: 1.0,
    defaultColliderRadius: 0.62,
    autoGround: true,
  },
  biohazard_barrel: {
    key: 'biohazard_barrel',
    url: './models/biohazard_barrel.glb',
    label: 'Drum Biohazard',
    scale: 1.0,
    defaultColliderRadius: 0.42,
    autoGround: true,
  },
  gas_cylinder_rack: {
    key: 'gas_cylinder_rack',
    url: './models/gas_cylinder_rack.glb',
    label: 'Rak Tabung Gas',
    scale: 1.0,
    defaultColliderRadius: 0.48,
    autoGround: true,
  },
  first_aid_wall_kit: {
    key: 'first_aid_wall_kit',
    url: './models/first_aid_wall_kit.glb',
    label: 'Kotak P3K',
    scale: 0.9,
    defaultColliderRadius: 0.2,
    autoGround: true,
  },
  reagent_bottle_amber: {
    key: 'reagent_bottle_amber',
    url: './models/reagent_bottle_amber.glb',
    label: 'Botol Reagen',
    scale: 1.25,
    defaultColliderRadius: 0.12,
    autoGround: true,
  },
  clipboard_notes: {
    key: 'clipboard_notes',
    url: './models/clipboard_notes.glb',
    label: 'Berkas Arsip',
    scale: 1.15,
    defaultColliderRadius: 0.16,
    autoGround: true,
  },
  psx_specimen_tank: {
    key: 'psx_specimen_tank',
    url: './models/psx_aftermath_specimen_tank_full.glb',
    label: 'Tangki Spesimen PSX',
    scale: 1.0,
    defaultColliderRadius: 0.6,
    autoGround: true,
  },
  psx_alarm_panel: {
    key: 'psx_alarm_panel',
    url: './models/psx_aftermath_biohazard_alarm_panel.glb',
    label: 'Panel Alarm Biohazard',
    scale: 1.0,
    defaultColliderRadius: 0.25,
    autoGround: true,
  },
  psx_microscope_station: {
    key: 'psx_microscope_station',
    url: './models/psx_aftermath_microscope_workstation.glb',
    label: 'Meja Mikroskop PSX',
    scale: 1.0,
    defaultColliderRadius: 0.64,
    surfaceAnchorY: 0.85,
    autoGround: true,
  },
  psx_sample_freezer: {
    key: 'psx_sample_freezer',
    url: './models/psx_aftermath_sample_freezer.glb',
    label: 'Freezer Sampel PSX',
    scale: 1.0,
    defaultColliderRadius: 0.56,
    autoGround: true,
  },
  psx_lab_bench: {
    key: 'psx_lab_bench',
    url: './models/psx_aftermath_lab_bench.glb',
    label: 'Meja Lab PSX',
    scale: 1.0,
    defaultColliderRadius: 0.65,
    surfaceAnchorY: 0.85,
    autoGround: true,
  },
  psx_key: {
    key: 'psx_key',
    url: './models/SM_Key_LOD1.glb',
    label: 'Kunci Akses',
    scale: 2.2,
    defaultColliderRadius: 0.15,
    autoGround: true,
  },
  psx_keyed_padlock: {
    key: 'psx_keyed_padlock',
    url: './models/SM_KeyedPadlock_LOD1.glb',
    label: 'Gembok Kunci',
    scale: 1.4,
    defaultColliderRadius: 0.15,
    autoGround: true,
  },
  psx_combo_padlock: {
    key: 'psx_combo_padlock',
    url: './models/SM_CombinationPadlock_LOD1.glb',
    label: 'Gembok Kombinasi',
    scale: 1.4,
    defaultColliderRadius: 0.15,
    autoGround: true,
  },
  safe_model: {
    key: 'safe_model',
    url: './models/safe_model.glb',
    label: 'Brankas Besi',
    scale: 0.85,
    defaultColliderRadius: 0.45,
    autoGround: true,
  },
};

export class GlbAssetLibrary {
  private loader = new GLTFLoader();
  private cache = new Map<GlbAssetKey, THREE.Group>();
  private loadingPromise: Promise<void> | null = null;

  public preloadAll(): Promise<void> {
    if (this.loadingPromise) return this.loadingPromise;
    const keys = Object.keys(GLB_ASSET_SPECS) as GlbAssetKey[];
    this.loadingPromise = Promise.all(
      keys.map(async (key) => {
        const spec = GLB_ASSET_SPECS[key];
        try {
          const gltf = await this.loader.loadAsync(spec.url);
          const scene = gltf.scene;
          scene.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              const mesh = obj as THREE.Mesh;
              mesh.castShadow = Boolean(spec.castShadow);
              mesh.receiveShadow = true;
              const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
              mats.forEach((m) => {
                if (!m) return;
                m.side = THREE.DoubleSide;
                if ((m as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
                  const sm = m as THREE.MeshStandardMaterial;
                  sm.roughness = Math.max(sm.roughness ?? 0.85, 0.78);
                  sm.metalness = Math.min(sm.metalness ?? 0.1, 0.22);
                }
              });
            }
          });

          if (spec.autoGround) {
            scene.updateMatrixWorld(true);
            const box = new THREE.Box3().setFromObject(scene);
            if (!box.isEmpty()) {
              const cx = (box.min.x + box.max.x) * 0.5;
              const cz = (box.min.z + box.max.z) * 0.5;
              scene.position.set(-cx, -box.min.y, -cz);
              const wrapper = new THREE.Group();
              wrapper.add(scene);
              this.cache.set(key, wrapper);
              return;
            }
          }
          this.cache.set(key, scene);
        } catch (err) {
          console.warn(`[GlbAssetLibrary] Failed to load ${spec.url}, using fallback:`, err);
        }
      })
    ).then(() => undefined);
    return this.loadingPromise;
  }

  public isLoaded(key: GlbAssetKey): boolean {
    return this.cache.has(key);
  }

  /** Pre-upload all GLB textures to GPU so opening doors & turning corners has 0ms upload stutter! */
  public warmUpTextures(renderer: THREE.WebGLRenderer): void {
    this.cache.forEach((group) => {
      group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => {
            if (!m) return;
            const std = m as THREE.MeshStandardMaterial;
            if (std.map) renderer.initTexture(std.map);
            if (std.normalMap) renderer.initTexture(std.normalMap);
            if (std.roughnessMap) renderer.initTexture(std.roughnessMap);
            if (std.emissiveMap) renderer.initTexture(std.emissiveMap);
          });
        }
      });
    });
  }

  public instantiate(key: GlbAssetKey): InstantiatedGlbAsset {
    const spec = GLB_ASSET_SPECS[key];
    const template = this.cache.get(key);
    const root = new THREE.Group();
    root.name = `glb_${key}`;

    if (template) {
      const cloned = template.clone(true);
      cloned.scale.setScalar(spec.scale);
      root.add(cloned);
    } else {
      const fallback = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 0.85, 0.55),
        new THREE.MeshStandardMaterial({ color: 0x3b4240, roughness: 0.85 })
      );
      fallback.position.y = 0.425;
      root.add(fallback);
    }

    root.updateMatrixWorld(true);
    const invRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();

    const drawers: DrawerPartInfo[] = [];
    const surfaceAnchors: LootAnchorInfo[] = [];

    root.traverse((obj) => {
      if (obj.name.startsWith('Drawer_')) {
        const mesh = obj as THREE.Mesh;
        const localBox = new THREE.Box3();
        if (mesh.isMesh && mesh.geometry) {
          mesh.geometry.computeBoundingBox();
          if (mesh.geometry.boundingBox) {
            localBox.copy(mesh.geometry.boundingBox);
          }
        }
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        localBox.getSize(size);
        localBox.getCenter(center);

        const frontHitSize = new THREE.Vector3(
          Math.max(0.28, size.x),
          Math.max(0.16, size.y),
          0.11
        );
        const frontHitCenter = new THREE.Vector3(
          center.x,
          center.y,
          localBox.max.z - 0.01
        );

        let insideAnchorLocal: THREE.Vector3 | null = null;
        for (const child of obj.children) {
          if (child.name.startsWith('Spawn_Inside')) {
            insideAnchorLocal = child.position.clone();
            break;
          }
        }

        const label = obj.name.includes('1')
          ? 'Laci Bawah'
          : obj.name.includes('2')
            ? 'Laci Tengah'
            : 'Laci Atas';

        drawers.push({
          name: obj.name,
          label,
          object: obj,
          baseZ: obj.position.z,
          slideDist: 0.44,
          frontHitCenter,
          frontHitSize,
          insideAnchorLocal,
        });
      } else if (obj.name.startsWith('Spawn_Top') || obj.name.startsWith('Spawn_Shelf')) {
        const worldPos = new THREE.Vector3();
        obj.getWorldPosition(worldPos);
        const localPos = worldPos.applyMatrix4(invRoot);
        surfaceAnchors.push({
          name: obj.name,
          kind: 'surface',
          localPos,
        });
      }
    });

    // Optional surface loot anchor for hospital trolleys / overbed tables / ward lockers / stretchers
    if (surfaceAnchors.length === 0 && spec.surfaceAnchorY !== undefined) {
      surfaceAnchors.push({
        name: 'Spawn_Top_Auto',
        kind: 'surface',
        localPos: new THREE.Vector3(0, spec.surfaceAnchorY * spec.scale, 0),
      });
    }

    return { root, drawers, surfaceAnchors };
  }
}
