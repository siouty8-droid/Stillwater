import type { EndingId } from "../core/Events";
import { ENDINGS } from "../run/Endings";
import { escHtml } from "./dom";

export function renderEpilogueHtml(ending: EndingId): string {
  const meta = ENDINGS[ending];
  return `
    <div class="epilogue-box" style="border-color:${meta.accentHex}">
      <div class="epilogue-kicker" style="color:${meta.accentHex}">${escHtml(meta.title)}</div>
      <div class="epilogue-sub">${escHtml(meta.subtitle)}</div>
      <p class="epilogue-text">${escHtml(meta.epilogue)}</p>
    </div>
  `;
}
