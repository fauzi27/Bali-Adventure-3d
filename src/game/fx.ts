import * as THREE from "three";
import { LIGHT } from "./materials";

const soft = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!; for (let i = 0; i < 46; i++) { const a = i * 2.4, d = Math.sqrt(i / 46) * 34, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, r = 14 + (i % 5) * 4, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, "rgba(255,255,255,.17)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(0, 0, 128, 128); } return new THREE.CanvasTexture(c); })();

/** Semburan Water Blow: ombak masuk celah, tertahan, lalu meledak ke atas */
export class Blow {
  group = new THREE.Group(); private t = 6; private dur = 9; private pow = 0.8; private hit = false; private u: Record<string, THREE.IUniform>; private fu: Record<string, THREE.IUniform>; private bow: THREE.Mesh; private foam: THREE.Mesh; mist = 0;
  constructor(public a: THREE.Vector3, public b: THREE.Vector3) {
    const N = 4200, M = 950, T = N + M, s = new Float32Array(T * 4), k = new Float32Array(T); for (let i = 0; i < T; i++) { s.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4); k[i] = i < N ? 0 : 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(T * 3), 3)); g.setAttribute("s", new THREE.BufferAttribute(s, 4)); g.setAttribute("k", new THREE.BufferAttribute(k, 1));
    this.u = { uT: { value: 99 }, uP: { value: 1 }, uA: { value: a }, uB: { value: b }, uW: { value: 0.4 }, tS: { value: soft }, uSunC: LIGHT.uSunC, uSkyC: LIGHT.uSkyC, uH: { value: 720 } };
    const pts = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: `attribute vec4 s; attribute float k; uniform float uT,uP,uW,uH; uniform vec3 uA,uB; varying float vA,vK,vL;
void main(){ float t0=s.w*(k>.5?.9:.75), t=uT-t0; vec3 o=mix(uA,uB,pow(s.x,1.7)); o.x+=(s.y-.5)*2.4; float up=(k>.5?(6.5+12.*s.z):(10.+9.5*pow(s.z,1.4)))*uP*mix(1.,.5,s.x); vec2 sd=vec2(s.y-.5,fract(s.x*7.3)-.62)*(k>.5?3.6:7.)*uP;
float dr=k>.5?.55:.16, e=(1.-exp(-dr*t))/dr; vec3 p=o+vec3(sd.x*e+uW*t*t*(k>.5?.75:.3),up*e-(k>.5?2.1:4.6)*t*t,sd.y*e); float life=k>.5?4.4:3.2; vA=t<0.||p.y<-.4?0.:smoothstep(0.,.12,t)*(1.-smoothstep(life*.45,life,t))*(k>.5?.5:.7); vK=k; vL=clamp((p.y-o.y)*.07,0.,1.);
vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; float z=k>.5?(1.1+t*2.2):(.035+.1*s.y*s.y+t*.04); gl_PointSize=min(z*uH*projectionMatrix[1][1]*.5/max(-m.z,.3),k>.5?460.:26.); if(vA<=.001) gl_Position=vec4(2.,2.,2.,1.); }`,
      fragmentShader: `uniform sampler2D tS; uniform vec3 uSunC,uSkyC; varying float vA,vK,vL; void main(){ vec2 q=gl_PointCoord-.5; float a=vK>.5?texture2D(tS,gl_PointCoord).a*1.15:smoothstep(.5,.12,length(q)); vec3 c=uSkyC*.62+uSunC*(.26+.16*vL)*(vK>.5?.75+.4*(1.-gl_PointCoord.y):1.); gl_FragColor=vec4(c,a*vA);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); pts.frustumCulled = false; pts.renderOrder = 4;
    this.fu = { uT: { value: 0 }, uF: { value: 0 }, uSunC: LIGHT.uSunC, uSkyC: LIGHT.uSkyC };
    this.foam = new THREE.Mesh(new THREE.PlaneGeometry(13, 34, 26, 60).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.fu, vertexShader: "uniform float uT,uF; varying vec2 q; varying float vh; void main(){ vec3 p=position; q=p.xz; float n=sin(p.x*1.1+uT*2.3)*sin(p.z*.7-uT*2.9)+.5*sin(p.x*2.3-uT*3.7+p.z*1.9); p.y+=n*(.16+uF*.32)-smoothstep(0.,17.,p.z)*uF*1.4; vh=n; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }", fragmentShader: `uniform float uT,uF; uniform vec3 uSunC,uSkyC; varying vec2 q; varying float vh; float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
void main(){ vec2 p=q*.9+vec2(uT*.25,-uT*.9); float a=n(p)*.5+n(p*2.3+uT*.4)*.3+n(p*5.1)*.2, l=1.-abs(a-.5)*5.; float f=smoothstep(.6-uF*.34,.92-uF*.3,a+max(l,0.)*.3); float sh=.62+.55*n(p*1.7-uT*.6); vec3 L=uSkyC*.5+uSunC*.22; vec3 c=mix(vec3(.07,.36,.36)*L*1.5,vec3(1.)*L*sh,f); float e=smoothstep(17.,9.,abs(q.y))*smoothstep(6.5,5.,abs(q.x)); gl_FragColor=vec4(c+vh*.03,e*mix(.72,1.,f));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); this.foam.renderOrder = 2; this.foam.position.copy(a).lerp(b, 0.7); this.foam.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
    // pelangi fisik: sudut 40–42° dari titik antisurya
    this.bow = new THREE.Mesh(new THREE.PlaneGeometry(46, 26), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uS: LIGHT.uSunW, uM: { value: 0 }, uSunC: LIGHT.uSunC }, vertexShader: "varying vec3 w; varying vec2 vUv; void main(){ vUv=uv; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }", fragmentShader: `varying vec3 w; varying vec2 vUv; uniform vec3 uS,uSunC; uniform float uM; void main(){ float a=degrees(acos(clamp(dot(normalize(w-cameraPosition),-uS),-1.,1.))); float x=(a-39.6)/3.; vec3 c=clamp(vec3(smoothstep(.45,.95,x)*smoothstep(1.15,.95,x),smoothstep(.2,.5,x)*smoothstep(.9,.55,x),smoothstep(-.05,.2,x)*smoothstep(.5,.25,x)),0.,1.); vec2 q=abs(vUv-.5)*2.; float e=smoothstep(1.,.45,q.x)*smoothstep(1.,.5,q.y); gl_FragColor=vec4(c*uSunC*.16*uM*e,1.); }` })); this.bow.renderOrder = 5; this.bow.position.copy(a).add(new THREE.Vector3(0, 9, 4));
    this.group.add(pts, this.foam, this.bow);
  }
  /** true saat ledakan baru terjadi */
  update(dt: number, wind: number, cam: THREE.Vector3, h: number) {
    this.t += dt; let boom = false; const c = this.dur; if (this.t > c) { this.t = 0; this.dur = 7 + Math.random() * 5; this.pow = 0.62 + Math.random() * 0.42; this.hit = false; }
    const pre = 2.1, f = this.t < pre ? this.t / pre : Math.max(0, 1 - (this.t - pre) / 3.4); if (!this.hit && this.t > pre) { this.hit = true; boom = true; }
    this.u.uT.value = this.t - pre; this.u.uP.value = this.pow; this.u.uW.value = 0.12 + wind * 0.014; this.u.uH.value = h; this.fu.uT.value += dt; this.fu.uF.value = f; this.foam.position.y = -0.1 + f * f * 2.5 * this.pow;
    this.mist = this.t > pre ? Math.max(0, 1 - Math.abs(this.t - pre - 1.8) / 2.6) : 0; (this.bow.material as THREE.ShaderMaterial).uniforms.uM.value = this.mist; this.bow.visible = this.mist > 0.02 && LIGHT.uSunW.value.y > 0.08; this.bow.rotation.y = Math.atan2(cam.x - this.bow.position.x, cam.z - this.bow.position.z);
    return boom ? this.pow : 0;
  }
}

