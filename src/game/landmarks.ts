import * as THREE from "three";
import { bake, ball, box, cyl, part } from "./geo";
import { rng } from "./ground";
import { gwkMetal } from "./sculptures";

const AU = "#e2b34a";
const W = "#e6e3dc", W2 = "#c9c5bc", DK = "#2b3036";

function rough(w: number, h: number, d: number, seed: number, n = 1.1) {
  const g = new THREE.BoxGeometry(w, h, d, 5, 7, 4), p = g.attributes.position, r = rng(seed);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (Math.abs(x) > w / 2 - 0.4 || Math.abs(z) > d / 2 - 0.4) { p.setX(i, x + (r() - 0.5) * n); p.setY(i, y + (r() - 0.5) * n * 0.55); p.setZ(i, z + (r() - 0.5) * n); } }
  g.computeVertexNormals(); return g;
}

/** GWK sesuai foto dan data: alas beton 46 m, patung tembaga 75 m, sayap 64 m, total 121 m. +z = muka (selatan). */
export function gwk() {
  const stone: THREE.BufferGeometry[] = [];
  const S = (g: THREE.BufferGeometry, c: string, pos?: [number, number, number], rot?: [number, number, number], sc?: [number, number, number]) => stone.push(part(g, c, pos, rot, sc));
  // alas: sayap rendah, badan, portal undak, menara berjalur, barisan pilar
  S(box(78, 14, 36), W, [0, 7, -4]); S(box(96, 8, 22), W2, [0, 4, -6]); S(box(46, 20, 34), W, [0, 12, -1]);
  for (const s of [-1, 1]) { S(box(16, 11, 20), W, [s * 36, 5.5, -2]); S(box(0.35, 10, 20.4), W2, [s * 28.2, 8, -1]); }
  for (let i = 0; i < 5; i++) S(box(26 - i * 2.1, 12.5 - i * 1.15, 0.55), i % 2 ? W : W2, [0, 6.2, 16.2 + i * 0.7]);
  S(box(11, 7.2, 1.2), DK, [0, 4.2, 16.6]); S(box(18, 0.35, 3), "#9a1d22", [0, 8.3, 18.6]);
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) S(box(0.55, 3.4 - k * 0.35, 0.08), k % 2 ? "#c0392b" : "#f4f1ea", [s * 8.5, 5.5 + k * 0.15, 19.2], [0, 0, s * 0.15]);
  S(box(34, 18, 28), W, [0, 29, -1]);
  for (const y of [24, 28.5, 33, 37.2]) S(box(34.6, 0.55, 28.6), DK, [0, y, -1]);
  for (const s of [-1, 1]) for (const z of [-8, -1, 6]) S(box(0.9, 1.3, 1.6), "#d9d4c8", [s * 16.2, 31, z]);
  S(box(40, 1.6, 32), W2, [0, 39.2, -1]);
  for (let i = -7; i <= 7; i++) for (const z of [13.4, -15.4]) S(box(1.15, 6.2, 1.15), i % 2 ? W : "#ddd9d0", [i * 2.35, 43.1, z]);
  for (let i = -5; i <= 5; i++) for (const x of [-18.6, 18.6]) S(box(1.15, 6.2, 1.15), W, [x, 43.1, i * 2.3]);
  S(box(42, 1.3, 34), W, [0, 46.4, -1]); S(box(30, 1.1, 22), "#4a514f", [0, 47.4, 1]);
  return { stone: bake(stone), metal: gwkMetal() };
}
const LS = "#d9d3c6", LD = "#b7b1a2", IJ = "#241c16", PL = "#f4f1ea";
/** Pura Luhur Uluwatu: batu karang, meru ijuk 3 tingkat, candi bentar, padmasana menghadap laut (+z). */
export function uluwatu() {
  const p: THREE.BufferGeometry[] = [];
  const A = (g: THREE.BufferGeometry, c: string, pos?: [number, number, number], rot?: [number, number, number], sc?: [number, number, number]) => p.push(part(g, c, pos, rot, sc));
  A(box(34, 1.1, 28), LS, [0, 0.55, 0]); A(box(1.1, 2.4, 26), LD, [-12, 1.6, 0]); A(box(1.1, 2.4, 26), LD, [12, 1.6, 0]); A(box(24, 1.6, 0.8), LD, [0, 1.2, -13]);
  // candi bentar di sisi darat
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const w = 2.4 * (1 - i / 6) + 0.4; A(box(w, 1.15, 1.5), i % 2 ? LD : LS, [s * (1.35 + w / 2), 0.6 + i * 1.15, -8]); A(box(w + 0.3, 0.16, 1.7), "#6d675e", [s * (1.35 + w / 2), 1.7 + i * 1.15, -8]); }
  A(box(1.6, 1.1, 0.3), "#3a3632", [0, 5.4, -7.3]); // kala
  // meru ijuk tiga tingkat
  A(box(7, 1.2, 7), LS, [0, 1.4, 1]); A(box(4.2, 2.6, 4.2), LD, [0, 3.2, 1]);
  let y = 4.6; for (let i = 0; i < 3; i++) { const w = 5.2 - i * 1.15; A(new THREE.CylinderGeometry(w * 0.55, w, 1.5, 4), IJ, [0, y + 0.8, 1], [0, Math.PI / 4, 0]); A(new THREE.CylinderGeometry(w * 1.05, w * 0.95, 0.18, 4), "#3a2e24", [0, y, 1], [0, Math.PI / 4, 0]); y += 1.7; }
  A(new THREE.ConeGeometry(0.28, 1.1, 6), AU, [0, y + 0.4, 1]);
  // padmasana menghadap laut
  for (let i = 0; i < 4; i++) A(box(3.2 - i * 0.45, 0.7, 2.4 - i * 0.3), i % 2 ? LS : LD, [0, 1.2 + i * 0.7, 8]);
  A(box(1.2, 0.3, 0.7), LS, [0, 4.2, 8.3]); A(box(0.15, 1.3, 0.15), AU, [0, 4.8, 8.5]);
  // kain poleng
  for (const x of [-8, -4, 4, 8]) { A(cyl(0.08, 0.08, 3.2, 5), "#6b5844", [x, 1.6, -5]); for (let k = 0; k < 5; k++) A(box(0.7, 0.32, 0.06), k % 2 ? "#111" : PL, [x, 2.5 - k * 0.32, -4.7]); }
  A(box(22, 0.9, 0.45), LD, [0, 0.7, 12.5]);
  return bake(p);
}
/** Amfiteater kecak: undak batu setengah lingkaran, panggung menghadap laut (+z). */
export function kecak() {
  const p: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 7; i++) { const r0 = 8 + i * 2.1, r1 = r0 + 1.7; const sh = new THREE.Shape(); sh.absarc(0, 0, r1, -1.15, 1.15, false); sh.lineTo(Math.sin(1.15) * r0, Math.cos(1.15) * r0); sh.absarc(0, 0, r0, 1.15, -1.15, true); p.push(part(new THREE.ExtrudeGeometry(sh, { depth: 0.55, bevelEnabled: false }).rotateX(-Math.PI / 2), i % 2 ? LS : LD, [0, i * 0.55, 0])); }
  p.push(part(new THREE.CircleGeometry(7.2, 20).rotateX(-Math.PI / 2), "#cbbfa6", [0, 0.08, 2]));
  return bake(p);
}
/** Ceruk tebing Pandawa: patung 5 m, selempang, menghadap +z. */
export function niche(sash: string, tall = 1) {
  const S = "#f4f1ea", p = [part(rough(8.5, 13, 3.2, 9, 0.7), LS, [0, 6.5, -1.4]), part(box(3.3, 7.2 * tall, 1.7), "#8f8a80", [0, 4.2, -0.3]), part(new THREE.TorusGeometry(1.7, 0.28, 6, 14, Math.PI), LD, [0, 7.4 * tall, -0.2], [0, 0, 0])];
  p.push(part(cyl(0.85, 1.15, 2.2 * tall, 10), S, [0, 1.3, 0.3]), part(cyl(0.72, 0.85, 2.4 * tall, 10), S, [0, 3.4, 0.35]), part(ball(0.62, 12, 10), S, [0, 4.9 * tall, 0.4]), part(new THREE.ConeGeometry(0.55, 1.1, 7), AU, [0, 5.7 * tall, 0.35]), part(box(1.5, 0.7, 0.12), sash, [0, 2.5, 0.95]));
  p.push(part(new THREE.CapsuleGeometry(0.22, 1.5, 2, 6), S, [-0.85, 3.5, 0.5], [0.4, 0, 0.5]), part(new THREE.CapsuleGeometry(0.22, 1.5, 2, 6), S, [0.85, 3.6, 0.4], [-0.2, 0, -0.45]));
  return bake(p);
}
export function padangGap() { return bake([part(rough(7, 16, 10, 2, 1.4), LS, [-5.2, 8, 0]), part(rough(7, 16, 10, 6, 1.4), LD, [5.2, 8, 0]), part(rough(6, 3.5, 8, 1, 0.8), "#cfc8b8", [0, 15.2, 1]), part(box(2.2, 0.35, 8), "#b9a88a", [0, 0.4, 0]), part(box(1.6, 0.22, 1.1), "#b9a88a", [0, 0.7, -2]), part(box(1.6, 0.22, 1.1), "#b9a88a", [0, 1.15, 0.5]), part(box(1.6, 0.22, 1.1), "#b9a88a", [0, 1.6, 2.6])]); }
/** Lima rumah ibadah Puja Mandala berjajar, menghadap +z. */
export function puja() {
  const p: THREE.BufferGeometry[] = [], x0 = -32;
  const A = (g: THREE.BufferGeometry, c: string, pos: [number, number, number], rot?: [number, number, number], sc?: [number, number, number]) => p.push(part(g, c, pos, rot, sc));
  // pura
  A(box(8, 1, 8), LS, [x0, 0.5, 0]); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const w = 1.6 * (1 - i / 4) + 0.3; A(box(w, 1.1, 1.1), i % 2 ? LD : LS, [x0 + s * (0.9 + w / 2), 0.6 + i * 1.1, 3]); }
  A(new THREE.CylinderGeometry(1.6, 2.6, 2.2, 4), IJ, [x0, 5.2, -0.5], [0, Math.PI / 4, 0]); A(new THREE.CylinderGeometry(1.1, 1.8, 1.6, 4), IJ, [x0, 7, -0.5], [0, Math.PI / 4, 0]);
  // vihara
  A(box(9, 3.2, 8), "#f6f1e4", [x0 + 16, 1.6, 0]); A(box(10, 0.4, 9), "#c4552a", [x0 + 16, 3.4, 0]); A(box(7, 2.2, 6), "#f6e7c8", [x0 + 16, 4.6, 0]); A(box(8, 0.35, 7), "#c4552a", [x0 + 16, 5.8, 0]); A(cyl(0.9, 1.3, 2.4, 10), AU, [x0 + 16, 7.2, 0]); A(ball(0.7, 10, 8), AU, [x0 + 16, 8.6, 0]);
  // gereja Protestan
  A(box(10, 5, 8), "#f7f4ee", [x0 + 32, 2.5, 0]); A(box(11, 0.3, 9), "#8d5a3a", [x0 + 32, 5.1, 0]); A(box(1.6, 3, 1.6), "#8d5a3a", [x0 + 35, 6.2, 0]); A(box(0.7, 1.6, 0.15), "#5a4636", [x0 + 35, 8.2, 0]); A(box(1.6, 0.15, 0.15), "#5a4636", [x0 + 35, 8.5, 0]);
  // gereja Katolik
  A(box(9, 6, 8), PL, [x0 + 48, 3, 0]); A(box(2.2, 8, 2.2), PL, [x0 + 52, 4, 2]); A(box(0.8, 2, 0.16), "#b08d3e", [x0 + 52, 8.6, 3.1]); A(box(2, 0.16, 0.16), "#b08d3e", [x0 + 52, 9, 3.1]); A(box(6, 3, 0.15), "#8eb4c9", [x0 + 47, 3.4, 4.1]);
  // masjid
  A(box(12, 5, 10), PL, [x0 + 66, 2.5, 0]); for (const z of [-5.1, 5.1]) for (let i = 0; i < 4; i++) A(box(1.3, 1.8, 0.12), "#7fa8c4", [x0 + 62 + i * 2.4, 2.8, z]); A(ball(3.2, 16, 12), "#1f8a4c", [x0 + 66, 6.6, 0], [0, 0, 0], [1, 0.7, 1]); A(cyl(0.7, 0.9, 9, 8), PL, [x0 + 72, 4.5, 3]); A(ball(0.8, 8, 6), "#1f8a4c", [x0 + 72, 9.2, 3]); A(cyl(0.08, 0.08, 2.2, 4), AU, [x0 + 72, 10.6, 3]);
  return bake(p);
}
/** Deretan warung ikan bakar Jimbaran, atap alang-alang, meja di pasir. */
export function warungRow() {
  const p: THREE.BufferGeometry[] = [], thatch = "#c2a36a", wood = "#7a5a3a";
  for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 7.5; p.push(part(box(6.2, 0.18, 5), wood, [x, 2.5, 0]), part(box(6.6, 0.45, 5.4), thatch, [x, 2.7, 0.2], [0.12, 0, 0]), part(cyl(0.08, 0.08, 2.5, 5), wood, [x - 2.6, 1.25, -2]), part(cyl(0.08, 0.08, 2.5, 5), wood, [x + 2.6, 1.25, -2]), part(cyl(0.08, 0.08, 2.5, 5), wood, [x - 2.6, 1.25, 2]), part(cyl(0.08, 0.08, 2.5, 5), wood, [x + 2.6, 1.25, 2])); for (const dx of [-1.2, 1.2]) { p.push(part(box(1.5, 0.08, 1.5), "#f6f1e6", [x + dx, 0.75, 1.6]), part(cyl(0.04, 0.04, 0.75, 4), wood, [x + dx, 0.38, 1.6])); } }
  return bake(p);
}
/** Terminal bandara: atap gelombang, muka kaca. Panjang mengikuti sumbu x. */
export function terminal() {
  const p = [part(box(150, 8, 28), PL, [0, 4, 0]), part(box(146, 4.5, 0.4), "#7fa8c4", [0, 5.2, 14.1]), part(box(150, 1.2, 32), "#d7d3cb", [0, 8.6, 0])];
  for (let i = -6; i <= 6; i++) p.push(part(box(8, 3.2, 30), PL, [i * 11, 10.2, 0], [0, 0, 0], [1, 1, 1]), part(new THREE.CylinderGeometry(6, 6, 9, 8, 1, false, 0, Math.PI).rotateZ(Math.PI), "#e7e3da", [i * 11, 11.6, 0], [0, 0, 0]));
  p.push(part(box(16, 0.4, 40), "#c5c0b6", [40, 0.3, 22]));
  return bake(p);
}

