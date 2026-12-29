import * as THREE from "three";
import { bake, box, cyl, part } from "./geo";
import { cap, chain, ell, mirror, Prim, sculpt } from "./sdf";
type V = [number, number, number];
const PT = "#6f8076", PD = "#55675f", PL = "#8b9a8e";

/** Kresna berdiri dan Arjuna berlutut memegang busur, menghadap +z, tinggi 9,6 m */
export function krishnaArjuna() {
  const K = -1.75, P: Prim[] = [], sh = (p: V): V => [p[0] + K, p[1], p[2]];
  P.push(...mirror((s) => [ell(sh([s * 0.62, 0.16, 0.32]), [0.3, 0.2, 0.55], PD), cap(sh([s * 0.6, 0.3, 0.02]), sh([s * 0.58, 1.95, 0.05]), 0.25, 0.37, PT, 0.1), cap(sh([s * 0.58, 1.95, 0.08]), sh([s * 0.45, 4.1, 0]), 0.42, 0.66, PT, 0.25), ell(sh([s * 0.6, 0.62, 0.02]), [0.34, 0.1, 0.34], PL, 0.04)]));
  P.push(cap(sh([0, 4.35, 0]), sh([0, 2.7, -0.05]), 0.86, 0.95, PD, 0.35), ell(sh([0, 4.35, 0.05]), [1.02, 0.2, 0.74], PL, 0.06), cap(sh([0.02, 4.2, 0.72]), sh([0.06, 1.5, 0.78]), 0.27, 0.13, PL, 0.12), cap(sh([-0.62, 4.1, 0.45]), sh([-0.95, 2.2, 0.4]), 0.22, 0.1, PL, 0.12), cap(sh([0.62, 4.1, 0.45]), sh([1.0, 2.4, 0.3]), 0.22, 0.1, PL, 0.12));
  P.push(ell(sh([0, 5.2, 0.02]), [0.78, 1.0, 0.55], PT, 0.3), ell(sh([-0.36, 6.05, 0.22]), [0.6, 0.48, 0.46], PT, 0.25), ell(sh([0.36, 6.05, 0.22]), [0.6, 0.48, 0.46], PT, 0.25), ell(sh([0, 6.25, -0.1]), [1.18, 0.55, 0.5], PT, 0.3), ell(sh([-1.22, 6.38, 0]), [0.42, 0.42, 0.42], PT, 0.2), ell(sh([1.22, 6.38, 0]), [0.42, 0.42, 0.42], PT, 0.2), ell(sh([0, 6.52, 0.32]), [0.78, 0.13, 0.34], PL, 0.05, [0.5, 0, 0]), ell(sh([0, 6.2, 0.62]), [0.2, 0.26, 0.09], PL, 0.05));
  P.push(cap(sh([-1.3, 6.3, 0]), sh([-1.78, 5.05, 0.25]), 0.33, 0.27, PT, 0.12), cap(sh([-1.78, 5.05, 0.25]), sh([-0.62, 5.62, 0.95]), 0.27, 0.17, PT, 0.1), ell(sh([-0.42, 5.75, 0.98]), [0.24, 0.2, 0.15], PT, 0.06), cap(sh([-0.32, 5.86, 1.0]), sh([-0.18, 6.25, 1.0]), 0.06, 0.04, PT, 0.03), ell(sh([-1.45, 5.75, 0.08]), [0.42, 0.13, 0.42], PL, 0.04, [0, 0, -0.35]));
  P.push(cap(sh([1.3, 6.3, 0]), sh([1.72, 5.0, 0.12]), 0.33, 0.27, PT, 0.12), cap(sh([1.72, 5.0, 0.12]), sh([1.42, 3.95, 0.62]), 0.27, 0.17, PT, 0.1), ell(sh([1.38, 3.8, 0.66]), [0.2, 0.26, 0.17], PT, 0.06), cap(sh([1.45, 3.4, -0.45]), sh([1.62, 6.9, -0.62]), 0.17, 0.26, PD, 0.05), ell(sh([1.5, 5.7, 0.06]), [0.42, 0.13, 0.42], PL, 0.04, [0, 0, 0.35]));
  const head = (x: number, y: number, z: number, k: number, tilt = 0): Prim[] => { const q = (a: number, b: number, c: number): V => [x + a * k, y + b * k, z + c * k]; void tilt; return [cap(q(0, -0.75, -0.02), q(0, -0.3, 0), 0.25 * k, 0.22 * k, PT, 0.1), ell(q(0, 0, 0), [0.43 * k, 0.54 * k, 0.46 * k], PT, 0.08), ell(q(0, -0.28, 0.16), [0.27 * k, 0.24 * k, 0.26 * k], PT, 0.08), ell(q(0, 0.0, 0.47), [0.07 * k, 0.17 * k, 0.1 * k], PT, 0.05), ell(q(0, -0.24, 0.42), [0.15 * k, 0.045 * k, 0.06 * k], PD, 0.02), ...mirror((s) => [ell(q(s * 0.17, 0.07, 0.4), [0.1 * k, 0.05 * k, 0.06 * k], PD, 0.02), ell(q(s * 0.17, 0.17, 0.41), [0.14 * k, 0.035 * k, 0.07 * k], PT, 0.03, [0, 0, s * 0.18]), ell(q(s * 0.47, -0.08, 0), [0.08 * k, 0.24 * k, 0.12 * k], PL, 0.04), ell(q(s * 0.56, 0.42, -0.12), [0.1 * k, 0.38 * k, 0.2 * k], PL, 0.05, [0, 0, -s * 0.38])]), ell(q(0, 0.4, 0), [0.55 * k, 0.15 * k, 0.56 * k], PL, 0.04), ell(q(0, 0.42, 0.5), [0.17 * k, 0.24 * k, 0.09 * k], PL, 0.04), ell(q(0, 0.68, -0.02), [0.45 * k, 0.22 * k, 0.45 * k], PT, 0.04), ell(q(0, 0.95, -0.04), [0.34 * k, 0.17 * k, 0.34 * k], PL, 0.04), ell(q(0, 1.17, -0.05), [0.24 * k, 0.14 * k, 0.24 * k], PT, 0.04), cap(q(0, 1.25, -0.05), q(0, 1.72, -0.05), 0.13 * k, 0.03 * k, PL, 0.05), ell(q(0, -0.25, -0.38), [0.42 * k, 0.6 * k, 0.24 * k], PD, 0.15)]; };
  P.push(...head(K, 7.72, 0.12, 1.08));
  const A = 1.75; // Arjuna
  P.push(ell([A - 0.75, 0.18, 1.0], [0.3, 0.2, 0.52], PD), cap([A - 0.75, 0.3, 0.75], [A - 0.72, 1.85, 0.85], 0.25, 0.36, PT, 0.1), cap([A - 0.72, 1.85, 0.82], [A - 0.1, 1.55, -0.35], 0.4, 0.58, PT, 0.2), cap([A + 0.35, 1.45, -0.35], [A + 0.85, 0.38, 0.55], 0.56, 0.36, PT, 0.2), cap([A + 0.85, 0.35, 0.5], [A + 1.35, 0.25, -0.85], 0.33, 0.2, PT, 0.12), ell([A + 0.1, 1.5, -0.35], [0.88, 0.5, 0.7], PD, 0.25), ell([A + 0.8, 0.22, -0.2], [1.45, 0.24, 0.95], PD, 0.2), cap([A - 0.1, 1.6, 0.3], [A - 0.05, 0.4, 0.75], 0.3, 0.2, PL, 0.12));
  P.push(ell([A + 0.08, 2.45, -0.18], [0.68, 0.86, 0.5], PT, 0.25), ell([A - 0.25, 3.15, 0.02], [0.52, 0.42, 0.42], PT, 0.2), ell([A + 0.38, 3.15, 0.02], [0.52, 0.42, 0.42], PT, 0.2), ell([A + 0.06, 3.35, -0.2], [1.02, 0.44, 0.44], PT, 0.25), ell([A - 0.98, 3.45, -0.1], [0.36, 0.36, 0.36], PT, 0.15), ell([A + 1.1, 3.45, -0.1], [0.36, 0.36, 0.36], PT, 0.15), ell([A + 0.06, 3.58, 0.14], [0.66, 0.11, 0.3], PL, 0.04, [0.5, 0, 0]), ell([A + 0.05, 1.95, -0.2], [0.8, 0.15, 0.62], PL, 0.05));
  P.push(cap([A - 1.02, 3.38, -0.05], [A - 1.05, 2.45, 0.5], 0.28, 0.22, PT, 0.1), cap([A - 1.05, 2.45, 0.5], [A + 0.1, 2.3, 0.85], 0.22, 0.14, PT, 0.08), ell([A + 0.25, 2.32, 0.87], [0.2, 0.15, 0.14], PT, 0.05), cap([A + 1.15, 3.38, -0.05], [A + 1.72, 2.62, 0.2], 0.28, 0.22, PT, 0.1), cap([A + 1.72, 2.62, 0.2], [A + 1.12, 2.55, 0.95], 0.22, 0.14, PT, 0.08), ell([A + 1.03, 2.6, 1.02], [0.17, 0.2, 0.17], PT, 0.05));
  P.push(...head(A + 0.05, 4.4, 0.02, 0.95)); P.push(...chain([[A + 1.0, 0.25, 0.95], [A + 1.2, 1.2, 1.12], [A + 1.02, 2.6, 1.02], [A + 1.28, 4.1, 1.12], [A + 1.12, 5.35, 1.0], [A + 1.45, 5.85, 0.95]], [0.07, 0.1, 0.12, 0.1, 0.07, 0.05], PD, 0.04));
  return sculpt(P, [-4.1, -0.1, -1.7], [4.1, 9.75, 1.95], 0.093, (x, y, z) => (y < 4.3 ? 0.03 * Math.sin(x * 9 + Math.sin(y * 1.7) * 2 + z * 3) * Math.min(1, y) : 0) + 0.012 * Math.sin(x * 23) * Math.sin(y * 21) * Math.sin(z * 22));
}
/** GWK: Garuda duduk, Wisnu di punggungnya, ekor menjulang di belakang (sumbu lokal, dasar y=46, puncak 121) */
export function gwkMetal() {
  const C = "#5f8577", D = "#48695f", L = "#7da08f", AU = "#d8a93f", P: Prim[] = [];
  P.push(ell([0, 50, 1], [20, 6, 13], D, 3), ...mirror((s) => [cap([s * 13, 49.5, 9], [s * 10.5, 61, 9], 5, 5.4, C, 2.5), cap([s * 10.5, 61, 9], [s * 5, 58, 0], 5.4, 6, C, 2.5), ell([s * 8, 47.6, 14], [6.5, 2.6, 5.5], L, 1), ...[-1, 0, 1].map((k) => cap([s * 8 + k * 3, 48, 16], [s * 8 + k * 4, 46.8, 20.5], 1.5, 0.6, L, 0.6)), cap([s * 13, 76, 3], [s * 18, 66, 8], 3.7, 3.2, C, 1.5), cap([s * 18, 66, 8], [s * 11, 61, 15.5], 3.2, 2.5, C, 1.2), ell([s * 10, 60.6, 17], [2.7, 2.3, 2.3], L, 0.6), ell([s * 15.5, 71, 5.5], [4.3, 1.4, 4.2], L, 0.5, [0, 0, s * 0.45])]));
  P.push(ell([0, 62, 3], [12, 11.5, 9.5], C, 3), ell([0, 72, 4], [13, 7.5, 8], C, 3), ell([0, 68, 12.2], [6.5, 1.6, 2], L, 0.6), ell([0, 64.4, 12.4], [6, 1.5, 1.8], L, 0.6), ell([0, 60.8, 12], [5.5, 1.5, 1.8], L, 0.6));
  P.push(ell([0, 80, 10], [6.2, 5.6, 6.4], C, 1.5), cap([0, 80, 15], [0, 77.4, 21], 2.9, 0.8, L, 1), cap([0, 77.2, 14], [0, 75.8, 18], 2, 0.8, D, 0.5), ...mirror((s) => [ell([s * 3, 82.2, 14.4], [1.5, 1.2, 1], "#cfd8c6", 0.3), ell([s * 3.2, 84, 14], [2.2, 0.7, 1.4], D, 0.4, [0, 0, s * 0.3]), cap([s * 5, 83, 8], [s * 9, 88.5, 5], 1.9, 0.5, L, 0.8), cap([s * 5.6, 80, 8], [s * 11, 83, 5], 1.9, 0.5, D, 0.8)]), ell([0, 86, 9.5], [4.4, 1.9, 4], L, 0.7), ell([0, 88.4, 8.8], [2.6, 1.8, 2.4], L, 0.6));
  P.push(ell([0, 90, 3], [5.2, 6, 3.8], L, 1.4), ell([0, 95, 3.2], [6.8, 2.8, 3.6], L, 1.4), ...mirror((s) => [cap([s * 6.4, 95.3, 3], [s * 9.4, 89.5, 5], 1.8, 1.5, L, 0.7), cap([s * 9.4, 89.5, 5], [s * 5.6, 90, 9.4], 1.5, 1, L, 0.6), ell([s * 7.7, 92.8, 3.8], [2.2, 0.8, 2.2], AU, 0.2, [0, 0, s * 0.5])]), ell([0, 96.6, 5.4], [4.2, 0.9, 1.9], AU, 0.3, [0.5, 0, 0]), cap([0, 96, 3.2], [0, 99, 3.6], 1.4, 1.3, L, 0.5), ell([0, 101, 4], [2.3, 2.9, 2.5], L, 0.4), ell([0, 101, 6.5], [0.4, 0.9, 0.5], L, 0.3), ell([0, 103.2, 3.9], [2.9, 0.9, 2.9], AU, 0.2), ell([0, 104.7, 3.8], [2.3, 1.2, 2.3], AU, 0.2), ell([0, 106.4, 3.7], [1.6, 1, 1.6], AU, 0.2), cap([0, 107, 3.7], [0, 109.6, 3.7], 0.8, 0.15, AU, 0.2), ...mirror((s) => [ell([s * 2.9, 104, 3.2], [0.6, 2, 1.1], AU, 0.2, [0, 0, -s * 0.4])]));
  // ekor
  P.push(ell([0, 80, -6.5], [19, 21, 7], D, 4), ell([0, 101, -7.5], [18.5, 15, 7], D, 4), ell([0, 112, -8], [11, 9, 6], D, 3)); for (let r = 0; r < 6; r++) { const y = 92 + r * 5.2, n = 7 - Math.floor(r * 0.8), w = 17 * (1 - r * 0.13); for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * 2 * w; P.push(ell([x, y, -1.4 - r * 0.75 - Math.abs(x) * 0.12], [w / n + 0.7, 3.3, 1.5], (i + r) % 2 ? C : L, 0.35, [-0.16, 0, -x * 0.012])); } }
  // sayap: bulu bertingkat, jari menekuk ke atas
  P.push(...mirror((s) => { const o: Prim[] = [cap([s * 13, 79, -2], [s * 25, 90, -1], 5, 4.6, C, 2), cap([s * 25, 90, -1], [s * 27, 96, -1], 4.6, 3, C, 2)]; for (let k = 0; k < 9; k++) { const y = 92 - k * 3.3, x = 25.5 - k * 1.15; o.push(cap([s * (x - 6), y + 1.5, 0.8], [s * (x + 6.2 - k * 0.25), y - 3.2, 0.3], 1.9, 0.75, k % 2 ? L : C, 0.45), cap([s * (x - 8), y + 0.4, 2.2], [s * (x + 0.5), y - 2.6, 2.2], 1.5, 0.8, k % 2 ? D : L, 0.35)); } for (let k = 0; k < 4; k++) o.push(...chain([[s * (24 + k * 1.7), 93 - k, -0.5], [s * (26.5 + k * 1.9), 99 - k * 1.9, 0], [s * (26 + k * 2), 104.5 - k * 2.7, 0.6]], [1.8, 1.35, 0.5], k % 2 ? C : L, 0.4)); return o; }));
  return sculpt(P, [-34, 44, -17], [34, 122.5, 23], 0.72, (x, y, z) => 0.13 * Math.sin(y * 2.1 + Math.sin(x * 0.7) * 1.5) * Math.sin(x * 1.7) + 0.06 * Math.sin(z * 3.1 + y * 2.7));
}
/** Patung penjaga (Bedawang/Bhoma) batu, 2,3 m */
export const guardian = () => { const S = "#aaa294", D = "#8c8474"; return sculpt([ell([0, 0.12, 0], [0.52, 0.14, 0.48], D, 0.05), ...mirror((s) => [cap([s * 0.26, 0.24, 0.12], [s * 0.36, 0.72, 0.2], 0.14, 0.17, S), cap([s * 0.36, 0.72, 0.2], [s * 0.14, 0.86, 0], 0.17, 0.2, S), ell([s * 0.28, 0.2, 0.28], [0.14, 0.09, 0.22], S, 0.05), cap([s * 0.44, 1.38, 0], [s * 0.56, 1.0, 0.14], 0.13, 0.11, S), ell([s * 0.13, 1.72, 0.27], [0.085, 0.085, 0.07], "#a49c8e", 0.02), ell([s * 0.34, 1.68, 0.02], [0.07, 0.17, 0.09], D, 0.03), ell([s * 0.26, 1.98, -0.02], [0.08, 0.2, 0.1], S, 0.04, [0, 0, -s * 0.5])]), cap([0.56, 1.0, 0.14], [0.16, 1.12, 0.36], 0.11, 0.09, S), cap([-0.56, 1.0, 0.14], [-0.3, 1.3, 0.38], 0.11, 0.09, S), cap([-0.34, 0.6, 0.42], [-0.26, 1.85, 0.34], 0.07, 0.1, D, 0.03), ell([0, 1.05, 0.04], [0.38, 0.42, 0.33], S, 0.15), ell([0, 0.82, 0.2], [0.17, 0.32, 0.17], D, 0.06), ell([0, 1.42, 0], [0.42, 0.19, 0.27], S, 0.12), ell([0, 1.68, 0.03], [0.29, 0.27, 0.28], S, 0.08), ell([0, 1.54, 0.26], [0.17, 0.06, 0.09], D, 0.02), ell([0, 1.65, 0.33], [0.07, 0.07, 0.08], S, 0.03), ell([0, 1.92, 0], [0.32, 0.09, 0.31], D, 0.03), ell([0, 2.07, -0.02], [0.21, 0.14, 0.21], S, 0.04), cap([0, 2.14, -0.02], [0, 2.36, -0.02], 0.1, 0.03, D, 0.03)], [-0.8, -0.05, -0.6], [0.8, 2.45, 0.7], 0.038, (x, y, z) => 0.008 * Math.sin(x * 40) * Math.sin(y * 38) * Math.sin(z * 41)); };
export const elephant = () => { const W = "#f3f0ea"; return sculpt([ell([0, 0.62, -0.12], [0.5, 0.55, 0.52], W, 0.15), ell([0, 0.3, -0.2], [0.55, 0.3, 0.55], W, 0.15), ...mirror((s) => [cap([s * 0.36, 0.25, 0.1], [s * 0.42, 0.17, 0.72], 0.2, 0.16, W, 0.1), cap([s * 0.38, 0.72, 0.2], [s * 0.3, 0.3, 0.5], 0.15, 0.12, W, 0.08), ell([s * 0.5, 1.22, 0.02], [0.3, 0.36, 0.06], W, 0.05, [0, s * 0.45, s * 0.15]), cap([s * 0.14, 1.0, 0.52], [s * 0.2, 0.92, 0.78], 0.05, 0.025, W, 0.03), ell([s * 0.17, 1.27, 0.48], [0.035, 0.045, 0.03], "#3a3530", 0.01)]), ell([0, 1.22, 0.2], [0.36, 0.38, 0.36], W, 0.12), ...chain([[0, 1.12, 0.52], [0, 0.98, 0.78], [0, 1.18, 0.98], [0, 1.52, 0.92], [0.02, 1.66, 0.78]], [0.16, 0.12, 0.1, 0.08, 0.07], W, 0.06)], [-0.95, -0.02, -0.8], [0.95, 1.8, 1.15], 0.045); };
export const lembu = () => { const W = "#f1eee6"; return sculpt([ell([0, 0.75, -0.2], [0.6, 0.62, 1.15], W, 0.2), ell([0, 1.3, 0.35], [0.28, 0.34, 0.4], W, 0.2), ell([0, 0.3, -0.2], [0.78, 0.3, 1.15], W, 0.2), ...mirror((s) => [cap([s * 0.45, 0.3, 0.6], [s * 0.4, 0.16, 1.35], 0.2, 0.13, W, 0.1), cap([s * 0.62, 0.35, -0.7], [s * 0.75, 0.15, 0.1], 0.25, 0.14, W, 0.1), cap([s * 0.18, 1.95, 1.0], [s * 0.34, 2.32, 0.95], 0.07, 0.02, "#c9a24a", 0.02), ell([s * 0.36, 1.78, 0.98], [0.2, 0.08, 0.07], W, 0.04, [0, 0, -s * 0.3]), ell([s * 0.17, 1.8, 1.22], [0.045, 0.05, 0.04], "#2c2622", 0.01)]), cap([0, 1.0, 0.6], [0, 1.65, 1.0], 0.4, 0.27, W, 0.15), ell([0, 1.75, 1.08], [0.25, 0.27, 0.32], W, 0.08), ell([0, 1.6, 1.38], [0.17, 0.16, 0.2], "#e3dbce", 0.08), ell([0, 1.18, 0.78], [0.44, 0.1, 0.36], "#c9a24a", 0.03, [0.9, 0, 0])], [-1.1, -0.02, -1.5], [1.1, 2.4, 1.75], 0.06); };
/** Prasasti batu alam: siluet memuncak, wajah depan dipotong rata dan digosok */
export function monolith(w: number, h: number, seed: number) {
  const e = ell([0, h * 0.4, 0], [w / 2, h * 0.52, 0.95], "#fff", 0.1), e2 = ell([-w * 0.13, h * 0.66, 0], [w * 0.21, h * 0.36, 0.8], "#fff", 0.6), e3 = ell([w * 0.2, h * 0.42, 0], [w * 0.3, h * 0.36, 0.85], "#fff", 0.6), sm = (a: number, b: number, k: number) => { const q = Math.max(k - Math.abs(a - b), 0); return Math.min(a, b) - (q * q) / (4 * k); };
  const all: Prim = { k: 0.05, c: "#fff", d: (x, y, z) => { const b = sm(sm(e.d(x, y, z), e2.d(x, y, z), 0.7), e3.d(x, y, z), 0.6) + 0.07 * Math.sin(x * 1.9 + seed) * Math.sin(y * 2.6 + seed); return Math.max(b, z - 0.5, -y); } };
  const g = sculpt([all], [-w * 0.6, -0.1, -1.2], [w * 0.6, h * 1.2, 0.75], 0.062, (x, y, z) => (z > 0.44 ? 0 : 0.035 * Math.sin(x * 5 + seed) * Math.sin(y * 6.1) * Math.sin(z * 7 + 1))), n = g.attributes.normal, p = g.attributes.position, c = g.attributes.color, G = new THREE.Color("#8d8b86"), B = new THREE.Color("#8a6c4b"), D = new THREE.Color("#5d5347"), t = new THREE.Color();
  for (let i = 0; i < n.count; i++) { const f = Math.max(0, Math.min(1, (n.getZ(i) - 0.72) / 0.22)), v = 0.5 + 0.5 * Math.sin(p.getX(i) * 2.3 + p.getY(i) * 3.1 + seed); t.copy(D).lerp(B, v).lerp(G, f); c.setXYZ(i, t.r, t.g, t.b); } return g;
}

