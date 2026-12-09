import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
import type { Scene } from "@babylonjs/core/scene";

export class DecalAtlas {
  private textures: DynamicTexture[] = [];

  createSignTexture(
    scene: Scene,
    title: string,
    subtitle: string,
    bg = "#0c222a",
    fg = "#dff7fa",
    accent = "#2ee2d4",
  ): DynamicTexture {
    const tex = new DynamicTexture(`sign_${title}`, { width: 512, height: 192 }, scene, true);
    const ctx = tex.getContext() as CanvasRenderingContext2D;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 192);

    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, 492, 172);

    ctx.fillStyle = accent;
    ctx.fillRect(10, 10, 18, 172);

    ctx.fillStyle = fg;
    const titleText = title.slice(0, 28);
    const fontSize = titleText.length > 20 ? 30 : titleText.length > 15 ? 36 : 42;
    ctx.font = `bold ${fontSize}px monospace`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(titleText, 44, 78);

    ctx.fillStyle = accent;
    ctx.font = "bold 22px monospace";
    ctx.fillText(subtitle.slice(0, 34), 44, 134);

    tex.update();
    this.textures.push(tex);
    return tex;
  }

  createFootprintTexture(scene: Scene): DynamicTexture {
    const tex = new DynamicTexture("wet_footprint", { width: 128, height: 128 }, scene, true);
    const ctx = tex.getContext() as CanvasRenderingContext2D;
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = "rgba(18, 52, 62, 0.72)";
    ctx.beginPath();
    ctx.ellipse(64, 52, 22, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(64, 98, 16, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    tex.hasAlpha = true;
    tex.update();
    this.textures.push(tex);
    return tex;
  }

  createCodeDecalTexture(scene: Scene, label: string, digit: number): DynamicTexture {
    const tex = new DynamicTexture(`code_${label}_${digit}`, { width: 256, height: 128 }, scene, true);
    const ctx = tex.getContext() as CanvasRenderingContext2D;
    ctx.clearRect(0, 0, 256, 128);
    ctx.fillStyle = "rgba(12, 24, 30, 0.62)";
    ctx.fillRect(8, 8, 240, 112);
    ctx.strokeStyle = "#4ff0df";
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, 240, 112);
    ctx.fillStyle = "#e6ffff";
    ctx.font = "bold 44px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${label} : ${digit}`, 128, 66);
    tex.hasAlpha = true;
    tex.update();
    this.textures.push(tex);
    return tex;
  }

  dispose(): void {
    for (const t of this.textures) t.dispose();
    this.textures.length = 0;
  }
}
