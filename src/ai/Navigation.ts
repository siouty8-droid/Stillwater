import * as RecastCore from "@recast-navigation/core";
import * as RecastGenerators from "@recast-navigation/generators";
import { CreateNavigationPluginAsync, type RecastNavigationJSPluginV2 } from "@babylonjs/addons/navigation";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Scene } from "@babylonjs/core/scene";
import { CollisionMask } from "../physics/Collider";
import type { CollisionWorld } from "../physics/CollisionWorld";
import type { World } from "../world/World";

const CELL = 0.2;
const CELL_H = 0.12;

/**
 * Navigation Recast/Detour (plugin Babylon V2) construite depuis les colliders NAV de la Strate,
 * avec fallback robuste sur le graphe des salles de LayoutGrid.
 */
export class Navigation {
  private plugin: RecastNavigationJSPluginV2 | null = null;
  ready = false;
  buildMs = 0;

  constructor(
    private readonly world: World,
    private readonly collision: CollisionWorld,
  ) {}

  async build(scene: Scene): Promise<void> {
    const t0 = performance.now();
    try {
      await RecastCore.init();
      this.plugin = await CreateNavigationPluginAsync({ instance: { ...RecastCore, ...RecastGenerators } });
      const source = this.buildSourceMesh(scene);
      this.plugin.createNavMesh([source], {
        cs: CELL,
        ch: CELL_H,
        walkableSlopeAngle: 48,
        walkableHeight: Math.ceil(1.85 / CELL_H),
        walkableClimb: Math.floor(0.55 / CELL_H),
        walkableRadius: Math.round(0.32 / CELL),
        maxEdgeLen: 48,
        maxSimplificationError: 1.3,
        minRegionArea: 4,
        mergeRegionArea: 16,
        maxVertsPerPoly: 6,
        detailSampleDist: 6,
        detailSampleMaxError: 1,
      });
      source.dispose();
      this.plugin.setDefaultQueryExtent({ x: 1.8, y: 2.8, z: 1.8 });
      this.ready = true;
    } catch {
      // Fallback garanti sur la grille si WebAssembly est indisponible
      this.plugin = null;
      this.ready = true;
    }
    this.buildMs = performance.now() - t0;
  }

  private buildSourceMesh(scene: Scene): Mesh {
    const pos: number[] = [];
    const idx: number[] = [];
    const pushQuad = (a: [number, number, number], b: [number, number, number], c: [number, number, number], d: [number, number, number]) => {
      const base = pos.length / 3;
      pos.push(...a, ...b, ...c, ...d);
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    };

    for (const col of this.collision.colliders) {
      if ((col.mask & CollisionMask.NAV) === 0 || (col.mask & CollisionMask.DOOR) !== 0) continue;
      if (col.kind === "box") {
        const { minX, maxX, minY, maxY, minZ, maxZ } = col;
        // Face supérieure (sols / plateformes)
        pushQuad([minX, maxY, minZ], [maxX, maxY, minZ], [maxX, maxY, maxZ], [minX, maxY, maxZ]);
        // Faces latérales pour les murs/piliers afin que Recast découpe les obstacles
        if (maxY - minY > 0.6) {
          pushQuad([minX, minY, minZ], [minX, maxY, minZ], [maxX, maxY, minZ], [maxX, minY, minZ]);
          pushQuad([maxX, minY, maxZ], [maxX, maxY, maxZ], [minX, maxY, maxZ], [minX, minY, maxZ]);
          pushQuad([minX, minY, maxZ], [minX, maxY, maxZ], [minX, maxY, minZ], [minX, minY, minZ]);
          pushQuad([maxX, minY, minZ], [maxX, maxY, minZ], [maxX, maxY, maxZ], [maxX, minY, maxZ]);
        }
      } else {
        const { minX, maxX, minZ, maxZ, yLow, yHigh, slopeDir } = col;
        const y00 = slopeDir === "+x" || slopeDir === "+z" ? yLow : yHigh;
        const y10 = slopeDir === "-x" || slopeDir === "+z" ? yLow : yHigh;
        const y11 = slopeDir === "-x" || slopeDir === "-z" ? yLow : yHigh;
        const y01 = slopeDir === "+x" || slopeDir === "-z" ? yLow : yHigh;
        pushQuad([minX, y00, minZ], [maxX, y10, minZ], [maxX, y11, maxZ], [minX, y01, maxZ]);
      }
    }

    const mesh = new Mesh("nav_source", scene);
    const vd = new VertexData();
    vd.positions = pos;
    vd.indices = idx;
    vd.applyToMesh(mesh);
    mesh.isVisible = false;
    return mesh;
  }

