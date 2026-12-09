import { CONFIG } from "../../config";
import type { Rng } from "../../core/Rng";
import { LayoutGrid } from "./LayoutGrid";
import type { DoorDef, PointOfInterest, RampDef, RoomDef, StratumLayout } from "./types";

/**
 * STRATE III — LE RÉSERVOIR (Brutalisme & Eau Noire)
 * Bassin cyclopéen inondé encadré de passerelles métalliques en hauteur (+1.6m)
 * accessibles par rampes pour survivre à La Déferlante (+1.4m de crue).
 */
export function generateReservoirLayout(rng: Rng): LayoutGrid {
  const cs = CONFIG.cellSize;
  const rooms: RoomDef[] = [
    // Plateforme haute d'arrivée (+1.6m)
    { id: "lobby", name: "Quai Supérieur d'Accès", kind: "elevator_lobby", x: 7, z: 1, w: 3, h: 2, floorY: 1.6, ceilingY: 5.8, flooded: false, waterSurfaceY: -2, lightSlot: 0 },
    // Passerelle Nord (+1.6m, refuge Déferlante)
    { id: "north_catwalk", name: "Passerelle Haute Nord", kind: "walkway_hall", x: 3, z: 3, w: 11, h: 2, floorY: 1.6, ceilingY: 5.8, flooded: false, waterSurfaceY: -2, lightSlot: 1 },
    // Bassin Noir Central (sol 0.0, eau 0.52m -> monte à 1.92m durant La Déferlante !)
    { id: "main_reservoir", name: "Cuve Principale — Eau Noire", kind: "main_pool", x: 4, z: 5, w: 9, h: 6, floorY: 0, ceilingY: 6.2, flooded: true, waterSurfaceY: 0.52, lightSlot: 2, pillars: true },
    // Passerelle Ouest Haute (+1.6m)
    { id: "west_catwalk", name: "Passerelle de Crue Ouest", kind: "walkway_hall", x: 1, z: 5, w: 3, h: 6, floorY: 1.6, ceilingY: 5.8, flooded: false, waterSurfaceY: -2, lightSlot: 3 },
    // Passerelle Est Haute (+1.6m)
    { id: "east_catwalk", name: "Passerelle de Crue Est", kind: "walkway_hall", x: 13, z: 5, w: 3, h: 6, floorY: 1.6, ceilingY: 5.8, flooded: false, waterSurfaceY: -2, lightSlot: 4 },
    // Salle des Pompes Industrielles
    { id: "pump_room", name: "Turbines & Pompes C3", kind: "pump_room", x: 14, z: 11, w: 3, h: 3, floorY: 0, ceilingY: 4.4, flooded: true, waterSurfaceY: 0.35, lightSlot: 5 },
    // Local Technique & Radio (surélevé +1.6m)
    { id: "maintenance", name: "Poste Hydraulique & Radio", kind: "maintenance", x: 14, z: 1, w: 3, h: 3, floorY: 1.6, ceilingY: 5.0, flooded: false, waterSurfaceY: -2, lightSlot: 6 },
    // Vestiaires / Refuge Ouest (+1.6m)
    { id: "lockers", name: "Refuge Technique Ouest", kind: "lockers", x: 1, z: 11, w: 3, h: 3, floorY: 1.6, ceilingY: 4.8, flooded: false, waterSurfaceY: -2, lightSlot: 7 },
    // Sas d'Évacuation d'Urgence (+1.6m)
    { id: "emergency_exit", name: "Sas d'Évacuation de Crue", kind: "emergency_exit", x: 1, z: 1, w: 3, h: 2, floorY: 1.6, ceilingY: 5.0, flooded: false, waterSurfaceY: -2, lightSlot: 8 },
    // Poste du Noyau (+1.6m)
    { id: "control_core", name: "Salle du Noyau Hydraulique", kind: "control_core", x: 11, z: 11, w: 3, h: 3, floorY: 1.6, ceilingY: 5.0, flooded: false, waterSurfaceY: -2, lightSlot: 0 },
    // Collecteur Profond (Fin 3)
    { id: "drainage_vault", name: "Vanne de Vidange Totale", kind: "drainage_vault", x: 6, z: 11, w: 4, h: 3, floorY: 0, ceilingY: 4.6, flooded: true, waterSurfaceY: 0.52, lightSlot: 9 },
    // Alcôve Strate -1
    { id: "abyss_alcove", name: "Puits de l'Abysse -01", kind: "abyss_alcove", x: 4, z: 11, w: 2, h: 3, floorY: 0, ceilingY: 5.0, flooded: true, waterSurfaceY: 0.48, lightSlot: 10 },
  ];

  const doors: DoorDef[] = [
    { id: "r_door_emerg", ax: 3, az: 3, bx: 3, bz: 2, kind: "locked_emergency", roomA: "north_catwalk", roomB: "emergency_exit" },
    { id: "r_door_maint", ax: 13, az: 3, bx: 14, bz: 3, kind: "standard", roomA: "north_catwalk", roomB: "maintenance" },
    { id: "r_door_lockers", ax: 2, az: 10, bx: 2, bz: 11, kind: "standard", roomA: "west_catwalk", roomB: "lockers" },
    { id: "r_door_core", ax: 13, az: 10, bx: 13, bz: 11, kind: "fire", roomA: "east_catwalk", roomB: "control_core" },
    { id: "r_door_pump", ax: 15, az: 10, bx: 15, bz: 11, kind: "standard", roomA: "east_catwalk", roomB: "pump_room" },
    { id: "door_404", ax: 1, az: 12, bx: 0, bz: 12, kind: "door404", roomA: "lockers", roomB: "lockers" },
  ];

  // Rampes reliant la cuve basse (y=0) aux passerelles hautes (y=1.6)
  const ramps: RampDef[] = [
    { id: "r_ramp_n1", x: 5, z: 5, yLow: 0, yHigh: 1.6, slopeDir: "-z" },
    { id: "r_ramp_n2", x: 11, z: 5, yLow: 0, yHigh: 1.6, slopeDir: "-z" },
    { id: "r_ramp_w", x: 4, z: 8, yLow: 0, yHigh: 1.6, slopeDir: "-x" },
    { id: "r_ramp_e", x: 12, z: 8, yLow: 0, yHigh: 1.6, slopeDir: "+x" },
    { id: "r_ramp_pump", x: 15, z: 11, yLow: 0, yHigh: 1.6, slopeDir: "-z" },
  ];

  const c = (gx: number, gz: number, y = 0) => ({ x: (gx + 0.5) * cs, y, z: (gz + 0.5) * cs });
  const chosenDuck = rng.pick([
    { roomId: "west_catwalk", ...c(1.5, 6.4, 2.3) },
    { roomId: "east_catwalk", ...c(15.2, 7.6, 2.3) },
    { roomId: "pump_room", ...c(16.0, 12.8, 1.0) },
  ]);

  const pois: PointOfInterest[] = [
    { id: "spawn", kind: "player_spawn", roomId: "lobby", ...c(8, 1.5, 1.6), yaw: 0 },
    { id: "elevator_panel", kind: "elevator_panel", roomId: "lobby", ...c(8, 1.15, 2.9), yaw: 0 },
    { id: "emergency_lever", kind: "emergency_lever", roomId: "emergency_exit", ...c(2, 1.4, 2.85), yaw: 0 },

    { id: "valve_key", kind: "valve_key", roomId: "maintenance", ...c(15.4, 2.0, 2.5), yaw: 0 },
    { id: "valve_1", kind: "valve", roomId: "pump_room", ...c(15.5, 12.6, 1.2), yaw: 0 },
    { id: "valve_2", kind: "valve", roomId: "west_catwalk", ...c(1.5, 9.2, 2.8), yaw: Math.PI / 2 },
    { id: "valve_3", kind: "valve", roomId: "main_reservoir", ...c(8.5, 9.4, 1.15), yaw: 0 },
    { id: "drainage_hatch", kind: "drainage_hatch", roomId: "drainage_vault", ...c(8, 12.6, 0.1), yaw: 0 },

    { id: "tape_0", kind: "tape_spot", roomId: "north_catwalk", ...c(5.4, 3.6, 2.45), yaw: 0, meta: "0" },
    { id: "tape_1", kind: "tape_spot", roomId: "west_catwalk", ...c(2.2, 7.2, 2.45), yaw: 1.0, meta: "1" },
    { id: "tape_2", kind: "tape_spot", roomId: "east_catwalk", ...c(14.2, 7.2, 2.45), yaw: 2.0, meta: "2" },
    { id: "tape_3", kind: "tape_spot", roomId: "control_core", ...c(12.2, 12.6, 2.45), yaw: 0.5, meta: "3" },
    { id: "anomaly_zero", kind: "anomaly_zero_spot", roomId: "abyss_alcove", ...c(4.8, 12.5, 0.95), yaw: 0 },
    { id: "abyss_hatch", kind: "abyss_hatch", roomId: "abyss_alcove", ...c(4.6, 13.3, 0.1), yaw: 0 },

    { id: "core_terminal", kind: "core_terminal", roomId: "control_core", ...c(12.4, 12.4, 2.75), yaw: -Math.PI / 2 },
    { id: "code_0", kind: "code_spot", roomId: "west_catwalk", x: 1 * cs + 0.16, y: 3.2, z: 6.5 * cs, yaw: Math.PI / 2, meta: "0" },
    { id: "code_1", kind: "code_spot", roomId: "east_catwalk", x: 16 * cs - 0.16, y: 3.2, z: 6.5 * cs, yaw: -Math.PI / 2, meta: "1" },
    { id: "code_2", kind: "code_spot", roomId: "drainage_vault", x: 8.5 * cs, y: 1.7, z: 14 * cs - 0.16, yaw: Math.PI, meta: "2" },
    { id: "radio_1047", kind: "radio_1047", roomId: "maintenance", ...c(16.0, 2.8, 2.55), yaw: -Math.PI / 2, meta: "3" },

    { id: "pump_main", kind: "pump", roomId: "pump_room", ...c(14.5, 12.0, 1.15), yaw: 0, meta: "main_reservoir" },
    { id: "pump_deep", kind: "pump", roomId: "east_catwalk", ...c(14.5, 9.5, 2.75), yaw: Math.PI, meta: "drainage_vault" },

    { id: "breaker_west", kind: "breaker", roomId: "lockers", ...c(2.4, 12.0, 3.0), yaw: Math.PI / 2, meta: "west" },
    { id: "breaker_east", kind: "breaker", roomId: "maintenance", ...c(14.4, 1.6, 3.0), yaw: Math.PI / 2, meta: "east" },

    { id: "recharge_1", kind: "recharge_station", roomId: "lobby", ...c(9.4, 1.8, 2.9), yaw: -Math.PI / 2 },
    { id: "recharge_2", kind: "recharge_station", roomId: "control_core", ...c(11.5, 11.6, 2.9), yaw: 0 },

    { id: "hide_1", kind: "hiding_locker", roomId: "lockers", ...c(1.3, 11.6, 1.6), yaw: Math.PI / 2 },
    { id: "hide_2", kind: "hiding_locker", roomId: "lockers", ...c(1.3, 13.0, 1.6), yaw: Math.PI / 2 },
    { id: "hide_3", kind: "hiding_locker", roomId: "maintenance", ...c(16.3, 1.5, 1.6), yaw: -Math.PI / 2 },
    { id: "hide_4", kind: "hiding_locker", roomId: "control_core", ...c(13.4, 13.2, 1.6), yaw: -Math.PI / 2 },

    { id: "lifeguard_chair", kind: "lifeguard_chair", roomId: "north_catwalk", ...c(8.5, 4.2, 1.6), yaw: 0 },
    { id: "mirror_spot", kind: "mirror_spot", roomId: "lockers", x: 4 * cs - 0.18, y: 3.05, z: 12.5 * cs, yaw: -Math.PI / 2 },
    { id: "duck_37", kind: "duck_spot", roomId: chosenDuck.roomId, x: chosenDuck.x, y: chosenDuck.y, z: chosenDuck.z, yaw: rng.range(0, Math.PI * 2) },

    { id: "anom_01", kind: "anomaly_spot", roomId: "north_catwalk", ...c(4.6, 3.8, 2.4), yaw: 0 },
    { id: "anom_02", kind: "anomaly_spot", roomId: "north_catwalk", ...c(11.6, 3.8, 2.4), yaw: 0 },
    { id: "anom_03", kind: "anomaly_spot", roomId: "west_catwalk", ...c(2.4, 6.4, 2.4), yaw: 0 },
    { id: "anom_04", kind: "anomaly_spot", roomId: "west_catwalk", ...c(2.4, 9.6, 2.4), yaw: 0 },
    { id: "anom_05", kind: "anomaly_spot", roomId: "east_catwalk", ...c(14.4, 6.4, 2.4), yaw: 0 },
    { id: "anom_06", kind: "anomaly_spot", roomId: "east_catwalk", ...c(14.4, 9.4, 2.4), yaw: 0 },
    { id: "anom_07", kind: "anomaly_spot", roomId: "main_reservoir", ...c(6.5, 6.8, 0.9), yaw: 0 },
    { id: "anom_08", kind: "anomaly_spot", roomId: "main_reservoir", ...c(10.2, 6.8, 0.9), yaw: 0 },
    { id: "anom_09", kind: "anomaly_spot", roomId: "main_reservoir", ...c(8.2, 8.8, 0.9), yaw: 0 },
    { id: "anom_10", kind: "anomaly_spot", roomId: "main_reservoir", ...c(6.2, 9.8, 0.9), yaw: 0 },
    { id: "anom_11", kind: "anomaly_spot", roomId: "pump_room", ...c(15.4, 12.2, 0.9), yaw: 0 },
    { id: "anom_12", kind: "anomaly_spot", roomId: "lockers", ...c(2.5, 12.4, 2.4), yaw: 0 },
    { id: "anom_13", kind: "anomaly_spot", roomId: "maintenance", ...c(15.2, 2.6, 2.4), yaw: 0 },
    { id: "anom_14", kind: "anomaly_spot", roomId: "control_core", ...c(12.2, 12.0, 2.4), yaw: 0 },
    { id: "anom_15", kind: "anomaly_spot", roomId: "drainage_vault", ...c(7.5, 12.2, 0.9), yaw: 0 },
    { id: "anom_16", kind: "anomaly_spot", roomId: "emergency_exit", ...c(2.2, 2.0, 2.4), yaw: 0 },

    { id: "ent_spawn_1", kind: "entity_spawn", roomId: "main_reservoir", ...c(8.5, 9.5, 0), yaw: Math.PI },
    { id: "ent_spawn_2", kind: "entity_spawn", roomId: "pump_room", ...c(15.5, 12.5, 0), yaw: -Math.PI / 2 },
    { id: "ent_spawn_3", kind: "entity_spawn", roomId: "drainage_vault", ...c(7.5, 12.5, 0), yaw: 0 },
    { id: "ent_spawn_4", kind: "entity_spawn", roomId: "main_reservoir", ...c(10.5, 7.5, 0), yaw: Math.PI },
  ];

  const layout: StratumLayout = { width: 18, depth: 16, cellSize: cs, rooms, doors, ramps, pois };
  const grid = new LayoutGrid(layout);

  grid.markOpenPassage(8, 2, 8, 3);
  grid.markOpenPassage(3, 4, 3, 5);
  grid.markOpenPassage(13, 4, 13, 5);
  grid.markOpenPassage(5, 4, 5, 5);
  grid.markOpenPassage(11, 4, 11, 5);
  grid.markOpenPassage(3, 8, 4, 8);
  grid.markOpenPassage(12, 8, 13, 8);
  grid.markOpenPassage(7, 10, 7, 11);
  grid.markOpenPassage(8, 10, 8, 11);
  grid.markOpenPassage(5, 10, 5, 11);

  return grid;
}
