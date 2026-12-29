// Mengemas data mentah OpenStreetMap + ubin elevasi Terrarium menjadi src/data/world.txt
// Pemakaian: node scripts/build-world.mjs /tmp/osm
import fs from "node:fs";
import zlib from "node:zlib";
import { PNG } from "pngjs";

const DIR = process.argv[2] || "/tmp/osm";
const load = (n) => JSON.parse(fs.readFileSync(`${DIR}/${n}.json`, "utf8")).elements;
const LON0 = 115.16, LAT0 = -8.7955, MX = 110020, MZ = 110600;
const X0 = -9360, Z0 = -6720, STEP = 20, W = 937, H = 673;
const Q = 4; // presisi 0,25 m
const X = (lon) => (lon - LON0) * MX;
const Z = (lat) => (LAT0 - lat) * MZ;
const pts = (g) => g.map((p) => [Math.round(X(p.lon) * Q), Math.round(Z(p.lat) * Q)]);

class Out {
  constructor() { this.a = []; this.px = 0; this.pz = 0; }
  u(v) { v = Math.max(0, Math.round(v)); while (v > 127) { this.a.push((v & 127) | 128); v = Math.floor(v / 128); } this.a.push(v); }
  s(v) { v = Math.round(v); this.u(v < 0 ? -v * 2 - 1 : v * 2); }
  p([x, z]) { this.s(x - this.px); this.s(z - this.pz); this.px = x; this.pz = z; }
}
function stitch(rel) {
  const ways = rel.members.filter((m) => m.type === "way" && m.role !== "inner" && m.geometry).map((m) => pts(m.geometry));
  const rings = [];
  while (ways.length) {
    let r = ways.pop(), go = true;
    while (go) {
      go = false;
      for (let i = 0; i < ways.length; i++) {
        const w = ways[i], e = r[r.length - 1], eq = (a, b) => a[0] === b[0] && a[1] === b[1];
        if (eq(w[0], e)) r = r.concat(w.slice(1));
        else if (eq(w[w.length - 1], e)) r = r.concat([...w].reverse().slice(1));
        else continue;
        ways.splice(i, 1); go = true; break;
      }
    }
    if (r.length > 3) rings.push(r);
  }
  return rings;
}
const inPoly = (x, z, p) => {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  return c;
};

// ---------- garis pantai → jarak bertanda ----------
const coastWays = load("coast").map((e) => pts(e.geometry));
const isMangrove = (x, z) => {
  const lon = x / Q / MX + LON0, lat = LAT0 - z / Q / MZ;
  return lon > 115.1735 && lon < 115.2185 && lat > -8.786 && !(lon > 115.206 && lat > -8.76);
};
const BIN = 200, bins = new Map(), key = (a, b) => a * 10000 + b;
for (const w of coastWays)
  for (let i = 1; i < w.length; i++) {
    const [ax, az] = w[i - 1].map((v) => v / Q), [bx, bz] = w[i].map((v) => v / Q);
    const L = Math.hypot(bx - ax, bz - az); if (!L) continue;
    const seg = [ax, az, bx, bz], seen = new Set();
    for (let t = 0; t <= L; t += 40) { const f = Math.min(1, t / L); seen.add(key(Math.floor((ax + (bx - ax) * f) / BIN) + 500, Math.floor((az + (bz - az) * f) / BIN) + 500)); }
    seen.add(key(Math.floor(bx / BIN) + 500, Math.floor(bz / BIN) + 500));
    for (const k of seen) { if (!bins.has(k)) bins.set(k, []); bins.get(k).push(seg); }
  }
function signedDist(x, z) { // + darat, − laut (daratan ada di kiri arah way)
  const cx = Math.floor(x / BIN) + 500, cz = Math.floor(z / BIN) + 500;
  let best = 1e9, sgn = 0, perp = 0;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++)
    for (const [ax, az, bx, bz] of bins.get(key(cx + i, cz + j)) || []) {
      const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
      const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
      // sumbu z ke selatan: kiri arah gerak = cross < 0
      const cr = (dx * (z - az) - dz * (x - ax)) / Math.sqrt(L2);
      if (d < best - 0.01 || (d < best + 0.01 && Math.abs(cr) > perp)) { best = Math.min(d, best); sgn = cr < 0 ? 1 : -1; perp = Math.abs(cr); }
    }
  return best > 200 ? null : best * sgn;
}
const sd = new Float32Array(W * H).fill(NaN);
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const v = signedDist(X0 + i * STEP, Z0 + j * STEP); if (v !== null) sd[j * W + i] = v; }
for (let pass = 0, ch = true; ch && pass < 2000; pass++) {
  ch = false;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i; if (!Number.isNaN(sd[k])) continue;
    for (const n of [i ? k - 1 : -1, i < W - 1 ? k + 1 : -1, j ? k - W : -1, j < H - 1 ? k + W : -1])
      if (n >= 0 && !Number.isNaN(sd[n])) { sd[k] = Math.sign(sd[n]) * Math.max(200, Math.min(400, Math.abs(sd[n]) + STEP)); ch = true; break; }
  }
}

