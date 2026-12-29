import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
type V3 = [number, number, number];
const M = new THREE.Matrix4(), Q = new THREE.Quaternion();
/** Primitif berwarna, siap digabung */
export function part(g: THREE.BufferGeometry, color: string, pos: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], scale: V3 = [1, 1, 1]) {
  const o = g.index ? g.toNonIndexed() : g.clone(); o.deleteAttribute("uv");
  if (!o.attributes.normal) o.computeVertexNormals();
  o.applyMatrix4(M.compose(new THREE.Vector3(...pos), Q.setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...scale)));
  const c = new THREE.Color(color), n = o.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  o.setAttribute("color", new THREE.BufferAttribute(a, 3)); return o;
}
export const bake = (p: THREE.BufferGeometry[]) => mergeGeometries(p)!;
export const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
export const cyl = (a: number, b: number, h: number, n = 10) => new THREE.CylinderGeometry(a, b, h, n);
export const ball = (r: number, a = 12, b = 9) => new THREE.SphereGeometry(r, a, b);
/** Balok bersudut tumpul (penampang x–y diekstrusi sepanjang z) */
export function rbox(w: number, h: number, d: number, r: number) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2; r = Math.min(r, w / 2, h / 2);
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 3 }).translate(0, 0, -d / 2);
}
/** Profil samping (z maju, y atas) diekstrusi selebar w */
export function side(pts: [number, number][], w: number, bevel = 0) {
  const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  return new THREE.ExtrudeGeometry(s, { depth: w - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 4 }).translate(0, 0, -w / 2 + bevel).rotateY(-Math.PI / 2);
}
