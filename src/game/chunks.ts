import * as THREE from "three";
import { CH, NX, NZ, World } from "./world";
import { Ground, rng } from "./ground";
import { bake, part } from "./geo";
import { atlas, foliageMat, treeGeos } from "./foliage";
import { LIGHT, TEX, VARY, worldVaryings } from "./materials";
import { isInsideItdcRoundabout } from "./nusadua";
import { isInsideMajorMonument } from "./monuments";
import { BYPASS_BUILDING_SETBACK, computeMedianWidth, isBypassSetbackViolation } from "./bypass";
import { buildMedianLampBulbGeo, buildMedianLampGeo } from "./bypassModels";
import { isInsideUnderpassClear } from "./underpass";

const WALLS = ["#f3ece0", "#efe3cd", "#ffffff", "#e8dcc6", "#f0d9b8", "#d9cdbb", "#e9e4dc", "#dcb793", "#cfd6cf", "#f4e3d6", "#c98f68"].map((c) => new THREE.Color(c));
const ROOFS = ["#b4532f", "#a8482c", "#c1643a", "#94452f", "#b85a34", "#8a4b36", "#6d6a68", "#a24a30"].map((c) => new THREE.Color(c));
const FLAT = ["#b9b3a6", "#a39d92", "#c9c2b2", "#8f8b84", "#a86b52"].map((c) => new THREE.Color(c));
const THATCH = new THREE.Color("#8f7650"), WOOD = new THREE.Color("#7a5236");

