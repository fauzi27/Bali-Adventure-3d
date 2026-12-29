import * as THREE from "three";
import { bake, box, cyl, part } from "./geo";
import { scooterGeo } from "./models";
import type { BypassStorefrontKind } from "./bypass";

const signCache = new Map<string, THREE.CanvasTexture>();

function makeFasciaTex(
  text: string,
  bg: string,
  fg: string,
  stripes?: string[],
  w = 512,
  h = 96,
): THREE.CanvasTexture {
  const key = `${text}|${bg}|${fg}|${stripes?.join(",") || ""}`;
  const hit = signCache.get(key);
  if (hit) return hit;

  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  if (stripes?.length) {
    const sh = Math.round(h * 0.14);
    stripes.forEach((col, i) => {
      g.fillStyle = col;
      g.fillRect(0, i * sh, w, sh);
    });
  }

  g.fillStyle = fg;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = `900 ${Math.round(h * 0.52)}px 'Inter', 'Arial Black', sans-serif`;
  g.fillText(text, w * 0.5, stripes?.length ? h * 0.62 : h * 0.52);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  signCache.set(key, tex);
  return tex;
}

const matWhite = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.04 });
const matScootRed = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.12 });
const scootColors = ["#2e6ea5", "#1f2937", "#dc2626", "#f1f5f9"];
let parkedScoots: THREE.BufferGeometry[] | null = null;

function getParkedScooter(idx: number): THREE.BufferGeometry {
  if (!parkedScoots) parkedScoots = scootColors.map((c) => scooterGeo(c));
  return parkedScoots[idx % parkedScoots.length];
}

function addParkedRow(grp: THREE.Group, count: number, startX: number, z: number, gap = 1.35) {
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(getParkedScooter(i), matScootRed);
    m.position.set(startX + i * gap, 0.05, z);
    m.rotation.y = Math.PI + (i % 2 === 0 ? 0.14 : -0.1);
    m.castShadow = true;
    grp.add(m);
  }
}

function addSignPlane(grp: THREE.Group, tex: THREE.CanvasTexture, w: number, h: number, y: number, z: number) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex }),
  );
  m.position.set(0, y, z);
  grp.add(m);
}

/**
 * Builds one illustrated commercial storefront facing +Z (roadside).
 * Ground origin is (0, 0, 0) centered on the building footprint.
 */
