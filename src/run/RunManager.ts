import type { DifficultyId, StratumId } from "../config";
import type { EndingId, EventBus } from "../core/Events";
import type { GhostSample } from "../render/GhostRunner";
import type { AchievementsStore } from "./Achievements";
import type { CodexStore } from "./Codex";
import { buildDeathRecap, type DeathRecapData } from "./DeathRecap";
import { ENDINGS, type EndingsTracker } from "./Endings";
import type { GhostStore } from "./Ghosts";
import { computeGrade, type GradeRank } from "./Grades";
import type { RunHistory } from "./History";
import { modifiersXpMultiplier } from "./Modifiers";
import type { ProgressionStore } from "./Progression";
import type { RecordsStore, SplitRecord } from "./Records";
import { RunLog } from "./RunLog";
import { RunTimer } from "./RunTimer";
import type { SeedBoard } from "./SeedBoard";

export interface RunSummary {
  won: boolean;
  stratum: StratumId;
  difficulty: DifficultyId;
  seed: string;
  ending: EndingId | null;
  timeSec: number;
  rank: GradeRank;
  score: number;
  xpEarned: number;
  isNewPb: boolean;
  falsePositives: number;
  echoHacks: number;
  spottedCount: number;
  purgedCount: number;
  totalRequired: number;
  splits: SplitRecord[];
  deathRecap: DeathRecapData | null;
}

export class RunManager {
  readonly timer = new RunTimer();
  readonly log = new RunLog();
  readonly splits: SplitRecord[] = [];
  readonly ghostSamples: GhostSample[] = [];
  private ghostAccum = 0;

  stratum: StratumId = "poolrooms";
  difficulty: DifficultyId = "normal";
  seed = "";
  modifiers: string[] = [];
  falsePositives = 0;
  echoHacks = 0;
  spottedCount = 0;
  purgedCount = 0;
  totalRequired = 6;
  active = false;
  private apneaAwarded = false;
  private unsubs: Array<() => void> = [];

  constructor(
    private readonly events: EventBus,
    private readonly achievements: AchievementsStore,
    private readonly endings: EndingsTracker,
    private readonly progression: ProgressionStore,
    private readonly records: RecordsStore,
    private readonly ghosts: GhostStore,
    private readonly history: RunHistory,
    private readonly seedBoard: SeedBoard,
    private readonly codex: CodexStore,
  ) {}

  beginRun(
    stratum: StratumId,
    difficulty: DifficultyId,
    seed: string,
    modifiers: string[],
    limitSec: number,
    totalRequired: number,
  ): void {
    this.cleanupListeners();
    this.stratum = stratum;
    this.difficulty = difficulty;
    this.seed = seed;
    this.modifiers = [...modifiers];
    this.totalRequired = totalRequired;
    this.falsePositives = 0;
    this.echoHacks = 0;
    this.spottedCount = 0;
    this.purgedCount = 0;
    this.apneaAwarded = false;
    this.splits.length = 0;
    this.ghostSamples.length = 0;
    this.ghostAccum = 0;
    this.log.clear();
    this.timer.reset(limitSec);
    this.active = true;

    this.progression.data.totalRuns++;
    this.progression.save();

    this.unsubs.push(
      this.events.on("anomaly:discovered", ({ typeId }) => {
        this.codex.markDiscovered(typeId);
      }),
      this.events.on("anomaly:purged", ({ typeId, isZero, purgedCount }) => {
        this.codex.markPurged(typeId);
        if (!isZero) this.purgedCount = purgedCount;
        this.progression.data.totalPurged++;
        this.progression.addXp(55);
        this.achievements.unlock("first_purge");
        if (this.progression.data.totalPurged >= 50) {
          this.achievements.unlock("purge_50");
        }
        this.log.add(this.timer.elapsed, `Anomalie purgée : ${typeId}`);
      }),
      this.events.on("anomaly:falsePositive", ({ count }) => {
        this.falsePositives = count;
        this.log.add(this.timer.elapsed, `Faux positif #${count}`);
      }),
      this.events.on("entity:echoHack", ({ count }) => {
        this.echoHacks = count;
      }),
      this.events.on("entity:spottedPlayer", () => {
        this.spottedCount++;
      }),
      this.events.on("entity:chaseEscaped", () => {
        this.progression.data.totalChasesEscaped++;
        this.progression.save();
        if (this.progression.data.totalChasesEscaped >= 3) {
          this.achievements.unlock("chase_3");
        }
      }),
      this.events.on("entity:stunned", () => {
        this.progression.data.totalFlashStuns++;
        this.progression.save();
        this.achievements.unlock("flash_stun");
      }),
      this.events.on("pump:activated", () => {
        this.achievements.unlock("pump_operator");
      }),
      this.events.on("breaker:restored", () => {
        this.achievements.unlock("breaker_fix");
      }),
      this.events.on("tape:collected", () => {
        this.achievements.unlock("tape_collector");
      }),
      this.events.on("split:recorded", ({ label }) => {
        this.splits.push({ label, timeSec: this.timer.elapsed });
      }),
      this.events.on("easter:triggered", ({ id }) => {
        const map = {
          duck37: "easter_duck",
          door404: "easter_door404",
          radio1047: "easter_radio",
          dreamSeed: "easter_dream",
          delayedMirror: "easter_mirror",
          lifeguardZen: "easter_zen",
        } as const;
        this.achievements.unlock(map[id]);
      }),
    );
  }

