import * as THREE from "three";
import { CH, NX, NZ, Poi, Road, World } from "./world";
import { Ground, rng } from "./ground";
import { Chunks } from "./chunks";
import { Hero } from "./character";
import { Sky } from "./sky";
import { Sound } from "./audio";
import { PLACES, Place, px, pz } from "./places";
import * as Mo from "./models";
import * as Lm from "./landmarks";
import { part, bake, box } from "./geo";
import { loadTextures, surface } from "./materials";
import { KEY, NusaDua, yawToward } from "./nusadua";
import { Birds, Motes, Puffs } from "./fx";
import { Post } from "./post";
import { GfxMode, GfxPreset, GfxProfile, getActiveProfile, loadGfxMode, saveGfxMode, stepDynamicRatio } from "./graphics";
import { TrafficLights } from "./trafficLights";
import { VehicleId, getVehicleSpec, stepAircraftVy } from "./vehicles";
import { HeliRig, buildHeliRig, garudaJetGeo, motoGpGeo, sportsCarGeo } from "./vehicleModels";
import { MAJOR_MONUMENTS, isInsideMajorMonument } from "./monuments";
import { patungGatotkaca, patungNakulaSahadewa, patungNgurahRai } from "./sculptures";
import { computeAutopilot } from "./autopilot";
import { TOLL_GANTRIES, TOLL_GATES, TOLL_TARIF_MOBIL, TOLL_TARIF_MOTOR, TollGateInstance, buildTollGantry, buildTollPlaza, computeTollBarrierLift, isInsideTollPlaza, isTollCrossing, registerTollPlazaDecks, toGateLocal } from "./toll";
import { TOLL_SKIP_ROADS, canAgentUseRoad, checkTollRuleViolation, computeLaneOffset, computeTargetSpeed, isMotoTollRoad } from "./trafficRules";
import { buildNgurahRaiUnderpass, carveNgurahRaiUnderpass, isInsideUnderpassClear } from "./underpass";
import { pickBypassStorefrontKind, storefrontOffset } from "./bypass";
import { buildBypassStorefront } from "./bypassModels";

export type Mission = { stage: "pickup" | "drop"; from: Poi; to: Poi; pay: number; left: number };
export interface Snap {
  phase: "load" | "title" | "play"; riding: boolean; sleeping: boolean; swimming: boolean; speed: number; energy: number; money: number; road: string; village: string; x: number; z: number; yaw: number; alt: number; odo: number;
  temp: number | null; sky: string; hour: number; live: boolean; near: string; canRide: boolean; mission: Mission | null; goalDist: number; goalName: string; stamps: string[]; orders: number; fps: number; streaming: number;
  gfx: GfxMode; gfxActive: GfxPreset; touchUi: boolean; vehicleId: VehicleId; vehicleName: string; isAir: boolean; nearHeli: boolean; autoPilot: boolean;
}
export type WeatherMode = "live" | "clear" | "rain";
interface Agent { on: boolean; ri: number; r: Road; i: number; d: number; dir: number; lane: number; v: number; x: number; y: number; z: number; yaw: number; wait: number; car: boolean; ped: boolean; hop: number; br: boolean }
const lerpA = (a: number, b: number, t: number) => a + (((((b - a) % 6.28318) + 9.42478) % 6.28318) - 3.14159) * t;
const SAVE = "kuta-selatan-v1";

export class Game {
  w = new World(); r: THREE.WebGLRenderer; scene = new THREE.Scene(); cam: THREE.PerspectiveCamera; gr!: Ground; ch!: Chunks; sky!: Sky; hero = new Hero(); snd = new Sound();
  mapCanvas!: HTMLCanvasElement; places: (Place & { x: number; z: number; y: number })[] = [];
  phase: Snap["phase"] = "load"; pos = new THREE.Vector3(); vy = 0; yaw = 0; speed = 0; grounded = true; swim = false; riding = false; sleeping = false; pitch = 0; lean = 0;
  cy = 0; cp = 0.24; dist = 5.2; private camP = new THREE.Vector3(); private lookT = 9;
  keys = new Set<string>(); stick = { x: 0, y: 0 }; stickSprint = false; sprintBtn = false; climbBtn = 0; paused = false; touchUi = typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches;
  energy = 100; money = 50000; stamps: string[] = []; orders = 0; odo = 0; mission: Mission | null = null; route: Float32Array | null = null; goal: { x: number; z: number; name: string } | null = null; autoPilot = false; private routeI = 0; private reT = 0; private stealT = 0;
  live = true; hour = 9; weather: WeatherMode = "live"; private wx = { cloud: 0.3, rain: 0, wind: 12, temp: null as number | null, txt: "Cerah berawan" }; private cloud = 0.3; private rainK = 0;
  vehicleId: VehicleId = "scooter"; private scooter = new THREE.Group(); private vMeshes = new Map<VehicleId, THREE.Object3D>(); private activeHeli!: HeliRig; private padHeli!: HeliRig; private padHeliPos = new THREE.Vector3(KEY.heli[0], 0, KEY.heli[1]); private padHeliYaw = Math.PI * 0.08; private nearHeliPad = false; private sp = { x: 0, z: 0, y: 0, yaw: 0 }; private head!: THREE.SpotLight;
  private agents: Agent[] = []; private meshS: THREE.InstancedMesh[] = []; private meshC: THREE.InstancedMesh[] = []; private meshP: THREE.InstancedMesh[] = []; private agentGlow!: THREE.InstancedMesh; private arrows!: THREE.InstancedMesh; private beams!: THREE.InstancedMesh; private goalBeam!: THREE.Mesh; private blob!: THREE.Mesh;
  private monkeys: { x: number; z: number; yaw: number; t: number; run: number }[] = []; private monkeyMesh!: THREE.InstancedMesh; private flyer!: THREE.Mesh; nd!: NusaDua; signals!: TrafficLights; private tollGates: TollGateInstance[] = []; private tollGlow: THREE.InstancedMesh | null = null; private tollRuleCd = 0; private monumentJets: { mesh: THREE.Mesh; baseY: number; phase: number; amp: number; x: number; z: number }[] = []; private puffs = new Puffs(); private motes = new Motes(); private birds = new Birds(); post: Post; gfx: GfxMode = loadGfxMode(); gfxProfile!: GfxProfile; private maxAgents = 34; private shadowFrame = 0; private shake = 0; private wetT = 0; private air = 0; private zz: THREE.Sprite[] = []; private solids: number[][] = [];
  private o = new THREE.Object3D(); private T = 0; private last = 0; private raf = 0; private emitT = 0; private fps = 60; private pr = 1; private frT = 0; private pending = 0; private near: { t: string; f: () => void } | null = null; private info = { road: "", village: "", t: 0 };
  onSnap: (s: Snap) => void = () => {}; onToast: (m: string, big?: string) => void = () => {};
  private off: (() => void)[] = [];
  private isSoftwareGl = false;
  private disposed = false;

