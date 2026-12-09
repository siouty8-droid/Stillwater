export class GameOverlays {
  readonly codeEl: HTMLDivElement;
  readonly lockPromptEl: HTMLDivElement;
  private inputEl: HTMLInputElement;
  private hintEl: HTMLDivElement;
  private expected = "";
  private onSuccess: (() => void) | null = null;
  private onClose: (() => void) | null = null;
  codeOpen = false;

  constructor(parent: HTMLElement) {
    this.codeEl = document.createElement("div");
    this.codeEl.className = "modal-backdrop hidden";
    this.codeEl.innerHTML = `
      <div class="panel-card code-card">
        <h2>TERMINAL DU NOYAU — PROTOCOLE EFFACEMENT</h2>
        <p class="muted">Saisissez le code de réinitialisation à 4 chiffres trouvé dans la Strate et sur la Radio 104.7.</p>
        <input type="text" class="code-input" maxlength="4" placeholder="0000" autocomplete="off" />
        <div class="code-hint"></div>
        <div class="btn-row">
          <button class="btn primary" data-act="submit">VALIDER LE CODE</button>
          <button class="btn" data-act="cancel">ANNULER</button>
        </div>
      </div>
    `;
    parent.appendChild(this.codeEl);

    this.inputEl = this.codeEl.querySelector(".code-input")!;
    this.hintEl = this.codeEl.querySelector(".code-hint")!;
    this.codeEl.querySelector('[data-act="submit"]')?.addEventListener("click", () => this.trySubmit());
    this.codeEl.querySelector('[data-act="cancel"]')?.addEventListener("click", () => this.closeCodePad());
    this.inputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") this.trySubmit();
      else if (e.key === "Escape") this.closeCodePad();
    });

    this.lockPromptEl = document.createElement("div");
    this.lockPromptEl.className = "lock-prompt hidden";
    this.lockPromptEl.textContent = "Cliquez sur l'écran pour verrouiller la caméra FPS";
    parent.appendChild(this.lockPromptEl);
  }

  openCodePad(expectedCode: string, onSuccess: () => void, onClose: () => void): void {
    this.expected = expectedCode;
    this.onSuccess = onSuccess;
    this.onClose = onClose;
    this.codeOpen = true;
    this.inputEl.value = "";
    this.hintEl.textContent = "";
    this.codeEl.classList.remove("hidden");
    setTimeout(() => this.inputEl.focus(), 40);
  }

  private trySubmit(): void {
    if (this.inputEl.value.trim() === this.expected) {
      const ok = this.onSuccess;
      this.closeCodePad();
      ok?.();
    } else {
      this.hintEl.textContent = "CODE INCORRECT — Consultez vos gravures murales et la Radio 104.7.";
    }
  }

  closeCodePad(): void {
    this.codeOpen = false;
    this.codeEl.classList.add("hidden");
    const cb = this.onClose;
    this.onClose = null;
    this.onSuccess = null;
    cb?.();
  }

  setLockPrompt(show: boolean): void {
    this.lockPromptEl.classList.toggle("hidden", !show);
  }
}
