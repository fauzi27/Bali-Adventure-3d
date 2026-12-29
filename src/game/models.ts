import * as THREE from "three";
import { bake, ball, box, cyl, part, rbox, side } from "./geo";

/** Skuter matik 1,9 m, dicat menurut warna */
export function scooterGeo(paint = "#f3b63a", rider?: { shirt: string; helm: string }) {
  const D = "#25262a", p: THREE.BufferGeometry[] = [];
  for (const z of [0.64, -0.6]) { p.push(part(new THREE.TorusGeometry(0.2, 0.062, 8, 18), D, [0, 0.262, z], [0, Math.PI / 2, 0]), part(cyl(0.15, 0.15, 0.05, 12), "#b9bdc4", [0, 0.262, z], [0, 0, Math.PI / 2])); }
  p.push(part(side([[0.42, 0.34], [0.5, 0.42], [0.42, 1.0], [0.33, 1.02], [0.34, 0.42], [0.06, 0.36], [0.06, 0.29], [0.4, 0.28]], 0.34, 0.03), paint));
  p.push(part(side([[-0.02, 0.3], [0.0, 0.62], [-0.3, 0.72], [-0.82, 0.86], [-0.94, 0.8], [-0.72, 0.56], [-0.35, 0.36]], 0.32, 0.05), paint));
  p.push(part(side([[0.0, 0.66], [0.02, 0.74], [-0.3, 0.77], [-0.45, 0.83], [-0.82, 0.9], [-0.84, 0.85], [-0.3, 0.7]], 0.28, 0.04), D));
  p.push(part(side([[0.3, 0.42], [0.58, 0.56], [0.86, 0.5], [0.88, 0.44], [0.62, 0.48]], 0.16, 0.02), paint));
  p.push(part(cyl(0.028, 0.028, 0.62, 6), "#a9adb5", [0, 0.6, 0.55], [-0.28, 0, 0]), part(cyl(0.022, 0.022, 0.68, 6), D, [0, 1.04, 0.36], [0, 0, Math.PI / 2]), part(rbox(0.3, 0.17, 0.2, 0.06), paint, [0, 1.04, 0.4]), part(ball(0.08, 10, 8), "#fff7dc", [0, 1.03, 0.5], [0, 0, 0], [1.3, 0.75, 0.5]), part(box(0.2, 0.05, 0.04), "#d83a34", [0, 0.8, -0.93]));
  for (const s of [-1, 1]) p.push(part(cyl(0.008, 0.008, 0.22, 4), D, [s * 0.24, 1.14, 0.37], [0, 0, -s * 0.4]), part(ball(0.055, 8, 6), D, [s * 0.29, 1.25, 0.37], [0, 0, 0], [1.2, 0.8, 0.4]));
  p.push(part(cyl(0.05, 0.06, 0.45, 8), "#6e7278", [-0.2, 0.32, -0.62], [1.35, 0, 0]), part(box(0.18, 0.12, 0.01), "#17181b", [0, 0.6, -0.92], [0.4, 0, 0]));
  if (rider) {
    const S = "#c58a5e", J = "#3c4a63";
    p.push(part(new THREE.CapsuleGeometry(0.16, 0.32, 3, 8), rider.shirt, [0, 1.1, -0.28], [0.1, 0, 0], [1.1, 1, 0.8]), part(ball(0.145, 12, 9), rider.helm, [0, 1.6, -0.22], [0, 0, 0], [1, 1, 1.08]), part(ball(0.12, 10, 8), "#28333d", [0, 1.575, -0.165], [0, 0, 0], [0.95, 0.6, 1]));
    for (const s of [-1, 1]) p.push(part(new THREE.CapsuleGeometry(0.05, 0.46, 3, 6), rider.shirt, [s * 0.23, 1.2, 0.04], [-1.15, 0, s * 0.05]), part(ball(0.05, 6, 5), S, [s * 0.25, 1.07, 0.32]), part(new THREE.CapsuleGeometry(0.075, 0.36, 3, 6), J, [s * 0.13, 0.82, -0.08], [-1.45, 0, 0]), part(new THREE.CapsuleGeometry(0.06, 0.34, 3, 6), J, [s * 0.13, 0.58, 0.14], [0.05, 0, 0]), part(box(0.09, 0.07, 0.24), "#222", [s * 0.13, 0.38, 0.18]));
  }
  return bake(p);
}
export function carGeo(kind: 0 | 1 | 2) {
  const G = "#22303a", D = "#1f2023", W = "#ffffff", p: THREE.BufferGeometry[] = [], truck = kind === 2;
  if (truck) p.push(part(side([[2.5, 0.45], [2.5, 1.3], [2.2, 2.0], [1.0, 2.05], [1.0, 0.45]], 1.8, 0.05), W), part(side([[2.52, 1.35], [2.25, 1.9], [2.2, 1.85], [2.45, 1.3]], 1.6), G), part(box(1.84, 0.5, 0.75), G, [0, 1.6, 1.6]), part(box(1.95, 0.75, 3.5), "#e3b23b", [0, 1.15, -0.85]), part(box(1.75, 0.1, 3.3), "#6b5a45", [0, 1.5, -0.85]));
  else {
    const h = kind ? 1.9 : 1.68, l = kind ? 2.25 : 2.1;
    p.push(part(side([[l, 0.32], [l + 0.02, 0.72], [l - 0.12, 0.95], [1.0, 1.08], [0.35, h - 0.06], [-0.2, h], [-l + 0.3, h - 0.04], [-l + 0.05, 1.1], [-l, 0.6], [-l + 0.02, 0.32]], 1.68, 0.07), W));
    p.push(part(side([[0.9, 1.1], [0.32, h - 0.12], [-l + 0.42, h - 0.12], [-l + 0.22, 1.12]], 1.7), G), part(side([[1.03, 1.1], [0.42, h - 0.1], [0.36, h - 0.13], [0.94, 1.08]], 1.4), G), part(box(1.3, 0.42, 0.03), G, [0, h - 0.4, -l + 0.12], [-0.28, 0, 0]));
    for (const z of [0.25, -0.75]) p.push(part(box(1.715, h - 1.2, 0.07), W, [0, h - 0.62 + 0.03, z]));
    p.push(part(box(1.2, 0.18, 0.05), D, [0, 0.6, l + 0.03]), part(box(0.5, 0.13, 0.02), D, [0, 0.45, l + 0.06]), part(box(0.5, 0.13, 0.02), D, [0, 0.72, -l - 0.05]));
    for (const s of [-1, 1]) p.push(part(box(0.36, 0.16, 0.1), "#fdf6df", [s * 0.62, 0.8, l - 0.02]), part(box(0.16, 0.34, 0.08), "#c92f2b", [s * 0.74, 0.98, -l + 0.02]), part(box(0.16, 0.12, 0.1), D, [s * 0.95, 1.15, 0.8]));
  }
  for (const s of [-1, 1]) for (const z of truck ? [1.75, -1.6] : [1.32, -1.35]) p.push(part(cyl(truck ? 0.42 : 0.32, truck ? 0.42 : 0.32, 0.22, 16), D, [s * 0.78, truck ? 0.42 : 0.32, z], [0, 0, Math.PI / 2]), part(cyl(0.19, 0.19, 0.24, 10), "#aeb3ba", [s * 0.78, truck ? 0.42 : 0.32, z], [0, 0, Math.PI / 2]));
  return bake(p);
}
export function pedGeo(shirt: string, skin: string, sarong: string, hat: boolean) {
  const p = [part(new THREE.CapsuleGeometry(0.16, 0.34, 4, 10), shirt, [0, 1.12, 0], [0, 0, 0], [1.1, 1, 0.75]), part(cyl(0.18, 0.21, 0.72, 10), sarong, [0, 0.58, 0], [0, 0, 0], [1, 1, 0.8]), part(ball(0.12, 12, 10), skin, [0, 1.55, 0], [0, 0, 0], [0.9, 1.1, 1]), part(ball(0.125, 12, 7), "#231a17", [0, 1.59, -0.02], [-0.3, 0, 0], [0.98, 0.95, 1])];
  for (const s of [-1, 1]) p.push(part(new THREE.CapsuleGeometry(0.045, 0.5, 3, 6), skin, [s * 0.23, 1.08, 0.02], [0, 0, s * 0.12]), part(cyl(0.05, 0.04, 0.24, 6), skin, [s * 0.08, 0.14, 0]), part(box(0.08, 0.05, 0.22), "#3a2c25", [s * 0.08, 0.03, 0.04]));
  if (hat) p.push(part(new THREE.TorusGeometry(0.115, 0.028, 6, 14), "#f6f1e4", [0, 1.63, 0], [Math.PI / 2 - 0.15, 0, 0]), part(new THREE.ConeGeometry(0.05, 0.14, 5), "#f6f1e4", [0, 1.7, 0.1]));
  return bake(p);
}
export function planeGeo(tail = "#1f5fa8", worn = false) {
  const W = worn ? "#cfcabd" : "#f4f5f6", p = [
    part(new THREE.CylinderGeometry(1.95, 1.95, 24, 20, 1, true), W, [0, 0, 1], [Math.PI / 2, 0, 0]), part(ball(1.95, 20, 12), W, [0, 0, 13], [0, 0, 0], [1, 0.95, 2]), part(new THREE.CylinderGeometry(1.95, 0.35, 9, 20), W, [0, 0.55, -15.4], [Math.PI / 2 - 0.12, 0, 0]),
    part(side([[-13, 1.4], [-18, 8.6], [-20.3, 8.6], [-18.6, 1.4]], 0.35), tail), part(box(2.2, 0.55, 1), "#1d2a35", [0, 0.75, 15.35], [0.5, 0, 0])];
  for (const s of [-1, 1]) {
    const w = new THREE.Shape([[0, 4], [16.5, -5.2], [17, -7], [6, -3.4], [0, -3.2]].map(([a, b]) => new THREE.Vector2(a * s, b)));
    p.push(part(new THREE.ExtrudeGeometry(w, { depth: 0.35, bevelEnabled: false }).rotateX(Math.PI / 2), "#dfe2e5", [0, -0.75, 1.5], [0, 0, s * 0.09]));
    const t = new THREE.Shape([[0, 1.6], [6, -2], [6, -3.4], [0, -1.8]].map(([a, b]) => new THREE.Vector2(a * s, b)));
    p.push(part(new THREE.ExtrudeGeometry(t, { depth: 0.2, bevelEnabled: false }).rotateX(Math.PI / 2), "#dfe2e5", [0, 1.1, -16.6]), part(cyl(0.55, 0.7, 1.6, 8), worn ? "#8a8174" : tail, [s * 5.2, -1.5, 2.4], [Math.PI / 2, 0, 0]), ...(worn ? [] : [part(cyl(0.95, 0.75, 3.4, 14), tail, [s * 5.2, -1.6, 3.2], [Math.PI / 2, 0, 0] as [number, number, number]), part(cyl(0.8, 0.8, 0.1, 14), "#2b2d30", [s * 5.2, -1.6, 4.9], [Math.PI / 2, 0, 0] as [number, number, number])]), part(box(0.05, 0.42, 20), "#33414c", [s * 1.9, 0.45, 2]), part(box(0.02, 0.45, 26), tail, [s * 1.965, -0.25, 1]), part(cyl(0.5, 0.5, 0.7, 12), "#1f2022", [s * 2.6, -3, -0.5], [0, 0, Math.PI / 2]), part(cyl(0.12, 0.12, 2, 6), "#9a9da2", [s * 2.6, -2, -0.5]));
  }
  p.push(part(cyl(0.38, 0.38, 0.5, 12), "#1f2022", [0, -3.1, 11.5], [0, 0, Math.PI / 2]), part(cyl(0.1, 0.1, 1.8, 6), "#9a9da2", [0, -2.2, 11.5]));
  return bake(p);
}

