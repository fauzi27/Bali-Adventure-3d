import type { Road } from "./world";

/** Standard Indonesian car lane width (~3.2 m) × 2.5 => wide dual one-way Bypass carriageway. */
export const BYPASS_CAR_LANE = 3.2;
export const BYPASS_CARRIAGEWAY_WIDTH = 8.0;
/** Minimum clearance (m) between any building footprint and the outer edge of Jalan Bypass Ngurah Rai. */
export const BYPASS_BUILDING_SETBACK = 2.0;

export type BypassStorefrontKind = "alfamart" | "indomaret" | "pertamina" | "bca" | "ruko" | "ruko-resto";

const STOREFRONT_CYCLE: BypassStorefrontKind[] = [
  "alfamart",
  "ruko",
  "pertamina",
  "bca",
  "indomaret",
  "ruko-resto",
];

/** Returns true when an OSM road segment belongs to Jalan Bypass Ngurah Rai surface dual carriageway. */
export function isBypassRoad(road: Pick<Road, "c" | "br" | "ow">, name: string): boolean {
  return !road.br && road.c === 1 && /by\s*pass/i.test(name);
}

/** Widens each one-way Bypass carriageway to 2.5x car lane width (min 8.0 m). */
export function computeBypassWidth(currentWidth: number): number {
  return Math.max(currentWidth, BYPASS_CARRIAGEWAY_WIDTH);
}

/** Returns true when a point lies closer than `setback` meters from a road's outer edge. */
export function isBypassSetbackViolation(
  distFromCenter: number,
  roadWidth: number,
  setback = BYPASS_BUILDING_SETBACK,
): boolean {
  return distFromCenter < roadWidth * 0.5 + setback;
}

/**
 * Computes central median width between two opposite Bypass carriageways separated by `centerSep`.
 * Returns `null` if the separation is too narrow or too wide to represent a median strip.
 */
export function computeMedianWidth(
  centerSep: number,
  carriagewayWidth = BYPASS_CARRIAGEWAY_WIDTH,
): number | null {
  if (centerSep < carriagewayWidth - 0.5 || centerSep > carriagewayWidth + 8.5) return null;
  const gap = centerSep - carriagewayWidth;
  return Math.max(0.85, Math.min(3.2, gap));
}

/** Deterministic storefront rhythm along Jalan Bypass Ngurah Rai (Tuban – Jimbaran – Nusa Dua). */
export function pickBypassStorefrontKind(slotIndex: number): BypassStorefrontKind {
  const idx = ((slotIndex % STOREFRONT_CYCLE.length) + STOREFRONT_CYCLE.length) % STOREFRONT_CYCLE.length;
  return STOREFRONT_CYCLE[idx];
}

/** Recommended building center offset from road centerline so storefront front sits >= 2 m behind outer curb. */
export function storefrontOffset(roadWidth: number, kind: BypassStorefrontKind): number {
  const sidewalkW = 2.0;
  const frontApron = kind === "pertamina" ? 2.6 : 2.8;
  const halfDepth = kind === "pertamina" ? 5.2 : kind === "bca" ? 5.5 : 4.8;
  return roadWidth * 0.5 + sidewalkW + frontApron + halfDepth;
}

/** Minimum distance from building centerline to road edge (always >= BYPASS_BUILDING_SETBACK). */
export function storefrontFrontClearance(roadWidth: number, kind: BypassStorefrontKind): number {
  const halfDepth = kind === "pertamina" ? 5.2 : kind === "bca" ? 5.5 : 4.8;
  return storefrontOffset(roadWidth, kind) - halfDepth - roadWidth * 0.5;
}