  recordFrame(dt: number, px: number, py: number, pz: number, yaw: number, submerged: boolean, allDrained: boolean): void {
    if (!this.active || !this.timer.running) return;
    if (submerged) {
      this.progression.data.totalSubmergedSec += dt;
      if (!this.apneaAwarded && this.progression.data.totalSubmergedSec >= 30) {
        this.apneaAwarded = true;
        this.progression.save();
        this.achievements.unlock("apnea_30");
      }
    }
    if (allDrained) {
      this.achievements.unlock("drain_all");
    }
    this.ghostAccum += dt;
    if (this.ghostAccum >= 0.12) {
      this.ghostAccum = 0;
      this.ghostSamples.push({ t: this.timer.elapsed, x: px, y: py, z: pz, yaw });
    }
  }

  finishWin(ending: EndingId, diffXpMul: number): RunSummary {
    this.active = false;
    this.timer.stop();
    this.cleanupListeners();

    const timeSec = this.timer.elapsed;
    this.splits.push({ label: ENDINGS[ending].subtitle, timeSec });
    const { rank, score } = computeGrade({
      won: true,
      timeSec,
      falsePositives: this.falsePositives,
      echoHacks: this.echoHacks,
      spottedCount: this.spottedCount,
      difficulty: this.difficulty,
      ending,
      modifierCount: this.modifiers.length,
    });

    this.endings.record(ending);
    const { isNewPb, beatExistingPb } = this.records.record(
      this.stratum,
      this.difficulty,
      timeSec,
      rank,
      this.seed,
      ending,
      this.splits,
    );
    this.ghosts.saveIfBetter(this.stratum, this.difficulty, timeSec, this.seed, this.ghostSamples);
    this.seedBoard.record({
      seed: this.seed,
      stratum: this.stratum,
      difficulty: this.difficulty,
      timeSec,
      rank,
      ending,
    });

    const xpEarned = Math.round(
      (ENDINGS[ending].xpReward + this.purgedCount * 40) * diffXpMul * modifiersXpMultiplier(this.modifiers),
    );
    this.progression.data.totalWins++;
    this.progression.addXp(xpEarned);

    // Déblocage instantané des badges de victoire
    this.achievements.unlock("first_extract");
    this.achievements.unlock(`ending_${ending}`);
    if (this.endings.allUnlocked) this.achievements.unlock("all_5_endings");
    if (this.falsePositives === 0) this.achievements.unlock("zero_false_pos");
    if (this.spottedCount === 0) this.achievements.unlock("ghost_stealth");
    if (beatExistingPb) this.achievements.unlock("beat_pb");
    if (rank === "Z") this.achievements.unlock("rank_z");
    if (timeSec < 180) this.achievements.unlock("sub_3min");
    if (this.difficulty === "hard" || this.difficulty === "nightmare") this.achievements.unlock("hard_clear");
    if (this.difficulty === "nightmare") this.achievements.unlock("nightmare_clear");
    if (this.modifiers.includes("blackout")) this.achievements.unlock("mod_blackout");
    if (this.modifiers.includes("flood")) this.achievements.unlock("mod_flood");
    if (this.modifiers.includes("doubleThreat") || this.modifiers.includes("nakedEye")) {
      this.achievements.unlock("mod_double_naked");
    }

    this.history.add({
      timestamp: Date.now(),
      stratum: this.stratum,
      difficulty: this.difficulty,
      seed: this.seed,
      won: true,
      ending,
      timeSec,
      rank,
      falsePositives: this.falsePositives,
      purgedCount: this.purgedCount,
      modifiers: this.modifiers,
    });

    return {
      won: true,
      stratum: this.stratum,
      difficulty: this.difficulty,
      seed: this.seed,
      ending,
      timeSec,
      rank,
      score,
      xpEarned,
      isNewPb,
      falsePositives: this.falsePositives,
      echoHacks: this.echoHacks,
      spottedCount: this.spottedCount,
      purgedCount: this.purgedCount,
      totalRequired: this.totalRequired,
      splits: [...this.splits],
      deathRecap: null,
    };
  }

  finishLoss(killer: string, reason: string): RunSummary {
    this.active = false;
    this.timer.stop();
    this.cleanupListeners();

    const xpEarned = Math.round(40 + this.purgedCount * 25);
    this.progression.addXp(xpEarned);

    this.history.add({
      timestamp: Date.now(),
      stratum: this.stratum,
      difficulty: this.difficulty,
      seed: this.seed,
      won: false,
      ending: null,
      timeSec: this.timer.elapsed,
      rank: "F",
      falsePositives: this.falsePositives,
      purgedCount: this.purgedCount,
      modifiers: this.modifiers,
    });

    return {
      won: false,
      stratum: this.stratum,
      difficulty: this.difficulty,
      seed: this.seed,
      ending: null,
      timeSec: this.timer.elapsed,
      rank: "F",
      score: 0,
      xpEarned,
      isNewPb: false,
      falsePositives: this.falsePositives,
      echoHacks: this.echoHacks,
      spottedCount: this.spottedCount,
      purgedCount: this.purgedCount,
      totalRequired: this.totalRequired,
      splits: [...this.splits],
      deathRecap: buildDeathRecap(killer, reason),
    };
  }

  cleanupListeners(): void {
    for (const u of this.unsubs) u();
    this.unsubs.length = 0;
  }
}
