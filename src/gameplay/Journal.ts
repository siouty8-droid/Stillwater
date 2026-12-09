import { ARCHITECT_TAPES } from "./data/tapes";
import type { AnomaliesSystem } from "./Anomalies";
import type { AnomalyScanner } from "./AnomalyScanner";
import type { ExitsSystem } from "./Exits";
import type { Inventory } from "./Inventory";
import type { ValvesSystem } from "./Valves";

export interface JournalSnapshot {
  stability: string;
  falsePositives: number;
  echoHacks: number;
  hasValveKey: boolean;
  valvesOpened: number;
  anomalyZeroPurged: boolean;
  coreResetArmed: boolean;
  codeFormatted: string;
  tapes: Array<{ index: number; collected: boolean; title: string; transcript: string }>;
  activeAnomalies: Array<{ name: string; family: string; purged: boolean; discovered: boolean }>;
}

export class Journal {
  buildSnapshot(
    anomalies: AnomaliesSystem,
    scanner: AnomalyScanner,
    inventory: Inventory,
    valves: ValvesSystem,
    exits: ExitsSystem,
  ): JournalSnapshot {
    return {
      stability: `${anomalies.purgedCount} / ${anomalies.totalRequired}`,
      falsePositives: scanner.state.falsePositives,
      echoHacks: exits.echoHackCount,
      hasValveKey: inventory.hasValveKey,
      valvesOpened: valves.openedCount,
      anomalyZeroPurged: anomalies.anomalyZeroPurged,
      coreResetArmed: exits.coreResetArmed,
      codeFormatted: inventory.formattedCode,
      tapes: ARCHITECT_TAPES.map((t) => ({
        index: t.index,
        collected: inventory.tapesCollected.has(t.index),
        title: t.title,
        transcript: inventory.tapesCollected.has(t.index) ? t.transcript : "Bande non encore récupérée dans cette Strate.",
      })),
      activeAnomalies: anomalies.list
        .filter((a) => !a.type.isTrap && !a.type.isZero)
        .map((a) => ({
          name: a.discovered || a.purged ? a.type.name : "Anomalie non scannée",
          family: a.type.familyLabel,
          purged: a.purged,
          discovered: a.discovered,
        })),
    };
  }
}
