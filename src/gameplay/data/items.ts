export interface ItemDef {
  id: string;
  name: string;
  description: string;
}

export const ITEMS_DATA: Record<string, ItemDef> = {
  valve_key: {
    id: "valve_key",
    name: "Clé de Vanne Hydraulique",
    description: "Permet d'ouvrir les 3 Vannes de Pression pour le Drainage Total (Fin 3).",
  },
};
