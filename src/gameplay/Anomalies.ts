import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { WaterGlobals } from "../render/WaterPlugin";
import { createSignPlate } from "../world/decor/Decals";
import type { GameplayContext } from "./Context";
import { ANOMALY_BY_ID, type AnomalyTypeDef } from "./data/anomalies";
import { planAnomalySpawns } from "./data/spawns";

export interface ActiveAnomaly {
  id: string;
  type: AnomalyTypeDef;
  roomId: string;
  pos: Vector3;
  root: TransformNode;
  purged: boolean;
  discovered: boolean;
  /** Temps pendant lequel le joueur a détourné le regard lampe éteinte (dissipation Piège Écho). */
  dispelTimer: number;
  phase: number;
  floorRel: number;
  ceilRel: number;
  surfaceRel: number;
  subParts: TransformNode[];
}

/**
 * Instancie et anime en temps réel toutes les anomalies de la Strate :
 * - anomalies officielles (quota par difficulté) ;
 * - pièges de L'Écho (double-pic EMF — NE PAS PURGER !) ;
 * - Anomalie Hors-Liste #0 dans l'alcôve reculée (Fin 4).
 */
export class AnomaliesSystem {
  readonly list: ActiveAnomaly[] = [];
  totalRequired = 0;
  purgedCount = 0;
  anomalyZeroPurged = false;
  private time = 0;
  private rippleTick = 0;

  constructor(private readonly ctx: GameplayContext) {
    this.spawnAll();
  }

  private spawnAll(): void {
    const spots = this.ctx.world.grid.layout.pois.filter((p) => p.kind === "anomaly_spot");
    const planned = planAnomalySpawns(
      spots,
      this.ctx.difficulty.anomalies,
      this.ctx.difficulty.echoTrapCount,
      this.ctx.rng.fork("anomalies"),
    );

    this.totalRequired = planned.real.length;
    for (let i = 0; i < planned.real.length; i++) {
      const p = planned.real[i]!;
      this.createInstance(`anom_real_${i}`, p.type, p.spot.roomId, new Vector3(p.spot.x, p.spot.y, p.spot.z));
    }

    for (let i = 0; i < planned.traps.length; i++) {
      const p = planned.traps[i]!;
      this.createInstance(`anom_trap_${i}`, p.type, p.spot.roomId, new Vector3(p.spot.x, p.spot.y, p.spot.z));
    }

    // Anomalie Hors-Liste #0 (Fin 4)
    const zeroPoi = this.ctx.world.grid.layout.pois.find((p) => p.kind === "anomaly_zero_spot");
    const zeroDef = ANOMALY_BY_ID.get("anomaly_zero");
    if (zeroPoi && zeroDef) {
      this.createInstance("anom_zero", zeroDef, zeroPoi.roomId, new Vector3(zeroPoi.x, zeroPoi.y, zeroPoi.z));
    }
  }

