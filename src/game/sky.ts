import * as THREE from "three";
import { NX, NZ, CH, World } from "./world";
import { noiseTexture } from "./ground";
import { LIGHT } from "./materials";

/** Posisi matahari sebenarnya untuk lintang/bujur Kuta Selatan. day = hari dalam tahun, h = jam WITA */
export function sunDir(day: number, h: number, out = new THREE.Vector3()) {
  const lat = (-8.8 * Math.PI) / 180, g = ((2 * Math.PI) / 365) * (day - 1 + (h - 12) / 24);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const d = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g);
  const ha = ((((h * 60 + eq + 4 * 115.16 - 480) / 4 - 180) * Math.PI) / 180);
  return out.set(-Math.cos(d) * Math.sin(ha), Math.sin(lat) * Math.sin(d) + Math.cos(lat) * Math.cos(d) * Math.cos(ha), -(Math.sin(d) * Math.cos(lat) - Math.cos(d) * Math.sin(lat) * Math.cos(ha))).normalize();
}
const mix = (a: THREE.Color, b: THREE.Color, t: number) => a.clone().lerp(b, Math.max(0, Math.min(1, t)));
const C = (h: string) => new THREE.Color(h), ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export class Sky {
  sun = new THREE.DirectionalLight("#fff", 3); hemi = new THREE.HemisphereLight("#fff", "#887", 1);
  dome: THREE.Mesh; water: THREE.Mesh; rain: THREE.LineSegments; fog = new THREE.FogExp2("#bcd6e4", 0.00019);
  dir = new THREE.Vector3(0, 1, 0); night = 0; fogScale = 1; u: Record<string, THREE.IUniform>; wu: Record<string, THREE.IUniform>;
  light = new THREE.Vector3(); private envS?: THREE.Scene; private envT = [1e9, 0]; private pm?: THREE.PMREMGenerator; private envRT?: THREE.WebGLRenderTarget;
  setShadowQuality(enabled: boolean, size: number) {
    this.sun.castShadow = enabled;
    if (this.sun.shadow.mapSize.x !== size || this.sun.shadow.mapSize.y !== size) {
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
      this.sun.shadow.mapSize.set(size, size);
    }
  }
  /** Pantulan lingkungan diambil dari langit yang sedang tampil */
  env(r: THREE.WebGLRenderer, scene: THREE.Scene, h: number, cloud: number) {
    if (Math.abs(h - this.envT[0]) < 0.12 && Math.abs(cloud - this.envT[1]) < 0.09) return; this.envT = [h, cloud];
    if (!this.envS) { this.envS = new THREE.Scene(); const d = new THREE.Mesh(this.dome.geometry, this.dome.material); d.scale.setScalar(0.005); d.frustumCulled = false; this.envS.add(d); this.pm = new THREE.PMREMGenerator(r); }
    this.u.uEnv.value = 1; const old = this.envRT; this.envRT = this.pm!.fromScene(this.envS, 0, 0.1, 100); this.u.uEnv.value = 0; scene.environment = this.envRT.texture; old?.dispose();
  }
  constructor(scene: THREE.Scene, w: World) {
    const noise = noiseTexture(256, 21, [4, 8, 16, 32, 64]);
    this.u = { uSun: { value: this.dir }, uTop: { value: C("#2f7fc4") }, uHor: { value: C("#bcd6e4") }, uGlow: { value: C("#ffb067") }, uCloud: { value: 0.35 }, uCloudC: { value: C("#ffffff") }, uNight: { value: 0 }, uT: { value: 0 }, uN: { value: noise }, uEnv: { value: 0 } };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(7600, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.u, vertexShader: "varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: `varying vec3 vD; uniform vec3 uSun,uTop,uHor,uGlow,uCloudC; uniform float uCloud,uNight,uT,uEnv; uniform sampler2D uN;
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
void main(){ vec3 d=normalize(vD); float e=max(d.y,0.); vec3 c=mix(uHor,uTop,pow(smoothstep(0.,.55,e),.6));
float s=max(dot(d,uSun),0.); c+=uGlow*(pow(s,5.)*.32+pow(s,40.)*.35)*(1.-e*.6)*(1.-uCloud*.75);
c+=mix(vec3(1.,.93,.8),uGlow,.45)*smoothstep(.99982,.99993,s)*26.*(1.-uCloud*.85)*step(-.02,d.y)*(1.-uEnv);
if(uNight>.01){ vec3 q=floor(d*170.); float st=h31(q); vec3 f=fract(d*170.)-.5; c+=vec3(.85,.92,1.)*step(.9965,st)*smoothstep(.35,.0,length(f))*uNight*(1.-uCloud)*smoothstep(0.,.25,d.y)*(.7+.5*sin(uT*2.+st*900.));
 vec3 m=normalize(vec3(-uSun.x,-uSun.y,-uSun.z)); float md=dot(d,m); c+=vec3(.95,.95,.85)*smoothstep(.99965,.9998,md)*1.6*uNight*(1.-uCloud*.7)+vec3(.35,.42,.6)*pow(max(md,0.),250.)*.4*uNight; }
if(d.y>.01){ vec2 p=d.xz/(d.y+.09); float n=texture2D(uN,p*.045+uT*.00045).r*.65+texture2D(uN,p*.14-uT*.0007).r*.35; float t=mix(.68,.32,uCloud); float a=smoothstep(t,t+.17,n)*smoothstep(.01,.16,d.y); float sh=texture2D(uN,p*.045+uSun.xz*.012+uT*.00045).r; c=mix(c,uCloudC*(.76+.38*smoothstep(.75,.3,sh))+uGlow*pow(s,6.)*.35,a*.92); }
if(uEnv>.5&&d.y<0.) c=mix(uHor,uHor*vec3(.34,.36,.24),smoothstep(0.,-.12,d.y)); gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }));
    this.dome.renderOrder = -10; this.dome.frustumCulled = false; scene.add(this.dome);
    const H0 = w.h0 ?? w.h, half = new Uint16Array(H0.length); for (let i = 0; i < half.length; i++) half[i] = THREE.DataUtils.toHalfFloat(H0[i]);
    const ht = new THREE.DataTexture(half, w.W, w.H, THREE.RedFormat, THREE.HalfFloatType); ht.minFilter = ht.magFilter = THREE.LinearFilter; ht.needsUpdate = true;
    this.wu = { uH: { value: ht }, uOrg: { value: new THREE.Vector4(w.X0 - 10, w.Z0 - 10, NX * CH + 20, NZ * CH + 20) }, uT: this.u.uT, uN: { value: noise }, uSun: { value: this.light }, uSunC: { value: C("#fff") }, uSkyC: this.u.uTop, uHor: this.u.uHor, uDay: { value: 1 }, uFog: { value: 0.0002 }, uWave: { value: 1 } };
    this.water = new THREE.Mesh(new THREE.PlaneGeometry(15000, 15000, 1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, uniforms: this.wu, vertexShader: "varying vec3 vP; void main(){ vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }", fragmentShader: `varying vec3 vP; uniform sampler2D uH,uN; uniform vec4 uOrg; uniform vec3 uSun,uSunC,uSkyC,uHor; uniform float uT,uDay,uFog,uWave;
void main(){ vec2 q=(vP.xz-uOrg.xy)/uOrg.zw; float dep=-texture2D(uH,q).r; if(q.x<0.||q.y<0.||q.x>1.||q.y>1.) dep=14.; vec3 V=cameraPosition-vP; float D=length(V); V/=D;
vec2 p=vP.xz; vec2 n=(texture2D(uN,p*.011+uT*vec2(.004,.003)).rg-.5); float a=texture2D(uN,p*.047+uT*vec2(-.011,.013)).r, b=texture2D(uN,p.yx*.061+uT*vec2(.012,.009)).r, c=texture2D(uN,p*.19+uT*vec2(.03,-.02)).r, d=texture2D(uN,p.yx*.17-uT*vec2(.024,.02)).r;
float fd=1./(1.+D*.004); vec3 N=normalize(vec3((a-.5)*.5+(c-.5)*.35*fd+n.x*.3,1.35/max(uWave,.4),(b-.5)*.5+(d-.5)*.35*fd+n.y*.3));
vec3 Nf=normalize(mix(vec3(0.,1.,0.),N,.45)); float F=.03+.55*pow(1.-max(dot(Nf,V),0.),4.5); float t=smoothstep(.1,9.,dep);
vec3 col=mix(vec3(.105,.43,.40),vec3(.006,.07,.125),pow(t,.42)); col*=.08+.92*uDay; col*=.85+.35*a;
vec3 R=reflect(-V,N); vec3 sky=mix(uHor,uSkyC,smoothstep(0.,.45,reflect(-V,Nf).y)*.85); col=mix(col,sky,F);
float sp=pow(max(dot(normalize(R),uSun),0.),420.); col+=uSunC*sp*5.; col+=vec3(.03,.2,.17)*uDay*smoothstep(.5,.75,a)*pow(max(dot(-V,uSun),0.),2.)*(1.-t);
float w=dep*2.6+a*2.4+uT*.75; float br=smoothstep(.75,.98,sin(w))*smoothstep(3.6,.7,dep)*smoothstep(.35,.62,b+c*.3); float ed=smoothstep(.62+.2*sin(uT*.8+a*9.),.1,dep); float cap=smoothstep(.8,.88,a*.6+d*.45)*.5*uWave*fd*step(5.,dep); float lc=1.-abs(texture2D(uN,p*.09+uT*vec2(.006,-.004)).r+texture2D(uN,p.yx*.21-uT*.005).r*.5-.74)*5.5; lc=smoothstep(.05,.85,lc); float fo=clamp(br*uWave*(.25+lc*.85)+ed*(.35+lc*.75),0.,1.)+cap*lc;
col=mix(col,vec3(.97,.99,1.)*(.12+.88*uDay),clamp(fo,0.,.95)); float al=mix(.45,.985,smoothstep(0.,3.5,dep)); al=max(max(al,F),fo);
float f=1.-exp(-uFog*uFog*D*D); col=mix(col,uHor,f); gl_FragColor=vec4(col,mix(al,1.,f));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }));
    this.water.frustumCulled = false; this.water.renderOrder = 1; scene.add(this.water);
    const N = 1500, rp = new Float32Array(N * 6); for (let i = 0; i < N; i++) { const x = Math.random() * 40 - 20, y = Math.random() * 24, z = Math.random() * 40 - 20; rp.set([x, y, z, x + 0.05, y + 0.65, z], i * 6); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute("position", new THREE.BufferAttribute(rp, 3));
    this.rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: "#c9dcea", transparent: true, opacity: 0.38, fog: false })); this.rain.frustumCulled = false; this.rain.visible = false;
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); const s = this.sun.shadow.camera; s.left = s.bottom = -70; s.right = s.top = 70; s.near = 10; s.far = 520; this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.05;
    scene.add(this.sun, this.sun.target, this.hemi, this.rain); scene.fog = this.fog;
  }
  update(dt: number, day: number, h: number, cloud: number, rain: number, wind: number, cam: THREE.Vector3, focus: THREE.Vector3) {
    sunDir(day, h, this.dir); const y = this.dir.y, dayK = ss(-0.1, 0.22, y), gold = ss(-0.2, 0.02, y) * (1 - ss(0.1, 0.42, y)); this.night = 1 - ss(-0.12, 0.1, y); this.u.uT.value += dt;
    const g = cloud * 0.8;
    const top = mix(mix(C("#081427"), C("#256fb8"), dayK), C("#46609a"), gold * 0.6), hor = mix(mix(C("#16253f"), C("#b9d9e8"), dayK), C("#f3a876"), gold * 0.75), grey = mix(C("#121a28"), C("#9eacb6"), dayK);
    this.u.uTop.value.copy(mix(top, grey, g)); this.u.uHor.value.copy(mix(hor, mix(C("#1b2636"), C("#c3ccd0"), dayK), g)); this.u.uGlow.value.copy(mix(C("#fff1cf"), C("#ff8a3c"), gold)).multiplyScalar(Math.max(0, 1 - this.night * 1.1)); this.u.uCloud.value = cloud; this.u.uNight.value = this.night;
    this.u.uCloudC.value.copy(mix(mix(C("#1b2740"), C("#ffffff"), dayK), C("#ffc09a"), gold * 0.8)).multiplyScalar(1 - cloud * 0.28);
    this.fog.color.copy(this.u.uHor.value); this.fog.density = (0.00016 + cloud * 0.00007 + rain * 0.0006) * this.fogScale; this.wu.uFog.value = this.fog.density;
    const moon = y < -0.06; this.light.copy(this.dir); if (moon) this.light.negate(); this.light.y = Math.max(this.light.y, 0.09); this.light.normalize();
    this.sun.color.copy(moon ? C("#9db8ee") : mix(C("#fff0d8"), C("#ff9b52"), gold)); this.sun.intensity = (moon ? 1.25 : 4.1 * ss(-0.05, 0.24, y)) * (1 - cloud * 0.62);
    this.hemi.color.copy(mix(C("#5f7db8"), mix(C("#cfe6f7"), C("#ffc9a6"), gold * 0.6), dayK)); this.hemi.groundColor.copy(mix(C("#25304a"), C("#a39a78"), dayK)); this.hemi.intensity = 0.85 - dayK * 0.27;
    this.wu.uSunC.value.copy(this.sun.color).multiplyScalar((moon ? 0.4 : 1) * (1 - cloud * 0.8) * this.sun.intensity * 0.6); this.wu.uDay.value = Math.max(0.07, dayK) * (1 - cloud * 0.25); this.wu.uWave.value = 0.7 + wind / 25;
    LIGHT.uSunW.value.copy(this.light); LIGHT.uSunC.value.copy(this.sun.color).multiplyScalar(this.sun.intensity * 0.5); LIGHT.uSkyC.value.copy(this.u.uHor.value); LIGHT.uWet.value = rain;
    const st = 140 / this.sun.shadow.mapSize.x, fx = Math.round(focus.x / st) * st, fz = Math.round(focus.z / st) * st; this.sun.target.position.set(fx, focus.y, fz); this.sun.position.set(fx, focus.y, fz).addScaledVector(this.light, 260);
    this.dome.position.copy(cam); this.water.position.set(cam.x, 0, cam.z);
    this.rain.visible = rain > 0.02; if (this.rain.visible) { (this.rain.material as THREE.LineBasicMaterial).opacity = 0.15 + 0.35 * rain; this.rain.position.set(cam.x, cam.y - 8 - ((this.u.uT.value * 19) % 12), cam.z); this.rain.geometry.setDrawRange(0, Math.floor(600 + rain * 2400)); }
  }
}
