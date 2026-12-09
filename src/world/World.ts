import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import type { Scene } from "@babylonjs/core/scene";
import type { StratumId } from "../config";
import type { Rng } from "../core/Rng";
import { CollisionWorld } from "../physics/CollisionWorld";
import { BakeGlobals } from "../render/BakedLightPlugin";
import { MaterialLibrary } from "../render/materials/MaterialLibrary";
import type { ZoneCulling } from "../render/ZoneCulling";
import { buildBaseArchitecture, type ArchMaterials } from "./builder/ArchitectureBuilder";
import { buildAnnexeDetails } from "./builder/AnnexeBuilder";
import type { BuiltDoorSlot } from "./builder/DoorFrameBuilder";
import { MeshBatch } from "./builder/MeshBatch";
import { buildPoolDetails } from "./builder/PoolBuilder";
import { buildReservoirDetails } from "./builder/ReservoirBuilder";
import { Decorator } from "./decor/Decorator";
import { generateAnnexeLayout } from "./layout/annexe";
import type { LayoutGrid } from "./layout/LayoutGrid";
import { generatePoolroomsLayout } from "./layout/poolrooms";
import { generateReservoirLayout } from "./layout/reservoir";
import { LightBaker } from "./lighting/LightBaker";
import { generateStratumLights } from "./lighting/Lights";
import { PropSystem } from "./props/PropSystem";
import { getStratumTheme, type StratumTheme } from "./themes";

export interface WaterPlaneEntry {
  roomId: string;
  mesh: Mesh;
  baseY: number;
  floorY: number;
  drained: boolean;
  currentY: number;
}

/**
 * Assemble une Strate complète : grille, matériaux PBR Worker, architecture batchée,
 * éclairage baké voxel (radiosité), surfaces d'eau animées, props et signalétique.
 */
export class World {
  readonly stratum: StratumId;
  readonly dreamSeed: boolean;
  readonly theme: StratumTheme;
  readonly grid: LayoutGrid;
  readonly collision = new CollisionWorld();
  readonly materials = new MaterialLibrary();
  readonly props: PropSystem;
  readonly doorSlots: BuiltDoorSlot[] = [];
  readonly waterPlanes: WaterPlaneEntry[] = [];
  readonly staticMeshes: Mesh[] = [];
  readonly decorMeshes: AbstractMesh[] = [];
  lightBaker!: LightBaker;

  private constructor(scene: Scene, stratum: StratumId, dreamSeed: boolean, grid: LayoutGrid) {
    this.stratum = stratum;
    this.dreamSeed = dreamSeed;
    this.theme = getStratumTheme(stratum, dreamSeed);
    this.grid = grid;
    this.props = new PropSystem(scene, this.materials);
  }

  static async build(
    scene: Scene,
    stratum: StratumId,
    rng: Rng,
    dreamSeed: boolean,
    zoneCulling?: ZoneCulling,
  ): Promise<World> {
    const grid =
      stratum === "poolrooms"
        ? generatePoolroomsLayout(rng)
        : stratum === "annexe"
          ? generateAnnexeLayout(rng)
          : generateReservoirLayout(rng);

    const world = new World(scene, stratum, dreamSeed, grid);
    await world.buildInternal(scene, rng, zoneCulling);
    return world;
  }

