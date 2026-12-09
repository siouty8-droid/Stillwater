export type RoomKind =
  | "elevator_lobby"
  | "main_pool"
  | "deep_pool"
  | "arch_hall"
  | "lockers"
  | "showers"
  | "pump_room"
  | "maintenance"
  | "control_core"
  | "emergency_exit"
  | "drainage_vault"
  | "abyss_alcove"
  | "corridor"
  | "server_room"
  | "walkway_hall";

export interface RoomDef {
  id: string;
  name: string;
  kind: RoomKind;
  /** Coordonnées en cellules (inclusives: [x, x+w-1], [z, z+h-1]) */
  x: number;
  z: number;
  w: number;
  h: number;
  /** Hauteur du sol par rapport à y=0 (ex: -0.9 pour un bassin profond, +1.8 pour passerelle haute) */
  floorY: number;
  /** Hauteur de plafond */
  ceilingY: number;
  /** Présence d'eau dans cette salle */
  flooded: boolean;
  /** Niveau de surface de l'eau locale (si flooded) */
  waterSurfaceY: number;
  /** Canal de clignotement (0 = fixe, 1..15 = variable / disjoncteur) */
  lightSlot: number;
  /** Puits de lumière zénithale */
  skylight?: boolean;
  /** Possède des arches intérieures / piliers */
  pillars?: boolean;
}

export interface DoorDef {
  id: string;
  /** Cellule A et Cellule B séparées par la porte */
  ax: number;
  az: number;
  bx: number;
  bz: number;
  kind: "standard" | "fire" | "locked_emergency" | "elevator" | "door404";
  roomA: string;
  roomB: string;
}

export interface RampDef {
  id: string;
  x: number;
  z: number;
  yLow: number;
  yHigh: number;
  slopeDir: "+x" | "-x" | "+z" | "-z";
}

export interface PointOfInterest {
  id: string;
  kind:
    | "player_spawn"
    | "elevator_panel"
    | "emergency_lever"
    | "core_terminal"
    | "drainage_hatch"
    | "abyss_hatch"
    | "pump"
    | "valve"
    | "valve_key"
    | "breaker"
    | "recharge_station"
    | "hiding_locker"
    | "hiding_shower"
    | "lifeguard_chair"
    | "radio_1047"
    | "mirror_spot"
    | "duck_spot"
    | "tape_spot"
    | "anomaly_spot"
    | "anomaly_zero_spot"
    | "code_spot"
    | "entity_spawn";
  roomId: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  meta?: string;
}

export interface StratumLayout {
  width: number;
  depth: number;
  cellSize: number;
  rooms: RoomDef[];
  doors: DoorDef[];
  ramps: RampDef[];
  pois: PointOfInterest[];
}