const TC = "#a8442a", TCD = "#87331e", CR = "#ebe4d2", CRD = "#cfc5ae", WD = "#7b5a3c", WDL = "#9c7852", TH = "#be9e63", BL = "#1d7d96", GR = "#4f8434";

/** Gedung Rektorat Universitas Udayana (Bukit Jimbaran): atap limas Bali 3 tingkat, kolom krem, gerbang merah-emas. +z = muka depan. */
export function unudRektorat() {
  const p: THREE.BufferGeometry[] = [];
  const A = (g: THREE.BufferGeometry, c: string, pos: [number, number, number], rot?: [number, number, number]) => p.push(part(g, c, pos, rot));
  // podium undak besar & plaza upacara
  A(box(44, 1.4, 30), CRD, [0, 0.7, 0]);
  A(box(40, 1.2, 26), CR, [0, 2.0, 0]);
  for (let i = 0; i < 4; i++) A(box(14 - i * 0.6, 0.42, 1.6), CRD, [0, 0.21 + i * 0.42, 15.2 - i * 0.9]);
  // badan utama & dua sayap kiri-kanan
  A(box(32, 9.2, 18), CR, [0, 7.2, -1]);
  A(box(12, 6.8, 13), CR, [-20, 6.0, -2]);
  A(box(12, 6.8, 13), CR, [20, 6.0, -2]);
  // deretan pilar & kaca berbingkai merah Bali
  for (let i = -5; i <= 5; i++) {
    A(box(1.1, 8.2, 1.1), CRD, [i * 2.8, 6.8, 8.3]);
    if (i < 5) A(box(1.8, 3.0, 0.22), "#6e8ea3", [i * 2.8 + 1.4, 5.2, 8.0]);
    if (i < 5) A(box(1.8, 2.6, 0.22), "#6e8ea3", [i * 2.8 + 1.4, 9.2, 8.0]);
  }
  // portal utama merah-emas
  A(box(7.8, 7.4, 1.6), TC, [0, 6.3, 8.7]);
  A(box(4.6, 5.2, 1.8), "#2c3138", [0, 5.2, 8.85]);
  A(box(8.8, 0.65, 2.4), AU, [0, 10.2, 9.0]);
  // atap limas terakota bertingkat tiga khas Rektorat Unud
  const roof = (w: number, d: number, h: number, y: number, col = TC) => {
    A(new THREE.CylinderGeometry(w * 0.28, w * 0.76, h, 4), col, [0, y + h / 2, -1], [0, Math.PI / 4, 0]);
    A(box(w * 1.06, 0.45, d * 1.06), TCD, [0, y, -1]);
  };
  roof(34, 21, 4.2, 12.0, TC);
  A(box(15, 2.4, 11), CR, [0, 16.6, -1]);
  roof(18, 13, 3.2, 17.8, TCD);
  A(box(7.5, 1.8, 6.0), CR, [0, 21.5, -1]);
  roof(9.2, 7.4, 2.8, 22.4, TC);
  A(new THREE.ConeGeometry(0.45, 2.4, 6), AU, [0, 26.4, -1]);
  // atap sayap kiri & kanan
  for (const s of [-1, 1]) {
    A(new THREE.CylinderGeometry(3.2, 9.6, 3.6, 4), TC, [s * 20, 11.4, -2], [0, Math.PI / 4, 0]);
    A(box(13.2, 0.4, 14.2), TCD, [s * 20, 9.5, -2]);
  }
  // tiang bendera merah-putih di pelataran depan
  A(cyl(0.11, 0.16, 13.5, 6), "#eceae4", [0, 6.75, 19.5]);
  A(box(3.2, 1.0, 0.08), "#c82d25", [1.6, 12.8, 19.5]);
  A(box(3.2, 1.0, 0.08), "#f7f5f0", [1.6, 11.8, 19.5]);
  return bake(p);
}