/** Candi bentar bertingkat; muka +z, sisi dalam rata */
export function candiBentar(h: number, gap: number, wing = 1) {
  const p: THREE.BufferGeometry[] = [], S = "#a59d8d", S2 = "#8f8776", W = "#ddd4c0", n = 9, u = h / 7;
  for (const s of [-1, 1]) {
    let y = 0; for (let i = 0; i < n; i++) { const t = i / n, th = (h / n) * (1.25 - t * 0.5), w = u * (2.55 * Math.pow(1 - t, 1.05) + 0.34), d = u * (1.5 - t * 0.85), x = s * (gap / 2 + w / 2), a = i % 2 ? S : S2; p.push(part(box(w, th * 0.74, d), a, [x, y + th * 0.37, 0]), part(box(w + 0.16 * u, th * 0.1, d + 0.2 * u), S, [x + s * 0.08 * u, y + th * 0.79, 0]), part(box(w + 0.32 * u, th * 0.13, d + 0.36 * u), S2, [x + s * 0.16 * u, y + th * 0.9, 0])); if (i < 6 && w > 0.8 * u) for (const z of [-1, 1]) p.push(part(box(w * 0.55, th * 0.44, 0.06 * u), W, [x + s * 0.05 * u, y + th * 0.38, z * (d / 2 + 0.02 * u)])); for (const z of [-1, 1]) p.push(part(new THREE.ConeGeometry(0.12 * u, 0.48 * u, 4), S, [s * (gap / 2 + w + 0.2 * u), y + th * 1.12, z * (d / 2 + 0.05 * u)], [0, 0.78, -s * 0.22])); y += th; }
    p.push(part(new THREE.ConeGeometry(0.17 * u, 0.9 * u, 4), S, [s * (gap / 2 + 0.17 * u), y + 0.4 * u, 0], [0, 0.78, 0]));
    if (wing) { const x0 = gap / 2 + 2.9 * u; for (let k = 0; k < 2; k++) { const x = s * (x0 + 0.5 * u + k * 2.7 * u); p.push(part(box(0.75 * u, 2.5 * u - k * 0.4 * u, 0.75 * u), S2, [x, 1.25 * u - k * 0.2 * u, 0]), part(box(1.02 * u, 0.2 * u, 1.02 * u), S, [x, 2.55 * u - k * 0.4 * u, 0]), part(box(0.6 * u, 0.4 * u, 0.6 * u), S2, [x, 2.85 * u - k * 0.4 * u, 0]), part(new THREE.ConeGeometry(0.4 * u, 0.7 * u, 4), S, [x, 3.35 * u - k * 0.4 * u, 0], [0, 0.78, 0]), part(box(2 * u, 1.5 * u - k * 0.3 * u, 0.4 * u), W, [x + s * 1.35 * u, 0.75 * u - k * 0.15 * u, 0]), part(box(2.05 * u, 0.2 * u, 0.62 * u), S, [x + s * 1.35 * u, 1.58 * u - k * 0.3 * u, 0])); } }
  }
  return bake(p);
}
export const railing = (pts: [number, number, number][], step = 1.3) => { const p: THREE.BufferGeometry[] = [], W = "#6d5843", M = "#b8bcc0"; for (let i = 1; i < pts.length; i++) { const a = new THREE.Vector3(...pts[i - 1]), b = new THREE.Vector3(...pts[i]), d = b.clone().sub(a), L = d.length(), yaw = Math.atan2(d.x, d.z), n = Math.max(1, Math.round(L / step)); for (let k = 0; k <= n; k++) { const q = a.clone().addScaledVector(d, k / n); p.push(part(box(0.1, 1.15, 0.1), W, [q.x, q.y + 0.57, q.z], [0, yaw, 0])); } const c = a.clone().addScaledVector(d, 0.5); p.push(part(box(0.14, 0.06, L + 0.1), W, [c.x, c.y + 1.17, c.z], [0, yaw, 0])); for (const y of [0.25, 0.5, 0.75, 0.97]) p.push(part(cyl(0.013, 0.013, L, 5), M, [c.x, c.y + y, c.z], [Math.PI / 2, 0, -yaw])); } return bake(p); };

