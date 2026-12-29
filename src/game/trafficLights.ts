import * as THREE from "three";
import type { World } from "./world";
import { bake, box, cyl, part } from "./geo";

export type SignalLight = "red" | "yellow" | "green";

export interface SignalSpec {
  id: string;
  name: string;
  x: number;
  z: number;
  /** Phase offset in seconds so neighboring intersections ripple realistically */
  offset: number;
  /** Approach directions (radians pointing away from intersection toward incoming traffic) */
  dirs: number[];
  /** Main road axis angle (radians) — approaches near this axis share Phase A */
  mainYaw: number;
  /** Half-width clearance from intersection center to place cantilever mast */
  radius: number;
}

/**
 * Exact major signalized intersections in Kuta Selatan / Nusa Dua / Bukit Badung,
 * extracted from the real OpenStreetMap road graph in `world.txt`.
 */
export const SIGNAL_INTERSECTIONS: SignalSpec[] = [
  { id: "itdc", name: "Simpang ITDC / Jl. Pratama", x: 6936, z: 324, offset: 0, mainYaw: 1.3, dirs: [1.3, -1.96, 2.4, -0.56], radius: 13.5 },
  { id: "siligita", name: "Simpang Siligita / Pratama Raya", x: 6128, z: -228, offset: 14, mainYaw: 0.76, dirs: [0.76, -2.27, 2.44, -0.7], radius: 13 },
  { id: "tol", name: "Simpang Tol Bali Mandara", x: 5749, z: -587, offset: 7, mainYaw: 1.0, dirs: [1.0, -2.0, 2.89, -0.31], radius: 15 },
  { id: "keboiwa", name: "Simpang Kebo Iwa / Bypass", x: 5173, z: -873, offset: 21, mainYaw: 1.24, dirs: [1.24, -1.91, -0.36], radius: 13 },
  { id: "bendesa", name: "Simpang Puri Bendesa / Bypass", x: 4459, z: -1110, offset: 4, mainYaw: 1.43, dirs: [1.43, -1.7, -0.02], radius: 13 },
  { id: "unud", name: "Simpang Kampus Unud / McD Jimbaran", x: 2067, z: -1544, offset: 11, mainYaw: -0.45, dirs: [-0.45, 2.63, 1.01, -2.33], radius: 15 },
  { id: "ulunsiwi", name: "Simpang Ulun Siwi / Bypass", x: 1960, z: -2607, offset: 26, mainYaw: -0.01, dirs: [-0.01, 3.12, -1.8, 1.29], radius: 13.5 },
  { id: "bataskangin", name: "Simpang Batas Kangin / Bypass", x: 1985, z: -2985, offset: 18, mainYaw: -0.11, dirs: [-0.11, 3.01, -1.4, 1.19], radius: 13 },
  { id: "kelan", name: "Simpang Uluwatu-Kelan / Bypass", x: 2394, z: -4937, offset: 9, mainYaw: -0.37, dirs: [-0.37, 2.75, -2.54], radius: 13.5 },
  { id: "purigading", name: "Simpang Puri Gading / Uluwatu", x: -53, z: 958, offset: 2, mainYaw: -0.26, dirs: [-0.26, 2.89, -1.74], radius: 10.5 },
  { id: "balicliff", name: "Simpang Bali Cliff / Balangan", x: -450, z: 2240, offset: 16, mainYaw: 2.36, dirs: [2.36, -0.72, 1.61], radius: 10.5 },
  { id: "pecatu", name: "Simpang Pecatu / Labuan Sait", x: -3687, z: 3996, offset: 23, mainYaw: -0.07, dirs: [-0.07, 3.02, -1.71], radius: 10.5 },
];

const G_MAIN = 20;
const Y_TIME = 3;
const ALL_RED = 1.5;
const G_CROSS = 14;
const CYCLE = G_MAIN + Y_TIME + ALL_RED + G_CROSS + Y_TIME + ALL_RED; // 43 s

export interface SignalState {
  light: SignalLight;
  remain: number;
}