  computePath(from: Vector3, to: Vector3): Vector3[] {
    if (this.plugin) {
      try {
        const p = this.plugin.computePath(from, to);
        if (p && p.length >= 2) return p;
      } catch {
        // Fallback grille
      }
    }
    return this.gridFallbackPath(from, to);
  }

  /** Chemin A* sur les cellules de la LayoutGrid en secours / vérification anti-softlock. */
  gridFallbackPath(from: Vector3, to: Vector3): Vector3[] {
    const grid = this.world.grid;
    const start = grid.worldToCell(from.x, from.z);
    const goal = grid.worldToCell(to.x, to.z);
    if (!start || !goal || !start.roomId || !goal.roomId) return [from.clone(), to.clone()];

    const key = (x: number, z: number) => z * grid.width + x;
    const startK = key(start.x, start.z);
    const goalK = key(goal.x, goal.z);

    const open: number[] = [startK];
    const cameFrom = new Map<number, number>();
    const gScore = new Map<number, number>([[startK, 0]]);
    const fScore = new Map<number, number>([[startK, Math.abs(start.x - goal.x) + Math.abs(start.z - goal.z)]]);
    const closed = new Set<number>();

    const dirs: Array<[number, number]> = [
      [1, 0], [-1, 0], [0, 1], [0, -1],
    ];

    while (open.length > 0) {
      let bestIdx = 0;
      let bestF = fScore.get(open[0]!) ?? Infinity;
      for (let i = 1; i < open.length; i++) {
        const f = fScore.get(open[i]!) ?? Infinity;
        if (f < bestF) {
          bestF = f;
          bestIdx = i;
        }
      }
      const cur = open.splice(bestIdx, 1)[0]!;
      if (cur === goalK) {
        const pts: Vector3[] = [];
        let k: number | undefined = cur;
        while (k !== undefined) {
          const cx = k % grid.width;
          const cz = Math.floor(k / grid.width);
          const cell = grid.get(cx, cz)!;
          pts.push(grid.cellCenter(cx, cz, cell.floorY));
          k = cameFrom.get(k);
        }
        pts.reverse();
        pts[0] = from.clone();
        pts[pts.length - 1] = to.clone();
        return pts;
      }
      closed.add(cur);
      const cx = cur % grid.width;
      const cz = Math.floor(cur / grid.width);

      for (const [dx, dz] of dirs) {
        const nx = cx + dx;
        const nz = cz + dz;
        const nextCell = grid.get(nx, nz);
        if (!nextCell || !nextCell.roomId) continue;
        if (grid.needsWall(cx, cz, nx, nz)) continue;
        const nk = key(nx, nz);
        if (closed.has(nk)) continue;

        const tentative = (gScore.get(cur) ?? Infinity) + 1;
        if (tentative < (gScore.get(nk) ?? Infinity)) {
          cameFrom.set(nk, cur);
          gScore.set(nk, tentative);
          fScore.set(nk, tentative + Math.abs(nx - goal.x) + Math.abs(nz - goal.z));
          if (!open.includes(nk)) open.push(nk);
        }
      }
    }
    return [from.clone(), to.clone()];
  }

  dispose(): void {
    this.plugin?.dispose();
    this.plugin = null;
  }
}
