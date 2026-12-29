import * as THREE from "three";

const VS = "varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }";
/** HDR: oklusi sudut, bloom, sinar matahari, gradasi warna, dan tetes air di lensa */
export class Post {
  private rt!: THREE.WebGLRenderTarget; private ao!: THREE.WebGLRenderTarget; private ray!: THREE.WebGLRenderTarget; private mips: THREE.WebGLRenderTarget[] = []; private ups: THREE.WebGLRenderTarget[] = [];
  private q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); private sc = new THREE.Scene(); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private w = 0; private h = 0; private s = new THREE.Vector4();
  level: 0 | 1 | 2 = 2; drops = 0; samples = 4; bloomBoost = 0.075; satBoost = 1.09; private sun = new THREE.Vector3();
  private mAo: THREE.ShaderMaterial; private mBlur: THREE.ShaderMaterial; private ao2!: THREE.WebGLRenderTarget; private mDown: THREE.ShaderMaterial; private mUp: THREE.ShaderMaterial; private mRay: THREE.ShaderMaterial; private mOut: THREE.ShaderMaterial;
  constructor(private r: THREE.WebGLRenderer) {
    this.sc.add(this.q); this.q.frustumCulled = false;
    const mk = (f: string, u: Record<string, unknown>) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: "varying vec2 vUv;\n" + f, depthTest: false, depthWrite: false, toneMapped: false, uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])) });
    this.mAo = mk(`uniform sampler2D tD; uniform mat4 uPI; uniform vec2 uPx; uniform float uScale;
vec3 vp(vec2 u){ u=(floor(u/uPx)+.5)*uPx; vec4 p=uPI*vec4(u*2.-1.,texture2D(tD,u).r*2.-1.,1.); return p.xyz/p.w; }
void main(){ vec2 c0=(floor(vUv/uPx)+.5)*uPx; float d=texture2D(tD,c0).r; if(d>.99999){ gl_FragColor=vec4(1.); return; } vec3 p=vp(c0); float D=-p.z;
vec3 r=vp(c0+vec2(uPx.x,0.))-p, l=p-vp(c0-vec2(uPx.x,0.)), t=vp(c0+vec2(0.,uPx.y))-p, b=p-vp(c0-vec2(0.,uPx.y)); vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
float R=mix(.55,2.6,smoothstep(4.,60.,D)), sr=min(R*uScale/D,.12), a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283, o=0.;
for(int i=0;i<12;i++){ float k=(float(i)+.5)/12.; vec2 u=c0+vec2(cos(a),sin(a)*uPx.y/uPx.x)*sr*k; a+=2.39996; vec3 v=vp(u)-p; float L=length(v); o+=max(dot(v/L,n)-.13,0.)*smoothstep(R*1.6,R*.2,L); }
float f=clamp(1.-o/12.*2.7,0.,1.); gl_FragColor=vec4(mix(f,1.,smoothstep(60.,150.,D)),1.,1.,1.); }`, { tD: null, uPI: new THREE.Matrix4(), uPx: new THREE.Vector2(), uScale: 1 });
    this.mBlur = mk(`uniform sampler2D tA,tD; uniform vec2 uPx; uniform vec2 uNF; float ln(float d){ return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x)); } void main(){ float z=ln(texture2D(tD,vUv).r),s=0.,w=0.; for(int i=0;i<4;i++) for(int j=0;j<4;j++){ vec2 u=vUv+(vec2(i,j)-1.5)*uPx; float k=1./(1.+abs(ln(texture2D(tD,u).r)-z)*9./max(z*.12,1.)); s+=texture2D(tA,u).r*k; w+=k; } gl_FragColor=vec4(s/w); }`, { tA: null, tD: null, uPx: new THREE.Vector2(), uNF: new THREE.Vector2(0.25, 9000) });
    this.mDown = mk(`uniform sampler2D t; uniform vec2 uPx; uniform float uFirst; void main(){ vec3 c=vec3(0.); float w=0.; for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.); vec3 s=texture2D(t,vUv+o*uPx).rgb; s=min(s,vec3(40.)); float k=uFirst>.5?1./(1.+max(s.r,max(s.g,s.b))):1.; c+=s*k; w+=k; } c/=w; if(uFirst>.5){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.95,2.4,l); } gl_FragColor=vec4(c,1.); }`, { t: null, uPx: new THREE.Vector2(), uFirst: 0 });
    this.mUp = mk(`uniform sampler2D t,b; uniform vec2 uPx; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.); c+=texture2D(t,vUv+o*uPx).rgb*.25; } gl_FragColor=vec4(texture2D(b,vUv).rgb+c*.85,1.); }`, { t: null, b: null, uPx: new THREE.Vector2() });
    this.mRay = mk(`uniform sampler2D tC,tD; uniform vec2 uSun; void main(){ vec2 d=(uSun-vUv)/22.; float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))); vec2 u=vUv+d*j; float o=0.; for(int i=0;i<22;i++){ if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){ float s=step(.99999,texture2D(tD,u).r); float n=exp(-dot(u-uSun,u-uSun)*9.); o+=s*n*(1.-float(i)/26.); } u+=d; } gl_FragColor=vec4(o/22.); }`, { tC: null, tD: null, uSun: new THREE.Vector2() });
    this.mOut = mk(`uniform sampler2D tC,tA,tB,tR; uniform vec3 uRayC; uniform float uAo,uBloom,uExp,uT,uDrops,uAsp,uNight,uSat; uniform vec2 uPx;
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
vec2 drops(vec2 u){ vec2 o=vec2(0.); for(int k=0;k<2;k++){ vec2 g=vec2(9.,6.)*(1.+float(k)*1.1)*vec2(uAsp/1.6,1.); vec2 p=u*g; p.y+=uT*.05*(1.+float(k)); vec2 c=floor(p), f=fract(p)-.5; float r=h2(c+float(k)*7.); vec2 q=f-vec2(h2(c+3.)-.5,h2(c+9.)-.5)*.6; float s=.05+.17*r*step(1.-uDrops*.5,r); float d=length(q*vec2(1.,.85)); if(r>1.-uDrops*.5) o+=q*smoothstep(s,s*.3,d)*-1.1; } return o; }
vec3 aces(vec3 v){ v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v; vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081; v=a/b; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.); }
void main(){ vec2 u=vUv; if(uDrops>.01) u+=drops(vUv)*.22; vec3 c=texture2D(tC,u).rgb;
float ao=1.; if(uAo>0.){ ao=0.; for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.); ao+=texture2D(tA,u+o*uPx*1.5).r*.25; } ao=mix(1.,ao,uAo); } c*=mix(vec3(ao),vec3(1.),vec3(.18,.12,.1)*(1.-ao));
c+=texture2D(tB,u).rgb*uBloom; c+=uRayC*texture2D(tR,u).r; c*=uExp/.6; c=aces(c);
c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,uSat); c=mix(c,c*c*(3.-2.*c),.2); c*=mix(vec3(.985,.995,1.03),vec3(1.02,1.,.965),smoothstep(.1,.75,dot(c,vec3(.333))));
vec2 v=(vUv-.5)*vec2(1.,.82); c*=1.-dot(v,v)*.62; c+=(h2(gl_FragCoord.xy+fract(uT)*91.)-.5)*(.01+.004*uNight);
c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c)); gl_FragColor=vec4(c,1.); }`, { tC: null, tA: null, tB: null, tR: null, uRayC: new THREE.Color(), uAo: 1, uBloom: 0.2, uExp: 1, uT: 0, uDrops: 0, uAsp: 1, uNight: 0, uSat: 1.09, uPx: new THREE.Vector2() });
  }
  private alloc() {
    const S = this.level ? this.samples : 0;
    this.r.getDrawingBufferSize(this.s as unknown as THREE.Vector2); const W = Math.max(8, Math.floor(this.s.x)), H = Math.max(8, Math.floor(this.s.y)); if (W === this.w && H === this.h && this.rt?.samples === S) return; this.free(); this.w = W; this.h = H;
    const o = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, d = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); d.minFilter = d.magFilter = THREE.NearestFilter;
    this.rt = new THREE.WebGLRenderTarget(W, H, { ...o, depthBuffer: true, samples: S, depthTexture: d }); this.ao = new THREE.WebGLRenderTarget(W >> 1, H >> 1, { depthBuffer: false }); this.ao2 = new THREE.WebGLRenderTarget(W >> 1, H >> 1, { depthBuffer: false }); this.ray = new THREE.WebGLRenderTarget(W >> 2, H >> 2, { depthBuffer: false });
    let a = W, b = H; for (let i = 0; i < 6; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.mips.push(new THREE.WebGLRenderTarget(a, b, o)); if (i < 5) this.ups.push(new THREE.WebGLRenderTarget(a, b, o)); }
  }
  private free() { this.rt?.depthTexture?.dispose(); for (const t of [this.rt, this.ao, this.ao2, this.ray, ...this.mips, ...this.ups]) t?.dispose(); this.mips = []; this.ups = []; }
  dispose() { this.free(); }
  private pass(m: THREE.ShaderMaterial, t: THREE.WebGLRenderTarget | null) { this.q.material = m; this.r.setRenderTarget(t); this.r.render(this.sc, this.cam); }
  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, exp: number, sunDir: THREE.Vector3, sunCol: THREE.Color, night: number, cloud: number, t: number) {
    const r = this.r; this.alloc(); r.setRenderTarget(this.rt); r.clear(); r.render(scene, cam); const auto = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; const D = this.rt.depthTexture!, C = this.rt.texture;
    const aoOn = this.level > 1; if (aoOn) { const u = this.mAo.uniforms; u.tD.value = D; u.uPI.value.copy(cam.projectionMatrixInverse); u.uPx.value.set(1 / this.w, 1 / this.h); u.uScale.value = cam.projectionMatrix.elements[0] * 0.5; this.pass(this.mAo, this.ao); const b = this.mBlur.uniforms; b.tA.value = this.ao.texture; b.tD.value = D; b.uPx.value.set(2 / this.w, 2 / this.h); b.uNF.value.set(cam.near, cam.far); this.pass(this.mBlur, this.ao2); }
    const fx = this.level > 0; let src: THREE.Texture = C, sw = this.w, sh = this.h; if (fx) this.mips.forEach((m, i) => { const u = this.mDown.uniforms; u.t.value = src; u.uPx.value.set(1 / sw, 1 / sh); u.uFirst.value = i ? 0 : 1; this.pass(this.mDown, m); src = m.texture; sw = m.width; sh = m.height; });
    if (fx) for (let i = 4; i >= 0; i--) { const u = this.mUp.uniforms; u.t.value = src; u.b.value = this.mips[i].texture; u.uPx.value.set(0.75 / sw, 0.75 / sh); this.pass(this.mUp, this.ups[i]); src = this.ups[i].texture; sw = this.ups[i].width; sh = this.ups[i].height; }
    const s = this.sun.copy(cam.position).addScaledVector(sunDir, 1000).project(cam), dir = new THREE.Vector3(); cam.getWorldDirection(dir); const vis = dir.dot(sunDir) > 0.05 && sunDir.y > -0.06 && Math.abs(s.x) < 1.7 && Math.abs(s.y) < 1.8 ? 1 - Math.max(0, Math.max(Math.abs(s.x), Math.abs(s.y)) - 1) / 0.8 : 0;
    const o = this.mOut.uniforms, low = 1 - Math.min(1, Math.max(0, sunDir.y) / 0.55), k = Math.max(0, vis) * (1 - cloud * 0.75) * (0.1 + low * 0.42) * Math.min(1, Math.max(0, sunDir.y + 0.06) * 9);
    if (fx && k > 0.005) { const u = this.mRay.uniforms; u.tC.value = C; u.tD.value = D; u.uSun.value.set(s.x * 0.5 + 0.5, s.y * 0.5 + 0.5); this.pass(this.mRay, this.ray); }
    o.tC.value = C; o.tA.value = this.ao2.texture; o.tB.value = src; o.tR.value = this.ray.texture; o.uRayC.value.copy(sunCol).multiplyScalar(fx ? k : 0); o.uAo.value = aoOn ? 0.92 : 0; o.uBloom.value = !fx ? 0 : this.bloomBoost + night * 0.13; o.uSat.value = this.satBoost; o.uExp.value = exp; o.uT.value = t; o.uDrops.value = this.drops; o.uAsp.value = this.w / this.h; o.uNight.value = night; o.uPx.value.set(2 / this.w, 2 / this.h);
    this.pass(this.mOut, null); r.shadowMap.autoUpdate = auto;
  }
}
