import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export type GlbAssetKey =
  | 'file_cabinet_larger'
  | 'book_case_with_back'
  | 'desk2_alt3_weathered'
  | 'desk2_corner_weathered';

export interface GlbAssetSpec {
  key: GlbAssetKey;
  url: string;
  label: string;
  scale: number;
  isContainer: boolean;
  defaultColliderRadius: number;
}

export interface LootAnchorInfo {
  name: string;
  kind: 'inside' | 'surface';
  /** Position in the instantiated root's local space (already scaled) */
  localPos: THREE.Vector3;
}

export interface InstantiatedGlbAsset {
  root: THREE.Group;
  doorL: THREE.Object3D | null;
  doorR: THREE.Object3D | null;
  anchors: LootAnchorInfo[];
}

export const GLB_ASSET_SPECS: Record<GlbAssetKey, GlbAssetSpec> = {
  file_cabinet_larger: {
    key: 'file_cabinet_larger',
    url: '/models/file_cabinet_larger.glb',
    label: 'Lemari Arsip',
    scale: 0.92,
    isContainer: true,
    defaultColliderRadius: 0.56,
  },
  book_case_with_back: {
    key: 'book_case_with_back',
    url: '/models/book_case_with_back.glb',
    label: 'Rak Buku',
    scale: 0.88,
    isContainer: false,
    defaultColliderRadius: 0.52,
  },
  desk2_alt3_weathered: {
    key: 'desk2_alt3_weathered',
    url: '/models/desk2_alt3_weathered.glb',
    label: 'Meja Kerja Tua',
    scale: 0.78,
    isContainer: false,
    defaultColliderRadius: 0.62,
  },
  desk2_corner_weathered: {
    key: 'desk2_corner_weathered',
    url: '/models/desk2_corner_weathered.glb',
    label: 'Meja Sudut Tua',
    scale: 0.72,
    isContainer: false,
    defaultColliderRadius: 0.68,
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
              mesh.castShadow = true;
              mesh.receiveShadow = true;
              const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
              mats.forEach((m) => {
                if (!m) return;
                m.side = THREE.DoubleSide;
                if ((m as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
                  const sm = m as THREE.MeshStandardMaterial;
                  sm.roughness = Math.max(sm.roughness ?? 0.85, 0.78);
                  sm.metalness = Math.min(sm.metalness ?? 0.1, 0.2);
                }
              });
            }
          });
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
      // Minimal procedural fallback if GLB hasn't loaded yet
      const fallback = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.95, 0.55),
        new THREE.MeshStandardMaterial({ color: 0x3b4240, roughness: 0.85 })
      );
      fallback.position.y = 0.475;
      root.add(fallback);
    }

    root.updateMatrixWorld(true);
    const invRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();

    let doorL: THREE.Object3D | null = null;
    let doorR: THREE.Object3D | null = null;
    const anchors: LootAnchorInfo[] = [];

    root.traverse((obj) => {
      if (obj.name === 'Door_L') doorL = obj;
      if (obj.name === 'Door_R') doorR = obj;
      if (obj.name.startsWith('Spawn_')) {
        const worldPos = new THREE.Vector3();
        obj.getWorldPosition(worldPos);
        const localPos = worldPos.applyMatrix4(invRoot);
        const isInside = obj.name.startsWith('Spawn_Inside');
        anchors.push({
          name: obj.name,
          kind: isInside ? 'inside' : 'surface',
          localPos,
        });
      }
    });

    // Fallback default anchors if model had none
    if (anchors.length === 0) {
      anchors.push({
        name: 'Spawn_Top_Fallback',
        kind: 'surface',
        localPos: new THREE.Vector3(0, 0.92, 0),
      });
    }

    return { root, doorL, doorR, anchors };
  }
}
