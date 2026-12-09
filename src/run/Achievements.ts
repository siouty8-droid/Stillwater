import type { BadgeUnlockPayload, EventBus } from "../core/Events";
import { Storage } from "../core/Storage";
import type { ProgressionStore } from "./Progression";

export type BadgeRarity = "common" | "rare" | "epic" | "secret";

export interface BadgeDef {
  id: string;
  title: string;
  description: string;
  rarity: BadgeRarity;
  xp: number;
  icon: string;
}

/**
 * 32 Badges persistants de STILLWATER répartis sur 4 raretés :
 * Commun (bleu/cyan), Rare (émeraude), Épique (violet), Secret (or/ambre — masqués ??? jusqu'au déblocage).
 */
export const BADGES: readonly BadgeDef[] = [
  // COMMUN (8)
  { id: "first_purge", title: "Premier Recalibrage", description: "Purger votre toute première anomalie.", rarity: "common", xp: 80, icon: "scan" },
  { id: "first_extract", title: "Inspecteur Certifié", description: "Réussir votre première extraction de STILLWATER.", rarity: "common", xp: 150, icon: "elevator" },
  { id: "ending_protocol", title: "Protocole Conforme", description: "Débloquer la Fin 1 — Extraction Propre.", rarity: "common", xp: 180, icon: "check" },
  { id: "ending_breach", title: "Fuite en Avant", description: "Débloquer la Fin 2 — Brèche de Confinement.", rarity: "common", xp: 140, icon: "alert" },
  { id: "pump_operator", title: "Hydro-Technicien", description: "Actionner une pompe de vidange.", rarity: "common", xp: 90, icon: "pump" },
  { id: "flash_stun", title: "Coup de Flash", description: "Étourdir une entité avec la surcharge Flash.", rarity: "common", xp: 110, icon: "flash" },
  { id: "tape_collector", title: "Archives Magnétiques", description: "Récupérer une Bande Magnétique de l'Architecte.", rarity: "common", xp: 100, icon: "tape" },
  { id: "breaker_fix", title: "Courant Rétabli", description: "Réarmer un disjoncteur après une coupure.", rarity: "common", xp: 90, icon: "bolt" },

  // RARE (9)
  { id: "ending_drainage", title: "Drainage Total", description: "Débloquer la Fin 3 — Évacuation Hydraulique.", rarity: "rare", xp: 280, icon: "valve" },
  { id: "zero_false_pos", title: "Œil Clinique", description: "Terminer une run avec 0 faux positif.", rarity: "rare", xp: 250, icon: "eye" },
  { id: "ghost_stealth", title: "Fantôme des Bassins", description: "Terminer une run sans jamais être repéré.", rarity: "rare", xp: 300, icon: "ghost" },
  { id: "beat_pb", title: "Nouveau Record", description: "Battre votre propre record personnel (Ghost PB).", rarity: "rare", xp: 240, icon: "timer" },
  { id: "purge_50", title: "Auditeur Vétéran", description: "Purger 50 anomalies au total.", rarity: "rare", xp: 320, icon: "layers" },
  { id: "chase_3", title: "Sang-Froid", description: "Survivre à 3 poursuites d'entités au total.", rarity: "rare", xp: 220, icon: "run" },
  { id: "drain_all", title: "Bassins à Sec", description: "Vidanger tous les bassins d'une Strate en une run.", rarity: "rare", xp: 240, icon: "drop" },
  { id: "apnea_30", title: "Plongeur Liminal", description: "Cumuler 30 secondes d'apnée sous la surface.", rarity: "rare", xp: 210, icon: "wave" },
  { id: "hard_clear", title: "Audit Haute Pression", description: "Extraire une Strate en difficulté Difficile.", rarity: "rare", xp: 300, icon: "shield" },

  // ÉPIQUE (9)
  { id: "ending_abyss", title: "Strate -1 : L'Abysse", description: "Débloquer la Fin 4 — Descente vers l'Abysse.", rarity: "epic", xp: 450, icon: "abyss" },
  { id: "ending_erasure", title: "Effacement Absolu", description: "Débloquer la Fin 5 — La Vraie Fin.", rarity: "epic", xp: 650, icon: "sun" },
  { id: "all_5_endings", title: "Maître de Stillwater", description: "Débloquer les 5 fins distinctes.", rarity: "epic", xp: 900, icon: "crown" },
  { id: "rank_z", title: "Rang Z — Chirurgical", description: "Obtenir le rang ultime Z en fin de run.", rarity: "epic", xp: 600, icon: "star" },
  { id: "sub_3min", title: "Éclair Aquatique", description: "Extraire une Strate en moins de 3 minutes (sub-3:00).", rarity: "epic", xp: 520, icon: "bolt" },
  { id: "nightmare_clear", title: "Survivant du Cauchemar", description: "Extraire une Strate en difficulté Cauchemar.", rarity: "epic", xp: 620, icon: "skull" },
  { id: "mod_blackout", title: "Dans le Noir Absolu", description: "Réussir une extraction avec le modificateur Blackout.", rarity: "epic", xp: 420, icon: "moon" },
  { id: "mod_flood", title: "Contre la Crue", description: "Réussir une extraction avec le modificateur Crue.", rarity: "epic", xp: 420, icon: "wave" },
  { id: "mod_double_naked", title: "Double Menace ou Œil Nu", description: "Réussir une extraction avec Double Menace ou Œil Nu.", rarity: "epic", xp: 480, icon: "eye" },

  // SECRET (6 Easter Eggs)
  { id: "easter_duck", title: "Couic Fatal", description: "Scanner le Canard #37 et prévenir tout le complexe.", rarity: "secret", xp: 350, icon: "duck" },
  { id: "easter_door404", title: "Mauvais Étage", description: "Frapper 3 fois à la Porte 404 et entrevoir le couloir jaune.", rarity: "secret", xp: 350, icon: "door" },
  { id: "easter_radio", title: "Fréquence Fantôme", description: "Capter la transmission Morse sur la Radio 104.7.", rarity: "secret", xp: 350, icon: "radio" },
  { id: "easter_dream", title: "Rêve Lucide", description: "Explorer la variante pastel via la seed LEVEL37 ou SUBLIMITY.", rarity: "secret", xp: 380, icon: "spark" },
  { id: "easter_mirror", title: "Décalage", description: "Assister au reflet retardé de 0,5s devant le miroir des vestiaires.", rarity: "secret", xp: 350, icon: "mirror" },
  { id: "easter_zen", title: "Fin de Service", description: "Rester immobile 15s sans lampe sur la chaise du Maître-Nageur.", rarity: "secret", xp: 400, icon: "chair" },
];

export const BADGE_BY_ID = new Map<string, BadgeDef>(BADGES.map((b) => [b.id, b]));

export class AchievementsStore {
  readonly unlocked = new Set<string>();

  constructor(
    private readonly events: EventBus,
    private readonly progression: ProgressionStore,
  ) {
    for (const id of Storage.get<string[]>("badges_unlocked", [])) {
      if (BADGE_BY_ID.has(id)) this.unlocked.add(id);
    }
  }

  has(id: string): boolean {
    return this.unlocked.has(id);
  }

  get count(): number {
    return this.unlocked.size;
  }

  get total(): number {
    return BADGES.length;
  }

  unlock(id: string): boolean {
    if (this.unlocked.has(id)) return false;
    const def = BADGE_BY_ID.get(id);
    if (!def) return false;
    this.unlocked.add(id);
    Storage.set("badges_unlocked", Array.from(this.unlocked));
    this.progression.addXp(def.xp);

    const payload: BadgeUnlockPayload = {
      id: def.id,
      title: def.title,
      description: def.description,
      rarity: def.rarity,
      xp: def.xp,
    };
    this.events.emit("badge:unlocked", payload);
    return true;
  }
}
