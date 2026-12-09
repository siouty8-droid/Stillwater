import type { EndingId } from "../core/Events";
import { Storage } from "../core/Storage";

export interface EndingMeta {
  id: EndingId;
  number: number;
  title: string;
  subtitle: string;
  conditionSummary: string;
  epilogue: string;
  accentHex: string;
  xpReward: number;
}

export const ENDINGS: Record<EndingId, EndingMeta> = {
  protocol: {
    id: "protocol",
    number: 1,
    title: "FIN 1 — PROTOCOLE CONFORME",
    subtitle: "Extraction Propre",
    conditionSummary: "Purger 100% des anomalies, appeler l'ascenseur principal (15s) et embarquer.",
    epilogue:
      "Rapport d'Audit #409 : La Strate est officiellement déclarée stabilisée. L'inspecteur est remonté indemne, mais l'enregistrement vidéo montre une onde concentrique inexpliquée dans une flaque sur le sol de la cabine à la dernière image.",
    accentHex: "#3ce5d6",
    xpReward: 400,
  },
  breach: {
    id: "breach",
    number: 2,
    title: "FIN 2 — BRÈCHE DE CONFINEMENT",
    subtitle: "Extraction d'Urgence Contaminée",
    conditionSummary: "Tirer le levier du monte-charge d'urgence (≥50% anomalies ou >8:00) avec au moins une anomalie active.",
    epilogue:
      "RAPPORT DE QUARANTAINE : Le sas d'urgence a été forcé avant la stabilisation complète. Les caméras de surface enregistrent désormais des fuites de carrelage humide dans les couloirs administratifs. Le secteur entier est classé compromis.",
    accentHex: "#ff5c47",
    xpReward: 260,
  },
  drainage: {
    id: "drainage",
    number: 3,
    title: "FIN 3 — DRAINAGE TOTAL",
    subtitle: "Évacuation Hydraulique",
    conditionSummary: "Récupérer la Clé de Vanne, ouvrir les 3 Vannes de Pression et franchir le Collecteur de Drainage Sec.",
    epilogue:
      "Des millions de litres se sont engouffrés dans les collecteurs profonds, révélant sous les bassins des fondations impossibles qui ne figurent sur aucun cadastre. Vous avez regagné la nuit pluvieuse par un tunnel d'évacuation sec.",
    accentHex: "#55b8ff",
    xpReward: 520,
  },
  abyss: {
    id: "abyss",
    number: 4,
    title: "FIN 4 — STRATE -1 : L'ABYSSE",
    subtitle: "Fin Cachée — Lore de l'Architecte",
    conditionSummary: "Collecter les 4 Bandes Magnétiques de l'Architecte + purger l'Anomalie Hors-Liste #0 et descendre la Trappe Abyssale.",
    epilogue:
      "TRANSCRIPTION SECRÈTE : « Ceux qui remontent croient avoir purgé STILLWATER. Ceux qui descendent comprennent enfin que les bassins ne sont que la surface d'un océan d'arches suspendues dans la brume blanche. » — Signal perdu à profondeur inconnue.",
    accentHex: "#b678ff",
    xpReward: 680,
  },
  erasure: {
    id: "erasure",
    number: 5,
    title: "FIN 5 — EFFACEMENT",
    subtitle: "La Vraie Fin (True Ending)",
    conditionSummary: "100% anomalies, 0 faux positif, 0 piratage de L'Écho, et saisie du Code à 4 chiffres sur le Terminal du Noyau avant l'extraction.",
    epilogue:
      "L'architecture liminale s'est dissoute en un maillage pur avant de s'éteindre définitivement. Au matin, il ne reste qu'un bassin municipal vide, sec et baigné d'une lumière dorée. Zéro parasite sur la bande. L'audit STILLWATER est clos.",
    accentHex: "#ffd76a",
    xpReward: 1000,
  },
};

export const ENDING_ORDER: readonly EndingId[] = ["protocol", "breach", "drainage", "abyss", "erasure"];

export class EndingsTracker {
  private unlocked = new Set<EndingId>();

  constructor() {
    const saved = Storage.get<EndingId[]>("endings_unlocked", []);
    for (const id of saved) {
      if (id in ENDINGS) this.unlocked.add(id);
    }
  }

  record(id: EndingId): boolean {
    const isNew = !this.unlocked.has(id);
    this.unlocked.add(id);
    Storage.set("endings_unlocked", Array.from(this.unlocked));
    return isNew;
  }

  has(id: EndingId): boolean {
    return this.unlocked.has(id);
  }

  get count(): number {
    return this.unlocked.size;
  }

  get allUnlocked(): boolean {
    return this.unlocked.size >= ENDING_ORDER.length;
  }
}
