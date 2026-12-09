import { Storage } from "./Storage";

export type ActionId =
  | "forward"
  | "backward"
  | "left"
  | "right"
  | "sprint"
  | "crouch"
  | "jump"
  | "interact"
  | "flashlight"
  | "camcorder"
  | "flash"
  | "lookBehind"
  | "journal"
  | "restart"
  | "skip"
  | "pause";

export type KeyPair = [string, string];
export type BindingMap = Record<ActionId, KeyPair>;

export interface ActionMeta {
  id: ActionId;
  label: string;
}

export const ACTION_LIST: readonly ActionMeta[] = [
  { id: "forward", label: "Avancer" },
  { id: "backward", label: "Reculer" },
  { id: "left", label: "Gauche" },
  { id: "right", label: "Droite" },
  { id: "sprint", label: "Courir" },
  { id: "crouch", label: "Accroupir / Plonger" },
  { id: "jump", label: "Sauter / Remonter" },
  { id: "interact", label: "Interagir / Purger" },
  { id: "flashlight", label: "Lampe-Caméra" },
  { id: "camcorder", label: "Viseur VHS / EMF" },
  { id: "flash", label: "Surcharge Flash" },
  { id: "lookBehind", label: "Regarder derrière" },
  { id: "journal", label: "Carnet / Codex" },
  { id: "restart", label: "Relancer (maintenir)" },
  { id: "skip", label: "Passer cinématique" },
  { id: "pause", label: "Pause" },
];

/** Touches physiques KeyboardEvent.code (indépendant AZERTY/QWERTY). */
export const DEFAULT_BINDINGS: BindingMap = {
  forward: ["KeyW", "ArrowUp"],
  backward: ["KeyS", "ArrowDown"],
  left: ["KeyA", "ArrowLeft"],
  right: ["KeyD", "ArrowRight"],
  sprint: ["ShiftLeft", "ShiftRight"],
  crouch: ["ControlLeft", "KeyC"],
  jump: ["Space", ""],
  interact: ["KeyE", "Mouse0"],
  flashlight: ["KeyF", ""],
  camcorder: ["Mouse2", "KeyV"],
  flash: ["KeyQ", ""],
  lookBehind: ["KeyB", "AltLeft"],
  journal: ["Tab", "KeyJ"],
  restart: ["KeyR", ""],
  skip: ["Space", "Enter"],
  pause: ["Escape", "KeyP"],
};

/** Affichage lisible en tenant compte d'un clavier AZERTY français par défaut. */
const AZERTY_LABELS: Record<string, string> = {
  KeyW: "Z",
  KeyA: "Q",
  KeyQ: "A",
  KeyZ: "W",
  KeyM: ",",
  Semicolon: "M",
  Mouse0: "Clic G",
  Mouse2: "Clic D",
  ShiftLeft: "Maj G",
  ShiftRight: "Maj D",
  ControlLeft: "Ctrl G",
  ControlRight: "Ctrl D",
  AltLeft: "Alt",
  Space: "Espace",
  Enter: "Entrée",
  Escape: "Échap",
  Tab: "Tab",
  ArrowUp: "↑",
  ArrowDown: "↓",
  ArrowLeft: "←",
  ArrowRight: "→",
};

const QWERTY_LABELS: Record<string, string> = {
  Mouse0: "LMB",
  Mouse2: "RMB",
  ShiftLeft: "LShift",
  ShiftRight: "RShift",
  ControlLeft: "LCtrl",
  ControlRight: "RCtrl",
  AltLeft: "Alt",
  Space: "Space",
  Enter: "Enter",
  Escape: "Esc",
  Tab: "Tab",
  ArrowUp: "↑",
  ArrowDown: "↓",
  ArrowLeft: "←",
  ArrowRight: "→",
};

export function formatKeyCode(code: string, layout: "azerty" | "qwerty" = "azerty"): string {
  if (!code) return "—";
  const map = layout === "azerty" ? AZERTY_LABELS : QWERTY_LABELS;
  if (map[code]) return map[code]!;
  if (code.startsWith("Key")) return code.slice(3);
  if (code.startsWith("Digit")) return code.slice(5);
  return code;
}

export class KeyBindings {
  private bindings: BindingMap;

  constructor() {
    const saved = Storage.get<Partial<BindingMap>>("keybindings", {});
    this.bindings = { ...DEFAULT_BINDINGS };
    for (const meta of ACTION_LIST) {
      const pair = saved[meta.id];
      if (Array.isArray(pair) && pair.length === 2) {
        this.bindings[meta.id] = [String(pair[0] ?? ""), String(pair[1] ?? "")];
      } else {
        this.bindings[meta.id] = [...DEFAULT_BINDINGS[meta.id]];
      }
    }
  }

  get(action: ActionId): KeyPair {
    return this.bindings[action];
  }

  set(action: ActionId, slot: 0 | 1, code: string): void {
    const cur: KeyPair = [...this.bindings[action]];
    cur[slot] = code;
    this.bindings[action] = cur;
    this.save();
  }

  reset(): void {
    for (const meta of ACTION_LIST) {
      this.bindings[meta.id] = [...DEFAULT_BINDINGS[meta.id]];
    }
    this.save();
  }

  matches(action: ActionId, code: string): boolean {
    const pair = this.bindings[action];
    return (pair[0] !== "" && pair[0] === code) || (pair[1] !== "" && pair[1] === code);
  }

  primaryLabel(action: ActionId, layout: "azerty" | "qwerty"): string {
    const pair = this.bindings[action];
    return formatKeyCode(pair[0] || pair[1], layout);
  }

  private save(): void {
    Storage.set("keybindings", this.bindings);
  }
}
