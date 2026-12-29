import * as THREE from "three";
import { bake, box, cyl, part } from "./geo";

export interface TollGateDef {
  id: string;
  name: string;
  subtitle: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** Total span of canopy across all parallel decks (m). */
  width: number;
  /** Local X offsets for booth islands between lanes (0 = gate center). */
  booths: { x: number; motoSide?: boolean }[];
  /** Local X offsets for each open lane (to draw lane LED arrows / signs). */
  lanes: { x: number; moto?: boolean }[];
  /** Barrier arm definitions: anchor on booth + reach direction (+1 or -1 X). */
  arms: { x: number; z: number; len: number; dir: 1 | -1; moto?: boolean }[];
}

export interface TollGantryDef {
  id: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  width: number;
  title: string;
  sub: string;
  motoRight?: boolean;
}

export interface TollGateInstance {
  def: TollGateDef;
  group: THREE.Group;
  arms: THREE.Group[];
  lift: number;
  prevLocalZ: number | null;
  cooldown: number;
}

export const TOLL_TARIF_MOBIL = 14000;
export const TOLL_TARIF_MOTOR = 5500;

/**
 * Exact Gerbang Tol Bali Mandara placements derived from OSM c=0 deck cross-sections:
 * - Nusa Dua z=-1080: decks at x=5826.31 (moto), 5835.50 (car), 5845.00 (car), 5852.80 (outer)
 * - Ngurah Rai x=3250: decks at z=-5690.7 (moto), -5682.7 (car), -5671.9 (car), -5663.9 (moto)
 * - Benoa x=4500: decks at z=-6495.3 (car), -6505.7 (car)
 */
export const TOLL_GATES: TollGateDef[] = [
  {
    id: "nusa-dua",
    name: "GERBANG TOL NUSA DUA",
    subtitle: "BALI MANDARA · e-TOLL ONLY",
    x: 5839.8,
    y: 5.6,
    z: -1080,
    yaw: 0.0,
    width: 37.8,
    booths: [
      { x: -17.5, motoSide: true },
      { x: -8.9, motoSide: true },
      { x: 0.45 },
      { x: 9.1, motoSide: true },
      { x: 17.2, motoSide: true },
    ],
    lanes: [
      { x: -13.4, moto: true },
      { x: -4.3 },
      { x: 5.2 },
      { x: 13.1, moto: true },
    ],
    arms: [
      { x: -9.55, z: -0.9, len: 5.4, dir: -1, moto: true },
      { x: -0.25, z: -0.9, len: 6.4, dir: -1 },
      { x: 1.15, z: 0.9, len: 6.4, dir: 1 },
      { x: 9.75, z: 0.9, len: 5.4, dir: 1, moto: true },
    ],
  },
  {
    id: "ngurah-rai",
    name: "GERBANG TOL NGURAH RAI",
    subtitle: "BALI MANDARA · e-TOLL ONLY",
    x: 3250,
    y: 5.6,
    z: -5677.3,
    yaw: 1.64,
    width: 37.6,
    booths: [
      { x: -17.4, motoSide: true },
      { x: -9.35, motoSide: true },
      { x: 0.0 },
      { x: 9.35, motoSide: true },
      { x: 17.3, motoSide: true },
    ],
    lanes: [
      { x: -13.3, moto: true },
      { x: -5.3 },
      { x: 5.3 },
      { x: 13.3, moto: true },
    ],
    arms: [
      { x: -9.95, z: -0.9, len: 5.4, dir: -1, moto: true },
      { x: -0.7, z: -0.9, len: 6.4, dir: -1 },
      { x: 0.7, z: 0.9, len: 6.4, dir: 1 },
      { x: 9.95, z: 0.9, len: 5.4, dir: 1, moto: true },
    ],
  },
  {
    id: "benoa",
    name: "GERBANG TOL BENOA",
    subtitle: "BALI MANDARA · e-TOLL ONLY",
    x: 4500,
    y: 10.6,
    z: -6500.5,
    yaw: 1.84,
    width: 20.6,
    booths: [
      { x: -9.7 },
      { x: 0.0 },
      { x: 9.7 },
    ],
    lanes: [
      { x: -4.95 },
      { x: 4.95 },
    ],
    arms: [
      { x: -0.7, z: -0.9, len: 6.4, dir: -1 },
      { x: 0.7, z: 0.9, len: 6.4, dir: 1 },
    ],
  },
];

