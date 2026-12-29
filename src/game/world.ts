import packed from "../data/world.txt?raw";
import { ROAD_SPEED, TOLL_SKIP_ROADS } from "./trafficRules";
import { computeBypassWidth, isBypassRoad } from "./bypass";

export const CH = 240; // ukuran chunk (meter)
export const NX = 78, NZ = 56;
export const WIDTH = [9, 8.4, 8, 7.2, 6.4, 5.4, 4.6, 3.6, 3.6, 2.8, 1.5, 1.8, 5];
export const SPEED = ROAD_SPEED;
export { TOLL_SKIP_ROADS };

export interface Road { c: number; ow: boolean; br: boolean; bp?: boolean; lanes?: number; n: number; w: number; p: Float32Array; ids?: Int32Array }
export interface Area { k: number; p: Float32Array; x0: number; z0: number; x1: number; z1: number }
export interface Poi { n: string; k: string; x: number; z: number }
export interface Deck { r: number; p: Float32Array }
type Meta = {
  W: number; H: number; X0: number; Z0: number; STEP: number; names: string[];
  poi: [string, string, number, number][]; adm: [string, number, number[]][];
  runway: number[][]; sec: Record<string, [number, number]>;
};

const pause = () => new Promise((r) => setTimeout(r, 0));

export class World {
  W = 0; H = 0; X0 = 0; Z0 = 0; STEP = 20;
  h!: Float32Array; h0?: Float32Array;
  /** Petak medan detail (Pulau Peninsula) */
  patch: { x0: number; z0: number; x1: number; z1: number; ground: (x: number, z: number) => number; walk: (x: number, z: number) => number } | null = null;
  names: string[] = [];
  roads: Road[] = [];
  areas: Area[] = [];
  coast: { m: boolean; p: Float32Array }[] = [];
  decks: Deck[] = [];
  pois: Poi[] = [];
  adm: { n: string; l: number; p: number[] }[] = [];
  runway: number[][] = [];
  nb = 0;
  bs!: Uint32Array; bk!: Uint8Array; bl!: Uint8Array; bp!: Float32Array; bbox!: Float32Array; btop!: Float32Array;
  roadBin: number[][] = []; // pasangan (jalan, segmen)
  bldBin: number[][] = []; // dimiliki chunk (untuk mesh)
  bldHit: number[][] = []; // tumpang tindih chunk (untuk tabrakan)
  areaBin: number[][] = [];
  coastBin: number[][] = [];
  deckBin: number[][][] = [];
  poiBin: Poi[][] = [];

