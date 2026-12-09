export interface TapeEntry {
  index: number;
  title: string;
  code: string;
  transcript: string;
}

export const ARCHITECT_TAPES: readonly TapeEntry[] = [
  {
    index: 0,
    title: "BANDE #01 — LES CARREAUX QUI SE SOUVIENNENT",
    code: "ARC-01",
    transcript:
      "« Nous n'avons pas creusé ces bassins. Nous avons seulement posé du carrelage autour d'un volume d'eau qui refusait de s'écouler. La nuit, les joints se déplacent d'un millimètre. »",
  },
  {
    index: 1,
    title: "BANDE #02 — LA FRÉQUENCE 104.7",
    code: "ARC-02",
    transcript:
      "« Le Noyau répond encore au code de réinitialisation à 4 chiffres. Trois sont gravés dans les secteurs. Le dernier ne subsiste que sur la radio de secours, canal 104.7. »",
  },
  {
    index: 2,
    title: "BANDE #03 — CE QUI NAGE DANS LE SILLAGE",
    code: "ARC-03",
    transcript:
      "« Si l'eau se vide, Le Sillage s'affaiblit. Si la lumière s'éteint, La Colonne avance. Et si votre oscilloscope affiche deux pics irréguliers... ne pressez surtout pas la purge. »",
  },
  {
    index: 3,
    title: "BANDE #04 — SOUS LA STRATE ZÉRO",
    code: "ARC-04",
    transcript:
      "« Les inspecteurs comptent les anomalies officielles mais oublient toujours l'Anomalie #0 dans l'alcôve reculée. Elle ne cherche pas à remonter. Elle ouvre vers le bas : la Strate -1. »",
  },
];
