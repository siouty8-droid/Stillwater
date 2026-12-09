import { CONFIG } from "../../config";
import type { Rng } from "../../core/Rng";
import { LayoutGrid } from "./LayoutGrid";
import type { DoorDef, PointOfInterest, RampDef, RoomDef, StratumLayout } from "./types";

/**
 * STRATE II — L'ANNEXE HUMIDE (Maintenance & Backrooms inondées)
 * Anneau de bureaux qui bouclent, moquette saturée d'eau, salles de serveurs condamnées,
 * néons 50Hz qui grésillent et sous-sol de filtration inondé.
 */
export function generateAnnexeLayout(rng: Rng): LayoutGrid {
  const cs = CONFIG.cellSize;
  const rooms: RoomDef[] = [
    { id: "lobby", name: "Sas d'Accès Annexe", kind: "elevator_lobby", x: 7, z: 1, w: 3, h: 2, floorY: 0, ceilingY: 3.1, flooded: false, waterSurfaceY: -2, lightSlot: 0 },
    { id: "north_loop", name: "Couloir Circulaire Nord", kind: "corridor", x: 3, z: 3, w: 11, h: 2, floorY: 0, ceilingY: 3.0, flooded: true, waterSurfaceY: 0.14, lightSlot: 1 },
    { id: "west_offices", name: "Bureaux Inondés Ouest", kind: "arch_hall", x: 2, z: 5, w: 4, h: 5, floorY: 0, ceilingY: 3.1, flooded: true, waterSurfaceY: 0.18, lightSlot: 2, pillars: true },
    { id: "central_servers", name: "Salle des Serveurs Condamnée", kind: "server_room", x: 6, z: 5, w: 5, h: 5, floorY: 0, ceilingY: 3.3, flooded: true, waterSurfaceY: 0.2, lightSlot: 3, pillars: true },
    { id: "east_offices", name: "Archives Humides Est", kind: "arch_hall", x: 11, z: 5, w: 3, h: 5, floorY: 0, ceilingY: 3.1, flooded: true, waterSurfaceY: 0.16, lightSlot: 4, pillars: true },
    { id: "lockers", name: "Vestiaires Maintenance", kind: "lockers", x: 1, z: 10, w: 3, h: 3, floorY: 0, ceilingY: 3.0, flooded: false, waterSurfaceY: -2, lightSlot: 5 },
    { id: "filtration", name: "Bassin de Filtration B2", kind: "deep_pool", x: 5, z: 10, w: 7, h: 3, floorY: -0.85, ceilingY: 3.8, flooded: true, waterSurfaceY: 0.36, lightSlot: 6, pillars: true },
    { id: "pump_room", name: "Station Pompes Annexe", kind: "pump_room", x: 12, z: 10, w: 4, h: 3, floorY: 0, ceilingY: 3.2, flooded: true, waterSurfaceY: 0.14, lightSlot: 7 },
    { id: "maintenance", name: "Local Radio & Relais", kind: "maintenance", x: 14, z: 2, w: 3, h: 3, floorY: 0, ceilingY: 3.0, flooded: false, waterSurfaceY: -2, lightSlot: 8 },
    { id: "emergency_exit", name: "Issue de Secours Annexe", kind: "emergency_exit", x: 1, z: 1, w: 3, h: 2, floorY: 0, ceilingY: 3.0, flooded: false, waterSurfaceY: -2, lightSlot: 9 },
    { id: "control_core", name: "Noyau de Relais Electrique", kind: "control_core", x: 14, z: 6, w: 3, h: 4, floorY: 0, ceilingY: 3.2, flooded: false, waterSurfaceY: -2, lightSlot: 0 },
    { id: "drainage_vault", name: "Collecteur Bas", kind: "drainage_vault", x: 7, z: 13, w: 3, h: 2, floorY: -0.85, ceilingY: 3.0, flooded: true, waterSurfaceY: 0.36, lightSlot: 10 },
    { id: "abyss_alcove", name: "Couloir Hors-Plan -01", kind: "abyss_alcove", x: 2, z: 13, w: 3, h: 2, floorY: 0, ceilingY: 3.6, flooded: true, waterSurfaceY: 0.18, lightSlot: 11 },
  ];

  const doors: DoorDef[] = [
    { id: "a_door_emerg", ax: 3, az: 3, bx: 3, bz: 2, kind: "locked_emergency", roomA: "north_loop", roomB: "emergency_exit" },
    { id: "a_door_maint", ax: 13, az: 3, bx: 14, bz: 3, kind: "standard", roomA: "north_loop", roomB: "maintenance" },
    { id: "a_door_serv_w", ax: 5, az: 7, bx: 6, bz: 7, kind: "fire", roomA: "west_offices", roomB: "central_servers" },
    { id: "a_door_serv_e", ax: 10, az: 7, bx: 11, bz: 7, kind: "fire", roomA: "central_servers", roomB: "east_offices" },
    { id: "a_door_core", ax: 13, az: 7, bx: 14, bz: 7, kind: "standard", roomA: "east_offices", roomB: "control_core" },
    { id: "a_door_lockers", ax: 3, az: 9, bx: 3, bz: 10, kind: "standard", roomA: "west_offices", roomB: "lockers" },
    { id: "a_door_pump", ax: 12, az: 9, bx: 12, bz: 10, kind: "fire", roomA: "east_offices", roomB: "pump_room" },
    { id: "a_door_abyss", ax: 3, az: 12, bx: 3, bz: 13, kind: "standard", roomA: "lockers", roomB: "abyss_alcove" },
    { id: "door_404", ax: 1, az: 11, bx: 0, bz: 11, kind: "door404", roomA: "lockers", roomB: "lockers" },
  ];

  const ramps: RampDef[] = [
    { id: "a_ramp_1", x: 6, z: 10, yLow: -0.85, yHigh: 0, slopeDir: "-z" },
    { id: "a_ramp_2", x: 10, z: 10, yLow: -0.85, yHigh: 0, slopeDir: "-z" },
  ];

  const c = (gx: number, gz: number, y = 0) => ({ x: (gx + 0.5) * cs, y, z: (gz + 0.5) * cs });
  const chosenDuck = rng.pick([
    { roomId: "central_servers", ...c(8.5, 7.2, 1.1) },
    { roomId: "lockers", ...c(1.5, 10.6, 1.4) },
    { roomId: "pump_room", ...c(14.5, 11.4, 1.0) },
  ]);

  const pois: PointOfInterest[] = [
    { id: "spawn", kind: "player_spawn", roomId: "lobby", ...c(8, 1.5, 0), yaw: 0 },
    { id: "elevator_panel", kind: "elevator_panel", roomId: "lobby", ...c(8, 1.15, 1.3), yaw: 0 },
    { id: "emergency_lever", kind: "emergency_lever", roomId: "emergency_exit", ...c(2, 1.4, 1.25), yaw: 0 },

    { id: "valve_key", kind: "valve_key", roomId: "central_servers", ...c(8, 6.2, 0.9), yaw: 0 },
    { id: "valve_1", kind: "valve", roomId: "pump_room", ...c(14.6, 11.2, 1.2), yaw: 0 },
    { id: "valve_2", kind: "valve", roomId: "west_offices", ...c(2.4, 7.6, 1.2), yaw: Math.PI / 2 },
    { id: "valve_3", kind: "valve", roomId: "filtration", ...c(8.5, 12.1, -0.1), yaw: 0 },
    { id: "drainage_hatch", kind: "drainage_hatch", roomId: "drainage_vault", ...c(8, 13.7, -0.8), yaw: 0 },

    { id: "tape_0", kind: "tape_spot", roomId: "north_loop", ...c(5.2, 3.6, 0.85), yaw: 0, meta: "0" },
    { id: "tape_1", kind: "tape_spot", roomId: "west_offices", ...c(3.5, 8.2, 0.85), yaw: 0.7, meta: "1" },
    { id: "tape_2", kind: "tape_spot", roomId: "east_offices", ...c(12.4, 6.4, 0.85), yaw: 1.4, meta: "2" },
    { id: "tape_3", kind: "tape_spot", roomId: "pump_room", ...c(13.5, 11.8, 0.85), yaw: 2.2, meta: "3" },
    { id: "anomaly_zero", kind: "anomaly_zero_spot", roomId: "abyss_alcove", ...c(3.6, 13.7, 0.9), yaw: 0 },
    { id: "abyss_hatch", kind: "abyss_hatch", roomId: "abyss_alcove", ...c(2.5, 14.0, 0.1), yaw: 0 },

    { id: "core_terminal", kind: "core_terminal", roomId: "control_core", ...c(15.4, 8.2, 1.15), yaw: -Math.PI / 2 },
    { id: "code_0", kind: "code_spot", roomId: "west_offices", x: 2 * cs + 0.16, y: 1.65, z: 6.5 * cs, yaw: Math.PI / 2, meta: "0" },
    { id: "code_1", kind: "code_spot", roomId: "central_servers", x: 8.5 * cs, y: 1.65, z: 5 * cs + 0.16, yaw: 0, meta: "1" },
    { id: "code_2", kind: "code_spot", roomId: "east_offices", x: 14 * cs - 0.16, y: 1.65, z: 8.5 * cs, yaw: -Math.PI / 2, meta: "2" },
    { id: "radio_1047", kind: "radio_1047", roomId: "maintenance", ...c(15.8, 3.2, 0.95), yaw: -Math.PI / 2, meta: "3" },

    { id: "pump_main", kind: "pump", roomId: "pump_room", ...c(13.4, 10.6, 1.15), yaw: 0, meta: "filtration" },
    { id: "pump_deep", kind: "pump", roomId: "central_servers", ...c(9.6, 8.6, 1.15), yaw: Math.PI, meta: "central_servers" },

    { id: "breaker_west", kind: "breaker", roomId: "west_offices", ...c(2.3, 5.5, 1.4), yaw: Math.PI / 2, meta: "west" },
    { id: "breaker_east", kind: "breaker", roomId: "maintenance", ...c(14.4, 2.5, 1.4), yaw: Math.PI / 2, meta: "east" },

    { id: "recharge_1", kind: "recharge_station", roomId: "lobby", ...c(9.2, 1.9, 1.3), yaw: -Math.PI / 2 },
    { id: "recharge_2", kind: "recharge_station", roomId: "control_core", ...c(15.2, 6.5, 1.3), yaw: 0 },

    { id: "hide_1", kind: "hiding_locker", roomId: "lockers", ...c(1.3, 10.6, 0), yaw: Math.PI / 2 },
    { id: "hide_2", kind: "hiding_locker", roomId: "lockers", ...c(1.3, 12.1, 0), yaw: Math.PI / 2 },
    { id: "hide_3", kind: "hiding_locker", roomId: "maintenance", ...c(16.0, 2.4, 0), yaw: -Math.PI / 2 },
    { id: "hide_4", kind: "hiding_locker", roomId: "control_core", ...c(16.0, 9.2, 0), yaw: -Math.PI / 2 },

    { id: "lifeguard_chair", kind: "lifeguard_chair", roomId: "filtration", ...c(5.6, 11.4, -0.85), yaw: Math.PI * 0.25 },
    { id: "mirror_spot", kind: "mirror_spot", roomId: "lockers", x: 4 * cs - 0.18, y: 1.45, z: 11.5 * cs, yaw: -Math.PI / 2 },
    { id: "duck_37", kind: "duck_spot", roomId: chosenDuck.roomId, x: chosenDuck.x, y: chosenDuck.y, z: chosenDuck.z, yaw: rng.range(0, Math.PI * 2) },

    { id: "anom_01", kind: "anomaly_spot", roomId: "north_loop", ...c(4.5, 3.8, 0.8), yaw: 0 },
    { id: "anom_02", kind: "anomaly_spot", roomId: "north_loop", ...c(11.8, 3.8, 0.8), yaw: 0 },
    { id: "anom_03", kind: "anomaly_spot", roomId: "west_offices", ...c(3.8, 6.5, 0.8), yaw: 0 },
    { id: "anom_04", kind: "anomaly_spot", roomId: "west_offices", ...c(4.4, 8.6, 0.8), yaw: 0 },
    { id: "anom_05", kind: "anomaly_spot", roomId: "central_servers", ...c(7.2, 6.6, 0.8), yaw: 0 },
    { id: "anom_06", kind: "anomaly_spot", roomId: "central_servers", ...c(9.5, 7.6, 0.8), yaw: 0 },
    { id: "anom_07", kind: "anomaly_spot", roomId: "east_offices", ...c(12.2, 6.2, 0.8), yaw: 0 },
    { id: "anom_08", kind: "anomaly_spot", roomId: "east_offices", ...c(12.6, 8.6, 0.8), yaw: 0 },
    { id: "anom_09", kind: "anomaly_spot", roomId: "lockers", ...c(2.4, 11.4, 0.9), yaw: 0 },
    { id: "anom_10", kind: "anomaly_spot", roomId: "filtration", ...c(7.4, 11.2, 0.2), yaw: 0 },
    { id: "anom_11", kind: "anomaly_spot", roomId: "filtration", ...c(10.2, 11.6, 0.2), yaw: 0 },
    { id: "anom_12", kind: "anomaly_spot", roomId: "pump_room", ...c(14.5, 11.2, 0.9), yaw: 0 },
    { id: "anom_13", kind: "anomaly_spot", roomId: "maintenance", ...c(15.2, 3.6, 0.9), yaw: 0 },
    { id: "anom_14", kind: "anomaly_spot", roomId: "control_core", ...c(15.2, 7.2, 0.9), yaw: 0 },
    { id: "anom_15", kind: "anomaly_spot", roomId: "emergency_exit", ...c(2.2, 2.0, 0.9), yaw: 0 },
    { id: "anom_16", kind: "anomaly_spot", roomId: "drainage_vault", ...c(8.5, 13.6, 0.1), yaw: 0 },

    { id: "ent_spawn_1", kind: "entity_spawn", roomId: "filtration", ...c(8.5, 11.5, -0.85), yaw: Math.PI },
    { id: "ent_spawn_2", kind: "entity_spawn", roomId: "east_offices", ...c(12.5, 8.0, 0), yaw: -Math.PI / 2 },
    { id: "ent_spawn_3", kind: "entity_spawn", roomId: "west_offices", ...c(3.5, 8.0, 0), yaw: Math.PI / 2 },
    { id: "ent_spawn_4", kind: "entity_spawn", roomId: "central_servers", ...c(8.0, 8.5, 0), yaw: Math.PI },
  ];

  const layout: StratumLayout = { width: 18, depth: 16, cellSize: cs, rooms, doors, ramps, pois };
  const grid = new LayoutGrid(layout);

  grid.markOpenPassage(8, 2, 8, 3);
  grid.markOpenPassage(4, 4, 4, 5);
  grid.markOpenPassage(8, 4, 8, 5);
  grid.markOpenPassage(12, 4, 12, 5);
  grid.markOpenPassage(6, 9, 6, 10);
  grid.markOpenPassage(10, 9, 10, 10);
  grid.markOpenPassage(11, 11, 12, 11);
  grid.markOpenPassage(8, 12, 8, 13);

  return grid;
}
