import * as THREE from "three";
import grass from "../assets/tex/grass.jpg"; import sand from "../assets/tex/sand.jpg"; import rock from "../assets/tex/rock.jpg"; import asphalt from "../assets/tex/asphalt.jpg";
import paving from "../assets/tex/paving.jpg"; import coral from "../assets/tex/coral.jpg"; import planks from "../assets/tex/planks.jpg"; import bark from "../assets/tex/bark.jpg";

/** Tekstur foto CC0 (Poly Haven), dikemas: R,G = normal, B = kecerahan */
const SRC = { grass, sand, rock, asphalt, paving, coral, planks, bark };
export type Tex = keyof typeof SRC;
export const TEX = {} as Record<Tex, THREE.Texture>;
export async function loadTextures() {
  const l = new THREE.TextureLoader();
  await Promise.all((Object.keys(SRC) as Tex[]).map(async (k) => { const t = await l.loadAsync(SRC[k]); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; TEX[k] = t; }));
}
/** Cahaya bersama untuk efek tembus daun dan tepi tubuh */
export const LIGHT = { uSunW: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: new THREE.Color("#fff") }, uSkyC: { value: new THREE.Color("#9cf") }, uWet: { value: 0 } };

export const VARY = "varying vec3 vWp; varying vec3 vWn;\n";
export const worldVaryings = (v: string) => (VARY + v).replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
{ vec3 wn=objectNormal;
#ifdef USE_INSTANCING
wn=mat3(instanceMatrix)*wn;
#endif
vWn=normalize(mat3(modelMatrix)*wn); }`).replace("#include <begin_vertex>", `#include <begin_vertex>
{ vec4 wp=vec4(transformed,1.);
#ifdef USE_INSTANCING
wp=instanceMatrix*wp;
#endif
vWp=(modelMatrix*wp).xyz; }`);
export const TRI = `
float tri(sampler2D t, vec3 p, vec3 n, float s, inout vec3 nn){ vec3 b=pow(abs(n),vec3(5.)); b/=b.x+b.y+b.z; vec3 x=texture2D(t,p.zy).xyz,y=texture2D(t,p.xz).xyz,z=texture2D(t,p.xy).xyz;
vec2 dx=x.xy*2.-1., dy=y.xy*2.-1., dz=z.xy*2.-1.; nn+=s*(b.x*vec3(0.,dx.y,dx.x)+b.y*vec3(dy.x,0.,-dy.y)+b.z*vec3(dz.x,dz.y,0.)); return (x.z*b.x+y.z*b.y+z.z*b.z)*2.; }
`;
/** Material berwarna-verteks dengan permukaan foto dari tiga arah */
export function surface(tex: Tex, scale: number, o: { normal?: number; lum?: number; grime?: number; rough?: number; metal?: number; color?: string; side?: THREE.Side } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: o.rough ?? 0.85, metalness: o.metal ?? 0, color: o.color ?? "#fff", side: o.side ?? THREE.FrontSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uD = { value: TEX[tex] }; s.uniforms.uWet = LIGHT.uWet; s.vertexShader = worldVaryings(s.vertexShader);
    s.fragmentShader = (VARY + "uniform sampler2D uD; uniform float uWet;\n" + TRI + s.fragmentShader).replace("#include <color_fragment>", `#include <color_fragment>
vec3 wN=normalize(vWn)*(gl_FrontFacing?1.:-1.); vec3 pN=wN; float lm=tri(uD,vWp*${scale.toFixed(3)},wN,${(o.normal ?? 0.8).toFixed(2)},pN); vec3 q2=wN; float l2=tri(uD,vWp*${(scale * 0.17).toFixed(4)}+.37,wN,0.,q2);
diffuseColor.rgb*=mix(1.,lm,${(o.lum ?? 0.8).toFixed(2)})*mix(1.,l2,${(o.grime ?? 0.45).toFixed(2)}); diffuseColor.rgb*=1.-.3*uWet;`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(1.-lm)*.18-.45*uWet*max(wN.y,.2),.08,1.);")
      .replace("#include <normal_fragment_maps>", "normal=normalize((viewMatrix*vec4(normalize(pN),0.)).xyz);");
  };
  m.customProgramCacheKey = () => `surf${tex}${scale}${JSON.stringify(o)}`; return m;
}
/** Kanvas → tekstur tulisan transparan */
export function label(w: number, h: number, f: (g: CanvasRenderingContext2D) => void) { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d")!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
