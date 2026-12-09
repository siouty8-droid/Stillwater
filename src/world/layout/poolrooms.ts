import { CONFIG } from "../../config";
import type { Rng } from "../../core/Rng";
import { LayoutGrid } from "./LayoutGrid";
import type { DoorDef, PointOfInterest, RampDef, RoomDef, StratumLayout } from "./types";

/**
 * STRATE I — LES BASSINS (Poolrooms)
 * Architecture monumentale en double boucle autour d'un grand hall aquatique central,
 * arches lumineuses, bassin profond plongeable, vestiaires, douches, salle des pompes,
 * salle du noyau, sas d'urgence et alcôve abyssale.
 */
export function generatePoolroomsLayout(rng: Rng): LayoutGrid {
  const cs = CONFIG.cellSize;
  const rooms: RoomDef[] = [
    // Hall d'ascenseur principal (Nord-Centre : x=7..9, z=1..2)
    { id: "lobby", name: "Sas Ascenseur Principal", kind: "elevator_lobby", x: 7, z: 1, w: 3, h: 2, floorY: 0, ceilingY: 3.6, flooded: false, waterSurfaceY: -2, lightSlot: 0 },
    // Galerie Ouest (x=3..7, z=3..4 — connectée au lobby en x=7)
    { id: "west_gallery", name: "Galerie des Arches Ouest", kind: "arch_hall", x: 3, z: 3, w: 5, h: 2, floorY: 0, ceilingY: 4.4, flooded: false, waterSurfaceY: -2, lightSlot: 1, pillars: true, skylight: true },
    // Galerie Est (x=8..13, z=3..4 — connectée au lobby en x=8..9 et à west_gallery en x=7/8)
    { id: "east_gallery", name: "Galerie des Arches Est", kind: "arch_hall", x: 8, z: 3, w: 6, h: 2, floorY: 0, ceilingY: 4.4, flooded: false, waterSurfaceY: -2, lightSlot: 2, pillars: true, skylight: true },
    // Hall du Bassin Central (x=5..11, z=5..9)
    { id: "main_pool", name: "Grand Bassin Central", kind: "main_pool", x: 5, z: 5, w: 7, h: 5, floorY: 0, ceilingY: 5.2, flooded: true, waterSurfaceY: 0.42, lightSlot: 0, pillars: true, skylight: true },
    // Vestiaires Nord-Ouest (x=1..2, z=4..8)
    { id: "lockers", name: "Vestiaires Secteur A", kind: "lockers", x: 1, z: 4, w: 2, h: 5, floorY: 0, ceilingY: 3.4, flooded: false, waterSurfaceY: -2, lightSlot: 3 },
    // Cabines de douches (x=1..4, z=9..11)
    { id: "showers", name: "Douches Collectives", kind: "showers", x: 1, z: 9, w: 4, h: 3, floorY: 0, ceilingY: 3.4, flooded: true, waterSurfaceY: 0.14, lightSlot: 4 },
    // Salle des Pompes (x=14..16, z=4..7)
    { id: "pump_room", name: "Station de Pompage B1", kind: "pump_room", x: 14, z: 4, w: 3, h: 4, floorY: 0, ceilingY: 3.8, flooded: true, waterSurfaceY: 0.16, lightSlot: 5 },
    // Local Technique & Radio 104.7 (x=14..16, z=1..3)
    { id: "maintenance", name: "Local Technique Filtration", kind: "maintenance", x: 14, z: 1, w: 3, h: 3, floorY: 0, ceilingY: 3.4, flooded: false, waterSurfaceY: -2, lightSlot: 6 },
    // Bassin Profond Sud (x=5..11, z=10..12)
    { id: "deep_pool", name: "Bassin d'Immersion Profonde", kind: "deep_pool", x: 5, z: 10, w: 7, h: 3, floorY: -0.95, ceilingY: 4.8, flooded: true, waterSurfaceY: 0.45, lightSlot: 7, pillars: true, skylight: true },
    // Corridor Sud-Est (x=12..13, z=7..12)
    { id: "south_east_corr", name: "Coursive Est", kind: "corridor", x: 12, z: 7, w: 2, h: 6, floorY: 0, ceilingY: 3.6, flooded: false, waterSurfaceY: -2, lightSlot: 8 },
    // Salle du Noyau / Terminal (x=14..16, z=9..12)
    { id: "control_core", name: "Poste de Contrôle du Noyau", kind: "control_core", x: 14, z: 9, w: 3, h: 4, floorY: 0, ceilingY: 3.6, flooded: false, waterSurfaceY: -2, lightSlot: 0 },
    // Sas d'Évacuation d'Urgence (x=1..3, z=1..2)
    { id: "emergency_exit", name: "Monte-Charge d'Urgence", kind: "emergency_exit", x: 1, z: 1, w: 3, h: 2, floorY: 0, ceilingY: 3.5, flooded: false, waterSurfaceY: -2, lightSlot: 9 },
    // Caveau de Drainage (x=7..9, z=13..14)
    { id: "drainage_vault", name: "Collecteur de Drainage", kind: "drainage_vault", x: 7, z: 13, w: 3, h: 2, floorY: -0.95, ceilingY: 3.2, flooded: true, waterSurfaceY: 0.45, lightSlot: 10 },
    // Alcôve Abyssale (x=2..4, z=12..14)
    { id: "abyss_alcove", name: "Alcôve Liminale -00", kind: "abyss_alcove", x: 2, z: 12, w: 3, h: 3, floorY: 0, ceilingY: 4.6, flooded: true, waterSurfaceY: 0.22, lightSlot: 11 },
  ];

  const doors: DoorDef[] = [
    { id: "door_lockers_n", ax: 3, az: 4, bx: 2, bz: 4, kind: "standard", roomA: "west_gallery", roomB: "lockers" },
    { id: "door_lockers_showers", ax: 2, az: 8, bx: 2, bz: 9, kind: "standard", roomA: "lockers", roomB: "showers" },
    { id: "door_emerg", ax: 3, az: 3, bx: 3, bz: 2, kind: "locked_emergency", roomA: "west_gallery", roomB: "emergency_exit" },
    { id: "door_maint", ax: 13, az: 3, bx: 14, bz: 3, kind: "standard", roomA: "east_gallery", roomB: "maintenance" },
    { id: "door_pump", ax: 13, az: 4, bx: 14, bz: 4, kind: "fire", roomA: "east_gallery", roomB: "pump_room" },
    { id: "door_pump_maint", ax: 15, az: 3, bx: 15, bz: 4, kind: "standard", roomA: "maintenance", roomB: "pump_room" },
    { id: "door_pump_se", ax: 14, az: 7, bx: 13, bz: 7, kind: "standard", roomA: "pump_room", roomB: "south_east_corr" },
    { id: "door_core", ax: 13, az: 10, bx: 14, bz: 10, kind: "fire", roomA: "south_east_corr", roomB: "control_core" },
    { id: "door_abyss", ax: 3, az: 11, bx: 3, bz: 12, kind: "standard", roomA: "showers", roomB: "abyss_alcove" },
    // Porte 404 (Easter Egg sur le mur intérieur des vestiaires)
    { id: "door_404", ax: 1, az: 6, bx: 0, bz: 6, kind: "door404", roomA: "lockers", roomB: "lockers" },
  ];

  // Rampes douces entre le bassin central (y=0) et le bassin profond (y=-0.95)
  const ramps: RampDef[] = [
    { id: "ramp_deep_w", x: 6, z: 10, yLow: -0.95, yHigh: 0, slopeDir: "-z" },
    { id: "ramp_deep_e", x: 10, z: 10, yLow: -0.95, yHigh: 0, slopeDir: "-z" },
  ];

  const c = (gx: number, gz: number, y = 0) => ({ x: (gx + 0.5) * cs, y, z: (gz + 0.5) * cs });

  const duckSpots = [
    { roomId: "lockers", ...c(1.3, 4.3, 1.55) },
    { roomId: "showers", ...c(1.3, 10.7, 0.9) },
    { roomId: "pump_room", ...c(16.0, 6.2, 1.15) },
    { roomId: "abyss_alcove", ...c(2.4, 13.8, 0.75) },
  ];
  const chosenDuck = rng.pick(duckSpots);

  const pois: PointOfInterest[] = [
    // Spawn & Ascenseur principal (Fin 1)
    { id: "spawn", kind: "player_spawn", roomId: "lobby", ...c(8, 1.5, 0), yaw: 0 },
    { id: "elevator_panel", kind: "elevator_panel", roomId: "lobby", ...c(8, 1.15, 1.3), yaw: 0 },

    // Monte-charge d'urgence (Fin 2)
    { id: "emergency_lever", kind: "emergency_lever", roomId: "emergency_exit", ...c(2, 1.4, 1.25), yaw: 0 },

    // Clé de vanne + 3 Vannes + Trappe de drainage (Fin 3)
    { id: "valve_key", kind: "valve_key", roomId: "maintenance", ...c(15.2, 1.6, 0.9), yaw: 0 },
    { id: "valve_1", kind: "valve", roomId: "pump_room", ...c(15.4, 5.5, 1.2), yaw: Math.PI / 2 },
    { id: "valve_2", kind: "valve", roomId: "showers", ...c(1.4, 9.6, 1.2), yaw: -Math.PI / 2 },
    { id: "valve_3", kind: "valve", roomId: "deep_pool", ...c(8, 12.0, -0.2), yaw: 0 },
    { id: "drainage_hatch", kind: "drainage_hatch", roomId: "drainage_vault", ...c(8, 13.7, -0.9), yaw: 0 },

    // 4 Bandes Magnétiques + Anomalie #0 + Trappe Strate -1 (Fin 4)
    { id: "tape_0", kind: "tape_spot", roomId: "west_gallery", ...c(4.2, 3.5, 0.85), yaw: 0.4, meta: "0" },
    { id: "tape_1", kind: "tape_spot", roomId: "lockers", ...c(1.6, 7.2, 0.85), yaw: 1.2, meta: "1" },
    { id: "tape_2", kind: "tape_spot", roomId: "pump_room", ...c(14.8, 6.8, 0.85), yaw: -0.5, meta: "2" },
    { id: "tape_3", kind: "tape_spot", roomId: "control_core", ...c(15.4, 11.4, 0.85), yaw: 2.1, meta: "3" },
    { id: "anomaly_zero", kind: "anomaly_zero_spot", roomId: "abyss_alcove", ...c(3.4, 13.4, 0.95), yaw: 0 },
    { id: "abyss_hatch", kind: "abyss_hatch", roomId: "abyss_alcove", ...c(2.6, 14.0, 0.1), yaw: 0 },

    // Terminal du Noyau + 4 indices de code (Fin 5) — gravures plaquées contre la face intérieure des murs
    { id: "core_terminal", kind: "core_terminal", roomId: "control_core", ...c(15.3, 10.5, 1.15), yaw: -Math.PI / 2 },
    { id: "code_0", kind: "code_spot", roomId: "west_gallery", x: 5.5 * cs, y: 1.75, z: 3 * cs + 0.16, yaw: 0, meta: "0" },
    { id: "code_1", kind: "code_spot", roomId: "showers", x: 1 * cs + 0.16, y: 1.75, z: 10.5 * cs, yaw: Math.PI / 2, meta: "1" },
    { id: "code_2", kind: "code_spot", roomId: "east_gallery", x: 12.5 * cs, y: 1.75, z: 3 * cs + 0.16, yaw: 0, meta: "2" },
    { id: "radio_1047", kind: "radio_1047", roomId: "maintenance", ...c(15.8, 2.2, 0.95), yaw: -Math.PI / 2, meta: "3" },

    // Pompes de vidange (2)
    { id: "pump_main", kind: "pump", roomId: "pump_room", ...c(15.0, 4.6, 1.15), yaw: 0, meta: "main_pool" },
    { id: "pump_deep", kind: "pump", roomId: "south_east_corr", ...c(12.6, 11.4, 1.15), yaw: Math.PI, meta: "deep_pool" },

    // Disjoncteurs (2)
    { id: "breaker_west", kind: "breaker", roomId: "lockers", ...c(2.2, 5.2, 1.4), yaw: -Math.PI / 2, meta: "west" },
    { id: "breaker_east", kind: "breaker", roomId: "maintenance", ...c(14.3, 1.6, 1.4), yaw: Math.PI / 2, meta: "east" },

    // Bornes de recharge Caméscope/Flash (2)
    { id: "recharge_1", kind: "recharge_station", roomId: "lobby", ...c(9.2, 2.0, 1.3), yaw: -Math.PI / 2 },
    { id: "recharge_2", kind: "recharge_station", roomId: "control_core", ...c(14.4, 12.0, 1.3), yaw: Math.PI / 2 },

    // Cachettes (5)
    { id: "hide_1", kind: "hiding_locker", roomId: "lockers", ...c(1.2, 4.8, 0), yaw: Math.PI / 2 },
    { id: "hide_2", kind: "hiding_locker", roomId: "lockers", ...c(1.2, 7.8, 0), yaw: Math.PI / 2 },
    { id: "hide_3", kind: "hiding_shower", roomId: "showers", ...c(1.3, 10.6, 0), yaw: Math.PI / 2 },
    { id: "hide_4", kind: "hiding_locker", roomId: "maintenance", ...c(16.0, 1.5, 0), yaw: -Math.PI / 2 },
    { id: "hide_5", kind: "hiding_locker", roomId: "control_core", ...c(16.0, 9.6, 0), yaw: -Math.PI / 2 },

    // Easter Eggs : Chaise Maître-Nageur, Miroir Retardé, Canard #37
    { id: "lifeguard_chair", kind: "lifeguard_chair", roomId: "main_pool", ...c(5.6, 5.6, 0), yaw: Math.PI * 0.25 },
    { id: "mirror_spot", kind: "mirror_spot", roomId: "lockers", x: 3 * cs - 0.18, y: 1.45, z: 6.5 * cs, yaw: -Math.PI / 2 },
    { id: "duck_37", kind: "duck_spot", roomId: chosenDuck.roomId, x: chosenDuck.x, y: chosenDuck.y, z: chosenDuck.z, yaw: rng.range(0, Math.PI * 2) },

    // 18 emplacements d'anomalies bien répartis (solvables et atteignables)
    { id: "anom_01", kind: "anomaly_spot", roomId: "west_gallery", ...c(4.5, 4.0, 0.8), yaw: 0 },
    { id: "anom_02", kind: "anomaly_spot", roomId: "east_gallery", ...c(11.5, 4.0, 0.8), yaw: 0 },
    { id: "anom_03", kind: "anomaly_spot", roomId: "main_pool", ...c(7.2, 6.8, 0.7), yaw: 0 },
    { id: "anom_04", kind: "anomaly_spot", roomId: "main_pool", ...c(9.8, 6.4, 0.7), yaw: 0 },
    { id: "anom_05", kind: "anomaly_spot", roomId: "main_pool", ...c(8.4, 8.6, 0.7), yaw: 0 },
    { id: "anom_06", kind: "anomaly_spot", roomId: "lockers", ...c(2.0, 5.6, 0.9), yaw: 0 },
    { id: "anom_07", kind: "anomaly_spot", roomId: "lockers", ...c(2.0, 8.0, 0.9), yaw: 0 },
    { id: "anom_08", kind: "anomaly_spot", roomId: "showers", ...c(2.6, 10.1, 0.8), yaw: 0 },
    { id: "anom_09", kind: "anomaly_spot", roomId: "pump_room", ...c(15.2, 6.2, 0.9), yaw: 0 },
    { id: "anom_10", kind: "anomaly_spot", roomId: "maintenance", ...c(15.3, 2.7, 0.9), yaw: 0 },
    { id: "anom_11", kind: "anomaly_spot", roomId: "deep_pool", ...c(7.5, 11.4, 0.3), yaw: 0 },
    { id: "anom_12", kind: "anomaly_spot", roomId: "deep_pool", ...c(10.4, 11.6, 0.3), yaw: 0 },
    { id: "anom_13", kind: "anomaly_spot", roomId: "south_east_corr", ...c(12.8, 9.4, 0.9), yaw: 0 },
    { id: "anom_14", kind: "anomaly_spot", roomId: "control_core", ...c(15.2, 11.6, 0.9), yaw: 0 },
    { id: "anom_15", kind: "anomaly_spot", roomId: "emergency_exit", ...c(2.2, 2.0, 0.9), yaw: 0 },
    { id: "anom_16", kind: "anomaly_spot", roomId: "drainage_vault", ...c(8.5, 13.5, 0.1), yaw: 0 },
    { id: "anom_17", kind: "anomaly_spot", roomId: "west_gallery", ...c(6.0, 3.6, 0.8), yaw: 0 },
    { id: "anom_18", kind: "anomaly_spot", roomId: "east_gallery", ...c(12.4, 4.2, 0.8), yaw: 0 },

    // Spawns d'entités (loin du lobby)
    { id: "ent_spawn_1", kind: "entity_spawn", roomId: "deep_pool", ...c(8.5, 11.5, -0.95), yaw: Math.PI },
    { id: "ent_spawn_2", kind: "entity_spawn", roomId: "pump_room", ...c(15.5, 5.5, 0), yaw: -Math.PI / 2 },
    { id: "ent_spawn_3", kind: "entity_spawn", roomId: "showers", ...c(2.4, 10.5, 0), yaw: 0 },
    { id: "ent_spawn_4", kind: "entity_spawn", roomId: "main_pool", ...c(10.5, 8.5, 0), yaw: Math.PI },
  ];

  const layout: StratumLayout = { width: 18, depth: 16, cellSize: cs, rooms, doors, ramps, pois };
  const grid = new LayoutGrid(layout);

  // Passages ouverts (grandes arches sans porte) entre lobby, galeries, bassins et couloirs
  grid.markOpenPassage(7, 2, 7, 3);
  grid.markOpenPassage(8, 2, 8, 3);
  grid.markOpenPassage(9, 2, 9, 3);
  grid.markOpenPassage(7, 3, 8, 3);
  grid.markOpenPassage(7, 4, 8, 4);
  // Galeries -> Grand Bassin
  grid.markOpenPassage(5, 4, 5, 5);
  grid.markOpenPassage(6, 4, 6, 5);
  grid.markOpenPassage(8, 4, 8, 5);
  grid.markOpenPassage(10, 4, 10, 5);
  grid.markOpenPassage(11, 4, 11, 5);
  // Grand Bassin -> Douches & Coursive Est
  grid.markOpenPassage(4, 9, 5, 9);
  grid.markOpenPassage(11, 8, 12, 8);
  grid.markOpenPassage(11, 9, 12, 9);
  // Grand Bassin -> Bassin Profond (via les deux rampes)
  grid.markOpenPassage(6, 9, 6, 10);
  grid.markOpenPassage(10, 9, 10, 10);
  // Bassin Profond -> Coursive Est & Caveau de Drainage
  grid.markOpenPassage(11, 11, 12, 11);
  grid.markOpenPassage(8, 12, 8, 13);
  grid.markOpenPassage(9, 12, 9, 13);

  return grid;
}