// ---------- elevasi ----------
const ZT = 14, N = 2 ** ZT, tiles = new Map();
function px(gx, gy) {
  const tx = Math.floor(gx / 256), ty = Math.floor(gy / 256), k = `${tx}_${ty}`;
  if (!tiles.has(k)) { const f = `${DIR}/t_${k}.png`; tiles.set(k, fs.existsSync(f) ? PNG.sync.read(fs.readFileSync(f)) : null); }
  const t = tiles.get(k); if (!t) return 0;
  const o = ((gy - ty * 256) * 256 + (gx - tx * 256)) * 4;
  return t.data[o] * 256 + t.data[o + 1] + t.data[o + 2] / 256 - 32768;
}
function dem(x, z) {
  const lon = x / MX + LON0, lat = ((LAT0 - z / MZ) * Math.PI) / 180;
  const gx = ((lon + 180) / 360) * N * 256 - 0.5, gy = ((1 - Math.asinh(Math.tan(lat)) / Math.PI) / 2) * N * 256 - 0.5;
  const a = Math.floor(gx), b = Math.floor(gy), u = gx - a, v = gy - b;
  return (px(a, b) * (1 - u) + px(a + 1, b) * u) * (1 - v) + (px(a, b + 1) * (1 - u) + px(a + 1, b + 1) * u) * v;
}
let hgt = new Float32Array(W * H);
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) hgt[j * W + i] = Math.max(0, dem(X0 + i * STEP, Z0 + j * STEP));
const blur = (src, r) => {
  const out = new Float32Array(src.length);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    let s = 0, w = 0; const land = sd[j * W + i] > 0;
    for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) {
      const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= W || y >= H) continue;
      if (land !== sd[y * W + x] > 0) continue;
      const g = Math.exp(-(a * a + b * b) / (r * r * 0.7)); s += src[y * W + x] * g; w += g;
    }
    out[j * W + i] = s / w;
  }
  return out;
};
const b1 = blur(hgt, 1), b3 = blur(hgt, 4);
for (let k = 0; k < W * H; k++) { // haluskan derau radar di dataran, pertahankan tebing
  const t = Math.max(0, Math.min(1, (Math.abs(b1[k] - b3[k]) - 3) / 5));
  hgt[k] = b3[k] * (1 - t) + b1[k] * t;
}
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
  const k = j * W + i, s = sd[k];
  if (s > 0) hgt[k] = Math.max(Math.min(2.2, 0.25 + s * 0.05), hgt[k]);
  else hgt[k] = -Math.min(14, 0.25 - s * 0.035);
}
// tebing batu kapur: radar 30 m melandaikan bibir tebing, tegakkan lagi kecuali ada pantai
const beachPts = [];
for (const e of [...load("area"), ...load("rel").flatMap((r) => (r.members || []).map((m) => ({ tags: r.tags, geometry: m.geometry })))])
  if (e.geometry && (e.tags.natural === "beach" || e.tags.natural === "sand")) for (const p of e.geometry) beachPts.push([X(p.lon), Z(p.lat)]);
{
  const src = hgt.slice();
  for (let j = 3; j < H - 3; j++) for (let i = 3; i < W - 3; i++) {
    const k = j * W + i, s = sd[k]; if (s < 4 || s > 50) continue;
    let m = 0; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) m = Math.max(m, src[k + b * W + a]);
    if (m < 22) continue;
    const x = X0 + i * STEP, z = Z0 + j * STEP;
    if (beachPts.some((p) => Math.abs(p[0] - x) < 55 && Math.abs(p[1] - z) < 55)) continue;
    hgt[k] = Math.max(hgt[k], m * 0.86);
  }
}
const ground = (x, z) => {
  const u = Math.max(0, Math.min(W - 1.001, (x - X0) / STEP)), v = Math.max(0, Math.min(H - 1.001, (z - Z0) / STEP));
  const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * W + i;
  return (hgt[k] * (1 - a) + hgt[k + 1] * a) * (1 - b) + (hgt[k + W] * (1 - a) + hgt[k + W + 1] * a) * b;
};
const lo = new Uint8Array(W * H), hi = new Uint8Array(W * H);
for (let j = 0; j < H; j++) for (let i = 0, p = 0; i < W; i++) {
  const v = Math.round(hgt[j * W + i] * 10), d = (v - p + 65536) & 65535; p = v; lo[j * W + i] = d & 255; hi[j * W + i] = d >> 8;
}