  private async buildInternal(scene: Scene, rng: Rng, zoneCulling?: ZoneCulling): Promise<void> {
    const seedNum = rng.int(1, 999999);
    const t = this.theme;
    const [wall, wallAccent, floor, basinFloor, ceiling, pillar, metal] = await Promise.all([
      this.materials.getTextured(scene, "arch_wall", t.wallTex, { seed: seedNum + 1, uScale: 1, vScale: 1 }),
      this.materials.getTextured(scene, "arch_wall_acc", t.wallAccentTex, { seed: seedNum + 2, uScale: 1, vScale: 1 }),
      this.materials.getTextured(scene, "arch_floor", t.floorTex, { seed: seedNum + 3, uScale: 1, vScale: 1 }),
      this.materials.getTextured(scene, "arch_basin", t.basinFloorTex, { seed: seedNum + 4, uScale: 1, vScale: 1 }),
      this.materials.getTextured(scene, "arch_ceil", t.ceilingTex, { seed: seedNum + 5, uScale: 1, vScale: 1 }),
      this.materials.getTextured(scene, "arch_pillar", t.pillarTex, { seed: seedNum + 6, uScale: 1, vScale: 1 }),
      this.materials.getTextured(scene, "arch_metal", t.metalTex, { seed: seedNum + 7, metallic: 0.58, roughness: 0.44 }),
    ]);

    floor.baked.causticsMul = 0;
    ceiling.baked.causticsMul = 0;
    basinFloor.baked.causticsMul = 1.0;
    wall.baked.causticsMul = 0.28;
    wallAccent.baked.causticsMul = 0.28;
    pillar.baked.causticsMul = 0.35;

    const archMats: ArchMaterials = {
      wall: wall.material,
      wallAccent: wallAccent.material,
      floor: floor.material,
      basinFloor: basinFloor.material,
      ceiling: ceiling.material,
      pillar: pillar.material,
      metal: metal.material,
    };

    const batch = new MeshBatch();
    const arch = buildBaseArchitecture(scene, this.grid, archMats, batch, this.collision);
    this.doorSlots.push(...arch.doorSlots);

    if (this.stratum === "poolrooms") buildPoolDetails(scene, this.grid, archMats, batch);
    else if (this.stratum === "annexe") buildAnnexeDetails(scene, this.grid, archMats, batch);
    else buildReservoirDetails(scene, this.grid, archMats, batch);

    const { lights, fixtureMeshes } = generateStratumLights(scene, this.grid, this.theme, this.materials);
    this.decorMeshes.push(...fixtureMeshes);

    const merged = batch.flush(scene, `stratum_${this.stratum}`);
    this.lightBaker = new LightBaker(this.grid, this.theme, lights);
    for (const m of merged) {
      this.lightBaker.applyToMesh(m);
      this.staticMeshes.push(m);
    }

    // Surfaces d'eau procédurales pour chaque salle inondée
    const waterMat = this.materials.getWater(scene, "stratum_water", this.theme.water).material;
    const cs = this.grid.cellSize;
    let highestWater = -10;
    for (const room of this.grid.layout.rooms) {
      if (!room.flooded) continue;
      const wMesh = MeshBuilder.CreateGround(
        `water_${room.id}`,
        { width: room.w * cs - 0.08, height: room.h * cs - 0.08, subdivisions: 6 },
        scene,
      );
      wMesh.position.set((room.x + room.w * 0.5) * cs, room.waterSurfaceY, (room.z + room.h * 0.5) * cs);
      wMesh.material = waterMat;
      wMesh.isPickable = false;
      this.lightBaker.applyToMesh(wMesh);
      this.waterPlanes.push({
        roomId: room.id,
        mesh: wMesh,
        baseY: room.waterSurfaceY,
        floorY: room.floorY,
        drained: false,
        currentY: room.waterSurfaceY,
      });
      if (room.waterSurfaceY > highestWater) highestWater = room.waterSurfaceY;
    }
    BakeGlobals.waterLevel = highestWater;

    // Décoration et panneaux signalétiques
    const decorator = new Decorator();
    const signs = decorator.decorate(scene, this.stratum, this.grid, this.theme, this.materials, this.props, rng.fork("decor"));
    this.decorMeshes.push(...signs);

    // Enregistrement pour ZoneCulling
    if (zoneCulling) {
      zoneCulling.clear();
      for (const room of this.grid.layout.rooms) {
        const cx = (room.x + room.w * 0.5) * cs;
        const cz = (room.z + room.h * 0.5) * cs;
        const radius = Math.hypot(room.w * cs, room.h * cs) * 0.5;
        const roomMeshes = this.decorMeshes.filter((m) => m.name.includes(room.id));
        if (roomMeshes.length > 0) {
          zoneCulling.registerZone(room.id, cx, cz, radius, roomMeshes);
        }
      }
    }
  }

  dispose(): void {
    this.props.dispose();
    for (const wp of this.waterPlanes) {
      if (!wp.mesh.isDisposed()) wp.mesh.dispose();
    }
    this.waterPlanes.length = 0;
    for (const m of this.staticMeshes) {
      if (!m.isDisposed()) m.dispose();
    }
    this.staticMeshes.length = 0;
    for (const m of this.decorMeshes) {
      if (!m.isDisposed()) m.dispose();
    }
    this.decorMeshes.length = 0;
    this.collision.clear();
    this.materials.dispose();
  }
}