export const TOLL_GANTRIES: TollGantryDef[] = [
  {
    id: "gantry-nd",
    x: 5266,
    y: 5.55,
    z: -2000,
    yaw: -2.296,
    width: 34,
    title: "↑ NGURAH RAI · BENOA",
    sub: "JALAN TOL BALI MANDARA  ·  2.5 KM",
    motoRight: true,
  },
  {
    id: "gantry-mid",
    x: 4224,
    y: 5.6,
    z: -3000,
    yaw: -2.505,
    width: 34,
    title: "← BANDARA   |   BENOA ↑",
    sub: "BATAS KECEPATAN: MOBIL 80 · MOTOR 40 KM/J",
    motoRight: true,
  },
  {
    id: "gantry-nr",
    x: 3868,
    y: 5.6,
    z: -4000,
    yaw: -3.077,
    width: 33,
    title: "↖ NGURAH RAI   ↗ BENOA",
    sub: "SIAPKAN KARTU e-TOLL · KHUSUS RODA 2 DI KIRI",
    motoRight: false,
  },
];

/** Pure helper: smooth barrier arm lift (0 = closed, 1 = open) based on distance to gate center. */
export function computeTollBarrierLift(dist: number): number {
  if (dist <= 22) return 1;
  if (dist >= 36) return 0;
  return 1 - (dist - 22) / 14;
}

/** Pure helper: detects crossing the toll gate centerline within its roadway span. */
export function isTollCrossing(prevLocalZ: number | null, currLocalZ: number, localX: number, halfWidth: number): boolean {
  if (prevLocalZ === null) return false;
  if (Math.abs(localX) > halfWidth) return false;
  return (prevLocalZ < 0 && currLocalZ >= 0) || (prevLocalZ > 0 && currLocalZ <= 0);
}

/** Transforms world (x, z) into toll-gate local coordinates (lx across road, lz along road). */
export function toGateLocal(gate: Pick<TollGateDef, "x" | "z" | "yaw">, x: number, z: number): [number, number] {
  const dx = x - gate.x;
  const dz = z - gate.z;
  const c = Math.cos(gate.yaw);
  const s = Math.sin(gate.yaw);
  return [dx * c - dz * s, dx * s + dz * c];
}

/** Pure helper: returns true when (x, y, z) lies inside any Gerbang Tol plaza footprint (used to suppress inner Jersey barriers). */
export function isInsideTollPlaza(x: number, y: number, z: number, padZ = 15, padX = 2): boolean {
  for (const g of TOLL_GATES) {
    if (Math.abs(y - g.y) > 2.2) continue;
    const [lx, lz] = toGateLocal(g, x, z);
    if (Math.abs(lx) <= g.width * 0.5 + padX && Math.abs(lz) <= padZ) return true;
  }
  return false;
}

/** Registers solid drivable plaza apron decks in World.deckBin beneath all 3 Gerbang Tol canopies. */
export function registerTollPlazaDecks(
  eachBin: (x0: number, z0: number, x1: number, z1: number, f: (b: number) => void) => void,
  deckBin: number[][][],
) {
  for (const g of TOLL_GATES) {
    const c = Math.cos(g.yaw), s = Math.sin(g.yaw);
    const halfZ = 16;
    const ax = g.x - s * halfZ, az = g.z - c * halfZ;
    const bx = g.x + s * halfZ, bz = g.z + c * halfZ;
    const hw = g.width * 0.5 + 0.6;
    const seg = [ax, g.y, az, bx, g.y, bz, hw];
    const minX = Math.min(ax, bx) - hw - 4;
    const maxX = Math.max(ax, bx) + hw + 4;
    const minZ = Math.min(az, bz) - hw - 4;
    const maxZ = Math.max(az, bz) + hw + 4;
    eachBin(minX, minZ, maxX, maxZ, (b) => deckBin[b].push(seg));
  }
}

function makeSignTex(title: string, subtitle: string, bg: string, border: string, accent: string, w = 1024, h = 192): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = border;
  g.lineWidth = 10;
  g.strokeRect(8, 8, w - 16, h - 16);
  // top accent wave bar
  g.fillStyle = accent;
  g.fillRect(14, 14, w - 28, 18);
  g.fillStyle = "#ffffff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = `800 ${Math.round(h * 0.34)}px system-ui, -apple-system, sans-serif`;
  g.fillText(title, w / 2, h * 0.47);
  g.fillStyle = "#fde68a";
  g.font = `700 ${Math.round(h * 0.19)}px system-ui, -apple-system, sans-serif`;
  g.fillText(subtitle, w / 2, h * 0.78);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function makeLaneBadgeTex(moto: boolean): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = moto ? "#0f6e9a" : "#15803d";
  g.fillRect(0, 0, 256, 128);
  g.strokeStyle = "#ffffff";
  g.lineWidth = 8;
  g.strokeRect(6, 6, 244, 116);
  g.fillStyle = "#ffffff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "800 32px system-ui, sans-serif";
  g.fillText(moto ? "MOTOR" : "e-TOLL", 128, 42);
  g.fillStyle = moto ? "#bae6fd" : "#bbf7d0";
  g.font = "800 44px system-ui, sans-serif";
  g.fillText(moto ? "↓" : "↓", 128, 92);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Builds an iconic Bali Mandara curved-wave Toll Plaza (`Gerbang Tol`) with booths, islands, signage & animated barrier arms. */
