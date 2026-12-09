import type { BadgeUnlockPayload, EventBus } from "../core/Events";
import { BADGE_BY_ID, type BadgeRarity } from "../run/Achievements";
import { renderBadgeIconSvg } from "./BadgeIcons";

const RARITY_LABEL: Record<BadgeRarity, string> = {
  common: "COMMUN",
  rare: "RARE",
  epic: "ÉPIQUE",
  secret: "SECRET",
};

/**
 * Notification Toast en temps réel « Style Roblox » :
 * - Coin inférieur droit, compacte (~310px), `pointer-events: none` (zéro gêne de gameplay) ;
 * - Médaillon SVG procédural à gauche, sur-titre "NOUVEAU BADGE" + pastille rareté + titre + description + "+XXX XP" ;
 * - Entrée slide-in rebond (350ms), maintien 4.2s avec barre de progression qui se vide, sortie slide-out (300ms) ;
 * - File d'attente (Queue) avec espacement 250ms si plusieurs badges tombent en même temps.
 */
export class BadgeToast {
  private readonly host: HTMLDivElement;
  private queue: BadgeUnlockPayload[] = [];
  private showing = false;

  constructor(parent: HTMLElement, events: EventBus) {
    this.host = document.createElement("div");
    this.host.className = "badge-toast-host";
    parent.appendChild(this.host);

    events.on("badge:unlocked", (payload) => {
      this.enqueue(payload);
    });
  }

  enqueue(payload: BadgeUnlockPayload): void {
    this.queue.push(payload);
    if (!this.showing) {
      this.pump();
    }
  }

  private pump(): void {
    const next = this.queue.shift();
    if (!next) {
      this.showing = false;
      return;
    }
    this.showing = true;
    const def = BADGE_BY_ID.get(next.id);
    const iconSvg = renderBadgeIconSvg(def?.icon ?? "star", next.rarity, true);

    const card = document.createElement("div");
    card.className = `badge-toast-card rarity-${next.rarity}`;
    card.innerHTML = `
      <div class="badge-toast-icon">${iconSvg}</div>
      <div class="badge-toast-body">
        <div class="badge-toast-eyebrow">
          <span>NOUVEAU BADGE</span>
          <span class="badge-rarity-pill rarity-${next.rarity}">${RARITY_LABEL[next.rarity]}</span>
        </div>
        <div class="badge-toast-title">${next.title}</div>
        <div class="badge-toast-desc">${next.description}</div>
        <div class="badge-toast-xp">+${next.xp} XP</div>
      </div>
      <div class="badge-toast-timer"><div class="badge-toast-timer-fill"></div></div>
    `;

    this.host.innerHTML = "";
    this.host.appendChild(card);

    // Déclencher l'animation d'entrée + vidage de barre sur 4.2s
    requestAnimationFrame(() => {
      card.classList.add("show");
      const fill = card.querySelector<HTMLDivElement>(".badge-toast-timer-fill");
      if (fill) {
        fill.style.transition = "transform 4200ms linear";
        fill.style.transform = "scaleX(0)";
      }
    });

    window.setTimeout(() => {
      card.classList.remove("show");
      card.classList.add("hide");
      window.setTimeout(() => {
        card.remove();
        window.setTimeout(() => this.pump(), 250);
      }, 300);
    }, 4200);
  }
}