function facade() {
  const S = 512, a = document.createElement("canvas"), b = document.createElement("canvas"); a.width = a.height = b.width = b.height = S;
  const g = a.getContext("2d")!, e = b.getContext("2d")!, r = rng(5), C = S / 4;
  g.fillStyle = "#f3efe6"; g.fillRect(0, 0, S, S); e.fillStyle = "#000"; e.fillRect(0, 0, S, S);
  for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(120,100,70,${r() * 0.07})`; g.fillRect(r() * S, r() * S, 1 + r() * 14, 1 + r() * 5); }
  g.fillStyle = "rgba(150,140,120,.18)"; for (let i = 0; i < 6; i++) g.fillRect(0, 40 + i * 90 + r() * 20, S, 8 + r() * 18);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const x = i * C, y = S - (j + 1) * C, ground = j === 0, door = ground && (i === 1 || i === 3);
    g.fillStyle = "rgba(120,105,85,.35)"; g.fillRect(x, y + C - 5, C, 5); if (ground) { g.fillStyle = "rgba(110,100,90,.45)"; g.fillRect(x, y + C - 16, C, 16); }
    const wx = x + (door ? 38 : 30), ww = door ? 52 : 68, wy = y + (door ? 34 : 38), wh = door ? 94 : 52;
    g.fillStyle = "#5b3b26"; g.fillRect(wx - 5, wy - 5, ww + 10, wh + (door ? 5 : 10));
    if (door) { g.fillStyle = "#7b5031"; g.fillRect(wx, wy, ww, wh); g.fillStyle = "#4d301d"; for (let k = 0; k < 4; k++) { g.fillRect(wx + 5, wy + 6 + k * 22, 18, 16); g.fillRect(wx + 29, wy + 6 + k * 22, 18, 16); } }
    else { const q = g.createLinearGradient(wx, wy, wx + ww, wy + wh); q.addColorStop(0, "#b7d4e2"); q.addColorStop(0.35, "#6f93a6"); q.addColorStop(0.7, "#314956"); q.addColorStop(1, "#1c303b"); g.fillStyle = q; g.fillRect(wx, wy, ww, wh); g.fillStyle = "rgba(255,255,255,.55)"; g.fillRect(wx + 4, wy + 3, ww * 0.28, wh * 0.55); g.fillStyle = "#4a3424"; g.fillRect(wx + ww / 2 - 2, wy, 4, wh); g.fillStyle = "#d9d2c6"; g.fillRect(wx - 8, wy + wh + 4, ww + 16, 5); if (r() < 0.35) { g.fillStyle = "#cfc8bc"; g.fillRect(wx + ww + 8, wy + 8, 16, 10); g.fillStyle = "#8a9298"; g.fillRect(wx + ww + 10, wy + 10, 12, 6); } }
    if (r() < 0.5 && !door) { const q = e.createLinearGradient(0, wy, 0, wy + wh); q.addColorStop(0, "#ffd58a"); q.addColorStop(1, "#d98b3a"); e.fillStyle = q; e.fillRect(wx, wy, ww / 2 - 2, wh); e.fillRect(wx + ww / 2 + 2, wy, ww / 2 - 2, wh); }
  }
  const mk = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const m = document.createElement("canvas"); m.width = m.height = S; const q = m.getContext("2d")!; q.fillStyle = "rgb(215,235,0)"; q.fillRect(0, 0, S, S); // R = tinggi, G = kekasaran
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * C, y = S - (j + 1) * C, door = j === 0 && (i === 1 || i === 3), wx = x + (door ? 38 : 30), ww = door ? 52 : 68, wy = y + (door ? 34 : 38), wh = door ? 94 : 52; q.fillStyle = "rgb(255,220,0)"; q.fillRect(x, y + C - 6, C, 6); q.fillStyle = "rgb(245,140,0)"; q.fillRect(wx - 6, wy - 6, ww + 12, wh + 12); q.fillStyle = door ? "rgb(120,130,0)" : "rgb(60,16,0)"; q.fillRect(wx, wy, ww, wh); if (!door) { q.fillStyle = "rgb(200,140,0)"; q.fillRect(wx + ww / 2 - 2, wy, 4, wh); } }
  const mr = mk(m); mr.colorSpace = THREE.NoColorSpace; return [mk(a), mk(b), mr];
}
function tiles() {
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!, r = rng(8);
  g.fillStyle = "#d8d8d8"; g.fillRect(0, 0, 128, 128);
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const v = 190 + r() * 65; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i * 16, j * 16, 14, 13); g.fillStyle = "rgba(0,0,0,.28)"; g.fillRect(i * 16, j * 16 + 13, 16, 3); g.fillStyle = "rgba(0,0,0,.14)"; g.fillRect(i * 16 + 13, j * 16, 3, 16); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

const lampGeo = () => bake([
  part(new THREE.CylinderGeometry(0.06, 0.1, 7.5, 5), "#6d7378", [0, 3.75, 0]), part(new THREE.BoxGeometry(0.08, 0.08, 1.9), "#6d7378", [0, 7.45, 0.9]), part(new THREE.BoxGeometry(0.26, 0.1, 0.7), "#d8dade", [0, 7.42, 1.9]),
]);
const poleGeo = () => bake([part(new THREE.CylinderGeometry(0.1, 0.14, 8.6, 6), "#8f8c86", [0, 4.3, 0]), part(new THREE.BoxGeometry(1.7, 0.1, 0.1), "#5b4a3a", [0, 8, 0]), part(new THREE.CylinderGeometry(0.05, 0.05, 0.2, 5), "#dfe3e6", [0.7, 8.15, 0]), part(new THREE.CylinderGeometry(0.05, 0.05, 0.2, 5), "#dfe3e6", [-0.7, 8.15, 0])]);

interface Chunk { ci: number; hi: boolean; mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; far: THREE.Object3D[]; near: THREE.Object3D[] | null; hasBld: boolean }

export class Chunks {
  group = new THREE.Group();
  live = new Map<number, Chunk>();
  wallMat: THREE.MeshStandardMaterial; roofMat: THREE.MeshStandardMaterial; plantMat: THREE.MeshStandardMaterial; propMat: THREE.MeshStandardMaterial;
  leaves: THREE.Texture; skip: (x: number, z: number) => boolean = () => false; skipBld: (x: number, z: number) => boolean = () => false; lawn: (x: number, z: number) => number = () => -1;
  bulbMat = new THREE.MeshBasicMaterial({ color: "#ffdf9e" });
  glowMat: THREE.MeshBasicMaterial;
  wireMat = new THREE.LineBasicMaterial({ color: "#2a2a2c", transparent: true, opacity: 0.7 });
  curbMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  time = { value: 0 }; wind = { value: 0.4 };
  geos: Record<string, THREE.BufferGeometry>;
  private bulb = new THREE.BoxGeometry(0.2, 0.05, 0.55).translate(0, 7.36, 1.9);
  private glow = new THREE.PlaneGeometry(13, 13).rotateX(-Math.PI / 2).translate(0, 0.12, 2.5);
  radius = 5; treeR = 3; masks = new Map<number, Uint8Array>(); private tuft!: THREE.InstancedMesh; private tuftMat!: THREE.MeshStandardMaterial; private tx = 1e9; private tz = 1e9;
  grassMax = 5200; grassRadius = 25; grassStep = 0.52; castTreeShadow = true; castBldShadow = true;
  private grassObj = new THREE.Object3D(); private grassCol = new THREE.Color();
  /** Rumput dan bunga liar di sekitar pemain */
  grass(x: number, z: number) {
    if (Math.hypot(x - this.tx, z - this.tz) < 4) return; this.tx = x; this.tz = z;
    const w = this.w, o = this.grassObj, c = this.grassCol, R = this.grassRadius, S = this.grassStep, max = this.grassMax; let n = 0;
    for (let i = Math.floor((x - R) / S); i <= (x + R) / S; i++) for (let j = Math.floor((z - R) / S); j <= (z + R) / S; j++) {
      const h = Math.abs(Math.sin(i * 127.1 + j * 311.7) * 43758.5453) % 1, g = (h * 91.7) % 1, X = (i + h) * S, Z = (j + g) * S, d = Math.hypot(X - x, Z - z); if (d > R || n >= max) continue;
      let k = this.lawn(X, Z); if (k < 0) { const u = (X - w.X0) / CH, v = (Z - w.Z0) / CH, m = this.masks.get(Math.floor(v) * NX + Math.floor(u)); if (!m || m[Math.floor((v % 1) * 120) * 120 + Math.floor((u % 1) * 120)] > 70) continue; const pt = Math.sin(X * 0.21) * Math.sin(Z * 0.17 + X * 0.05); k = 0.75 + pt * 0.35; if (h > 0.62 + pt * 0.3) continue; } else if (k === 0) continue;
      const y = w.terrain(X, Z); if (y < 1.1) continue; const s = Math.min(1, (R - d) / 7) * (0.7 + g * 0.6);
      o.position.set(X, y - 0.02, Z); o.rotation.set(0, h * 40, 0); o.scale.set(0.62 * (0.7 + k * 0.4), 0.27 * k * s, 0.62 * (0.7 + k * 0.4)); o.updateMatrix(); this.tuft.setMatrixAt(n, o.matrix); this.tuft.setColorAt(n++, c.setRGB(0.92 + g * 0.35, 1, 0.8 + h * 0.2));
    }
    this.tuft.count = n; this.tuft.instanceMatrix.needsUpdate = true; if (this.tuft.instanceColor) this.tuft.instanceColor.needsUpdate = true;
  }
  regrass() { this.tx = 1e9; }
  constructor(private w: World, private gr: Ground) {
    const [f, e, mr] = facade(), tl = tiles();
    this.wallMat = new THREE.MeshStandardMaterial({ map: f, vertexColors: true, side: THREE.DoubleSide, emissiveMap: e, emissive: new THREE.Color("#fff2d2"), emissiveIntensity: 0, roughness: 1, roughnessMap: mr, bumpMap: mr, bumpScale: 2.2, metalness: 0 });
    this.wallMat.onBeforeCompile = (s) => { s.uniforms.uD = { value: TEX.asphalt }; s.vertexShader = worldVaryings(s.vertexShader); s.fragmentShader = (VARY + "uniform sampler2D uD;\n" + s.fragmentShader).replace("#include <color_fragment>", "#include <color_fragment>\nvec3 an=abs(vWn); vec2 pu=an.y>.6?vWp.xz:(an.x>an.z?vWp.zy:vWp.xy); float pl=texture2D(uD,pu*.6).z*2., pg=texture2D(uD,pu*vec2(.09,.035)).z*2.; diffuseColor.rgb*=mix(1.,pl,.5)*mix(1.,pg,.55)*1.06;"); };
    this.roofMat = new THREE.MeshStandardMaterial({ map: tl, bumpMap: tl, bumpScale: 3, vertexColors: true, side: THREE.DoubleSide, roughness: 0.78, metalness: 0 });
    this.leaves = atlas(); this.plantMat = foliageMat(this.leaves, this.time, this.wind);
    this.propMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.05 });
    const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d")!, q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, "rgba(255,214,140,.75)"); q.addColorStop(0.5, "rgba(255,200,120,.25)"); q.addColorStop(1, "rgba(255,190,110,0)"); g.fillStyle = q; g.fillRect(0, 0, 64, 64);
    this.glowMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
    this.geos = { ...treeGeos(), lamp: lampGeo(), pole: poleGeo(), medianLamp: buildMedianLampGeo(), medianBulb: buildMedianLampBulbGeo() };
    this.tuftMat = foliageMat(this.leaves, this.time, this.wind, 24);
    this.tuft = new THREE.InstancedMesh(this.geos.grass, this.tuftMat, 5200); this.tuft.count = 0; this.tuft.frustumCulled = false; this.tuft.receiveShadow = true; this.group.add(this.tuft);
  }
  applyQuality(q: { chunkRadius: number; treeRadius: number; grassMax: number; grassRadius: number; grassStep: number; grassShadow: boolean; shadows: boolean; shadowTrees: boolean; wallBump: boolean; alphaToCoverage: boolean }) {
    this.radius = q.chunkRadius;
    this.treeR = q.treeRadius;
    this.grassMax = Math.min(5200, q.grassMax);
    this.grassRadius = q.grassRadius;
    this.grassStep = q.grassStep;
    this.castBldShadow = q.shadows;
    this.castTreeShadow = q.shadows && q.shadowTrees;
    this.tuft.receiveShadow = q.shadows && q.grassShadow;
    this.wallMat.bumpScale = q.wallBump ? 2.2 : 0;
    if (this.plantMat.alphaToCoverage !== q.alphaToCoverage) {
      this.plantMat.alphaToCoverage = q.alphaToCoverage;
      this.plantMat.needsUpdate = true;
    }
    if (this.tuftMat.alphaToCoverage !== q.alphaToCoverage) {
      this.tuftMat.alphaToCoverage = q.alphaToCoverage;
      this.tuftMat.needsUpdate = true;
    }
    for (const c of this.live.values()) {
      c.mesh.receiveShadow = q.shadows;
      for (const b of c.far) { b.castShadow = q.shadows; b.receiveShadow = q.shadows; }
      if (c.near) for (const o of c.near) {
        if ((o as THREE.Mesh).material === this.plantMat) { o.castShadow = this.castTreeShadow; o.receiveShadow = this.castTreeShadow; }
      }
    }
    this.regrass();
  }
  setNight(n: number) { void LIGHT; this.wallMat.emissiveIntensity = n * 0.95; this.glowMat.opacity = n * 0.8; this.bulbMat.color.set(n > 0.3 ? "#ffe2a4" : "#c9ccd0"); }

  buildings(ci: number) {
    const w = this.w, P: number[] = [], N: number[] = [], U: number[] = [], C: number[] = [], rP: number[] = [], rU: number[] = [], rC: number[] = [];
    const rv = (x: number, y: number, z: number, u: number, v: number, c: THREE.Color) => { rP.push(x, y, z); rU.push(u, v); rC.push(c.r, c.g, c.b); };
    for (const i of w.bldBin[ci]) {
      if (w.bk[i] >= 5) { if (w.btop[i] > 9000) w.btop[i] = w.terrain(w.bbox[i * 4], w.bbox[i * 4 + 1]) + (w.bk[i] === 5 ? 40 : 8); continue; } // landmark dimodelkan khusus
      const s = w.bs[i], e = w.bs[i + 1], n = e - s, r = rng(i * 7 + 13), k = w.bk[i], q: number[][] = [];
      let lo = 1e9, hi = -1e9, ar = 0, cx = 0, cz = 0;
      for (let a = s; a < e; a++) { const x = w.bp[a * 2], z = w.bp[a * 2 + 1], g = w.terrain(x, z); q.push([x, z]); lo = Math.min(lo, g); hi = Math.max(hi, g); cx += x / n; cz += z / n; }
      if (this.skipBld(cx, cz)) { if (w.btop[i] > 9000) w.btop[i] = Math.max(hi, 0.4) + 12; continue; }
      // Enforce >= 2.0 m building setback from outer edge of Jalan Bypass Ngurah Rai
      let tooCloseToBypass = false;
      const nrB = w.nearestRoad(cx, cz, 26);
      if (nrB && w.roads[nrB.r].bp) {
        const br = w.roads[nrB.r];
        if (isBypassSetbackViolation(nrB.d, br.w, BYPASS_BUILDING_SETBACK)) tooCloseToBypass = true;
        else {
          for (const [vx, vz] of q) {
            const nv = w.nearestRoad(vx, vz, br.w * 0.5 + BYPASS_BUILDING_SETBACK + 0.5);
            if (nv && w.roads[nv.r].bp && isBypassSetbackViolation(nv.d, w.roads[nv.r].w, BYPASS_BUILDING_SETBACK)) {
              tooCloseToBypass = true;
              break;
            }
          }
        }
      }
      if (tooCloseToBypass) { w.btop[i] = -999; continue; }
      for (let a = 0, b = n - 1; a < n; b = a++) ar += q[b][0] * q[a][1] - q[a][0] * q[b][1]; ar = Math.abs(ar) / 2;
      const base = Math.max(lo, 0.2) - 0.4, floorY = Math.max(hi, 0.4), h1 = r();
      let lev = w.bl[i]; if (!lev) lev = k === 1 ? 1 : ar < 45 ? 1 : k === 2 ? (ar > 300 ? 3 : 2) : k >= 3 ? (ar > 250 ? 2 + (h1 > 0.6 ? 1 : 0) : 1) : ar > 420 ? 1 + Math.floor(h1 * 3) : h1 > 0.52 ? 2 : 1;
      const top = k === 5 ? floorY + 44 : floorY + lev * 3.2 + 0.2, hip = n === 4 && k < 4 && ar < 700 && (k === 1 || r() < 0.76);
      w.btop[i] = top;
      const wc = k === 5 ? new THREE.Color("#e6dcc6") : WALLS[Math.floor(r() * WALLS.length)], parapet = hip ? 0 : 0.7;
      if (k === 1) for (const [x, z] of q) { const X = x + (cx - x) * 0.12, Z = z + (cz - z) * 0.12, d = 0.14; for (const [a, b, c, f] of [[-d, -d, d, -d], [d, -d, d, d], [d, d, -d, d], [-d, d, -d, -d]]) { const v = [[X + a, base, Z + b], [X + c, base, Z + f], [X + c, top, Z + f], [X + a, top, Z + b]]; for (const t of [0, 1, 2, 0, 2, 3]) { P.push(...v[t]); N.push(a + c, 0, b + f); U.push(0.01, 0.13); C.push(WOOD.r, WOOD.g, WOOD.b); } } }
      else for (let a = 0; a < n; a++) {
        const A = q[a], B = q[(a + 1) % n], dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz); if (L < 0.05) continue;
        const bays = L < 2 || k === 5 ? 0 : Math.max(1, Math.round(L / 3.4)), u0 = Math.floor(r() * 4) / 4, u1 = bays ? u0 + bays / 4 : u0 + 0.012, uu = bays ? u0 : u0 + 0.004, nx = dz / L, nz = -dx / L;
        const v0 = (base - floorY) / 12.8, v1 = (top + parapet - floorY) / 12.8 - (parapet ? 0 : 0.002);
        // dinding di bawah lantai dasar memakai bagian polos
        for (const [y0, y1, a0, a1, ua, ub] of [[base, floorY, 0.2, 0.206, u0 + 0.004, u0 + 0.012], [floorY, top, k === 5 ? 0.2 : 0, k === 5 ? 0.206 : lev * 0.25, uu, u1], ...(parapet ? [[top, top + parapet, 0.2, 0.206, u0 + 0.004, u0 + 0.012]] : [])] as number[][]) {
          void v0; void v1; const v = [[A[0], y0, A[1], ua, a0], [B[0], y0, B[1], ub, a0], [B[0], y1, B[1], ub, a1], [A[0], y1, A[1], ua, a1]];
          for (const t of [0, 1, 2, 0, 2, 3]) { P.push(v[t][0], v[t][1], v[t][2]); N.push(nx, 0, nz); U.push(v[t][3], v[t][4]); C.push(wc.r, wc.g, wc.b); }
        }
      }
      if (hip) {
        const rc = k === 1 || r() < 0.06 ? THATCH : ROOFS[Math.floor(r() * ROOFS.length)];
        const l0 = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]), l1 = Math.hypot(q[2][0] - q[1][0], q[2][1] - q[1][1]);
        const o = l0 >= l1 ? 0 : 1, c = [0, 1, 2, 3].map((t) => q[(t + o) % 4]), long = Math.max(l0, l1), sh = Math.min(l0, l1) || 1;
        const ux = (c[1][0] - c[0][0]) / long, uz = (c[1][1] - c[0][1]) / long, vx = (c[2][0] - c[1][0]) / sh, vz = (c[2][1] - c[1][1]) / sh, ov = Math.min(0.8, sh * 0.15);
        const y = top - 0.12, rh = Math.min(5.5, (sh / 2 + ov) * (rc === THATCH ? 0.95 : 0.62)), rd = Math.max(0, (long - sh) / 2);
        const E = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b], t) => [c[t][0] + ux * a * ov + vx * b * ov, y, c[t][1] + uz * a * ov + vz * b * ov]);
        const R0 = [cx - ux * rd, y + rh, cz - uz * rd], R1 = [cx + ux * rd, y + rh, cz + uz * rd], T = 0.45;
        const tri = (a: number[], b: number[], d: number[], ax: number, az: number) => { for (const p of [a, b, d]) rv(p[0], p[1], p[2], (p[0] * ax + p[2] * az) * T % 64, (p[1] - y) * 1.9 * T, rc); };
        tri(E[0], R1, E[1], ux, uz); tri(E[0], R0, R1, ux, uz); tri(E[1], R1, E[2], vx, vz); tri(E[2], R0, E[3], ux, uz); tri(E[2], R1, R0, ux, uz); tri(E[3], R0, E[0], vx, vz);
      } else {
        const col = FLAT[Math.floor(r() * FLAT.length)], v2 = q.map((p) => new THREE.Vector2(p[0], p[1]));
        for (const f of n === 4 ? [[0, 1, 2], [0, 2, 3]] : THREE.ShapeUtils.triangulateShape(v2, [])) for (const t of [f[0], f[2], f[1]]) rv(q[t][0], top, q[t][1], 0.05, 0.95, col);
        if (r() < 0.55 && ar > 40 && k !== 1) { // tandon air oranye khas rumah Bali
          const tx = cx, tz = cz, tc = new THREE.Color(r() < 0.6 ? "#e07a2c" : "#3b7fb5"), R = 0.6; if (w.inBuilding(i, tx, tz)) for (let a = 0; a < 6; a++) { const p0 = [tx + Math.cos(a * 1.047) * R, tz + Math.sin(a * 1.047) * R], p1 = [tx + Math.cos(a * 1.047 + 1.047) * R, tz + Math.sin(a * 1.047 + 1.047) * R]; const Y = top + 2; for (const v of [[p0, top], [p1, Y], [p1, top], [p0, top], [p0, Y], [p1, Y]] as [number[], number][]) rv(v[0][0], v[1], v[0][1], 0.05, 0.95, tc); rv(tx, Y + 0.25, tz, 0.05, 0.95, tc); rv(p1[0], Y, p1[1], 0.05, 0.95, tc); rv(p0[0], Y, p0[1], 0.05, 0.95, tc); }
        }
      }
    }
    if (!P.length && !rP.length) return [];
    const mk = (p: number[], u: number[], c: number[], n: number[] | null, m: THREE.Material) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(u, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); if (n) g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3)); else g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = this.castBldShadow; return o; };
    // normal atap harus menghadap ke atas
    const out = [mk(P, U, C, N, this.wallMat)];
    if (rP.length) { const R = mk(rP, rU, rC, null, this.roofMat); out.push(R); }
    return out;
  }
  inst(kind: string, list: number[][], mat: THREE.Material, geo = this.geos[kind]) {
    const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D();
    list.forEach(([x, y, z, s, ry, sy], i) => { o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.set(s, s * (sy || 1), s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.computeBoundingSphere(); return m;
  }
  nature(ci: number) {
    const w = this.w, m = this.gr.makeMask(ci), r = rng(ci * 31 + 7), x0 = w.X0 + (ci % NX) * CH, z0 = w.Z0 + Math.floor(ci / NX) * CH, L: Record<string, number[][]> = { palm: [], tree: [], rain: [], bush: [], mangrove: [], flower: [], boug: [], frangi: [] };
    const mk = new Uint8Array(14400); for (let i = 0; i < 14400; i++) mk[i] = m[i * 4]; this.masks.set(ci, mk);
    const dens = w.bldBin[ci].length;
    for (let i = 0; i < 620; i++) {
      const u = r(), v = r(), x = x0 + u * CH, z = z0 + v * CH, c = m[((Math.floor(v * 120) * 120 + Math.floor(u * 120)) * 4)], t = r(), s = 0.75 + r() * 0.7, ry = r() * 6.28; if (c > 180 || this.skip(x, z) || this.skipBld(x, z) || Math.hypot(x - 6996, z - 334) < 34 || isInsideItdcRoundabout(x, z, 4.5) || isInsideMajorMonument(x, z, 3.5)) continue;
      const y = w.terrain(x, z); if (y < (c > 75 && c < 100 ? -0.6 : 0.9)) continue;
      const sl = Math.abs(w.terrain(x + 3, z) - y) + Math.abs(w.terrain(x, z + 3) - y); if (sl > 5) continue;
      const it = [x, y - 0.1, z, s, ry, 0.9 + r() * 0.3];
      if (c > 75 && c < 100) { if (t < 0.6) L.mangrove.push(it); }
      else if (c > 100) { if (t < 0.05) L.palm.push(it); }
      else if (c > 45) { if (t < 0.36) L.tree.push(it); else if (t < 0.5) L.rain.push(it); else if (t < 0.62) L.palm.push(it); else L.bush.push(it); }
      else if (c > 15) { if (t < 0.045) L.palm.push(it); else if (t < 0.07) L.tree.push(it); }
      else if (i < 380) { if (t < 0.07 || (y < 15 && t < 0.12)) L.palm.push(it); else if (t < 0.2) L.tree.push(it); else if (t < 0.24) L.rain.push(it); else if (t < 0.26) L.frangi.push(it); else if (t < (dens > 60 ? 0.31 : 0.28)) L[t * 1000 % 2 < 1 ? "flower" : "boug"].push(it); else if (t < 0.52) L.bush.push(it); }
    }
    if (x0 > 6700 && x0 < 8450 && z0 > -700 && z0 < 1800) { // jalan kawasan ITDC: deretan trembesi, palem, dan pagar bunga
      const seen = new Set<number>(); w.roadBin[ci].forEach((q, i) => i % 2 || seen.add(q));
      for (const id of seen) { const ro = w.roads[id]; if (ro.br || (ro.c > 8 && ro.c !== 12)) continue; let d = 6; for (let k = 2; k < ro.p.length; k += 2) { const ax = ro.p[k - 2], az = ro.p[k - 1], dx = ro.p[k] - ax, dz = ro.p[k + 1] - az, G = Math.hypot(dx, dz) || 1; while (d < G) { for (const sd of [-1, 1]) { const off = sd * (ro.w / 2 + 2.6 + r() * 0.8), x = ax + (dx * d) / G + (dz / G) * off, z = az + (dz * d) / G - (dx / G) * off; if (x < x0 || z < z0 || x >= x0 + CH || z >= z0 + CH || m[(Math.floor((z - z0) / 2) * 120 + Math.floor((x - x0) / 2)) * 4] > 180) continue; const y = w.terrain(x, z), n = Math.floor(d / 7) % 4; if (y > 0.9 && Math.hypot(x - 6996, z - 334) > 36 && !isInsideItdcRoundabout(x, z, 5.5)) L[n === 0 ? "rain" : n === 2 ? "palm" : n === 1 ? "boug" : "bush"].push([x, y - 0.1, z, n % 2 ? 0.8 : 0.85 + r() * 0.3, r() * 6.28, 1]); } d += 7; } d -= G; } }
    }
    return Object.entries(L).filter(([, l]) => l.length).map(([k, l]) => { const o = this.inst(k, l, this.plantMat); o.castShadow = o.receiveShadow = this.castTreeShadow; const cc = new THREE.Color(), rr = rng(ci); for (let i = 0; i < l.length; i++) o.setColorAt(i, cc.setRGB(0.85 + rr() * 0.4, 0.9 + rr() * 0.25, 0.8 + rr() * 0.25)); return o; });
  }
  street(ci: number) {
    const w = this.w, x0 = w.X0 + (ci % NX) * CH, z0 = w.Z0 + Math.floor(ci / NX) * CH, lamps: number[][] = [], medLamps: number[][] = [], medShrubs: number[][] = [], poles: number[][] = [], wire: number[] = [];
    const swPos: number[] = [], swCol: number[] = [], tmpC = new THREE.Color();
    const pushQuad = (a: number[], b: number[], d: number[], e: number[], hex: string) => {
      tmpC.set(hex);
      for (const v of [a, b, d, a, d, e]) { swPos.push(v[0], v[1], v[2]); swCol.push(tmpC.r, tmpC.g, tmpC.b); }
    };
    const seen = new Set<number>(); w.roadBin[ci].forEach((v, i) => i % 2 || seen.add(v));
    // Helper: detect opposing parallel one-way carriageway on side (sx, sz)
    const findOpposite = (mx: number, mz: number, sx: number, sz: number, ux: number, uz: number, selfIdx: number): { sep: number; otherIdx: number } | null => {
      let best: { sep: number; otherIdx: number } | null = null;
      const probeX = mx + sx * 9.5, probeZ = mz + sz * 9.5;
      w.eachBin(probeX - 11, probeZ - 11, probeX + 11, probeZ + 11, (b) => {
        const l = w.roadBin[b];
        for (let t = 0; t < l.length; t += 2) {
          const oi = l[t];
          if (oi === selfIdx) continue;
          const o = w.roads[oi];
          if (o.br || o.c !== 1 || !o.ow) continue;
          const seg = l[t + 1] * 2, ax = o.p[seg], az = o.p[seg + 1], dx = o.p[seg + 2] - ax, dz = o.p[seg + 3] - az;
          const L = Math.hypot(dx, dz) || 1;
          // Must travel roughly opposite direction
          if ((ux * dx + uz * dz) / L > -0.6) continue;
          const proj = Math.max(0, Math.min(1, ((mx - ax) * dx + (mz - az) * dz) / (L * L)));
          const px = ax + dx * proj, pz = az + dz * proj;
          const toX = px - mx, toZ = pz - mz;
          const sideDot = toX * sx + toZ * sz;
          if (sideDot < 4.5 || sideDot > 18.5) continue;
          const sep = Math.hypot(toX, toZ);
          if (!best || sep < best.sep) best = { sep, otherIdx: oi };
        }
      });
      return best;
    };

    for (const i of seen) {
      const ro = w.roads[i]; if (ro.br || ro.c > 6) continue; const lamp = ro.c <= 4, gap = lamp ? 38 : 42; let d = gap * 0.4, prev: number[] | null = null;
      const hasWalk = ro.c === 1 || ro.c === 2 || ro.c === 3 || (ro.c === 12 && ro.w >= 5);
      const swW = ro.bp ? 2.0 : ro.c === 1 ? 2.15 : 1.75;
      for (let k = 2; k < ro.p.length; k += 2) {
        const ax = ro.p[k - 2], az = ro.p[k - 1], dx = ro.p[k] - ax, dz = ro.p[k + 1] - az, L = Math.hypot(dx, dz) || 1;
        const ux = dx / L, uz = dz / L, nx = dz / L, nz = -dx / L;
        // Sidewalk + planted central median on Bypass dual carriageways
        if (hasWalk && L > 1.2) {
          const step = 4.0, nSub = Math.max(1, Math.ceil(L / step));
          const inOff = ro.w / 2 + 0.08, tacOff = inOff + 0.42, outOff = inOff + swW;
          for (let j = 0; j < nSub; j++) {
            const t0 = j / nSub, t1 = (j + 1) / nSub;
            const px0 = ax + dx * t0, pz0 = az + dz * t0;
            const px1 = ax + dx * t1, pz1 = az + dz * t1;
            const mx = (px0 + px1) * 0.5, mz = (pz0 + pz1) * 0.5;
            if (mx < x0 - 4 || mz < z0 - 4 || mx >= x0 + CH + 4 || mz >= z0 + CH + 4) continue;
            if (ro.bp && isInsideUnderpassClear(mx, mz, 10)) continue;
            if (ro.bp && (j & 1) === 0 && w.terrain(mx, mz) >= 0.35 && !this.skip(mx, mz) && !isInsideMajorMonument(mx, mz, 2.5)) {
              const ly0 = w.terrain(px0, pz0) + 0.08, ly1 = w.terrain(px1, pz1) + 0.08;
              const dh = 0.11;
              const d0 = [px0 - nx * dh, ly0, pz0 - nz * dh];
              const d1 = [px1 - nx * dh, ly1, pz1 - nz * dh];
              const d2 = [px0 + nx * dh, ly0, pz0 + nz * dh];
              const d3 = [px1 + nx * dh, ly1, pz1 + nz * dh];
              pushQuad(d0, d1, d3, d2, "#f8f8f5");
            }
            for (const sd of [-1, 1]) {
              if (ro.bp) {
                const opp = findOpposite(mx, mz, nx * sd, nz * sd, ux, uz, i);
                if (opp) {
                  // Central median: render once per opposing pair
                  if (i < opp.otherIdx) {
                    const medW = computeMedianWidth(opp.sep, ro.w) ?? 1.4;
                    const halfM = medW * 0.5;
                    const cOff = opp.sep * 0.5;
                    const cx0 = px0 + nx * sd * cOff, cz0 = pz0 + nz * sd * cOff;
                    const cx1 = px1 + nx * sd * cOff, cz1 = pz1 + nz * sd * cOff;
                    const cmx = (cx0 + cx1) * 0.5, cmz = (cz0 + cz1) * 0.5;
                    const cy = w.terrain(cmx, cmz);
                    if (cy < 0.35 || this.skip(cmx, cmz) || isInsideMajorMonument(cmx, cmz, 2.5)) continue;
                    const top0 = w.terrain(cx0, cz0) + 0.24;
                    const top1 = w.terrain(cx1, cz1) + 0.24;
                    const l0 = [cx0 - nx * halfM, top0, cz0 - nz * halfM];
                    const l1 = [cx1 - nx * halfM, top1, cz1 - nz * halfM];
                    const r0 = [cx0 + nx * halfM, top0, cz0 + nz * halfM];
                    const r1 = [cx1 + nx * halfM, top1, cz1 + nz * halfM];
                    const dl0 = [l0[0], top0 - 0.38, l0[2]], dl1 = [l1[0], top1 - 0.38, l1[2]];
                    const dr0 = [r0[0], top0 - 0.38, r0[2]], dr1 = [r1[0], top1 - 0.38, r1[2]];
                    const curbCol = ((j & 1) === 0) ? "#f4f3ef" : "#22252a";
                    // Green planted median + black-white striped kanstin curbs
                    pushQuad(l0, dl0, dl1, l1, curbCol);
                    pushQuad(r1, dr1, dr0, r0, curbCol);
                    pushQuad(l0, l1, r1, r0, "#4f923a");
                    // Crisp yellow edge lines adjacent to median
                    const yl0 = [cx0 - nx * (halfM + 0.22), top0 - 0.16, cz0 - nz * (halfM + 0.22)];
                    const yl1 = [cx1 - nx * (halfM + 0.22), top1 - 0.16, cz1 - nz * (halfM + 0.22)];
                    const yl2 = [cx0 - nx * (halfM + 0.44), top0 - 0.16, cz0 - nz * (halfM + 0.44)];
                    const yl3 = [cx1 - nx * (halfM + 0.44), top1 - 0.16, cz1 - nz * (halfM + 0.44)];
                    pushQuad(yl2, yl3, yl1, yl0, "#f0c419");
                    const yr0 = [cx0 + nx * (halfM + 0.22), top0 - 0.16, cz0 + nz * (halfM + 0.22)];
                    const yr1 = [cx1 + nx * (halfM + 0.22), top1 - 0.16, cz1 + nz * (halfM + 0.22)];
                    const yr2 = [cx0 + nx * (halfM + 0.44), top0 - 0.16, cz0 + nz * (halfM + 0.44)];
                    const yr3 = [cx1 + nx * (halfM + 0.44), top1 - 0.16, cz1 + nz * (halfM + 0.44)];
                    pushQuad(yr0, yr1, yr3, yr2, "#f0c419");
                    // Trimmed rounded green median shrubs
                    if (j % 1 === 0 && cmx >= x0 && cmz >= z0 && cmx < x0 + CH && cmz < z0 + CH) {
                      const sScale = Math.max(0.55, Math.min(0.85, halfM * 0.85));
                      medShrubs.push([cmx, (top0 + top1) * 0.5 + 0.02, cmz, sScale, j * 1.1, 0.72]);
                    }
                    // Twin-arm median streetlights spaced ~32 m
                    if (((k * 5 + j) % 8) === 0 && cmx >= x0 && cmz >= z0 && cmx < x0 + CH && cmz < z0 + CH) {
                      medLamps.push([cmx, (top0 + top1) * 0.5, cmz, 1, Math.atan2(dx, dz)]);
                    }
                  }
                  continue;
                }
              }
              const cx = mx + nx * sd * (inOff + swW * 0.5), cz = mz + nz * sd * (inOff + swW * 0.5);
              const cy = w.terrain(cx, cz);
              if (cy < 0.35 || this.skip(cx, cz) || this.skipBld(cx, cz) || isInsideItdcRoundabout(cx, cz, 2.5) || isInsideMajorMonument(cx, cz, 2.5) || w.buildingAt(cx, cz, -99) >= 0) continue;
              // Skip curb only across real cross-streets
              const cross = w.nearestRoad(cx, cz, swW * 0.5 + 0.8);
              if (cross && cross.r !== i && w.roads[cross.r].c <= 6 && w.roads[cross.r].c !== ro.c) continue;
              const yA0 = w.terrain(px0 + nx * sd * inOff, pz0 + nz * sd * inOff);
              const yA1 = w.terrain(px1 + nx * sd * inOff, pz1 + nz * sd * inOff);
              const yB0 = w.terrain(px0 + nx * sd * outOff, pz0 + nz * sd * outOff);
              const yB1 = w.terrain(px1 + nx * sd * outOff, pz1 + nz * sd * outOff);
              const top0 = Math.max(yA0, yB0) + (ro.bp ? 0.2 : 0.25);
              const top1 = Math.max(yA1, yB1) + (ro.bp ? 0.2 : 0.25);
              const pIn0 = [px0 + nx * sd * inOff, top0, pz0 + nz * sd * inOff];
              const pIn1 = [px1 + nx * sd * inOff, top1, pz1 + nz * sd * inOff];
              const pOut0 = [px0 + nx * sd * outOff, top0, pz0 + nz * sd * outOff];
              const pOut1 = [px1 + nx * sd * outOff, top1, pz1 + nz * sd * outOff];
              const dIn0 = [pIn0[0], yA0 - 0.18, pIn0[2]];
              const dIn1 = [pIn1[0], yA1 - 0.18, pIn1[2]];
              const dOut0 = [pOut0[0], yB0 - 0.36, pOut0[2]];
              const dOut1 = [pOut1[0], yB1 - 0.36, pOut1[2]];
              const curbCol = ((Math.floor((k * 3 + j) * 0.8) & 1) === 0) ? "#f2efe8" : "#25282c";
              const tileCol = ro.bp ? (((j & 1) === 0) ? "#e8e7e3" : "#dddbd6") : (((j & 1) === 0) ? "#d8d2c6" : "#c7c1b4");
              if (sd > 0) {
                pushQuad(pIn0, dIn0, dIn1, pIn1, curbCol);
                pushQuad(pIn0, pIn1, pOut1, pOut0, tileCol);
                if (!ro.bp) {
                  const pT0 = [px0 + nx * sd * tacOff, top0 + 0.012, pz0 + nz * sd * tacOff];
                  const pT1 = [px1 + nx * sd * tacOff, top1 + 0.012, pz1 + nz * sd * tacOff];
                  const pT2 = [px0 + nx * sd * (tacOff + 0.34), top0 + 0.012, pz0 + nz * sd * (tacOff + 0.34)];
                  const pT3 = [px1 + nx * sd * (tacOff + 0.34), top1 + 0.012, pz1 + nz * sd * (tacOff + 0.34)];
                  pushQuad(pT0, pT1, pT3, pT2, "#e8b824");
                }
                pushQuad(pOut0, pOut1, dOut1, dOut0, "#a29c90");
              } else {
                pushQuad(pIn1, dIn1, dIn0, pIn0, curbCol);
                pushQuad(pOut0, pOut1, pIn1, pIn0, tileCol);
                if (!ro.bp) {
                  const pT0 = [px0 + nx * sd * tacOff, top0 + 0.012, pz0 + nz * sd * tacOff];
                  const pT1 = [px1 + nx * sd * tacOff, top1 + 0.012, pz1 + nz * sd * tacOff];
                  const pT2 = [px0 + nx * sd * (tacOff + 0.34), top0 + 0.012, pz0 + nz * sd * (tacOff + 0.34)];
                  const pT3 = [px1 + nx * sd * (tacOff + 0.34), top1 + 0.012, pz1 + nz * sd * (tacOff + 0.34)];
                  pushQuad(pT2, pT3, pT1, pT0, "#e8b824");
                }
                pushQuad(pOut1, pOut0, dOut0, dOut1, "#a29c90");
              }
            }
          }
        }
        while (d < L) {
          const off = ro.w / 2 + (hasWalk ? swW - 0.25 : lamp ? 1.15 : 1.2), x = ax + (dx * d) / L + (dz / L) * off, z = az + (dz * d) / L - (dx / L) * off, y = w.terrain(x, z); d += gap;
          if (ro.bp && findOpposite(ax + (dx * (d - gap)) / L, az + (dz * (d - gap)) / L, nx, nz, ux, uz, i)) continue;
          if (x < x0 || z < z0 || x >= x0 + CH || z >= z0 + CH || y < 0.3 || w.buildingAt(x, z, -99) >= 0 || isInsideItdcRoundabout(x, z, 2) || isInsideMajorMonument(x, z, 1.5)) { prev = null; continue; }
          if (lamp) { if (!ro.bp) lamps.push([x, hasWalk ? y + 0.24 : y, z, 1, Math.atan2(-dz, dx)]); }
          else { poles.push([x, y, z, 1, Math.atan2(dx, dz)]); const q = [x, y + 8.1, z, dz / L, -dx / L]; if (prev) for (const s of [-0.7, 0, 0.7]) { let l: number[] | null = null; for (let t = 0; t <= 4; t++) { const f = t / 4, p = [prev[0] + (q[0] - prev[0]) * f + q[3] * s, prev[1] + (q[1] - prev[1]) * f - Math.sin(f * Math.PI) * 0.7, prev[2] + (q[2] - prev[2]) * f + q[4] * s]; if (l) wire.push(...l, ...p); l = p; } } prev = q; }
        }
        d -= L;
      }
    }
    const out: THREE.Object3D[] = [];
    if (swPos.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(swPos, 3));
      g.setAttribute("color", new THREE.Float32BufferAttribute(swCol, 3));
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, this.curbMat);
      m.receiveShadow = this.castBldShadow;
      out.push(m);
    }
    if (medShrubs.length) {
      const sb = this.inst("bush", medShrubs, this.plantMat);
      sb.castShadow = sb.receiveShadow = this.castTreeShadow;
      out.push(sb);
    }
    if (medLamps.length) {
      out.push(this.inst("medianLamp", medLamps, this.propMat), this.inst("medianBulb", medLamps, this.bulbMat, this.geos.medianBulb));
    }
    if (lamps.length) { out.push(this.inst("lamp", lamps, this.propMat), this.inst("b", lamps, this.bulbMat, this.bulb)); const g = this.inst("g", lamps, this.glowMat, this.glow); g.renderOrder = 2; out.push(g); }
    if (poles.length) out.push(this.inst("pole", poles, this.propMat));
    if (wire.length) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(wire, 3)); out.push(new THREE.LineSegments(g, this.wireMat)); }
    return out;
  }
  private drop(c: Chunk) {
    this.group.remove(c.mesh, ...c.far, ...(c.near || [])); c.mesh.geometry.dispose(); c.mat.map?.dispose(); c.mat.dispose();
    for (const o of c.far) (o as THREE.Mesh).geometry.dispose(); this.dropNear(c); this.masks.delete(c.ci); this.mark(c.ci, 0); this.live.delete(c.ci);
  }
  private dropNear(c: Chunk) { if (!c.near) return; this.group.remove(...c.near); for (const o of c.near) { if (o instanceof THREE.InstancedMesh) o.dispose(); else if (o instanceof THREE.Mesh || o instanceof THREE.LineSegments) o.geometry.dispose(); } c.near = null; }
  private mark(ci: number, v: number) { (this.gr.loadedTex.image.data as Uint8Array)[ci * 4] = v; this.gr.loadedTex.needsUpdate = true; }
  /** Muat satu pekerjaan per pemanggilan; true bila masih ada antrean dekat */
  update(x: number, z: number, budget = 1) {
    const w = this.w, fx = (x - w.X0) / CH - 0.5, fz = (z - w.Z0) / CH - 0.5, R = this.radius;
    for (const c of [...this.live.values()]) { const d = Math.hypot((c.ci % NX) - fx, Math.floor(c.ci / NX) - fz); if (d > R + 1.2) this.drop(c); else if (c.near && d > this.treeR + 1) this.dropNear(c); }
    const jobs: [number, () => void][] = [];
    for (let j = Math.max(0, Math.floor(fz - R)); j <= Math.min(NZ - 1, fz + R + 1); j++) for (let i = Math.max(0, Math.floor(fx - R)); i <= Math.min(NX - 1, fx + R + 1); i++) {
      const d = Math.hypot(i - fx, j - fz), ci = j * NX + i, c = this.live.get(ci); if (d > R) continue;
      if (!c) jobs.push([d, () => this.create(ci)]);
      else {
        if (!c.hi && d < 1.25) jobs.push([d - 0.5, () => { c.mat.map?.dispose(); c.mat.map = this.gr.makeTexture(ci, true); c.hi = true; }]);
        if (c.hi && d > 2.1) jobs.push([d + 3, () => { c.mat.map?.dispose(); c.mat.map = this.gr.makeTexture(ci, false); c.hi = false; }]);
        if (!c.near && d < this.treeR) jobs.push([d + 0.4, () => { c.near = [...this.nature(ci), ...this.street(ci)]; if (c.near.length) this.group.add(...c.near); }]);
      }
    }
    jobs.sort((a, b) => a[0] - b[0]); const t = performance.now();
    for (let k = 0; k < jobs.length && (k < 1 || performance.now() - t < budget); k++) jobs[k][1]();
    return jobs.length;
  }
  private create(ci: number) {
    const x0 = this.w.X0 + (ci % NX) * CH, z0 = this.w.Z0 + Math.floor(ci / NX) * CH, mat = this.gr.mat.clone();
    mat.onBeforeCompile = this.gr.mat.onBeforeCompile; mat.customProgramCacheKey = this.gr.mat.customProgramCacheKey; mat.map = this.gr.makeTexture(ci, false);
    const mesh = new THREE.Mesh(this.gr.geometry(ci, 20, 12, x0, z0, false), mat); mesh.receiveShadow = this.castBldShadow;
    const far = this.buildings(ci); this.group.add(mesh, ...far); this.mark(ci, 255);
    this.live.set(ci, { ci, hi: false, mesh, mat, far, near: null, hasBld: far.length > 0 });
  }
}