/** Museum Pasifika (ITDC Nusa Dua): paviliun galeri putih beratap genteng bertingkat, serambi pilar & kolam pantul. +z = muka depan. */
export function museumPasifika() {
  const p: THREE.BufferGeometry[] = [];
  const A = (g: THREE.BufferGeometry, c: string, pos: [number, number, number], rot?: [number, number, number]) => p.push(part(g, c, pos, rot));
  // alas putih & kolam pantul depan
  A(box(38, 0.8, 26), CRD, [0, 0.4, -1]);
  A(box(18, 0.35, 6.2), "#8ec4cc", [0, 0.45, 15.6]);
  A(box(19.2, 0.55, 0.6), CRD, [0, 0.52, 18.7]);
  A(box(19.2, 0.55, 0.6), CRD, [0, 0.52, 12.5]);
  // bangunan galeri utama dan sayap
  A(box(18, 7.6, 14), "#f5f1e6", [0, 4.6, -2]);
  A(box(11, 6.0, 12), "#f5f1e6", [-14.2, 3.8, -1.5]);
  A(box(11, 6.0, 12), "#f5f1e6", [14.2, 3.8, -1.5]);
  // serambi pilar klasik Bali-kolonial
  for (let i = -3; i <= 3; i++) {
    A(box(0.85, 6.2, 0.85), CR, [i * 2.6, 3.9, 6.8]);
    A(box(1.15, 0.4, 1.15), CRD, [i * 2.6, 1.0, 6.8]);
    A(box(1.15, 0.4, 1.15), AU, [i * 2.6, 7.0, 6.8]);
  }
  A(box(18.5, 1.2, 3.2), "#f5f1e6", [0, 7.8, 6.2]);
  // atap limas genteng terakota berlapis
  A(new THREE.CylinderGeometry(4.8, 13.8, 4.0, 4), TC, [0, 10.6, -2], [0, Math.PI / 4, 0]);
  A(new THREE.CylinderGeometry(2.2, 6.2, 2.2, 4), TCD, [0, 13.5, -2], [0, Math.PI / 4, 0]);
  A(new THREE.ConeGeometry(0.32, 1.6, 6), AU, [0, 15.2, -2]);
  for (const s of [-1, 1]) {
    A(new THREE.CylinderGeometry(2.8, 8.8, 3.2, 4), TC, [s * 14.2, 8.5, -1.5], [0, Math.PI / 4, 0]);
    A(box(12.2, 0.35, 13.0), TCD, [s * 14.2, 6.9, -1.5]);
    // bingkai jendela galeri
    A(box(4.6, 3.2, 0.25), "#6f8899", [s * 14.2, 3.8, 4.6]);
    // prasasti & guci taman depan
    A(box(1.2, 1.5, 1.2), AU, [s * 11.2, 1.3, 14.8]);
  }
  // pintu masuk utama lengkung & papan nama batu
  A(box(5.4, 4.8, 0.5), "#3b352e", [0, 3.2, 5.1]);
  A(box(6.4, 2.2, 0.9), "#58544f", [-13.5, 1.1, 16.5]);
  A(box(5.6, 1.1, 0.14), AU, [-13.5, 1.25, 17.0]);
  return bake(p);
}

