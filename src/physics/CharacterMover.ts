import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CONFIG } from "../config";
import { CollisionMask } from "./Collider";
import type { CollisionWorld } from "./CollisionWorld";

export interface MoveResult {
  grounded: boolean;
  hitWall: boolean;
  ceilingHit: boolean;
}

/**
 * Déplacement cylindrique avec glissement sur les murs, montée de marches/rampes et gravité.
 */
export class CharacterMover {
  position: Vector3;
  velocity = Vector3.Zero();
  grounded = false;
  height: number = CONFIG.player.height;
  readonly radius: number = CONFIG.player.radius;

  constructor(start: Vector3) {
    this.position = start.clone();
  }

  teleport(pos: Vector3): void {
    this.position.copyFrom(pos);
    this.velocity.setAll(0);
    this.grounded = true;
  }

  canStandUp(world: CollisionWorld, targetHeight: number): boolean {
    const mask = CollisionMask.WORLD | CollisionMask.DOOR | CollisionMask.PROP;
    const cands = world.queryArea(
      this.position.x - this.radius,
      this.position.z - this.radius,
      this.position.x + this.radius,
      this.position.z + this.radius,
      mask,
    );
    const foot = this.position.y + 0.1;
    const head = this.position.y + targetHeight;
    for (const c of cands) {
      if (c.kind !== "box") continue;
      if (c.maxY <= foot || c.minY >= head) continue;
      const cx = Math.max(c.minX, Math.min(this.position.x, c.maxX));
      const cz = Math.max(c.minZ, Math.min(this.position.z, c.maxZ));
      const dx = this.position.x - cx;
      const dz = this.position.z - cz;
      if (dx * dx + dz * dz < this.radius * this.radius) {
        return false;
      }
    }
    return true;
  }

  move(
    world: CollisionWorld,
    wishVx: number,
    wishVz: number,
    dt: number,
    noclip = false,
    buoyancy = false,
  ): MoveResult {
    const clampedDt = Math.min(dt, 0.05);
    if (noclip) {
      this.position.x += wishVx * clampedDt;
      this.position.z += wishVz * clampedDt;
      this.position.y += this.velocity.y * clampedDt;
      this.grounded = false;
      return { grounded: false, hitWall: false, ceilingHit: false };
    }

    const mask = CollisionMask.WORLD | CollisionMask.DOOR | CollisionMask.PROP | CollisionMask.PLAYER_ONLY;
    let hitWall = false;
    let ceilingHit = false;

    // Intégration horizontale avec sous-étapes si vitesse rapide
    const steps = Math.max(1, Math.ceil((Math.hypot(wishVx, wishVz) * clampedDt) / (this.radius * 0.6)));
    const subDt = clampedDt / steps;

    for (let s = 0; s < steps; s++) {
      this.position.x += wishVx * subDt;
      this.position.z += wishVz * subDt;

      // Résolution de pénétration cylindre vs boîtes
      for (let iter = 0; iter < 3; iter++) {
        const cands = world.queryArea(
          this.position.x - this.radius - 0.1,
          this.position.z - this.radius - 0.1,
          this.position.x + this.radius + 0.1,
          this.position.z + this.radius + 0.1,
          mask,
        );
        for (const c of cands) {
          if (c.kind !== "box") continue;
          // Ignorer le sol sur lequel on peut monter (stepHeight)
          if (c.maxY <= this.position.y + CONFIG.player.stepHeight) continue;
          if (c.minY >= this.position.y + this.height - 0.05) continue;

          const cx = Math.max(c.minX, Math.min(this.position.x, c.maxX));
          const cz = Math.max(c.minZ, Math.min(this.position.z, c.maxZ));
          const dx = this.position.x - cx;
          const dz = this.position.z - cz;
          const distSq = dx * dx + dz * dz;
          if (distSq < this.radius * this.radius) {
            hitWall = true;
            if (distSq > 1e-8) {
              const dist = Math.sqrt(distSq);
              const push = this.radius - dist;
              this.position.x += (dx / dist) * push;
              this.position.z += (dz / dist) * push;
            } else {
              // Centre du cylindre à l'intérieur : pousser vers la face la plus proche
              const dMinX = Math.abs(this.position.x - c.minX);
              const dMaxX = Math.abs(c.maxX - this.position.x);
              const dMinZ = Math.abs(this.position.z - c.minZ);
              const dMaxZ = Math.abs(c.maxZ - this.position.z);
              const m = Math.min(dMinX, dMaxX, dMinZ, dMaxZ);
              if (m === dMinX) this.position.x = c.minX - this.radius;
              else if (m === dMaxX) this.position.x = c.maxX + this.radius;
              else if (m === dMinZ) this.position.z = c.minZ - this.radius;
              else this.position.z = c.maxZ + this.radius;
            }
          }
        }
      }
    }

    // Gravité & flottabilité
    const grav = buoyancy ? CONFIG.player.gravity * 0.22 : CONFIG.player.gravity;
    this.velocity.y -= grav * clampedDt;
    if (buoyancy && this.velocity.y < -2.2) {
      this.velocity.y = -2.2;
    }

    this.position.y += this.velocity.y * clampedDt;

    // Sol / rampes
    const groundY = world.sampleGroundY(this.position.x, this.position.z, this.position.y, this.radius * 0.85, mask);
    if (groundY > -900 && this.position.y <= groundY + 0.04 && this.velocity.y <= 0.1) {
      this.position.y = groundY;
      this.velocity.y = 0;
      this.grounded = true;
    } else if (groundY > -900 && this.grounded && groundY >= this.position.y - 0.4 && this.velocity.y <= 0) {
      // Snap descente douce sur rampe / marche
      this.position.y = groundY;
      this.velocity.y = 0;
      this.grounded = true;
    } else {
      this.grounded = false;
    }

    // Plafond
    const headCands = world.queryArea(
      this.position.x - this.radius,
      this.position.z - this.radius,
      this.position.x + this.radius,
      this.position.z + this.radius,
      mask,
    );
    for (const c of headCands) {
      if (c.kind !== "box") continue;
      if (
        this.position.x + this.radius <= c.minX ||
        this.position.x - this.radius >= c.maxX ||
        this.position.z + this.radius <= c.minZ ||
        this.position.z - this.radius >= c.maxZ
      ) {
        continue;
      }
      if (c.minY > this.position.y + 0.4 && c.minY < this.position.y + this.height) {
        this.position.y = c.minY - this.height;
        if (this.velocity.y > 0) this.velocity.y = 0;
        ceilingHit = true;
      }
    }

    return { grounded: this.grounded, hitWall, ceilingHit };
  }
}
