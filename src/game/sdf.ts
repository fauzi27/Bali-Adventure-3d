import * as THREE from "three";
type V = [number, number, number];
export interface Prim { d: (x: number, y: number, z: number) => number; k: number; c: string }
const len = Math.hypot;
/** Kapsul mengerucut a→b */
export const cap = (a: V, b: V, ra: number, rb: number, c = "#fff", k = 0.12): Prim => { const [bx, by, bz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], q = bx * bx + by * by + bz * bz || 1e-9; return { k, c, d: (x, y, z) => { const px = x - a[0], py = y - a[1], pz = z - a[2], t = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / q)); return len(px - bx * t, py - by * t, pz - bz * t) - (ra + (rb - ra) * t); } }; };
/** Elipsoid, bisa diputar (Euler XYZ) */
export const ell = (p: V, r: V, c = "#fff", k = 0.12, rot?: V): Prim => { const m = Math.min(...r); let e: number[] | null = null; if (rot) e = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)).invert().elements; return { k, c, d: (x, y, z) => { x -= p[0]; y -= p[1]; z -= p[2]; if (e) { const X = e[0] * x + e[4] * y + e[8] * z, Y = e[1] * x + e[5] * y + e[9] * z; z = e[2] * x + e[6] * y + e[10] * z; x = X; y = Y; } const k0 = len(x / r[0], y / r[1], z / r[2]), k1 = len(x / (r[0] * r[0]), y / (r[1] * r[1]), z / (r[2] * r[2])); return k0 < 1e-6 ? -m : (k0 * (k0 - 1)) / k1; } }; };
export const chain = (pts: V[], r: number[], c = "#fff", k = 0.08) => pts.slice(1).map((p, i) => cap(pts[i], p, r[i], r[i + 1], c, k));
export const mirror = (f: (s: number) => Prim[]) => [...f(-1), ...f(1)];

/** Naive surface nets: gabungan halus primitif → mesh dengan warna primitif terdekat */
export function sculpt(prims: Prim[], lo: V, hi: V, cell: number, disp?: (x: number, y: number, z: number) => number) {
  const nx = Math.ceil((hi[0] - lo[0]) / cell) + 1, ny = Math.ceil((hi[1] - lo[1]) / cell) + 1, nz = Math.ceil((hi[2] - lo[2]) / cell) + 1, F = new Float32Array(nx * ny * nz), I = (i: number, j: number, k: number) => (k * ny + j) * nx + i;
  const f = (x: number, y: number, z: number, set: Prim[]) => { let d = 1e9; for (const p of set) { const e = p.d(x, y, z), h = Math.max(p.k - Math.abs(d - e), 0); d = Math.min(d, e) - (h * h) / (4 * p.k || 1); } return d; };
  const B = 6; // blok: buang primitif yang jauh
  for (let K = 0; K < nz; K += B) for (let J = 0; J < ny; J += B) for (let I0 = 0; I0 < nx; I0 += B) {
    const c = B / 2, X = lo[0] + (I0 + c) * cell, Y = lo[1] + (J + c) * cell, Z = lo[2] + (K + c) * cell, R = cell * B * 0.9, near = prims.filter((p) => p.d(X, Y, Z) < R + p.k + cell * 2), far = near.length ? 0 : 1;
    for (let k = K; k < Math.min(nz, K + B); k++) for (let j = J; j < Math.min(ny, J + B); j++) for (let i = I0; i < Math.min(nx, I0 + B); i++) { if (far) { F[I(i, j, k)] = R; continue; } const x = lo[0] + i * cell, y = lo[1] + j * cell, z = lo[2] + k * cell; F[I(i, j, k)] = f(x, y, z, near) + (disp ? disp(x, y, z) : 0); }
  }
  const id = new Int32Array(F.length).fill(-1), P: number[] = [], C: number[] = [], T: number[] = [], col = new Map<string, THREE.Color>();
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = [0, 1, 2, 3, 4, 5, 6, 7].map((q) => F[I(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]); let m = 0; for (let q = 0; q < 8; q++) if (v[q] < 0) m++; if (!m || m === 8) continue;
    let sx = 0, sy = 0, sz = 0, n = 0; for (const [a, b] of E) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; }
    const x = lo[0] + (i + sx / n) * cell, y = lo[1] + (j + sy / n) * cell, z = lo[2] + (k + sz / n) * cell; id[I(i, j, k)] = P.length / 3; P.push(x, y, z);
    let bd = 1e9, bc = "#fff"; for (const p of prims) { const d = p.d(x, y, z); if (d < bd) { bd = d; bc = p.c; } } let c = col.get(bc); if (!c) col.set(bc, (c = new THREE.Color(bc))); C.push(c.r, c.g, c.b);
  }
  const quad = (a: number, b: number, c: number, d: number, s: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (s) T.push(a, b, c, a, c, d); else T.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = F[I(i, j, k)] < 0;
    if (s !== F[I(i + 1, j, k)] < 0) quad(id[I(i, j - 1, k - 1)], id[I(i, j, k - 1)], id[I(i, j, k)], id[I(i, j - 1, k)], s);
    if (s !== F[I(i, j + 1, k)] < 0) quad(id[I(i - 1, j, k - 1)], id[I(i - 1, j, k)], id[I(i, j, k)], id[I(i, j, k - 1)], s);
    if (s !== F[I(i, j, k + 1)] < 0) quad(id[I(i - 1, j - 1, k)], id[I(i, j - 1, k)], id[I(i, j, k)], id[I(i - 1, j, k)], s);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.setIndex(T); g.computeVertexNormals();
  return g;
}