  async load(step: (msg: string, f: number) => void) {
    step("Membuka peta Kuta Selatan", 0.05); await pause();
    const bin = atob(packed.trim()), u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    const buf = new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
    const jl = new DataView(buf.buffer).getUint32(0, true);
    const m = JSON.parse(new TextDecoder().decode(buf.subarray(4, 4 + jl))) as Meta;
    const base = 4 + jl, sec = (k: string) => buf.subarray(base + m.sec[k][0], base + m.sec[k][0] + m.sec[k][1]);
    this.W = m.W; this.H = m.H; this.X0 = m.X0; this.Z0 = m.Z0; this.STEP = m.STEP; this.names = m.names; this.runway = m.runway;
    this.pois = m.poi.map(([n, k, x, z]) => ({ n, k, x, z }));
    this.adm = m.adm.map(([n, l, p]) => ({ n, l, p }));
    step("Membentuk bukit dan tebing", 0.2); await pause();
    const lo = sec("hlo"), hi = sec("hhi");
    this.h = new Float32Array(m.W * m.H);
    for (let j = 0, k = 0; j < m.H; j++) for (let i = 0, p = 0; i < m.W; i++, k++) { p = ((p + (lo[k] | (hi[k] << 8))) << 16) >> 16; this.h[k] = p / 10; }

    const rd = (b: Uint8Array) => {
      let o = 0, px = 0, pz = 0;
      const u = () => { let v = 0, s = 1, c; do { c = b[o++]; v += (c & 127) * s; s *= 128; } while (c > 127); return v; };
      const s = () => { const v = u(); return v & 1 ? -(v + 1) / 2 : v / 2; };
      const pts = (n: number, out: Float32Array, at = 0) => { for (let i = 0; i < n; i++) { px += s(); pz += s(); out[at + i * 2] = px / 4; out[at + i * 2 + 1] = pz / 4; } return out; };
      return { u, s, pts, xz: () => { px += s(); pz += s(); return [px / 4, pz / 4]; } };
    };
    for (let i = 0; i < NX * NZ; i++) { this.roadBin.push([]); this.bldBin.push([]); this.bldHit.push([]); this.areaBin.push([]); this.coastBin.push([]); this.deckBin.push([]); this.poiBin.push([]); }

    step("Menggelar 16.599 ruas jalan", 0.35); await pause();
    let r = rd(sec("roads"));
    for (let i = r.u(); i > 0; i--) {
      const c = r.u(), f = r.u(), lanes = r.u(), n = r.u(), np = r.u();
      const ow = !!(f & 1), br = !!(f & 2);
      const bp = isBypassRoad({ c, br, ow }, this.names[n] || "");
      let w = WIDTH[c];
      if (lanes && c < 7) w = Math.max(w * 0.8, Math.min(lanes * 3.2, 14));
      if (bp) w = computeBypassWidth(w);
      this.roads.push({ c, ow, br, bp, lanes, n, w, p: r.pts(np, new Float32Array(np * 2)) });
    }
    this.roads.forEach((ro, i) => this.binLine(ro.p, ro.w / 2 + 3, this.roadBin, i));
    r = rd(sec("decks"));
    for (let i = r.u(); i > 0; i--) {
      const ri = r.u(), n = r.u(), p = new Float32Array(n * 3);
      for (let k = 0; k < n; k++) { const [x, z] = r.xz(); p[k * 3] = x; p[k * 3 + 2] = z; p[k * 3 + 1] = r.s() / 10; }
      if (TOLL_SKIP_ROADS.has(ri)) continue;
      const hw = this.roads[ri].w / 2 + (this.roads[ri].c < 8 || this.roads[ri].c === 12 ? 0.9 : 0.2);
      this.decks.push({ r: ri, p });
      for (let k = 1; k < n; k++) {
        const a = k * 3 - 3, seg = [p[a], p[a + 1], p[a + 2], p[a + 3], p[a + 4], p[a + 5], hw];
        const minX = Math.min(p[a], p[a + 3]) - hw - 1, maxX = Math.max(p[a], p[a + 3]) + hw + 1;
        const minZ = Math.min(p[a + 2], p[a + 5]) - hw - 1, maxZ = Math.max(p[a + 2], p[a + 5]) + hw + 1;
        this.eachBin(minX, minZ, maxX, maxZ, (q) => this.deckBin[q].push(seg));
      }
    }

    step("Mendirikan 77.700 bangunan", 0.5); await pause();
    r = rd(sec("bld")); const n = (this.nb = r.u());
    this.bs = new Uint32Array(n + 1); this.bk = new Uint8Array(n); this.bl = new Uint8Array(n); this.bbox = new Float32Array(n * 4); this.btop = new Float32Array(n).fill(9999);
    const tmp = new Float32Array(1200000); let at = 0;
    for (let i = 0; i < n; i++) {
      this.bk[i] = r.u(); this.bl[i] = r.u(); const c = r.u(); r.pts(c, tmp, at * 2); this.bs[i] = at;
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (let k = at; k < at + c; k++) { const x = tmp[k * 2], z = tmp[k * 2 + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
      at += c; this.bbox.set([x0, z0, x1, z1], i * 4);
      this.bldBin[this.bin((x0 + x1) / 2, (z0 + z1) / 2)].push(i);
      this.eachBin(x0 - 1, z0 - 1, x1 + 1, z1 + 1, (b) => this.bldHit[b].push(i));
    }
    this.bs[n] = at; this.bp = tmp.slice(0, at * 2);

    step("Menanam bakau, pantai, dan lapangan golf", 0.65); await pause();
    r = rd(sec("area"));
    for (let i = 0, c = r.u(); i < c; i++) {
      const k = r.u(), np = r.u(), p = r.pts(np, new Float32Array(np * 2));
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (let q = 0; q < p.length; q += 2) { x0 = Math.min(x0, p[q]); x1 = Math.max(x1, p[q]); z0 = Math.min(z0, p[q + 1]); z1 = Math.max(z1, p[q + 1]); }
      this.areas.push({ k, p, x0, z0, x1, z1 });
      this.eachBin(x0 - 25, z0 - 25, x1 + 25, z1 + 25, (b) => this.areaBin[b].push(i));
    }
    r = rd(sec("coast"));
    for (let i = 0, c = r.u(); i < c; i++) {
      const mg = r.u(), np = r.u(), p = r.pts(np, new Float32Array(np * 2));
      this.coast.push({ m: !!mg, p }); this.binLine(p, 45, this.coastBin, i);
    }
    for (const p of this.pois) this.poiBin[this.bin(p.x, p.z)].push(p);
  }

  bin(x: number, z: number) {
    const i = Math.max(0, Math.min(NX - 1, Math.floor((x - this.X0) / CH))), j = Math.max(0, Math.min(NZ - 1, Math.floor((z - this.Z0) / CH)));
    return j * NX + i;
  }
  eachBin(x0: number, z0: number, x1: number, z1: number, f: (b: number) => void) {
    const c = (v: number, o: number, n: number) => Math.max(0, Math.min(n - 1, Math.floor((v - o) / CH)));
    const i0 = c(x0, this.X0, NX), i1 = c(x1, this.X0, NX), j0 = c(z0, this.Z0, NZ), j1 = c(z1, this.Z0, NZ);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f(j * NX + i);
  }
  private binLine(p: Float32Array, m: number, bins: number[][], id: number) {
    for (let k = 2; k < p.length; k += 2)
      this.eachBin(Math.min(p[k], p[k - 2]) - m, Math.min(p[k + 1], p[k - 1]) - m, Math.max(p[k], p[k - 2]) + m, Math.max(p[k + 1], p[k - 1]) + m, (b) => bins[b].push(id, k / 2 - 1));
  }

  /** Tinggi tanah, memakai segitiga yang sama dengan mesh */
  terrain(x: number, z: number) {
    const pt = this.patch; if (pt && x > pt.x0 && x < pt.x1 && z > pt.z0 && z < pt.z1) return pt.walk(x, z);
    const u = Math.max(0, Math.min(this.W - 1.001, (x - this.X0) / this.STEP)), v = Math.max(0, Math.min(this.H - 1.001, (z - this.Z0) / this.STEP));
    const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, k = j * this.W + i;
    const a = this.h[k], d = this.h[k + 1], b = this.h[k + this.W], c = this.h[k + this.W + 1];
    return fu + fv < 1 ? a + (d - a) * fu + (b - a) * fv : c + (b - c) * (1 - fu) + (d - c) * (1 - fv);
  }
  /** Tinggi pijakan termasuk dek jembatan / tol yang terjangkau dari ketinggian y */
  groundAt(x: number, z: number, y: number) {
    let g = this.terrain(x, z);
    for (const s of this.deckBin[this.bin(x, z)]) {
      const dx = s[3] - s[0], dz = s[5] - s[2], L2 = dx * dx + dz * dz || 1, t = ((x - s[0]) * dx + (z - s[2]) * dz) / L2;
      if (t < -0.1 || t > 1.1) continue;
      if (Math.abs((x - s[0]) * dz - (z - s[2]) * dx) / Math.sqrt(L2) > s[6] + 0.45) continue;
      const h = s[1] + (s[4] - s[1]) * Math.max(0, Math.min(1, t));
      if (h <= y + 1.3 && h > g) g = h;
    }
    return g;
  }
  inBuilding(i: number, x: number, z: number) {
    const b = this.bbox; if (x < b[i * 4] || x > b[i * 4 + 2] || z < b[i * 4 + 1] || z > b[i * 4 + 3]) return false;
    let c = false; const s = this.bs[i], e = this.bs[i + 1], p = this.bp;
    for (let a = s, q = e - 1; a < e; q = a++) if (p[a * 2 + 1] > z !== p[q * 2 + 1] > z && x < ((p[q * 2] - p[a * 2]) * (z - p[a * 2 + 1])) / (p[q * 2 + 1] - p[a * 2 + 1]) + p[a * 2]) c = !c;
    return c;
  }
  buildingAt(x: number, z: number, y: number) {
    for (const i of this.bldHit[this.bin(x, z)]) if (this.bk[i] !== 1 && this.btop[i] > y && this.inBuilding(i, x, z)) return i;
    return -1;
  }
  /** Dorong lingkaran keluar dari dinding bangunan */
  collide(pos: { x: number; z: number }, y: number, r: number) {
    let hit = false;
    for (const i of this.bldHit[this.bin(pos.x, pos.z)]) {
      const b = this.bbox, q = i * 4;
      if (this.bk[i] === 1 || pos.x < b[q] - r || pos.x > b[q + 2] + r || pos.z < b[q + 1] - r || pos.z > b[q + 3] + r || this.btop[i] < y) continue;
      const inside = this.inBuilding(i, pos.x, pos.z);
      let bd = 1e9, bx = 0, bz = 0;
      for (let a = this.bs[i], e = this.bs[i + 1], k = e - 1; a < e; k = a++) {
        const ax = this.bp[k * 2], az = this.bp[k * 2 + 1], dx = this.bp[a * 2] - ax, dz = this.bp[a * 2 + 1] - az;
        const t = Math.max(0, Math.min(1, ((pos.x - ax) * dx + (pos.z - az) * dz) / (dx * dx + dz * dz || 1)));
        const d = Math.hypot(pos.x - ax - dx * t, pos.z - az - dz * t);
        if (d < bd) { bd = d; bx = ax + dx * t; bz = az + dz * t; }
      }
      if (!inside && bd >= r) continue;
      hit = true;
      const nx = (pos.x - bx) / (bd || 1), nz = (pos.z - bz) / (bd || 1), s = inside ? -1 : 1;
      pos.x = bx + nx * s * r; pos.z = bz + nz * s * r;
    }
    return hit;
  }
  /** Jalan terdekat dalam chunk sekitar */
  nearestRoad(x: number, z: number, max = 60, drive = false) {
    let best = max, out: { r: number; s: number; x: number; z: number; d: number; yaw: number } | null = null;
    this.eachBin(x - max, z - max, x + max, z + max, (b) => {
      const l = this.roadBin[b];
      for (let k = 0; k < l.length; k += 2) {
        const ro = this.roads[l[k]]; if (drive && (ro.c === 10 || ro.c === 11 || ro.c === 9)) continue;
        const o = l[k + 1] * 2, ax = ro.p[o], az = ro.p[o + 1], dx = ro.p[o + 2] - ax, dz = ro.p[o + 3] - az;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
        const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
        if (d < best) { best = d; out = { r: l[k], s: l[k + 1], x: ax + dx * t, z: az + dz * t, d, yaw: Math.atan2(dx, dz) }; }
      }
    });
    return out as { r: number; s: number; x: number; z: number; d: number; yaw: number } | null;
  }
  village(x: number, z: number) {
    for (const a of this.adm) {
      if (a.l !== 7) continue;
      let c = false; const p = a.p;
      for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) c = !c;
      if (c) return a.n;
    }
    return "";
  }

  // ---------- navigasi ----------
  private nodeXZ: number[] = [];
  private nodeAdj: number[][] = []; // [road, idx, ...]
  buildGraph() {
    if (this.nodeXZ.length) return;
    const map = new Map<number, number>();
    this.roads.forEach((r, ri) => {
      if (r.c === 10 || r.c === 11) return;
      const n = r.p.length / 2; r.ids = new Int32Array(n);
      for (let i = 0; i < n; i++) {
        const x = r.p[i * 2], z = r.p[i * 2 + 1], k = (x * 4 + 80000) * 200000 + (z * 4 + 80000);
        let id = map.get(k); if (id === undefined) { id = this.nodeAdj.length; map.set(k, id); this.nodeXZ.push(x, z); this.nodeAdj.push([]); }
        r.ids[i] = id; this.nodeAdj[id].push(ri, i);
      }
    });
  }
  links(id: number) { return this.nodeAdj[id]; }
  route(ax: number, az: number, bx: number, bz: number): Float32Array | null {
    this.buildGraph();
    const A = this.nearestRoad(ax, az, 400, true), B = this.nearestRoad(bx, bz, 400, true); if (!A || !B) return null;
    const pick = (q: { r: number; s: number; x: number; z: number }) => this.roads[q.r].ids![q.s + (Math.hypot(this.roads[q.r].p[q.s * 2] - q.x, this.roads[q.r].p[q.s * 2 + 1] - q.z) < Math.hypot(this.roads[q.r].p[q.s * 2 + 2] - q.x, this.roads[q.r].p[q.s * 2 + 3] - q.z) ? 0 : 1)];
    const s = pick(A), t = pick(B), N = this.nodeAdj.length, g = new Float32Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1);
    const hq: [number, number][] = [], X = this.nodeXZ, hx = X[t * 2], hz = X[t * 2 + 1];
    const est = (n: number) => Math.hypot(X[n * 2] - hx, X[n * 2 + 1] - hz) / 22;
    const push = (f: number, n: number) => { let i = hq.push([f, n]) - 1; while (i) { const p = (i - 1) >> 1; if (hq[p][0] <= hq[i][0]) break; [hq[p], hq[i]] = [hq[i], hq[p]]; i = p; } };
    const pop = () => { const o = hq[0], l = hq.pop()!; if (hq.length) { hq[0] = l; let i = 0; for (;;) { let m = i; const a = i * 2 + 1; if (a < hq.length && hq[a][0] < hq[m][0]) m = a; if (a + 1 < hq.length && hq[a + 1][0] < hq[m][0]) m = a + 1; if (m === i) break; [hq[m], hq[i]] = [hq[i], hq[m]]; i = m; } } return o; };
    g[s] = 0; push(est(s), s);
    while (hq.length) {
      const [f, n] = pop(); if (n === t) break; if (f > g[n] + est(n) + 0.01) continue;
      const l = this.nodeAdj[n];
      for (let k = 0; k < l.length; k += 2) {
        const r = this.roads[l[k]], i = l[k + 1];
        for (const d of r.ow ? [1] : [1, -1]) {
          const j = i + d; if (j < 0 || j >= r.ids!.length) continue;
          const m = r.ids![j], c = g[n] + Math.hypot(X[m * 2] - X[n * 2], X[m * 2 + 1] - X[n * 2 + 1]) / SPEED[r.c];
          if (c < g[m]) { g[m] = c; prev[m] = n; push(c + est(m), m); }
        }
      }
    }
    if (g[t] === Infinity) return null;
    const out: number[] = []; for (let n = t; n >= 0; n = prev[n]) out.push(X[n * 2 + 1], X[n * 2]);
    out.reverse(); return new Float32Array([...out, bx, bz]);
  }
}