/** Pasar Ikan Kedonganan: los panjang terbuka beratap biru-terakota dengan clerestory, lapak ikan, & dermaga kayu. +z = menghadap laut. */
export function pasarKedonganan() {
  const p: THREE.BufferGeometry[] = [];
  const A = (g: THREE.BufferGeometry, c: string, pos: [number, number, number], rot?: [number, number, number]) => p.push(part(g, c, pos, rot));
  // lantai beton basah + pondasi turun agar tidak melayang di pasir miring
  A(box(38, 2.2, 18), "#c9c4b8", [0, -0.45, 0]);
  // deretan pilar baja/kayu los terbuka
  for (let i = -4; i <= 4; i++) {
    for (const z of [-6.8, 6.8]) A(box(0.45, 5.6, 0.45), BL, [i * 4.4, 3.2, z]);
  }
  // meja lapak ikan dengan es & peti warna-warni
  for (let i = -3; i <= 3; i++) {
    const x = i * 4.8;
    A(box(3.4, 0.95, 2.2), "#dde7ec", [x, 1.1, -1.8]);
    A(box(3.0, 0.25, 1.8), "#a7d5e8", [x, 1.65, -1.8]);
    A(box(0.95, 0.55, 0.75), i % 2 ? "#e06d38" : "#2e82b5", [x - 0.8, 0.95, 2.8]);
    A(box(0.9, 0.5, 0.7), "#e6bc3b", [x + 0.9, 0.92, 2.7]);
  }
  // atap los biru-laut berlapis clerestory khas pasar pesisir Bali
  A(box(40.5, 0.45, 10.6), BL, [0, 6.45, -4.4], [0.28, 0, 0]);
  A(box(40.5, 0.45, 10.6), BL, [0, 6.45, 4.4], [-0.28, 0, 0]);
  A(box(36, 1.35, 3.6), "#f1efe9", [0, 7.6, 0]);
  A(box(37.5, 0.4, 3.4), TC, [0, 8.7, -1.2], [0.3, 0, 0]);
  A(box(37.5, 0.4, 3.4), TC, [0, 8.7, 1.2], [-0.3, 0, 0]);
  // jalur bongkar muat beton turun ke pantai (bukan dermaga melayang)
  A(box(6.2, 1.6, 10), "#bdb7aa", [0, -0.25, 13.5]);
  A(box(6.2, 0.35, 4.5), WD, [0, 0.58, 13.5]);
  return bake(p);
}