export function buildTollPlaza(def: TollGateDef): TollGateInstance {
  const group = new THREE.Group();
  group.position.set(def.x, def.y, def.z);
  group.rotation.y = def.yaw;

  const parts: THREE.BufferGeometry[] = [];
  const A = (g: THREE.BufferGeometry, c: string, pos: [number, number, number], rot?: [number, number, number]) => parts.push(part(g, c, pos, rot));

  const W = def.width;
  const WHITE = "#f2f0ea";
  const BLUE = "#0e5a8a";
  const SKY = "#2785bd";
  const GOLD = "#d8a934";
  const DARK = "#2a3038";
  const CONC = "#c8c2b6";

  // 0) Continuous solid Toll Plaza asphalt deck slab (bridges all parallel decks with ZERO sea gap!)
  const plazaLen = 30;
  A(box(W + 0.6, 1.45, plazaLen), "#3f434a", [0, -0.71, 0]);
  A(box(W + 0.9, 0.35, plazaLen), CONC, [0, -1.25, 0]);
  // Outer concrete guard curbs along both outer edges of the plaza deck
  for (const s of [-1, 1]) {
    A(box(0.55, 0.95, plazaLen), "#d6d1c6", [s * (W * 0.5 + 0.15), 0.48, 0]);
    A(box(0.62, 0.12, plazaLen), "#e6be36", [s * (W * 0.5 + 0.15), 0.98, 0]);
  }
  // Crisp painted stop bars / lane guide stripes on plaza asphalt
  for (const l of def.lanes) {
    A(box(l.moto ? 3.0 : 4.2, 0.04, 0.45), "#f2eee2", [l.x, 0.03, 5.2]);
    A(box(l.moto ? 3.0 : 4.2, 0.04, 0.45), "#f2eee2", [l.x, 0.03, -5.2]);
    if (l.moto) {
      A(box(0.18, 0.04, plazaLen - 2), "#2ca4c4", [l.x - 1.9, 0.03, 0]);
      A(box(0.18, 0.04, plazaLen - 2), "#2ca4c4", [l.x + 1.9, 0.03, 0]);
    }
  }

  // 1) Booth islands + glass loket tiket masuk cabins + e-Toll readers (slimmer islands leaving wide lanes!)
  for (const b of def.booths) {
    const isOuter = Math.abs(b.x) > W * 0.41;
    const iw = b.motoSide ? 0.95 : 1.15;
    // Raised concrete nose island running along road Z
    A(box(iw, 0.3, 9.2), CONC, [b.x, 0.15, 0]);
    for (const s of [-1, 1]) {
      // Rounded yellow-black crash nose bollards
      A(cyl(iw * 0.48, iw * 0.5, 0.9, 8), "#eab308", [b.x, 0.5, s * 4.55]);
      A(cyl(iw * 0.51, iw * 0.51, 0.18, 8), "#1f2428", [b.x, 0.62, s * 4.55]);
      // Support steel twin columns holding the curved wave canopy (planted right on islands!)
      A(cyl(0.24, 0.3, 6.2, 8), WHITE, [b.x, 3.25, s * 2.9]);
      A(cyl(0.28, 0.34, 0.8, 8), GOLD, [b.x, 0.72, s * 2.9]);
    }
    if (!isOuter) {
      // Loket booth cabin (slim enough to leave full clearance for cars & bikes)
      const bw = b.motoSide ? 1.0 : 1.24;
      A(box(bw, 0.95, 3.0), BLUE, [b.x, 0.82, 0]);
      A(box(bw + 0.06, 0.14, 3.1), GOLD, [b.x, 1.32, 0]);
      // Upper glass cabin
      A(box(bw - 0.04, 1.25, 2.75), "#88c2df", [b.x, 1.98, 0]);
      // Roof cap + AC unit
      A(box(bw + 0.32, 0.24, 3.5), WHITE, [b.x, 2.72, 0]);
      A(box(0.65, 0.32, 0.7), "#d0d4d8", [b.x, 2.98, -0.5]);
      // e-Toll tap kiosk post facing oncoming lane
      for (const s of [-1, 1]) {
        A(box(0.22, 1.35, 0.22), "#1f4e79", [b.x, 0.98, s * 2.15]);
        A(box(0.28, 0.32, 0.18), "#38bdf8", [b.x, 1.56, s * 2.15]);
      }
    } else {
      // Side concrete abutment column fairing
      A(box(1.5, 5.9, 5.6), WHITE, [b.x, 3.1, 0]);
      A(box(1.62, 0.35, 5.7), BLUE, [b.x, 5.85, 0]);
    }
  }

  // 2) Sweeping Bali Mandara curved-wave canopy roof spanning all lanes
  const segs = 14;
  const roofH = 6.25;
  for (let i = 0; i < segs; i++) {
    const f0 = i / segs;
    const f1 = (i + 1) / segs;
    const fm = (f0 + f1) * 0.5;
    const x0 = -W * 0.54 + f0 * W * 1.08;
    const x1 = -W * 0.54 + f1 * W * 1.08;
    const xm = (x0 + x1) * 0.5;
    const dx = x1 - x0;
    // Gentle iconic gull-wing wave crest matching Bali Mandara toll gate silhouette
    const y0 = roofH + Math.sin(f0 * Math.PI) * 1.55 + Math.cos((f0 - 0.5) * Math.PI * 2) * 0.25;
    const y1 = roofH + Math.sin(f1 * Math.PI) * 1.55 + Math.cos((f1 - 0.5) * Math.PI * 2) * 0.25;
    const ym = (y0 + y1) * 0.5;
    const tilt = Math.atan2(y1 - y0, dx);
    const len = Math.hypot(dx, y1 - y0) + 0.12;
    A(box(len, 0.38, 10.6), WHITE, [xm, ym + 0.35, 0], [0, 0, tilt]);
    // Translucent Bali-blue skylight band along middle crest
    A(box(len, 0.22, 4.4), SKY, [xm, ym + 0.58, 0], [0, 0, tilt]);
    // Gold-trim front/back fascia lips
    A(box(len, 0.28, 0.24), GOLD, [xm, ym + 0.12, 5.28], [0, 0, tilt]);
    A(box(len, 0.28, 0.24), GOLD, [xm, ym + 0.12, -5.28], [0, 0, tilt]);
    // Deep blue under-fascia soffit band for signage backdrop
    A(box(len, 0.72, 0.18), BLUE, [xm, ym - 0.1, 5.22], [0, 0, tilt]);
    A(box(len, 0.72, 0.18), BLUE, [xm, ym - 0.1, -5.22], [0, 0, tilt]);
    // Structural steel curved ribs every 2 segments
    if (i % 2 === 0 || fm > 0.92) A(box(0.28, 0.48, 10.2), DARK, [xm, ym + 0.02, 0], [0, 0, tilt]);
  }
  // Balinese end-wing crown ornaments (Candi-inspired geometric blue fins)
  for (const s of [-1, 1]) {
    A(box(1.1, 2.2, 7.2), BLUE, [s * (W * 0.545), roofH + 0.75, 0], [0, 0, -s * 0.22]);
    A(box(1.22, 0.28, 7.4), GOLD, [s * (W * 0.545), roofH + 1.82, 0], [0, 0, -s * 0.22]);
  }

  const staticMesh = new THREE.Mesh(
    bake(parts),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.12 }),
  );
  staticMesh.castShadow = staticMesh.receiveShadow = true;
  group.add(staticMesh);

  // 3) Illuminated front & back fascia signboards ("GERBANG TOL NUSA DUA" / etc.)
  const signTex = makeSignTex(def.name, def.subtitle, "#0b4f78", "#e5c158", "#22c55e", 1024, 168);
  const signMat = new THREE.MeshBasicMaterial({ map: signTex });
  const signW = Math.min(W * 0.64, 18.8);
  const signGeo = new THREE.PlaneGeometry(signW, signW * (168 / 1024));
  const frontSign = new THREE.Mesh(signGeo, signMat);
  frontSign.position.set(0, roofH + 1.48, 5.42);
  group.add(frontSign);
  const backSign = new THREE.Mesh(signGeo, signMat);
  backSign.position.set(0, roofH + 1.48, -5.42);
  backSign.rotation.y = Math.PI;
  group.add(backSign);

  // 4) Overhead lane indicator badges (green e-TOLL ↓ / blue MOTOR ↓)
  const carBadgeMat = new THREE.MeshBasicMaterial({ map: makeLaneBadgeTex(false), side: THREE.DoubleSide });
  const motoBadgeMat = new THREE.MeshBasicMaterial({ map: makeLaneBadgeTex(true), side: THREE.DoubleSide });
  const badgeGeo = new THREE.PlaneGeometry(2.6, 1.3);
  for (const l of def.lanes) {
    for (const s of [-1, 1]) {
      const bm = new THREE.Mesh(badgeGeo, l.moto ? motoBadgeMat : carBadgeMat);
      bm.position.set(l.x, roofH - 0.12, s * 5.34);
      if (s < 0) bm.rotation.y = Math.PI;
      group.add(bm);
    }
  }

  // 5) Animated red/white barrier arms (`palang tol`)
  const arms: THREE.Group[] = [];
  const armMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.15 });
  for (const a of def.arms) {
    const pivot = new THREE.Group();
    pivot.position.set(a.x, a.moto ? 1.05 : 1.18, a.z);
    const ap: THREE.BufferGeometry[] = [];
    // Housing box on booth side
    ap.push(part(box(0.28, 0.34, 0.28), "#eab308", [0, 0, 0]));
    // Striped red-white bar
    const nSeg = Math.max(4, Math.round(a.len / 0.8));
    const segLen = a.len / nSeg;
    for (let i = 0; i < nSeg; i++) {
      const cx = a.dir * (0.14 + (i + 0.5) * segLen);
      ap.push(part(box(segLen - 0.01, 0.11, 0.08), i % 2 === 0 ? "#dc2626" : "#f8fafc", [cx, 0.04, 0]));
    }
    const bar = new THREE.Mesh(bake(ap), armMat);
    bar.userData.dir = a.dir;
    pivot.add(bar);
    pivot.userData.dir = a.dir;
    group.add(pivot);
    arms.push(pivot);
  }

  return { def, group, arms, lift: 0, prevLocalZ: null, cooldown: 0 };
}

