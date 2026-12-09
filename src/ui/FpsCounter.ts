export class FpsCounter {
  readonly el: HTMLDivElement;
  private frames = 0;
  private accum = 0;

  constructor(parent: HTMLElement) {
    this.el = document.createElement("div");
    this.el.className = "fps-counter hidden";
    this.el.textContent = "60 FPS";
    parent.appendChild(this.el);
  }

  setVisible(v: boolean): void {
    this.el.classList.toggle("hidden", !v);
  }

  update(dt: number, scale: number): void {
    this.frames++;
    this.accum += dt;
    if (this.accum >= 0.4) {
      const fps = Math.round(this.frames / this.accum);
      this.el.textContent = `${fps} FPS · ${Math.round(scale * 100)}%`;
      this.frames = 0;
      this.accum = 0;
    }
  }
}
