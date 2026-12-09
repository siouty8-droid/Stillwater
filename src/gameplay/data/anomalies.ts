export type AnomalyFamily = "spatial" | "aquatic" | "audio_light" | "echo_trap";

export interface AnomalyTypeDef {
  id: string;
  name: string;
  family: AnomalyFamily;
  familyLabel: string;
  shortHint: string;
  codexDesc: string;
  /** Niveau de signal EMF de base (0..1) */
  emfLevel: number;
  /** True pour les pièges générés par L'Écho (double-pic irrégulier — NE PAS PURGER !) */
  isTrap?: boolean;
  /** True pour l'Anomalie Hors-Liste #0 (Fin 4) */
  isZero?: boolean;
}

/**
 * 20 types d'anomalies distincts répartis sur les 4 familles + Anomalie Hors-Liste #0.
 */
export const ANOMALY_TYPES: readonly AnomalyTypeDef[] = [
  // 1. Spatiales & Architecturales (6)
  {
    id: "walled_door",
    name: "Porte sur Mur Plein",
    family: "spatial",
    familyLabel: "Spatiale",
    shortHint: "Baie de vestiaire ouvrant sur un carrelage massif impossible.",
    codexDesc: "Une porte scellée dans un mur plein où aucun couloir n'existe sur les plans d'architecte.",
    emfLevel: 0.78,
  },
  {
    id: "infinite_stair",
    name: "Escalier Descendant Infini",
    family: "spatial",
    familyLabel: "Spatiale",
    shortHint: "Marches plongeant dans une obscurité aquatique sans fond.",
    codexDesc: "Un puits d'escalier vertical qui s'enfonce bien au-delà de la dalle inférieure de la Strate.",
    emfLevel: 0.85,
  },
  {
    id: "corrupt_sign",
    name: "Signalétique Corrompue",
    family: "spatial",
    familyLabel: "Spatiale",
    shortHint: "Panneau directionnel inversé : « BASSIN -00 // NE PAS REGARDER ».",
    codexDesc: "Inscription typographique auto-modifiée qui contredit la topologie de la salle.",
    emfLevel: 0.68,
  },
  {
    id: "floating_tiles",
    name: "Dalles Hors-Axe",
    family: "spatial",
    familyLabel: "Spatiale",
    shortHint: "Carreaux décollés qui lévitent lentement en changeant de teinte.",
    codexDesc: "Fragments de carrelage découplés de la gravité locale, oscillant à basse fréquence.",
    emfLevel: 0.74,
  },
  {
    id: "ceiling_chair",
    name: "Mobilier Inversé",
    family: "spatial",
    familyLabel: "Spatiale",
    shortHint: "Chaise ou casier plaqué à l'envers au plafond.",
    codexDesc: "Mobilier standard ancré selon un vecteur gravitationnel opposé.",
    emfLevel: 0.72,
  },
  {
    id: "reverse_clock",
    name: "Horloge Rétrograde",
    family: "spatial",
    familyLabel: "Spatiale",
    shortHint: "Cadran mural dont les aiguilles tournent à l'envers en accélérant.",
    codexDesc: "Horloge de bassin déphasée qui décompte le temps en sens inverse.",
    emfLevel: 0.7,
  },

  // 2. Aquatiques & Physiques (5)
  {
    id: "boiling_basin",
    name: "Bassin Bouillonnant",
    family: "aquatic",
    familyLabel: "Aquatique",
    shortHint: "Ondulations violentes et bulles sans source mécanique.",
    codexDesc: "Perturbation hydrodynamique autonome générant des rides concentriques continues.",
    emfLevel: 0.82,
  },
  {
    id: "ghost_footprints",
    name: "Empreintes Fantômes",
    family: "aquatic",
    familyLabel: "Aquatique",
    shortHint: "Pas mouillés apparaissant en temps réel vers un mur vide.",
    codexDesc: "Traces humides qui se matérialisent une à une sans aucune entité présente.",
    emfLevel: 0.76,
  },
  {
    id: "stalking_buoy",
    name: "Bouée Observatrice",
    family: "aquatic",
    familyLabel: "Aquatique",
    shortHint: "Bouée qui se rapproche dès que vous lui tournez le dos.",
    codexDesc: "Objet flottant qui corrige sa position uniquement hors du champ de vision caméra.",
    emfLevel: 0.84,
  },
  {
    id: "ink_water",
    name: "Eau d'Encre",
    family: "aquatic",
    familyLabel: "Aquatique",
    shortHint: "Colonne d'eau noire anormalement dense qui s'élève en dôme.",
    codexDesc: "Poche d'eau opaque à tension superficielle aberrante défiant le niveau ambiant.",
    emfLevel: 0.88,
  },
  {
    id: "upward_drops",
    name: "Pluie Inversée",
    family: "aquatic",
    familyLabel: "Aquatique",
    shortHint: "Gouttes d'eau qui remontent du sol vers le plafond.",
    codexDesc: "Condensation ascendante formant des filets verticaux vers les luminaires.",
    emfLevel: 0.79,
  },

  // 3. Audio & Lumière (4)
  {
    id: "white_silence",
    name: "Le Silence Blanc",
    family: "audio_light",
    familyLabel: "Audio & Lumière",
    shortHint: "Haut-parleur mort coupant toute réverbération et tout néon dans la pièce.",
    codexDesc: "Zone anéchoïque brutale absorbant le bourdonnement 50Hz et les échos aquatiques.",
    emfLevel: 0.9,
  },
  {
    id: "heartbeat_neon",
    name: "Néon Cardiaque",
    family: "audio_light",
    familyLabel: "Audio & Lumière",
    shortHint: "Tube lumineux pulsant exactement comme un cœur humain.",
    codexDesc: "Luminaire déréglé émettant un double-battement rougeâtre/cyan à 72 BPM.",
    emfLevel: 0.81,
  },
  {
    id: "sos_spotlight",
    name: "Projecteur SOS",
    family: "audio_light",
    familyLabel: "Audio & Lumière",
    shortHint: "Projecteur immergé clignotant en séquence de détresse (... --- ...).",
    codexDesc: "Faisceau sous-marin répétant un signal de détresse codé depuis un conduit scellé.",
    emfLevel: 0.75,
  },
  {
    id: "desync_vent",
    name: "Grille d'Écho Désynchronisé",
    family: "audio_light",
    familyLabel: "Audio & Lumière",
    shortHint: "Ventilation rejouant des clapotis humains décalés.",
    codexDesc: "Conduit acoustique qui renvoie des bruits de pas enregistrés plusieurs minutes plus tôt.",
    emfLevel: 0.77,
  },

  // 4. Pièges de L'Écho — NE PAS PURGER ! (3 variantes)
  {
    id: "echo_trap_buoy",
    name: "Mirage de L'Écho (Bouée)",
    family: "echo_trap",
    familyLabel: "Piège Écho",
    shortHint: "DOUBLE-PIC EMF ! Ne pas purger — couper la lampe et détourner le regard 2s.",
    codexDesc: "Fausse anomalie fabriquée par L'Écho. Son spectre EMF présente deux pics irréguliers.",
    emfLevel: 0.95,
    isTrap: true,
  },
  {
    id: "echo_trap_sign",
    name: "Mirage de L'Écho (Panneau)",
    family: "echo_trap",
    familyLabel: "Piège Écho",
    shortHint: "DOUBLE-PIC EMF ! Grésillement décalé — utiliser le Flash ou détourner le regard.",
    codexDesc: "Panneau mimétique destiné à déclencher une contre-attaque lors d'une purge.",
    emfLevel: 0.95,
    isTrap: true,
  },
  {
    id: "echo_trap_neon",
    name: "Mirage de L'Écho (Halo)",
    family: "echo_trap",
    familyLabel: "Piège Écho",
    shortHint: "DOUBLE-PIC EMF ! Éteindre la lampe et regarder ailleurs 2s pour dissiper.",
    codexDesc: "Distorsion lumineuse parasitaire générée par L'Écho pour pirater le caméscope.",
    emfLevel: 0.96,
    isTrap: true,
  },

  // Bonus supplémentaire pour atteindre 19 + #0 = 20 types
  {
    id: "impossible_drain",
    name: "Grille Sans Eau",
    family: "aquatic",
    familyLabel: "Aquatique",
    shortHint: "Tourbillon sec aspirant la poussière lumineuse en plein milieu d'un sol sec.",
    codexDesc: "Vortex hydrostatique actif alors que la dalle environnante est complètement sèche.",
    emfLevel: 0.8,
  },

  // Anomalie Hors-Liste #0 (Fin 4 — Strate -1 : L'Abysse)
  {
    id: "anomaly_zero",
    name: "Anomalie Hors-Liste #0",
    family: "spatial",
    familyLabel: "Hors-Liste",
    shortHint: "Monolithe de carrelage creux vibrant à une fréquence absente des registres.",
    codexDesc: "Point de rupture d'origine de STILLWATER. Sa purge ouvre l'accès vers la Strate -1.",
    emfLevel: 1.0,
    isZero: true,
  },
];

export const ANOMALY_BY_ID = new Map<string, AnomalyTypeDef>(ANOMALY_TYPES.map((a) => [a.id, a]));