  private createInstance(id: string, type: AnomalyTypeDef, roomId: string, pos: Vector3): void {
    const { scene, world } = this.ctx;
    const room = world.grid.roomsById.get(roomId);
    const floorRel = (room?.floorY ?? 0) - pos.y;
    const ceilRel = (room?.ceilingY ?? 3.6) - pos.y;
    const surfaceRel = room && room.flooded ? room.waterSurfaceY - pos.y : floorRel + 0.05;

    const root = new TransformNode(id, scene);
    root.position.copyFrom(pos);
    const subParts: TransformNode[] = [];

    const glowCyan = world.materials.emissive.get(scene, "anom_cyan", new Color3(0.24, 0.94, 0.96), 1.4);
    const glowRed = world.materials.emissive.get(scene, "anom_red", new Color3(0.98, 0.22, 0.26), 1.7);
    const glowViolet = world.materials.emissive.get(scene, "anom_violet", new Color3(0.72, 0.28, 1.0), 1.6);
    const darkInk = world.materials.getSolid(scene, "anom_ink", new Color3(0.02, 0.02, 0.04), 0.1, 0.12).material;
    const tileMat = world.materials.getSolid(scene, "anom_tile", new Color3(0.84, 0.94, 0.96), 0.1, 0.22).material;

    switch (type.id) {
      case "walled_door": {
        const frame = MeshBuilder.CreateBox(`${id}_f`, { width: 1.15, height: 2.1, depth: 0.14 }, scene);
        frame.position.y = floorRel + 1.05;
        frame.material = world.materials.getSolid(scene, "anom_door_f", new Color3(0.22, 0.44, 0.48), 0.3, 0.4).material;
        frame.parent = root;
        const inner = MeshBuilder.CreateBox(`${id}_in`, { width: 0.96, height: 1.92, depth: 0.18 }, scene);
        inner.position.y = floorRel + 1.05;
        inner.material = tileMat;
        inner.parent = root;
        break;
      }
      case "infinite_stair": {
        for (let s = 0; s < 6; s++) {
          const step = MeshBuilder.CreateBox(`${id}_st_${s}`, { width: 1.2, height: 0.14, depth: 0.38 }, scene);
          step.position.set(0, floorRel + 0.08 - s * 0.16, s * 0.22 - 0.5);
          step.material = s > 3 ? darkInk : tileMat;
          step.parent = root;
        }
        const pit = MeshBuilder.CreateBox(`${id}_pit`, { width: 1.35, height: 0.08, depth: 1.55 }, scene);
        pit.position.y = floorRel + 0.03;
        pit.material = darkInk;
        pit.parent = root;
        break;
      }
      case "corrupt_sign":
      case "echo_trap_sign": {
        const plate = createSignPlate(
          scene,
          world.materials,
          `${id}_sign`,
          type.isTrap ? "BASSIN 00 // FIXEZ" : "BASSIN -00",
          type.isTrap ? "SIGNAL DOUBLE-PIC" : "NE PAS REGARDER",
          "#190a14",
          "#ffd8e2",
          type.isTrap ? "#ff5277" : "#44f2e2",
          1.45,
          0.56,
        );
        plate.position.y = floorRel + 1.65;
        plate.rotation.z = Math.PI;
        plate.parent = root;
        subParts.push(plate);
        break;
      }
      case "floating_tiles": {
        for (let i = 0; i < 6; i++) {
          const t = MeshBuilder.CreateBox(`${id}_ft_${i}`, { width: 0.36, height: 0.06, depth: 0.36 }, scene);
          const a = (i / 6) * Math.PI * 2;
          t.position.set(Math.cos(a) * 0.55, floorRel + 0.95 + (i % 3) * 0.3, Math.sin(a) * 0.55);
          t.material = i % 2 === 0 ? glowCyan : tileMat;
          t.parent = root;
          subParts.push(t);
        }
        break;
      }
      case "ceiling_chair": {
        const chair = world.props.kit.createBench(`${id}_chair`);
        chair.position.y = ceilRel - 0.08;
        chair.rotation.z = Math.PI;
        chair.parent = root;
        subParts.push(chair);
        break;
      }
      case "reverse_clock": {
        const dial = MeshBuilder.CreateCylinder(`${id}_dial`, { diameter: 0.85, height: 0.08, tessellation: 18 }, scene);
        dial.rotation.x = Math.PI * 0.5;
        dial.position.y = floorRel + 1.75;
        dial.material = tileMat;
        dial.parent = root;
        const hand = MeshBuilder.CreateBox(`${id}_hand`, { width: 0.05, height: 0.34, depth: 0.06 }, scene);
        hand.position.set(0, floorRel + 1.75, 0.06);
        hand.material = glowRed;
        hand.parent = root;
        subParts.push(hand);
        break;
      }
      case "boiling_basin":
      case "impossible_drain": {
        const ring = MeshBuilder.CreateTorus(`${id}_ring`, { diameter: 1.25, thickness: 0.08, tessellation: 18 }, scene);
        ring.position.y = surfaceRel + 0.06;
        ring.material = glowCyan;
        ring.parent = root;
        subParts.push(ring);
        for (let b = 0; b < 5; b++) {
          const bub = MeshBuilder.CreateSphere(`${id}_b_${b}`, { diameter: 0.18, segments: 8 }, scene);
          bub.position.set(Math.cos(b * 1.3) * 0.35, surfaceRel + 0.15, Math.sin(b * 1.3) * 0.35);
          bub.material = glowCyan;
          bub.parent = root;
          subParts.push(bub);
        }
        break;
      }
      case "ghost_footprints": {
        const fpTex = world.materials.decals.createFootprintTexture(scene);
        const fpMat = world.materials.getSolid(scene, "anom_fp", new Color3(0.08, 0.34, 0.42), 0.1, 0.2, { alpha: 0.85 }).material;
        fpMat.albedoTexture = fpTex;
        for (let i = 0; i < 5; i++) {
          const p = MeshBuilder.CreatePlane(`${id}_fp_${i}`, { width: 0.38, height: 0.54 }, scene);
          p.rotation.x = Math.PI * 0.5;
          p.position.set(i % 2 === 0 ? -0.16 : 0.16, surfaceRel + 0.04, i * 0.45 - 0.9);
          p.material = fpMat;
          p.parent = root;
          subParts.push(p);
        }
        break;
      }
      case "stalking_buoy":
      case "echo_trap_buoy": {
        const buoy = world.props.kit.createBuoy(
          `${id}_buoy`,
          type.isTrap ? new Color3(0.95, 0.2, 0.45) : new Color3(0.96, 0.42, 0.14),
        );
        buoy.position.y = surfaceRel + 0.12;
        buoy.parent = root;
        subParts.push(buoy);
        break;
      }
      case "ink_water": {
        const dome = MeshBuilder.CreateSphere(`${id}_ink`, { diameter: 1.4, segments: 14 }, scene);
        dome.scaling.set(1.1, 0.72, 1.1);
        dome.position.y = surfaceRel + 0.28;
        dome.material = darkInk;
        dome.parent = root;
        subParts.push(dome);
        break;
      }
      case "upward_drops": {
        for (let i = 0; i < 8; i++) {
          const drop = MeshBuilder.CreateSphere(`${id}_dr_${i}`, { diameter: 0.12, segments: 6 }, scene);
          drop.position.set(((i % 4) - 1.5) * 0.35, floorRel + 0.3 + ((i * 0.35) % 2.4), (Math.floor(i / 4) - 0.5) * 0.5);
          drop.material = glowCyan;
          drop.parent = root;
          subParts.push(drop);
        }
        break;
      }
      case "white_silence": {
        const speaker = MeshBuilder.CreateBox(`${id}_spk`, { width: 0.55, height: 0.78, depth: 0.42 }, scene);
        speaker.position.y = floorRel + 0.95;
        speaker.material = darkInk;
        speaker.parent = root;
        const halo = MeshBuilder.CreateTorus(`${id}_halo`, { diameter: 0.95, thickness: 0.04, tessellation: 18 }, scene);
        halo.position.y = floorRel + 0.95;
        halo.material = world.materials.emissive.get(scene, "anom_white", new Color3(0.95, 0.98, 1.0), 1.6);
        halo.parent = root;
        subParts.push(halo);
        break;
      }
      case "heartbeat_neon":
      case "echo_trap_neon": {
        const bar = MeshBuilder.CreateCylinder(`${id}_neon`, { diameter: 0.16, height: 1.65, tessellation: 10 }, scene);
        bar.rotation.z = Math.PI * 0.5;
        bar.position.y = Math.min(ceilRel - 0.2, floorRel + 2.4);
        bar.material = type.isTrap ? glowViolet : glowRed;
        bar.parent = root;
        subParts.push(bar);
        break;
      }
      case "sos_spotlight": {
        const lamp = MeshBuilder.CreateSphere(`${id}_sos`, { diameter: 0.38, segments: 10 }, scene);
        lamp.position.y = floorRel + 0.25;
        lamp.material = glowCyan;
        lamp.parent = root;
        subParts.push(lamp);
        break;
      }
      case "desync_vent": {
        const vent = MeshBuilder.CreateBox(`${id}_vent`, { width: 0.85, height: 0.55, depth: 0.16 }, scene);
        vent.position.y = floorRel + 1.45;
        vent.material = world.materials.getSolid(scene, "anom_vent", new Color3(0.35, 0.42, 0.46), 0.5, 0.4).material;
        vent.parent = root;
        const wave = MeshBuilder.CreateTorus(`${id}_wave`, { diameter: 0.65, thickness: 0.04, tessellation: 14 }, scene);
        wave.position.y = floorRel + 1.45;
        wave.material = glowCyan;
        wave.parent = root;
        subParts.push(wave);
        break;
      }
      case "anomaly_zero": {
        const mono = MeshBuilder.CreateBox(`${id}_mono`, { width: 0.72, height: 1.85, depth: 0.72 }, scene);
        mono.position.y = floorRel + 1.15;
        mono.material = darkInk;
        mono.parent = root;
        const ring = MeshBuilder.CreateTorus(`${id}_zring`, { diameter: 1.4, thickness: 0.06, tessellation: 20 }, scene);
        ring.position.y = floorRel + 1.25;
        ring.material = glowViolet;
        ring.parent = root;
        subParts.push(mono, ring);
        break;
      }
    }

    this.list.push({
      id,
      type,
      roomId,
      pos: pos.clone(),
      root,
      purged: false,
      discovered: false,
      dispelTimer: 0,
      phase: this.ctx.rng.range(0, Math.PI * 2),
      floorRel,
      ceilRel,
      surfaceRel,
      subParts,
    });
  }