/** Patung Arjuna dan Subadra (Tugu Mandala ITDC Nusa Dua), menghadap +z, tinggi ~6,2 m */
export function arjunaSubadra() {
  const BK = "#4e5352", DK = "#373c3b", LT = "#6f7470", AU = "#cca447", P: Prim[] = [];
  const figure = (ox: number, hScale: number, feminine: boolean) => {
    const q = (x: number, y: number, z: number): V => [ox + x * hScale, y * hScale, z * hScale];
    const s = (n: number) => n * hScale;
    const wHip = feminine ? 0.5 : 0.48;
    const wSh = feminine ? 0.52 : 0.76;
    // kaki dan kain batik bawah
    P.push(
      ell(q(0, 0.14, 0.05), [s(0.7), s(0.18), s(0.55)], DK, s(0.06)),
      cap(q(0, 0.25, 0), q(0, 2.15, 0), s(feminine ? 0.52 : 0.58), s(wHip), BK, s(0.15)),
      ell(q(0, 2.2, 0.04), [s(wHip + 0.08), s(0.16), s(0.4)], AU, s(0.04)),
      cap(q(0.04, 2.18, 0.34), q(0.08, 0.65, 0.4), s(0.14), s(0.08), LT, s(0.05)),
    );
    // torso dan bahu
    P.push(
      ell(q(0, 2.95, 0.02), [s(feminine ? 0.42 : 0.55), s(0.7), s(0.38)], BK, s(0.18)),
      ell(q(0, 3.62, -0.02), [s(wSh), s(0.32), s(0.36)], BK, s(0.14)),
      ell(q(0, 3.74, 0.2), [s(feminine ? 0.32 : 0.46), s(0.11), s(0.18)], AU, s(0.03), [0.35, 0, 0]),
    );
    if (feminine) {
      P.push(...mirror((m) => [ell(q(m * 0.2, 3.18, 0.31), [s(0.16), s(0.16), s(0.15)], BK, s(0.05))]));
    }
    // lengan pose anggun (Arjuna pegang busur lembut, Subadra tangan menyapa/teratai)
    P.push(
      cap(q(-wSh + 0.04, 3.55, 0), q(-wSh - 0.36, 2.65, 0.16), s(0.17), s(0.13), BK, s(0.06)),
      cap(q(-wSh - 0.36, 2.65, 0.16), q(-0.22, 2.95, 0.58), s(0.13), s(0.1), BK, s(0.05)),
      ell(q(-0.14, 3.02, 0.6), [s(0.13), s(0.11), s(0.09)], LT, s(0.03)),
      cap(q(wSh - 0.04, 3.55, 0), q(wSh + 0.34, 2.62, 0.12), s(0.17), s(0.13), BK, s(0.06)),
      cap(q(wSh + 0.34, 2.62, 0.12), q(feminine ? 0.42 : 0.66, 2.38, 0.48), s(0.13), s(0.1), BK, s(0.05)),
      ell(q(feminine ? 0.4 : 0.68, 2.38, 0.52), [s(0.12), s(0.14), s(0.1)], LT, s(0.03)),
    );
    if (!feminine) {
      // busur lengkung halus di sisi kanan Arjuna
      P.push(...chain([q(0.62, 0.3, 0.48), q(0.76, 1.45, 0.58), q(0.68, 2.4, 0.54), q(0.78, 3.55, 0.58), q(0.64, 4.65, 0.48)], [s(0.045), s(0.065), s(0.075), s(0.065), s(0.045)], AU, s(0.025)));
    } else {
      // selendang lembut di bahu
      P.push(cap(q(-0.46, 3.55, -0.05), q(-0.72, 1.45, -0.18), s(0.1), s(0.07), LT, s(0.04)));
    }
    // kepala & mahkota gelungan Bali emas
    P.push(
      cap(q(0, 3.85, 0), q(0, 4.18, 0), s(0.16), s(0.14), BK, s(0.06)),
      ell(q(0, 4.44, 0.04), [s(0.28), s(0.35), s(0.3)], BK, s(0.05)),
      ell(q(0, 4.42, 0.32), [s(0.05), s(0.1), s(0.06)], BK, s(0.02)),
      ell(q(0, 4.74, 0), [s(0.38), s(0.1), s(0.38)], AU, s(0.03)),
      ell(q(0, 4.96, -0.02), [s(0.29), s(0.16), s(0.29)], AU, s(0.03)),
      ell(q(0, 5.18, -0.04), [s(0.2), s(0.13), s(0.2)], AU, s(0.03)),
      cap(q(0, 5.26, -0.04), q(0, 5.65, -0.04), s(0.1), s(0.025), AU, s(0.03)),
      ...mirror((m) => [ell(q(m * 0.33, 4.72, -0.08), [s(0.07), s(0.24), s(0.14)], AU, s(0.03), [0, 0, -m * 0.35])]),
    );
  };
  // Padmasana teratai alas kedua patung
  P.push(ell([0, 0.25, 0], [2.4, 0.32, 1.45], DK, 0.08));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    P.push(ell([Math.cos(a) * 2.05, 0.38, Math.sin(a) * 1.15], [0.42, 0.22, 0.32], LT, 0.04, [0, -a, 0.35]));
  }
  figure(-0.98, 1.05, false); // Arjuna (sedikit lebih tinggi)
  figure(0.98, 0.94, true); // Subadra
  return sculpt(P, [-2.75, -0.05, -1.75], [2.75, 6.25, 1.75], 0.095, (x, y, z) => 0.01 * Math.sin(x * 19) * Math.sin(y * 17) * Math.sin(z * 19));
}

