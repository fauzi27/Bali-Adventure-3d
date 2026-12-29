import type { Road } from "./world";

export const ROAD_SPEED = [22, 15, 13, 12, 10, 8.5, 7, 5, 4, 3, 0, 0, 9];
/** Redundant low-elevation OSM stub ramps (1.9..3.2 m) overlapping Nusa Dua main toll decks. */
export const TOLL_SKIP_ROADS = new Set<number>([12295, 12296, 12297]);

/**
 * Exact OSM road indices for the dedicated outer-left `KHUSUS MOTOR` decks on Tol Bali Mandara:
 * - 2386: Nusa Dua -> Ngurah Rai / Benoa (northbound, left/west deck)
 * - 2385: Ngurah Rai / Benoa -> Nusa Dua (southbound, left/east deck)
 * - 1767: Benoa -> Ngurah Rai (westbound, left/south deck)
 * - 1652: Ngurah Rai -> Benoa (eastbound, left/north deck)
 */
export const TOLL_MOTO_ROADS = new Set<number>([2385, 2386, 1652, 1767]);

/** Returns true when a Tol Bali Mandara road segment is a dedicated motorcycle (`KHUSUS MOTOR`) lane. */
export function isMotoTollRoad(roadIndex: number, road: Pick<Road, "c" | "lanes">): boolean {
  return road.c === 0 && (TOLL_MOTO_ROADS.has(roadIndex) || road.lanes === 1);
}

/** Enforces Indonesian (Bali) road access rules for AI traffic agents. */
export function canAgentUseRoad(
  isCar: boolean,
  isPed: boolean,
  roadIndex: number,
  road: Pick<Road, "c" | "br" | "w" | "lanes">,
): boolean {
  if (TOLL_SKIP_ROADS.has(roadIndex)) return false;
  if (isPed) {
    // Pedestrians stay off toll viaducts, bridges, and high-speed arterials
    return road.c >= 3 && road.c !== 12 && !road.br;
  }
  if (road.c === 0) {
    const motoLane = isMotoTollRoad(roadIndex, road);
    return isCar ? !motoLane : motoLane;
  }
  if (isCar) {
    return road.w >= 4.4 && (road.c <= 6 || road.c === 12);
  }
  // Motorcycles can use drivable roads down to gang/local (exclude footpaths/steps)
  return road.c <= 8 || road.c === 12;
}

/**
 * Computes lateral offset (meters) where POSITIVE = LEFT side of travel direction
 * (matching Indonesian Left-Hand Traffic and Game.ts `(uz, -ux)` perpendicular vector).
 */
export function computeLaneOffset(
  roadWidth: number,
  isOneWay: boolean,
  isToll: boolean,
  isMotoToll: boolean,
  isCar: boolean,
  isPed: boolean,
  laneSeed: number,
): number {
  const s = Math.max(0, Math.min(1, laneSeed));
  if (isPed) return roadWidth * 0.5 + 0.72;
  if (isToll) {
    if (isMotoToll) {
      // Dedicated motorcycle lane: stay neatly on the left half
      return roadWidth * (0.08 + s * 0.16);
    }
    // Two-lane one-way car deck: left cruising lane (+0.20*w), right overtaking lane (-0.20*w)
    return s < 0.62 ? roadWidth * 0.2 : -roadWidth * 0.2;
  }
  if (isOneWay) {
    // Keep motorcycles/scooters on the left slow lane, cars split cleanly across lanes
    if (!isCar) return roadWidth * (0.22 + s * 0.14);
    return s < 0.6 ? roadWidth * 0.19 : -roadWidth * 0.19;
  }
  // Standard two-way Indonesian road: strictly LEFT side (positive offset)
  if (isCar) return roadWidth * 0.2;
  // Motorcycles hug the outer-left side so faster cars pass safely on their right
  return roadWidth * (0.31 + s * 0.08);
}

/** Target speed (m/s) obeying Indonesian toll limits (car 80 km/h, moto 40 km/h) and toll plaza slowdown. */
export function computeTargetSpeed(
  roadClass: number,
  isCar: boolean,
  isPed: boolean,
  isMotoToll: boolean,
  laneSeed: number,
  nearTollGate: boolean,
): number {
  if (isPed) return 1.25;
  let v: number;
  if (roadClass === 0) {
    // Tol Bali Mandara speed limits: motor max 40 km/h (11.1 m/s), car max 80 km/h (22.2 m/s)
    v = isMotoToll ? 8.8 + laneSeed * 2.2 : 16.5 + laneSeed * 5.2;
  } else {
    const base = ROAD_SPEED[roadClass] ?? 7;
    v = base * (isCar ? 0.78 : 0.68 + laneSeed * 0.22);
  }
  if (nearTollGate) {
    v = Math.min(v, isCar ? 4.8 : 4.2);
  }
  return v;
}

export type TollViolation = "none" | "wrong-way" | "moto-in-car-lane" | "car-in-moto-lane";

/** Detects if a player riding a land vehicle violates Tol Bali Mandara lane/direction rules. */
export function checkTollRuleViolation(
  roadIndex: number,
  road: Pick<Road, "c" | "ow" | "lanes">,
  vehicleYaw: number,
  segmentYaw: number,
  isCar: boolean,
  speed: number,
): TollViolation {
  if (road.c !== 0 || Math.abs(speed) < 3.5) return "none";
  if (road.ow) {
    const dot = Math.cos(vehicleYaw - segmentYaw);
    if (dot < -0.4) return "wrong-way";
  }
  const motoLane = isMotoTollRoad(roadIndex, road);
  if (motoLane && isCar) return "car-in-moto-lane";
  if (!motoLane && !isCar) return "moto-in-car-lane";
  return "none";
}
