export interface StickResult {
  /** Input sumbu X ternormalisasi [-1, 1] setelah deadzone & kurva respons */
  x: number;
  /** Input sumbu Y ternormalisasi [-1, 1] setelah deadzone & kurva respons */
  y: number;
  /** Posisi visual knob di dalam ring (piksel relatif terhadap pusat) */
  kx: number;
  /** Posisi visual knob di dalam ring (piksel relatif terhadap pusat) */
  ky: number;
  /** Kekuatan input efektif [0, 1] */
  mag: number;
  /** Sudut arah dalam radian (atan2(y, x)) */
  angle: number;
  /** Aktif saat pengguna mendorong penuh ke tepi ring */
  sprint: boolean;
}

/**
 * Menghitung vektor joystick halus dengan deadzone radial & kurva eksponensial
 * supaya jalan pelan dan belok skuter presisi tanpa lonjakan tiba-tiba.
 */
export function computeStickVector(
  dx: number,
  dy: number,
  maxRadius: number,
  deadzone = 0.14,
  curve = 1.35,
  sprintAt = 0.94
): StickResult {
  const dist = Math.hypot(dx, dy);
  if (dist < 1e-5 || maxRadius <= 0) {
    return { x: 0, y: 0, kx: 0, ky: 0, mag: 0, angle: 0, sprint: false };
  }
  const ux = dx / dist;
  const uy = dy / dist;
  const raw = Math.min(1, dist / maxRadius);
  const clampedDist = Math.min(dist, maxRadius);
  const kx = ux * clampedDist;
  const ky = uy * clampedDist;

  if (raw <= deadzone) {
    return { x: 0, y: 0, kx: kx * 0.45, ky: ky * 0.45, mag: 0, angle: Math.atan2(uy, ux), sprint: false };
  }

  const lin = Math.min(1, (raw - deadzone) / Math.max(0.01, 1 - deadzone));
  const curved = Math.pow(lin, curve);
  return {
    x: ux * curved,
    y: uy * curved,
    kx,
    ky,
    mag: curved,
    angle: Math.atan2(uy, ux),
    sprint: raw >= sprintAt,
  };
}

/**
 * Joystick mengambang: bila jempol tertarik melewati radius ring,
 * pusat ring ikut bergeser halus mengikuti jempol agar kontrol tidak mentok.
 */
export function followOrigin(
  cx: number,
  cy: number,
  px: number,
  py: number,
  maxRadius: number,
  slack = 1.12
): { cx: number; cy: number } {
  const dx = px - cx;
  const dy = py - cy;
  const dist = Math.hypot(dx, dy);
  const limit = maxRadius * slack;
  if (dist <= limit || dist < 1e-5) return { cx, cy };
  const pull = dist - limit;
  return {
    cx: cx + (dx / dist) * pull,
    cy: cy + (dy / dist) * pull,
  };
}

/**
 * Membatasi posisi pusat joystick di dalam kotak batas kontrol bawah-kiri
 * agar ring stir tidak pernah naik ke bagian atas layar saat digeser.
 */
export function clampOrigin(
  cx: number,
  cy: number,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number
): { cx: number; cy: number } {
  return {
    cx: Math.max(minX, Math.min(maxX, cx)),
    cy: Math.max(minY, Math.min(maxY, cy)),
  };
}