/** Pantai Suluban / Blue Point: gerbang gua batu kapur karang alami, tangga turun, & dek kayu peselancar. +z = menghadap laut. */
export function sulubanCave() {
  const p: THREE.BufferGeometry[] = [];
  const A = (g: THREE.BufferGeometry, c: string, pos: [number, number, number], rot?: [number, number, number]) => p.push(part(g, c, pos, rot));
  // dua tebing karang mengapit lorong gua ombak
  A(rough(10, 14, 14, 11, 1.6), LS, [-7.2, 6.8, 0]);
  A(rough(10, 13, 14, 17, 1.6), LD, [7.2, 6.4, 0]);
  A(rough(13, 4.6, 12, 23, 1.2), "#cfc8b8", [0, 12.6, 0.6]);
  // tangga batu menuju celah karang
  for (let i = 0; i < 6; i++) A(box(3.4, 0.38, 1.2), "#b8aa90", [0, 0.3 + i * 0.38, -2.5 - i * 1.1]);
  // dek kayu warung/pengawas ombak di atas tebing kiri
  A(box(9.5, 0.35, 6.2), WD, [-6.8, 13.8, 1.2]);
  for (const x of [-10.8, -2.8]) for (const z of [-1.4, 3.8]) A(cyl(0.12, 0.14, 3.0, 5), WDL, [x, 15.3, z]);
  A(new THREE.CylinderGeometry(2.2, 7.6, 2.5, 4), TH, [-6.8, 17.8, 1.2], [0, Math.PI / 4, 0]);
  // papan selancar warna-warni bersandar di samping lorong
  A(box(0.55, 2.4, 0.12), "#e85d75", [-2.2, 1.4, 3.8], [0, 0.25, -0.18]);
  A(box(0.55, 2.3, 0.12), "#38a3c7", [2.1, 1.35, 3.6], [0, -0.2, 0.15]);
  return bake(p);
}

