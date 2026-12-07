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
  defaultColliderRadius: number;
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
  file_cabinet_larger: {
    key: 'file_cabinet_larger',
    url: '/models/file_cabinet_larger.glb',
    label: 'Lemari Arsip',
    scale: 0.92,
    defaultColliderRadius: 0.56,
  },
  book_case_with_back: {
    key: 'book_case_with_back',
    url: '/models/book_case_with_back.glb',
    label: 'Rak Buku',
    scale: 0.88,
    defaultColliderRadius: 0.52,
  },
  desk2_alt3_weathered: {
    key: 'desk2_alt3_weathered',
    url: '/models/desk2_alt3_weathered.glb',
    label: 'Meja Kerja Tua',
    scale: 0.78,
    defaultColliderRadius: 0.62,
  },
  desk2_corner_weathered: {
    key: 'desk2_corner_weathered',
    url: '/models/desk2_corner_weathered.glb',
    label: 'Meja Sudut Tua',
    scale: 0.72,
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
      const fallback = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.95, 0.55),
        new THREE.MeshStandardMaterial({ color: 0x3b4240, roughness: 0.85 })
      );
      fallback.position.y = 0.475;
      root.add(fallback);
    }

    root.updateMatrixWorld(true);
    const invRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();

    const drawers: DrawerPartInfo[] = [];
    const surfaceAnchors: LootAnchorInfo[] = [];

    root.traverse((obj) => {
      // Match Drawer_1, Drawer_2, Drawer_3 (and Blender .001 suffixes)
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

        // Front face is at localBox.max.z (+Z in glTF)! Make a thin hitbox ONLY on the front panel/handle!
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

    if (surfaceAnchors.length === 0 && drawers.length === 0) {
      surfaceAnchors.push({
        name: 'Spawn_Top_Fallback',
        kind: 'surface',
        localPos: new THREE.Vector3(0, 0.92, 0),
      });
    }

    return { root, drawers, surfaceAnchors };
  }
}