// ---------- jalan ----------
const CLS = { motorway: 0, trunk: 1, primary: 2, secondary: 3, tertiary: 4, unclassified: 5, residential: 6, living_street: 7, service: 8, track: 9, footway: 10, path: 10, pedestrian: 10, cycleway: 10, bridleway: 10, steps: 11, motorway_link: 12, trunk_link: 12, secondary_link: 12, tertiary_link: 12 };
const names = [""], nameIdx = new Map([["", 0]]);
const roads = [];
for (const e of load("roads")) {
  const t = e.tags, c = CLS[t.highway]; if (c === undefined || t.area === "yes") continue;
  const n = t.name || (c === 0 ? "Jalan Tol Bali Mandara" : "");
  if (!nameIdx.has(n)) { nameIdx.set(n, names.length); names.push(n); }
  const P = pts(e.geometry);
  const ow = t.oneway === "yes" || c === 0 ? 1 : t.oneway === "-1" ? 2 : 0;
  if (ow === 2) P.reverse();
  const overSea = P.filter((p) => ground(p[0] / Q, p[1] / Q) < 0.15).length >= 1;
  const bridge = (t.bridge && t.bridge !== "no") || overSea;
  roads.push({ c, ow: ow ? 1 : 0, bridge, layer: +(t.layer || 0), n: nameIdx.get(n), lanes: Math.min(6, +t.lanes || 0), P });
}
// ketinggian dek jembatan: naik maksimal 5% dari titik darat
const deck = new Map(), nk = (p) => p[0] + "," + p[1], anchors = new Set();
for (const r of roads) if (!r.bridge) for (const p of r.P) anchors.add(nk(p));
for (const r of roads) if (r.bridge) {
  const D = [r.P[0]];
  for (let i = 1; i < r.P.length; i++) {
    const a = r.P[i - 1], b = r.P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]) / Q, n = Math.max(1, Math.ceil(L / 18));
    for (let k = 1; k <= n; k++) D.push(k === n ? b : [Math.round(a[0] + ((b[0] - a[0]) * k) / n), Math.round(a[1] + ((b[1] - a[1]) * k) / n)]);
  }
  r.D = D;
  const small = r.c >= 8 && r.c < 12;
  D.forEach((p, i) => {
    const k = nk(p); if (!deck.has(k)) deck.set(k, { x: p[0] / Q, z: p[1] / Q, y: 1e9, e: [], tgt: -1e9 });
    const d = deck.get(k), g = ground(d.x, d.z);
    d.tgt = Math.max(d.tgt, Math.max(g, 0) + (small ? 1.6 : 5.6) + Math.max(0, r.layer - 1) * 5);
    if (i) { const q = nk(D[i - 1]), o = deck.get(q), L = Math.hypot(o.x - d.x, o.z - d.z); d.e.push([q, L]); o.e.push([k, L]); }
  });
}
const queue = [];
for (const [k, d] of deck) if (anchors.has(k)) { d.y = Math.max(ground(d.x, d.z), 0.8) + 0.05; d.tgt = Math.min(d.tgt, d.y); queue.push(k); }
while (queue.length) {
  const k = queue.shift(), d = deck.get(k);
  for (const [q, L] of d.e) { const o = deck.get(q), y = Math.min(o.tgt, d.y + L * 0.05); if (y < o.y - 0.02 && !anchors.has(q)) { o.y = y; queue.push(q); } }
}
for (const [, d] of deck) d.y = Math.max(Math.min(d.y, d.tgt), ground(d.x, d.z) + 0.15);
const ro = new Out();
ro.u(roads.length);
for (const r of roads) { ro.u(r.c); ro.u(r.ow | (r.bridge ? 2 : 0)); ro.u(r.lanes); ro.u(r.n); ro.u(r.P.length); r.P.forEach((p) => ro.p(p)); }
const br = roads.map((r, i) => [r, i]).filter(([r]) => r.D), dk = new Out();
dk.u(br.length);
for (const [r, i] of br) { dk.u(i); dk.u(r.D.length); for (const p of r.D) { dk.p(p); dk.s(deck.get(nk(p)).y * 10); } }

