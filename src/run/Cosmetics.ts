import { Storage } from "../core/Storage";

export interface CosmeticItem {
  id: string;
  slot: "filter" | "hudColor" | "charm";
  name: string;
  description: string;
  unlockLevel: number;
  unlockBadge?: string;
  value: string;
}

export const COSMETICS: readonly CosmeticItem[] = [
  // Filtres VHS (PostFx.filterMode)
  { id: "filter_std", slot: "filter", name: "VHS Standard 1994", description: "Rendu caméscope naturel.", unlockLevel: 1, value: "0" },
  { id: "filter_amber", slot: "filter", name: "Bande Sépia Souterraine", description: "Teinte ambre chaude de surveillance.", unlockLevel: 4, value: "1" },
  { id: "filter_cyan", slot: "filter", name: "Spectre Poolrooms Cyan", description: "Contraste aquatique clinique.", unlockLevel: 8, value: "2" },
  { id: "filter_bw", slot: "filter", name: "Archive Noir & Blanc", description: "Monochrome contrasté façon audit 1989.", unlockLevel: 14, value: "3" },

  // Couleurs HUD Caméscope
  { id: "hud_cyan", slot: "hudColor", name: "Turquoise Stillwater", description: "Couleur d'origine des bassins.", unlockLevel: 1, value: "#4ff2e4" },
  { id: "hud_amber", slot: "hudColor", name: "Ambre Réservoir", description: "Teinte industrielle haute tension.", unlockLevel: 5, value: "#ffb649" },
  { id: "hud_emerald", slot: "hudColor", name: "Émeraude Oscilloscope", description: "Phosphore vert de laboratoire.", unlockLevel: 10, value: "#4ef08e" },
  { id: "hud_violet", slot: "hudColor", name: "Abysse Strate -1", description: "Lueur spectrale des profondeurs.", unlockLevel: 15, value: "#c084ff" },

  // Charmes de viseur (icône dans le coin du viseur VHS)
  { id: "charm_none", slot: "charm", name: "Aucun Charme", description: "Viseur épuré sans icône.", unlockLevel: 1, value: "" },
  { id: "charm_drop", slot: "charm", name: "Goutte d'Audit", description: "Emblème officiel des inspecteurs.", unlockLevel: 3, value: "💧" },
  { id: "charm_duck", slot: "charm", name: "Canard #37", description: "Débloqué via l'Easter Egg Couic Fatal.", unlockLevel: 1, unlockBadge: "easter_duck", value: "🦆" },
  { id: "charm_crown", slot: "charm", name: "Sceau de l'Architecte", description: "Débloqué en atteignant le niveau 20.", unlockLevel: 20, value: "◈" },
];

export interface EquippedCosmetics {
  filter: string;
  hudColor: string;
  charm: string;
}

export class CosmeticsStore {
  equipped: EquippedCosmetics;

  constructor() {
    this.equipped = Storage.get<EquippedCosmetics>("cosmetics_equipped", {
      filter: "filter_std",
      hudColor: "hud_cyan",
      charm: "charm_none",
    });
  }

  isUnlocked(item: CosmeticItem, level: number, unlockedBadges: ReadonlySet<string>): boolean {
    if (item.unlockBadge) return unlockedBadges.has(item.unlockBadge);
    return level >= item.unlockLevel;
  }

  equip(item: CosmeticItem): void {
    this.equipped[item.slot] = item.id;
    Storage.set("cosmetics_equipped", this.equipped);
  }

  getFilterMode(): number {
    const it = COSMETICS.find((c) => c.id === this.equipped.filter);
    return Number(it?.value ?? "0");
  }

  getHudColor(): string {
    const it = COSMETICS.find((c) => c.id === this.equipped.hudColor);
    return it?.value ?? "#4ff2e4";
  }

  getCharm(): string {
    const it = COSMETICS.find((c) => c.id === this.equipped.charm);
    return it?.value ?? "";
  }
}
