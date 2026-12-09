import type { DifficultyId } from "../config";
import type { EndingId } from "../core/Events";

export type GradeRank = "Z" | "S" | "A" | "B" | "C" | "D" | "E" | "F";

export interface GradeInput {
  won: boolean;
  timeSec: number;
  falsePositives: number;
  echoHacks: number;
  spottedCount: number;
  difficulty: DifficultyId;
  ending: EndingId | null;
  modifierCount: number;
}

export function computeGrade(inp: GradeInput): { rank: GradeRank; score: number } {
  if (!inp.won) return { rank: "F", score: 0 };

  let score = 1000;
  // Bonus temps (sub-3:00 très valorisé)
  if (inp.timeSec <= 150) score += 320;
  else if (inp.timeSec <= 180) score += 240;
  else if (inp.timeSec <= 270) score += 140;
  else if (inp.timeSec > 450) score -= Math.round((inp.timeSec - 450) * 1.4);

  // Précision & discrétion
  if (inp.falsePositives === 0) score += 180;
  else score -= inp.falsePositives * 160;

  if (inp.echoHacks === 0) score += 80;
  else score -= inp.echoHacks * 110;

  if (inp.spottedCount === 0) score += 160;
  else score -= inp.spottedCount * 35;

  // Difficulté, fin et modificateurs
  const diffBonus: Record<DifficultyId, number> = { easy: -80, normal: 0, hard: 140, nightmare: 260 };
  score += diffBonus[inp.difficulty];
  if (inp.ending === "erasure") score += 240;
  else if (inp.ending === "abyss" || inp.ending === "drainage") score += 120;
  else if (inp.ending === "breach") score -= 120;
  score += inp.modifierCount * 90;

  let rank: GradeRank = "E";
  if (score >= 1520 && inp.falsePositives === 0) rank = "Z";
  else if (score >= 1300) rank = "S";
  else if (score >= 1100) rank = "A";
  else if (score >= 920) rank = "B";
  else if (score >= 760) rank = "C";
  else if (score >= 600) rank = "D";

  return { rank, score: Math.max(0, Math.round(score)) };
}