/** Air mancur teratai batu paras Bali untuk bundaran sekunder BTDC/ITDC */
export function lotusFountain(scale = 1) {
  const S = "#c4bbb0", D = "#968e82", AU = "#cfa447";
  const p: THREE.BufferGeometry[] = [
    part(cyl(1.9, 2.3, 0.55, 12), D, [0, 0.27, 0]),
    part(cyl(1.45, 1.65, 0.35, 12), S, [0, 0.72, 0]),
    part(cyl(0.65, 0.85, 1.35, 10), D, [0, 1.55, 0]),
    part(cyl(1.75, 0.7, 0.42, 16), S, [0, 2.35, 0]),
    part(cyl(0.45, 0.58, 1.05, 10), D, [0, 3.05, 0]),
    part(cyl(1.05, 0.4, 0.3, 14), S, [0, 3.65, 0]),
    part(new THREE.SphereGeometry(0.32, 10, 8), AU, [0, 4.02, 0], [0, 0, 0], [1, 1.25, 1]),
    part(new THREE.ConeGeometry(0.16, 0.55, 8), AU, [0, 4.5, 0]),
  ];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    p.push(part(box(0.55, 0.28, 0.22), S, [Math.cos(a) * 1.55, 0.9, Math.sin(a) * 1.55], [0, -a, 0.45]));
  }
  const g = bake(p);
  if (scale !== 1) g.scale(scale, scale, scale);
  return g;
}

/**
 * Tugu Mandala Nusa Dua (1985): paviliun / monumen Mandala khas Bali dari batu paras krem
 * berornamen emas dengan 4 gerbang lengkung terbuka yang menaungi patung Arjuna & Subadra,
 * dimahkotai atap bertingkat dan cakra Surya emas.
 */