export function buildBypassStorefront(kind: BypassStorefrontKind, seed = 0): THREE.Group {
  const g = new THREE.Group();
  const parts: THREE.BufferGeometry[] = [];
  const A = (geo: THREE.BufferGeometry, col: string, pos: [number, number, number]) => {
    parts.push(part(geo, col, pos));
  };

  if (kind === "alfamart" || kind === "indomaret") {
    const isAlfa = kind === "alfamart";
    // Concrete parking apron in front (+Z)
    A(box(14.5, 0.12, 13.6), "#e8eaed", [0, 0.06, 1.8]);
    // Main white store box
    A(box(13.2, 4.6, 9.2), "#f8fafc", [0, 2.3, 0]);
    // Recessed dark tinted shopfront glazing
    A(box(11.4, 2.85, 0.25), "#3b4754", [0, 1.5, 4.55]);
    // Vertical aluminum mullions
    for (const x of [-3.8, -1.25, 1.25, 3.8]) A(box(0.14, 2.85, 0.34), "#cbd5e1", [x, 1.5, 4.58]);
    // Overhang fascia canopy
    const fasciaBg = isAlfa ? "#c81e2b" : "#0b5cab";
    A(box(13.8, 1.25, 1.4), fasciaBg, [0, 4.05, 5.1]);
    // Top roof parapet trim
    A(box(13.5, 0.35, 9.5), "#e2e8f0", [0, 4.78, 0]);
    // Stripe accent bands along awning
    const s1 = isAlfa ? "#1d4ed8" : "#facc15";
    const s2 = isAlfa ? "#facc15" : "#dc2626";
    A(box(13.84, 0.2, 1.44), s1, [0, 3.6, 5.1]);
    A(box(13.84, 0.16, 1.44), s2, [0, 3.44, 5.1]);

    const body = new THREE.Mesh(bake(parts), matWhite);
    body.castShadow = body.receiveShadow = true;
    g.add(body);

    const tex = makeFasciaTex(
      isAlfa ? "ALFAMART" : "INDOMARET",
      fasciaBg,
      "#ffffff",
      isAlfa ? ["#1d4ed8", "#facc15"] : ["#facc15", "#dc2626"],
    );
    addSignPlane(g, tex, 12.6, 1.15, 4.12, 5.83);
    addParkedRow(g, 4, -4.6, 6.25, 1.45);
    return g;
  }

  if (kind === "pertamina") {
    // Wide concrete forecourt
    A(box(16.0, 0.14, 14.2), "#dfe3e8", [0, 0.07, 1.2]);
    // Canopy pillars (white steel columns)
    for (const x of [-5.2, 5.2]) {
      for (const z of [-2.4, 2.8]) {
        A(box(0.58, 5.4, 0.58), "#f1f5f9", [x, 2.7, z]);
        A(box(0.85, 0.35, 0.85), "#94a3b8", [x, 0.18, z]);
      }
    }
    // Red-white SPBU Pertamina canopy
    A(box(14.6, 0.9, 9.6), "#e11d2e", [0, 5.75, 0.2]);
    A(box(14.7, 0.26, 9.7), "#f8fafc", [0, 5.25, 0.2]);
    // Small back service office
    A(box(10.0, 3.2, 3.2), "#f8fafc", [0, 1.6, -5.0]);
    A(box(8.0, 1.8, 0.2), "#3b4754", [0, 1.2, -3.38]);
    // Fuel pump islands
    for (const x of [-2.8, 2.8]) {
      A(box(2.2, 0.22, 1.1), "#cbd5e1", [x, 0.2, 0.2]);
      A(box(1.1, 1.9, 0.56), "#dc2626", [x, 1.18, 0.2]);
      A(box(0.9, 0.5, 0.6), "#f8fafc", [x, 1.6, 0.2]);
      A(box(0.7, 0.3, 0.62), "#1e293b", [x, 1.6, 0.2]);
    }
    // Pertamina pylon totem on roadside corner
    A(box(1.3, 5.6, 0.55), "#f8fafc", [-6.9, 2.8, 5.4]);
    A(box(1.35, 1.4, 0.6), "#dc2626", [-6.9, 4.9, 5.4]);
    A(box(1.35, 1.1, 0.6), "#0284c7", [-6.9, 3.6, 5.4]);

    const body = new THREE.Mesh(bake(parts), matWhite);
    body.castShadow = body.receiveShadow = true;
    g.add(body);

    const tex = makeFasciaTex("PERTAMINA", "#e11d2e", "#ffffff", ["#ffffff", "#0284c7"]);
    addSignPlane(g, tex, 11.8, 0.85, 5.75, 5.04);
    return g;
  }

  if (kind === "bca") {
    // Clean white plaza apron
    A(box(14.5, 0.14, 14.5), "#e8eaed", [0, 0.07, 1.2]);
    // Tall 2-storey modern white bank building
    A(box(13.0, 8.2, 10.6), "#f8fafc", [0, 4.1, 0]);
    // Blue BCA crown band
    A(box(13.3, 1.5, 10.9), "#1d63b8", [0, 7.65, 0]);
    // Recessed tall vertical blue glass curtain wall
    for (const x of [-4.1, -1.4, 1.4, 4.1]) {
      A(box(2.0, 5.8, 0.26), "#2c6fb3", [x, 3.05, 5.25]);
    }
    // Entrance overhang awning
    A(box(6.4, 0.35, 2.2), "#1d63b8", [0, 3.25, 6.1]);
    // Side ATM gallery hint
    A(box(2.6, 2.6, 0.26), "#1e3a5f", [-4.2, 1.35, 5.28]);

    const body = new THREE.Mesh(bake(parts), matWhite);
    body.castShadow = body.receiveShadow = true;
    g.add(body);

    const tex = makeFasciaTex("BANK BCA", "#1d63b8", "#ffffff");
    addSignPlane(g, tex, 11.2, 1.35, 7.65, 5.48);
    addParkedRow(g, 3, 2.0, 6.4, 1.5);
    return g;
  }

  // Modern 2-storey Ruko / Commercial shophouse
  const isResto = kind === "ruko-resto";
  const awningCol = isResto ? "#e05a3a" : seed % 2 === 0 ? "#d97742" : "#0f766e";
  const signTitle = isResto ? "RESTO BALI" : seed % 3 === 0 ? "SHOWROOM" : seed % 3 === 1 ? "APOTEK" : "TOKO RUKO";
  A(box(13.8, 0.12, 13.0), "#e8eaed", [0, 0.06, 1.5]);
  // 2-storey white/cream building mass
  A(box(12.6, 7.0, 9.2), seed % 2 === 0 ? "#fafaf9" : "#f5f1ea", [0, 3.5, 0]);
  // Recessed ground floor storefront
  A(box(10.8, 2.8, 0.24), "#3b4754", [0, 1.45, 4.56]);
  // Awning canopy above ground shopfront
  A(box(12.8, 0.34, 1.9), awningCol, [0, 3.15, 5.25]);
  // Upper floor modern horizontal ribbon window
  A(box(10.4, 1.65, 0.24), "#465869", [0, 5.2, 4.56]);
  // Parapet lip
  A(box(12.9, 0.35, 9.5), "#e5e0d6", [0, 7.12, 0]);

  const body = new THREE.Mesh(bake(parts), matWhite);
  body.castShadow = body.receiveShadow = true;
  g.add(body);

  const tex = makeFasciaTex(signTitle, awningCol, "#ffffff");
  addSignPlane(g, tex, 10.2, 0.9, 3.72, 4.65);
  addParkedRow(g, 3, -3.5, 6.2, 1.45);
  return g;
}

/** Tall twin-arm median streetlight matching Jalan Bypass Ngurah Rai's center island lamps. */
export function buildMedianLampGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  parts.push(part(cyl(0.09, 0.14, 7.8, 6), "#6f7782", [0, 3.9, 0]));
  parts.push(part(box(0.45, 0.7, 0.45), "#c97b54", [0, 0.35, 0])); // terracotta base planter
  // Twin cross-arm
  parts.push(part(box(3.4, 0.1, 0.12), "#7a828c", [0, 7.75, 0]));
  for (const s of [-1, 1]) {
    parts.push(part(box(0.65, 0.08, 0.24), "#cbd5e1", [s * 1.65, 7.66, 0]));
  }
  return bake(parts);
}

/** Bulb planes for twin-arm median lamps (night emissive). */
export function buildMedianLampBulbGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    parts.push(part(box(0.55, 0.06, 0.2), "#ffe9b8", [s * 1.65, 7.6, 0]));
  }
  return bake(parts);
}