/** Builds an overhead Indonesian highway truss gantry signboard over Tol Bali Mandara. */
export function buildTollGantry(def: TollGantryDef): THREE.Group {
  const g = new THREE.Group();
  g.position.set(def.x, def.y, def.z);
  g.rotation.y = def.yaw;
  const hw = def.width / 2;
  const parts: THREE.BufferGeometry[] = [];
  const A = (geo: THREE.BufferGeometry, c: string, pos: [number, number, number]) => parts.push(part(geo, c, pos));
  for (const s of [-1, 1]) {
    A(cyl(0.26, 0.34, 7.6, 8), "#cfd4d8", [s * hw, 3.8, 0]);
    A(box(0.95, 0.5, 0.95), "#9ea3a8", [s * hw, 0.25, 0]);
  }
  // Upper & lower horizontal truss bars
  A(box(def.width + 0.6, 0.26, 0.34), "#c5cbd0", [0, 7.25, 0]);
  A(box(def.width + 0.6, 0.26, 0.34), "#c5cbd0", [0, 6.25, 0]);
  for (let x = -hw + 2; x <= hw - 2; x += 4) A(box(0.16, 1.0, 0.24), "#adb4ba", [x, 6.75, 0]);
  const frame = new THREE.Mesh(
    bake(parts),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0.3 }),
  );
  frame.castShadow = true;
  g.add(frame);

  const signW = Math.min(def.width * 0.68, 17);
  const tex = makeSignTex(def.title, def.sub, "#146c3f", "#f1f5f9", "#0ea5e9", 1024, 224);
  const mat = new THREE.MeshBasicMaterial({ map: tex });
  const plane = new THREE.PlaneGeometry(signW, signW * (224 / 1024));
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(plane, mat);
    m.position.set(0, 6.82, s * 0.26);
    if (s < 0) m.rotation.y = Math.PI;
    g.add(m);
  }
  if (def.motoRight !== undefined) {
    const mTex = makeSignTex("KHUSUS MOTOR", "MAX 40 KM/J", "#0c6391", "#ffffff", "#facc15", 512, 160);
    const mMat = new THREE.MeshBasicMaterial({ map: mTex });
    const mp = new THREE.PlaneGeometry(4.8, 1.5);
    const mx = def.motoRight ? hw - 3.6 : -hw + 3.6;
    for (const s of [-1, 1]) {
      const ms = new THREE.Mesh(mp, mMat);
      ms.position.set(mx, 5.2, s * 0.24);
      if (s < 0) ms.rotation.y = Math.PI;
      g.add(ms);
    }
  }
  return g;
}