export function tuguMandalaPavilion(): THREE.BufferGeometry {
  const CR = "#e6dec9", ST = "#c6bc9e", DK = "#8f8572", AU = "#d7ad47", TR = "#a66d48";
  const p: THREE.BufferGeometry[] = [
    // dasar oktagonal bertingkat di tengah kolam
    part(cyl(6.2, 6.8, 0.85, 8), DK, [0, 0.42, 0], [0, Math.PI / 8, 0]),
    part(cyl(5.4, 5.8, 0.65, 8), CR, [0, 1.15, 0], [0, Math.PI / 8, 0]),
    part(cyl(4.6, 5.0, 0.45, 8), ST, [0, 1.68, 0], [0, Math.PI / 8, 0]),
    // pelataran lantai suci & lotus alas patung Arjuna-Subadra
    part(cyl(3.8, 4.1, 0.35, 12), CR, [0, 2.05, 0]),
    part(cyl(2.45, 2.85, 0.55, 16), DK, [0, 2.48, 0]),
    part(cyl(2.05, 2.35, 0.32, 16), AU, [0, 2.9, 0]),
    // sabuk atap cornice & pelat mandala tengah
    part(cyl(4.65, 4.2, 0.48, 8), CR, [0, 7.35, 0], [0, Math.PI / 8, 0]),
    part(cyl(5.05, 4.85, 0.3, 8), TR, [0, 7.72, 0], [0, Math.PI / 8, 0]),
    part(cyl(4.2, 4.5, 0.36, 8), AU, [0, 8.05, 0], [0, Math.PI / 8, 0]),
    // atap meru batu mandala bertingkat
    part(cyl(3.2, 4.1, 1.25, 8), CR, [0, 8.85, 0], [0, Math.PI / 8, 0]),
    part(cyl(3.65, 3.45, 0.28, 8), TR, [0, 9.6, 0], [0, Math.PI / 8, 0]),
    part(cyl(2.35, 3.05, 1.15, 8), CR, [0, 10.3, 0], [0, Math.PI / 8, 0]),
    part(cyl(2.75, 2.55, 0.24, 8), TR, [0, 11.0, 0], [0, Math.PI / 8, 0]),
    part(cyl(1.45, 2.05, 1.05, 8), ST, [0, 11.65, 0], [0, Math.PI / 8, 0]),
    part(cyl(1.75, 1.6, 0.22, 8), AU, [0, 12.28, 0], [0, Math.PI / 8, 0]),
    // puncak lotus + cakra Surya emas (simbol Mandala kehidupan)
    part(cyl(0.6, 1.05, 1.1, 8), CR, [0, 12.9, 0]),
    part(new THREE.TorusGeometry(1.15, 0.14, 10, 24), AU, [0, 14.35, 0]),
    part(new THREE.SphereGeometry(0.42, 12, 10), AU, [0, 14.35, 0]),
    part(new THREE.ConeGeometry(0.2, 1.25, 8), AU, [0, 15.85, 0]),
  ];
  // 8 sinar emas di sekeliling cakra Mandala
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    p.push(part(new THREE.ConeGeometry(0.11, 0.65, 5), AU, [Math.cos(a) * 1.48, 14.35 + Math.sin(a) * 1.48, 0], [0, 0, a - Math.PI / 2]));
  }
  // 4 pilar lengkung sudut candi bentar + mahkota sudut
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const px = Math.sin(a) * 3.55, pz = Math.cos(a) * 3.55;
    p.push(
      part(box(1.15, 0.55, 1.15), DK, [px, 2.2, pz], [0, a, 0]),
      part(box(0.88, 4.45, 0.88), CR, [px, 4.65, pz], [0, a, 0]),
      part(box(1.12, 0.34, 1.12), AU, [px, 6.95, pz], [0, a, 0]),
      // finial sudut bawah & tengah
      part(new THREE.ConeGeometry(0.46, 1.35, 4), CR, [Math.sin(a) * 5.2, 2.35, Math.cos(a) * 5.2], [0, a + Math.PI / 4, 0]),
      part(new THREE.ConeGeometry(0.32, 0.95, 4), AU, [Math.sin(a) * 5.2, 3.25, Math.cos(a) * 5.2], [0, a + Math.PI / 4, 0]),
      part(new THREE.ConeGeometry(0.38, 1.1, 4), TR, [Math.sin(a) * 4.55, 8.35, Math.cos(a) * 4.55], [0, a + Math.PI / 4, 0]),
    );
    // lengkung gapura paduraksa di atas 4 bukaan
    const ga = (i / 4) * Math.PI * 2;
    p.push(
      part(box(2.2, 0.42, 0.65), CR, [Math.sin(ga) * 3.5, 6.72, Math.cos(ga) * 3.5], [0, ga, 0]),
      part(new THREE.ConeGeometry(0.65, 0.72, 4), AU, [Math.sin(ga) * 3.58, 7.22, Math.cos(ga) * 3.58], [0, ga + Math.PI / 4, 0]),
    );
  }
  // relief kelopak teratai di sekitar alas patung
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    p.push(part(box(0.55, 0.38, 0.2), CR, [Math.cos(a) * 2.42, 2.75, Math.sin(a) * 2.42], [0, -a, 0.45]));
  }
  // patung kecil Arjuna & Subadra krem-emas di dalam ruang suci Tugu Mandala
  const innerFig = (ox: number, h: number) => {
    p.push(
      part(cyl(0.28, 0.38, h * 0.48, 8), CR, [ox, 3.06 + h * 0.24, 0]),
      part(cyl(0.32, 0.24, h * 0.3, 8), CR, [ox, 3.06 + h * 0.62, 0]),
      part(cyl(0.35, 0.25, 0.12, 8), AU, [ox, 3.06 + h * 0.72, 0]),
      part(new THREE.SphereGeometry(0.22, 10, 8), CR, [ox, 3.06 + h * 0.88, 0]),
      part(new THREE.ConeGeometry(0.2, 0.58, 8), AU, [ox, 3.06 + h * 1.07, 0]),
    );
  };
  innerFig(-0.62, 2.75); // Arjuna
  innerFig(0.62, 2.45); // Subadra
  return bake(p);
}

/** Patung Bhima Anantaboga (bundaran selatan Novotel / Jl. Pantai Mengiat Nusa Dua), menghadap +z */
export function bhimaAnantaboga(scale = 1): THREE.BufferGeometry {
  const ST = "#d9d2bf", DK = "#696e6b", NG = "#2d6a56", AU = "#d7aa44";
  const p: THREE.BufferGeometry[] = [
    // ombak karang & teratai dasar
    part(cyl(2.8, 3.4, 0.8, 12), DK, [0, 0.4, 0]),
    part(cyl(2.15, 2.55, 0.55, 12), ST, [0, 1.05, 0]),
    // badan ular naga Anantaboga melingkar hijau-emas
    part(new THREE.TorusGeometry(1.95, 0.32, 10, 22, Math.PI * 1.55), NG, [0, 1.15, -0.2], [Math.PI / 2 - 0.16, 0, -0.5]),
    part(new THREE.TorusGeometry(1.5, 0.28, 10, 20, Math.PI * 1.35), NG, [0.1, 1.78, -0.35], [Math.PI / 2 - 0.25, 0.3, 0.8]),
    // kepala naga Anantaboga menjulang di belakang kanan Bhima
    part(cyl(0.24, 0.34, 1.65, 8), NG, [1.1, 2.9, -0.75], [0.25, 0, -0.35]),
    part(new THREE.SphereGeometry(0.42, 10, 8), NG, [1.35, 3.85, -0.45], [0, 0, 0], [0.9, 0.85, 1.35]),
    part(new THREE.ConeGeometry(0.24, 0.72, 6), AU, [1.35, 4.35, -0.6], [-0.45, 0, 0]),
    // figur Bhima gagah berdiri memegang gada
    part(cyl(0.32, 0.42, 1.75, 10), ST, [-0.42, 2.15, 0.2], [0, 0, 0.12]),
    part(cyl(0.32, 0.42, 1.75, 10), ST, [0.42, 2.15, 0.05], [0, 0, -0.14]),
    part(cyl(0.76, 0.62, 0.48, 10), AU, [0, 2.98, 0.1]),
    part(cyl(0.95, 0.66, 1.55, 10), ST, [0, 3.9, 0.1]),
    part(box(1.9, 0.45, 0.68), ST, [0, 4.55, 0.1]),
    part(new THREE.SphereGeometry(0.46, 12, 10), ST, [0, 5.2, 0.16]),
    part(new THREE.ConeGeometry(0.38, 0.95, 8), AU, [0, 5.9, 0.1]),
    // lengan kanan mengangkat gada emas
    part(cyl(0.22, 0.26, 1.45, 8), ST, [-1.05, 4.95, 0.3], [-0.3, 0, 0.52]),
    part(cyl(0.1, 0.08, 2.35, 8), AU, [-1.35, 5.5, 0.65], [-0.2, 0, 0.18]),
    part(new THREE.SphereGeometry(0.34, 10, 8), AU, [-1.55, 6.65, 0.85], [0, 0, 0], [0.85, 1.25, 0.85]),
    // lengan kiri menangkis ular
    part(cyl(0.22, 0.26, 1.35, 8), ST, [1.05, 4.15, 0.35], [-0.75, 0, -0.5]),
  ];
  const g = bake(p);
  if (scale !== 1) g.scale(scale, scale, scale);
  return g;
}

