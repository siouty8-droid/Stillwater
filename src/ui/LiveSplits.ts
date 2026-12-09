import type { SplitRecord } from "../run/Records";
import { RunTimer } from "../run/RunTimer";

export class LiveSplits {
  readonly el: HTMLDivElement;
  private pbSplits: SplitRecord[] = [];
  private current: SplitRecord[] = [];
  private visible = true;

  constructor(parent: HTMLElement) {
    this.el = document.createElement("div");
    this.el.className = "live-splits hidden";
    parent.appendChild(this.el);
  }

  reset(pbSplits: SplitRecord[], visible: boolean): void {
    this.pbSplits = pbSplits;
    this.current = [];
    this.visible = visible;
    this.el.classList.toggle("hidden", !visible);
    this.render();
  }

  setVisible(v: boolean): void {
    this.visible = v;
    this.el.classList.toggle("hidden", !v);
  }

  addSplit(label: string, timeSec: number): void {
    this.current.push({ label, timeSec });
    this.render();
  }

  private render(): void {
    if (!this.visible) return;
    if (this.current.length === 0 && this.pbSplits.length === 0) {
      this.el.innerHTML = `<div class="split-head">LIVESPLITS</div><div class="split-row muted">En attente du 1er split…</div>`;
      return;
    }
    const rows = this.current.slice(-6).map((s, idx) => {
      const pb = this.pbSplits[idx];
      let deltaHtml = "";
      if (pb) {
        const diff = s.timeSec - pb.timeSec;
        const cls = diff < -0.2 ? "gold" : diff <= 0 ? "ahead" : "behind";
        const sign = diff >= 0 ? "+" : "-";
        deltaHtml = `<span class="split-delta ${cls}">${sign}${Math.abs(diff).toFixed(1)}s</span>`;
      }
      return `<div class="split-row"><span>${s.label}</span><span>${RunTimer.formatHud(s.timeSec)} ${deltaHtml}</span></div>`;
    });
    this.el.innerHTML = `<div class="split-head">LIVESPLITS</div>${rows.join("")}`;
  }
}
