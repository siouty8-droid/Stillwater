export type DifficultyId = "easy" | "normal" | "hard" | "nightmare";
export type StratumId = "poolrooms" | "annexe" | "reservoir";

export interface DifficultyProfile {
  id: DifficultyId;
  label: string;
  anomalies: number;
  timeLimit: number;
  criticalAt: number;
  entitySpeedMul: number;
  hearingMul: number;
  flashCooldown: number;
  batteryDrainMul: number;
  xpMul: number;
  echoTrapCount: number;
}

export const DIFFICULTIES: Record<DifficultyId, DifficultyProfile> = {
  easy: {
    id: "easy",
    label: "Facile",
    anomalies: 5,
    timeLimit: 600,
    criticalAt: 480,
    entitySpeedMul: 0.84,
    hearingMul: 0.85,
    flashCooldown: 28,
    batteryDrainMul: 0.75,
    xpMul: 0.85,
    echoTrapCount: 1,
  },
  normal: {
    id: "normal",
    label: "Normal",
    anomalies: 6,
    timeLimit: 600,
    criticalAt: 480,
    entitySpeedMul: 1.0,
    hearingMul: 1.0,
    flashCooldown: 35,
    batteryDrainMul: 1.0,
    xpMul: 1.0,
    echoTrapCount: 2,
  },
  hard: {
    id: "hard",
    label: "Difficile",
    anomalies: 7,
    timeLimit: 600,
    criticalAt: 480,
    entitySpeedMul: 1.15,
    hearingMul: 1.2,
    flashCooldown: 40,
    batteryDrainMul: 1.25,
    xpMul: 1.4,
    echoTrapCount: 3,
  },
  nightmare: {
    id: "nightmare",
    label: "Cauchemar",
    anomalies: 8,
    timeLimit: 600,
    criticalAt: 450,
    entitySpeedMul: 1.28,
    hearingMul: 1.38,
    flashCooldown: 45,
    batteryDrainMul: 1.5,
    xpMul: 1.85,
    echoTrapCount: 4,
  },
};

export const CONFIG = {
  gameName: "STILLWATER",
  version: "1.0.0",
  cellSize: 4.0,
  wallHeight: 3.6,
  player: {
    radius: 0.34,
    height: 1.75,
    eyeHeight: 1.62,
    crouchHeight: 1.02,
    crouchEyeHeight: 0.88,
    walkSpeed: 4.35,
    sprintSpeed: 6.75,
    crouchSpeed: 2.35,
    waterWalkMul: 0.62,
    waterSprintMul: 0.56,
    swimSpeed: 3.4,
    gravity: 22.0,
    jumpSpeed: 6.4,
    stepHeight: 0.45,
    maxStamina: 100,
    staminaDrain: 24,
    staminaRegen: 17,
    maxBreath: 18,
    breathRegen: 4.5,
  },
  camcorder: {
    purgeDuration: 1.4,
    scanRange: 10.5,
    interactRange: 3.2,
    flashRange: 13.5,
    flashStunDuration: 3.0,
    falsePositiveBatteryPenalty: 25,
    falsePositiveJamDuration: 3.0,
    falsePositiveNoiseRadius: 34,
    lightDrainPerSec: 1.6,
    batteryRechargePerSec: 28,
  },
  input: {
    restartHold: 0.5,
    skipHold: 0.65,
  },
  render: {
    baseFovDeg: 82,
    vhsFovDeg: 68,
    sprintFovBonusDeg: 6,
    minDynamicScale: 0.72,
    maxDynamicScale: 1.0,
    targetFps: 58,
  },
  gameplay: {
    elevatorAlarmDuration: 15,
    pumpDuration: 15,
    pumpNoiseRadius: 32,
    undertowInterval: 90,
    undertowWarning: 6,
    undertowDuration: 25,
    undertowRise: 1.4,
    duckNoiseRadius: 35,
    lifeguardZenSeconds: 15,
  },
} as const;