  constructor(public canvas: HTMLCanvasElement) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    this.isSoftwareGl = (() => {
      const gl = this.r.getContext();
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      const gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();
    const nav = navigator as Navigator & { deviceMemory?: number };
    const env = { mobile: matchMedia("(pointer: coarse)").matches, isSoftwareGl: this.isSoftwareGl, deviceMemory: nav.deviceMemory, cores: navigator.hardwareConcurrency };
    this.gfxProfile = getActiveProfile(this.gfx, env);
    this.pr = this.isSoftwareGl ? 1 : Math.min(devicePixelRatio || 1, this.gfxProfile.prMax);
    this.r.setPixelRatio(this.pr);
    this.r.outputColorSpace = THREE.SRGBColorSpace;
    this.r.toneMapping = THREE.ACESFilmicToneMapping;
    this.r.toneMappingExposure = this.isSoftwareGl ? 1.05 : this.gfxProfile.exposure;
    this.r.shadowMap.enabled = !this.isSoftwareGl && this.gfxProfile.shadows;
    this.r.shadowMap.type = THREE.PCFShadowMap;
    this.post = new Post(this.r);
    this.cam = new THREE.PerspectiveCamera(62, 1, 0.25, 9000); this.resize();
    const on = <K extends keyof WindowEventMap>(t: K, f: (e: WindowEventMap[K]) => void) => { window.addEventListener(t, f); this.off.push(() => window.removeEventListener(t, f)); };
    on("resize", () => this.resize());
    on("keydown", (e) => { if (this.phase !== "play" || this.paused || (e.target as HTMLElement).tagName === "INPUT") return; if (["Space", "ArrowUp", "ArrowDown"].includes(e.code)) e.preventDefault(); if (!e.repeat) this.key(e.code); this.keys.add(e.code); });
    on("keyup", (e) => this.keys.delete(e.code)); on("blur", () => { this.keys.clear(); this.stick = { x: 0, y: 0 }; this.stickSprint = false; });
    const save = () => this.save(); on("pagehide", save);
  }
  resize() { const w = innerWidth, h = innerHeight; this.r.setPixelRatio(this.pr); this.r.setSize(w, h); this.cam.aspect = w / h; if (this.phase !== "play") { if (w > 860) this.cam.setViewOffset(w, h, -w * 0.2, 0, w, h); else this.cam.setViewOffset(w, h, 0, h * 0.2, w, h); } else this.cam.clearViewOffset(); this.cam.updateProjectionMatrix(); }

  async load(step: (m: string, f: number) => void) {
    await this.w.load(step); const w = this.w, pause = () => new Promise((r) => setTimeout(r, 0));
    carveNgurahRaiUnderpass(w);
    await loadTextures(); step("Memahat Pulau Peninsula", 0.72); await pause(); this.nd = new NusaDua(w);
    step("Melukis peta dari udara", 0.75); await pause();
    const pf = this.gfxProfile, mobile = matchMedia("(pointer: coarse)").matches;
    this.gr = new Ground(w, this.r, Math.min(mobile || this.isSoftwareGl || pf.id === "low" ? 2048 : 4096, this.r.capabilities.maxTextureSize), pf.hiTexSize, pf.loTexSize, pf.anisotropy);
    this.gr.buildFar(pf.farSimple); this.scene.add(this.gr.farGroup); this.mapCanvas = this.gr.tintSea();
    step("Menyiapkan jalan tol di atas laut", 0.84); await pause();
    this.ch = new Chunks(w, this.gr); this.scene.add(this.ch.group); this.sky = new Sky(this.scene, w); this.ch.skip = (x, z) => this.nd.inside(x, z) || isInsideUnderpassClear(x, z, 2.5); this.ch.lawn = this.nd.lawn;
    this.applyGfxProfile(pf);
    this.bridges(); registerTollPlazaDecks(w.eachBin.bind(w), w.deckBin); this.scene.add(buildNgurahRaiUnderpass(w)); w.buildGraph();
    step("Memanggil pesawat, monyet, dan ojek", 0.9); await pause();
    this.placeAll(); this.nd.build(this.gr, this.ch, (m) => this.scene.add(m)); this.signals = new TrafficLights(w); this.scene.add(this.nd.group, this.signals.group, this.puffs.pts, this.motes.pts, this.birds.mesh); this.solids.push(...this.nd.solids, ...this.signals.solids); this.actors(); this.hooks(); this.scene.add(this.hero.root);
    try { const s = JSON.parse(localStorage.getItem(SAVE) || "null"); if (s) { this.money = s.money; this.stamps = s.stamps || []; this.orders = s.orders || 0; this.odo = s.odo || 0; if (Number.isFinite(s.x)) { this.pos.set(s.x, 0, s.z); } } } catch { /* simpanan rusak diabaikan */ }
    const fresh = !this.pos.x; if (fresh) this.pos.set(8712, 0, 722);
    this.pos.y = Math.max(w.groundAt(this.pos.x, this.pos.z, 999), -0.9); this.yaw = fresh ? Math.PI + 0.12 : this.titleYaw(); this.cy = this.yaw + Math.PI; this.callScooter(true);
    void this.fetchWeather(); const id = setInterval(() => void this.fetchWeather(), 600000); this.off.push(() => clearInterval(id));
    step("Hampir sampai", 0.95); await pause();
    for (let k = 0; k < 16; k++) { this.ch.update(this.pos.x, this.pos.z, 30); if (k % 4 === 3) await pause(); }
    this.phase = "title"; this.last = performance.now(); this.loop(this.last); step("Siap", 1);
  }
  private titleYaw() { // hadap ke darat supaya laut jadi latar
    let best = 0, b = -1e9; for (let k = 0; k < 16; k++) { const a = (k / 16) * 6.283; let s = 0; for (const d of [40, 90, 160]) s += this.w.terrain(this.pos.x + Math.sin(a) * d, this.pos.z + Math.cos(a) * d) - 1.5 * this.w.terrain(this.pos.x - Math.sin(a) * d, this.pos.z - Math.cos(a) * d); if (s > b) { b = s; best = a; } } return best + 0.5;
  }
  play() { this.snd.start(); this.phase = "play"; this.resize(); this.cy = this.yaw; this.cp = 0.22; this.lookT = 9; this.camP.set(0, 0, 0); this.emit(); }
  save() { if (this.phase === "load") return; try { localStorage.setItem(SAVE, JSON.stringify({ money: this.money, stamps: this.stamps, orders: this.orders, odo: Math.round(this.odo), x: this.pos.x, z: this.pos.z })); } catch { /* mode privat */ } }
  dispose() { this.disposed = true; cancelAnimationFrame(this.raf); clearTimeout(this.raf); this.post.dispose(); this.off.forEach((f) => f()); this.r.dispose(); }
  async fetchWeather() {
    try {
      const j = await (await fetch("https://api.open-meteo.com/v1/forecast?latitude=-8.80&longitude=115.17&current=temperature_2m,cloud_cover,precipitation,wind_speed_10m,weather_code&timezone=Asia%2FMakassar")).json(), c = j.current, k = c.weather_code as number;
      this.wx = { cloud: c.cloud_cover / 100, rain: Math.min(1, c.precipitation / 3 + (k >= 61 ? 0.35 : k >= 51 ? 0.12 : 0)), wind: c.wind_speed_10m, temp: c.temperature_2m, txt: k >= 95 ? "Badai petir" : k >= 80 ? "Hujan deras" : k >= 61 ? "Hujan" : k >= 51 ? "Gerimis" : k >= 45 ? "Berkabut" : k === 3 ? "Mendung" : k >= 1 ? "Cerah berawan" : "Cerah" };
    } catch { this.wx.txt = "Cerah berawan"; }
  }

  // ---------- isi dunia ----------
  private bridges() {
    const parts: number[] = [], col: number[] = [], w = this.w, c = new THREE.Color(), tri = (v: number[][], h: string) => { c.set(h); for (const t of v) { parts.push(...t); col.push(c.r, c.g, c.b); } }, quad = (a: number[], b: number[], d: number[], e: number[], h: string) => tri([a, b, d, a, d, e], h);
    const tolLamps: number[][] = [];
    // Spatial index of toll deck segments so inner seams between parallel carriageways omit Jersey barriers
    type TolSeg = { x0: number; y0: number; z0: number; x1: number; y1: number; z1: number; hw: number; r: number };
    const cell = 24, segGrid = new Map<string, TolSeg[]>();
    const gridKey = (cx: number, cz: number) => `${cx},${cz}`;
    for (const dk of w.decks) {
      if (TOLL_SKIP_ROADS.has(dk.r)) continue;
      const ro = w.roads[dk.r];
      if (ro.c !== 0) continue;
      const hw = ro.w / 2 + 0.9, p = dk.p, n = p.length / 3;
      for (let i = 1; i < n; i++) {
        const q = i - 1;
        const seg: TolSeg = { x0: p[q * 3], y0: p[q * 3 + 1], z0: p[q * 3 + 2], x1: p[i * 3], y1: p[i * 3 + 1], z1: p[i * 3 + 2], hw, r: dk.r };
        const cx0 = Math.floor((Math.min(seg.x0, seg.x1) - hw - 4) / cell), cx1 = Math.floor((Math.max(seg.x0, seg.x1) + hw + 4) / cell);
        const cz0 = Math.floor((Math.min(seg.z0, seg.z1) - hw - 4) / cell), cz1 = Math.floor((Math.max(seg.z0, seg.z1) + hw + 4) / cell);
        for (let cx = cx0; cx <= cx1; cx++) for (let cz = cz0; cz <= cz1; cz++) {
          const k = gridKey(cx, cz); let list = segGrid.get(k); if (!list) segGrid.set(k, (list = [])); list.push(seg);
        }
      }
    }
    const isInnerEdge = (ex: number, ey: number, ez: number, selfR: number) => {
      const cx = Math.floor(ex / cell), cz = Math.floor(ez / cell);
      for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) {
        const list = segGrid.get(gridKey(cx + ox, cz + oz));
        if (!list) continue;
        for (const s of list) {
          if (s.r === selfR) continue;
          const dx = s.x1 - s.x0, dz = s.z1 - s.z0, L2 = dx * dx + dz * dz || 1;
          const t = Math.max(0, Math.min(1, ((ex - s.x0) * dx + (ez - s.z0) * dz) / L2));
          const d = Math.hypot(ex - (s.x0 + dx * t), ez - (s.z0 + dz * t));
          const y2 = s.y0 + (s.y1 - s.y0) * t;
          if (d < s.hw + 2.8 && Math.abs(y2 - ey) < 1.65) return true;
        }
      }
      return false;
    };
    for (const dk of w.decks) {
      if (TOLL_SKIP_ROADS.has(dk.r)) continue;
      const ro = w.roads[dk.r], isTol = ro.c === 0, isMotoTol = isMotoTollRoad(dk.r, ro), big = ro.c < 9 || ro.c === 12, hw = ro.w / 2 + (big ? 0.9 : 0.2), p = dk.p, n = p.length / 3, L: number[][] = []; let acc = 0;
      for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1) * 3, b = Math.min(n - 1, i + 1) * 3, dx = p[b] - p[a], dz = p[b + 2] - p[a + 2], l = Math.hypot(dx, dz) || 1; L.push([dz / l, -dx / l]); }
      const at = (i: number, o: number, y: number) => [p[i * 3] + L[i][0] * o, p[i * 3 + 1] + y, p[i * 3 + 2] + L[i][1] * o], th = isTol ? 1.45 : big ? 1.1 : 0.25;
      for (let i = 1; i < n; i++) {
        const q = i - 1, dxS = p[i * 3] - p[q * 3], dzS = p[i * 3 + 2] - p[q * 3 + 2], len = Math.hypot(dxS, dzS);
        const st = (a: number, b: number, y: number, h: string) => quad(at(q, a, y), at(q, b, y), at(i, b, y), at(i, a, y), h);
        if (isTol) {
          const mx = (p[q * 3] + p[i * 3]) * 0.5, my = (p[q * 3 + 1] + p[i * 3 + 1]) * 0.5, mz = (p[q * 3 + 2] + p[i * 3 + 2]) * 0.5;
          const midInPlaza = isInsideTollPlaza(mx, my, mz, 16.5, 2.2);
          const ePos = at(q, hw, 0), ePos2 = at(i, hw, 0);
          const eNeg = at(q, -hw, 0), eNeg2 = at(i, -hw, 0);
          const innerPos = isInnerEdge((ePos[0] + ePos2[0]) * 0.5, (ePos[1] + ePos2[1]) * 0.5, (ePos[2] + ePos2[2]) * 0.5, dk.r);
          const innerNeg = isInnerEdge((eNeg[0] + eNeg2[0]) * 0.5, (eNeg[1] + eNeg2[1]) * 0.5, (eNeg[2] + eNeg2[2]) * 0.5, dk.r);
          const plazaPos = midInPlaza || isInsideTollPlaza((ePos[0] + ePos2[0]) * 0.5, (ePos[1] + ePos2[1]) * 0.5, (ePos[2] + ePos2[2]) * 0.5, 16.5, 2.2);
          const plazaNeg = midInPlaza || isInsideTollPlaza((eNeg[0] + eNeg2[0]) * 0.5, (eNeg[1] + eNeg2[1]) * 0.5, (eNeg[2] + eNeg2[2]) * 0.5, 16.5, 2.2);
          // Slightly widen inner asphalt edges to eliminate hairline sea slits between parallel carriageways
          const wPos = innerPos && !plazaPos ? hw + 0.55 : hw;
          const wNeg = innerNeg && !plazaNeg ? hw + 0.55 : hw;
          st(wPos, -wNeg, 0, "#42454b");
          // Box-girder underside
          const botW = hw * 0.72;
          st(innerNeg ? -wNeg : -botW, innerPos ? wPos : botW, -th, "#949084");
          for (const s of [1, -1]) {
            const inner = s > 0 ? innerPos : innerNeg;
            const inPlz = s > 0 ? plazaPos : plazaNeg;
            const f = (a: number[], b: number[], d: number[], e: number[], h: string) => (s > 0 ? quad(a, b, d, e, h) : quad(e, d, b, a, h));
            if (!inner && !inPlz) {
              // Sloped concrete box-girder soffit wing
              f(at(q, s * hw, -0.35), at(i, s * hw, -0.35), at(i, s * botW, -th), at(q, s * botW, -th), "#ada89b");
              // Outer fascia beam
              f(at(q, s * hw, 0.3), at(i, s * hw, 0.3), at(i, s * hw, -0.35), at(q, s * hw, -0.35), "#c9c4b8");
              // Jersey barrier profile (sloped base + vertical upper parapet + cap)
              f(at(q, s * (hw - 0.12), 1.02), at(i, s * (hw - 0.12), 1.02), at(i, s * hw, 0.3), at(q, s * hw, 0.3), "#d4cfc2");
              f(at(q, s * (hw - 0.56), 0.0), at(i, s * (hw - 0.56), 0.0), at(i, s * (hw - 0.36), 0.34), at(q, s * (hw - 0.36), 0.34), "#c8c2b5");
              f(at(q, s * (hw - 0.36), 0.34), at(i, s * (hw - 0.36), 0.34), at(i, s * (hw - 0.28), 1.02), at(q, s * (hw - 0.28), 1.02), "#dbd6ca");
              st(s > 0 ? hw - 0.12 : -hw + 0.28, s > 0 ? hw - 0.28 : -hw + 0.12, 1.02, "#e5e1d7");
              // Red/white chevron reflector blocks on top of outer Jersey barrier every ~18m
              if (Math.floor((acc + len) / 18) > Math.floor(acc / 18)) {
                const refC = (Math.floor(acc / 18) & 1) ? "#dc2626" : "#f8fafc";
                st(s > 0 ? hw - 0.11 : -hw + 0.29, s > 0 ? hw - 0.29 : -hw + 0.11, 1.05, refC);
              }
            }
            // Crisp toll edge lines outside plazas: cyan stripe for dedicated moto lane / yellow inner / white outer
            if (!inPlz) {
              const e = ro.w / 2 - 0.42;
              const lineCol = isMotoTol ? "#2ca4c4" : inner ? "#e6be36" : "#f0ede4";
              st(s * e + 0.11, s * e - 0.11, 0.035, lineCol);
            }
          }
          if (!midInPlaza) {
            // Center dashed lane line on 2-lane car carriageways
            if (!isMotoTol && Math.floor(acc / 8) % 2 === 0 && ro.w > 5) st(0.09, -0.09, 0.035, "#f0ede4");
            // Moto lane center subtle cyan marker
            if (isMotoTol && Math.floor(acc / 10) % 2 === 0) st(0.14, -0.14, 0.035, "#8ed8eb");
          }
          // Twin cylindrical pile piers + concrete cap beam + waterline splash collar every 34m
          if (Math.floor((acc + len) / 34) > Math.floor(acc / 34)) {
            const X = p[i * 3], Y = p[i * 3 + 1], Z = p[i * 3 + 2], g = w.terrain(X, Z);
            if (Y - g > 2) {
              for (const sd of [1, -1]) {
                const c0 = at(i, sd * (botW + 0.45), -th);
                const c1 = at(i, sd * (botW + 0.45), -th - 0.72);
                const c2 = at(i, -sd * (botW + 0.45), -th - 0.72);
                const c3 = at(i, -sd * (botW + 0.45), -th);
                if (sd > 0) quad(c0, c1, c2, c3, "#b4afa2");
              }
              const pierR = isMotoTol ? 0.62 : 0.78;
              const pierOffsets = isMotoTol ? [0] : [-hw * 0.48, hw * 0.48];
              for (const o of pierOffsets) {
                const P = at(i, o, 0);
                for (let k = 0; k < 6; k++) {
                  const a = k * 1.0472, b = a + 1.0472;
                  quad([P[0] + Math.cos(a) * pierR, Y - th - 0.2, P[2] + Math.sin(a) * pierR], [P[0] + Math.cos(b) * pierR, Y - th - 0.2, P[2] + Math.sin(b) * pierR], [P[0] + Math.cos(b) * pierR, Math.min(0.6, Y - th - 0.2), P[2] + Math.sin(b) * pierR], [P[0] + Math.cos(a) * pierR, Math.min(0.6, Y - th - 0.2), P[2] + Math.sin(a) * pierR], "#b0aba0");
                  if (g < 0.5) {
                    const cr = pierR + 0.2;
                    quad([P[0] + Math.cos(a) * cr, 0.75, P[2] + Math.sin(a) * cr], [P[0] + Math.cos(b) * cr, 0.75, P[2] + Math.sin(b) * cr], [P[0] + Math.cos(b) * cr, g - 1, P[2] + Math.sin(b) * cr], [P[0] + Math.cos(a) * cr, g - 1, P[2] + Math.sin(a) * cr], "#555753");
                  }
                }
              }
            }
          }
          // Bali Mandara curved galvanized streetlights strictly along outer sea edges outside toll plazas
          if (dk.r === 1645 || dk.r === 1651 || dk.r === 1649 || dk.r === 1724 || dk.r === 1658 || dk.r === 1722) {
            if (!innerPos && !midInPlaza && Math.floor((acc + len) / 52) > Math.floor(acc / 52)) {
              const X = p[i * 3], Y = p[i * 3 + 1], Z = p[i * 3 + 2];
              const nearGate = TOLL_GATES.some((tg) => Math.hypot(tg.x - X, tg.z - Z) < 38) || TOLL_GANTRIES.some((gn) => Math.hypot(gn.x - X, gn.z - Z) < 26);
              if (!nearGate) {
                const lp = at(i, hw - 0.18, 0.98);
                tolLamps.push([lp[0], Y + 0.98, lp[2], 1, Math.atan2(-dzS, dxS)]);
              }
            }
          }
        } else {
          // Non-toll bridge deck surface
          st(hw, -hw, 0, big ? "#606164" : ro.c === 10 ? "#a98a60" : "#8f8b82");
          for (const s of [1, -1]) { const f = (a: number[], b: number[], d: number[], e: number[], h: string) => (s > 0 ? quad(a, b, d, e, h) : quad(e, d, b, a, h)); f(at(q, s * hw, big ? 0.85 : 0), at(i, s * hw, big ? 0.85 : 0), at(i, s * hw, -th), at(q, s * hw, -th), "#bdb8ab"); if (big) { f(at(q, s * (hw - 0.3), 0), at(i, s * (hw - 0.3), 0), at(i, s * (hw - 0.3), 0.85), at(q, s * (hw - 0.3), 0.85), "#d2cdbf"); st(s > 0 ? hw : -hw + 0.3, s > 0 ? hw - 0.3 : -hw, 0.85, "#dad5c8"); const e = ro.w / 2 - 0.35; st(s * e + 0.09, s * e - 0.09, 0.03, "#ece9df"); } }
          if (big && Math.floor(acc / 9) % 2 === 0 && ro.w > 5) st(0.08, -0.08, 0.03, "#ece9df");
          st(-hw, hw, -th, "#8c887e");
          if (big && Math.floor((acc + len) / 34) > Math.floor(acc / 34)) { const X = p[i * 3], Y = p[i * 3 + 1], Z = p[i * 3 + 2], g = w.terrain(X, Z); if (Y - g > 2) for (const o of hw > 3 ? [-hw * 0.55, hw * 0.55] : [0]) { const P = at(i, o, 0); for (let k = 0; k < 6; k++) { const a = k * 1.0472, b = a + 1.0472, R = 0.6; quad([P[0] + Math.cos(a) * R, Y - th, P[2] + Math.sin(a) * R], [P[0] + Math.cos(b) * R, Y - th, P[2] + Math.sin(b) * R], [P[0] + Math.cos(b) * R, g - 1, P[2] + Math.sin(b) * R], [P[0] + Math.cos(a) * R, g - 1, P[2] + Math.sin(a) * R], "#aaa598"); } } }
        }
        acc += len;
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(parts, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.receiveShadow = true; this.scene.add(m);
    // Streetlights along Tol Bali Mandara viaduct
    if (tolLamps.length) {
      const lampMesh = this.ch.inst("lamp", tolLamps, this.ch.propMat);
      this.scene.add(lampMesh);
      const bulbG = new THREE.BoxGeometry(0.24, 0.08, 0.62).translate(0, 7.36, 1.9);
      const bulbM = this.ch.inst("b", tolLamps, this.ch.bulbMat, bulbG);
      this.scene.add(bulbM);
      const glowG = new THREE.PlaneGeometry(14, 14).rotateX(-Math.PI / 2).translate(0, -0.82, 2.5);
      const gm = this.ch.inst("g", tolLamps, this.ch.glowMat, glowG);
      gm.renderOrder = 2;
      this.scene.add(gm);
      this.tollGlow = gm;
    }
    this.buildTollGates();
  }
  private buildTollGates() {
    for (const def of TOLL_GATES) {
      const inst = buildTollPlaza(def);
      this.scene.add(inst.group);
      this.tollGates.push(inst);
    }
    for (const gd of TOLL_GANTRIES) {
      this.scene.add(buildTollGantry(gd));
    }
  }
  private spots(x: number, z: number, rad: number, lo: number, hi: number, n: number, gap: number, seed = 1) {
    const r = rng(seed + Math.round(x * 3 + z)), out: number[][] = []; for (let k = 0; k < 900 && out.length < n; k++) { const a = r() * 6.283, d = Math.sqrt(r()) * rad, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, y = this.w.terrain(X, Z); if (y < lo || y > hi || this.w.buildingAt(X, Z, -99) >= 0 || out.some((o) => Math.hypot(o[0] - X, o[2] - Z) < gap)) continue; const q = this.w.nearestRoad(X, Z, 8); if (q && q.d < this.w.roads[q.r].w / 2 + 1.5) continue; out.push([X, y, Z, r() * 6.283]); } return out;
  }
  private inst(geo: THREE.BufferGeometry, list: number[][], shadow = true, mat: THREE.Material = this.ch.propMat) { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)); m.count = list.length; list.forEach(([x, y, z, a, s], i) => { this.o.position.set(x, y, z); this.o.rotation.set(0, a || 0, 0); this.o.scale.setScalar(s || 1); this.o.updateMatrix(); m.setMatrixAt(i, this.o.matrix); }); m.computeBoundingSphere(); m.castShadow = shadow; m.receiveShadow = shadow; this.scene.add(m); return m; }
  private placeAll() {
    const w = this.w;
    for (const p of PLACES) {
      let x = px(p), z = pz(p);
      if (p.id === "tol") { let b = 1e9, X = x, Z = z; for (const d of w.decks) if (w.roads[d.r].c === 0) for (let i = 0; i < d.p.length; i += 3) { const q = Math.hypot(d.p[i] - x, d.p[i + 2] - z); if (q < b && w.terrain(d.p[i], d.p[i + 2]) < -3) { b = q; X = d.p[i]; Z = d.p[i + 2]; } } x = X; z = Z; }
      else if (w.terrain(x, z) < 0.7 || w.buildingAt(x, z, -99) >= 0) spiral: for (let d = 6; d < 260; d += 7) for (let a = 0; a < 6.28; a += 0.35) { const X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (w.terrain(X, Z) > 0.7 && w.buildingAt(X, Z, -99) < 0) { x = X; z = Z; break spiral; } }
      if (p.beach && w.terrain(x, z) > 5) find: for (let d = 10; d < 280; d += 8) for (let a = 0; a < 6.28; a += 0.25) { const X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, h = w.terrain(X, Z); if (h > 0.9 && h < 3 && w.buildingAt(X, Z, -99) < 0) { x = X; z = Z; break find; } }
      this.places.push({ ...p, x, z, y: w.groundAt(x, z, 999) });
    }
    const P = (id: string) => this.places.find((p) => p.id === id)!, vc = this.ch.propMat, stone = surface("coral", 0.3, { lum: 0.6, grime: 0.6 }), white = surface("asphalt", 0.3, { lum: 0.7, grime: 0.7, normal: 0.4 }), copper = surface("rock", 0.12, { lum: 0.42, grime: 0.8, normal: 0.3, rough: 0.5, metal: 0.45 });
    const add = (g: THREE.BufferGeometry, x: number, z: number, a: number, dy = 0, s = 1, mat: THREE.Material = vc) => { const m = new THREE.Mesh(g, mat); m.position.set(x, w.terrain(x, z) + dy, z); m.rotation.y = a; m.scale.setScalar(s); m.castShadow = m.receiveShadow = true; this.scene.add(m); return m; };
    // GWK: alas 46 m + patung 75 m, menghadap Lotus Pond
    const gx = 757, gz = 2041, parts = Lm.gwk(), grp = new THREE.Group();
    for (const [g, mat] of [[parts.stone, white], [parts.metal, copper]] as [THREE.BufferGeometry, THREE.Material][]) { const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; grp.add(m); }
    let gy = -1e9; for (let i = 0; i < w.nb; i++) if (w.bk[i] === 5) for (let k = w.bs[i]; k < w.bs[i + 1]; k++) gy = Math.max(gy, w.terrain(w.bp[k * 2], w.bp[k * 2 + 1]));
    grp.rotation.y = Math.atan2(508 - gx, 1647 - gz); /* muka ke Lotus Pond (barat laut) */ grp.position.set(gx, (gy > 40 ? gy : w.terrain(gx, gz)) - 0.3, gz); this.scene.add(grp); this.solids.push([gx, gz, 34, 48]);
    
    // pura
    const temples: number[][] = [], gates: number[][] = [], pj: number[][] = []; for (const p of w.pois) if (p.k === "p") { const s = this.spots(p.x, p.z, 22, 0.8, 300, 2, 9, 5); if (s[0]) { temples.push([s[0][0], s[0][1] - 0.3, s[0][2], s[0][3], 0.8]); this.solids.push([s[0][0], s[0][2], 2, 12]); } if (s[1]) gates.push([s[1][0], s[1][1] - 0.2, s[1][2], Math.atan2(p.x - s[1][0], p.z - s[1][2]), 0.65]); }
    const u = P("uluwatu"); const tip = [-8296, 3755]; add(Lm.uluwatu(), tip[0], tip[1], Math.PI / 2, -0.4, 1.15, stone); this.solids.push([tip[0], tip[1], 8, 12]); add(Lm.kecak(), tip[0] - 6, tip[1] + 42, Math.PI / 2, -0.2, 1, stone); gates.push([u.x + 28, w.terrain(u.x + 28, u.z + 8) - 0.3, u.z + 8, Math.PI / 2, 1.1]);
    this.inst(Mo.meruGeo(5), temples); this.inst(Mo.gateGeo(), gates);
    for (const p of this.places) if (!["bandara", "tol", "peninsula", "waterblow", "itdc", "bc"].includes(p.id)) for (const s of this.spots(p.x, p.z, 45, 1.5, 300, 4, 14, 8)) pj.push([s[0], s[1], s[2], s[3]]); this.inst(Mo.penjorGeo(), pj);
    // pantai
    const um: number[][][] = [[], [], []], jk: number[][][] = [[], [], []];
    for (const p of this.places) { if (p.beach) this.spots(p.x, p.z, p.id === "jimbaran" || p.id === "pandawa" ? 230 : 110, 0.45, 2.6, p.id === "jimbaran" ? 40 : 18, 7, 3).forEach((s, i) => um[i % 3].push([s[0], s[1], s[2], s[3]])); if (["jimbaran", "kedonganan", "geger", "tanjung", "pandawa"].includes(p.id)) this.spots(p.x + (p.id === "kedonganan" ? -90 : 0), p.z, 230, -2.6, -0.5, p.id === "kedonganan" ? 34 : 12, 9, 4).forEach((s, i) => jk[i % 3].push([s[0], -0.25, s[2], s[3]])); }
    ["#f0688c", "#ffd25e", "#5fa8e6"].forEach((c, i) => this.inst(Mo.umbrellaGeo(c), um[i])); ["#2d74b8", "#d9433c", "#2f9a62"].forEach((c, i) => this.inst(Mo.jukungGeo(c), jk[i]));
    // Pandawa di kaki tebing
    const cliff = (id: string, dist: number, count: number, gap: number, build: (x: number, z: number, yaw: number, i: number) => void) => {
      const p = P(id); let ang = 0, rise = 0; for (let a = 0; a < 6.28; a += 0.12) { const h = w.terrain(p.x + Math.cos(a) * dist, p.z + Math.sin(a) * dist) - p.y; if (h > rise) { rise = h; ang = a; } }
      const yaw = ang + Math.PI, ux = Math.cos(ang + Math.PI / 2), uz = Math.sin(ang + Math.PI / 2);
      for (let i = 0; i < count; i++) { const o = (i - (count - 1) / 2) * gap, x = p.x + Math.cos(ang) * dist + ux * o, z = p.z + Math.sin(ang) * dist + uz * o; if (w.terrain(x, z) > 0.4) build(x, z, yaw, i); }
    };
    const sash = ["#c9a4d4", "#f4f1ea", "#e7d27a", "#d98a3a", "#7eb0d8", "#f4f1ea"];
    cliff("pandawa", 48, 6, 13, (x, z, yaw, i) => { add(Lm.niche(sash[i], i === 2 ? 1.12 : 1), x, z, yaw, -0.8, 1, stone); this.solids.push([x, z, 3, 12]); });
    cliff("melasti", 70, 1, 1, (x, z, yaw) => add(Mo.gateGeo(12), x, z, yaw, -0.4, 1.4, stone));
    cliff("padang", 28, 1, 1, (x, z, yaw) => { add(Lm.padangGap(), x, z, yaw, -1, 1, stone); this.solids.push([x, z, 4, 14]); });
    { const q = P("puja"), yaw = (w.nearestRoad(q.x, q.z, 80)?.yaw ?? 0.4) + Math.PI / 2; add(Lm.puja(), q.x - Math.sin(yaw) * 28, q.z - Math.cos(yaw) * 28, yaw, -0.3, 1, vc); }
    { const j = P("jimbaran"), row = Lm.warungRow(); let made = 0; for (let k = 0; k < 900 && made < 3; k++) { const q = this.spots(j.x, j.z, 60 + k * 0.3, 1.5, 4.5, 1, 1, 50 + k)[0]; if (!q) continue; for (let a = 0; a < 3.14; a += 0.26) { let ok = true; for (let n = -3; n <= 3 && ok; n++) { const X = q[0] + Math.cos(a) * n * 7.2, Z = q[2] - Math.sin(a) * n * 7.2, h = w.terrain(X, Z); ok = h > 1.4 && Math.abs(h - q[1]) < 0.35 && w.buildingAt(X, Z, -99) < 0 && !w.nearestRoad(X, Z, 5) && Math.hypot(X - j.x, Z - j.z) > 13; } if (ok) { add(row, q[0], q[2], a, 0, 1, vc); made++; k += 60; break; } } } }
    add(Lm.terminal(), 520, -5750, 0.08, 0, 1, vc);
    // pesawat: terbengkalai di Kutuh, terparkir di bandara
    const ab = add(Mo.planeGeo("#cfcabd", true), px({ lon: 115.18762 }), pz({ lat: -8.83178 }), 1.1, 2.3); this.solids.push([ab.position.x, ab.position.z, 3, 6]);
    const planes: number[][][] = [[], [], []]; const apr = w.areas.filter((a) => a.k === 11), inA = (X: number, Z: number) => apr.some((a) => { let c = false; const q = a.p; for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) if (q[i + 1] > Z !== q[j + 1] > Z && X < ((q[j] - q[i]) * (Z - q[i + 1])) / (q[j + 1] - q[i + 1]) + q[i]) c = !c; return c; }); for (let k = 0, X = -400; X < 1900 && k < 18; X += 46) { let Z = 1e9; for (let z = -5900; z < -5350; z += 5) if (inA(X, z) && inA(X, z + 45) && w.buildingAt(X, z, -99) < 0) { Z = z + 24; break; } if (Z < 0 && w.buildingAt(X, Z - 18, -99) < 0) { k++; planes[k % 3].push([X, w.terrain(X, Z) + 3.6, Z, Math.PI]); this.solids.push([X, Z, 4, 8]); } }
    ["#1f5fa8", "#c9342f", "#2c8b7d"].forEach((c, i) => this.inst(Mo.planeGeo(c), planes[i])); add(Mo.towerGeo(), 960, -5520, 0); this.solids.push([960, -5520, 4, 40]);
    this.flyer = new THREE.Mesh(Mo.planeGeo("#d9433c"), vc); this.scene.add(this.flyer);
    // monyet
    const mk = this.spots(u.x + 20, u.z, 75, 5, 200, 16, 3, 6); this.monkeys = mk.map((s) => ({ x: s[0], z: s[2], yaw: s[3], t: 0, run: 0 })); this.monkeyMesh = this.inst(Mo.monkeyGeo(), mk); this.monkeyMesh.frustumCulled = false;
    // cahaya cap paspor
    const bm = (c: string) => { const m = new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying float vH;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvH=uv.y;"); s.vertexShader = "#define USE_UV\n" + s.vertexShader; s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vH;").replace("#include <opaque_fragment>", "diffuseColor.a*=pow(1.-vH,2.)*.6;\n#include <opaque_fragment>"); }; return m; };
    const cg = new THREE.CylinderGeometry(2.2, 2.2, 70, 20, 1, true).translate(0, 35, 0); this.beams = this.inst(cg, this.places.map((p) => [p.x, p.y, p.z]), false, bm("#ff7fa3")); this.beams.renderOrder = 3; this.goalBeam = new THREE.Mesh(cg, bm("#ffc93c")); this.goalBeam.renderOrder = 3; this.goalBeam.visible = false; this.scene.add(this.goalBeam);
    this.buildMajorMonuments(white, stone);
    // 2.B Landmark yang belum dibentuk: Unud, Pasifika, Kedonganan, Suluban, Green Bowl, Pura Geger, Tanjung Benoa & bale pantai lain
    const seaYaw = (x: number, z: number, dist = 70) => {
      let best = 0, low = 1e9;
      for (let a = 0; a < 6.283; a += 0.2) {
        const h = w.terrain(x + Math.sin(a) * dist, z + Math.cos(a) * dist);
        if (h < low) { low = h; best = a; }
      }
      return best;
    };
    const roadYaw = (x: number, z: number, r = 100) => {
      const q = w.nearestRoad(x, z, r);
      return q ? Math.atan2(q.x - x, q.z - z) : 0;
    };
    const skipZones: [number, number, number][] = [];
    // Universitas Udayana — Gedung Rektorat (Bukit Jimbaran)
    {
      const ux = 1364, uz = 301, yaw = roadYaw(ux, uz, 140);
      add(Lm.unudRektorat(), ux, uz, yaw, -0.35, 1, vc);
      this.solids.push([ux, uz, 15, 22]);
      skipZones.push([ux, uz, 30]);
    }
    // Museum Pasifika (ITDC Nusa Dua)
    {
      const p = P("pasifika"), yaw = roadYaw(p.x, p.z, 120);
      add(Lm.museumPasifika(), p.x, p.z, yaw, -0.2, 1, vc);
      this.solids.push([p.x, p.z, 12, 14]);
      skipZones.push([p.x, p.z, 26]);
    }
    // Pasar Ikan Kedonganan (menghadap laut barat)
    {
      const p = P("kedonganan"), yaw = seaYaw(p.x, p.z, 90);
      const kx = p.x + Math.sin(yaw) * 18, kz = p.z + Math.cos(yaw) * 18;
      add(Lm.pasarKedonganan(), kx, kz, yaw, -0.25, 1, vc);
      this.solids.push([kx, kz, 11, 8]);
      skipZones.push([kx, kz, 28]);
    }
    // Pantai Suluban / Blue Point (gua karang & dek peselancar)
    {
      const p = P("suluban"), yaw = seaYaw(p.x, p.z, 65);
      add(Lm.sulubanCave(), p.x, p.z, yaw, -1.1, 1, stone);
      this.solids.push([p.x + Math.cos(yaw) * 7, p.z - Math.sin(yaw) * 7, 4, 12]);
      this.solids.push([p.x - Math.cos(yaw) * 7, p.z + Math.sin(yaw) * 7, 4, 12]);
    }
    // Pantai Green Bowl (gua batu kapur lebar & tangga tebing)
    {
      const p = P("greenbowl"), yaw = seaYaw(p.x, p.z, 65);
      add(Lm.greenBowlCave(), p.x, p.z, yaw, -1.1, 1, stone);
      this.solids.push([p.x, p.z, 4, 10]);
    }
    // Pura Geger Dalem Pemutih (di atas karang menghadap laut)
    {
      const gx = 7112, gz = 2646, yaw = seaYaw(gx, gz, 90);
      add(Lm.puraGeger(), gx, gz, yaw, -0.3, 1, stone);
      this.solids.push([gx, gz, 6.5, 11]);
      skipZones.push([gx, gz, 15]);
    }
    // Tanjung Benoa Watersport Pier & Bale
    {
      const p = P("tanjung"), yaw = seaYaw(p.x, p.z, 85);
      const tx = p.x + Math.sin(yaw) * 4, tz = p.z + Math.cos(yaw) * 4;
      const shoreY = Math.max(1.0, w.terrain(p.x, p.z), w.terrain(tx, tz));
      const m = new THREE.Mesh(Lm.tanjungPier(), vc);
      m.position.set(tx, shoreY - 0.1, tz);
      m.rotation.y = yaw;
      m.castShadow = m.receiveShadow = true;
      this.scene.add(m);
    }
    // Bale pantai & rak papan selancar untuk pantai ikonik lain yang belum punya bangunan khas
    const bales: [string, string][] = [["balangan", "#f0688c"], ["dreamland", "#38a3c7"], ["bingin", "#ee7a2d"], ["tegalwangi", "#2f9a62"], ["nyang", "#f5c43d"]];
    for (const [id, col] of bales) {
      const p = P(id), yaw = seaYaw(p.x, p.z, 65);
      add(Lm.beachBale(col), p.x, p.z, yaw, -0.1, 1, vc);
    }
    this.buildBypassStorefronts(skipZones);
    this.ch.skipBld = (x, z) => {
      if (skipZones.some(([sx, sz, r]) => Math.hypot(x - sx, z - sz) < r)) return true;
      // Exclude spurious OSM building footprints floating over the sea across Tol Bali Mandara (e.g. #72042)
      if (w.terrain(x, z) < -1.0) {
        const nr = w.nearestRoad(x, z, 32);
        if (nr && w.roads[nr.r].c === 0) return true;
      }
      return false;
    };
  }
  private buildBypassStorefronts(skipZones: [number, number, number][]) {
    const w = this.w;
    const grp = new THREE.Group();
    const placed: [number, number][] = [];
    let slot = 0;

    const hasOppositeMedian = (mx: number, mz: number, ox: number, oz: number, ux: number, uz: number, selfIdx: number) => {
      let found = false;
      w.eachBin(mx - 20, mz - 20, mx + 20, mz + 20, (b) => {
        if (found) return;
        const l = w.roadBin[b];
        for (let t = 0; t < l.length; t += 2) {
          const oi = l[t];
          if (oi === selfIdx) continue;
          const o = w.roads[oi];
          if (o.br || o.c !== 1 || !o.ow) continue;
          const seg = l[t + 1] * 2;
          const ax = o.p[seg], az = o.p[seg + 1];
          const dx = o.p[seg + 2] - ax, dz = o.p[seg + 3] - az;
          const L = Math.hypot(dx, dz) || 1;
          if ((ux * dx + uz * dz) / L > -0.6) continue;
          const proj = Math.max(0, Math.min(1, ((mx - ax) * dx + (mz - az) * dz) / (L * L)));
          const px = ax + dx * proj, pz = az + dz * proj;
          const sideDot = (px - mx) * ox + (pz - mz) * oz;
          if (sideDot >= 4.5 && sideDot <= 19.0) { found = true; return; }
        }
      });
      return found;
    };

    const nearOtherRoad = (px: number, pz: number, radius: number, selfIdx: number) => {
      let hit = false;
      w.eachBin(px - radius, pz - radius, px + radius, pz + radius, (b) => {
        if (hit) return;
        const l = w.roadBin[b];
        for (let t = 0; t < l.length; t += 2) {
          const oi = l[t];
          if (oi === selfIdx) continue;
          const o = w.roads[oi];
          if (o.c > 6) continue;
          const seg = l[t + 1] * 2;
          const ax = o.p[seg], az = o.p[seg + 1];
          const dx = o.p[seg + 2] - ax, dz = o.p[seg + 3] - az;
          const L2 = dx * dx + dz * dz || 1;
          const proj = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L2));
          if (Math.hypot(px - (ax + dx * proj), pz - (az + dz * proj)) < radius) { hit = true; return; }
        }
      });
      return hit;
    };

    for (let ri = 0; ri < w.roads.length; ri++) {
      const ro = w.roads[ri];
      if (!ro.bp) continue;
      let acc = 24;
      for (let k = 2; k < ro.p.length; k += 2) {
        const ax = ro.p[k - 2], az = ro.p[k - 1];
        const dx = ro.p[k] - ax, dz = ro.p[k + 1] - az;
        const L = Math.hypot(dx, dz) || 1;
        const ux = dx / L, uz = dz / L;
        const nx = dz / L, nz = -dx / L;
        for (; acc < L; acc += 56) {
          const px = ax + ux * acc, pz = az + uz * acc;
          for (const sd of [-1, 1]) {
            const ox = nx * sd, oz = nz * sd;
            if (hasOppositeMedian(px, pz, ox, oz, ux, uz, ri)) continue;
            const kind = pickBypassStorefrontKind(slot);
            const off = storefrontOffset(ro.w, kind);
            const sx = px + ox * off, sz = pz + oz * off;
            const sy = w.terrain(sx, sz);
            if (sy < 0.7 || isInsideUnderpassClear(sx, sz, 28) || isInsideMajorMonument(sx, sz, 8)) continue;
            if (Math.abs(w.terrain(sx + 6, sz) - sy) > 2.2) continue;
            if (Math.abs(w.terrain(sx, sz + 6) - sy) > 2.2) continue;
            if (placed.some(([p0, p1]) => Math.hypot(sx - p0, sz - p1) < 42)) continue;
            const frontX = px + ox * (ro.w * 0.5 + 3.5), frontZ = pz + oz * (ro.w * 0.5 + 3.5);
            if (nearOtherRoad(sx, sz, 11.0, ri) || nearOtherRoad(frontX, frontZ, 8.5, ri)) continue;

            const m = buildBypassStorefront(kind, slot++);
            m.position.set(sx, sy - 0.08, sz);
            // Storefront front (+Z) faces back toward the carriageway (-ox, -oz)
            m.rotation.y = Math.atan2(-ox, -oz);
            grp.add(m);
            placed.push([sx, sz]);
            // Offset clear circle slightly away from road so the 2 m white sidewalk stays intact
            skipZones.push([sx + ox * 0.6, sz + oz * 0.6, 8.2]);
            skipZones.push([sx + ux * 4.5 + ox * 1.2, sz + uz * 4.5 + oz * 1.2, 7.2]);
            skipZones.push([sx - ux * 4.5 + ox * 1.2, sz - uz * 4.5 + oz * 1.2, 7.2]);
            if (kind !== "pertamina") {
              this.solids.push([sx, sz, 4.4, 8.5]);
            }
          }
        }
        acc -= L;
      }
    }
    this.scene.add(grp);
  }
  private buildMajorMonuments(smoothMat: THREE.Material, stoneMat: THREE.Material) {
    const w = this.w;
    const grp = new THREE.Group();
    const waterMat = new THREE.MeshStandardMaterial({ color: "#1d8c94", roughness: 0.08, metalness: 0.14, transparent: true, opacity: 0.9 });
    const floorMat = new THREE.MeshStandardMaterial({ color: "#153d42", roughness: 0.9 });
    const jetMat = new THREE.MeshBasicMaterial({ color: "#e6f8ff", transparent: true, opacity: 0.68, depthWrite: false });
    const lawnMat = new THREE.MeshStandardMaterial({ color: "#4f8434", roughness: 0.92 });
    const curbMat = new THREE.MeshStandardMaterial({ color: "#d5cebf", roughness: 0.85 });
    const rim = (rIn: number, rOut: number, h: number, seg = 36) => {
      const sh = new THREE.Shape();
      sh.absarc(0, 0, rOut, 0, Math.PI * 2, false);
      const hole = new THREE.Path();
      hole.absarc(0, 0, rIn, 0, Math.PI * 2, true);
      sh.holes.push(hole);
      return new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: seg }).rotateX(-Math.PI / 2);
    };
    const makeIsland = (x: number, y: number, z: number, outerR: number, poolR: number) => {
      const lawn = new THREE.Mesh(new THREE.RingGeometry(poolR + 0.3, outerR - 0.1, 40).rotateX(-Math.PI / 2), lawnMat);
      lawn.position.set(x, y + 0.2, z); lawn.receiveShadow = true; grp.add(lawn);
      const oc = new THREE.Mesh(rim(outerR - 0.25, outerR + 0.35, 0.4), curbMat);
      oc.position.set(x, y + 0.02, z); oc.receiveShadow = true; oc.castShadow = true; grp.add(oc);
      const pc = new THREE.Mesh(rim(poolR - 0.1, poolR + 0.55, 0.6), curbMat);
      pc.position.set(x, y + 0.02, z); pc.receiveShadow = true; pc.castShadow = true; grp.add(pc);
      const pf = new THREE.Mesh(new THREE.CircleGeometry(poolR, 36).rotateX(-Math.PI / 2), floorMat);
      pf.position.set(x, y + 0.14, z); grp.add(pf);
      const pool = new THREE.Mesh(new THREE.CircleGeometry(poolR, 36).rotateX(-Math.PI / 2), waterMat);
      pool.position.set(x, y + 0.5, z); pool.receiveShadow = true; grp.add(pool);
    };
    const addJet = (jx: number, jy: number, jz: number, h: number, r: number, phase: number, rx = 0, rz = 0) => {
      const j = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7).translate(0, h * 0.5, 0), jetMat);
      j.position.set(jx, jy, jz);
      j.rotation.set(rx, 0, rz);
      grp.add(j);
      this.monumentJets.push({ mesh: j, baseY: jy, phase, amp: 0.16, x: jx, z: jz });
    };
    const addRingPlants = (x: number, y: number, z: number, rad: number, count: number, scale: number) => {
      const pts: number[][] = [];
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        pts.push([x + Math.cos(a) * rad, y + 0.16, z + Math.sin(a) * rad, scale, a, 0.68]);
      }
      const m = this.ch.inst("boug", pts, this.ch.plantMat);
      m.castShadow = true;
      grp.add(m);
    };
    const spoutGeo = bake([
      part(box(0.55, 0.6, 0.65), "#cfc7b2", [0, 0.3, 0]),
      part(new THREE.SphereGeometry(0.32, 8, 6), "#dcd4c0", [0, 0.68, 0.15]),
      part(box(0.18, 0.28, 0.45), "#c9c0aa", [0, 0.55, 0.42], [0.4, 0, 0]),
    ]);
    for (const mm of MAJOR_MONUMENTS) {
      const my = w.terrain(mm.x, mm.z);
      if (mm.id === "ngurah_rai") {
        // Bundaran Ngurah Rai: kolam cermin + 17 pancuran air simbol 17 Agustus + patung 19,45 m
        makeIsland(mm.x, my, mm.z, 20.5, 13.5);
        const st = new THREE.Mesh(patungNgurahRai(), smoothMat);
        st.position.set(mm.x, my + 0.28, mm.z);
        st.rotation.y = yawToward(mm.x, mm.z, 2069, -5655); // menghadap Barat/bandara
        st.castShadow = st.receiveShadow = true;
        grp.add(st);
        for (let i = 0; i < 17; i++) {
          const a = (i / 17) * Math.PI * 2;
          addJet(mm.x + Math.sin(a) * 10.6, my + 0.5, mm.z + Math.cos(a) * 10.6, 3.3, 0.22, i * 0.4, Math.cos(a) * -0.24, Math.sin(a) * 0.24);
        }
        addRingPlants(mm.x, my, mm.z, 17.2, 18, 0.78);
        const fr: number[][] = [];
        for (let i = 0; i < 4; i++) {
          const a = Math.PI / 4 + (i * Math.PI) / 2;
          fr.push([mm.x + Math.cos(a) * 18.2, my + 0.16, mm.z + Math.sin(a) * 18.2, 0.85, a, 0.85]);
        }
        const fm = this.ch.inst("frangi", fr, this.ch.plantMat); fm.castShadow = true; grp.add(fm);
      } else if (mm.id === "gatotkaca") {
        // Taman Satria Gatotkaca ("Patung Kuda"): kolam teratai + 8 pancuran kepala gajah + kereta 6 kuda
        makeIsland(mm.x, my, mm.z, 15.2, 10.2);
        const st = new THREE.Mesh(patungGatotkaca(), smoothMat);
        st.position.set(mm.x, my + 0.26, mm.z);
        st.rotation.y = yawToward(mm.x, mm.z, 1650, -5690); // menghadap pintu keluar bandara
        st.castShadow = st.receiveShadow = true;
        grp.add(st);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const sx = mm.x + Math.sin(a) * 10.1, sz = mm.z + Math.cos(a) * 10.1;
          const sp = new THREE.Mesh(spoutGeo, stoneMat);
          sp.position.set(sx, my + 0.42, sz);
          sp.rotation.y = a + Math.PI;
          sp.castShadow = true;
          grp.add(sp);
          addJet(mm.x + Math.sin(a) * 9.55, my + 0.62, mm.z + Math.cos(a) * 9.55, 2.8, 0.18, i * 0.65, Math.cos(a) * -0.58, Math.sin(a) * 0.58);
        }
        addRingPlants(mm.x, my, mm.z, 13.0, 12, 0.7);
      } else {
        // Simpang Nakula & Sahadewa (Jimbaran): kolam teratai & patung si kembar Pandawa
        makeIsland(mm.x, my, mm.z, 8.8, 5.8);
        const st = new THREE.Mesh(patungNakulaSahadewa(), smoothMat);
        st.position.set(mm.x, my + 0.24, mm.z);
        st.rotation.y = yawToward(mm.x, mm.z, 720, -1040); // menghadap arah datang Bypass/Jl. Uluwatu
        st.castShadow = st.receiveShadow = true;
        grp.add(st);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          addJet(mm.x + Math.sin(a) * 4.5, my + 0.5, mm.z + Math.cos(a) * 4.5, 2.2, 0.16, i * 0.5, Math.cos(a) * -0.26, Math.sin(a) * 0.26);
        }
        addRingPlants(mm.x, my, mm.z, 7.4, 8, 0.58);
      }
      this.solids.push([mm.x, mm.z, mm.solidR, mm.solidH]);
    }
    this.scene.add(grp);
  }
  private actors() {
    const vc = this.ch.propMat;
    const scGrp = new THREE.Group();
    const S = new THREE.Mesh(Mo.scooterGeo("#f5b21e"), new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.08 })); S.castShadow = true; scGrp.add(S);
    // boks antar bertanda bulan
    const bx = new THREE.Mesh(bake([part(box(0.42, 0.36, 0.4), "#28467f", [0, 1.1, -0.72]), part(box(0.44, 0.05, 0.42), "#ffffff", [0, 1.3, -0.72])]), vc); bx.castShadow = true; scGrp.add(bx);
    this.scooter.add(scGrp); this.vMeshes.set("scooter", scGrp);

    const carMesh = new THREE.Mesh(sportsCarGeo(), new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.06 }));
    carMesh.castShadow = carMesh.receiveShadow = true; carMesh.visible = false;
    this.scooter.add(carMesh); this.vMeshes.set("sports", carMesh);

    const motoMesh = new THREE.Mesh(motoGpGeo(), new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.34, clearcoat: 0.9, clearcoatRoughness: 0.08 }));
    motoMesh.castShadow = motoMesh.receiveShadow = true; motoMesh.visible = false;
    this.scooter.add(motoMesh); this.vMeshes.set("motogp", motoMesh);

    const jetMesh = new THREE.Mesh(garudaJetGeo(), new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.32, clearcoat: 0.85, clearcoatRoughness: 0.1 }));
    jetMesh.castShadow = jetMesh.receiveShadow = true; jetMesh.visible = false;
    this.scooter.add(jetMesh); this.vMeshes.set("garuda", jetMesh);

    this.activeHeli = buildHeliRig();
    this.activeHeli.group.visible = false;
    this.scooter.add(this.activeHeli.group); this.vMeshes.set("heli", this.activeHeli.group);

    this.scene.add(this.scooter);

    // Helikopter terparkir permanen di helipad Pulau Peninsula
    this.padHeli = buildHeliRig();
    const hy = this.w.groundAt(KEY.heli[0], KEY.heli[1], 999) + 0.05;
    this.padHeliPos.set(KEY.heli[0], hy, KEY.heli[1]);
    this.padHeli.group.position.copy(this.padHeliPos);
    this.padHeli.group.rotation.y = this.padHeliYaw;
    this.scene.add(this.padHeli.group);

    this.head = new THREE.SpotLight("#ffe9bd", 0, 60, 0.55, 0.6, 1.3); this.head.position.set(0, 1.05, 0.55); this.head.target.position.set(0, -0.6, 14); this.scooter.add(this.head, this.head.target);
    const im = (g: THREE.BufferGeometry, n: number) => { const m = new THREE.InstancedMesh(g, vc, n); m.frustumCulled = false; m.castShadow = true; m.count = 0; this.scene.add(m); return m; };
    [["#d8392f", "#e9643f", "#222831"], ["#20242c", "#38a169", "#ffffff"], ["#eceff2", "#3d6fd1", "#d63c3c"], ["#3c78c4", "#f1f1ee", "#f0c13b"]].forEach(([a, b, c]) => this.meshS.push(im(Mo.scooterGeo(a, { shirt: b, helm: c }), 40)));
    for (const k of [0, 1, 2] as const) this.meshC.push(im(Mo.carGeo(k), 30)); const cc = ["#f4f5f6", "#d9dce0", "#30343b", "#a6251f", "#7e8790", "#f4f5f6", "#c4a16a"]; for (const m of this.meshC) for (let i = 0; i < 30; i++) m.setColorAt(i, new THREE.Color(cc[(i * 5) % 7]));
    [["#f2f2ee", "#b87a50", "#7a2f3d", true], ["#ef8f3a", "#e8b08c", "#3a6ea5", false], ["#ffffff", "#a86c45", "#d3a63d", true], ["#5ab4a0", "#efc2a2", "#e8dcc0", false]].forEach(([a, b, c, h]) => this.meshP.push(im(Mo.pedGeo(a as string, b as string, c as string, h as boolean), 14)));
    for (let i = 0; i < 64; i++) this.agents.push({ on: false, ri: 0, r: this.w.roads[0], i: 0, d: 0, dir: 1, lane: 0, v: 0, x: 0, y: 0, z: 0, yaw: 0, wait: 0, car: i % 8 === 1 || i % 8 === 4, ped: i % 8 === 2 || i % 8 === 5 || i % 8 === 7, hop: 0, br: false });
    this.agentGlow = new THREE.InstancedMesh(new THREE.PlaneGeometry(4.5, 9).rotateX(-Math.PI / 2).translate(0, 0.15, 6), this.ch.glowMat, 64); this.agentGlow.frustumCulled = false; this.agentGlow.count = 0; this.agentGlow.renderOrder = 2; this.scene.add(this.agentGlow);
    this.arrows = new THREE.InstancedMesh(Mo.arrowGeo(), new THREE.MeshBasicMaterial({ color: "#ffc93c", side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -20 }), 14); this.arrows.count = 0; this.arrows.frustumCulled = false; this.scene.add(this.arrows);
    this.blob = new THREE.Mesh(new THREE.CircleGeometry(0.34, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#000", transparent: true, opacity: 0.1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); this.scene.add(this.blob);
    const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!; g.font = "800 104px 'Grandstander Variable', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 20; g.strokeStyle = "#fff"; g.strokeText("Z", 64, 68); g.fillStyle = "#5b93dc"; g.fillText("Z", 64, 68); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    for (let i = 0; i < 3; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); s.visible = false; this.zz.push(s); this.scene.add(s); }
  }

  private hooks() {
    this.hero.onStep = (sd) => { const p = this.pos, a = this.yaw, x = p.x + Math.cos(a) * 0.1 * sd, z = p.z - Math.sin(a) * 0.1 * sd, run = this.speed > 4.5, wet = p.y < 0.5 || this.rainK > 0.3, lw = this.nd.lawn(p.x, p.z) > 0; if (p.y < 0.12) this.puffs.emit(x, 0.05, z, run ? 9 : 5, { col: [1, 1, 1], up: run ? 2.1 : 1.2, grav: 6, size: 0.09, life: 0.6, spread: 1.1, alpha: 0.8 }); else if (!wet) this.puffs.emit(x, p.y, z, run ? 4 : 1, { col: p.y < 3 ? [0.85, 0.76, 0.58] : lw ? [0.5, 0.55, 0.32] : [0.62, 0.57, 0.48], size: run ? 0.3 : 0.18, up: 0.35, spread: 0.5, alpha: run ? 0.34 : 0.18, life: 0.7 }); this.snd.step(p.y < 0.12 ? 2 : p.y < 3 ? 1 : 0, run ? 1 : 0.55); };
    this.hero.onClang = () => this.snd.blip(990);
  }
  private applyGfxProfile(p: GfxProfile) {
    this.gfxProfile = p;
    this.maxAgents = p.maxAgents;
    this.pr = this.isSoftwareGl ? 1 : Math.min(Math.max(devicePixelRatio || 1, 1), p.prMax);
    this.r.setPixelRatio(this.pr);
    this.r.toneMappingExposure = this.isSoftwareGl ? Math.max(1.02, p.exposure) : p.exposure;
    const useShadows = !this.isSoftwareGl && p.shadows;
    this.r.shadowMap.enabled = useShadows;
    this.r.shadowMap.autoUpdate = useShadows && p.shadowEvery === 1;
    if (useShadows) this.r.shadowMap.needsUpdate = true;
    this.post.level = this.isSoftwareGl ? 0 : p.postLevel;
    this.post.samples = this.isSoftwareGl ? 0 : p.samples;
    this.post.bloomBoost = p.bloomBoost;
    this.post.satBoost = p.satBoost;
    if (this.gr) this.gr.setQuality(p.hiTexSize, p.loTexSize, p.anisotropy, p.farSimple);
    if (this.ch) this.ch.applyQuality(p);
    if (this.sky) {
      this.sky.fogScale = p.fogScale;
      this.sky.setShadowQuality(useShadows, p.shadowSize);
    }
    if (this.agents.length) {
      let active = 0;
      for (const a of this.agents) {
        if (a.on && ++active > this.maxAgents) a.on = false;
      }
    }
  }
  draw() {
    const n = this.sky.night;
    this.sky.env(this.r, this.scene, this.hour, this.cloud);
    this.scene.environmentIntensity = this.gfxProfile.id === "realistic" ? 1.18 : 1.05;
    if (!this.isSoftwareGl && this.gfxProfile.shadows && this.gfxProfile.shadowEvery > 1) {
      if ((++this.shadowFrame % this.gfxProfile.shadowEvery) === 0) this.r.shadowMap.needsUpdate = true;
    }
    if (this.isSoftwareGl || this.post.level === 0) {
      this.r.setRenderTarget(null);
      this.r.render(this.scene, this.cam);
    } else {
      this.post.render(this.scene, this.cam, 0.84 + n * 0.9, this.sky.dir, this.sky.u.uGlow.value, n, this.cloud, this.T);
    }
  }
  setGfx(g: GfxMode) {
    this.gfx = g;
    saveGfxMode(g);
    const nav = navigator as Navigator & { deviceMemory?: number };
    const env = { mobile: matchMedia("(pointer: coarse)").matches, isSoftwareGl: this.isSoftwareGl, deviceMemory: nav.deviceMemory, cores: navigator.hardwareConcurrency };
    this.applyGfxProfile(getActiveProfile(g, env));
    this.emit();
  }
  setTouchUi(on: boolean) { this.touchUi = on; if (!on) { this.stick = { x: 0, y: 0 }; this.stickSprint = false; } this.emit(); }

  // ---------- aksi ----------
  private syncVehicleMesh() {
    for (const [id, obj] of this.vMeshes) obj.visible = id === this.vehicleId;
  }
  switchVehicle(id: VehicleId, mountNow = true) {
    const spec = getVehicleSpec(id);
    this.vehicleId = id;
    this.syncVehicleMesh();
    this.dist = spec.camDist;
    this.climbBtn = 0;
    if (mountNow) {
      this.sleeping = false;
      this.riding = true;
      this.speed = 0;
      this.vy = 0;
      const g = Math.max(0, this.w.groundAt(this.pos.x, this.pos.z, this.pos.y + 4));
      this.pos.y = Math.max(this.pos.y, g + spec.parkOffset + (spec.air ? 1.5 : 0));
      this.grounded = !spec.air;
      this.lean = 0;
      this.pitch = 0;
      this.sp = { x: this.pos.x, z: this.pos.z, y: this.pos.y, yaw: this.yaw };
      this.cy = this.yaw;
      this.snd.blip(spec.air ? 680 : 520);
      this.onToast(`${spec.name} siap! ${spec.air ? "Tekan Spasi/E untuk naik, C turun, Shift ngebut." : "Shift ngebut, F turun."}`);
    } else {
      this.callScooter(true);
      this.onToast(`${spec.name} dipilih di garasi.`);
    }
    this.emit();
  }
  goHelipad() {
    this.riding = false;
    this.speed = 0;
    this.vy = 0;
    this.climbBtn = 0;
    this.teleport(KEY.heli[0] - 6.2, KEY.heli[1] + 6.2, 0);
    this.yaw = this.cy = Math.atan2(KEY.heli[0] - this.pos.x, KEY.heli[1] - this.pos.z);
    this.nearHeliPad = true;
    this.emit();
    this.onToast("Helipad Pulau Peninsula. Tekan F untuk terbang dengan helikopter.");
  }
  key(c: string) {
    if (this.sleeping && c !== "KeyM") { this.sleeping = false; return; }
    const isAirRide = this.riding && getVehicleSpec(this.vehicleId).air;
    if (c === "Space" && !isAirRide) this.jump(); else if (c === "KeyF") this.mount(); else if (c === "KeyR") this.rest(); else if (c === "KeyE" && !isAirRide) this.interact(); else if (c === "KeyQ" && !isAirRide) this.callScooter(); else if (c === "KeyJ") this.order(); else if (c === "KeyH") this.snd.horn(); else if (c === "KeyX") this.pan(); else if (c === "KeyG") this.dance();
  }
  dance() { if (!this.riding && !this.swim && !this.sleeping && this.grounded) { this.hero.emote("dance"); this.snd.coin(); } }
  jump() { if (this.sleeping) { this.sleeping = false; return; } if (this.grounded && !this.riding && !this.swim) { this.vy = 5.2; this.grounded = false; this.hero.land(-2.2); this.air = 0; } }
  pan() {
    if (this.phase !== "play" || this.sleeping || this.swim || this.hero.swing > 0.3) return; if (this.riding) { this.snd.horn(); return; }
    this.hero.swing = 1; this.snd.clang(); for (const m of this.monkeys) if (Math.hypot(m.x - this.pos.x, m.z - this.pos.z) < 18) { m.run = 4; m.yaw = Math.atan2(m.x - this.pos.x, m.z - this.pos.z); }
    for (const a of this.agents) if (a.on && a.ped && Math.hypot(a.x - this.pos.x, a.z - this.pos.z) < 14) a.hop = 1;
  }
  mount() {
    if (this.sleeping) return;
    if (this.riding) {
      const spec = getVehicleSpec(this.vehicleId);
      const g = Math.max(0, this.w.groundAt(this.pos.x, this.pos.z, this.pos.y));
      if (spec.air && this.pos.y - g > spec.parkOffset + 6) {
        this.onToast("Turunkan ketinggian dulu (C) sebelum keluar.");
        return;
      }
      this.riding = false; this.speed = 0; this.vy = 0; this.climbBtn = 0;
      this.sp = { x: this.pos.x, z: this.pos.z, y: g + spec.parkOffset, yaw: this.yaw };
      const sideOff = spec.radius + 0.85;
      const p = { x: this.pos.x + Math.cos(this.yaw) * sideOff, z: this.pos.z - Math.sin(this.yaw) * sideOff };
      this.w.collide(p, this.pos.y + 0.5, 0.4);
      this.pos.x = p.x; this.pos.z = p.z;
      this.pos.y = Math.max(this.w.groundAt(p.x, p.z, this.pos.y + 2), -0.9);
      this.dist = 5.2;
      this.emit();
      return;
    }
    if (this.swim) return;
    if (this.nearHeliPad && (this.vehicleId !== "heli" || Math.hypot(this.sp.x - this.pos.x, this.sp.z - this.pos.z) > 6)) {
      this.vehicleId = "heli";
      this.syncVehicleMesh();
      const spec = getVehicleSpec("heli");
      this.riding = true;
      this.pos.set(this.padHeliPos.x, this.padHeliPos.y, this.padHeliPos.z);
      this.yaw = this.cy = this.padHeliYaw;
      this.sp = { x: this.pos.x, z: this.pos.z, y: this.pos.y, yaw: this.yaw };
      this.speed = 0; this.vy = 0; this.dist = spec.camDist;
      this.snd.blip(680);
      this.onToast("Helikopter lepas landas! Tekan Spasi/E untuk naik, C untuk turun.");
      this.emit();
      return;
    }
    const spec = getVehicleSpec(this.vehicleId);
    if (Math.hypot(this.sp.x - this.pos.x, this.sp.z - this.pos.z) > Math.max(4.5, spec.radius + 3)) {
      this.onToast(`${spec.name} jauh. Tekan Q untuk memanggilnya.`);
      return;
    }
    this.riding = true; this.pos.set(this.sp.x, this.sp.y, this.sp.z); this.yaw = this.sp.yaw; this.speed = 0; this.vy = 0; this.dist = spec.camDist; this.snd.blip(520);
    this.emit();
  }
  callScooter(silent = false) {
    if (this.riding || this.swim) return;
    const spec = getVehicleSpec(this.vehicleId);
    const dOff = Math.max(1.9, spec.radius + 1.2);
    const a = this.yaw - Math.PI / 2, p = { x: this.pos.x + Math.sin(a) * dOff + Math.sin(this.yaw) * (silent ? -0.9 : 0.4), z: this.pos.z + Math.cos(a) * dOff + Math.cos(this.yaw) * (silent ? -0.9 : 0.4) };
    if (!spec.air) this.w.collide(p, this.pos.y + 0.5, Math.max(0.6, spec.radius * 0.6));
    this.sp = { x: p.x, z: p.z, y: Math.max(0, this.w.groundAt(p.x, p.z, this.pos.y + 1)) + spec.parkOffset, yaw: this.yaw + (silent ? 0.7 : 0) };
    if (!silent) { this.snd.horn(); this.onToast(`${spec.name} datang. Tekan F untuk naik.`); }
  }
  rest() { if (this.sleeping) { this.sleeping = false; return; } if (this.riding) { this.onToast("Turun dulu dari skuter sebelum istirahat."); return; } if (this.swim || !this.grounded) { this.onToast("Cari tempat kering dulu untuk istirahat."); return; } this.sleeping = true; this.speed = 0; this.onToast("Zzz. Tekan apa saja untuk bangun.", "Istirahat yang baik ya"); }
  interact() { this.near?.f(); }
  order() {
    if (this.mission) { this.mission = null; this.clearGoal(); this.onToast("Pesanan dibatalkan."); return; }
    const near = (p: Poi) => Math.hypot(p.x - this.pos.x, p.z - this.pos.z), ok = (p: Poi) => this.w.nearestRoad(p.x, p.z, 60, true);
    let c = this.w.pois.filter((p) => p.k === "r" && near(p) > 60).sort((a, b) => near(a) - near(b)).slice(0, 14).filter(ok); if (!c.length) return; const from = c[Math.floor(Math.random() * Math.min(8, c.length))];
    const dd = (p: Poi) => Math.hypot(p.x - from.x, p.z - from.z); c = this.w.pois.filter((p) => p.k === "h" && dd(p) > 700 && dd(p) < 3600); for (let k = 0; k < 12; k++) { const to = c[Math.floor(Math.random() * c.length)]; if (!to || !ok(to)) continue; const rt = this.w.route(from.x, from.z, to.x, to.z); if (!rt) continue; const L = this.len(rt); this.mission = { stage: "pickup", from, to, pay: Math.round((9000 + L * 6) / 1000) * 1000, left: 0 }; this.setGoal(from.x, from.z, from.n); this.onToast(`Ambil nasi jinggo di ${from.n}.`, "Pesanan baru"); this.snd.blip(880); return; }
    this.onToast("Belum ada pesanan di sekitar sini. Coba di daerah lain.");
  }
  private len(p: Float32Array) { let s = 0; for (let i = 2; i < p.length; i += 2) s += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); return s; }
  setGoal(x: number, z: number, name: string, snapToRoad = true) {
    const q = snapToRoad ? this.w.nearestRoad(x, z, 80, true) : null;
    this.goal = { x: q ? q.x : x, z: q ? q.z : z, name };
    this.reroute();
  }
  clearGoal() { this.goal = null; this.route = null; this.autoPilot = false; }
  startAutoPilot(x: number, z: number, name: string) {
    const spec = getVehicleSpec(this.vehicleId);
    this.mission = null;
    this.sleeping = false;
    this.setGoal(x, z, name, !spec.air);
    if (!this.riding) {
      this.callScooter(true);
      this.mount();
    }
    this.autoPilot = true;
    this.lookT = 2;
    this.snd.blip(760);
    if (!spec.air && !this.route) {
      this.onToast(`Rute jalan tidak ditemukan, menuju ${name} lurus.`, "Auto pilot");
    } else {
      this.onToast(`Auto pilot aktif menuju ${name}. Tekan WASD/joystik untuk kendali manual.`, "Auto pilot");
    }
    this.emit();
  }
  stopAutoPilot(msg?: string) {
    if (!this.autoPilot) return;
    this.autoPilot = false;
    if (msg) this.onToast(msg);
    this.emit();
  }
  private reroute() { if (!this.goal) return; this.route = this.w.route(this.pos.x, this.pos.z, this.goal.x, this.goal.z); this.routeI = 0; this.reT = 4; }
  teleport(x: number, z: number, snap = 45) {
    this.autoPilot = false;
    const q = this.w.nearestRoad(x, z, 120, true), p = { x: q && q.d < snap ? q.x : x, z: q && q.d < snap ? q.z : z }; this.w.collide(p, -99, 0.5); this.pos.set(p.x, 0, p.z); this.pos.y = Math.max(-0.95, this.w.groundAt(p.x, p.z, 999)); this.vy = 0; this.speed = 0; this.sleeping = false; if (q) this.yaw = q.yaw; this.cy = this.yaw; this.camP.set(0, 0, 0);
    if (!this.riding) this.callScooter(true); for (const a of this.agents) a.on = false; for (let k = 0; k < 6; k++) this.ch.update(p.x, p.z, 25); if (this.goal) this.reroute(); this.emit();
  }
  visit(id: string) { const p = this.places.find((q) => q.id === id)!; let { x, z } = p; if (id === "gwk") { x = 690; z = 1905; } if (id === "peninsula") { x = 8630; z = 783; } else if (id === "waterblow") { x = 8781; z = 915; } else if (id === "itdc") { x = 6962; z = 331; } this.teleport(x, z, p.beach || id === "peninsula" || id === "waterblow" ? 0 : 45); const f = id === "gwk" ? { x: 757, z: 2041 } : id === "waterblow" ? { x: 8793, z: 893 } : id === "peninsula" ? { x: KEY.wto[0], z: KEY.wto[1] } : id === "itdc" ? { x: 7003, z: 334 } : p; if (Math.hypot(f.x - this.pos.x, f.z - this.pos.z) > 8) this.yaw = this.cy = Math.atan2(f.x - this.pos.x, f.z - this.pos.z); if (id === "waterblow") this.cy += 0.24; }

  look(dx: number, dy: number) { this.cy -= dx * 0.0032; this.cp = Math.max(-0.5, Math.min(1.35, this.cp + dy * 0.0028)); this.lookT = 0; }
  zoom(d: number) { this.dist = Math.max(2.2, Math.min(28, this.dist * (d > 0 ? 1.1 : 0.9))); }

  // ---------- simulasi ----------
  private player(dt: number) {
    const w = this.w, k = this.keys, h = (a: string, b: string) => (k.has(a) || k.has(b) ? 1 : 0);
    const rawIx = h("KeyD", "ArrowRight") - h("KeyA", "ArrowLeft") + this.stick.x, rawIy = h("KeyW", "ArrowUp") - h("KeyS", "ArrowDown") - this.stick.y;
    let ix = rawIx, iy = rawIy;
    const m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; } if (this.paused) ix = iy = 0;
    const p = this.pos, spec = getVehicleSpec(this.vehicleId);
    let sprint = (k.has("ShiftLeft") || k.has("ShiftRight") || this.sprintBtn || this.stickSprint) && this.energy > 1;
    let autoClimb: number | null = null, autoBrake = false;
    if (this.autoPilot && !this.paused) {
      if (!this.goal || !this.riding) {
        this.autoPilot = false;
      } else if (Math.abs(rawIx) > 0.22 || Math.abs(rawIy) > 0.22 || (!spec.air && k.has("Space")) || (spec.air && (k.has("KeyE") || k.has("KeyC") || this.climbBtn !== 0))) {
        this.stopAutoPilot("Auto pilot dimatikan — kendali manual.");
      } else {
        let apLaneOffset = 0, apSignalStop = false, apVmax = spec.vmax;
        if (!spec.air) {
          const nr = w.nearestRoad(p.x, p.z, 18);
          if (nr) {
            const ro = w.roads[nr.r];
            const isCar = this.vehicleId === "sports";
            const isMotoTol = isMotoTollRoad(nr.r, ro);
            apLaneOffset = computeLaneOffset(ro.w, ro.ow, ro.c === 0, isMotoTol, isCar, false, 0.35);
            if (ro.c === 0) apVmax = Math.min(apVmax, isMotoTol ? 11.1 : 22.2);
          }
          apSignalStop = this.signals?.shouldStop(p.x, p.z, Math.sin(this.yaw), Math.cos(this.yaw), this.T) ?? false;
        }
        const ap = computeAutopilot({
          x: p.x, y: p.y, z: p.z, yaw: this.yaw, speed: this.speed,
          goalX: this.goal.x, goalZ: this.goal.z,
          goalGround: Math.max(0, w.groundAt(this.goal.x, this.goal.z, 999)),
          localGround: Math.max(0, w.groundAt(p.x, p.z, p.y)),
          route: this.route, routeI: this.routeI,
          isAir: spec.air, isHeli: this.vehicleId === "heli",
          parkOffset: spec.parkOffset, vmax: apVmax,
          laneOffset: apLaneOffset, stopForSignal: apSignalStop,
        });
        ix = ap.ix; iy = ap.iy; autoClimb = ap.climb; autoBrake = ap.brake; sprint = ap.sprint;
        if (ap.arrived) {
          this.autoPilot = false;
        }
      }
    }
    let thr = 0; this.lookT += dt;
    if (this.sleeping) { if (Math.hypot(ix, iy) > 0.5 && this.energy > 5) this.sleeping = false; this.energy = Math.min(100, this.energy + dt * 16); this.speed = 0; if (!this.live) this.hour = (this.hour + dt * 0.8) % 24; return 0; }
    const ox = p.x, oz = p.z;
    if (this.riding && spec.air) {
      thr = Math.max(0, iy);
      const vmax = sprint ? spec.vmaxBoost : spec.vmax;
      if (iy > 0) this.speed += dt * spec.accel * iy * Math.max(0, 1 - this.speed / vmax);
      else if (iy < 0) this.speed -= dt * (this.speed > 0 ? spec.brake : 6);
      this.speed -= this.speed * dt * (iy > 0 ? 0.015 : 0.65);
      this.speed = Math.max(-6, this.speed);
      const st = ix * spec.turnRate;
      this.yaw -= st * dt;
      this.lean += (ix * Math.min(0.36, 0.14 + Math.abs(this.speed) * 0.007) - this.lean) * Math.min(1, dt * 5);
      const climbInput = autoClimb !== null ? autoClimb : Math.max(-1, Math.min(1, (k.has("Space") || k.has("KeyE") ? 1 : 0) - (k.has("KeyC") ? 1 : 0) + this.climbBtn));
      this.vy = stepAircraftVy(this.vy, climbInput, spec.climbRate, dt);
      p.x += Math.sin(this.yaw) * this.speed * dt;
      p.z += Math.cos(this.yaw) * this.speed * dt;
      p.x = Math.max(w.X0 + 60, Math.min(w.X0 + NX * CH - 60, p.x));
      p.z = Math.max(w.Z0 + 60, Math.min(w.Z0 + NZ * CH - 60, p.z));
      const gAir = Math.max(0, w.groundAt(p.x, p.z, p.y));
      const minAlt = gAir + spec.parkOffset;
      p.y = Math.max(minAlt, Math.min(360, p.y + this.vy * dt));
      if (p.y <= minAlt + 0.05 && this.vy < 0) this.vy = 0;
      this.grounded = p.y <= minAlt + 0.15;
      this.swim = false;
      this.odo += Math.hypot(p.x - ox, p.z - oz);
      const tgtPitch = this.vehicleId === "heli"
        ? -Math.max(-0.22, Math.min(0.22, this.speed * 0.008))
        : Math.max(-0.24, Math.min(0.24, this.vy * 0.018));
      this.pitch += (tgtPitch - this.pitch) * Math.min(1, dt * 5);
      if (this.lookT > 1.1 && (Math.abs(this.speed) > 1 || Math.abs(ix) > 0.1)) this.cy = lerpA(this.cy, this.yaw, Math.min(1, dt * 2.8));
      return thr;
    }
    if (this.riding) {
      const brake = k.has("Space") || autoBrake; thr = Math.max(0, iy); const vmax = sprint ? spec.vmaxBoost : spec.vmax;
      if (iy > 0) this.speed += dt * spec.accel * iy * Math.max(0, 1 - this.speed / vmax);
      else if (iy < 0) this.speed -= dt * (this.speed > 0 ? spec.brake : 4.5);
      if (brake) this.speed -= Math.sign(this.speed) * Math.min(Math.abs(this.speed), dt * (spec.brake + 6));
      this.speed -= this.speed * dt * (iy > 0 ? 0.02 : 0.35);
      this.speed = Math.max(-4.5, this.speed);
      const st = ix * Math.min(1, Math.abs(this.speed) / 2.2) * (spec.turnRate / (1 + Math.abs(this.speed) * (this.vehicleId === "sports" ? 0.055 : 0.095)));
      this.yaw -= st * dt * Math.sign(this.speed || 1);
      const maxLean = this.vehicleId === "sports" ? 0.05 : this.vehicleId === "motogp" ? 0.52 : 0.42;
      this.lean += (ix * Math.min(maxLean, Math.abs(this.speed) * 0.028) - this.lean) * Math.min(1, dt * 6);
      p.x += Math.sin(this.yaw) * this.speed * dt; p.z += Math.cos(this.yaw) * this.speed * dt;
      if (w.collide(p, p.y + 0.6, spec.radius)) this.speed *= 1 - Math.min(1, dt * 7);
      // Viaduct guardrail containment: never drop off elevated toll decks over the sea
      if (w.terrain(ox, oz) < 0.25 && p.y > 2.5) {
        const nextDeck = w.groundAt(p.x, p.z, p.y);
        if (nextDeck < p.y - 2.0) {
          const slideX = w.groundAt(p.x, oz, p.y) >= p.y - 2.0;
          const slideZ = w.groundAt(ox, p.z, p.y) >= p.y - 2.0;
          if (slideX) p.z = oz;
          else if (slideZ) p.x = ox;
          else { p.x = ox; p.z = oz; }
          this.speed *= 0.88;
        }
      }
      const up = w.groundAt(p.x, p.z, p.y) - p.y; if (up > 0.9 + Math.abs(this.speed) * dt * 1.6) { p.x = ox; p.z = oz; this.speed *= -0.2; }
      // Indonesian (Bali) Tol Bali Mandara rule hint when riding manually
      this.tollRuleCd = Math.max(0, this.tollRuleCd - dt);
      if (!this.autoPilot && this.phase === "play" && this.tollRuleCd <= 0 && Math.abs(this.speed) >= 3.5) {
        const nr = w.nearestRoad(p.x, p.z, 8);
        if (nr && w.roads[nr.r].c === 0) {
          const viol = checkTollRuleViolation(nr.r, w.roads[nr.r], this.yaw, nr.yaw, this.vehicleId === "sports", this.speed);
          if (viol === "wrong-way") { this.tollRuleCd = 18; this.onToast("Hati-hati melawan arah di jalan tol!", "Aturan Tol"); }
          else if (viol === "moto-in-car-lane") { this.tollRuleCd = 18; this.onToast("Jalur khusus motor ada di sebelah kiri!", "Tol Bali Mandara"); }
          else if (viol === "car-in-moto-lane") { this.tollRuleCd = 18; this.onToast("Ini jalur khusus motor, gunakan lajur mobil!", "Tol Bali Mandara"); }
        }
      }
    } else {
      const fx = Math.sin(this.cy), fz = Math.cos(this.cy), dx = fx * iy - fz * ix, dz = fz * iy + fx * ix, mag = Math.hypot(dx, dz), tgt = mag * (this.swim ? (sprint ? 2.6 : 1.6) : sprint ? 7 : 3.1); this.speed += (tgt - this.speed) * Math.min(1, dt * 9); if (mag > 0.05) this.yaw = lerpA(this.yaw, Math.atan2(dx, dz), Math.min(1, dt * 11));
      p.x += Math.sin(this.yaw) * this.speed * dt; p.z += Math.cos(this.yaw) * this.speed * dt; w.collide(p, p.y + 0.5, 0.34); const up = w.groundAt(p.x, p.z, p.y) - p.y, run = Math.hypot(p.x - ox, p.z - oz); if (this.grounded && up > 0.06 && up > run * 1.9 && !w.nearestRoad(p.x, p.z, 3) && !(up < 0.7 && w.groundAt(p.x + Math.sin(this.yaw) * 0.7, p.z + Math.cos(this.yaw) * 0.7, p.y + up) - w.groundAt(p.x, p.z, p.y) < 0.2)) { p.x = ox; p.z = oz; }
      this.energy = Math.max(0, this.energy - dt * (sprint && mag > 0.1 ? 1.5 : this.swim ? 0.5 : mag > 0.1 ? 0.12 : 0)); this.lean = 0;
    }
    // Narrow toll booth cabin push-out so lanes remain unobstructed while booths are solid
    for (const tg of this.tollGates) {
      if (Math.abs(p.y - tg.def.y) > 3.5) continue;
      const [lx, lz] = toGateLocal(tg.def, p.x, p.z);
      if (Math.abs(lz) > 3.6 || Math.abs(lx) > tg.def.width * 0.55) continue;
      for (const b of tg.def.booths) {
        const hw = (b.motoSide ? 0.52 : 0.62) + (this.riding ? spec.radius * 0.65 : 0.32);
        if (Math.abs(lx - b.x) < hw && Math.abs(lz) < 3.1) {
          const nlx = b.x + (lx >= b.x ? hw : -hw);
          const c = Math.cos(tg.def.yaw), s = Math.sin(tg.def.yaw);
          p.x = tg.def.x + nlx * c + lz * s;
          p.z = tg.def.z - nlx * s + lz * c;
          if (this.riding) this.speed *= 0.85;
          break;
        }
      }
    }
    for (const s of this.solids) { const dx = p.x - s[0], dz = p.z - s[1], d = Math.hypot(dx, dz), R = s[2] + (this.riding ? spec.radius : 0.4); if (d < R && p.y < w.terrain(s[0], s[1]) + s[3]) { p.x = s[0] + (dx / (d || 1)) * R; p.z = s[1] + (dz / (d || 1)) * R; if (this.riding) this.speed *= 0.9; } }
    p.x = Math.max(w.X0 + 60, Math.min(w.X0 + NX * CH - 60, p.x)); p.z = Math.max(w.Z0 + 60, Math.min(w.Z0 + NZ * CH - 60, p.z));
    const g = w.groundAt(p.x, p.z, p.y), sea = g < -1.0; this.odo += Math.hypot(p.x - ox, p.z - oz);
    if (this.grounded && p.y - g < 0.55 + Math.abs(this.speed) * dt * 1.4 && !sea) { p.y += (g - p.y) * Math.min(1, dt * 22); if (p.y < g) p.y = g; this.vy = 0; }
    else { this.vy -= 13 * dt; p.y += this.vy * dt; this.grounded = false; this.air += dt; if (p.y <= g && !sea) { if (this.air > 0.2) { this.hero.land(-this.vy); this.puffs.emit(p.x, g, p.z, 8, { col: [0.7, 0.64, 0.52], size: 0.34, spread: 1.4, up: 0.3, alpha: 0.32 }); this.snd.step(0, 1.3); } p.y = g; this.vy = 0; this.grounded = true; this.air = 0; } }
    this.swim = sea && p.y < -0.7; if (this.swim) {
      p.y += (-0.95 - p.y) * Math.min(1, dt * 5); this.vy = 0; this.grounded = true;
      if (this.riding) { this.riding = false; this.speed = 0; const q = w.nearestRoad(p.x, p.z, 300, true); if (q) this.sp = { x: q.x, z: q.z, y: w.groundAt(q.x, q.z, 999), yaw: q.yaw }; this.onToast(`Byur! ${spec.name} dikembalikan ke jalan terdekat.`); }
    }
    if (this.riding) { const f = spec.wheelbase, a = w.groundAt(p.x + Math.sin(this.yaw) * f, p.z + Math.cos(this.yaw) * f, p.y), b = w.groundAt(p.x - Math.sin(this.yaw) * f, p.z - Math.cos(this.yaw) * f, p.y); this.pitch += (Math.atan2(Math.max(-0.8, Math.min(0.8, a - b)), 2 * f) - this.pitch) * Math.min(1, dt * 9); if (this.lookT > 1.1 && Math.abs(this.speed) > 1) this.cy = lerpA(this.cy, this.yaw, Math.min(1, dt * 2.4)); }
    return thr;
  }
  private spawn(a: Agent, close: boolean) {
    const w = this.w, an = Math.random() * 6.283, d = close ? 25 + Math.random() * 300 : a.ped ? 60 + Math.random() * 70 : 190 + Math.random() * 190, q = w.nearestRoad(this.pos.x + Math.sin(an) * d, this.pos.z + Math.cos(an) * d, 70, !a.ped); if (!q) return; const r = w.roads[q.r]; if (!canAgentUseRoad(a.car, a.ped, q.r, r)) return; if (!a.ped && r.c === 8 && Math.random() < 0.6) return; if (Math.hypot(q.x - this.pos.x, q.z - this.pos.z) < 14) return;
    a.ri = q.r; a.r = r; a.i = q.s; a.dir = r.ow || Math.random() < 0.5 ? 1 : -1; a.d = Math.hypot(q.x - r.p[q.s * 2], q.z - r.p[q.s * 2 + 1]); if (a.dir < 0) { a.i = q.s + 1; a.d = Math.hypot(q.x - r.p[q.s * 2 + 2], q.z - r.p[q.s * 2 + 3]); }
    a.on = true; a.v = 0; a.wait = 0; a.x = q.x; a.z = q.z; a.lane = Math.random(); a.y = NaN;
  }
  private traffic(dt: number) {
    const w = this.w, px = this.pos.x, pz = this.pos.z; let sp = 0, active = 0;
    for (const a of this.agents) if (a.on) active++;
    for (const a of this.agents) {
      if (!a.on) { if (sp < 3 && active < this.maxAgents) { sp++; this.spawn(a, this.T < 3); if (a.on) active++; } continue; }
      if (Math.hypot(a.x - px, a.z - pz) > (a.ped ? 170 : 430)) { a.on = false; continue; }
      const r = a.r, isMotoTol = isMotoTollRoad(a.ri, r), nearGate = r.c === 0 && isInsideTollPlaza(a.x, Number.isNaN(a.y) ? 5.6 : a.y, a.z, 34, 8);
      let tv = computeTargetSpeed(r.c, a.car, a.ped, isMotoTol, a.lane, nearGate);
      const fx = Math.sin(a.yaw), fz = Math.cos(a.yaw); let block = false;
      if (!a.ped) {
        const latLim = a.car ? 2.1 : 1.5;
        const chk = (X: number, Z: number, o: number) => { const dx = X - a.x, dz = Z - a.z, f = dx * fx + dz * fz, s = Math.abs(dx * fz - dz * fx); if (f > 0.3 && f < o + a.v * 0.7 && s < latLim) block = true; };
        chk(px, pz, 5.2);
        for (const b of this.agents) if (b !== a && b.on && !b.ped && Math.abs(b.x - a.x) < 18 && Math.abs(b.z - a.z) < 18 && Math.cos(b.yaw - a.yaw) > 0.2) chk(b.x, b.z, a.car || b.car ? 6.5 : 3.6);
        const redStop = this.signals?.shouldStop(a.x, a.z, fx, fz, this.T) ?? false;
        if (redStop) tv = 0;
        else if (block && a.wait < 12) { tv = 0; a.wait += dt; if (a.wait > 2.2 && a.wait - dt <= 2.2 && Math.hypot(a.x - px, a.z - pz) < 9) this.snd.horn(); }
        else if (!block) a.wait = 0;
      }
      a.v += Math.max(-9 * dt, Math.min(3.5 * dt, tv - a.v)); a.d += a.v * dt;
      for (let g = 0; g < 6 && a.on; g++) {
        const j = a.i + a.dir; if (j < 0 || j >= a.r.p.length / 2) {
          const id = a.r.ids?.[a.i]; if (id === undefined) { if (a.ped) { a.dir *= -1; a.d = 0; continue; } a.on = false; break; }
          const L = w.links(id), op: [number, Road, number, number][] = [];
          for (let k = 0; k < L.length; k += 2) {
            const qi = L[k], q = w.roads[qi], i = L[k + 1];
            if (q === a.r || !canAgentUseRoad(a.car, a.ped, qi, q)) continue;
            if (i < q.p.length / 2 - 1) op.push([qi, q, i, 1]);
            if (i > 0 && !q.ow) op.push([qi, q, i, -1]);
          }
          if (!op.length) { if (a.r.ow && !a.ped) a.on = false; else { a.dir *= -1; a.d = 0; } break; }
          op.sort((u, v) => u[1].c - v[1].c);
          const c = op[Math.random() < 0.6 ? 0 : Math.floor(Math.random() * op.length)];
          a.ri = c[0]; a.r = c[1]; a.i = c[2]; a.dir = c[3]; continue;
        }
        const L = Math.hypot(a.r.p[j * 2] - a.r.p[a.i * 2], a.r.p[j * 2 + 1] - a.r.p[a.i * 2 + 1]); if (a.d < L) break; a.d -= L; a.i = j;
      }
      if (!a.on) continue;
      const R = a.r, j = Math.max(0, Math.min(R.p.length / 2 - 1, a.i + a.dir)), ax = R.p[a.i * 2], az = R.p[a.i * 2 + 1], dx = R.p[j * 2] - ax, dz = R.p[j * 2 + 1] - az, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
      const off = computeLaneOffset(R.w, R.ow, R.c === 0, isMotoTollRoad(a.ri, R), a.car, a.ped, a.lane);
      const X = ax + ux * a.d + uz * off, Z = az + uz * a.d - ux * off, e = Math.min(1, dt * 7), nw = Number.isNaN(a.y);
      a.x = nw ? X : a.x + (X - a.x) * e + ux * a.v * dt * (1 - e); a.z = nw ? Z : a.z + (Z - a.z) * e + uz * a.v * dt * (1 - e); a.yaw = nw ? Math.atan2(ux, uz) : lerpA(a.yaw, Math.atan2(ux, uz), Math.min(1, dt * 5));
      const gy = (R.br || isInsideUnderpassClear(a.x, a.z, 12)) ? w.groundAt(a.x, a.z, nw ? 999 : a.y) : w.terrain(a.x, a.z);
      a.y = nw ? gy : a.y + (gy - a.y) * Math.min(1, dt * 12); a.hop = Math.max(0, a.hop - dt * 1.8);
    }
    const cn = [0, 0, 0, 0], cc = [0, 0, 0], cp = [0, 0, 0, 0]; let gl = 0; this.agents.forEach((a, i) => {
      if (!a.on || Number.isNaN(a.y)) return; const o = this.o, bob = a.ped ? Math.abs(Math.sin(this.T * 5 + i)) * 0.04 + Math.sin(a.hop * Math.PI) * 0.6 : 0, f = a.car ? 1.6 : 0.6;
      const useDeck = !a.ped && (a.r.br || isInsideUnderpassClear(a.x, a.z, 12));
      const sfx = Math.sin(a.yaw) * f, sfz = Math.cos(a.yaw) * f;
      const dy = a.ped ? 0 : Math.max(-1.0, Math.min(1.0, useDeck ? w.groundAt(a.x + sfx, a.z + sfz, a.y) - w.groundAt(a.x - sfx, a.z - sfz, a.y) : w.terrain(a.x + sfx, a.z + sfz) - w.terrain(a.x - sfx, a.z - sfz)));
      o.position.set(a.x, a.y + bob, a.z); o.rotation.set(-Math.atan2(dy, 2 * f), a.yaw, a.ped ? Math.sin(this.T * 5 + i) * 0.05 : 0, "YXZ"); o.scale.setScalar(1); o.updateMatrix();
      const m = a.ped ? this.meshP : a.car ? this.meshC : this.meshS, c = a.ped ? cp : a.car ? cc : cn, v = i % 16 === 4 && a.car ? 2 : a.car ? (i >> 3) % 2 : (i >> 1) % m.length; if (c[v] < m[v].instanceMatrix.count) m[v].setMatrixAt(c[v]++, o.matrix); if (!a.ped) this.agentGlow.setMatrixAt(gl++, o.matrix);
    });
    const set = (m: THREE.InstancedMesh, n: number) => { m.count = n; m.instanceMatrix.needsUpdate = true; }; this.meshS.forEach((m, i) => set(m, cn[i])); this.meshC.forEach((m, i) => set(m, cc[i])); this.meshP.forEach((m, i) => set(m, cp[i])); set(this.agentGlow, this.sky.night > 0.2 ? gl : 0);
  }
  private wildlife(dt: number) {
    const w = this.w, u = this.places[1]; this.stealT -= dt; if (Math.hypot(this.pos.x - u.x, this.pos.z - u.z) < 500) {
      this.monkeys.forEach((m, i) => {
        const d = Math.hypot(m.x - this.pos.x, m.z - this.pos.z); m.t -= dt; m.run -= dt; let v = 0; if (m.run > 0) v = 4.5; else if (d < 9 && this.stealT < 0 && !this.riding && this.phase === "play" && !this.sleeping) { m.yaw = Math.atan2(this.pos.x - m.x, this.pos.z - m.z); v = 2.4; if (d < 1.1) { const n = Math.min(this.money, 5000); this.money -= n; this.stealT = 14; m.run = 5; m.yaw += Math.PI; this.onToast(`Monyet mencuri Rp${n.toLocaleString("id-ID")}! Pukul wajanmu supaya mereka kabur.`); } } else { if (m.t < 0) { m.t = 2 + Math.random() * 5; m.yaw += (Math.random() - 0.5) * 3; if (Math.hypot(m.x - u.x - 20, m.z - u.z) > 75) m.yaw = Math.atan2(u.x + 20 - m.x, u.z - m.z); } v = m.t > 3 ? 0.8 : 0; }
        const X = m.x + Math.sin(m.yaw) * v * dt, Z = m.z + Math.cos(m.yaw) * v * dt; if (w.terrain(X, Z) > 4 && w.buildingAt(X, Z, 0) < 0) { m.x = X; m.z = Z; } else m.yaw += 2; const o = this.o; o.position.set(m.x, w.terrain(m.x, m.z) + (v ? Math.abs(Math.sin(this.T * 11 + i)) * 0.09 : 0), m.z); o.rotation.set(0, m.yaw, 0); o.scale.setScalar(1.15); o.updateMatrix(); this.monkeyMesh.setMatrixAt(i, o.matrix);
      }); this.monkeyMesh.instanceMatrix.needsUpdate = true;
    }
    // pendaratan & lepas landas di landasan asli
    const [A, B] = w.runway, t = this.T % 170, ux = B[0] - A[0], uz = B[1] - A[1], L = Math.hypot(ux, uz), s = t < 85 ? (t < 55 ? -3800 + t * 74 : 270 + (t - 55) * 74 - ((t - 55) ** 2) * 1.2) : 200 + ((t - 85) ** 2) * 1.25, alt = t < 85 ? Math.max(0, (260 - s) * 0.055) : Math.max(0, (s - 1700) * 0.13), f = this.flyer; f.position.set(A[0] + (ux / L) * s, 3.6 + 2.2 + alt, A[1] + (uz / L) * s); f.rotation.set(t < 85 ? (alt > 1 ? -0.05 : 0) : alt > 0 ? -0.18 : 0, Math.atan2(ux, uz), 0, "YXZ"); f.visible = s < 9000;
  }
  private quests(dt: number) {
    const p = this.pos; this.near = null;
    for (const q of this.places) if (!this.stamps.includes(q.id) && Math.hypot(q.x - p.x, q.z - p.z) < ({ gwk: 95, peninsula: 62, waterblow: 20, bandara: 130, tol: 70, unud: 70 } as Record<string, number>)[q.id] || (!this.stamps.includes(q.id) && Math.hypot(q.x - p.x, q.z - p.z) < 38)) { this.stamps.push(q.id); this.money += 20000; this.snd.coin(); this.onToast(q.note, `Cap baru: ${q.name}`); this.save(); break; }
    const m = this.mission; if (m?.stage === "drop") { m.left -= dt; if (m.left < 0 && m.left + dt >= 0) this.onToast("Lewat waktu. Bayaran tinggal separuh, tetap antar ya."); }
    if (this.goal) {
      const d = Math.hypot(this.goal.x - p.x, this.goal.z - p.z);
      const airGoal = this.riding && getVehicleSpec(this.vehicleId).air;
      if (d < (airGoal ? 28 : 14) && Math.abs(this.speed) < (airGoal ? 20 : 9)) {
        if (m?.stage === "pickup") { m.stage = "drop"; this.setGoal(m.to.x, m.to.z, m.to.n); m.left = 45 + (this.route ? this.len(this.route) : 2000) / 8.5; this.onToast(`Antar ke ${m.to.n} sebelum waktu habis.`, "Nasi jinggo siap"); this.snd.coin(); }
        else if (m) { const pay = m.left > 0 ? m.pay : Math.round(m.pay / 2000) * 1000; this.money += pay; this.orders++; this.mission = null; this.clearGoal(); this.onToast("Pelanggan puas. Ambil pesanan lagi atau istirahat dulu.", `+Rp${pay.toLocaleString("id-ID")}`); this.snd.coin(); this.save(); }
        else { this.onToast(`Kamu sampai di ${this.goal.name}.`); this.clearGoal(); }
      } else if (this.route) {
        const R = this.route, n = R.length / 2; let b = 1e9, bi = this.routeI; for (let i = Math.max(0, this.routeI - 3); i < Math.min(n - 1, this.routeI + 40); i++) { const ax = R[i * 2], az = R[i * 2 + 1], dx = R[i * 2 + 2] - ax, dz = R[i * 2 + 3] - az, t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz || 1))), q = Math.hypot(p.x - ax - dx * t, p.z - az - dz * t); if (q < b) { b = q; bi = i; } } this.routeI = bi; this.reT -= dt; if (b > 45 && this.reT < 0) this.reroute();
      }
    }
    if (!this.riding && !this.sleeping) for (const q of this.w.poiBin[this.w.bin(p.x, p.z)]) if ((q.k === "r" || q.k === "s") && Math.hypot(q.x - p.x, q.z - p.z) < 16) { this.near = { t: `Makan di ${q.n}, Rp15.000`, f: () => { if (this.money < 15000) { this.onToast("Uangmu kurang. Ambil satu pesanan dulu."); return; } this.money -= 15000; this.energy = Math.min(100, this.energy + 45); this.snd.coin(); this.onToast("Kenyang! Energi bertambah 45."); } }; break; }
  }
  private guide() {
    let c = 0; if (this.route && this.goal) { const R = this.route, n = R.length / 2; let i = this.routeI, left = 9 - ((this.T * 5) % 11), x = this.pos.x, z = this.pos.z; { const ax = R[i * 2], az = R[i * 2 + 1], dx = R[i * 2 + 2] - ax, dz = R[i * 2 + 3] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); x = ax + dx * t; z = az + dz * t; } let py = this.pos.y; left += 4;
      while (i < n - 1 && c < 14) { const tx = R[i * 2 + 2], tz = R[i * 2 + 3], L = Math.hypot(tx - x, tz - z); if (L < left) { left -= L; x = tx; z = tz; i++; continue; } const ux = (tx - x) / L, uz = (tz - z) / L; x += ux * left; z += uz * left; left = 11; const y = this.w.groundAt(x, z, py + 2), y2 = this.w.groundAt(x + ux, z + uz, py + 2); py = y; this.o.position.set(x, y + 0.22, z); this.o.rotation.set(-Math.atan2(y2 - y, 1), Math.atan2(ux, uz), 0, "YXZ"); this.o.scale.setScalar(0.95); this.o.updateMatrix(); this.arrows.setMatrixAt(c++, this.o.matrix); } }
    this.arrows.count = c; this.arrows.instanceMatrix.needsUpdate = true; this.goalBeam.visible = !!this.goal; if (this.goal) this.goalBeam.position.set(this.goal.x, this.w.groundAt(this.goal.x, this.goal.z, 999), this.goal.z);
    this.places.forEach((p, i) => { const v = !this.stamps.includes(p.id) && this.phase === "play" ? 1 : 0; this.o.position.set(p.x, p.y, p.z); this.o.rotation.set(0, 0, 0); this.o.scale.set(v, v, v); this.o.updateMatrix(); this.beams.setMatrixAt(i, this.o.matrix); }); this.beams.instanceMatrix.needsUpdate = true;
  }
  private camera(dt: number) {
    const p = this.pos, w = this.w;
    if (this.phase === "title") { const a = this.yaw + Math.sin(this.T * 0.12) * 0.16, narrow = innerWidth <= 860, d = narrow ? 4.4 : 3.15; const cx = p.x + Math.sin(a) * d, cz = p.z + Math.cos(a) * d; this.cam.position.set(cx, Math.max(p.y + 1.02, w.groundAt(cx, cz, p.y + 1) + 0.8), cz); this.cam.lookAt(p.x, p.y + 0.98, p.z); return; }
    const sl = this.sleeping, d0 = sl ? 4.4 : this.riding ? this.dist * 1.12 + Math.abs(this.speed) * 0.09 : this.dist, cp = this.cp + (this.riding ? -this.pitch * 0.5 : 0), ty = p.y + (this.riding ? 1.75 : this.swim ? 1.35 : 1.45), fx = Math.sin(this.cy), fz = Math.cos(this.cy); let d = d0; const ch = Math.cos(cp), sh = Math.sin(cp);
    for (let t = 0.6; t < d0; t += 0.35) if (w.buildingAt(p.x - fx * ch * t, p.z - fz * ch * t, ty + sh * t) >= 0) { d = Math.max(0.7, t - 0.4); break; }
    const X = p.x - fx * ch * d, Z = p.z - fz * ch * d; let Y = ty + sh * d; Y = Math.max(Y, Math.max(w.groundAt(X, Z, ty), 0) + 0.45); const c = this.camP, e = c.lengthSq() ? 1 - Math.exp(-dt * 16) : 1; c.x += (X - c.x) * e; c.y += (Y - c.y) * e; c.z += (Z - c.z) * e; if (Math.hypot(X - c.x, Z - c.z) > 12) c.set(X, Y, Z); this.cam.position.copy(c); if (this.shake > 0.001) { const q = this.shake * 0.2; this.cam.position.x += Math.sin(this.T * 47) * q; this.cam.position.y += Math.sin(this.T * 61 + 1) * q; } this.cam.lookAt(p.x + fx * 0.5, ty + (sl ? -0.8 : 0), p.z + fz * 0.5);
    const fov = 62 + (this.riding ? Math.min(14, Math.abs(this.speed) * 0.6) : 0); if (Math.abs(this.cam.fov - fov) > 0.1) { this.cam.fov += (fov - this.cam.fov) * Math.min(1, dt * 4); this.cam.updateProjectionMatrix(); }
  }
  wita() { const d = new Date(Date.now() + 8 * 3600e3); return { h: d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600, day: Math.floor((d.getTime() - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5) }; }
  private afterDraw(cb: () => void) {
    const gl = this.r.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) { if (sync) gl.deleteSync(sync); return; }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.raf = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.raf = window.setTimeout(cb, 80);
      }
    };
    this.raf = window.setTimeout(poll, 5);
  }
  private loop = (now: number) => {
    if (this.disposed) return;
    const raw = (now - this.last) / 1000; this.last = now; const dt = Math.min(0.05, Math.max(0.001, raw)); this.tick(dt); this.draw();
    if (raw < 0.5) {
      this.fps += (1 / Math.max(raw, 0.001) - this.fps) * 0.04; this.frT += raw;
      if (this.frT > 2.5) {
        this.frT = 0; const o = this.pr;
        if (this.gfx === "auto" && !this.isSoftwareGl) {
          this.pr = stepDynamicRatio(this.pr, this.fps, this.gfxProfile, devicePixelRatio || 1);
          if (o !== this.pr) this.r.setPixelRatio(this.pr);
        }
      }
    }
    if (this.isSoftwareGl) this.afterDraw(() => this.loop(performance.now()));
    else this.raf = requestAnimationFrame(this.loop);
  };
  tick(dt: number) {
    this.T += dt; const p = this.pos, thr = this.phase === "play" ? this.player(dt) : 0; const W = this.wita(); if (this.live) this.hour = W.h; else this.hour = (this.hour + dt / 3600) % 24;
    this.pending = this.ch.update(p.x, p.z, this.pending > 30 ? 9 : 4); this.ch.grass(p.x, p.z); this.traffic(dt); this.wildlife(dt); if (this.phase === "play") this.quests(dt); this.guide();
    const wt = this.weather === "live" ? this.wx : this.weather === "rain" ? { cloud: 0.95, rain: 0.8, wind: 25 } : { cloud: 0.18, rain: 0, wind: 10 }; this.cloud += (wt.cloud - this.cloud) * Math.min(1, dt * 0.8); this.rainK += (wt.rain - this.rainK) * Math.min(1, dt * 0.8); this.gr.uniforms.uWet.value = this.rainK; this.ch.time.value = this.T; this.ch.wind.value = 0.4 + wt.wind / 14;
    this.living(dt, wt.wind);
    const vSpec = getVehicleSpec(this.vehicleId);
    const H = this.hero, mode = this.phase === "title" ? "pose" : this.sleeping ? "sleep" : this.swim ? "swim" : this.riding ? "ride" : !this.grounded ? "air" : "walk";
    H.root.visible = !(this.riding && vSpec.enclosed);
    H.root.position.copy(p); H.root.rotation.set(0, this.yaw, 0); H.energy = this.energy; H.update(dt, mode, Math.abs(this.speed), this.lean);
    if (this.riding) {
      this.sp = { x: p.x, y: p.y, z: p.z, yaw: this.yaw };
      H.root.rotation.set(-this.pitch, this.yaw, this.lean, "YXZ");
      H.root.position.y += vSpec.riderY * Math.cos(this.pitch);
      const b = vSpec.riderBack;
      H.root.position.x += Math.sin(this.yaw) * b;
      H.root.position.z += Math.cos(this.yaw) * b;
    }
    this.scooter.position.set(this.sp.x, this.sp.y, this.sp.z);
    const parkLean = this.riding || vSpec.air || this.vehicleId === "sports" ? 0 : -0.12;
    this.scooter.rotation.set(this.riding ? -this.pitch : 0, this.sp.yaw, this.riding ? this.lean : parkLean, "YXZ");
    if (this.activeHeli && this.vehicleId === "heli") {
      const spin = this.riding ? 24 : 1.5;
      this.activeHeli.mainRotor.rotation.y += dt * spin;
      this.activeHeli.tailRotor.rotation.x += dt * (spin * 1.9);
    }
    if (this.padHeli) {
      const nearPad = Math.hypot(p.x - this.padHeliPos.x, p.z - this.padHeliPos.z) < 10;
      this.nearHeliPad = !this.riding && !this.swim && nearPad;
      const onPadWithActive = this.vehicleId === "heli" && Math.hypot(this.sp.x - this.padHeliPos.x, this.sp.z - this.padHeliPos.z) < 10;
      this.padHeli.group.visible = !onPadWithActive;
      if (this.padHeli.group.visible) {
        this.padHeli.mainRotor.rotation.y += dt * 1.4;
        this.padHeli.tailRotor.rotation.x += dt * 2.8;
      }
    }
    this.head.intensity = this.riding ? this.sky.night * (vSpec.air ? 120 : 90) : 0; this.blob.visible = !this.riding && !this.swim && !this.sleeping; this.blob.position.set(p.x, this.w.groundAt(p.x, p.z, p.y) + 0.03, p.z);
    this.zz.forEach((s, i) => { s.visible = this.sleeping; const t = (this.T * 0.45 + i / 3) % 1; s.position.set(p.x + Math.sin(this.T + i * 2) * 0.12 + t * 0.5, p.y + 1.1 + t * 1.3, p.z - Math.cos(this.yaw) * 0.6); s.scale.setScalar(0.18 + t * 0.26); s.material.opacity = Math.sin(t * Math.PI); });
    this.camera(dt); this.sky.update(dt, W.day, this.hour, this.cloud, this.rainK, wt.wind, this.cam.position, p); this.ch.setNight(this.sky.night); 
    if ((this.info.t -= dt) < 0) { this.info.t = 0.5; const q = this.w.nearestRoad(p.x, p.z, 45); let nm = ""; if (q) { nm = this.w.names[this.w.roads[q.r].n]; if (!nm) nm = ["", "", "", "", "", "Jalan lokal", "Jalan lingkungan", "Gang", "Jalan akses", "Jalan tanah", "Jalan setapak", "Tangga", "Simpang"][this.w.roads[q.r].c]; } this.info.road = nm || (this.riding && vSpec.air ? "Udara Kuta Selatan" : this.swim ? "Laut" : "Di luar jalan"); this.info.village = this.w.village(p.x, p.z); let sea = 0; for (let k = 0; k < 8; k++) for (const d of [30, 90, 180]) if (this.w.terrain(p.x + Math.cos(k * 0.785) * d, p.z + Math.sin(k * 0.785) * d) < -0.5) sea = Math.max(sea, 1 - d / 240); this.seaK = sea; }
    this.snd.update(this.seaK, this.rainK, wt.wind, this.riding, Math.abs(this.speed), thr);
    if ((this.emitT -= dt) < 0) { this.emitT = 0.12; this.emit(); }
  }
  /** Water Blow, partikel, burung, dan hal yang menarik perhatian karakter */
  private living(dt: number, wind: number) {
    const p = this.pos, h = this.canvas.height / 1, nd = this.nd, near = Math.hypot(p.x - 8690, p.z - 795); nd.group.visible = near < 1500 || Math.hypot(p.x - 7600, p.z - 600) < 2300; if (nd.group.visible) nd.update(this.T); this.signals?.update(this.T, p.x, p.z);
    if (this.tollGlow) this.tollGlow.visible = this.sky.night > 0.12;
    for (const tg of this.tollGates) {
      if (tg.cooldown > 0) tg.cooldown -= dt;
      const dist = Math.hypot(p.x - tg.def.x, p.z - tg.def.z);
      const [lx, lz] = toGateLocal(tg.def, p.x, p.z);
      const altOk = Math.abs(p.y - tg.def.y) < 10;
      let targetLift = altOk ? computeTollBarrierLift(dist) : 0;
      if (targetLift < 1 && dist < 80) {
        for (const a of this.agents) {
          if (a.on && !a.ped && Math.hypot(a.x - tg.def.x, a.z - tg.def.z) < 28) { targetLift = 1; break; }
        }
      }
      tg.lift += (targetLift - tg.lift) * Math.min(1, dt * 6);
      const angle = tg.lift * 1.32;
      for (const arm of tg.arms) {
        const dir = (arm.userData.dir as number) || 1;
        arm.rotation.z = dir * angle;
      }
      if (altOk && this.phase === "play" && tg.cooldown <= 0 && isTollCrossing(tg.prevLocalZ, lz, lx, tg.def.width * 0.52)) {
        tg.cooldown = 35;
        if (this.riding && !getVehicleSpec(this.vehicleId).air) {
          const fare = this.vehicleId === "sports" ? TOLL_TARIF_MOBIL : TOLL_TARIF_MOTOR;
          if (this.money >= fare) this.money -= fare;
          this.snd.blip(1320);
          this.onToast(`Tarif e-Toll Rp${fare.toLocaleString("id-ID")} — Selamat berkendara!`, tg.def.name);
        } else {
          this.snd.blip(1040);
          this.onToast(`Melewati ${tg.def.name}.`);
        }
      }
      tg.prevLocalZ = altOk ? lz : null;
    }
    for (const j of this.monumentJets) { if (Math.hypot(p.x - j.x, p.z - j.z) < 260) { const s = 0.88 + Math.sin(this.T * 4.4 + j.phase) * j.amp; j.mesh.scale.set(1, s, 1); j.mesh.position.y = j.baseY + (s - 1) * 0.7; } } this.motes.u.uT.value = this.T; this.motes.u.uC.value.copy(this.cam.position); this.motes.u.uN.value = this.sky.night > 0.7 ? 1 : 0; this.motes.u.uH.value = h; this.motes.u.uK.value = 1 - this.rainK; this.puffs.update(dt, h); this.birds.update(this.T, p); this.birds.mesh.visible = this.sky.night < 0.6 && this.rainK < 0.5;
    if (near < 900) { const b = nd.blow.update(dt, wind, this.cam.position, h), d = Math.hypot(p.x - 8792, p.z - 893); if (b) { this.snd.boom(Math.max(0, 1 - d / 190) * b); if (d < 60 && this.phase === "play") this.shake = Math.max(this.shake, b * (1 - d / 60) * 0.55); if (d < 15 && this.phase === "play") this.wetT = 5; } }
    this.shake = Math.max(0, this.shake - dt * 0.55); this.wetT = Math.max(0, this.wetT - dt); this.post.drops += ((Math.min(1, this.wetT / 3) || this.rainK * 0.28) - this.post.drops) * Math.min(1, dt * 1.6); if (this.post.drops < 0.02) this.post.drops = 0;
    if (this.riding && !getVehicleSpec(this.vehicleId).air && Math.abs(this.speed) > 6 && this.rainK < 0.2 && Math.random() < dt * 14) this.puffs.emit(p.x - Math.sin(this.yaw) * 0.8, p.y, p.z - Math.cos(this.yaw) * 0.8, 1, { col: [0.62, 0.58, 0.5], size: 0.5, up: 0.4, alpha: 0.16, life: 1 }); if (this.riding && !getVehicleSpec(this.vehicleId).air && this.rainK > 0.3 && Math.abs(this.speed) > 4) this.puffs.emit(p.x - Math.sin(this.yaw) * 0.7, p.y, p.z - Math.cos(this.yaw) * 0.7, 1, { col: [0.9, 0.95, 1], size: 0.35, up: 1, grav: 2, alpha: 0.3 });
    let bd = 11, tx = 0, tz = 0, ty = 0; const see = (x: number, z: number, y: number) => { const d = Math.hypot(x - p.x, z - p.z); if (d > 0.8 && d < bd && Math.cos(Math.atan2(x - p.x, z - p.z) - this.yaw) > 0.1) { bd = d; tx = x; tz = z; ty = y; } }; for (const a of this.agents) if (a.on) see(a.x, a.z, a.y + 1.4); for (const m of this.monkeys) see(m.x, m.z, p.y + 0.4); if (Math.hypot(p.x - 8792, p.z - 893) < 45) { tx = 8792; tz = 893; ty = 9; bd = 1; } else if (bd >= 11) { const d = Math.hypot(p.x - KEY.statue[0], p.z - KEY.statue[1]); if (d < 60 && d > 9) { tx = KEY.statue[0]; tz = KEY.statue[1]; ty = 20; bd = 1; } }
    if (bd < 11) { const a = Math.atan2(tx - p.x, tz - p.z) - this.yaw, y = Math.atan2(Math.sin(a), Math.cos(a)); this.hero.look = Math.abs(y) < 1.7 ? { yaw: y, pitch: -Math.atan2(ty - p.y - 1.2, Math.hypot(tx - p.x, tz - p.z)) } : null; } else this.hero.look = null;
  }
  private seaK = 0;
  emit() {
    let g = 0; if (this.route && this.goal) { const R = this.route; for (let i = this.routeI + 1; i < R.length / 2; i++) { const a = i === this.routeI + 1 ? [this.pos.x, this.pos.z] : [R[i * 2 - 2], R[i * 2 - 1]]; g += Math.hypot(R[i * 2] - a[0], R[i * 2 + 1] - a[1]); } } else if (this.goal) g = Math.hypot(this.goal.x - this.pos.x, this.goal.z - this.pos.z);
    const spec = getVehicleSpec(this.vehicleId);
    const canRide = !this.riding && !this.swim && (this.nearHeliPad || Math.hypot(this.sp.x - this.pos.x, this.sp.z - this.pos.z) < Math.max(4.5, spec.radius + 3));
    this.onSnap({ phase: this.phase, riding: this.riding, sleeping: this.sleeping, swimming: this.swim, speed: Math.abs(this.speed) * 3.6, energy: this.energy, money: this.money, road: this.info.road, village: this.info.village, x: this.pos.x, z: this.pos.z, yaw: this.yaw, alt: Math.max(0, this.pos.y), odo: this.odo, temp: this.wx.temp, sky: this.weather === "live" ? this.wx.txt : this.weather === "rain" ? "Hujan" : "Cerah", hour: this.hour, live: this.live, near: this.near?.t || "", canRide, mission: this.mission ? { ...this.mission } : null, goalDist: g, goalName: this.goal?.name || "", stamps: [...this.stamps], orders: this.orders, fps: this.fps, streaming: this.pending, gfx: this.gfx, gfxActive: this.gfxProfile.id, touchUi: this.touchUi, vehicleId: this.vehicleId, vehicleName: spec.name, isAir: spec.air, nearHeli: this.nearHeliPad, autoPilot: this.autoPilot });
  }
}
