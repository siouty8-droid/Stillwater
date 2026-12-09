import type { ActionId, KeyBindings } from "./KeyBindings";

export class Input {
  private downCodes = new Set<string>();
  private pressedCodes = new Set<string>();
  private releasedCodes = new Set<string>();
  private lookDx = 0;
  private lookDy = 0;
  private locked = false;
  private canvas: HTMLCanvasElement;
  private bindings: KeyBindings;
  private onPointerLockChangeCb: ((locked: boolean) => void) | null = null;
  private suppressUntil = 0;

  constructor(canvas: HTMLCanvasElement, bindings: KeyBindings) {
    this.canvas = canvas;
    this.bindings = bindings;
    window.addEventListener("keydown", this.onKeyDown, { passive: false });
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("mousedown", this.onMouseDown);
    window.addEventListener("mouseup", this.onMouseUp);
    window.addEventListener("mousemove", this.onMouseMove);
    window.addEventListener("blur", this.onBlur);
    window.addEventListener("contextmenu", this.onContextMenu);
    document.addEventListener("pointerlockchange", this.onPointerLockChange);
  }

  dispose(): void {
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("mousedown", this.onMouseDown);
    window.removeEventListener("mouseup", this.onMouseUp);
    window.removeEventListener("mousemove", this.onMouseMove);
    window.removeEventListener("blur", this.onBlur);
    window.removeEventListener("contextmenu", this.onContextMenu);
    document.removeEventListener("pointerlockchange", this.onPointerLockChange);
  }

  setPointerLockHandler(cb: (locked: boolean) => void): void {
    this.onPointerLockChangeCb = cb;
  }

  get isPointerLocked(): boolean {
    return this.locked;
  }

  requestPointerLock(): void {
    try {
      const req = this.canvas.requestPointerLock as unknown as (opts?: { unadjustedMovement?: boolean }) => Promise<void> | void;
      const res = req.call(this.canvas, { unadjustedMovement: true });
      if (res && typeof (res as Promise<void>).catch === "function") {
        (res as Promise<void>).catch(() => {
          try {
            this.canvas.requestPointerLock();
          } catch {
            // noop
          }
        });
      }
    } catch {
      try {
        this.canvas.requestPointerLock();
      } catch {
        // noop
      }
    }
  }

  exitPointerLock(): void {
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
  }

  suppressInput(ms = 120): void {
    this.suppressUntil = performance.now() + ms;
    this.clearAll();
  }

  clearAll(): void {
    this.downCodes.clear();
    this.pressedCodes.clear();
    this.releasedCodes.clear();
    this.lookDx = 0;
    this.lookDy = 0;
  }

  beginFrame(): void {
    // Rien au début, consommé en fin de frame
  }

  endFrame(): void {
    this.pressedCodes.clear();
    this.releasedCodes.clear();
    this.lookDx = 0;
    this.lookDy = 0;
  }

  consumeLook(): { dx: number; dy: number } {
    const out = { dx: this.lookDx, dy: this.lookDy };
    this.lookDx = 0;
    this.lookDy = 0;
    return out;
  }

  isDown(action: ActionId): boolean {
    if (performance.now() < this.suppressUntil) return false;
    const [a, b] = this.bindings.get(action);
    return (a !== "" && this.downCodes.has(a)) || (b !== "" && this.downCodes.has(b));
  }

  wasPressed(action: ActionId): boolean {
    if (performance.now() < this.suppressUntil) return false;
    const [a, b] = this.bindings.get(action);
    return (a !== "" && this.pressedCodes.has(a)) || (b !== "" && this.pressedCodes.has(b));
  }

  wasReleased(action: ActionId): boolean {
    const [a, b] = this.bindings.get(action);
    return (a !== "" && this.releasedCodes.has(a)) || (b !== "" && this.releasedCodes.has(b));
  }

  isRawCodeDown(code: string): boolean {
    return this.downCodes.has(code);
  }

  wasRawCodePressed(code: string): boolean {
    return this.pressedCodes.has(code);
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    if (e.code === "Tab" || e.code === "Space" || e.code === "ArrowUp" || e.code === "ArrowDown") {
      if (this.locked) e.preventDefault();
    }
    if (!this.downCodes.has(e.code)) {
      this.pressedCodes.add(e.code);
    }
    this.downCodes.add(e.code);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    if (this.downCodes.has(e.code)) {
      this.releasedCodes.add(e.code);
    }
    this.downCodes.delete(e.code);
  };

  private onMouseDown = (e: MouseEvent): void => {
    if (!this.locked) return;
    const code = `Mouse${e.button}`;
    if (!this.downCodes.has(code)) {
      this.pressedCodes.add(code);
    }
    this.downCodes.add(code);
  };

  private onMouseUp = (e: MouseEvent): void => {
    const code = `Mouse${e.button}`;
    if (this.downCodes.has(code)) {
      this.releasedCodes.add(code);
    }
    this.downCodes.delete(code);
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (!this.locked) return;
    // Filtrer pics anormaux de mouvement souris sous certains OS
    const dx = Math.abs(e.movementX) > 250 ? 0 : e.movementX;
    const dy = Math.abs(e.movementY) > 250 ? 0 : e.movementY;
    this.lookDx += dx;
    this.lookDy += dy;
  };

  private onBlur = (): void => {
    this.clearAll();
  };

  private onContextMenu = (e: MouseEvent): void => {
    if (this.locked) e.preventDefault();
  };

  private onPointerLockChange = (): void => {
    this.locked = document.pointerLockElement === this.canvas;
    if (!this.locked) {
      this.downCodes.clear();
    }
    this.onPointerLockChangeCb?.(this.locked);
  };
}
