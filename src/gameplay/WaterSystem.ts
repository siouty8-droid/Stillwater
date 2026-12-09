import type { WaterSample } from "../player/Player";
import { BakeGlobals } from "../render/BakedLightPlugin";
import type { WaterPlaneEntry, World } from "../world/World";

/**
 * Gère le niveau dynamique des bassins :
 * - vidange progressive par les Pompes (PumpSystem) ;
 * - montée brutale (+1.4m) lors de La Déferlante (Strate III ou modificateur Crue) ;
 * - vidange complète lors du Drainage Total (Fin 3) ;
 * - échantillonnage précis pour le joueur (vitesse, nage, apnée) et Le Sillage.
 */
export class WaterSystem {
  private planesByRoom = new Map<string, WaterPlaneEntry>();
  private surgeOffset = 0;
  private targetSurgeOffset = 0;
  private baseBoost = 0;
  drainedCount = 0;

  constructor(
    private readonly world: World,
    floodModifier: boolean,
  ) {
    this.baseBoost = floodModifier ? 0.35 : 0;
    for (const wp of world.waterPlanes) {
      wp.baseY += this.baseBoost;
      wp.currentY = wp.baseY;
      wp.mesh.position.y = wp.currentY;
      this.planesByRoom.set(wp.roomId, wp);
    }
  }

  setSurgeOffset(meters: number): void {
    this.targetSurgeOffset = meters;
  }

  drainRoom(roomId: string): boolean {
    const wp = this.planesByRoom.get(roomId);
    if (!wp || wp.drained) return false;
    wp.drained = true;
    this.drainedCount++;
    return true;
  }

  drainAll(): void {
    for (const wp of this.planesByRoom.values()) {
      if (!wp.drained) {
        wp.drained = true;
        this.drainedCount++;
      }
    }
  }

  get allDrained(): boolean {
    if (this.planesByRoom.size === 0) return false;
    for (const wp of this.planesByRoom.values()) {
      if (!wp.drained) return false;
    }
    return true;
  }

  update(dt: number): void {
    this.surgeOffset += (this.targetSurgeOffset - this.surgeOffset) * Math.min(1, dt * 1.4);
    let maxSurface = -10;

    for (const wp of this.planesByRoom.values()) {
      const targetY = wp.drained ? wp.floorY - 0.35 : wp.baseY + this.surgeOffset;
      wp.currentY += (targetY - wp.currentY) * Math.min(1, dt * 0.45);
      wp.mesh.position.y = wp.currentY;
      wp.mesh.setEnabled(wp.currentY > wp.floorY - 0.12);
      if (wp.currentY > maxSurface && wp.mesh.isEnabled()) {
        maxSurface = wp.currentY;
      }
    }
    BakeGlobals.waterLevel = maxSurface;
  }

  sampleAt(x: number, feetY: number, z: number): WaterSample {
    const room = this.world.grid.roomAtWorld(x, z);
    if (!room) return { inWater: false, depth: 0, surfaceY: -10 };
    const wp = this.planesByRoom.get(room.id);
    if (!wp || !wp.mesh.isEnabled()) return { inWater: false, depth: 0, surfaceY: -10 };
    const depth = wp.currentY - feetY;
    return {
      inWater: depth > 0.06,
      depth: Math.max(0, depth),
      surfaceY: wp.currentY,
    };
  }
}
