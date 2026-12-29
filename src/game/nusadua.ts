import * as THREE from "three";
import { World } from "./world";
import { Ground, rng } from "./ground";
import { Chunks } from "./chunks";
import { label, surface } from "./materials";
import { bake, box, cyl, part } from "./geo";
import { Blow } from "./fx";
import * as Mo from "./models";
import { barongGuardianPillar, bhimaAnantaboga, candiBentar, elephant, guardian, krishnaArjuna, lembu, lotusFountain, monolith, padmasanaSurya, railing, tuguMandalaPavilion } from "./sculptures";

const X0 = 8540, Z0 = 606, NXI = 292, NZI = 379; // petak 1 m
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mixn = (a: number, b: number, t: number) => a + (b - a) * t;
/** Titik kunci dari OpenStreetMap */
export const KEY = { statue: [8696, 794], wto: [8647, 786], gate: [8552, 766], deck1: [8783.2, 886.5], deck2: [8784.5, 923], sign: [8744.5, 839], pura: [8655, 943], stage: [8630, 687], heli: [8712, 684] };
const DIR = [0.963, 0.268];

/** Arah yaw Three.js agar muka lokal (+z) menghadap dari titik asal ke titik tujuan */
export const yawToward = (fx: number, fz: number, tx: number, tz: number) => Math.atan2(tx - fx, tz - fz);

/** Daftar lengkap bundaran BTDC/ITDC Nusa Dua dari data jalan OpenStreetMap: [x, z, clearR] */
export const ITDC_ROUNDABOUTS: [number, number, number][] = [
  [7465.4, 94.4, 33.8], // 0: Bundaran Utama ITDC — Tugu Mandala (1985)
  [7390.4, 1221.9, 7.0], // 1: Bundaran Selatan / Novotel / Jl. Pantai Mengiat — Bhima Anantaboga
  [7648, -141, 19.5], // 2: Bundaran Utara / Sofitel — Gajah Putih & Air Mancur Teratai
  [7575.7, 931.3, 8.0], // 3: Bundaran Ayodya / Armatera — Padmasana Cakra Surya
  [7359.9, -30.5, 11.5], // 4: Bundaran Pratama Barat / Kayumanis — Pilar Barong
  [7745.2, 214.3, 13.0], // 5: Bundaran Lagoon / Westin — Air Mancur Teratai Besar
  [7646, 1071, 9.0], // 6: Bundaran Sawangan Timur — Air Mancur Teratai
  [7788.3, 536.1, 5.9], // 7: Bundaran Bali Collection — Guci Teratai Emas
  [7349.5, 1341.6, 3.5], // 8: Bundaran Gerbang Selatan / Sawangan
  [8525.0, 759.8, 3.6], // 9: Bundaran Pintu Masuk Peninsula Island
];

export const isInsideItdcRoundabout = (x: number, z: number, pad = 0) =>
  ITDC_ROUNDABOUTS.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r + pad);
