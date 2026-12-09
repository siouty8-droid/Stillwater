import type { Vector3 } from "@babylonjs/core/Maths/math.vector";

export interface NoiseEventPayload {
  pos: Vector3;
  radius: number;
  kind:
    | "footstep"
    | "splash"
    | "sprint"
    | "pump"
    | "falsePositive"
    | "duck"
    | "door"
    | "alarm"
    | "flash"
    | "radio"
    | "valve";
  priority: number;
}

export interface BadgeUnlockPayload {
  id: string;
  title: string;
  description: string;
  rarity: "common" | "rare" | "epic" | "secret";
  xp: number;
}

export type EndingId = "protocol" | "breach" | "drainage" | "abyss" | "erasure";

export interface EventMap {
  "noise:emit": NoiseEventPayload;
  "anomaly:purged": { id: string; typeId: string; family: string; isZero: boolean; purgedCount: number; totalCount: number };
  "anomaly:falsePositive": { count: number };
  "anomaly:echoTrap": { pos: Vector3 };
  "anomaly:discovered": { typeId: string };
  "pump:activated": { pumpId: string; zoneId: string };
  "valve:opened": { valveId: string; openedCount: number; totalCount: number };
  "breaker:restored": { breakerId: string; zoneId: string };
  "tape:collected": { tapeIndex: number; totalCollected: number };
  "code:digitFound": { index: number; digit: number; source: string };
  "entity:spottedPlayer": { entityId: string };
  "entity:chaseStarted": { entityId: string };
  "entity:chaseEscaped": { entityId: string };
  "entity:stunned": { entityId: string };
  "entity:echoHack": { count: number };
  "player:killed": { killer: string; reason: string };
  "player:submerged": { submerged: boolean };
  "player:flash": { pos: Vector3 };
  "undertow:warning": { remaining: number };
  "undertow:surge": { active: boolean };
  "exit:triggered": { ending: EndingId };
  "elevator:alarm": { remaining: number };
  "easter:triggered": { id: "duck37" | "door404" | "radio1047" | "dreamSeed" | "delayedMirror" | "lifeguardZen" };
  "badge:unlocked": BadgeUnlockPayload;
  "split:recorded": { label: string; timeSec: number };
  "hud:toast": { text: string; tone?: "info" | "warn" | "danger" | "ok" };
}

type Handler<T> = (payload: T) => void;

export class EventBus {
  private listeners = new Map<keyof EventMap, Set<Handler<never>>>();

  on<K extends keyof EventMap>(event: K, fn: Handler<EventMap[K]>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(fn as Handler<never>);
    return () => {
      set?.delete(fn as Handler<never>);
    };
  }

  emit<K extends keyof EventMap>(event: K, payload: EventMap[K]): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const fn of set) {
      (fn as Handler<EventMap[K]>)(payload);
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}
