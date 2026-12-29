import * as THREE from "three";
import { bake, box, cyl, part } from "./geo";
import type { World } from "./world";

export interface UnderpassSeg {
  ax: number;
  az: number;
  bx: number;
  bz: number;
  ay: number;
  by: number;
  hw: number;
}

/**
 * Exact OSM coordinates for Underpass Simpang Tugu Ngurah Rai (Terowongan Ngurah Rai):
 * - North approach ramp (#8738/#8739): (2522, -5372) -> (2516, -5522)
 * - Covered tunnel box (#8736/#8737): (2516, -5522) -> (2497, -5648.5) beneath Bundaran Ngurah Rai
 * - South approach ramp (#8740/#8741): (2497, -5648.5) -> (2422, -5800)
 */
export const UNDERPASS_FLOOR_Y = 0.85;
export const UNDERPASS_DECK_Y = 5.45;
export const UNDERPASS_HALF_W = 10.6;

export const UNDERPASS_BOX: UnderpassSeg = {
  ax: 2516,
  az: -5522,
  bx: 2497,
  bz: -5648.5,
  ay: UNDERPASS_FLOOR_Y,
  by: UNDERPASS_FLOOR_Y,
  hw: UNDERPASS_HALF_W,
};

export const UNDERPASS_NORTH_RAMP: UnderpassSeg = {
  ax: 2522,
  az: -5372,
  bx: 2516,
  bz: -5522,
  ay: 5.5,
  by: UNDERPASS_FLOOR_Y,
  hw: UNDERPASS_HALF_W,
};

export const UNDERPASS_SOUTH_RAMP: UnderpassSeg = {
  ax: 2497,
  az: -5648.5,
  bx: 2422,
  bz: -5800,
  ay: UNDERPASS_FLOOR_Y,
  by: 5.95,
  hw: UNDERPASS_HALF_W,
};

export const UNDERPASS_SEGS: UnderpassSeg[] = [
  UNDERPASS_NORTH_RAMP,
  UNDERPASS_BOX,
  UNDERPASS_SOUTH_RAMP,
];

function segDist(x: number, z: number, s: UnderpassSeg) {
  const dx = s.bx - s.ax;
  const dz = s.bz - s.az;
  const L2 = dx * dx + dz * dz || 1;
  const tRaw = ((x - s.ax) * dx + (z - s.az) * dz) / L2;
  const t = Math.max(0, Math.min(1, tRaw));
  const px = s.ax + dx * t;
  const pz = s.az + dz * t;
  const d = Math.hypot(x - px, z - pz);
  return { t, tRaw, d, y: s.ay + (s.by - s.ay) * t };
}

/** Pure helper: returns carved floor elevation if (x, z) lies inside the Underpass corridor, else null. */
export function sampleUnderpassFloor(x: number, z: number, extraW = 0): number | null {
  let best: { d: number; y: number; hw: number } | null = null;
  for (const s of UNDERPASS_SEGS) {
    const q = segDist(x, z, s);
    if (q.tRaw < -0.02 || q.tRaw > 1.02) continue;
    const hw = s.hw + extraW;
    if (q.d <= hw && (!best || q.d < best.d)) best = { d: q.d, y: q.y, hw };
  }
  return best ? best.y : null;
}

/** Pure helper: keeps stray trees/poles out of the depressed Underpass ramps and portals. */
export function isInsideUnderpassClear(x: number, z: number, pad = 3.5): boolean {
  for (const s of UNDERPASS_SEGS) {
    const q = segDist(x, z, s);
    if (q.tRaw >= -0.04 && q.tRaw <= 1.04 && q.d <= s.hw + pad) return true;
  }
  return false;
}