  purge(anom: ActiveAnomaly): void {
    if (anom.purged) return;
    anom.purged = true;
    anom.root.setEnabled(false);

    if (anom.type.isZero) {
      this.anomalyZeroPurged = true;
      this.ctx.events.emit("anomaly:purged", {
        id: anom.id,
        typeId: anom.type.id,
        family: anom.type.family,
        isZero: true,
        purgedCount: this.purgedCount,
        totalCount: this.totalRequired,
      });
      this.ctx.events.emit("hud:toast", {
        text: "ANOMALIE HORS-LISTE #0 PURGÉE ! (Accès Strate -1 déverrouillé si 4 Bandes collectées)",
        tone: "ok",
      });
      return;
    }

    if (!anom.type.isTrap) {
      this.purgedCount++;
      this.ctx.events.emit("anomaly:purged", {
        id: anom.id,
        typeId: anom.type.id,
        family: anom.type.family,
        isZero: false,
        purgedCount: this.purgedCount,
        totalCount: this.totalRequired,
      });
      this.ctx.events.emit("split:recorded", {
        label: `Anomalie ${this.purgedCount}/${this.totalRequired}`,
        timeSec: -1,
      });
    }
  }

  dispelTrap(anom: ActiveAnomaly): void {
    if (anom.purged || !anom.type.isTrap) return;
    anom.purged = true;
    anom.root.setEnabled(false);
    this.ctx.sound.sfx.playUiClick();
    this.ctx.events.emit("hud:toast", { text: "Mirage de L'Écho dissipé proprement !", tone: "ok" });
  }