/** Padmasana & Cakra Surya emas untuk bundaran kawasan Ayodya / Armatera Nusa Dua */
export function padmasanaSurya(scale = 1): THREE.BufferGeometry {
  const CR = "#e6dec9", ST = "#bdb39b", AU = "#d8ad45";
  const p: THREE.BufferGeometry[] = [
    part(cyl(2.1, 2.5, 0.65, 8), ST, [0, 0.32, 0], [0, Math.PI / 8, 0]),
    part(cyl(1.65, 1.9, 0.55, 8), CR, [0, 0.92, 0], [0, Math.PI / 8, 0]),
    part(cyl(1.05, 1.25, 2.15, 4), CR, [0, 2.25, 0], [0, Math.PI / 4, 0]),
    part(cyl(1.38, 1.15, 0.32, 4), AU, [0, 3.45, 0], [0, Math.PI / 4, 0]),
    part(cyl(0.95, 1.12, 0.8, 4), CR, [0, 3.98, 0], [0, Math.PI / 4, 0]),
    part(new THREE.TorusGeometry(0.92, 0.12, 8, 20), AU, [0, 5.1, 0]),
    part(new THREE.SphereGeometry(0.32, 10, 8), AU, [0, 5.1, 0]),
  ];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    p.push(part(new THREE.ConeGeometry(0.09, 0.52, 5), AU, [Math.cos(a) * 1.18, 5.1 + Math.sin(a) * 1.18, 0], [0, 0, a - Math.PI / 2]));
  }
  const g = bake(p);
  if (scale !== 1) g.scale(scale, scale, scale);
  return g;
}

/** Pilar Guardian / Barong batu paras Bali untuk bundaran Pratama Barat / Kayumanis */
export function barongGuardianPillar(scale = 1): THREE.BufferGeometry {
  const CR = "#e2dac6", ST = "#9b9383", AU = "#d7aa44", RD = "#9e3328";
  const p: THREE.BufferGeometry[] = [
    part(cyl(2.0, 2.35, 0.6, 8), ST, [0, 0.3, 0], [0, Math.PI / 8, 0]),
    part(cyl(1.5, 1.75, 0.45, 8), CR, [0, 0.82, 0], [0, Math.PI / 8, 0]),
    part(box(1.55, 2.45, 1.55), CR, [0, 2.25, 0]),
    part(box(1.85, 0.25, 1.85), ST, [0, 3.55, 0]),
    // ukiran mahkota & pelindung emas 4 sisi
    part(cyl(1.1, 1.35, 0.55, 4), RD, [0, 3.95, 0], [0, Math.PI / 4, 0]),
    part(cyl(0.68, 1.05, 0.72, 4), AU, [0, 4.55, 0], [0, Math.PI / 4, 0]),
    part(new THREE.ConeGeometry(0.32, 0.9, 6), AU, [0, 5.3, 0]),
  ];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    p.push(part(box(0.82, 0.72, 0.16), AU, [Math.sin(a) * 0.82, 2.4, Math.cos(a) * 0.82], [0, a, 0]));
  }
  const g = bake(p);
  if (scale !== 1) g.scale(scale, scale, scale);
  return g;
}

/**
 * Patung I Gusti Ngurah Rai (Bundaran Ngurah Rai, Tuban), menghadap +z.
 * Total tinggi ~19,45 m (alas monumen Bali 11,45 m + patung perunggu pahlawan ~8 m, simbol tahun 1945).
 */
export function patungNgurahRai(): THREE.BufferGeometry {
  const CR = "#e2dac6", ST = "#b7ae99", DK = "#5c5953", AU = "#d8ad45", RD = "#a82d26";
  const p: THREE.BufferGeometry[] = [
    // dasar oktagonal bertingkat di tengah kolam
    part(cyl(5.2, 5.8, 0.9, 8), DK, [0, 0.45, 0], [0, Math.PI / 8, 0]),
    part(cyl(4.3, 4.8, 0.7, 8), CR, [0, 1.25, 0], [0, Math.PI / 8, 0]),
    part(cyl(3.4, 3.85, 0.65, 8), ST, [0, 1.92, 0], [0, Math.PI / 8, 0]),
    // badan menara pedestal Bali meruncing tinggi
    part(cyl(2.65, 3.25, 5.8, 8), CR, [0, 5.15, 0], [0, Math.PI / 8, 0]),
    part(cyl(2.95, 2.75, 0.42, 8), RD, [0, 8.2, 0], [0, Math.PI / 8, 0]),
    part(cyl(3.15, 2.95, 0.36, 8), CR, [0, 8.58, 0], [0, Math.PI / 8, 0]),
    part(cyl(2.35, 2.75, 1.45, 8), ST, [0, 9.48, 0], [0, Math.PI / 8, 0]),
    part(cyl(2.7, 2.4, 0.38, 8), AU, [0, 10.38, 0], [0, Math.PI / 8, 0]),
    part(cyl(2.05, 2.45, 0.85, 12), DK, [0, 10.95, 0]),
  ];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const sx = Math.sin(a), sz = Math.cos(a);
    p.push(
      part(box(0.85, 5.6, 0.85), ST, [sx * 2.72, 5.1, sz * 2.72], [0, a, 0]),
      part(new THREE.ConeGeometry(0.42, 1.25, 4), CR, [sx * 3.85, 2.85, sz * 3.85], [0, a + Math.PI / 4, 0]),
      part(new THREE.ConeGeometry(0.24, 0.72, 4), AU, [sx * 3.85, 3.7, sz * 3.85], [0, a + Math.PI / 4, 0]),
    );
    const fa = (i / 4) * Math.PI * 2;
    p.push(
      part(box(1.5, 2.1, 0.14), RD, [Math.sin(fa) * 2.78, 5.7, Math.cos(fa) * 2.78], [0, fa, 0]),
      part(box(1.5, 1.4, 0.14), "#f0ece2", [Math.sin(fa) * 2.78, 4.0, Math.cos(fa) * 2.78], [0, fa, 0]),
      part(box(1.7, 0.18, 0.22), AU, [Math.sin(fa) * 2.82, 6.82, Math.cos(fa) * 2.82], [0, fa, 0]),
    );
  }
  const BR = "#665d50", BDL = "#474137", BRL = "#847864";
  const heroP: Prim[] = [
    // alas & langkah gagah pahlawan I Gusti Ngurah Rai
    ell([0, 0.18, 0], [1.55, 0.22, 1.4], BDL, 0.08),
    ell([-0.55, 0.42, 0.62], [0.28, 0.18, 0.5], BDL, 0.05),
    ell([0.56, 0.42, -0.45], [0.28, 0.18, 0.5], BDL, 0.05),
    cap([-0.55, 0.5, 0.52], [-0.5, 2.1, 0.22], 0.26, 0.34, BR, 0.12),
    cap([-0.5, 2.1, 0.22], [-0.42, 3.8, 0.08], 0.36, 0.5, BR, 0.2),
    cap([0.56, 0.5, -0.42], [0.5, 2.05, -0.18], 0.26, 0.34, BR, 0.12),
    cap([0.5, 2.05, -0.18], [0.44, 3.8, -0.02], 0.36, 0.5, BR, 0.2),
    // pinggul, sabuk, torso seragam militer & bahu bidang
    ell([0, 3.9, 0.04], [0.88, 0.55, 0.62], BDL, 0.2),
    ell([0, 4.18, 0.06], [0.95, 0.15, 0.65], AU, 0.04),
    ell([0, 5.1, 0.08], [0.92, 0.98, 0.6], BR, 0.22),
    ell([-0.36, 5.85, 0.24], [0.56, 0.42, 0.42], BR, 0.18),
    ell([0.36, 5.85, 0.24], [0.56, 0.42, 0.42], BR, 0.18),
    ell([0, 6.08, -0.04], [1.18, 0.44, 0.48], BR, 0.22),
    // jubah / mantel pejuang berkibar dinamis ke belakang
    cap([0, 6.0, -0.35], [0.08, 3.4, -1.25], 0.85, 1.15, BDL, 0.25),
    // lengan kanan menunjuk heroik ke depan-atas
    cap([-1.14, 5.95, 0.05], [-1.52, 6.55, 0.65], 0.3, 0.24, BR, 0.1),
    cap([-1.52, 6.55, 0.65], [-1.72, 7.25, 1.55], 0.23, 0.16, BR, 0.08),
    ell([-1.75, 7.35, 1.72], [0.18, 0.17, 0.22], BRL, 0.05),
    // lengan kiri memegang senapan / tongkat komando
    cap([1.14, 5.95, 0.05], [1.38, 4.95, 0.38], 0.3, 0.24, BR, 0.1),
    cap([1.38, 4.95, 0.38], [1.05, 4.55, 0.9], 0.23, 0.16, BR, 0.08),
    cap([1.35, 3.55, 1.55], [0.95, 6.25, 0.25], 0.075, 0.06, BDL, 0.03),
    // kepala tegas & topi militer / udeng pahlawan Bali
    cap([0, 6.18, 0.06], [0, 6.65, 0.1], 0.25, 0.22, BR, 0.08),
    ell([0, 7.05, 0.16], [0.44, 0.54, 0.48], BRL, 0.08),
    ell([0, 7.45, 0.1], [0.54, 0.22, 0.58], BDL, 0.05, [-0.08, 0, 0]),
    ell([0, 7.34, 0.62], [0.42, 0.06, 0.22], AU, 0.02, [0.18, 0, 0]),
    ell([0, 7.56, 0.6], [0.14, 0.12, 0.08], AU, 0.02),
  ];
  const heroRaw = sculpt(heroP, [-2.4, -0.1, -2.2], [2.2, 8.1, 2.3], 0.13);
  const hero = heroRaw.index ? heroRaw.toNonIndexed() : heroRaw;
  if (hero !== heroRaw) heroRaw.dispose();
  hero.translate(0, 11.3, 0);
  p.push(hero);
  return bake(p);
}