/** Garuda Wisnu Kencana: alas 46 m + patung 75 m = 121 m, bentang sayap ±64 m */
export function gwkGeo() {
  const C = "#5f9488", C2 = "#74a697", C3 = "#4b7a71", AU = "#c9a24a", S = "#c9bfa8", S2 = "#a99e86", p: THREE.BufferGeometry[] = [];
  p.push(part(box(58, 8, 58), S2, [0, 4, 0]), part(new THREE.CylinderGeometry(24, 27, 28, 8), S, [0, 22, 0], [0, Math.PI / 8, 0]), part(new THREE.CylinderGeometry(26, 24, 4, 8), S2, [0, 38, 0], [0, Math.PI / 8, 0]), part(new THREE.CylinderGeometry(18, 25, 6, 8), S, [0, 43, 0], [0, Math.PI / 8, 0]));
  for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; p.push(part(box(7, 20, 1.5), "#3d4a50", [Math.sin(a) * 23.8, 20, Math.cos(a) * 23.8], [0, a, 0]), part(box(9, 2, 2.4), S2, [Math.sin(a) * 24, 31, Math.cos(a) * 24], [0, a, 0])); }
  // Garuda
  p.push(part(ball(9.5, 18, 14), C3, [0, 56, 3], [0.25, 0, 0], [1, 1.25, 1]), part(ball(7.6, 18, 14), C, [0, 63, 9], [0.4, 0, 0], [1, 1.2, 1]), part(cyl(3.6, 5.6, 9, 12), C, [0, 70, 14], [0.55, 0, 0]), part(ball(4.5, 16, 12), C2, [0, 75, 17.5]), part(new THREE.ConeGeometry(2, 6.5, 8), AU, [0, 74, 23], [Math.PI / 2 + 0.35, 0, 0]), part(new THREE.ConeGeometry(4.6, 7, 9), AU, [0, 80.5, 15.6], [-0.2, 0, 0]));
  for (const s of [-1, 1]) {
    p.push(part(ball(0.9, 8, 6), "#f0e6c8", [s * 2.4, 76.4, 21]), part(cyl(3.6, 2.6, 14, 10), C3, [s * 6.5, 50, 8], [-0.35, 0, s * 0.1]), part(box(5, 3, 8), AU, [s * 6.8, 46.4, 12]));
    for (let k = 0; k < 15; k++) { const t = k / 14, a = 0.2 + t * 1.12, L = 20 + Math.sin(t * Math.PI * 0.75 + 0.35) * 17, x0 = 6 + (1 - t) * 4, y0 = 60 + t * 9; const f = new THREE.Shape(); f.moveTo(0, -1.7); f.quadraticCurveTo(L * 0.6, -2.7, L, 0); f.quadraticCurveTo(L * 0.6, 2.4, 0, 1.7); p.push(part(new THREE.ExtrudeGeometry(f, { depth: 0.8, bevelEnabled: false, curveSegments: 4 }), k % 2 ? C : C2, [s * x0, y0, -3 - (k % 2) * 0.9 - t * 1.5], [0, s > 0 ? 0.28 : Math.PI - 0.28, s > 0 ? a : a])); }
    for (let k = 0; k < 8; k++) { const t = k / 7, a = 0.25 + t * 1.2; p.push(part(ball(1, 8, 6), k % 2 ? C3 : C2, [s * (7 + Math.cos(a) * 6), 60 + t * 6 + Math.sin(a) * 4, -1.2], [0, 0, s > 0 ? a : -a], [6.5, 1.7, 0.9])); }
  }
  for (let k = -3; k <= 3; k++) p.push(part(ball(1, 8, 6), k % 2 ? C : C3, [k * 2.8, 49 - Math.abs(k) * 0.4, -10], [-0.9, 0, k * 0.16], [1.7, 9, 0.7]));
  // Wisnu
  p.push(part(cyl(6.2, 8.6, 13, 14), C3, [0, 74, -2]), part(cyl(5.4, 5, 5, 14), AU, [0, 81.5, -2]), part(new THREE.CylinderGeometry(7.2, 4.6, 14, 14), C2, [0, 90.5, -2], [0, 0, 0], [1, 1, 0.72]), part(ball(7, 14, 8), C2, [0, 97.4, -2], [0, 0, 0], [1.05, 0.35, 0.72]), part(cyl(2, 2.4, 4, 10), C2, [0, 100.5, -2]), part(ball(4.3, 18, 14), C2, [0, 105, -1.6], [0, 0, 0], [0.92, 1.12, 0.98]), part(cyl(4.6, 4.3, 2.4, 14), AU, [0, 108.6, -1.8]), part(cyl(2.6, 4.2, 5.5, 12), AU, [0, 112, -2]), part(cyl(1.2, 2.5, 3.6, 10), AU, [0, 116, -2]), part(new THREE.ConeGeometry(1.1, 3.6, 8), AU, [0, 119.2, -2]), part(new THREE.TorusGeometry(5.2, 0.9, 6, 20), AU, [0, 96, -0.5], [1.15, 0, 0]));
  for (const s of [-1, 1]) p.push(part(new THREE.CapsuleGeometry(1.9, 8, 4, 10), C2, [s * 9, 93.5, -1], [0, 0, s * 0.75]), part(new THREE.CapsuleGeometry(1.5, 8, 4, 10), C, [s * 11.6, 91.5, 3.5], [-1.1, 0, s * 0.1]), part(new THREE.TorusGeometry(1.9, 0.5, 6, 12), AU, [s * 9, 93.5, -1], [Math.PI / 2, 0.75 * s, 0]), part(ball(1.8, 10, 8), C2, [s * 11.8, 93, 7.8]), part(new THREE.ConeGeometry(1.8, 5, 6), AU, [s * 4.6, 107.5, -1.6], [0, 0, -s * 0.5]), part(ball(0.45, 8, 6), "#e9efe6", [s * 1.5, 105.8, 2.4]));
  p.push(part(box(1.1, 1.8, 1.2), C2, [0, 104.6, 2.7]), part(box(2.4, 0.5, 0.6), C3, [0, 102.6, 2.4]));
  return bake(p);
}
const BR = "#b7b1a2", ST = "#d9d3c6", IJ = "#241c16";
export function meruGeo(tiers: number, s = 1) {
  const p = [part(box(4.4 * s, 1.3 * s, 4.4 * s), ST, [0, 0.65 * s, 0]), part(box(3.6 * s, 0.6 * s, 3.6 * s), BR, [0, 1.6 * s, 0]), part(box(2.4 * s, 2.4 * s, 2.4 * s), "#7a4b2c", [0, 3.1 * s, 0]), part(box(0.9 * s, 1.7 * s, 0.1), "#d5a437", [0, 2.9 * s, 1.22 * s])];
  let y = 4.1 * s;
  for (let i = 0; i < tiers; i++) { const w = (3.1 - (i * 1.7) / tiers) * s, h = (1.25 - i * 0.03) * s; p.push(part(new THREE.CylinderGeometry(w * 0.42, w, h, 4), IJ, [0, y + h / 2, 0], [0, Math.PI / 4, 0]), part(new THREE.CylinderGeometry(w * 1.0, w * 0.9, 0.12 * s, 4), "#4a3c2e", [0, y, 0], [0, Math.PI / 4, 0]), part(box(w * 0.55, 0.6 * s, w * 0.55), IJ, [0, y + h + 0.25 * s, 0])); y += h + 0.5 * s; }
  p.push(part(new THREE.ConeGeometry(0.22 * s, 0.9 * s, 6), "#d5a437", [0, y + 0.4 * s, 0])); return bake(p);
}
/** Candi bentar: gapura belah */
export function gateGeo(h = 7) {
  const p: THREE.BufferGeometry[] = [], n = 6;
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const w = 2.6 * (1 - i / n) * (h / 7) + 0.35, y = (i * h) / n; p.push(part(box(w, h / n + 0.02, 1.5 - i * 0.16), i % 2 ? BR : ST, [s * (1.25 + w / 2), y + h / n / 2, 0]), part(box(w + 0.22, 0.16, 1.7 - i * 0.16), ST, [s * (1.25 + w / 2 + 0.11), y + h / n, 0]), part(new THREE.ConeGeometry(0.17, 0.5, 4), ST, [s * (1.25 + w), y + h / n + 0.3, 0])); }
  for (const s of [-1, 1]) p.push(part(box(5, 1.7, 0.5), BR, [s * 6.4 * (h / 7), 0.85, 0]), part(box(5.2, 0.2, 0.7), ST, [s * 6.4 * (h / 7), 1.75, 0]), part(cyl(0.03, 0.03, 2.4, 4), "#6b5138", [s * 1.9, 1.2, 2.2]), part(new THREE.ConeGeometry(0.85, 0.6, 12), s > 0 ? "#f2c230" : "#ffffff", [s * 1.9, 2.5, 2.2]), part(cyl(0.86, 0.86, 0.16, 12), "#e8b52a", [s * 1.9, 2.17, 2.2]));
  return bake(p);
}
export function penjorGeo() { const p: THREE.BufferGeometry[] = []; let x = 0, y = 0; for (let i = 0; i < 9; i++) { const a = Math.pow(i / 8, 2) * 1.9, L = 1.05; p.push(part(cyl(0.05 - i * 0.004, 0.055 - i * 0.004, L, 5), "#e6cf73", [x + (Math.sin(a) * L) / 2, y + (Math.cos(a) * L) / 2, 0], [0, 0, -a])); x += Math.sin(a) * L; y += Math.cos(a) * L; if (i > 1) p.push(part(new THREE.ConeGeometry(0.16, 0.6, 5), i % 2 ? "#f6e7a7" : "#e2b93d", [x, y - 0.35, 0], [Math.PI, 0, 0])); } p.push(part(new THREE.ConeGeometry(0.2, 1.3, 6), "#f6e7a7", [x, y - 0.8, 0]), part(box(0.5, 0.6, 0.45), "#d8bd6c", [0, 1.6, 0.25])); return bake(p); }
export const umbrellaGeo = (c: string) => bake([part(cyl(0.03, 0.03, 2.4, 5), "#e9e4da", [0, 1.2, 0]), part(new THREE.ConeGeometry(1.5, 0.6, 8), c, [0, 2.5, 0]), ...[-0.85, 0.85].flatMap((x) => [part(box(0.62, 0.1, 1.5), "#c69a63", [x, 0.34, 0.2]), part(box(0.6, 0.08, 1.4), "#fff8ec", [x, 0.43, 0.2]), part(box(0.6, 0.08, 0.6), "#fff8ec", [x, 0.62, -0.65], [0.7, 0, 0]), part(box(0.56, 0.3, 0.08), "#8d6b42", [x, 0.17, 0.8]), part(box(0.56, 0.3, 0.08), "#8d6b42", [x, 0.17, -0.5])])]);
export const jukungGeo = (c: string) => bake([
  part(side([[3.4, 1.15], [2.6, 0.55], [1.8, 0.12], [-2, 0.12], [-2.8, 0.5], [-3.2, 1.0], [-2.4, 0.72], [2.3, 0.72]], 0.6, 0.12), "#f7f5ee"), part(box(0.64, 0.14, 4.6), c, [0, 0.72, -0.1]), part(cyl(0.05, 0.05, 4.4, 5), "#d9b25e", [0, 2.6, 0.2], [0.35, 0, 0]),
  ...[-1.3, 1.3].map((z) => part(cyl(0.05, 0.05, 4.2, 5), "#f7f5ee", [0, 0.85, z], [0, 0, Math.PI / 2])), ...[-2, 2].map((x) => part(cyl(0.07, 0.07, 5, 6), c, [x, 0.4, 0], [Math.PI / 2, 0, 0])),
]);
export function monkeyGeo() { const F = "#8b7b66", S = "#d6ab8b"; return bake([part(ball(0.15, 10, 8), F, [0, 0.24, -0.04], [0.5, 0, 0], [0.95, 1.25, 1]), part(ball(0.105, 10, 8), F, [0, 0.5, 0.05]), part(ball(0.075, 8, 6), S, [0, 0.48, 0.1], [0, 0, 0], [1, 0.95, 0.8]), ...[-1, 1].flatMap((s) => [part(ball(0.035, 6, 5), S, [s * 0.105, 0.52, 0.03]), part(ball(0.013, 5, 4), "#1c1512", [s * 0.03, 0.5, 0.155]), part(new THREE.CapsuleGeometry(0.03, 0.2, 2, 6), F, [s * 0.12, 0.22, 0.1], [-0.35, 0, 0]), part(new THREE.CapsuleGeometry(0.04, 0.14, 2, 6), F, [s * 0.12, 0.08, 0.05], [-1.3, 0, 0])]), part(new THREE.TorusGeometry(0.16, 0.018, 5, 12, 2.4), F, [0, 0.2, -0.3], [0, Math.PI / 2, 0])]); }
export function towerGeo() { return bake([part(cyl(2.6, 3.4, 32, 12), "#e8e6df", [0, 16, 0]), part(new THREE.CylinderGeometry(6, 3, 4, 12), "#cfcac0", [0, 33, 0]), part(new THREE.CylinderGeometry(6.4, 5.4, 3.6, 12), "#2f4a58", [0, 36.8, 0]), part(new THREE.CylinderGeometry(4, 7, 1.6, 12), "#b4532f", [0, 39.4, 0]), part(cyl(0.12, 0.12, 6, 5), "#c33", [0, 43, 0])]); }
export function statueGeo() { const S = "#eee9dc", G = "#d1ab4b"; return bake([part(cyl(1.7, 2, 1.4, 10), "#cbbf9f", [0, 0.7, 0]), part(cyl(0.95, 1.35, 3.4, 10), S, [0, 3, 0]), part(new THREE.CylinderGeometry(1.25, 0.85, 2.4, 10), S, [0, 5.7, 0], [0, 0, 0], [1, 1, 0.7]), part(ball(0.72, 12, 10), S, [0, 7.6, 0]), part(new THREE.ConeGeometry(0.75, 1.7, 8), G, [0, 8.7, 0]), part(new THREE.CapsuleGeometry(0.28, 1.8, 3, 8), S, [1.35, 5.5, 0.3], [-0.3, 0, 0.2]), part(new THREE.CapsuleGeometry(0.28, 1.8, 3, 8), S, [-1.4, 6.3, 0.5], [-1.2, 0, -0.3]), part(new THREE.TorusGeometry(0.8, 0.14, 5, 14), G, [0, 6.6, 0.1], [1.3, 0, 0])]); }
export function arrowGeo() { const s = new THREE.Shape([[0, 1], [0.9, 0], [0.9, -0.55], [0, 0.42], [-0.9, -0.55], [-0.9, 0]].map(([x, y]) => new THREE.Vector2(x, y))); return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).rotateY(Math.PI); }
