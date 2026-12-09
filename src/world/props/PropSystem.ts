import type { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { Scene } from "@babylonjs/core/scene";
import type { MaterialLibrary } from "../../render/materials/MaterialLibrary";
import { ModelKit } from "./ModelKit";

export class PropSystem {
  readonly kit: ModelKit;
  readonly nodes: TransformNode[] = [];

  constructor(scene: Scene, mats: MaterialLibrary) {
    this.kit = new ModelKit(scene, mats);
  }

  track(node: TransformNode): TransformNode {
    this.nodes.push(node);
    return node;
  }

  dispose(): void {
    for (const n of this.nodes) {
      if (!n.isDisposed()) n.dispose();
    }
    this.nodes.length = 0;
  }
}