/** Pure Indonesian APILL 2-phase signal timing helper */
export function signalStateAt(timeSec: number, offsetSec: number, axis: 0 | 1): SignalState {
  const t = (((timeSec + offsetSec) % CYCLE) + CYCLE) % CYCLE;
  const pAEnd = G_MAIN + Y_TIME;
  const pARed = pAEnd + ALL_RED;
  const pBStart = pARed;
  const pBEnd = pBStart + G_CROSS + Y_TIME;
  if (axis === 0) {
    if (t < G_MAIN) return { light: "green", remain: Math.ceil(G_MAIN - t) };
    if (t < pAEnd) return { light: "yellow", remain: Math.ceil(pAEnd - t) };
    return { light: "red", remain: Math.ceil(CYCLE - t) };
  }
  if (t >= pBStart && t < pBStart + G_CROSS) return { light: "green", remain: Math.ceil(pBStart + G_CROSS - t) };
  if (t >= pBStart + G_CROSS && t < pBEnd) return { light: "yellow", remain: Math.ceil(pBEnd - t) };
  const rem = t < pBStart ? pBStart - t : CYCLE - t + pBStart;
  return { light: "red", remain: Math.ceil(rem) };
}

function isMainAxis(dir: number, mainYaw: number) {
  const d = Math.abs(Math.cos(dir - mainYaw));
  return d >= 0.72;
}

interface PoleEntry {
  spec: SignalSpec;
  axis: 0 | 1;
  px: number;
  pz: number;
  fx: number; // unit vector pointing from center toward incoming traffic
  fz: number;
  red: THREE.Mesh;
  yellow: THREE.Mesh;
  green: THREE.Mesh;
  timerTex: THREE.CanvasTexture;
  timerCtx: CanvasRenderingContext2D;
  timerMesh: THREE.Mesh;
  lastKey: string;
}

/**
 * Indonesian Dishub Badung APILL (Alat Pemberi Isyarat Lalu Lintas):
 * Galvanized cantilever L-pole ("tiang lengkung") with black-yellow hazard stripes,
 * matte-black 3-lamp LED housing with visors, and digital countdown timer.
 */
export class TrafficLights {
  group = new THREE.Group();
  solids: number[][] = [];
  private poles: PoleEntry[] = [];
  private mOffR = new THREE.MeshBasicMaterial({ color: "#340d0c" });
  private mOffY = new THREE.MeshBasicMaterial({ color: "#332607" });
  private mOffG = new THREE.MeshBasicMaterial({ color: "#092b18" });
  private mOnR = new THREE.MeshBasicMaterial({ color: "#ff3b30", toneMapped: false });
  private mOnY = new THREE.MeshBasicMaterial({ color: "#ffd23f", toneMapped: false });
  private mOnG = new THREE.MeshBasicMaterial({ color: "#2de070", toneMapped: false });

  constructor(private w: World) {
    this.build();
  }

