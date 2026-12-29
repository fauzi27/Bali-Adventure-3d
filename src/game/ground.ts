import * as THREE from "three";
import { CH, NX, NZ, World } from "./world";
import { TEX, TRI, VARY, worldVaryings } from "./materials";

export const rng = (s: number) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const AREA = ["", "#ddcb9f", "#5f7442", "#52633f", "#7a8450", "#46bccb", "#4b8d95", "#6fa545", "#7d9a4c", "#7f9a4c", "#5b9a5c", "#8d8d89", "#b9a27a", "#98936c", "#a49a82", "#83837f", "#5c5d60"];
const ROADC = ["#55575a", "#58595b", "#5a5b5d", "#5f6062", "#666667", "#6d6c6a", "#74726e", "#817d75", "#8a857b", "#a08e6b", "#b5a88d", "#b0a593", "#58595b"];

function noiseCanvas(size: number, seed: number, cells: number[]) {
  const c = document.createElement("canvas"); c.width = c.height = size;
  const g = c.getContext("2d")!, im = g.createImageData(size, size), r = rng(seed), f = new Float32Array(size * size);
  cells.forEach((n, o) => {
    const v = Float32Array.from({ length: n * n }, r), a = 1 / (o + 1);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const u = (x / size) * n, w = (y / size) * n, i = Math.floor(u), j = Math.floor(w), s = u - i, t = w - j, ss = s * s * (3 - 2 * s), tt = t * t * (3 - 2 * t);
      const q = (a: number, b: number) => v[(b % n) * n + (a % n)];
      f[y * size + x] += a * ((q(i, j) * (1 - ss) + q(i + 1, j) * ss) * (1 - tt) + (q(i, j + 1) * (1 - ss) + q(i + 1, j + 1) * ss) * tt - 0.5);
    }
  });
  for (let i = 0; i < f.length; i++) { const v = Math.max(0, Math.min(255, 128 + f[i] * 170)); im.data.set([v, v, v, 255], i * 4); }
  g.putImageData(im, 0, 0); return c;
}
export function noiseTexture(size = 256, seed = 3, cells = [8, 32, 96]) {
  const t = new THREE.CanvasTexture(noiseCanvas(size, seed, cells)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

export class Ground {
  mat: THREE.MeshStandardMaterial;
  detail = noiseTexture();
  globalCanvas = document.createElement("canvas");
  loadedTex: THREE.DataTexture;
  private hi = document.createElement("canvas");
  private lo = document.createElement("canvas");
  private mask = document.createElement("canvas");
  private patch: HTMLCanvasElement;
  uniforms: Record<string, THREE.IUniform>;
  farGroup = new THREE.Group();
  aniso = 4;
  private farTex?: THREE.CanvasTexture;
  private farMatFull?: THREE.MeshStandardMaterial;
  private farMatLite?: THREE.MeshLambertMaterial;
  constructor(private w: World, private r: THREE.WebGLRenderer, public mapSize: number, hiSize = 512, loSize = 256, aniso = 4) {
    this.hi.width = this.hi.height = hiSize; this.lo.width = this.lo.height = loSize; this.mask.width = this.mask.height = 120; this.aniso = aniso;
    this.patch = noiseCanvas(256, 9, [4, 16, 48]);
    this.loadedTex = new THREE.DataTexture(new Uint8Array(NX * NZ * 4), NX, NZ); this.loadedTex.needsUpdate = true;
    this.uniforms = { uDetail: { value: this.detail }, uLoaded: { value: this.loadedTex }, uOrg: { value: new THREE.Vector4(w.X0, w.Z0, NX * CH, NZ * CH) }, uWet: { value: 0 } };
    this.mat = this.makeMat(false);
  }
  setQuality(hiSize: number, loSize: number, aniso: number, farSimple: boolean) {
    this.hi.width = this.hi.height = hiSize;
    this.lo.width = this.lo.height = loSize;
    this.aniso = aniso;
    if (this.farTex) { this.farTex.anisotropy = Math.min(aniso, this.r.capabilities.getMaxAnisotropy()); this.farTex.needsUpdate = true; }
    const targetMat = farSimple ? this.farMatLite : this.farMatFull;
    if (targetMat) this.farGroup.children.forEach((c) => { (c as THREE.Mesh).material = targetMat; });
  }
  private makeFarLite(tex: THREE.Texture) {
    const m = new THREE.MeshLambertMaterial({ map: tex, side: THREE.FrontSide });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uLoaded: this.uniforms.uLoaded, uOrg: this.uniforms.uOrg, uWet: this.uniforms.uWet });
      s.vertexShader = worldVaryings(s.vertexShader);
      s.fragmentShader = (VARY + "uniform sampler2D uLoaded; uniform vec4 uOrg; uniform float uWet;\n" + s.fragmentShader)
        .replace("#include <map_fragment>", "if(texture2D(uLoaded,(vWp.xz-uOrg.xy)/uOrg.zw).r>.5) discard;\n#include <map_fragment>\ndiffuseColor.rgb*=1.-.22*uWet;");
    };
    m.customProgramCacheKey = () => "farLite1";
    return m;
  }
  /** far: dunia jauh; island: petak pulau detail (atribut aRock) */
  makeMat(far: boolean, island = false) {
    const m = new THREE.MeshStandardMaterial({ side: THREE.FrontSide, roughness: 0.92, metalness: 0 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.uniforms, { uG: { value: TEX.grass }, uS: { value: TEX.sand }, uR: { value: TEX.rock }, uA: { value: island ? TEX.paving : TEX.asphalt } });
      s.vertexShader = worldVaryings(s.vertexShader); if (island) s.vertexShader = "attribute float aRock; varying float vR;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvR=aRock;");
      s.fragmentShader = (VARY + (island ? "varying float vR;\n" : "") + "uniform sampler2D uDetail,uLoaded,uG,uS,uR,uA; uniform vec4 uOrg; uniform float uWet;\n" + TRI + s.fragmentShader)
        .replace("#include <map_fragment>", `${far ? "if(texture2D(uLoaded,(vWp.xz-uOrg.xy)/uOrg.zw).r>.5) discard;" : ""}
#include <map_fragment>
vec3 wN=normalize(vWn), pN=wN; float D=length(vWp-cameraPosition), nr=1.-smoothstep(12.,95.,D);
float n1=texture2D(uDetail,vWp.xz*.13).r, n2=texture2D(uDetail,vWp.xz*.031).r, n4=texture2D(uDetail,vWp.zx*.0043).r;
vec3 bs=diffuseColor.rgb; float mx=max(bs.r,max(bs.g,bs.b)), sat=(mx-min(bs.r,min(bs.g,bs.b)))/max(mx,.001);
float gW=smoothstep(-.03,.1,(bs.g-bs.r)/max(mx,.001)), aW=(1.-gW)*(1.-smoothstep(.2,.36,sat)), sW=max(0.,1.-gW-aW);
float rk=1.-smoothstep(.62,.84,wN.y); ${island ? "rk=max(rk*step(.02,vR),vR); rk=smoothstep(.12,.55,rk+(n1-.5)*.5);" : ""}
vec2 P=vWp.xz; vec3 g1=texture2D(uG,P*.42).xyz, g2=texture2D(uG,P.yx*.11+.3).xyz, s1=texture2D(uS,P*.3).xyz, s2=texture2D(uS,P.yx*.07).xyz, a1=texture2D(uA,P*${island ? ".46" : ".33"}).xyz;
float lg=mix(g2.z,g1.z*.65+g2.z*.35,nr)*2., ls=mix(s2.z,s1.z*.6+s2.z*.4,nr)*2., la=mix(1.,a1.z*2.,.35+.65*nr);
vec2 tn=((g1.xy*2.-1.)*gW*1.1+(s1.xy*2.-1.)*sW*.8+(a1.xy*2.-1.)*aW*.9)*nr; pN+=vec3(tn.x,0.,-tn.y);
vec3 gc=bs*mix(vec3(1.22,1.02,.8),vec3(.74,.9,.7),smoothstep(.3,.7,n4*.55+n2*.45)); gc=mix(gc,vec3(.3,.235,.12),smoothstep(.66,.9,n2*.6+n1*.4)*.5);
diffuseColor.rgb=gc*gW*mix(1.,lg,.85)*.86+bs*sW*mix(1.,ls,.8)*.95+bs*aW*mix(1.,la,.85); diffuseColor.rgb*=.86+.28*n2;
float rough=gW*.95+sW*.93+aW*.86;
if(rk>.01){ vec3 rN=wN; float l1=tri(uR,vWp*.21,wN,1.25,rN); vec3 r2=wN; float l2=tri(uR,vWp*.047+.4,wN,.7,r2); float L=l1*.6+l2*.4; float st=texture2D(uDetail,vec2((vWp.x+vWp.z)*.02,vWp.y*.11)).r;
${island ? "float ck=texture2D(uDetail,vWp.xz*.55+vWp.y*.2).r; vec3 rc=mix(vec3(.06,.048,.034),vec3(.36,.285,.185),smoothstep(.34,.66,n1*.4+n2*.3+ck*.3)); rc=mix(rc,vec3(.5,.45,.36),smoothstep(.62,.8,ck*.6+n1*.4)*.6); rc*=mix(1.,.35,smoothstep(.55,.3,ck)*wN.y); rc=mix(rc,vec3(.022,.024,.022),smoothstep(1.5,.2,vWp.y));" : "vec3 rc=mix(vec3(.2,.165,.115),vec3(.6,.53,.41),smoothstep(.25,.75,st*.75+n1*.25)); rc=mix(rc,vec3(.09,.13,.05),smoothstep(.55,.8,n2)*.7); rc=mix(rc,vec3(.05,.05,.043),smoothstep(3.2,.4,vWp.y));"}
diffuseColor.rgb=mix(diffuseColor.rgb,rc*mix(1.,L,1.05),rk); pN=mix(pN,rN+r2-wN,rk); rough=mix(rough,.82,rk); }
float wt=smoothstep(.95,.12,vWp.y+(n1-.5)*.3); diffuseColor.rgb*=1.-.5*wt*(1.-rk*.5); rough=mix(rough,.24,wt);
float pud=uWet*(aW*.75+.25)*smoothstep(.5,.62,n2+uWet*.12)*step(.97,wN.y); diffuseColor.rgb*=1.-.32*uWet-.25*pud; rough=mix(rough-.28*uWet,.04,pud); pN=mix(pN,wN,pud);`)
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=clamp(rough,.04,1.);")
        .replace("#include <normal_fragment_maps>", "normal=normalize((viewMatrix*vec4(normalize(pN),0.)).xyz);");
    };
    m.customProgramCacheKey = () => (far ? "far" : island ? "isl" : "near") + "2";
    return m;
  }

  /** Lukis citra permukaan dari data vektor OSM */
  paint(g: CanvasRenderingContext2D, px: number, x0: number, z0: number, span: number, spanZ: number, bins: number[], level: 0 | 1 | 2) {
    const w = this.w, S = px / span, B = 1 / S;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
    g.fillStyle = "#7d8a4e"; g.fillRect(0, 0, px, spanZ * S);
    g.setTransform(S, 0, 0, S, -x0 * S, -z0 * S); g.lineJoin = g.lineCap = "round";
    const uniq = (l: number[][], pair: boolean) => { const s = new Set<number>(); for (const b of bins) { const a = l[b]; for (let i = 0; i < a.length; i += pair ? 2 : 1) s.add(a[i]); } return [...s].sort((a, b) => a - b); };
    const line = (p: Float32Array) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); };
    // tekstur bercak vegetasi
    g.globalCompositeOperation = "soft-light"; g.globalAlpha = 0.5;
    for (const sc of level === 2 ? [1800] : [120, 480]) for (let i = Math.floor(x0 / sc); i <= (x0 + span) / sc; i++) for (let j = Math.floor(z0 / sc); j <= (z0 + spanZ) / sc; j++) g.drawImage(this.patch, i * sc, j * sc, sc, sc);
    g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
    const areas = uniq(w.areaBin, false), roads = uniq(w.roadBin, true), coasts = uniq(w.coastBin, true);
    const doArea = (t: (k: number) => boolean) => {
      for (const i of areas) {
        const a = w.areas[i]; if (!t(a.k)) continue;
        line(a.p);
        if (a.k >= 15) { g.strokeStyle = AREA[a.k]; g.lineWidth = a.k === 16 ? 45 : 18; g.stroke(); if (level < 2) { g.strokeStyle = a.k === 16 ? "#e8e8e4" : "#d9b23c"; g.lineWidth = a.k === 16 ? 0.9 : 0.3; if (a.k === 16) g.setLineDash([30, 20]); g.stroke(); g.setLineDash([]); } continue; }
        g.fillStyle = AREA[a.k]; g.globalAlpha = a.k === 13 || a.k === 14 ? 0.45 : 1; g.fill(); g.globalAlpha = 1;
        if (a.k === 5 && level < 2) { g.strokeStyle = "#d8cfbd"; g.lineWidth = 0.8; g.stroke(); }
        if (a.k === 10 && level < 2) { g.strokeStyle = "#e6ead9"; g.lineWidth = 0.15; g.stroke(); }
        if (a.k === 1 && level < 2) { g.strokeStyle = "rgba(221,203,159,.55)"; g.lineWidth = 4; g.stroke(); }
      }
    };
    doArea((k) => k === 13 || k === 14 || (k >= 2 && k <= 4) || k === 8 || k === 9 || k === 12);
    for (const i of coasts) { const c = w.coast[i]; line(c.p); if (c.m) { g.strokeStyle = "#4b5c39"; g.lineWidth = 80; g.stroke(); } else { g.strokeStyle = "rgba(205,190,145,.5)"; g.lineWidth = 44; g.stroke(); g.strokeStyle = "#dfcfa6"; g.lineWidth = 30; g.stroke(); } }
    // halaman rumah
    const blds = bins.flatMap((b) => (level === 2 ? w.bldBin[b] : w.bldHit[b]));
    if (level === 2) { g.fillStyle = "#b06a4c"; blds.forEach((i, n) => { if (n % 60 === 0) { if (n) g.fill(); g.beginPath(); } const s = w.bs[i], e = w.bs[i + 1]; g.moveTo(w.bp[s * 2], w.bp[s * 2 + 1]); for (let k = s + 1; k < e; k++) g.lineTo(w.bp[k * 2], w.bp[k * 2 + 1]); g.closePath(); }); g.fill(); }
    g.beginPath();
    if (level < 2) for (const i of blds) { const s = w.bs[i], e = w.bs[i + 1]; g.moveTo(w.bp[s * 2], w.bp[s * 2 + 1]); for (let k = s + 1; k < e; k++) g.lineTo(w.bp[k * 2], w.bp[k * 2 + 1]); g.closePath(); }
    if (level < 2) { g.strokeStyle = "rgba(168,156,128,.5)"; g.lineWidth = 7; g.stroke(); g.strokeStyle = "rgba(178,170,152,.8)"; g.lineWidth = 2.4; g.stroke(); g.fillStyle = "#8f887a"; g.fill(); }
    doArea((k) => k === 1 || k === 7 || k === 10 || k === 11 || k >= 15);
    // jalan
    const order = [10, 11, 9, 8, 7, 6, 5, 12, 4, 3, 2, 1, 0], by = new Map<number, number[]>();
    for (const i of roads) { const c = w.roads[i].c; if (!by.has(c)) by.set(c, []); by.get(c)!.push(i); }
    const ok = (i: number) => level === 2 || !w.roads[i].br;
    if (level < 2) for (const c of order) for (const i of by.get(c) || []) if (ok(i)) {
      const r = w.roads[i]; line(r.p);
      if (r.bp) { g.strokeStyle = "#d8d6cf"; g.lineWidth = r.w + 0.55; g.stroke(); }
      else if (c <= 3 || (c === 12 && r.w >= 5)) { g.strokeStyle = "#989284"; g.lineWidth = r.w + 4.4; g.stroke(); g.strokeStyle = "#cbc5b8"; g.lineWidth = r.w + 3.6; g.stroke(); g.lineCap = "butt"; g.strokeStyle = "#e9e7e0"; g.lineWidth = r.w + 0.5; g.stroke(); g.strokeStyle = "#2b2c2e"; g.setLineDash([1.1, 1.1]); g.stroke(); g.setLineDash([]); g.lineCap = "round"; }
      else if (c < 9 || c === 12) { g.strokeStyle = c < 7 || c === 12 ? "#9a937f" : "#938b72"; g.lineWidth = r.w + 1; g.stroke(); }
    }
    for (const c of order) for (const i of by.get(c) || []) if (ok(i)) { const r = w.roads[i]; line(r.p); g.strokeStyle = level === 2 && c <= 4 ? "#dcd6c4" : r.bp ? "#474b52" : ROADC[c]; g.lineWidth = Math.max(r.w, level === 2 ? (c < 5 ? 2.2 * B : c < 8 ? 1.1 * B : 0.5 * B) : 0); if (c >= 9 && c < 12) g.setLineDash([]); g.stroke(); }
    if (level === 0) {
      g.lineCap = "butt";
      for (const c of order) if (c <= 5 || c === 12) for (const i of by.get(c) || []) if (ok(i)) {
        const r = w.roads[i]; if (r.bp) continue; line(r.p);
        if (c <= 4 && !r.ow) { g.strokeStyle = "#e7e5dc"; g.lineWidth = 0.14; g.setLineDash([3, 4]); g.stroke(); g.setLineDash([]); }
        else if (r.ow && r.w > 5.5) { g.strokeStyle = "#e7e5dc"; g.lineWidth = 0.14; g.setLineDash([3, 5]); g.stroke(); g.setLineDash([]); }
      }
      g.lineCap = "round";
    }
    doArea((k) => k === 5 || k === 6);
  }
  makeTexture(ci: number, hi: boolean) {
    const x0 = this.w.X0 + (ci % NX) * CH, z0 = this.w.Z0 + Math.floor(ci / NX) * CH, c = hi ? this.hi : this.lo;
    this.paint(c.getContext("2d")!, c.width, x0, z0, CH, CH, [ci], hi ? 0 : 1);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(hi ? this.aniso : Math.max(1, this.aniso >> 1), this.r.capabilities.getMaxAnisotropy()); t.flipY = false;
    this.r.initTexture(t); return t;
  }
  /** Kelas permukaan 2 m/px untuk penempatan pohon */
  makeMask(ci: number) {
    const g = this.mask.getContext("2d", { willReadFrequently: true })!, w = this.w, x0 = w.X0 + (ci % NX) * CH, z0 = w.Z0 + Math.floor(ci / NX) * CH;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#000"; g.fillRect(0, 0, 120, 120); g.setTransform(0.5, 0, 0, 0.5, -x0 / 2, -z0 / 2); g.lineJoin = g.lineCap = "round";
    const code = [0, 120, 60, 90, 30, 255, 255, 220, 20, 25, 255, 255, 230, 0, 0, 255, 255];
    const line = (p: Float32Array) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); };
    const col = (v: number) => `rgb(${v},${v},${v})`;
    const late: number[] = [];
    for (const i of w.areaBin[ci]) { const a = w.areas[i], c = code[a.k]; if (!c) continue; if (c > 200) { late.push(i); continue; } line(a.p); g.fillStyle = col(c); g.fill(); }
    const cs = new Set<number>(); w.coastBin[ci].forEach((v, i) => i % 2 || cs.add(v));
    cs.forEach((i) => { const c = w.coast[i]; line(c.p); g.strokeStyle = col(c.m ? 90 : 120); g.lineWidth = c.m ? 90 : 30; g.stroke(); });
    for (const i of late) { const a = w.areas[i]; line(a.p); g.strokeStyle = g.fillStyle = "#fff"; g.lineWidth = a.k === 16 ? 200 : a.k === 15 ? 40 : 3; g.fill(); g.stroke(); }
    g.fillStyle = g.strokeStyle = "#fff"; g.lineWidth = 4; g.beginPath();
    for (const i of w.bldHit[ci]) { const s = w.bs[i], e = w.bs[i + 1]; g.moveTo(w.bp[s * 2], w.bp[s * 2 + 1]); for (let k = s + 1; k < e; k++) g.lineTo(w.bp[k * 2], w.bp[k * 2 + 1]); g.closePath(); }
    g.fill(); g.stroke();
    const rs = new Set<number>(); w.roadBin[ci].forEach((v, i) => i % 2 || rs.add(v));
    rs.forEach((i) => { const r = w.roads[i]; line(r.p); g.lineWidth = r.w + 4; g.stroke(); });
    return g.getImageData(0, 0, 120, 120).data;
  }
  geometry(ci: number, step: number, n: number, x0: number, z0: number, uvGlobal: boolean) {
    const w = this.w, V = n + 1, pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [], S = w.STEP; void ci;
    const hAt = (x: number, z: number) => w.h[Math.max(0, Math.min(w.H - 1, Math.round((z - w.Z0) / S))) * w.W + Math.max(0, Math.min(w.W - 1, Math.round((x - w.X0) / S)))];
    const v = (x: number, z: number, dy: number) => {
      const l = hAt(x - S, z), r = hAt(x + S, z), u = hAt(x, z - S), d = hAt(x, z + S), L = Math.hypot(l - r, 2 * S, u - d);
      pos.push(x, hAt(x, z) + dy, z); nor.push((l - r) / L, (2 * S) / L, (u - d) / L);
      uv.push(uvGlobal ? (x - w.X0) / (NX * CH) : (x - x0) / (n * step), uvGlobal ? (z - w.Z0) / (NZ * CH) : (z - z0) / (n * step));
    };
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) v(x0 + i * step, z0 + j * step, 0);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * V + i, b = a + V, c = b + 1, d = a + 1; idx.push(a, b, d, b, c, d); }
    // rok tepi menutup celah antar tingkat detail
    const edge = (get: (i: number) => number, flip: boolean) => { for (let i = 0; i <= n; i++) { const q = get(i) * 3; v(pos[q], pos[q + 2], -6); if (i) { const k = pos.length / 3 - 1, a = get(i - 1), b = get(i); if (flip) idx.push(a, b, k - 1, b, k, k - 1); else idx.push(a, k - 1, b, b, k - 1, k); } } };
    edge((i) => i, true); edge((i) => n * V + i, false); edge((i) => i * V, false); edge((i) => i * V + n, true);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    return g;
  }
  buildFar(farSimple = false) {
    const c = this.globalCanvas; c.width = this.mapSize; c.height = Math.round((this.mapSize * NZ) / NX);
    this.paint(c.getContext("2d")!, c.width, this.w.X0, this.w.Z0, NX * CH, NZ * CH, Array.from({ length: NX * NZ }, (_, i) => i), 2);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = Math.min(this.aniso, this.r.capabilities.getMaxAnisotropy());
    this.farTex = t;
    this.farMatFull = this.makeMat(true); this.farMatFull.map = t;
    this.farMatLite = this.makeFarLite(t);
    const m = farSimple ? this.farMatLite : this.farMatFull;
    for (let j = 0; j < NZ / 4; j++) for (let i = 0; i < Math.ceil(NX / 4); i++) this.farGroup.add(new THREE.Mesh(this.geometry(0, 40, 24, this.w.X0 + i * 960, this.w.Z0 + j * 960, true), m));
  }
  /** Peta 2D memerlukan laut di atas kanvas global */
  tintSea() {
    const c = document.createElement("canvas"); c.width = this.w.W; c.height = this.w.H;
    const g = c.getContext("2d")!, im = g.createImageData(c.width, c.height);
    for (let k = 0; k < this.w.h.length; k++) { const h = (this.w.h0 ?? this.w.h)[k]; if (h < 0) { const t = Math.min(1, -h / 7); im.data.set([112 - 62 * t, 201 - 68 * t, 208 - 30 * t, 255], k * 4); } else { const l = k % c.width ? this.w.h[k] - this.w.h[k - 1] : 0; im.data.set(l > 0 ? [255, 255, 255, Math.min(70, l * 14)] : [20, 30, 50, Math.min(90, -l * 14)], k * 4); } }
    g.putImageData(im, 0, 0);
    const m = document.createElement("canvas"); m.width = this.globalCanvas.width; m.height = this.globalCanvas.height; const q = m.getContext("2d")!;
    q.drawImage(this.globalCanvas, 0, 0); q.drawImage(c, 0, 0, m.width, m.height); return m;
  }
}