// ---------- bangunan ----------
const relE = load("rel"), bo = new Out(), BK = (t) => ({ roof: 1, carport: 1, hotel: 2, apartments: 2, school: 3, university: 3, hospital: 3, commercial: 4, retail: 4, industrial: 4, warehouse: 4, transportation: 4 })[t] || 0;
const B = [];
const addB = (P, t) => {
  if (P[0][0] === P[P.length - 1][0] && P[0][1] === P[P.length - 1][1]) P = P.slice(0, -1);
  if (P.length < 3) return;
  let ar = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) ar += P[j][0] * P[i][1] - P[i][0] * P[j][1];
  if (ar < 0) P.reverse();
  if (Math.abs(ar) / 2 / Q / Q < 5) return;
  if (/^Garuda Wisnu Kencana$/.test(t.name || "")) return;
  const gwk = P.every((p) => Math.hypot(p[0] / Q - 732, p[1] / Q - 2064) < 90) && t.height === "46"; // alas patung GWK
  if (P.some((p) => p[0] / Q < X0 + 20 || p[0] / Q > -X0 - 20 || p[1] / Q < Z0 + 20 || p[1] / Q > -Z0 - 20)) return;
  B.push([gwk ? 5 : BK(t.building), +t["building:levels"] || (t.height ? Math.round(parseFloat(t.height) / 3.4) : 0), P]);
};
for (const e of load("bld")) addB(pts(e.geometry), e.tags);
for (const e of relE) if (e.tags.building) for (const r of stitch(e)) addB(r, e.tags);
bo.u(B.length);
for (const [k, l, P] of B) { bo.u(k); bo.u(l); bo.u(P.length); P.forEach((p) => bo.p(p)); }

// ---------- area ----------
const AK = (t) => {
  if (t.natural === "beach" || t.natural === "sand" || t.golf === "bunker") return 1;
  if (t.natural === "wetland") return 3;
  if (t.natural === "wood" || t.landuse === "forest" || t.landuse === "orchard") return 2;
  if (t.natural === "scrub") return 4;
  if (t.leisure === "swimming_pool") return 5;
  if (t.natural === "water" || t.golf === "water_hazard") return 6;
  if (t.golf === "fairway" || t.golf === "green" || t.golf === "tee" || t.golf === "driving_range") return 7;
  if (t.leisure === "golf_course") return 8;
  if (t.landuse === "grass" || t.landuse === "greenery" || t.leisure === "park" || t.landuse === "meadow" || t.natural === "grassland" || t.landuse === "farmland") return 9;
  if (t.leisure === "pitch" || t.leisure === "stadium") return 10;
  if (t.aeroway === "apron" || t.aeroway === "runway") return 11;
  if (t.landuse === "construction" || t.landuse === "quarry" || t.landuse === "brownfield") return 12;
  if (t.landuse === "residential") return 13;
  if (["commercial", "retail", "industrial", "religious"].includes(t.landuse)) return 14;
  return 0;
};
const A = [];
let runway = null;
for (const e of load("area")) {
  const P = pts(e.geometry);
  if (e.tags.aeroway === "runway") runway = [P[0], P[P.length - 1]].map((p) => p.map((v) => v / Q));
  if (e.tags.aeroway === "taxiway" || (e.tags.aeroway === "runway" && nk(P[0]) !== nk(P[P.length - 1]))) { A.push([e.tags.aeroway === "runway" ? 16 : 15, P]); continue; }
  const k = AK(e.tags); if (k && P.length > 3) A.push([k, P]);
}
for (const e of relE) if (!e.tags.building) { const k = AK(e.tags); if (k) for (const r of stitch(e)) A.push([k, r]); }
const area = (P) => { let a = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) a += P[j][0] * P[i][1] - P[i][0] * P[j][1]; return Math.abs(a); };
const ord = { 13: 0, 14: 0, 8: 1, 9: 2, 2: 2, 4: 2, 3: 2, 12: 2, 1: 3, 7: 4, 11: 5, 15: 6, 16: 6, 10: 6, 6: 7, 5: 8 };
A.sort((a, b) => ord[a[0]] - ord[b[0]] || area(b[1]) - area(a[1]));
const ao = new Out(); ao.u(A.length);
for (const [k, P] of A) { ao.u(k); ao.u(P.length); P.forEach((p) => ao.p(p)); }
const co = new Out(), CW = [];
for (const w of coastWays) { let cur = [w[0]], f = isMangrove(...w[0]); for (let i = 1; i < w.length; i++) { cur.push(w[i]); const g = isMangrove(...w[i]); if (g !== f || i === w.length - 1) { CW.push([f, cur]); cur = [w[i]]; f = g; } } }
co.u(CW.length);
for (const [f, P] of CW) { co.u(f ? 1 : 0); co.u(P.length); P.forEach((p) => co.p(p)); }