/** Partikel kecil: debu langkah, cipratan, kilau */
export class Puffs {
  pts: THREE.Points; private n = 360; private i = 0; private p: Float32Array; private v: Float32Array; private a: Float32Array; private c: Float32Array; private z: Float32Array; private l: Float32Array; private L: Float32Array; private g: Float32Array; private u = { tS: { value: soft }, uH: { value: 720 }, uSunC: LIGHT.uSunC, uSkyC: LIGHT.uSkyC };
  constructor() {
    const n = this.n; this.p = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.a = new Float32Array(n); this.c = new Float32Array(n * 3); this.z = new Float32Array(n); this.l = new Float32Array(n); this.L = new Float32Array(n).fill(1); this.g = new Float32Array(n);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(this.p, 3)); g.setAttribute("aA", new THREE.BufferAttribute(this.a, 1)); g.setAttribute("aC", new THREE.BufferAttribute(this.c, 3)); g.setAttribute("aZ", new THREE.BufferAttribute(this.z, 1));
    this.pts = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: "attribute float aA,aZ; attribute vec3 aC; varying float vA; varying vec3 vC; uniform float uH; void main(){ vA=aA; vC=aC; vec4 m=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(aZ*uH*projectionMatrix[1][1]*.5/max(-m.z,.2),260.); if(aA<=0.) gl_Position=vec4(2.); }", fragmentShader: `uniform sampler2D tS; uniform vec3 uSunC,uSkyC; varying float vA; varying vec3 vC; void main(){ gl_FragColor=vec4(vC*(uSkyC*.55+uSunC*.22),texture2D(tS,gl_PointCoord).a*vA*1.3);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); this.pts.frustumCulled = false; this.pts.renderOrder = 4;
  }
  emit(x: number, y: number, z: number, n: number, o: { col: [number, number, number]; size?: number; up?: number; spread?: number; life?: number; grav?: number; alpha?: number }) {
    for (let k = 0; k < n; k++) { const i = this.i++ % this.n, a = Math.random() * 6.28, s = (o.spread ?? 0.6) * Math.random(); this.p.set([x + Math.cos(a) * 0.08, y + 0.04, z + Math.sin(a) * 0.08], i * 3); this.v.set([Math.cos(a) * s, (o.up ?? 0.5) * (0.4 + Math.random()), Math.sin(a) * s], i * 3); this.c.set(o.col, i * 3); this.z[i] = (o.size ?? 0.3) * (0.6 + Math.random() * 0.8); this.l[i] = this.L[i] = (o.life ?? 0.7) * (0.6 + Math.random() * 0.7); this.g[i] = o.grav ?? 0.3; this.a[i] = o.alpha ?? 0.4; }
  }
  update(dt: number, h: number) { this.u.uH.value = h; let any = false; for (let i = 0; i < this.n; i++) { if (this.l[i] <= 0) { this.a[i] = 0; continue; } any = true; this.l[i] -= dt; const q = i * 3; this.v[q + 1] -= this.g[i] * dt; for (let k = 0; k < 3; k++) this.p[q + k] += this.v[q + k] * dt; this.v[q] *= 1 - dt * 2; this.v[q + 2] *= 1 - dt * 2; this.z[i] += dt * 0.35 * (this.g[i] < 2 ? 1 : 0); this.a[i] *= Math.max(0, 1 - dt / Math.max(this.l[i], 0.05)); } this.pts.visible = any; for (const k of ["position", "aA", "aC", "aZ"]) this.pts.geometry.attributes[k].needsUpdate = true; }
}

/** Serbuk melayang di siang hari, kunang-kunang di malam hari */
export class Motes {
  pts: THREE.Points; u = { uT: { value: 0 }, uC: { value: new THREE.Vector3() }, uN: { value: 0 }, uH: { value: 720 }, uSunC: LIGHT.uSunC, uS: LIGHT.uSunW, uK: { value: 1 } };
  constructor() {
    const n = 260, s = new Float32Array(n * 3); for (let i = 0; i < s.length; i++) s[i] = Math.random(); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(s, 3));
    this.pts = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.u, vertexShader: `uniform float uT,uN,uH,uK; uniform vec3 uC,uS; varying float a; void main(){ vec3 s=position, B=vec3(26.,7.,26.); vec3 p=s*B+vec3(sin(uT*.23+s.y*40.)*1.2+uT*.16,sin(uT*.31+s.x*50.)*.7,cos(uT*.19+s.z*30.)*1.2); p=mod(p-uC,B)-B*.5+uC; p.y+=1.2; vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; float D=-m.z; float fl=smoothstep(.2,1.,sin(uT*(1.2+s.x)+s.z*60.)); float bk=pow(max(dot(normalize(p-cameraPosition),uS),0.),6.); a=(uN>.5?fl*step(.72,s.y):(.1+bk*1.3))*smoothstep(.6,2.,D)*smoothstep(13.,7.,D)*uK; gl_PointSize=clamp((uN>.5?.05:.022)*uH*projectionMatrix[1][1]*.5/D,1.,14.); }`, fragmentShader: "uniform float uN; uniform vec3 uSunC; varying float a; void main(){ float d=length(gl_PointCoord-.5); vec3 c=uN>.5?vec3(1.6,2.1,.5)*1.6:uSunC*.5; gl_FragColor=vec4(c*smoothstep(.5,.05,d)*a,1.); }" })); this.pts.frustumCulled = false; this.pts.renderOrder = 5;
  }
}
/** Kawanan burung layang-layang laut */
export class Birds {
  mesh: THREE.InstancedMesh; private u = { uT: { value: 0 } }; private o = new THREE.Object3D(); private c = new THREE.Vector3();
  constructor() { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.28, 0, 0, -0.2, -0.55, 0, 0.02, 0, 0, 0.28, 0.55, 0, 0.02, 0, 0, -0.2, -0.55, 0, 0.02, 0, 0, -0.2, -1.15, 0, -0.22, 0.55, 0, 0.02, 1.15, 0, -0.22, 0, 0, -0.2, 0, 0.05, 0.5, 0.07, 0, 0, -0.07, 0, 0, 0, 0.02, -0.55, -0.07, 0, 0, 0.07, 0, 0], 3)); g.computeVertexNormals(); const m = new THREE.MeshStandardMaterial({ color: "#e8e6e0", side: THREE.DoubleSide, roughness: 0.8 }); m.onBeforeCompile = (s) => { s.uniforms.uT = this.u.uT; s.vertexShader = "uniform float uT;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nfloat w=abs(position.x); transformed.y+=sin(uT*7.+float(gl_InstanceID)*1.7)*w*w*.45*(.35+.65*step(0.,sin(uT*.6+float(gl_InstanceID)*2.1)));"); }; this.mesh = new THREE.InstancedMesh(g, m, 16); this.mesh.frustumCulled = false; }
  update(t: number, p: THREE.Vector3) { this.u.uT.value = t; if (Math.hypot(this.c.x - p.x, this.c.z - p.z) > 260) this.c.copy(p); for (let i = 0; i < 16; i++) { const R = 34 + (i % 5) * 17, w = (0.13 + (i % 3) * 0.03) * (i % 2 ? 1 : -1), a = t * w + i * 1.9; this.o.position.set(this.c.x + Math.cos(a) * R + Math.sin(t * 0.07) * 50, Math.max(p.y, 4) + 17 + (i % 4) * 5 + Math.sin(t * 0.4 + i) * 2.5, this.c.z + Math.sin(a) * R); this.o.rotation.set(0, Math.atan2(-Math.sin(a) * w, Math.cos(a) * w), w > 0 ? -0.35 : 0.35, "YXZ"); this.o.updateMatrix(); this.mesh.setMatrixAt(i, this.o.matrix); } this.mesh.instanceMatrix.needsUpdate = true; }
}