  private poleGeometry() {
    const steel = "#8e9499";
    const dark = "#202326";
    const yel = "#f2c12e";
    const parts: THREE.BufferGeometry[] = [
      // base plinth
      part(cyl(0.28, 0.34, 0.28, 8), "#6e7275", [0, 0.14, 0]),
      // vertical mast with black-yellow Dishub safety stripes at lower 2.2 m
      part(cyl(0.11, 0.14, 6.2, 8), steel, [0, 3.1, 0]),
    ];
    for (let i = 0; i < 6; i++) {
      parts.push(part(cyl(0.145 - i * 0.004, 0.148 - i * 0.004, 0.32, 8), i % 2 === 0 ? yel : dark, [0, 0.42 + i * 0.32, 0]));
    }
    // curved / angled cantilever arm extending RIGHT (+x in local pole space, over the incoming left lane)
    parts.push(
      part(cyl(0.085, 0.105, 1.1, 7), steel, [0.3, 6.25, 0], [0, 0, -0.58]),
      part(cyl(0.075, 0.085, 3.4, 7), steel, [2.15, 6.62, 0], [0, 0, -Math.PI / 2]),
      part(cyl(0.06, 0.07, 0.32, 6), dark, [3.9, 6.52, 0]),
      // diagonal gusset brace
      part(cyl(0.04, 0.04, 1.55, 5), steel, [0.58, 5.9, 0], [0, 0, -0.82]),
      // horizontal head bracket + main matte-black housing (facing +z toward oncoming driver)
      part(box(0.56, 1.38, 0.36), dark, [3.15, 6.08, 0.05]),
      // rounded yellow backing border (Indonesian APILL high-visibility rim)
      part(box(0.64, 1.46, 0.06), yel, [3.15, 6.08, -0.1]),
      // countdown timer housing mounted beside signal head
      part(box(0.56, 0.62, 0.24), dark, [2.42, 6.18, 0.06]),
      // secondary vertical signal housing on the mast for lower-eyeline motorbikes
      part(box(0.4, 1.0, 0.26), dark, [0, 3.35, 0.22]),
      part(box(0.46, 1.06, 0.05), yel, [0, 3.35, 0.1]),
    );
    // visors (topi pelindung) over overhead 3 lamps — open front/bottom so LEDs stay bright from afar
    for (const ly of [6.5, 6.08, 5.66]) {
      parts.push(
        part(box(0.32, 0.035, 0.24), dark, [3.15, ly + 0.155, 0.31]),
        part(box(0.03, 0.18, 0.2), dark, [2.99, ly + 0.075, 0.29]),
        part(box(0.03, 0.18, 0.2), dark, [3.31, ly + 0.075, 0.29]),
      );
    }
    return bake(parts);
  }