  /** Étourdissement / dissipation des pièges de L'Écho dans le rayon du Flash. */
  handleFlash(pos: Vector3, range: number): void {
    for (const a of this.list) {
      if (a.purged || !a.type.isTrap) continue;
      if (a.pos.subtract(pos).length() <= range) {
        this.dispelTrap(a);
      }
    }
  }

  get allRequiredPurged(): boolean {
    return this.purgedCount >= this.totalRequired;
  }

  get purgeRatio(): number {
    return this.totalRequired > 0 ? this.purgedCount / this.totalRequired : 0;
  }

  update(dt: number): void {
    this.time += dt;
    this.rippleTick += dt;
    const playerPos = this.ctx.player.position;
    const lookDir = this.ctx.player.rig.getForwardVector();
    const playerRoom = this.ctx.world.grid.roomAtWorld(playerPos.x, playerPos.z);

    let inWhiteSilence = false;

    for (const a of this.list) {
      if (a.purged) continue;
      const t = this.time + a.phase;

      if (a.type.id === "floating_tiles") {
        a.subParts.forEach((p, idx) => {
          p.position.y = a.floorRel + 0.95 + (idx % 3) * 0.28 + Math.sin(t * 2.1 + idx) * 0.14;
          p.rotation.y += dt * (0.4 + idx * 0.1);
        });
      } else if (a.type.id === "reverse_clock" && a.subParts[0]) {
        a.subParts[0].rotation.z += dt * (2.6 + Math.sin(t) * 1.2);
      } else if (a.type.id === "upward_drops") {
        a.subParts.forEach((p, idx) => {
          p.position.y += dt * (0.9 + (idx % 3) * 0.25);
          if (p.position.y > a.ceilRel - 0.15) p.position.y = a.floorRel + 0.15;
        });
      } else if (a.type.id === "boiling_basin" || a.type.id === "impossible_drain") {
        if (this.rippleTick > 0.75) {
          WaterGlobals.addRipple(a.pos.x, a.pos.z, 0.9);
        }
        a.subParts.forEach((p, idx) => {
          if (idx === 0) p.rotation.y += dt * 1.4;
          else p.position.y = a.surfaceRel + 0.08 + Math.abs(Math.sin(t * 4.5 + idx)) * 0.35;
        });
      } else if (a.type.id === "stalking_buoy") {
        const toAnom = a.pos.subtract(playerPos);
        const dist = toAnom.length();
        const dot = dist > 0.1 ? Vector3.Dot(toAnom.scale(1 / dist), lookDir) : 1;
        // Se rapproche lentement UNIQUEMENT si le joueur lui tourne le dos
        if (dot < 0.15 && dist > 2.4 && dist < 14) {
          const step = playerPos.subtract(a.pos).normalize().scale(dt * 1.35);
          a.pos.x += step.x;
          a.pos.z += step.z;
          a.root.position.x = a.pos.x;
          a.root.position.z = a.pos.z;
        }
      } else if (a.type.id === "heartbeat_neon" && a.subParts[0]) {
        const beat = Math.pow(Math.max(0, Math.sin(t * 3.8)), 6) + Math.pow(Math.max(0, Math.sin(t * 3.8 - 0.55)), 8);
        a.subParts[0].scaling.setAll(0.9 + beat * 0.25);
      } else if (a.type.id === "sos_spotlight" && a.subParts[0]) {
        const sos = Math.sin(t * 6.5) > 0.2 ? 1.1 : 0.2;
        a.subParts[0].scaling.setAll(sos);
      } else if (a.type.id === "white_silence") {
        if (playerRoom && playerRoom.id === a.roomId) {
          inWhiteSilence = true;
        }
        if (a.subParts[0]) a.subParts[0].rotation.y += dt * 0.7;
      } else if (a.type.id === "anomaly_zero") {
        if (a.subParts[0]) a.subParts[0].rotation.y += dt * 0.4;
        if (a.subParts[1]) {
          a.subParts[1].rotation.x += dt * 1.2;
          a.subParts[1].rotation.y -= dt * 0.8;
        }
      } else if (a.type.isTrap) {
        // Dissipation d'un piège de L'Écho : proche (<7m), lampe éteinte et regard détourné 2s
        const toTrap = a.pos.subtract(playerPos);
        const dist = toTrap.length();
        const dot = dist > 0.1 ? Vector3.Dot(toTrap.scale(1 / dist), lookDir) : 1;
        if (dist < 7.5 && !this.ctx.player.camcorder.lightOn && dot < 0.25) {
          a.dispelTimer += dt;
          if (a.dispelTimer >= 2.0) {
            this.dispelTrap(a);
          }
        } else {
          a.dispelTimer = Math.max(0, a.dispelTimer - dt * 0.5);
        }
      }
    }

    if (this.rippleTick > 0.75) this.rippleTick = 0;
    this.ctx.sound.engine.setWhiteSilence(inWhiteSilence ? 1 : 0);
  }
}
