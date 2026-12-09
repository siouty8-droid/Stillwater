import type { Scene } from "@babylonjs/core/scene";
import type { DifficultyProfile, StratumId } from "../config";
import type { EventBus } from "../core/Events";
import type { Rng } from "../core/Rng";
import type { SoundDirector } from "../audio/SoundDirector";
import type { Player } from "../player/Player";
import type { LightAnimator } from "../render/LightAnimator";
import type { PostFx } from "../render/PostFx";
import type { World } from "../world/World";

export interface ActiveModifiers {
  blackout: boolean;
  flood: boolean;
  nakedEye: boolean;
  doubleThreat: boolean;
  lowBattery: boolean;
  expressTimer: boolean;
}

export interface GameplayContext {
  scene: Scene;
  world: World;
  player: Player;
  events: EventBus;
  sound: SoundDirector;
  postFx: PostFx;
  lightAnimator: LightAnimator;
  rng: Rng;
  stratum: StratumId;
  seed: string;
  dreamSeed: boolean;
  difficulty: DifficultyProfile;
  modifiers: ActiveModifiers;
  /** Code à 4 chiffres généré pour cette seed (Fin 5 — Effacement). */
  resetCode: [number, number, number, number];
}