/** Pantai Green Bowl: gua batu kapur lebar berteduh di tepi pasir, tanaman gantung, & tangga tebing curam. +z = menghadap laut. */
export function greenBowlCave() {
  const p: THREE.BufferGeometry[] = [];
  const A = (g: THREE.BufferGeometry, c: string, pos: [number, number, number], rot?: [number, number, number]) => p.push(part(g, c, pos, rot));
  // dinding gua & bibir karang menjorok
  A(rough(22, 10, 7, 31, 1.3), LS, [0, 5.0, -4.5]);
  A(rough(24, 4.2, 11, 37, 1.3), LD, [0, 10.6, -0.5]);
  A(rough(6.5, 10, 8, 41, 1.2), LS, [-10.2, 5.0, -0.5]);
  A(rough(6.5, 10, 8, 43, 1.2), LD, [10.2, 5.0, -0.5]);
  // sulur hijau di bibir tebing
  for (let i = -4; i <= 4; i++) A(ball(1.15, 7, 6), i % 2 ? GR : "#3f712a", [i * 2.4, 12.6, 3.8], undefined);
  // tangga beton panjang menuruni tebing di sisi kanan
  for (let i = 0; i < 14; i++) A(box(2.8, 0.35, 0.95), "#cdc6b6", [13.2, 0.5 + i * 0.72, 2.4 - i * 0.78]);
  A(cyl(0.08, 0.08, 15.6, 5), "#595e63", [14.4, 5.8, -2.8], [0.85, 0, 0]);
  A(cyl(0.08, 0.08, 15.6, 5), "#595e63", [12.0, 5.8, -2.8], [0.85, 0, 0]);
  // bale kayu kecil di mulut gua
  A(box(4.2, 0.35, 3.2), WD, [-3.0, 0.85, 0.8]);
  for (const x of [-4.8, -1.2]) for (const z of [-0.5, 2.1]) A(cyl(0.11, 0.11, 0.85, 5), "#5a412a", [x, 0.42, z]);
  return bake(p);
}