/**
 * Patung Satria Gatotkaca / "Patung Kuda" (Taman Satria Gatotkaca, Tuban), menghadap +z.
 * Adegan klimaks Bharatayuddha: kereta perang ditarik 6 kuda perkasa, Karna memegang busur,
 * dan Gatotkaca melesat di atas kuda mengayunkan gada emas.
 */
export function patungGatotkaca(): THREE.BufferGeometry {
  const ST = "#d6ceba", DK = "#5e5a54", AU = "#d8ad45", CR = "#e4dcc8", RD = "#9c2e26", BZ = "#695d4c", BZL = "#857862", BZD = "#4b4338";
  const p: THREE.BufferGeometry[] = [
    // alas teratai bertingkat di tengah kolam
    part(cyl(5.1, 5.7, 0.85, 16), DK, [0, 0.42, 0]),
    part(cyl(4.45, 4.9, 0.68, 16), ST, [0, 1.18, 0]),
    part(cyl(3.85, 4.2, 0.48, 16), CR, [0, 1.76, 0]),
    part(cyl(4.4, 4.8, 0.55, 16), DK, [0, 2.25, 0]),
  ];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    p.push(part(box(0.85, 0.42, 0.28), CR, [Math.cos(a) * 4.7, 1.48, Math.sin(a) * 4.7], [0, -a, 0.48]));
  }
  // Kereta perang kerajaan Karna (bagian belakang z = -2.2) dengan roda berjari emas
  p.push(
    part(box(2.75, 0.4, 2.3), AU, [0, 3.45, -2.35]),
    part(box(2.48, 1.1, 0.26), RD, [0, 4.15, -1.3]),
    part(box(0.26, 1.05, 2.0), RD, [-1.22, 4.12, -2.3]),
    part(box(0.26, 1.05, 2.0), RD, [1.22, 4.12, -2.3]),
    part(box(2.5, 0.22, 0.36), AU, [0, 4.75, -1.3]),
    part(new THREE.TorusGeometry(1.02, 0.13, 8, 18), AU, [-1.52, 3.55, -2.35], [0, Math.PI / 2, 0]),
    part(new THREE.TorusGeometry(1.02, 0.13, 8, 18), AU, [1.52, 3.55, -2.35], [0, Math.PI / 2, 0]),
    part(cyl(0.16, 0.16, 3.25, 8), BZD, [0, 3.55, -2.35], [0, 0, Math.PI / 2]),
  );
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI;
    p.push(
      part(cyl(0.05, 0.05, 1.98, 5), AU, [-1.52, 3.55, -2.35], [a, 0, 0]),
      part(cyl(0.05, 0.05, 1.98, 5), AU, [1.52, 3.55, -2.35], [a, 0, 0]),
    );
  }
  // Sculpt SDF: 6 kuda perang dinamis, Karna di kereta, dan Gatotkaca melesat di udara
  const sp: Prim[] = [];
  const horse = (hx: number, hz: number, yaw: number, rear: number, col: string) => {
    const s = Math.sin(yaw), c = Math.cos(yaw);
    const P = (lx: number, ly: number, lz: number): V => [hx + lx * c + lz * s, ly, hz - lx * s + lz * c];
    const lift = rear * 0.65;
    sp.push(
      // badan, dada kekar, dan pinggul berotot
      cap(P(0, 1.48 + lift * 0.25, -0.82), P(0, 1.82 + lift * 0.85, 0.88), 0.48, 0.5, col, 0.2),
      ell(P(0, 1.92 + lift * 0.9, 0.98), [0.44, 0.46, 0.46], col, 0.18),
      ell(P(0, 1.44 + lift * 0.2, -0.95), [0.46, 0.44, 0.46], col, 0.18),
      // leher melengkung gagah & kepala kuda
      cap(P(0, 2.0 + lift * 0.88, 1.05), P(0, 2.95 + lift * 1.05, 1.42), 0.34, 0.2, col, 0.12),
      cap(P(0, 3.0 + lift * 1.05, 1.42), P(0, 2.75 + lift * 0.95, 2.08), 0.22, 0.11, col, 0.08),
      // surai & kalung kekang emas
      cap(P(0, 2.25 + lift * 0.95, 0.88), P(0, 3.12 + lift * 1.1, 1.28), 0.11, 0.09, AU, 0.06),
      ell(P(0, 1.95 + lift * 0.9, 1.16), [0.38, 0.1, 0.2], AU, 0.04),
      // ekor berkibar
      ...chain([P(0, 1.55 + lift * 0.15, -1.25), P(0, 1.2 + lift * 0.1, -1.75), P(0, 0.65, -1.95)], [0.16, 0.14, 0.07], BZD, 0.06),
      // 2 kaki belakang menumpu kuat + 2 kaki depan menerjang
      ...mirror((sd) => [
        cap(P(sd * 0.26, 1.38 + lift * 0.2, -0.86), P(sd * 0.26, 0.72, -1.12), 0.18, 0.11, col, 0.06),
        cap(P(sd * 0.26, 0.72, -1.12), P(sd * 0.26, 0.05, -0.96), 0.11, 0.085, BZD, 0.04),
        cap(P(sd * 0.28, 1.72 + lift * 0.85, 0.88), P(sd * 0.28, 1.55 + lift * 1.18, 1.58), 0.16, 0.1, col, 0.06),
        cap(P(sd * 0.28, 1.55 + lift * 1.18, 1.58), P(sd * 0.28, 0.95 + lift * 0.95, 1.88), 0.1, 0.075, BZD, 0.04),
      ]),
    );
  };
  const hDefs: [number, number, number, number, string][] = [
    [-2.05, 1.85, -0.32, 0.95, "#744d33"],
    [0, 2.38, 0, 1.15, "#5a3c29"],
    [2.05, 1.85, 0.32, 0.95, "#744d33"],
    [-1.78, -0.15, -0.2, 0.45, "#5a3c29"],
    [0, 0.18, 0, 0.55, "#744d33"],
    [1.78, -0.15, 0.2, 0.45, "#5a3c29"],
  ];
  for (const [hx, hz, yaw, rear, col] of hDefs) horse(hx, hz, yaw, rear, col);

  // Karna berdiri di atas kereta memegang busur Konta
  const k = (x: number, y: number, z: number): V => [x, 1.35 + y, -2.28 + z];
  sp.push(
    ...mirror((sd) => [
      cap(k(sd * 0.32, 0, 0), k(sd * 0.3, 1.55, 0.05), 0.2, 0.28, BZ, 0.1),
      cap(k(sd * 0.78, 3.05, 0), k(sd * 1.12, 2.45, 0.38), 0.18, 0.14, BZ, 0.08),
    ]),
    ell(k(0, 1.75, 0), [0.64, 0.45, 0.46], AU, 0.16),
    ell(k(0, 2.55, 0), [0.58, 0.68, 0.42], BZ, 0.18),
    ell(k(0, 3.1, 0), [0.82, 0.28, 0.38], BZ, 0.15),
    ell(k(0, 3.68, 0.05), [0.32, 0.4, 0.34], BZL, 0.08),
    cap(k(0, 3.95, 0.02), k(0, 4.78, 0), 0.36, 0.06, AU, 0.08),
    // busur lengkung Konta Karna mengarah ke atas
    cap(k(-1.12, 2.45, 0.38), k(-0.55, 3.45, 1.05), 0.14, 0.1, BZ, 0.06),
    cap(k(1.12, 2.45, 0.38), k(0.35, 3.05, 0.92), 0.14, 0.1, BZ, 0.06),
    ...chain([k(-0.75, 2.15, 0.98), k(-0.62, 3.45, 1.35), k(-0.72, 4.85, 0.98)], [0.06, 0.085, 0.06], AU, 0.03),
  );

  // Gatotkaca melesat gagah di udara di atas kuda (awan batu penyangga lembut)
  const g = (x: number, y: number, z: number): V => [x, 4.05 + y, 1.1 + z];
  sp.push(
    ell(g(0, -0.35, -0.05), [1.45, 0.52, 1.1], CR, 0.22),
    ell(g(-0.9, -0.42, 0.2), [0.75, 0.38, 0.65], ST, 0.18),
    ell(g(0.92, -0.45, 0.1), [0.72, 0.36, 0.62], ST, 0.18),
    // kaki melayang menyerang
    cap(g(-0.48, -0.05, 0.15), g(-0.52, 1.25, 0.32), 0.2, 0.3, BZ, 0.1),
    cap(g(-0.52, 1.25, 0.32), g(-0.34, 2.32, 0.1), 0.32, 0.42, BZ, 0.14),
    cap(g(0.45, 0.05, -0.15), g(0.54, 1.35, 0.18), 0.2, 0.3, BZ, 0.1),
    cap(g(0.54, 1.35, 0.18), g(0.36, 2.32, 0.1), 0.32, 0.42, BZ, 0.14),
    // kain & sabuk emas, torso berotot, sayap Kotang Antakusuma melengkung
    ell(g(0, 2.35, 0.08), [0.74, 0.42, 0.52], AU, 0.14),
    ell(g(0, 3.22, 0.12), [0.68, 0.78, 0.48], BZ, 0.2),
    ell(g(0, 3.85, 0.06), [1.02, 0.36, 0.44], BZ, 0.18),
    ell(g(0, 3.92, 0.32), [0.62, 0.12, 0.26], AU, 0.04, [0.4, 0, 0]),
    ...mirror((sd) => [
      cap(g(sd * 0.45, 3.65, -0.22), g(sd * 2.15, 4.18, -0.62), 0.38, 0.16, BZD, 0.12),
      cap(g(sd * 0.4, 3.35, -0.22), g(sd * 1.65, 3.28, -0.58), 0.28, 0.12, AU, 0.08),
    ]),
    // lengan kanan mengayun gada emas tinggi
    cap(g(-1.02, 3.82, 0.06), g(-1.42, 4.65, 0.32), 0.24, 0.18, BZ, 0.09),
    cap(g(-1.42, 4.65, 0.32), g(-1.62, 5.15, 0.78), 0.18, 0.14, BZL, 0.06),
    cap(g(-1.35, 4.35, 0.3), g(-1.82, 6.28, 1.15), 0.08, 0.12, AU, 0.04),
    ell(g(-1.88, 6.45, 1.2), [0.3, 0.46, 0.3], AU, 0.08),
    // lengan kiri mengepal menantang
    cap(g(1.02, 3.82, 0.06), g(1.48, 3.35, 0.55), 0.24, 0.18, BZ, 0.09),
    cap(g(1.48, 3.35, 0.55), g(1.12, 3.62, 0.98), 0.18, 0.14, BZL, 0.06),
    // kepala & mahkota gelungan Gatotkaca
    cap(g(0, 4.0, 0.08), g(0, 4.42, 0.14), 0.2, 0.18, BZ, 0.08),
    ell(g(0, 4.78, 0.2), [0.36, 0.44, 0.38], BZL, 0.08),
    ell(g(0, 5.1, 0.16), [0.46, 0.14, 0.46], AU, 0.04),
    cap(g(0, 5.18, 0.15), g(0, 5.98, 0.12), 0.32, 0.05, AU, 0.06),
  );

  const sceneRaw = sculpt(sp, [-3.3, -0.05, -3.3], [3.3, 11.2, 4.7], 0.16);
  const sceneSculpt = sceneRaw.index ? sceneRaw.toNonIndexed() : sceneRaw;
  if (sceneSculpt !== sceneRaw) sceneRaw.dispose();
  sceneSculpt.translate(0, 2.45, 0);
  p.push(sceneSculpt);
  return bake(p);
}