/** Smoothly levels Bundaran Ngurah Rai to UNDERPASS_DECK_Y and carves strictly inside the ramp/tunnel trench. */
export function carveNgurahRaiUnderpass(w: World) {
  // 1) Gently level the entire airport roundabout ring & approaches around (2506, -5585)
  // so surface asphalt wrapping around the underpass never dips or waves like a roller coaster.
  const rcx = 2506, rcz = -5585;
  const flatR = 96, blendR = 165;
  const minX = 2330, maxX = 2690, minZ = -5840, maxZ = -5330;
  const i0 = Math.max(0, Math.floor((minX - w.X0) / w.STEP));
  const i1 = Math.min(w.W - 1, Math.ceil((maxX - w.X0) / w.STEP));
  const j0 = Math.max(0, Math.floor((minZ - w.Z0) / w.STEP));
  const j1 = Math.min(w.H - 1, Math.ceil((maxZ - w.Z0) / w.STEP));

  for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++) {
      const x = w.X0 + i * w.STEP;
      const z = w.Z0 + j * w.STEP;
      const k = j * w.W + i;
      const distR = Math.hypot(x - rcx, z - rcz);
      if (distR <= blendR && w.h[k] > 0.2) {
        const t = distR <= flatR ? 1 : 1 - (distR - flatR) / (blendR - flatR);
        const s = t * t * (3 - 2 * t);
        w.h[k] = w.h[k] * (1 - s) + UNDERPASS_DECK_Y * s;
      }
      // Also smooth approach shoulders right around north/south ramp mouths
      for (const [ex, ez, ey] of [[2522, -5372, 5.5], [2422, -5800, 5.95]]) {
        const de = Math.hypot(x - ex, z - ez);
        if (de < 55 && w.h[k] > 0.2) {
          const t = 1 - de / 55;
          const s = t * t * (3 - 2 * t);
          w.h[k] = w.h[k] * (1 - s) + ey * s;
        }
      }
    }
  }

  // 2) Carve strictly inside the retaining walls so roundabout terrain stays flat right up to the curb.
  for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++) {
      const x = w.X0 + i * w.STEP;
      const z = w.Z0 + j * w.STEP;
      const fy = sampleUnderpassFloor(x, z, -0.4);
      if (fy !== null) {
        const k = j * w.W + i;
        w.h[k] = Math.min(w.h[k], Math.max(0.25, fy - 2.4));
      }
    }
  }
}

function makeReliefTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const g = c.getContext("2d")!;
  // Warm Bali paras limestone base
  g.fillStyle = "#c8beaa";
  g.fillRect(0, 0, 512, 128);
  // Dark carved shadow recess panel
  g.fillStyle = "#918571";
  g.fillRect(10, 14, 492, 100);
  // Top & bottom traditional stepped border bands
  g.fillStyle = "#ddd4c1";
  g.fillRect(0, 0, 512, 14);
  g.fillRect(0, 114, 512, 14);
  g.fillStyle = "#524a3e";
  for (let x = 0; x < 512; x += 24) {
    g.fillRect(x + 4, 4, 12, 6);
    g.fillRect(x + 4, 118, 12, 6);
  }
  // Rhythmic carved Balinese kekarangan / lotus medallion & heroic silhouette reliefs
  for (let i = 0; i < 4; i++) {
    const cx = 64 + i * 128;
    // Recessed arched frame
    g.fillStyle = "#7a6f5d";
    g.fillRect(cx - 50, 22, 100, 84);
    g.strokeStyle = "#e0d7c3";
    g.lineWidth = 4;
    g.strokeRect(cx - 48, 24, 96, 80);
    // Stylized lotus/patra flora carving
    g.fillStyle = "#dfd6c2";
    g.beginPath();
    g.arc(cx, 64, 24, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#a3967f";
    g.beginPath();
    g.arc(cx, 64, 15, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#efe7d6";
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      g.beginPath();
      g.ellipse(cx + Math.cos(a) * 20, 64 + Math.sin(a) * 20, 7, 3.5, a, 0, Math.PI * 2);
      g.fill();
    }
    // Corner triangular tumpal ornaments
    g.fillStyle = "#cbbda4";
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(cx + s * 46, 104);
      g.lineTo(cx + s * 32, 104);
      g.lineTo(cx + s * 46, 86);
      g.closePath();
      g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

function makePortalSignTex(title: string, sub: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 176;
  const g = c.getContext("2d")!;
  g.fillStyle = "#322e29";
  g.fillRect(0, 0, 1024, 176);
  g.strokeStyle = "#d8b24c";
  g.lineWidth = 10;
  g.strokeRect(8, 8, 1008, 160);
  // Subtle Bali red top bar
  g.fillStyle = "#a8322d";
  g.fillRect(14, 14, 996, 16);
  g.fillStyle = "#f5efe1";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "800 54px system-ui, -apple-system, sans-serif";
  g.fillText(title, 512, 78);
  g.fillStyle = "#f3d16b";
  g.font = "700 30px system-ui, -apple-system, sans-serif";
  g.fillText(sub, 512, 132);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function buildSegGroup(seg: UnderpassSeg, covered: boolean, reliefMat: THREE.Material, lightList: THREE.Object3D[]) {
  const g = new THREE.Group();
  const dx = seg.bx - seg.ax;
  const dz = seg.bz - seg.az;
  const len = Math.hypot(dx, dz);
  const mx = (seg.ax + seg.bx) * 0.5;
  const mz = (seg.az + seg.bz) * 0.5;
  const yaw = Math.atan2(dx, dz);
  g.position.set(mx, 0, mz);
  g.rotation.y = yaw;

  const slopeY = seg.ay - seg.by;
  const slopeAngle = Math.atan2(slopeY, len);
  const slopeLen = Math.hypot(len, slopeY);
  const midY = (seg.ay + seg.by) * 0.5;
  const hw = seg.hw;

  const parts: THREE.BufferGeometry[] = [];
  const A = (geo: THREE.BufferGeometry, c: string, pos: [number, number, number], rot?: [number, number, number]) =>
    parts.push(part(geo, c, pos, rot));

  const ROAD = "#3e4147";
  const CONC = "#c8c2b4";
  const PARAS = "#d4cbb8";
  const VOLC = "#44413c";
  const GOLD = "#d6ad3a";
  const STRIPE = "#ece8dc";

  // Depressed asphalt roadway floor (thick solid slab tilted along ramp)
  A(box(hw * 2, 1.2, slopeLen + 1.4), ROAD, [0, midY - 0.58, 0], [slopeAngle, 0, 0]);
  // Center Jersey median separating north/south underpass lanes + edge stripes
  A(box(0.85, 0.78, slopeLen), CONC, [0, midY + 0.38, 0], [slopeAngle, 0, 0]);
  A(box(0.22, 0.08, slopeLen), "#e6be36", [-0.65, midY + 0.05, 0], [slopeAngle, 0, 0]);
  A(box(0.22, 0.08, slopeLen), "#e6be36", [0.65, midY + 0.05, 0], [slopeAngle, 0, 0]);
  for (const s of [-1, 1]) {
    A(box(0.2, 0.08, slopeLen), STRIPE, [s * (hw - 0.6), midY + 0.05, 0], [slopeAngle, 0, 0]);
    // Dashed lane divider per carriageway
    const nDash = Math.max(4, Math.floor(len / 10));
    for (let i = 0; i < nDash; i++) {
      const f = (i + 0.5) / nDash - 0.5;
      const z = f * len;
      const y = midY + slopeY * (-f) + 0.05;
      A(box(0.16, 0.07, 4.2), STRIPE, [s * (hw * 0.5), y, z], [slopeAngle, 0, 0]);
    }
  }

  // Stepped Balinese retaining walls (flush along overpass lid so roundabout traffic crosses cleanly!)
  const wallTopY = covered ? UNDERPASS_DECK_Y + 0.02 : UNDERPASS_DECK_Y + 0.68;
  const nBay = Math.max(4, Math.round(len / 16));
  const bayLen = len / nBay;
  for (const s of [-1, 1]) {
    // Structural concrete backing retaining wall rising straight up to roundabout level
    const wallH = wallTopY - UNDERPASS_FLOOR_Y + 0.6;
    A(box(1.15, wallH, len + 1.5), CONC, [s * (hw + 0.55), UNDERPASS_FLOOR_Y + wallH * 0.5 - 0.5, 0]);
    if (!covered) {
      // Upper Balinese carved parapet cap + dark volcanic cornice band along open ramps only
      A(box(1.45, 0.42, len + 1.8), PARAS, [s * (hw + 0.55), wallTopY, 0]);
      A(box(1.52, 0.14, len + 1.85), VOLC, [s * (hw + 0.55), wallTopY - 0.25, 0]);
      // Pilasters with Balinese finial caps (low KKOP-compliant height!)
      for (let i = 0; i <= nBay; i++) {
        const z = -len * 0.5 + i * bayLen;
        A(box(1.62, wallH + 0.28, 1.0), PARAS, [s * (hw + 0.58), UNDERPASS_FLOOR_Y + wallH * 0.5 - 0.25, z]);
        A(box(1.85, 0.26, 1.22), VOLC, [s * (hw + 0.58), wallTopY + 0.24, z]);
        A(box(1.05, 0.4, 0.8), PARAS, [s * (hw + 0.58), wallTopY + 0.52, z]);
        A(box(0.4, 0.22, 0.4), GOLD, [s * (hw + 0.58), wallTopY + 0.8, z]);
      }
    }
    // Carved relief panels mounted on inside faces of retaining walls (I Gusti Ngurah Rai / patra motif)
    const panelGeo = new THREE.PlaneGeometry(bayLen - 1.3, 2.35);
    for (let i = 0; i < nBay; i++) {
      const f = (i + 0.5) / nBay - 0.5;
      const z = f * len;
      const floorAtZ = covered ? UNDERPASS_FLOOR_Y : midY + slopeY * (-f);
      const pm = new THREE.Mesh(panelGeo, reliefMat);
      pm.position.set(s * (hw - 0.05), Math.min(UNDERPASS_DECK_Y - 1.35, floorAtZ + 2.1), z);
      pm.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2;
      g.add(pm);
    }
  }

  // Covered tunnel cut-and-cover roof slab, portal headwalls, clearance bars & warm LED ceiling strips
  if (covered) {
    // Drivable overpass asphalt slab (top flush at UNDERPASS_DECK_Y, widened smoothly to meet roundabout)
    A(box(hw * 2 + 3.4, 0.62, len + 1.4), "#55585e", [0, UNDERPASS_DECK_Y - 0.31, 0]);
    // Both portal headwalls (North & South tunnel mouths)
    const signTex = makePortalSignTex("UNDERPASS I GUSTI NGURAH RAI", "BANDARA  ·  TOL BALI MANDARA  ·  MAKS 4,2 M");
    const signMat = new THREE.MeshBasicMaterial({ map: signTex });
    const signGeo = new THREE.PlaneGeometry(17.5, 3.0);
    for (const end of [-1, 1]) {
      const pz = end * (len * 0.5);
      // Candi-inspired stepped portal lintel beam & side buttresses
      A(box(hw * 2 + 3.8, 1.55, 1.9), PARAS, [0, UNDERPASS_DECK_Y + 0.32, pz]);
      A(box(hw * 2 + 4.3, 0.34, 2.25), VOLC, [0, UNDERPASS_DECK_Y + 1.18, pz]);
      A(box(hw * 2 + 2.4, 0.36, 1.95), GOLD, [0, UNDERPASS_DECK_Y - 0.45, pz]);
      // Side Balinese portal pillars framing the tunnel entrance
      for (const s of [-1, 1]) {
        A(box(2.4, 6.4, 2.5), PARAS, [s * (hw + 1.05), UNDERPASS_FLOOR_Y + 3.2, pz]);
        A(box(2.8, 0.42, 2.9), VOLC, [s * (hw + 1.05), UNDERPASS_DECK_Y + 1.25, pz]);
        A(box(1.7, 0.85, 1.7), PARAS, [s * (hw + 1.05), UNDERPASS_DECK_Y + 1.82, pz]);
      }
      // Yellow/black overhead height clearance bar hanging just outside portal
      const gz = pz + end * 2.4;
      for (let bx = -hw + 1.5; bx <= hw - 1.5; bx += 2.6) {
        A(box(2.55, 0.34, 0.24), Math.round(bx) % 2 === 0 ? "#eab308" : "#1f2428", [bx, UNDERPASS_DECK_Y - 0.85, gz]);
      }
      // Portal signage facing oncoming traffic
      const sm = new THREE.Mesh(signGeo, signMat);
      sm.position.set(0, UNDERPASS_DECK_Y + 0.55, pz + end * 1.04);
      if (end < 0) sm.rotation.y = Math.PI;
      g.add(sm);
    }
    // Warm ceiling LED light strips inside the box tunnel
    const ledMat = new THREE.MeshBasicMaterial({ color: "#ffefc7" });
    const ledGeo = new THREE.BoxGeometry(0.45, 0.14, 5.2);
    for (let z = -len * 0.44; z <= len * 0.44; z += 14) {
      for (const lx of [-hw * 0.52, hw * 0.52]) {
        const lm = new THREE.Mesh(ledGeo, ledMat);
        lm.position.set(lx, UNDERPASS_DECK_Y - 0.66, z);
        g.add(lm);
        lightList.push(lm);
      }
    }
    // KKOP-compliant low tropical border planters ONLY near north/south portal edges so east-west roundabout drives across cleanly!
    for (const s of [-1, 1]) {
      for (const end of [-1, 1]) {
        const z = end * (len * 0.42);
        A(box(1.4, 0.42, 7.2), "#7e796d", [s * (hw + 0.55), UNDERPASS_DECK_Y + 0.21, z]);
        A(box(1.1, 0.22, 6.8), "#4f7d36", [s * (hw + 0.55), UNDERPASS_DECK_Y + 0.48, z]);
        A(cyl(0.42, 0.5, 0.48, 6), "#c93f7a", [s * (hw + 0.55), UNDERPASS_DECK_Y + 0.72, z - 2.0]);
        A(cyl(0.42, 0.5, 0.48, 6), "#e5b83b", [s * (hw + 0.55), UNDERPASS_DECK_Y + 0.72, z + 2.0]);
      }
    }
  }

  const mesh = new THREE.Mesh(
    bake(parts),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.08 }),
  );
  mesh.castShadow = mesh.receiveShadow = true;
  g.add(mesh);
  return g;
}

/** Registers drivable tunnel floor & overpass roof decks in World.deckBin and builds the 3D Underpass Ngurah Rai. */
export function buildNgurahRaiUnderpass(w: World): THREE.Group {
  const root = new THREE.Group();
  const reliefTex = makeReliefTex();
  const reliefMat = new THREE.MeshStandardMaterial({ map: reliefTex, roughness: 0.85, metalness: 0.02 });
  const leds: THREE.Object3D[] = [];

  // Register smooth drivable deck collision for both tunnel floor & overpass lid roof
  const pushDeck = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, hw: number) => {
    const seg = [ax, ay, az, bx, by, bz, hw];
    const bins = new Set<number>();
    w.eachBin(Math.min(ax, bx) - hw - 4, Math.min(az, bz) - hw - 4, Math.max(ax, bx) + hw + 4, Math.max(az, bz) + hw + 4, (b) => bins.add(b));
    bins.forEach((b) => w.deckBin[b].push(seg));
  };
  for (const s of UNDERPASS_SEGS) pushDeck(s.ax, s.ay, s.az, s.bx, s.by, s.bz, s.hw);
  // Overpass lid spanning the covered tunnel box (generous width for smooth Bundaran Ngurah Rai driving!)
  pushDeck(UNDERPASS_BOX.ax, UNDERPASS_DECK_Y, UNDERPASS_BOX.az, UNDERPASS_BOX.bx, UNDERPASS_DECK_Y, UNDERPASS_BOX.bz, UNDERPASS_HALF_W + 4.5);

  root.add(buildSegGroup(UNDERPASS_NORTH_RAMP, false, reliefMat, leds));
  root.add(buildSegGroup(UNDERPASS_BOX, true, reliefMat, leds));
  root.add(buildSegGroup(UNDERPASS_SOUTH_RAMP, false, reliefMat, leds));
  return root;
}