/** Pura Geger Dalem Pemutih (Benoa): pura karang putih di atas bukit pantai, candi bentar, meru ijuk, & padmasana. +z = menghadap laut. */
export function puraGeger() {
  const p: THREE.BufferGeometry[] = [];
  const A = (g: THREE.BufferGeometry, c: string, pos: [number, number, number], rot?: [number, number, number]) => p.push(part(g, c, pos, rot));
  A(box(20, 1.4, 18), PL, [0, 0.7, 0]);
  A(box(0.8, 2.0, 16), LS, [-9.2, 2.0, 0]);
  A(box(0.8, 2.0, 16), LS, [9.2, 2.0, 0]);
  A(box(18, 1.8, 0.7), LS, [0, 1.9, -8.2]);
  // candi bentar sisi darat
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    const w = 1.9 * (1 - i / 5) + 0.35;
    A(box(w, 1.0, 1.2), i % 2 ? LD : PL, [s * (1.1 + w / 2), 1.8 + i * 1.0, -5.4]);
  }
  // meru ijuk 3 tingkat
  A(box(5.4, 1.2, 5.4), LS, [-2.4, 2.0, 1.0]);
  A(box(3.2, 2.2, 3.2), PL, [-2.4, 3.7, 1.0]);
  let y = 4.9;
  for (let i = 0; i < 3; i++) {
    const w = 4.2 - i * 0.95;
    A(new THREE.CylinderGeometry(w * 0.52, w, 1.35, 4), IJ, [-2.4, y + 0.65, 1.0], [0, Math.PI / 4, 0]);
    y += 1.5;
  }
  A(new THREE.ConeGeometry(0.24, 0.95, 6), AU, [-2.4, y + 0.35, 1.0]);
  // padmasana menghadap laut
  for (let i = 0; i < 4; i++) A(box(2.5 - i * 0.35, 0.62, 2.0 - i * 0.25), i % 2 ? PL : LD, [3.6, 1.7 + i * 0.62, 3.2]);
  A(box(0.14, 1.1, 0.14), AU, [3.6, 4.6, 3.4]);
  // payung tedung kuning/putih
  A(cyl(0.06, 0.06, 3.2, 5), "#6b5844", [-5.8, 3.0, 5.2]);
  A(new THREE.ConeGeometry(1.1, 0.55, 8), "#f5c43d", [-5.8, 4.65, 5.2]);
  A(cyl(0.06, 0.06, 3.2, 5), "#6b5844", [5.8, 3.0, 5.2]);
  A(new THREE.ConeGeometry(1.1, 0.55, 8), PL, [5.8, 4.65, 5.2]);
  return bake(p);
}