const PATHS: [number, number[]][] = [
  [3, [8601, 691, 8604, 687, 8611, 682, 8618, 673, 8632, 666, 8657, 662, 8671, 668, 8677, 674]], [2.8, [8742, 746, 8733, 742, 8721, 727, 8701, 711, 8677, 704, 8651, 702, 8629, 707, 8599, 724, 8583, 736, 8572, 741, 8558, 745, 8552, 747, 8541, 750]],
  [2.6, [8732, 835, 8735, 839, 8746, 846, 8755, 848, 8764, 854, 8767, 862, 8769, 883, 8769, 898, 8772, 907, 8773, 915, 8780, 922]], [2.6, [8769, 883, 8776, 887, 8780, 887]],
  [2.8, [8566, 775, 8573, 798, 8575, 816, 8585, 834, 8597, 850, 8609, 859, 8623, 869]], [3.6, [8541, 762.5, 8557, 768, 8576, 772, 8581, 773, 8626, 782, 8668, 790, 8684, 793]],
  [3, [8745, 806, 8732, 835, 8715, 853, 8699, 864, 8686, 871, 8666, 873, 8652, 873, 8640, 871, 8623, 869, 8600, 867, 8580, 876, 8564, 877, 8551, 873, 8542, 865]], [3, [8568, 770, 8583, 736, 8587, 722, 8592, 705, 8598, 696, 8601, 691]],
  [3, [8677, 674, 8683, 679, 8709, 704, 8734, 735, 8742, 746, 8746, 773, 8746, 788, 8745, 806]], [2.2, [8746, 788, 8722, 790, 8707, 791]], [2.6, [8701.5, 744, 8697.5, 782]], [2.2, [8701, 711, 8702.5, 733]],
  [1.8, [8722, 790, 8720, 782, 8715, 773, 8707, 767, 8693, 764, 8683, 769, 8680, 772, 8676, 791, 8675, 799, 8681, 804, 8690, 808, 8697, 815, 8707, 819, 8718, 823, 8732, 835]], [2, [8652, 873, 8654, 895, 8655, 932]],
];
export class NusaDua {
  group = new THREE.Group(); mesh!: THREE.Mesh; blow!: Blow; coast: number[] = []; solids: number[][] = []; private hs = new Float32Array(NXI * NZI); private ds = new Float32Array(NXI * NZI); private ps = new Float32Array(NXI * NZI); private H0 = new Float32Array(64 * 80); private yT = 0; yD1 = 0; yD2 = 0; places: [number, number][] = [];
  private jets: { mesh: THREE.Mesh; baseY: number; phase: number; amp: number }[] = [];
  constructor(private w: World) { this.terrain(); }
  update(timeSec: number) {
    for (const j of this.jets) {
      const s = 0.88 + Math.sin(timeSec * 4.2 + j.phase) * j.amp;
      j.mesh.scale.set(1, s, 1);
      j.mesh.position.y = j.baseY + (s - 1) * 0.9;
    }
  }
  private seg(x: number, z: number, p: number[], from = 2) { let b = 1e9; for (let i = from; i < p.length; i += 2) { const ax = p[i - 2], az = p[i - 1], dx = p[i] - ax, dz = p[i + 1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), d = (x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2; if (d < b) b = d; } return Math.sqrt(b); }
  private terrain() {
    const w = this.w, c = this.coast; for (const q of w.coast) for (let i = 0; i < q.p.length; i += 2) { const x = q.p[i], z = q.p[i + 1]; if (x > 8500 && z > 600 && z < 980) c.push(x, z); }
    w.h0 = w.h.slice(); const orig = w.terrain.bind(w), L: number[][] = [];
    for (let j = 0; j < w.H; j++) { const z = w.Z0 + j * 20; if (z < 560 || z > 1040) continue; for (let i = 0; i < w.W; i++) { const x = w.X0 + i * 20; if (x > 8480 && x < 8860 && w.h[j * w.W + i] > 3.4) L.push([x, z, w.h[j * w.W + i]]); } }
    for (let j = 0; j < 80; j++) for (let i = 0; i < 64; i++) { const x = X0 + i * 5, z = Z0 + j * 5; let s = 0, k = 0; for (const l of L) { const d = (l[0] - x) ** 2 + (l[1] - z) ** 2; if (d > 6400) continue; const q = 1 / (d + 90) ** 2; s += l[2] * q; k += q; } this.H0[j * 64 + i] = k ? s / k : 5.5; }
    const h0 = (x: number, z: number) => { const u = (x - X0) / 5, v = (z - Z0) / 5, i = Math.max(0, Math.min(62, Math.floor(u))), j = Math.max(0, Math.min(78, Math.floor(v))), a = u - i, b = v - j, k = j * 64 + i, H = this.H0; return mixn(mixn(H[k], H[k + 1], a), mixn(H[k + 64], H[k + 65], a), b); };
    const hash = (i: number, j: number) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }, n = (x: number, z: number) => { const i = Math.floor(x), j = Math.floor(z), a = x - i, b = z - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return mixn(mixn(hash(i, j), hash(i + 1, j), u), mixn(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
    const poly = [8470, 722, 8470, 807, ...c], inside = (x: number, z: number) => { let o = false; for (let i = 0, j = poly.length - 2; i < poly.length; j = i, i += 2) if (poly[i + 1] > z !== poly[j + 1] > z && x < ((poly[j] - poly[i]) * (z - poly[i + 1])) / (poly[j + 1] - poly[i + 1]) + poly[i]) o = !o; return o; };
    for (let j = 0; j < NZI; j++) for (let i = 0; i < NXI; i++) {
      const x = X0 + i, z = Z0 + j, k = j * NXI + i, cleft = Math.hypot((x - 8792) / 5, (z - 896) / 15) < 1.2; let d = this.seg(x, z, c) * (inside(x, z) ? 1 : -1); d += (n(x * 0.33, z * 0.33) - 0.5) * (cleft ? 0.9 : 3) + (cleft ? -0.55 : 0); let pd = 99; for (const [pw, p] of PATHS) pd = Math.min(pd, this.seg(x, z, p) - pw / 2);
      for (const [q, r] of [[KEY.deck1, 4], [KEY.deck2, 4.4], [KEY.sign, 5], [KEY.pura, 9]] as [number[], number][]) pd = Math.min(pd, Math.hypot(x - q[0], z - q[1]) - r); this.ds[k] = d; this.ps[k] = pd;
      const amp = ss(15, 7, d) * ss(0.6, 3.6, pd), ridge = 1 - Math.abs(n(x * 0.42 + 9, z * 0.42) * 2 - 1), r2 = 1 - Math.abs(n(x * 0.95, z * 0.95 + 5) * 2 - 1);
      let top = h0(x, z) - 1.15 * ss(11, 1, d) * ss(0, 5, pd) + amp * (ridge * ridge * 0.75 + r2 * r2 * 0.62 - 0.45) + (hash(i, j) - 0.5) * 0.5 * amp;
      const s = (x - 8549) * DIR[0] + (z - 765) * DIR[1], t = -(x - 8549) * DIR[1] + (z - 765) * DIR[0]; top += 0.8 * ss(-1.6, 1.4, s) * (1 - ss(26, 60, s)) * (1 - ss(13, 24, Math.abs(t)));
      let y = d > 0.35 ? top : mixn(top, -3.6, ss(0.35, cleft ? -0.9 : -2.4, d)); y = mixn(orig(x, z), y, ss(8540, 8562, x)); this.hs[k] = y;
    }
    for (let j = 0; j < w.H; j++) { const z = w.Z0 + j * 20; if (z < 612 || z > 984) continue; for (let i = 0; i < w.W; i++) { const x = w.X0 + i * 20; if (x < 8556 || x > 8828) continue; const d = this.d(x, z); if (d > -16) w.h[j * w.W + i] = -5; } }
    this.yT = this.ground(KEY.statue[0], KEY.statue[1]) + 0.9; const hi = (q: number[], r: number) => { let m = 0; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.hypot(a, b) <= r + 0.5) m = Math.max(m, this.ground(q[0] + a, q[1] + b)); return m + 0.1; }; this.yD1 = hi(KEY.deck1, 4); this.yD2 = hi(KEY.deck2, 4);
    w.patch = { x0: X0, z0: Z0, x1: X0 + NXI - 1.01, z1: Z0 + NZI - 1.01, ground: (x, z) => this.ground(x, z), walk: (x, z) => this.walk(x, z) };
    for (let i = 0; i < w.nb; i++) { const b = w.bbox[i * 4], bz = w.bbox[i * 4 + 1]; if (b > 8560 && b < 8830 && bz > 620 && bz < 970) w.bk[i] = 6; }
  }
  private at(a: Float32Array, x: number, z: number) { const u = x - X0, v = z - Z0, i = Math.max(0, Math.min(NXI - 2, Math.floor(u))), j = Math.max(0, Math.min(NZI - 2, Math.floor(v))), fu = Math.max(0, Math.min(1, u - i)), fv = Math.max(0, Math.min(1, v - j)), k = j * NXI + i, A = a[k], D = a[k + 1], B = a[k + NXI], C = a[k + NXI + 1]; return fu + fv < 1 ? A + (D - A) * fu + (B - A) * fv : C + (B - C) * (1 - fu) + (D - C) * (1 - fv); }
  inside(x: number, z: number) { return x > X0 + 2 && x < X0 + NXI - 2 && z > Z0 && z < Z0 + NZI - 2; }
  d(x: number, z: number) { return this.at(this.ds, x, z); }
  ground(x: number, z: number) { return this.at(this.hs, x, z); }
  walk(x: number, z: number) {
    let g = this.ground(x, z); const r = Math.hypot(x - KEY.statue[0], z - KEY.statue[1]); if (r < 14) g = Math.max(g, this.yT - Math.max(0, Math.ceil((r - 12.2) / 0.6)) * 0.3);
    if (Math.abs(x - KEY.deck1[0]) < 3.7 && Math.abs(z - KEY.deck1[1]) < 3.6) g = Math.max(g, this.yD1); if (Math.hypot(x - KEY.deck2[0], z - KEY.deck2[1]) < 4.5) g = Math.max(g, this.yD2);
    const a = Math.hypot(x - KEY.stage[0], z - KEY.stage[1]); if (a > 6 && a < 12 && z < KEY.stage[1] + 3) g += (Math.floor((a - 6) / 1.2) + 1) * 0.36; return g;
  }
  /** −1 di luar pulau, 0 bukan rumput, >0 tinggi rumput */
  lawn = (x: number, z: number) => { if (!this.inside(x, z)) return -1; const d = this.d(x, z), p = this.at(this.ps, x, z); if (d < 11 || p < 0.35 || Math.hypot(x - 8696, z - 794) < 14.5 || Math.hypot(x - KEY.wto[0], z - KEY.wto[1]) < 6.4 || Math.hypot(x - 8712, z - 684) < 9.5 || Math.hypot(x - 8630, z - 687) < 14) return 0; return d < 19 ? 1.05 : 0.3; };

  private paint() {
    const c = document.createElement("canvas"), K = 5.2; c.width = Math.round((NXI - 1) * K); c.height = Math.round((NZI - 1) * K); const g = c.getContext("2d")!, r = rng(5), sx = c.width / (NXI - 1), sz = c.height / (NZI - 1); g.setTransform(sx, 0, 0, sz, -X0 * sx, -Z0 * sz);
    g.fillStyle = "#8a7b60"; g.fillRect(X0, Z0, NXI, NZI); g.lineJoin = g.lineCap = "round";
    const im = new ImageData(NXI, NZI); for (let k = 0; k < this.ds.length; k++) { const a = ss(8.5, 12.5, this.ds[k]), x = k % NXI, z = Math.floor(k / NXI), v = 0.9 + 0.12 * Math.sin(x * 0.09 + Math.sin(z * 0.06) * 2) * Math.sin(z * 0.08) + r() * 0.05, dry = ss(20, 12, this.ds[k]); im.data.set([(104 + dry * 26) * v, (132 - dry * 6) * v, (58 + dry * 8) * v, a * 255], k * 4); }
    const t = document.createElement("canvas"); t.width = NXI; t.height = NZI; t.getContext("2d")!.putImageData(im, 0, 0); g.drawImage(t, X0 - 0.5, Z0 - 0.5, NXI, NZI);
    for (let i = 0; i < 260; i++) { const x = X0 + r() * NXI, z = Z0 + r() * NZI; if (this.d(x, z) < 12) continue; const R = 1 + r() * 4.5, q = g.createRadialGradient(x, z, 0, x, z, R); q.addColorStop(0, r() < 0.4 ? "rgba(146,128,78,.34)" : "rgba(82,116,42,.34)"); q.addColorStop(1, "rgba(110,120,60,0)"); g.fillStyle = q; g.fillRect(x - R, z - R, R * 2, R * 2); }
    { const q = g.createLinearGradient(X0, 0, X0 + 18, 0); q.addColorStop(0, "rgba(127,140,80,1)"); q.addColorStop(1, "rgba(127,140,80,0)"); g.fillStyle = q; g.fillRect(X0, 712, 18, 104); }
    const line = (p: number[], w: number, col: string) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.lineWidth = w; g.strokeStyle = col; g.stroke(); };
    for (const [w, p] of PATHS) line(p, w + 1.3, "rgba(120,104,72,.45)"); for (const [w, p] of PATHS) line(p, w + 0.3, "#6c6a66"); for (const [w, p] of PATHS) line(p, w - 0.12, "#a3a19c");
    const disc = (x: number, z: number, R: number, col: string) => { g.beginPath(); g.arc(x, z, R, 0, 7); g.fillStyle = col; g.fill(); }; disc(KEY.wto[0], KEY.wto[1], 6.1, "#6c6a66"); disc(KEY.wto[0], KEY.wto[1], 5.8, "#aaa7a0");
    g.beginPath(); g.moveTo(8668, 790); for (const [x, z] of [[8672, 770], [8680, 772], [8688, 774], [8684, 793], [8681, 804], [8680, 812], [8664, 808]]) g.lineTo(x, z); g.closePath(); g.fillStyle = "#a19f9a"; g.fill();
    const [hx, hz] = KEY.heli; disc(hx, hz, 9.2, "#77777a"); g.strokeStyle = "#e9e9e4"; g.lineWidth = 0.45; g.beginPath(); g.arc(hx, hz, 7.6, 0, 7); g.stroke(); g.lineWidth = 0.75; g.lineCap = "butt"; g.beginPath(); g.moveTo(hx - 1.6, hz - 2.6); g.lineTo(hx - 1.6, hz + 2.6); g.moveTo(hx + 1.6, hz - 2.6); g.lineTo(hx + 1.6, hz + 2.6); g.moveTo(hx - 1.6, hz); g.lineTo(hx + 1.6, hz); g.stroke();
    disc(KEY.stage[0], KEY.stage[1], 13, "#8f8d89"); g.fillStyle = "#9b9890"; g.fillRect(KEY.pura[0] - 9, KEY.pura[1] - 9, 18, 18);
    const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; T.anisotropy = 8; T.flipY = false; return T;
  }
  build(gr: Ground, ch: Chunks, far: (m: THREE.Object3D) => void) {
    const pos: number[] = [], nor: number[] = [], uv: number[] = [], rk: number[] = [], idx: number[] = [], h = this.hs, id = new Int32Array(h.length).fill(-1);
    for (let j = 0; j < NZI; j++) for (let i = 0; i < NXI; i++) { const k = j * NXI + i, l = h[k - (i ? 1 : 0)], r = h[k + (i < NXI - 1 ? 1 : 0)], u = h[k - (j ? NXI : 0)], d = h[k + (j < NZI - 1 ? NXI : 0)], L = Math.hypot(l - r, 2, u - d); id[k] = pos.length / 3; pos.push(X0 + i, h[k], Z0 + j); nor.push((l - r) / L, 2 / L, (u - d) / L); uv.push(i / (NXI - 1), j / (NZI - 1)); rk.push(ss(12, 8.5, this.ds[k]) * ss(0.15, 1.3, this.ps[k]) * ss(8545, 8560, X0 + i)); }
    for (let j = 0; j < NZI - 1; j++) for (let i = 0; i < NXI - 1; i++) { const a = j * NXI + i, b = a + NXI, c = b + 1, d = a + 1; if (Math.max(h[a], h[b], h[c], h[d]) < -3.4) continue; idx.push(a, b, d, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("aRock", new THREE.Float32BufferAttribute(rk, 1)); g.setIndex(idx);
    const m = gr.makeMat(false, true); m.map = this.paint(); this.mesh = new THREE.Mesh(g, m); this.mesh.receiveShadow = this.mesh.castShadow = true; far(this.mesh); this.objects(ch);
  }
  private objects(ch: Chunks) {
    const G = this.group, w = this.w, stone = surface("rock", 0.42, { lum: 0.7, grime: 0.75, normal: 0.7 }), block = surface("coral", 0.36, { lum: 0.62, grime: 0.55, normal: 0.8 }), wall = surface("coral", 0.5, { lum: 0.95, normal: 1.2, grime: 0.35 }), conc = surface("asphalt", 0.5, { lum: 0.9, grime: 0.85 }), pave = surface("paving", 0.45, { lum: 0.9 }), wood = surface("planks", 0.5, { lum: 0.95 }), smooth = surface("asphalt", 1.1, { lum: 0.4, grime: 0.3, normal: 0.3, rough: 0.6 }), bronze = surface("rock", 0.55, { lum: 0.5, grime: 0.95, normal: 0.35, rough: 0.6, metal: 0.3 });
    const add = (g: THREE.BufferGeometry, mt: THREE.Material, x: number, y: number, z: number, yaw = 0, s = 1) => { const m = new THREE.Mesh(g, mt); m.position.set(x, y, z); m.rotation.y = yaw; m.scale.setScalar(s); m.castShadow = m.receiveShadow = true; G.add(m); return m; };
    const decal = (t: THREE.Texture, W: number, H: number, x: number, y: number, z: number, yaw: number, lit = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.45, metalness: 0.25, polygonOffset: true, polygonOffsetFactor: -2, emissiveMap: lit ? t : null, emissive: lit ? "#fff" : "#000", emissiveIntensity: lit })); m.position.set(x, y, z); m.rotation.y = yaw; m.receiveShadow = true; G.add(m); return m; };
    const gy = (x: number, z: number) => this.ground(x, z);
    // ---- patung Kresna–Arjuna 17 m, menghadap pintu masuk Peninsula Island (gapura)
    const yawStatue = yawToward(KEY.statue[0], KEY.statue[1], KEY.gate[0], KEY.gate[1]);
    { const [x, z] = KEY.statue, y = this.yT, P: THREE.BufferGeometry[] = [], C = "#c9bea2", D = "#9a8f79"; add(bake([0, 1, 2].map((k) => part(cyl(12.2 + (2 - k) * 0.6, 12.25 + (2 - k) * 0.6, 0.3, 48), "#a7a49c", [0, -0.75 + k * 0.3, 0]))), pave, x, y, z);
      const oct = (r: number, hh: number, yy: number, c: string) => P.push(part(new THREE.CylinderGeometry(r, r, hh, 8), c, [0, yy, 0], [0, Math.PI / 8, 0])); oct(4.7, 0.45, 0.22, D); oct(4.45, 0.3, 0.6, C); oct(4.05, 5.6, 3.5, C); oct(4.3, 0.3, 6.35, D); oct(4.55, 0.28, 6.64, C); oct(4.95, 0.34, 6.95, "#6f695d"); oct(4.6, 0.2, 7.2, D);
      for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4 + Math.PI / 8; P.push(part(box(0.75, 5.5, 0.75), C, [Math.sin(a) * 4.02, 3.45, Math.cos(a) * 4.02], [0, a, 0]), part(box(0.95, 0.3, 0.95), D, [Math.sin(a) * 4.02, 1.05, Math.cos(a) * 4.02], [0, a, 0]), part(box(0.95, 0.35, 0.95), D, [Math.sin(a) * 4.02, 6.0, Math.cos(a) * 4.02], [0, a, 0])); }
      add(bake(P), block, x, y, z, yawStatue); const d: THREE.BufferGeometry[] = []; for (const s of [0, 1, 2, 3]) { const a = (s * Math.PI) / 2, R = 3.76, S = Math.sin(a), Q = Math.cos(a); d.push(part(box(2.5, 3.4, 0.14), "#4b2c1c", [S * R, 2.45, Q * R], [0, a, 0])); for (const k of [-0.55, 0.55]) d.push(part(box(0.86, 2.75, 0.08), "#8f9a96", [S * (R + 0.06) + Q * k, 2.42, Q * (R + 0.06) - S * k], [0, a, 0])); d.push(part(box(3, 0.34, 0.34), "#cfc5ad", [S * R, 4.35, Q * R], [0, a, 0])); } add(bake(d), ch.propMat, x, y, z, yawStatue);
      add(krishnaArjuna(), bronze, x, y + 7.28, z, yawStatue); this.solids.push([x, z, 4.7, 18]); }
    // ---- prasasti WTO, menghadap pintu masuk Peninsula Island (gapura)
    const yawWto = yawToward(KEY.wto[0], KEY.wto[1], KEY.gate[0], KEY.gate[1]);
    { const [x, z] = KEY.wto, y = gy(x, z), fx = Math.sin(yawWto) * 0.51, fz = Math.cos(yawWto) * 0.51; add(monolith(6.4, 3.1, 2), stone, x, y + 0.95, z, yawWto); add(bake([part(box(4.6, 1, 1.7), "#77736a", [0, 0.45, 0]), part(box(5, 0.16, 2), "#8c887e", [0, 0.98, 0])]), stone, x, y, z, yawWto);
      decal(label(1024, 512, (g) => { g.fillStyle = "#ffd35e"; g.textAlign = "center"; g.font = "700 38px Georgia, serif"; g.fillText("PENANAMAN POHON OLEH", 500, 92); g.fillText("DELEGASI WTO DI PULAU NUSA DUA", 500, 136); g.fillStyle = "rgba(255,208,90,.85)"; for (let c = 0; c < 6; c++) for (let i = 0; i < 17; i++) { g.fillRect(120 + c * 135, 178 + i * 16, 60 + ((i * 37 + c * 53) % 48), 6); } }), 4.7, 2.35, x + fx, y + 2.35, z + fz, yawWto, 0.22); this.solids.push([x, z, 2.6, 4]); }
    // ---- gapura masuk (barat), tangga, gajah putih
    const yawG = Math.atan2(-DIR[0], -DIR[1]), loc = (s: number, t: number): [number, number] => [8549 + s * DIR[0] - t * DIR[1], 765 + s * DIR[1] + t * DIR[0]];
    { const [x, z] = loc(3.2, 0), y = gy(x, z); add(candiBentar(6.2, 6.2), stone, x, y - 0.1, z, yawG); for (const t of [-5, 5]) { const q = loc(3.2, t); this.solids.push([q[0], q[1], 1.7, 6]); } const st: THREE.BufferGeometry[] = []; for (let i = 0; i < 5; i++) st.push(part(box(6.2 - i * 0.12, 0.18, 0.7), "#c9c1ac", [0, i * 0.17 - 0.1, 2.4 - i * 0.68])); const [sx, sz] = loc(0.2, 0); add(bake(st), pave, sx, gy(...loc(-3, 0)) + 0.08, sz, yawG);
      const E = elephant(); for (const [s, t, a] of [[-1.2, -5.2, 0.4], [-1.2, 5.4, -0.4], [-1.4, 9.5, -0.6], [-1.4, -9.2, 0.6]]) { const [ex, ez] = loc(s, t); add(E, smooth, ex, w.terrain(ex, ez) + 0.62, ez, yawG + a, 1.05); } const pl: THREE.BufferGeometry[] = []; for (const t of [-1, 1]) pl.push(part(box(9.5, 1.1, 1.9), "#a39b89", [t * 8.4, 0.2, 0])); const [px, pz] = loc(-1.2, 0); add(bake(pl), wall, px, w.terrain(px, pz) + 0.05, pz, yawG);
      const [nx, nz] = ITDC_ROUNDABOUTS[9], ny = w.terrain(nx, nz); add(monolith(4.8, 2.5, 5), stone, nx, ny + 0.85, nz, yawG); add(bake([part(box(4.4, 0.85, 1.75), "#d8d0bc", [0, 0.42, 0])]), wall, nx, ny + 0.16, nz, yawG); const f = [-DIR[0] * 0.51, -DIR[1] * 0.51]; decal(label(1024, 512, (g) => { g.fillStyle = "#d9b355"; g.textAlign = "center"; g.font = "700 88px Georgia, serif"; g.fillText("NUSA GEDE ISLAND", 512, 170); g.font = "600 62px Georgia, serif"; g.fillText("( PENINSULA ISLAND )", 512, 262); g.font = "italic 400 48px Georgia, serif"; g.fillText("at", 512, 326); g.font = "italic 600 60px Georgia, serif"; g.fillText("Nusa Dua Resort Bali", 512, 402); }), 3.65, 1.82, nx + f[0], ny + 1.9, nz + f[1], yawG, 0.22); this.solids.push([nx, nz, 2.3, 4]); }
    // ---- dinding "Waterblow": batu karang melengkung, atap beton, tanaman rambat
    { const [x, z] = KEY.sign, y = gy(x, z), yaw = Math.atan2(-0.42, 0.9), wg: THREE.BufferGeometry[] = [], cg: THREE.BufferGeometry[] = [], vines: number[][] = []; const R = 16, n = 12; const arc = (a: number, r: number): [number, number] => [Math.sin(a) * r, R - Math.cos(a) * r]; // cekung ke +z
      for (let i = 0; i < n; i++) { const a = -0.4 + ((i + 0.5) / n) * 0.8, [px, pz] = arc(a, R); wg.push(part(box((0.8 * R) / n + 0.06, 3, 0.55), "#cdbb94", [px, 1.45, pz], [0, -a, 0])); const [qx, qz] = arc(a, R - 0.75); cg.push(part(box((0.8 * R) / n + 0.05, 0.42, 2.7), "#b9b6ae", [qx, 3.2 + i * 0.045, qz], [0, -a, 0])); }
      for (const s of [-1, 1]) { const [px, pz] = arc(s * 0.41, R - 0.4); wg.push(part(box(0.7, 3.2, 1.7), "#c4b088", [px, 1.5, pz], [0, -s * 0.41, 0])); } add(bake(wg), wall, x, y, z, yaw); add(bake(cg), conc, x, y, z, yaw);
      const S = Math.sin(yaw), C = Math.cos(yaw); for (let i = 0; i < 9; i++) { const a = -0.36 + (i / 8) * 0.72, [px, pz] = arc(a, R - 2.15); vines.push([x + px * C + pz * S, y + 3.45 + i * 0.05, z - px * S + pz * C, 0.8 + (i % 3) * 0.25, yaw - a, 1]); } G.add(ch.inst("vine", vines, ch.plantMat));
      const T = label(1024, 320, (g) => { g.strokeStyle = g.fillStyle = "#4b5054"; g.lineWidth = 17; g.lineCap = "round"; g.beginPath(); g.moveTo(40, 190); g.quadraticCurveTo(110, 170, 130, 90); g.quadraticCurveTo(150, 190, 205, 185); g.moveTo(140, 200); g.quadraticCurveTo(200, 185, 215, 120); g.quadraticCurveTo(238, 200, 300, 190); g.stroke(); g.font = "italic 400 158px Georgia, serif"; g.fillText("Waterblow", 316, 178); g.font = "600 58px 'Trebuchet MS', sans-serif"; g.fillText("The NUSA DUA", 520, 262); }); const dm = decal(T, 1, 1, x, y, z, yaw), dgeo = new THREE.PlaneGeometry(7, 2.19, 28, 1); { const p = dgeo.attributes.position, rr = R - 0.31; for (let i = 0; i < p.count; i++) { const a = p.getX(i) / rr; p.setXYZ(i, Math.sin(a) * rr, p.getY(i) + 1.62, R - Math.cos(a) * rr); } dgeo.computeVertexNormals(); } dm.geometry = dgeo; for (const t of [-5, -2.5, 0, 2.5, 5]) this.solids.push([x + t * C + 0.2 * S, z - t * S, 0.9, 4]); }
    // ---- dek pandang 1 (persegi) & 2 (bundar)
    { const [x, z] = KEY.deck1, y = this.yD1; add(bake([part(box(7.4, 0.14, 7.2), "#8d7358", [0, -0.07, 0]), ...[-3.2, 0, 3.2].flatMap((a) => [-3.2, 3.2].map((b) => part(box(0.22, 5, 0.22), "#6a5947", [a, -2.6, b])))]), wood, x, y, z); add(railing([[-1.2, 0, 3.5], [3.6, 0, 3.5], [3.6, 0, -3.5], [-3.6, 0, -3.5], [-3.6, 0, -1.6]]), ch.propMat, x, y, z);
      const [a, b] = KEY.deck2, y2 = this.yD2; add(bake([part(cyl(4.6, 4.6, 0.14, 32), "#8d7358", [0, -0.07, 0]), ...[0, 1, 2, 3, 4, 5].map((k) => part(box(0.22, 5, 0.22), "#6a5947", [Math.cos(k * 1.05) * 3.9, -2.6, Math.sin(k * 1.05) * 3.9]))]), wood, a, y2, b); const rr: [number, number, number][] = []; for (let k = 0; k <= 20; k++) { const q = Math.PI + 0.42 + (k / 20) * (6.283 - 0.84); rr.push([Math.cos(q) * 4.45, 0, Math.sin(q) * 4.45]); } add(railing(rr), ch.propMat, a, y2, b); this.places.push([a, b]); }
    // ---- Taksu Art Stage
    { const [x, z] = KEY.stage, y = gy(x, z), s: THREE.BufferGeometry[] = [], c2: THREE.BufferGeometry[] = []; for (let i = 0; i < 5; i++) { const r0 = 6 + i * 1.2; s.push(part(new THREE.ExtrudeGeometry((() => { const q = new THREE.Shape(); q.absarc(0, 0, r0 + 1.2, -0.25, Math.PI + 0.25, false); q.absarc(0, 0, r0, Math.PI + 0.25, -0.25, true); return q; })(), { depth: 0.36 * (i + 1), bevelEnabled: false, curveSegments: 30 }).rotateX(-Math.PI / 2), i % 2 ? "#b3afa6" : "#a5a198", [0, 0, 0])); } for (let k = 0; k < 16; k++) { const a = -0.25 + ((k + 0.5) / 16) * 3.64; if (k > 6 && k < 9) continue; c2.push(part(box(2.75, 3.3 + (k % 3) * 0.15, 0.4), "#9d998f", [Math.cos(a) * 12.4, 1.6, -Math.sin(a) * 12.4], [0, a + Math.PI / 2, 0])); } add(bake(s), conc, x, y, z); add(bake(c2), conc, x, y, z);
      decal(label(768, 640, (g) => { g.fillStyle = "#17181a"; g.fillRect(0, 0, 768, 640); g.strokeStyle = "rgba(255,255,255,.06)"; for (let i = 0; i < 24; i++) { g.strokeRect(i * 32, 0, 32, 640); g.strokeRect(0, i * 32, 768, 32); } g.fillStyle = "#c93a2c"; g.beginPath(); g.ellipse(384, 270, 120, 92, 0, 0, 7); g.fill(); g.fillStyle = "#d9a93a"; for (let i = 0; i < 11; i++) { g.beginPath(); g.ellipse(384 + (i - 5) * 26, 172 - Math.cos((i - 5) * 0.28) * 34, 16, 46, (i - 5) * 0.12, 0, 7); g.fill(); } g.fillStyle = "#fff"; for (const s2 of [-1, 1]) { g.beginPath(); g.arc(384 + s2 * 46, 250, 24, 0, 7); g.fill(); } g.fillStyle = "#111"; for (const s2 of [-1, 1]) { g.beginPath(); g.arc(384 + s2 * 46, 252, 11, 0, 7); g.fill(); } g.fillStyle = "#fff"; g.fillRect(322, 306, 124, 24); g.textAlign = "center"; g.font = "800 50px 'Trebuchet MS', sans-serif"; g.fillStyle = "#e8e4d8"; g.fillText("KECAK AND BARONG DANCE", 384, 468); g.fillText("THE NUSA DUA", 384, 528); }), 5.4, 4.5, x, y + 2.4, z - 12.9, Math.PI); }
    // ---- Pura Dalem Bias Tugel
    { const [x, z] = KEY.pura, y = gy(x, z); add(Mo.meruGeo(3, 1.05), stone, x + 2.5, y, z + 3.5); add(Mo.meruGeo(5, 0.8), stone, x - 3.6, y, z + 4); add(candiBentar(4.6, 1.7), stone, x, y, z - 7.5, Math.PI); this.solids.push([x + 2.5, z + 3.5, 2.6, 9], [x - 3.6, z + 4, 2, 9]); const wl: THREE.BufferGeometry[] = []; for (const s of [-1, 1]) wl.push(part(box(0.5, 1.7, 15), "#cfc5ae", [s * 7.6, 0.8, 0]), part(box(0.75, 0.2, 15.2), "#80796c", [s * 7.6, 1.72, 0])); wl.push(part(box(15.6, 1.7, 0.5), "#cfc5ae", [0, 0.8, 7.4]), part(box(15.8, 0.2, 0.75), "#80796c", [0, 1.72, 7.4])); add(bake(wl), wall, x, y, z); }
    // ---- patung penjaga, bangku, lampu taman
    { const Gd = guardian(); for (const [x, z, a, s] of [[8586, 742, 1.2, 1.15], [8722, 820, -2.2, 1.1], [8730, 758, -1.6, 1.1], [8606, 846, 0.6, 1.1]]) { const y = w.terrain(x, z); add(bake([part(box(1.3, 0.6, 1.3), "#8d877b", [0, 0.2, 0])]), stone, x, y, z, a); add(Gd, stone, x, y + 0.5, z, a, s); this.solids.push([x, z, 0.8, 3]); }
      const B: number[][] = [], L: number[][] = []; for (const [pw, p] of [PATHS[1], PATHS[4], PATHS[6], PATHS[8]]) { let d = 9; for (let i = 2; i < p.length; i += 2) { const dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], G2 = Math.hypot(dx, dz) || 1; while (d < G2) { const o = pw / 2 + 0.9, x = p[i - 2] + (dx * d) / G2 + (dz / G2) * o, z = p[i - 1] + (dz * d) / G2 - (dx / G2) * o; if (this.d(x, z) > 5) ((B.length + L.length) % 2 ? B : L).push([x, w.terrain(x, z), z, 1, Math.atan2(-dz, dx) + Math.PI, 1]); d += 17; } d -= G2; } }
      ch.geos.bench = bake([part(box(1.7, 0.07, 0.42), "#8a6a48", [0, 0.45, 0]), part(box(1.7, 0.36, 0.06), "#8a6a48", [0, 0.76, -0.22], [-0.15, 0, 0]), ...[-0.7, 0.7].map((x) => part(box(0.09, 0.45, 0.42), "#55585b", [x, 0.22, 0]))]); ch.geos.plamp = bake([part(cyl(0.05, 0.08, 3, 8), "#3b3f42", [0, 1.5, 0]), part(cyl(0.2, 0.12, 0.34, 8), "#ece7d8", [0, 3.1, 0]), part(new THREE.ConeGeometry(0.3, 0.2, 8), "#3b3f42", [0, 3.36, 0])]);
      const b = ch.inst("bench", B, ch.propMat), l = ch.inst("plamp", L, ch.propMat); b.castShadow = l.castShadow = true; G.add(b, l); const bulb = new THREE.SphereGeometry(0.17, 8, 6).translate(0, 3.1, 0), gl = new THREE.PlaneGeometry(7, 7).rotateX(-Math.PI / 2).translate(0, 0.1, 0); G.add(ch.inst("x", L, ch.bulbMat, bulb), ch.inst("x", L, ch.glowMat, gl)); }
    this.plants(ch, G); this.coral(G, stone);
    // ---- celah asli Water Blow: antara tebing barat dan bongkah karang
    this.blow = new Blow(new THREE.Vector3(8791.3, 0.4, 886), new THREE.Vector3(8794, 0, 906)); G.add(this.blow.group);
    this.mainland(ch, { stone, wall, conc, smooth, pave }, add, decal);
  }
  private plants(ch: Chunks, G: THREE.Group) {
    const r = rng(42), L: Record<string, number[][]> = { tree: [], rain: [], palm: [], frangi: [], bush: [], topiary: [], boug: [], cordy: [], pandan: [], flower: [] }, w = this.w, used: number[][] = [];
    const put = (k: string, x: number, z: number, s: number, gap = 0, trunk = 0) => { const p = this.at(this.ps, x, z); if (p < trunk + 0.35 || (gap && used.some((u) => Math.hypot(u[0] - x, u[1] - z) < gap))) return; for (const [q, R] of [[KEY.statue, 15], [KEY.wto, 9], [KEY.heli, 11], [KEY.stage, 14.5], [KEY.pura, 10]] as [number[], number][]) if (Math.hypot(x - q[0], z - q[1]) < R) return; L[k].push([x, w.terrain(x, z) - 0.06, z, s, r() * 6.28, 0.92 + r() * 0.2]); if (gap) used.push([x, z]); if (trunk) this.solids.push([x, z, trunk, 5]); };
    for (let i = 0; i < 9000; i++) { const x = X0 + r() * NXI, z = Z0 + r() * NZI, d = this.d(x, z); if (d < 9) continue; const c = Math.hypot(x - 8696, z - 794), corr = Math.abs(-(x - 8549) * DIR[1] + (z - 765) * DIR[0]) < 9 && x < 8690, view = x > 8690 && x < 8712 && z > 700 && z < 790; if (corr || view || Math.hypot(x - 8790, z - 902) < 24) continue; const t = r();
      if (z > 895 && z < 975 && x < 8730) { if (t < 0.35) put("tree", x, z, 0.75 + r() * 0.35, 5, 0.25); else if (t < 0.6) put("pandan", x, z, 1, 3); else put("bush", x, z, 0.9 + r() * 0.6, 1.8); continue; }
      if (d < 22) { if (t < 0.16) put("tree", x, z, 0.8 + r() * 0.35, 5.5, 0.25); else if (t < 0.22) put("palm", x, z, 0.8 + r() * 0.3, 6, 0.2); else if (t < 0.36) put("pandan", x, z, 0.9 + r() * 0.5, 4); else if (t < 0.46) put("boug", x, z, 0.8 + r() * 0.6, 2.6); else if (t < 0.6) put("bush", x, z, 0.8 + r() * 0.7, 2.4); }
      else if (d < 48 && t < 0.12) put(r() < 0.4 ? "rain" : "tree", x, z, 0.85 + r() * 0.3, 8.5, 0.35); else if (c > 42 && t < 0.006) put("rain", x, z, 0.8 + r() * 0.25, 14, 0.4); }
    for (const [s, t] of [[-0.5, -8], [-0.7, 8.6], [5, -11], [5, 11], [9, -8], [9, 8.5], [0, -13], [0, 14]]) { const x = 8549 + s * DIR[0] - t * DIR[1], z = 765 + s * DIR[1] + t * DIR[0]; L.frangi.push([x, w.terrain(x, z) - 0.05, z, 1.05 + r() * 0.3, r() * 6, 1]); this.solids.push([x, z, 0.2, 4]); }
    for (let k = 0; k < 26; k++) { const a = (k / 26) * 6.283, x = 8696 + Math.cos(a) * 17.5, z = 794 + Math.sin(a) * 17.5; if (z > 798) L.topiary.push([x, w.terrain(x, z) - 0.1, z, 1 + (k % 3) * 0.14, a, 1]); }
    { const yawW = yawToward(KEY.wto[0], KEY.wto[1], KEY.gate[0], KEY.gate[1]), rx = Math.cos(yawW), rz = -Math.sin(yawW), fx = Math.sin(yawW), fz = Math.cos(yawW);
      for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const along = s * (3.1 + (k % 2) * 0.55), depth = (k - 1.5) * 0.55; L.cordy.push([KEY.wto[0] + rx * along - fx * depth, w.terrain(KEY.wto[0], KEY.wto[1]), KEY.wto[1] + rz * along - fz * depth, 0.85, k, 1]); } }
    for (let i = 0; i < 40; i++) { const x = 8736 + r() * 24, z = 829 + r() * 12; if (z < 838 - (x - 8736) * -0.2) put(i % 3 ? "pandan" : "palm", x, z, 0.75 + r() * 0.3, 2.6); }
    for (const [k, l] of Object.entries(L)) if (l.length) { const m = ch.inst(k, l, ch.plantMat); m.castShadow = m.receiveShadow = true; const c = new THREE.Color(); for (let i = 0; i < l.length; i++) m.setColorAt(i, c.setRGB(0.88 + r() * 0.34, 0.92 + r() * 0.2, 0.82 + r() * 0.22)); G.add(m); }
  }
  /** Duri karang tajam di sepanjang bibir tebing */
  private coral(G: THREE.Group, _m: THREE.Material) {
    const r = rng(9), g: THREE.BufferGeometry[] = []; for (let i = 0; i < 7; i++) { const q = new THREE.ConeGeometry(0.2 + r() * 0.22, 0.6 + r() * 0.75, 5, 3), p = q.attributes.position; for (let k = 0; k < p.count; k++) p.setXYZ(k, p.getX(k) + (r() - 0.5) * 0.15, p.getY(k) + (r() - 0.5) * 0.1, p.getZ(k) + (r() - 0.5) * 0.15); q.computeVertexNormals(); g.push(part(q, ["#6b604f", "#94836a", "#514939"][i % 3], [(r() - 0.5) * 0.9, 0.2, (r() - 0.5) * 0.9], [(r() - 0.5) * 0.7, r() * 6, (r() - 0.5) * 0.7])); }
    const geo = bake(g), mat = surface("rock", 0.7, { lum: 1, normal: 1.4, grime: 0.8 }), l: number[][] = []; for (let i = 0; i < 16000 && l.length < 3400; i++) { const x = X0 + 20 + r() * (NXI - 22), z = Z0 + 4 + r() * (NZI - 8), d = this.d(x, z); if (d < 0.6 || d > 9 || this.at(this.ps, x, z) < 1.1) continue; l.push([x, this.ground(x, z) - 0.12, z, 0.24 + r() * r() * 0.6, r() * 6]); }
    // per petak supaya bisa disembunyikan kamera
    const C = new Map<number, number[][]>(); for (const p of l) { const k = Math.floor((p[0] - X0) / 75) * 10 + Math.floor((p[2] - Z0) / 75); if (!C.has(k)) C.set(k, []); C.get(k)!.push(p); } const o = new THREE.Object3D(); for (const q of C.values()) { const m = new THREE.InstancedMesh(geo, mat, q.length); q.forEach(([x, y, z, s, a], i) => { o.position.set(x, y, z); o.rotation.set(0, a, 0); o.scale.set(s, s * (0.7 + (i % 4) * 0.2), s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.computeBoundingSphere(); m.castShadow = m.receiveShadow = true; G.add(m); }
  }
  // ---- kawasan ITDC di daratan
  private mainland(ch: Chunks, M: Record<string, THREE.Material>, add: (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, yaw?: number, s?: number) => THREE.Mesh, decal: (t: THREE.Texture, W: number, H: number, x: number, y: number, z: number, yaw: number, lit?: number) => THREE.Mesh) {
    const w = this.w, G = this.group;
    { // gerbang utama di ujung Bypass, menghadap barat
      const x = 7003, z = 334, y = w.terrain(x, z), yaw = -Math.PI / 2; add(candiBentar(15, 17), M.stone, x, y - 0.3, z, yaw); for (const s of [-1, 1]) { this.solids.push([x, z + s * 12, 3.2, 14], [x, z + s * 17, 2, 6]); const lx = x - 9, lz = z + s * 11.5; const ly = w.terrain(lx, lz); add(bake([part(box(3, 1.2, 4.4), "#cfc6b1", [0, 0.5, 0]), part(box(3.3, 0.18, 4.7), "#847c6e", [0, 1.15, 0])]), M.wall, lx, ly, lz, yaw); add(lembu(), M.smooth, lx, ly + 1.2, lz, yaw, 1.15); this.solids.push([lx, lz, 2.4, 4]); const fl: number[][] = []; for (let k = 0; k < 9; k++) fl.push([x - 14 + k * 1.7, w.terrain(x - 14 + k * 1.7, z + s * 15) - 0.05, z + s * (14.6 + (k % 2) * 0.8), 1.05, k, 1]); const b = ch.inst("boug", fl, ch.plantMat); b.castShadow = true; G.add(b); }
      const sx = x - 16, sz = z + 13.5, sy = w.terrain(sx, sz); add(bake([part(box(9, 2, 0.6), "#d2c8b2", [0, 0.9, 0]), part(box(9.4, 0.2, 0.9), "#7e776a", [0, 1.95, 0])]), M.wall, sx, sy, sz, yaw + 0.35); decal(label(1024, 200, (g) => { g.fillStyle = "#e7c768"; g.textAlign = "center"; g.font = "600 132px Georgia, serif"; g.fillText("The NUSA DUA", 512, 142); }), 7.4, 1.45, sx + Math.sin(yaw + 0.35) * 0.33, sy + 1.05, sz + Math.cos(yaw + 0.35) * 0.33, yaw + 0.35, 0.25); this.solids.push([sx, sz, 1.6, 3]); }
    { // Tugu Mandala (1985) di bundaran utama ITDC/BTDC + 9 bundaran sekunder asli OSM
      const [x, z, rClear] = ITDC_ROUNDABOUTS[0], y = w.terrain(x, z), yawM = yawToward(x, z, 7003, 334);
      const waterMat = new THREE.MeshStandardMaterial({ color: "#1d8c94", roughness: 0.08, metalness: 0.14, transparent: true, opacity: 0.9 });
      const jetMat = new THREE.MeshBasicMaterial({ color: "#e6f8ff", transparent: true, opacity: 0.68, depthWrite: false });
      const lawnMat = new THREE.MeshStandardMaterial({ color: "#4f8434", roughness: 0.92 });
      const curbMat = new THREE.MeshStandardMaterial({ color: "#d5cebf", roughness: 0.85 });
      const rimOuter = (rIn: number, rOut: number, h: number) => {
        const sh = new THREE.Shape();
        sh.absarc(0, 0, rOut, 0, Math.PI * 2, false);
        const hole = new THREE.Path();
        hole.absarc(0, 0, rIn, 0, Math.PI * 2, true);
        sh.holes.push(hole);
        return new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 48 }).rotateX(-Math.PI / 2);
      };
      // Rumput bundaran rapi & curb berongga pas di dalam lingkar aspal asli
      const outerR = rClear - 0.5;
      const poolR = 17.6;
      const lawn = new THREE.Mesh(new THREE.RingGeometry(poolR + 0.5, outerR - 0.1, 48).rotateX(-Math.PI / 2), lawnMat);
      lawn.position.set(x, y + 0.24, z); lawn.receiveShadow = true; G.add(lawn);
      const outerCurb = new THREE.Mesh(rimOuter(outerR - 0.2, outerR + 0.55, 0.44), curbMat);
      outerCurb.position.set(x, y + 0.02, z); outerCurb.receiveShadow = true; outerCurb.castShadow = true; G.add(outerCurb);
      const poolCurb = new THREE.Mesh(rimOuter(poolR - 0.1, poolR + 0.85, 0.66), curbMat);
      poolCurb.position.set(x, y + 0.02, z); poolCurb.receiveShadow = true; poolCurb.castShadow = true; G.add(poolCurb);
      // Dasar kolam gelap + permukaan air biru jernih
      const poolFloor = new THREE.Mesh(new THREE.CircleGeometry(poolR, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#153d42", roughness: 0.9 }));
      poolFloor.position.set(x, y + 0.16, z); G.add(poolFloor);
      const pool = new THREE.Mesh(new THREE.CircleGeometry(poolR, 40).rotateX(-Math.PI / 2), waterMat);
      pool.position.set(x, y + 0.56, z); pool.receiveShadow = true; G.add(pool);
      // 4 jembatan batu paras melengkung menuju paviliun Tugu Mandala
      const brGeo: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 4; i++) {
        const a = yawM + (i * Math.PI) / 2;
        const bx = Math.sin(a) * 12.2, bz = Math.cos(a) * 12.2;
        brGeo.push(part(box(3.1, 0.36, 11.4), "#d8d0bd", [bx, 1.05, bz], [0, a, 0]));
        for (const sd of [-1.42, 1.42]) {
          brGeo.push(part(box(0.28, 0.82, 11.4), "#c1b8a3", [bx + Math.cos(a) * sd, 1.52, bz - Math.sin(a) * sd], [0, a, 0]));
          brGeo.push(part(box(0.42, 0.16, 11.6), "#a69c88", [bx + Math.cos(a) * sd, 1.98, bz - Math.sin(a) * sd], [0, a, 0]));
        }
      }
      add(bake(brGeo), M.stone, x, y, z);
      // Paviliun / Monumen Tugu Mandala batu paras krem berornamen emas + Arjuna & Subadra di dalam ruang terbuka
      add(tuguMandalaPavilion(), M.smooth, x, y + 0.35, z, yawM, 1.06);
      // 16 pancuran air melingkar animasi di kolam Tugu Mandala
      const jetGeo = new THREE.ConeGeometry(0.28, 3.6, 8).translate(0, 1.8, 0);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        if (Math.abs(Math.sin(a * 2)) < 0.22) continue; // hindari jembatan
        const ang = a + yawM;
        const jx = x + Math.sin(ang) * 12.4, jz = z + Math.cos(ang) * 12.4;
        const j = new THREE.Mesh(jetGeo, jetMat);
        j.position.set(jx, y + 0.56, jz);
        j.rotation.set(Math.cos(ang) * -0.22, 0, Math.sin(ang) * 0.22);
        G.add(j);
        this.jets.push({ mesh: j, baseY: y + 0.56, phase: i * 0.45, amp: 0.16 });
      }
      // Bougainvillea rendah + lampu taman Bali + 4 pohon frangipani rendah simetris (tidak menghalangi tugu)
      const bougPts: number[][] = [], lampPts: number[][] = [], frPts: number[][] = [];
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        bougPts.push([x + Math.cos(a) * (outerR - 4.2), y + 0.18, z + Math.sin(a) * (outerR - 4.2), 0.88 + (i % 3) * 0.1, a, 0.72]);
        if (i % 3 === 0) lampPts.push([x + Math.cos(a) * (poolR + 3.4), y + 0.22, z + Math.sin(a) * (poolR + 3.4), 1, a, 1]);
      }
      for (let i = 0; i < 4; i++) {
        const a = yawM + Math.PI / 4 + (i * Math.PI) / 2;
        frPts.push([x + Math.cos(a) * 26.2, y + 0.16, z + Math.sin(a) * 26.2, 0.92, a, 0.9]);
      }
      const bg = ch.inst("boug", bougPts, ch.plantMat); bg.castShadow = true; G.add(bg);
      const lp = ch.inst("plamp", lampPts, ch.propMat); lp.castShadow = true; G.add(lp);
      const fr = ch.inst("frangi", frPts, ch.plantMat); fr.castShadow = true; G.add(fr);
      this.solids.push([x, z, 8.2, 16]);

      // Bundaran sekunder BTDC / ITDC — masing-masing sesuai karakter monumen asli Nusa Dua
      const fGeo = lotusFountain(1);
      const bhGeo = bhimaAnantaboga(1);
      const psGeo = padmasanaSurya(1);
      const brPillar = barongGuardianPillar(1);
      const elGeo = elephant();
      ITDC_ROUNDABOUTS.slice(1).forEach(([bx, bz, br], idx) => {
        const by = w.terrain(bx, bz);
        const oR = Math.max(2.6, br - 0.55);
        const hasPool = br >= 5.5;
        const pR = hasPool ? Math.max(2.4, oR * 0.66) : 0;
        // Curb luar & rumput rapi
        const oc2 = new THREE.Mesh(rimOuter(oR - 0.35, oR + 0.2, 0.36), curbMat);
        oc2.position.set(bx, by + 0.02, bz); G.add(oc2);
        const l2 = new THREE.Mesh(
          hasPool ? new THREE.RingGeometry(pR + 0.2, oR - 0.1, 32).rotateX(-Math.PI / 2) : new THREE.CircleGeometry(oR - 0.1, 28).rotateX(-Math.PI / 2),
          lawnMat,
        );
        l2.position.set(bx, by + 0.22, bz); l2.receiveShadow = true; G.add(l2);
        if (hasPool) {
          const pc2 = new THREE.Mesh(rimOuter(pR - 0.1, pR + 0.32, 0.52), curbMat);
          pc2.position.set(bx, by + 0.02, bz); G.add(pc2);
          const pf2 = new THREE.Mesh(new THREE.CircleGeometry(pR - 0.05, 28).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#153d42", roughness: 0.9 }));
          pf2.position.set(bx, by + 0.16, bz); G.add(pf2);
          const p2 = new THREE.Mesh(new THREE.CircleGeometry(pR - 0.05, 28).rotateX(-Math.PI / 2), waterMat);
          p2.position.set(bx, by + 0.46, bz); p2.receiveShadow = true; G.add(p2);
        }
        const addJet = (jx: number, jy: number, jz: number, s = 1, phase = 0) => {
          const j = new THREE.Mesh(new THREE.ConeGeometry(0.18 * s, 1.9 * s, 7).translate(0, 0.95 * s, 0), jetMat);
          j.position.set(jx, jy, jz); G.add(j);
          this.jets.push({ mesh: j, baseY: jy, phase, amp: 0.18 });
        };
        if (idx === 0) {
          // 1: Bundaran Selatan / Novotel / Jl. Pantai Mengiat — Bhima Anantaboga
          add(bhGeo, M.smooth, bx, by + 0.35, bz, Math.PI * 0.9, 0.85);
          for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; addJet(bx + Math.cos(a) * (pR * 0.72), by + 0.46, bz + Math.sin(a) * (pR * 0.72), 0.72, i); }
        } else if (idx === 1) {
          // 2: Bundaran Utara / Sofitel — Gajah Putih Kembar + Air Mancur Teratai Emas
          add(fGeo, M.stone, bx, by + 0.38, bz, 0, 1.48);
          addJet(bx, by + 0.38 + 4.45 * 1.48, bz, 1.35, 0.4);
          for (const sd of [-1, 1]) {
            const ex = bx + sd * 6.8, ez = bz;
            add(bake([part(cyl(1.45, 1.7, 0.85, 8), "#cfc6b1", [0, 0.42, 0])]), M.wall, ex, by + 0.25, ez);
            add(elGeo, M.smooth, ex, by + 1.05, ez, sd > 0 ? Math.PI / 2 : -Math.PI / 2, 1.25);
          }
          for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; addJet(bx + Math.cos(a) * (pR * 0.72), by + 0.46, bz + Math.sin(a) * (pR * 0.72), 0.95, i * 0.7); }
        } else if (idx === 2) {
          // 3: Bundaran Ayodya / Armatera — Padmasana & Cakra Surya
          add(psGeo, M.smooth, bx, by + 0.36, bz, 0, 0.98);
          for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; addJet(bx + Math.cos(a) * (pR * 0.72), by + 0.46, bz + Math.sin(a) * (pR * 0.72), 0.72, i); }
        } else if (idx === 3) {
          // 4: Bundaran Pratama Barat / Kayumanis — Pilar Guardian / Barong
          add(brPillar, M.smooth, bx, by + 0.36, bz, 0, 1.15);
          for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; addJet(bx + Math.cos(a) * (pR * 0.74), by + 0.46, bz + Math.sin(a) * (pR * 0.74), 0.85, i * 0.6); }
        } else if (idx === 8) {
          // 9: Bundaran Pintu Masuk Peninsula Island — batu prasasti "Nusa Gede Island" menggantikan air mancur
        } else {
          // 5..8: Air mancur teratai paras Bali (ukuran menyesuaikan bundaran asli)
          const fs = br >= 12 ? 1.25 : br >= 8.5 ? 0.95 : br >= 5.5 ? 0.68 : 0.48;
          add(fGeo, M.stone, bx, by + (hasPool ? 0.38 : 0.22), bz, 0, fs);
          addJet(bx, by + (hasPool ? 0.38 : 0.22) + 4.4 * fs, bz, Math.max(0.45, fs * 0.85), bx * 0.1);
        }
        if (idx !== 8) {
          const b2: number[][] = [];
          const cnt = br >= 16 ? 14 : br >= 10 ? 10 : br >= 5.5 ? 6 : 4;
          const ringR = hasPool ? (pR + oR) * 0.52 : oR * 0.76;
          for (let i = 0; i < cnt; i++) {
            const a = (i / cnt) * Math.PI * 2;
            b2.push([bx + Math.cos(a) * ringR, by + 0.18, bz + Math.sin(a) * ringR, br >= 10 ? 0.72 : 0.55, a, 0.62]);
          }
          const bm = ch.inst("boug", b2, ch.plantMat); G.add(bm);
          this.solids.push([bx, bz, hasPool ? pR + 0.3 : 1.5, 6]);
        }
      });
    }
    { // pintu masuk Bali Collection: kolam pancur, tulisan menyala, arca penyambut, lampion
      const fx = 7650, fz = 663, rd = w.nearestRoad(fx, fz, 90, true), a = rd ? Math.atan2(rd.x - fx, rd.z - fz) : -Math.PI / 2, S = Math.sin(a), C = Math.cos(a), P = (r: number, f: number): [number, number] => [fx + r * C + f * S, fz - r * S + f * C], y = w.terrain(fx, fz); const [bx, bz] = P(0, -5.5);
      add(bake([part(box(13, 2.6, 0.7), "#6e6c68", [0, 1.2, 0]), part(box(5, 1, 0.8), "#6e6c68", [0, 3, 0]), part(box(13.3, 0.18, 1), "#8c8a84", [0, 2.55, 0])]), M.stone, bx, y, bz, a); const [tx, tz] = P(0, -5.12); const tl = decal(label(1024, 160, (g) => { g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "800 122px 'Trebuchet MS', sans-serif"; g.fillText("Bali Collection", 512, 118); }), 6.6, 1.03, tx, y + 1.75, tz, a, 0.8); void tl;
      add(bake([part(box(13, 0.5, 0.35), "#7a7872", [0, 0.22, 2.6]), part(box(0.35, 0.5, 7.6), "#7a7872", [-6.4, 0.22, -1.2]), part(box(0.35, 0.5, 7.6), "#7a7872", [6.4, 0.22, -1.2])]), M.stone, fx, y, fz, a); const wt = new THREE.Mesh(new THREE.PlaneGeometry(12.6, 7.7).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#1c4a4c", roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.88 })); const [wx, wz] = P(0, -1.3); wt.position.set(wx, y + 0.36, wz); wt.rotation.y = a; wt.receiveShadow = true; G.add(wt);
      const Gd = guardian(); for (const [r, f] of [[-7.6, 5], [7.6, 5], [-5.4, 9.5], [5.4, 9.5]]) { const [x, z] = P(r, f), yy = w.terrain(x, z); add(bake([part(box(1.15, 1.25, 1.15), "#cfc6b2", [0, 0.6, 0]), part(box(1.3, 0.12, 1.3), "#8f887a", [0, 1.24, 0])]), M.wall, x, yy, z, a); add(Gd, M.stone, x, yy + 1.28, z, a, 0.92); this.solids.push([x, z, 0.8, 4]); }
      const ln: number[][] = []; for (let i = 0; i < 9; i++) { const [x, z] = P((i - 4) * 1.9, -3.6 + (i % 3) * 1.6); ln.push([x, y + 5 + (i % 3) * 0.55, z, 1, 0, 1]); } const lan = ch.inst("x", ln, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: "#e8301a", emissiveIntensity: 0.9 }), bake([part(new THREE.SphereGeometry(0.42, 14, 10), "#d8291b", [0, 0, 0], [0, 0, 0], [1, 0.82, 1]), part(cyl(0.16, 0.16, 0.12, 10), "#e0b33d", [0, 0.36, 0]), part(cyl(0.14, 0.05, 0.35, 8), "#e0b33d", [0, -0.5, 0])])); G.add(lan);
      const tr: number[][] = []; for (const r of [-9, -4.5, 0, 4.5, 9]) { const [x, z] = P(r, -9); tr.push([x, y - 0.1, z, 0.95, r, 1]); } const tm = ch.inst("tree", tr, ch.plantMat); tm.castShadow = true; G.add(tm); this.places.push(P(0, 12)); }
  }
}
