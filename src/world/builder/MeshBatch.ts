import { Mesh } from "@babylonjs/core/Meshes/mesh";
import type { Material } from "@babylonjs/core/Materials/material";
import type { Scene } from "@babylonjs/core/scene";

/**
 * Regroupe et fusionne les meshes statiques par matériau afin de réduire
 * drastiquement les draw calls (objectif 60 FPS constant).
 */
export class MeshBatch {
  private buckets = new Map<Material, Mesh[]>();

  add(mesh: Mesh, material: Material): void {
    mesh.material = material;
    let list = this.buckets.get(material);
    if (!list) {
      list = [];
      this.buckets.set(material, list);
    }
    list.push(mesh);
  }

  flush(scene: Scene, prefix: string): Mesh[] {
    const mergedList: Mesh[] = [];
    let idx = 0;
    for (const [mat, list] of this.buckets.entries()) {
      if (list.length === 0) continue;
      if (list.length === 1) {
        const single = list[0]!;
        single.name = `${prefix}_single_${idx++}`;
        single.material = mat;
        mergedList.push(single);
        continue;
      }
      const merged = Mesh.MergeMeshes(list, true, true, undefined, false, false);
      if (merged) {
        merged.name = `${prefix}_batch_${idx++}`;
        merged.material = mat;
        merged.receiveShadows = false;
        merged.isPickable = false;
        mergedList.push(merged);
      } else {
        for (const m of list) {
          m.material = mat;
          mergedList.push(m);
        }
      }
    }
    this.buckets.clear();
    void scene;
    return mergedList;
  }
}