  private build() {
    const poleGeo = this.poleGeometry();
    const poleMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.35 });
    const lensGeo = new THREE.CircleGeometry(0.125, 12);
    const sideLensGeo = new THREE.CircleGeometry(0.09, 10);
    const stopMat = new THREE.MeshBasicMaterial({ color: "#f0eee6", polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
    const stopGeo = new THREE.PlaneGeometry(3.8, 0.42).rotateX(-Math.PI / 2);

    for (const spec of SIGNAL_INTERSECTIONS) {
      for (const dir of spec.dirs) {
        const fx = Math.sin(dir);
        const fz = Math.cos(dir);
        // Indonesia drives on the LEFT: driver approaches from (fx,fz) looking toward (-fx,-fz).
        // Driver's LEFT side when approaching is up x (-fx, 0, -fz) = (-fz, 0, fx).
        // With yaw = dir, pole local +z faces oncoming traffic (+fx, +fz) and local +x extends right over the road.
        const lx = -fz;
        const lz = fx;
        const px = spec.x + fx * spec.radius + lx * 5.2;
        const pz = spec.z + fz * spec.radius + lz * 5.2;
        const y = this.w.groundAt(px, pz, 999);
        if (y < -2) continue;

        const axis: 0 | 1 = isMainAxis(dir, spec.mainYaw) ? 0 : 1;
        // Pole local +z faces oncoming traffic (along dir)
        const yaw = dir;
        const grp = new THREE.Group();
        grp.position.set(px, y, pz);
        grp.rotation.y = yaw;

        const body = new THREE.Mesh(poleGeo, poleMat);
        body.castShadow = false;
        body.receiveShadow = false;
        grp.add(body);

        // Overhead lenses
        const mkLens = (lx0: number, ly: number, lz0: number, g: THREE.BufferGeometry, m: THREE.Material) => {
          const mesh = new THREE.Mesh(g, m);
          mesh.position.set(lx0, ly, lz0);
          grp.add(mesh);
          return mesh;
        };
        const red = mkLens(3.15, 6.5, 0.25, lensGeo, this.mOffR);
        const yellow = mkLens(3.15, 6.08, 0.25, lensGeo, this.mOffY);
        const green = mkLens(3.15, 5.66, 0.25, lensGeo, this.mOffG);
        // Secondary mast lenses mirrored to same phase (low-overhead motorbike view)
        mkLens(0, 3.65, 0.37, sideLensGeo, this.mOnR).name = "sr";
        mkLens(0, 3.35, 0.37, sideLensGeo, this.mOffY).name = "sy";
        mkLens(0, 3.05, 0.37, sideLensGeo, this.mOffG).name = "sg";

        // Digital countdown timer texture
        const cv = document.createElement("canvas");
        cv.width = 96;
        cv.height = 96;
        const ctx = cv.getContext("2d")!;
        const tex = new THREE.CanvasTexture(cv);
        tex.colorSpace = THREE.SRGBColorSpace;
        const timerMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(0.46, 0.48),
          new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }),
        );
        timerMesh.position.set(2.42, 6.18, 0.2);
        grp.add(timerMesh);

        // Subtle white stop line painted on approaching lane
        const sx = spec.x + fx * (spec.radius + 1.2) + lx * 2.1;
        const sz = spec.z + fz * (spec.radius + 1.2) + lz * 2.1;
        const stop = new THREE.Mesh(stopGeo, stopMat);
        stop.position.set(sx, this.w.groundAt(sx, sz, 999) + 0.14, sz);
        stop.rotation.y = yaw;
        this.group.add(stop);

        this.group.add(grp);
        this.solids.push([px, pz, 0.35, 6]);
        this.poles.push({ spec, axis, px, pz, fx, fz, red, yellow, green, timerTex: tex, timerCtx: ctx, timerMesh, lastKey: "" });
      }
    }
    this.update(0, 0, 0);
  }

  /** Update active LED lenses & countdown digits near the player (fast on mobile) */
  update(timeSec: number, playerX: number, playerZ: number) {
    for (const p of this.poles) {
      const dist = Math.hypot(p.px - playerX, p.pz - playerZ);
      if (dist > 650 && p.lastKey !== "") continue;
      const st = signalStateAt(timeSec, p.spec.offset, p.axis);
      const key = `${st.light}:${st.remain}`;
      if (key === p.lastKey) continue;
      p.lastKey = key;

      const isR = st.light === "red";
      const isY = st.light === "yellow";
      const isG = st.light === "green";
      p.red.material = isR ? this.mOnR : this.mOffR;
      p.yellow.material = isY ? this.mOnY : this.mOffY;
      p.green.material = isG ? this.mOnG : this.mOffG;

      const parent = p.red.parent!;
      const sr = parent.getObjectByName("sr") as THREE.Mesh | undefined;
      const sy = parent.getObjectByName("sy") as THREE.Mesh | undefined;
      const sg = parent.getObjectByName("sg") as THREE.Mesh | undefined;
      if (sr) sr.material = p.red.material;
      if (sy) sy.material = p.yellow.material;
      if (sg) sg.material = p.green.material;

      // Update countdown display digits
      const ctx = p.timerCtx;
      ctx.fillStyle = "#111417";
      ctx.fillRect(0, 0, 96, 96);
      ctx.font = "900 58px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = isR ? "#ff463c" : isY ? "#ffd23f" : "#34e87a";
      ctx.fillText(String(Math.max(0, Math.min(99, st.remain))).padStart(2, "0"), 48, 52);
      p.timerTex.needsUpdate = true;
    }
  }

  /** Used by traffic simulation so vehicles stop cleanly at red lights */
  shouldStop(x: number, z: number, fx: number, fz: number, timeSec: number): boolean {
    for (const s of SIGNAL_INTERSECTIONS) {
      const dx = s.x - x;
      const dz = s.z - z;
      const d = Math.hypot(dx, dz);
      if (d < s.radius - 2 || d > s.radius + 14) continue;
      // Only stop vehicles heading toward the intersection center
      if ((dx * fx + dz * fz) / (d || 1) < 0.72) continue;
      const approachDir = Math.atan2(-fx, -fz);
      const axis: 0 | 1 = isMainAxis(approachDir, s.mainYaw) ? 0 : 1;
      const st = signalStateAt(timeSec, s.offset, axis);
      if (st.light === "red" || (st.light === "yellow" && d > s.radius + 5)) return true;
    }
    return false;
  }
}