/**
 * Patung Nakula & Sahadewa (simpang Jl. Raya Uluwatu & Jl. Uluwatu II, Jimbaran), menghadap +z.
 * Dua satria kembar bungsu Pandawa berdiri anggun di atas alas teratai oktagonal krem-paras (~11,8 m).
 */
export function patungNakulaSahadewa(): THREE.BufferGeometry {
  const CR = "#e4dcc8", ST = "#bfb59e", DK = "#69645c", BZ = "#5b6a61", BZL = "#7a897e", AU = "#d8ad45", RD = "#9e3328";
  const p: THREE.BufferGeometry[] = [
    part(cyl(2.85, 3.3, 0.72, 8), DK, [0, 0.36, 0], [0, Math.PI / 8, 0]),
    part(cyl(2.4, 2.7, 0.65, 8), CR, [0, 1.04, 0], [0, Math.PI / 8, 0]),
    part(cyl(2.15, 2.35, 2.4, 8), ST, [0, 2.56, 0], [0, Math.PI / 8, 0]),
    part(cyl(2.45, 2.25, 0.32, 8), RD, [0, 3.92, 0], [0, Math.PI / 8, 0]),
    part(cyl(2.65, 2.42, 0.3, 8), AU, [0, 4.22, 0], [0, Math.PI / 8, 0]),
    part(cyl(2.2, 2.5, 0.42, 12), CR, [0, 4.58, 0]),
  ];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    p.push(part(box(0.55, 0.34, 0.2), CR, [Math.cos(a) * 2.32, 4.42, Math.sin(a) * 2.32], [0, -a, 0.42]));
  }
  const tp: Prim[] = [];
  const twin = (ox: number, hasBow: boolean) => {
    const q = (x: number, y: number, z: number): V => [ox + x, y, z];
    tp.push(
      ell(q(0, 0.16, 0), [0.76, 0.22, 0.6], DK, 0.08),
      // kain batik & sabuk emas
      cap(q(0, 0.28, 0), q(0, 2.35, 0.02), 0.64, 0.5, BZ, 0.16),
      ell(q(0, 2.38, 0.04), [0.58, 0.15, 0.42], AU, 0.04),
      cap(q(0.02, 2.32, 0.42), q(0.04, 0.65, 0.48), 0.18, 0.11, AU, 0.06),
      // torso anggun, bahu & kalung badong emas
      ell(q(0, 3.15, 0.02), [0.52, 0.72, 0.38], BZ, 0.18),
      ell(q(0, 3.8, -0.02), [0.8, 0.3, 0.38], BZ, 0.16),
      ell(q(0, 3.88, 0.22), [0.48, 0.11, 0.22], AU, 0.04, [0.35, 0, 0]),
      // lengan proporsional pose wayang Bali
      cap(q(-0.76, 3.75, 0), q(-1.02, 2.85, 0.18), 0.17, 0.13, BZ, 0.07),
      cap(q(-1.02, 2.85, 0.18), q(-0.42, 3.05, 0.58), 0.13, 0.1, BZL, 0.05),
      cap(q(0.76, 3.75, 0), q(1.0, 2.85, 0.18), 0.17, 0.13, BZ, 0.07),
      cap(q(1.0, 2.85, 0.18), q(0.45, 2.65, 0.54), 0.13, 0.1, BZL, 0.05),
      // selendang mengalir
      cap(q(-0.56, 3.72, -0.18), q(-0.78, 1.35, -0.35), 0.11, 0.08, BZL, 0.05),
      // kepala & gelungan mahkota Bali tinggi
      cap(q(0, 4.0, 0), q(0, 4.32, 0.02), 0.18, 0.16, BZ, 0.06),
      ell(q(0, 4.68, 0.06), [0.31, 0.39, 0.34], BZL, 0.06),
      ell(q(0, 5.02, 0.02), [0.44, 0.12, 0.44], AU, 0.03),
      ell(q(0, 5.26, 0), [0.33, 0.18, 0.33], AU, 0.03),
      cap(q(0, 5.36, -0.02), q(0, 6.28, -0.04), 0.24, 0.04, AU, 0.05),
    );
    if (hasBow) {
      tp.push(...chain([q(-0.92, 0.65, 0.56), q(-1.18, 2.25, 0.62), q(-1.02, 3.15, 0.58), q(-1.18, 4.35, 0.62), q(-0.9, 5.45, 0.54)], [0.055, 0.08, 0.09, 0.08, 0.055], AU, 0.03));
    } else {
      tp.push(cap(q(0.95, 0.72, 0.52), q(1.08, 5.15, 0.38), 0.06, 0.055, AU, 0.03));
    }
  };
  twin(-0.96, true);
  twin(0.96, false);
  const figsRaw = sculpt(tp, [-2.55, -0.05, -0.9], [2.45, 6.5, 1.15], 0.11);
  const figs = figsRaw.index ? figsRaw.toNonIndexed() : figsRaw;
  if (figs !== figsRaw) figsRaw.dispose();
  figs.translate(0, 4.72, 0);
  p.push(figs);
  return bake(p);
}