// ---------- POI & kelurahan ----------
const poi = [], seen = new Set();
for (const e of load("poi")) {
  const t = e.tags || {}, n = t.name; if (!n || t.place || n.length > 46) continue;
  const la = e.lat ?? e.center?.lat, lo = e.lon ?? e.center?.lon; if (la === undefined) continue;
  let k = "";
  if (t.amenity === "restaurant" || t.amenity === "marketplace") k = "r";
  else if (t.amenity === "place_of_worship") k = t.religion === "hindu" ? "p" : "w";
  else if (["hotel", "guest_house", "hostel", "resort", "apartment", "chalet", "motel"].includes(t.tourism)) k = "h";
  else if (t.shop) k = "s";
  else if (t.amenity === "fuel") k = "f";
  else if (["school", "university", "hospital", "clinic", "police", "theatre"].includes(t.amenity)) k = "u";
  else if (["attraction", "viewpoint", "museum", "theme_park"].includes(t.tourism) || t.natural === "beach") k = "a";
  if (!k) continue;
  const x = Math.round(X(lo)), z = Math.round(Z(la)), kk = n + Math.round(x / 100) + Math.round(z / 100); if (seen.has(kk)) continue; seen.add(kk);
  poi.push([n, k, x, z]);
}
const adm = [];
for (const e of load("adm")) {
  const inKs = ["Benoa", "Tanjung Benoa", "Ungasan", "Pecatu", "Kutuh", "Jimbaran", "Kedonganan", "Tuban", "Kuta", "Serangan", "Pedungan", "Pemogan"];
  if (e.tags.admin_level === "6" && e.tags.name !== "Kuta Selatan") continue;
  if (e.tags.admin_level === "7" && !inKs.includes(e.tags.name)) continue;
  for (const r of stitch(e)) { const s = r.map((p) => p.map((v) => Math.round(v / Q))); adm.push([e.tags.name, +e.tags.admin_level, s.filter((_, i) => i % 2 === 0 || i === s.length - 1).flat()]); }
}
const secs = { hlo: lo, hhi: hi, roads: ro.a, decks: dk.a, bld: bo.a, area: ao.a, coast: co.a };
const meta = { W, H, X0, Z0, STEP, names, poi, adm, runway, sec: {} };
let off = 0; for (const k in secs) { meta.sec[k] = [off, secs[k].length]; off += secs[k].length; }
const js = Buffer.from(JSON.stringify(meta)), head = Buffer.alloc(4); head.writeUInt32LE(js.length);
const raw = Buffer.concat([head, js, ...Object.values(secs).map((s) => Buffer.from(s))]);
fs.mkdirSync("src/data", { recursive: true });
fs.writeFileSync("src/data/world.txt", zlib.gzipSync(raw, { level: 9 }).toString("base64"));
console.log({ raw: raw.length, b64: fs.statSync("src/data/world.txt").size, roads: roads.length, bridges: br.length, bld: B.length, areas: A.length, poi: poi.length, adm: adm.map((a) => a[0] + a[1] + ":" + a[2].length), runway, sec: meta.sec });
for (const [n, la, lo] of [["Uluwatu", -8.82939, 115.08441], ["GWK", -8.81416, 115.16665], ["Pandawa", -8.84586, 115.18417], ["Unud", -8.79822, 115.17239], ["Kedonganan", -8.757, 115.16835], ["Laut barat", -8.78, 115.1], ["Teluk", -8.76, 115.2], ["TBenoa", -8.76, 115.22], ["Airport", -8.7475, 115.17]]) console.log(n, Math.round(X(lo)), Math.round(Z(la)), ground(X(lo), Z(la)).toFixed(1));
// pratinjau
const im = new PNG({ width: W, height: H }); for (let k = 0; k < W * H; k++) { const h = hgt[k]; im.data.set(h < 0 ? [40, 90 + h * 4, 200, 255] : [Math.min(255, 60 + h), 120 + h / 2, 60, 255], k * 4); } fs.writeFileSync("/tmp/hm.png", PNG.sync.write(im));