/** Tanjung Benoa Watersport: gerbang sambut pantai, bale alang-alang, dermaga kayu panjang & dek apung jetski. +z = menuju laut. */
export function tanjungPier() {
  const p: THREE.BufferGeometry[] = [];
  const A = (g: THREE.BufferGeometry, c: string, pos: [number, number, number], rot?: [number, number, number]) => p.push(part(g, c, pos, rot));
  // gerbang pantai watersport
  A(cyl(0.24, 0.28, 4.6, 6), WD, [-3.6, 2.3, -4.0]);
  A(cyl(0.24, 0.28, 4.6, 6), WD, [3.6, 2.3, -4.0]);
  A(box(8.8, 0.85, 0.55), BL, [0, 4.65, -4.0]);
  A(box(8.4, 0.16, 0.62), "#f5c43d", [0, 4.65, -4.0]);
  // bale alang-alang pusat watersport
  A(box(7.8, 0.45, 5.8), WD, [-7.2, 0.85, -1.5]);
  for (const x of [-10.4, -4.0]) for (const z of [-3.9, 0.9]) A(cyl(0.13, 0.14, 3.2, 5), WDL, [x, 2.4, z]);
  A(new THREE.CylinderGeometry(1.8, 6.2, 2.6, 4), TH, [-7.2, 5.2, -1.5], [0, Math.PI / 4, 0]);
  // dermaga kayu panjang menjorok ke laut tenang
  A(box(4.6, 0.36, 30), WD, [0, 1.05, 13.5]);
  for (let z = 1; z <= 27; z += 4.5) {
    for (const x of [-1.85, 1.85]) {
      A(cyl(0.18, 0.2, 3.6, 6), "#543d29", [x, -0.45, z]);
      A(cyl(0.12, 0.12, 0.75, 5), "#f5f1e6", [x, 1.55, z]);
    }
  }
  // ujung dermaga melebar + dek apung oranye/biru untuk jetski & parasailing
  A(box(9.6, 0.36, 6.2), WDL, [0, 1.05, 29.5]);
  A(box(4.4, 0.42, 2.4), "#ee7a2d", [-6.6, 0.18, 29.5]);
  A(box(4.4, 0.42, 2.4), "#1f91b5", [6.6, 0.18, 29.5]);
  return bake(p);
}

/** Bale bengong / gazebo pantai kayu beratap alang-alang dengan rak papan selancar (untuk pantai ikonik lain). +z = menghadap laut. */
export function beachBale(accent = "#38a3c7") {
  const p: THREE.BufferGeometry[] = [];
  const A = (g: THREE.BufferGeometry, c: string, pos: [number, number, number], rot?: [number, number, number]) => p.push(part(g, c, pos, rot));
  A(box(5.6, 0.55, 4.4), WD, [0, 0.55, 0]);
  for (const x of [-2.4, 2.4]) for (const z of [-1.8, 1.8]) A(cyl(0.12, 0.13, 2.8, 5), WDL, [x, 2.0, z]);
  A(new THREE.CylinderGeometry(1.1, 4.5, 2.2, 4), TH, [0, 4.4, 0], [0, Math.PI / 4, 0]);
  A(box(0.55, 2.1, 0.12), accent, [3.1, 1.1, 0.6], [0, 0.2, 0.18]);
  A(box(0.52, 1.9, 0.12), "#f5c43d", [3.65, 1.0, 0.85], [0, -0.15, 0.22]);
  return bake(p);
}

