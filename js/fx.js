/* ══════════════════════════════════════════════════════════════
   HORMUZ 3D — rendu : image finale (halo, contraste), particules,
   anneaux d'écume, sillage, projectiles, textes flottants
   ══════════════════════════════════════════════════════════════ */
'use strict';

/* ─── Moteur de rendu ─── */
const Gfx = {
  ok: false, q: 2, auto: true, res: 1, w: 1, h: 1, hit: 0, crow: 0, fade: 1, ft: 16, slowT: 0, goodT: 0,
  init() {
    const cv = $('gc');
    try { this.r = new THREE.WebGLRenderer({ canvas: cv, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false }); } catch (e) { return false; }
    const r = this.r; r.setClearColor(0, 0); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; r.toneMapping = THREE.NoToneMapping; r.info.autoReset = true;
    const hf = r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float');
    const mk = (s, d) => new THREE.WebGLRenderTarget(2, 2, { type: hf ? THREE.HalfFloatType : THREE.UnsignedByteType, samples: s, depthBuffer: d });
    this.rt = mk(4, true); this.refl = mk(0, true); this.b = [mk(0, false), mk(0, false), mk(0, false), mk(0, false)];
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const V = 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}';
    const sm = (u, f) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: V, fragmentShader: f, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
    this.mBright = sm({ t: { value: null }, p: { value: new THREE.Vector2() } }, `uniform sampler2D t;uniform vec2 p;varying vec2 vU;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i%2)*2.-1.,float(i/2)*2.-1.);vec3 s=min(texture2D(t,vU+o*p).rgb,vec3(9.));c+=s*smoothstep(.95,2.,max(s.r,max(s.g,s.b)));}gl_FragColor=vec4(c*.25,1.);}`);
    this.mBlur = sm({ t: { value: null }, d: { value: new THREE.Vector2() } }, `uniform sampler2D t;uniform vec2 d;varying vec2 vU;void main(){vec3 c=texture2D(t,vU).rgb*.227;c+=(texture2D(t,vU+d*1.385).rgb+texture2D(t,vU-d*1.385).rgb)*.316;c+=(texture2D(t,vU+d*3.231).rgb+texture2D(t,vU-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}`);
    this.mOut = sm({ t: { value: null }, b0: { value: null }, b1: { value: null }, uB: { value: 1 }, uHit: { value: 0 }, uSpeed: { value: 0 }, uSlow: { value: 0 }, uTime: U.uTime, uAsp: { value: 1 }, uFade: { value: 1 }, uDead: { value: 0 } }, `
      uniform sampler2D t,b0,b1;uniform float uB,uHit,uSpeed,uSlow,uTime,uAsp,uFade,uDead;varying vec2 vU;
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){
        vec2 q=vU-.5;float r=length(q*vec2(min(uAsp,1.)*1.15,1.));
        float ab=(uHit*.012+uSpeed*.0045)*r;vec3 c;
        if(ab>.0002)c=vec3(texture2D(t,vU+q*ab).r,texture2D(t,vU).g,texture2D(t,vU-q*ab).b);else c=texture2D(t,vU).rgb;
        if(uSpeed>.02){vec3 s=c;for(int i=1;i<5;i++)s+=texture2D(t,vU-q*float(i)*.018*uSpeed*smoothstep(.15,.6,r)).rgb;c=s/5.;}
        if(uB>.5)c+=texture2D(b0,vU).rgb*.55+texture2D(b1,vU).rgb*.6;
        c=aces(min(max(c,vec3(0.)),vec3(60.))*.88);
        float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,1.17-uSlow*.35-uDead*.75);
        c=mix(c,c*vec3(.82,1.,1.16),uSlow*.6);
        c*=1.-smoothstep(.42,.86,r)*.42;
        c=mix(c,vec3(.85,.05,.05),uHit*smoothstep(.2,.75,r)*.6);
        c=pow(c,vec3(1./2.2));
        c+=(fract(sin(dot(vU*913.+uTime,vec2(12.9,78.2)))*43758.5)-.5)*.012;
        gl_FragColor=vec4(c*uFade,1.);
      }`);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mOut); this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.quad);
    const sv = store.get('hz_gfx', 'auto'); this.auto = !['0', '1', '2'].includes(sv); this.q = this.auto ? 2 : +sv;
    addEventListener('resize', () => this.resize()); addEventListener('orientationchange', () => setTimeout(() => this.resize(), 250));
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); location.reload(); });
    this.ok = true; this.resize(); return true;
  },
  setQuality(v) { this.auto = v === 'auto'; store.set('hz_gfx', String(v)); this.q = this.auto ? 2 : v; this.res = 1; this.resize(); },
  resize() {
    const w = innerWidth, h = innerHeight, cap = [1, 1.5, 2][this.q], pr = Math.min(devicePixelRatio || 1, cap) * this.res;
    this.w = w; this.h = h; this.r.setPixelRatio(pr); this.r.setSize(w, h, true);
    const W = Math.max(2, w * pr | 0), H = Math.max(2, h * pr | 0); this.W = W; this.H = H;
    const s = this.q ? 4 : 0; if (this.rt.samples !== s) { this.rt.dispose(); this.rt.samples = s; }
    this.rt.setSize(W, H); this.refl.setSize(W >> 1, H >> 1); this.b[0].setSize(W >> 2, H >> 2); this.b[1].setSize(W >> 2, H >> 2); this.b[2].setSize(W >> 4 || 1, H >> 4 || 1); this.b[3].setSize(W >> 4 || 1, H >> 4 || 1);
    sun.castShadow = this.q > 0; camera.aspect = w / h; WATER.uRes.value.set(W, H); this.mOut.uniforms.uAsp.value = w / h; AMB.uPx.value = Parts.px.value = H;
  },
  // Adapte la finesse d'image à la puissance de l'appareil
  adapt(ms) {
    if (!this.auto || document.hidden || ms > 200) return;
    this.ft = lerp(this.ft, ms, .04);
    if (this.ft > 24) { this.slowT += ms; if (this.slowT > 1600) { this.slowT = 0; if (this.res > .8) this.res = .78; else if (this.q > 0) { this.q--; this.res = 1; } else if (this.res > .6) this.res = .6; else return; this.ft = 17; this.resize(); } } else this.slowT = Math.max(0, this.slowT - ms);
  },
  pass(m, src, dst) { this.quad.material = m; if (src) m.uniforms.t.value = src.texture; this.r.setRenderTarget(dst); this.r.render(this.qs, this.cam); },
  render() {
    const r = this.r, hq = this.q > 0;
    camera.updateMatrixWorld();
    // 1. Reflets : la scène retournée sous l'eau
    WATER.uRefl.value = hq ? 1 : 0;
    if (hq) {
      const hide = [sky, water, Decals.mesh, Wake.mesh, ambient, rain, Parts.mesh], vis = hide.map(o => o.visible); hide.forEach(o => o.visible = false);
      scene.scale.y = -1; U.uFlip.value = -1; r.shadowMap.needsUpdate = false; r.setRenderTarget(this.refl); r.setClearColor(0, 0); r.clear(); r.render(scene, camera);
      scene.scale.y = 1; U.uFlip.value = 1; hide.forEach((o, i) => o.visible = vis[i]); WATER.tR.value = this.refl.texture;
    }
    // 2. Image principale
    sky.position.copy(camera.position); r.shadowMap.needsUpdate = this.q > 1 || (this.q > 0 && (this.fr = (this.fr || 0) + 1) % 2 === 0);
    r.setRenderTarget(this.rt); r.clear(); r.render(scene, camera);
    // 3. Halo lumineux puis composition
    if (hq) {
      this.mBright.uniforms.p.value.set(1 / this.W, 1 / this.H); this.pass(this.mBright, this.rt, this.b[0]);
      const bl = (a, b, k) => { const u = this.mBlur.uniforms.d.value; u.set(k / a.width, 0); this.pass(this.mBlur, a, b); u.set(0, k / a.height); this.pass(this.mBlur, b, a); };
      bl(this.b[0], this.b[1], 1.2); this.mBlur.uniforms.d.value.set(1 / this.b[0].width, 0); this.pass(this.mBlur, this.b[0], this.b[2]); bl(this.b[2], this.b[3], 1.1); bl(this.b[2], this.b[3], 2);
    }
    const o = this.mOut.uniforms; o.uB.value = hq ? 1 : 0; o.b0.value = this.b[0].texture; o.b1.value = this.b[2].texture; o.uHit.value = this.hit; o.uFade.value = this.fade;
    this.pass(this.mOut, this.rt, null);
  }
};

/* ─── Particules ─── */
const Parts = {
  N: 900, i: 0, px: { value: 1 }, live: [],
  init() {
    const g = new THREE.BufferGeometry(), N = this.N; this.P = new Float32Array(N * 3); this.C = new Float32Array(N * 4); this.Z = new Float32Array(N); this.d = Array.from({ length: N }, () => ({ l: 0 }));
    for (const [n, a, s] of [['position', this.P, 3], ['c', this.C, 4], ['z', this.Z, 1]]) { const b = new THREE.BufferAttribute(a, s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); }
    this.mesh = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: { ...U, px: this.px }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: BEND_PARS + BEND_FN + 'attribute vec4 c;attribute float z;uniform float px;varying vec4 vC;void main(){vC=c;vec4 m=viewMatrix*vec4(position+bendOff(position),1.);gl_Position=projectionMatrix*m;gl_PointSize=z<=0.?0.:clamp(z*px/-m.z,1.,260.);if(z<=0.)gl_Position=vec4(9.,9.,9.,1.);}',
      fragmentShader: 'varying vec4 vC;void main(){float r=length(gl_PointCoord-.5);float a=smoothstep(.5,.18,r);gl_FragColor=vC*a;}'
    })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 7; scene.add(this.mesh);
  },
  /* add : 1 = lumineux (feu, étincelles), 0 = opaque (écume, fumée, plumes) */
  emit(x, y, z, vx, vy, vz, life, size, col, add = 0, grav = 0, grow = 0, alpha = 1) {
    const p = this.d[this.i]; _c.set(col); p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.l = p.m = life; p.s = size; p.r = _c.r; p.g = _c.g; p.b = _c.b; p.a = add; p.G = grav; p.w = grow; p.o = alpha; this.i = (this.i + 1) % this.N;
  },
  burst(x, y, z, n, o) {
    const cs = o.c; for (let i = 0; i < n; i++) { const a = rnd(TAU), v = rnd(o.v0 || 2, o.v || 7), u = rnd(-.1, 1) * (o.up || 1); this.emit(x, y, z, Math.cos(a) * v, u * v, Math.sin(a) * v, rnd(.5, 1) * (o.l || .7), rnd(.6, 1) * (o.s || .4), pick(cs), o.add ? (o.k || 2.4) : 0, o.g === undefined ? 12 : o.g, o.w || 0, o.o || 1); }
  },
  boom(x, y, z, k = 1) {
    this.burst(x, y, z, 14 * k + 6 | 0, { c: ['#ff5a1f', '#ff9a2f', '#ffd45a'], v: 9 * k, l: .55, s: 1.1 * k, add: 1, g: 2, k: 3 });
    this.burst(x, y, z, 10 * k + 4 | 0, { c: ['#fff1b0', '#ffb347'], v: 17 * k, l: .7, s: .26, add: 1, g: 16, k: 5 });
    this.burst(x, y + .5, z, 7 * k + 3 | 0, { c: ['#4a4650', '#6b6670'], v: 4 * k, l: 1.3, s: 1.5 * k, g: -2.5, w: 1.6, o: .5 });
    this.emit(x, y + .4, z, 0, 0, 0, .16, 6 * k, '#ffd9a0', 2.4); boomLight.position.set(x, 3, z); boomLight.intensity = 420 * k;
  },
  splash(x, z, k = 1) { this.burst(x, .2, z, 9 * k + 4 | 0, { c: ['#ffffff', '#d5f6ff', '#a9e9f7'], v0: 1, v: 5 * k, up: 2, l: .75, s: .42 * k, g: 17, o: .9 }); },
  feathers(x, y, z, n = 10, c = ['#ffe14d', '#fff3a8', '#ffcf2e']) { this.burst(x, y, z, n, { c, v: 5, up: 1.4, l: 1.1, s: .36, g: 5 }); },
  update(dt, wdt) {
    boomLight.intensity = damp(boomLight.intensity, 0, 9, dt);
    for (let i = 0; i < this.N; i++) {
      const p = this.d[i]; if (p.l <= 0) { this.Z[i] = 0; continue; }
      p.l -= wdt; p.vy -= p.G * wdt; const f = 1 - 1.6 * wdt; p.vx *= f; p.vz *= f; p.x += p.vx * wdt; p.y += p.vy * wdt; p.z += (p.vz + World.flow * .55) * wdt; if (p.y < .05 && p.G > 0) { p.y = .05; p.vy *= -.2; p.l -= wdt; }
      const t = clamp(p.l / p.m, 0, 1), a = Math.min(1, t * 1.8) * p.o, k = p.a ? p.a * a : a; this.P[i * 3] = p.x; this.P[i * 3 + 1] = p.y; this.P[i * 3 + 2] = p.z;
      this.C[i * 4] = p.r * k; this.C[i * 4 + 1] = p.g * k; this.C[i * 4 + 2] = p.b * k; this.C[i * 4 + 3] = p.a ? 0 : a; this.Z[i] = p.s * (1 + (1 - t) * p.w) * (p.a ? .4 + .6 * t : 1);
    }
    const A = this.mesh.geometry.attributes; A.position.needsUpdate = A.c.needsUpdate = A.z.needsUpdate = true;
  },
  clear() { for (const p of this.d) p.l = 0; }
};

/* ─── Marques sur l'eau : écume, cibles, ondes, tourbillons, courants ─── */
const DEC = { foam: 0, target: 1, ring: 2, shadow: 3, glow: 4, whirl: 5, arrows: 6, lane: 7 };
const Decals = {
  N: 140, n: 0,
  init() {
    const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1, 6, 6); b.rotateX(-Math.PI / 2); g.index = b.index; g.setAttribute('position', b.attributes.position);
    this.A = new Float32Array(this.N * 4); this.B = new Float32Array(this.N * 4); this.C = new Float32Array(this.N * 3);
    for (const [n, a, s] of [['iA', this.A, 4], ['iB', this.B, 4], ['iC', this.C, 3]]) { const q = new THREE.InstancedBufferAttribute(a, s); q.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, q); }
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { ...U, tN: { value: noiseTex }, uLit: WATER.uLit }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: BEND_PARS + BEND_FN + `attribute vec4 iA,iB;attribute vec3 iC;varying vec2 vQ;varying vec4 vB;varying vec3 vC;varying vec2 vS;
      void main(){vQ=position.xz*2.;vB=iB;vC=iC;vS=iA.zw;float c=cos(iB.x),s=sin(iB.x);vec2 l=position.xz*iA.zw;vec3 w=vec3(iA.x+c*l.x+s*l.y,.17,iA.y-s*l.x+c*l.y);gl_Position=projectionMatrix*viewMatrix*vec4(w+bendOff(w),1.);}`,
      fragmentShader: `uniform sampler2D tN;uniform float uTime,uLit;varying vec2 vQ,vS;varying vec4 vB;varying vec3 vC;
      void main(){float r=length(vQ),a=atan(vQ.y,vQ.x),k=vB.z;int t=int(vB.y+.5);vec4 o=vec4(0.);
        float n=texture2D(tN,vec2(a*.32+vB.w,r*.35-uTime*.12+vB.w)).r;
        if(t==0){float e=smoothstep(.97,.8,r+(n-.5)*.35)*smoothstep(.5,.72,r+(n-.5)*.2);float w=smoothstep(.06,.0,abs(r-fract(uTime*.45+vB.w)*.5-.48))*(1.-fract(uTime*.45+vB.w));float f=clamp(e*(.55+n*.6)+w*.45,0.,1.)*smoothstep(1.,.9,r);float d=smoothstep(.85,.2,r)*.42;o=vec4(vec3(uLit*.8+.2)*f,max(f,d));}
        else if(t==1){float s=smoothstep(.06,.0,abs(r-.9))+smoothstep(.05,.0,abs(r-.9*fract(uTime*1.6)))*.7+step(r,.94)*.22+smoothstep(.04,.0,min(abs(vQ.x),abs(vQ.y)))*step(r,.9)*step(.55,r);o=vec4(vC*s*1.8,s*.4);}
        else if(t==2){float s=smoothstep(.16,.0,abs(r-.84))+smoothstep(.9,.3,r)*.0+smoothstep(.45,.86,r)*step(r,.86)*.3;o=vec4(vC*s,s*.25);}
        else if(t==3){float s=smoothstep(1.,.25,r)*.5;o=vec4(0.,0.,0.,s);}
        else if(t==4){float s=pow(max(0.,1.-r),2.);o=vec4(vC*s,0.);}
        else if(t==5){float q=a+log(r+.06)*3.4+uTime*5.;float s=smoothstep(.25,.95,sin(q*3.)*.5+.5+(n-.5)*.7)*smoothstep(1.,.72,r)*smoothstep(.1,.35,r);float d=smoothstep(.95,.1,r);o=vec4(vC*d*.16+vec3(.85,.9,1.)*s*(uLit*.6+.3),max(d*.88,s));}
        else if(t==6){vec2 q=vQ;float y=q.x*vS.x*.28-uTime*3.;float s=smoothstep(.5,.62,fract(y+abs(q.y)*.55*vS.y*.28))*smoothstep(1.,.8,fract(y+abs(q.y)*.55*vS.y*.28));float m=smoothstep(1.,.6,abs(q.x))*smoothstep(1.,.75,abs(q.y));o=vec4(vC*(s*.9+.13)*m,(s*.35+.1)*m);}
        else{float m=smoothstep(1.,.9,abs(vQ.x));float s=step(.5,fract(vQ.y*vS.y*.12+uTime*1.8+abs(vQ.x)*.5));float e=smoothstep(.8,.95,abs(vQ.x));o=vec4(vC*(s*.35+.25+e)*m,.25*m);}
        gl_FragColor=o*k;}`
    })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; scene.add(this.mesh);
  },
  begin() { this.n = 0; },
  add(type, x, z, sx, sz = sx, a = 1, col = '#ffffff', rot = 0, seed = 0, k = 1) {
    if (this.n >= this.N) return; const i = this.n++; this.A.set([x, z, sx * 2, sz * 2], i * 4); this.B.set([rot, type, a, seed], i * 4); _c.set(col); this.C.set([_c.r * k, _c.g * k, _c.b * k], i * 3);
  },
  end() { const g = this.mesh.geometry; g.instanceCount = this.n; g.attributes.iA.needsUpdate = g.attributes.iB.needsUpdate = g.attributes.iC.needsUpdate = true; }
};

/* ─── Sillage : suit le vrai trajet du bateau ─── */
const Wake = {
  H: [], K: 26,
  init() {
    const K = this.K, g = new THREE.BufferGeometry(), idx = []; this.P = new Float32Array(K * 9); this.V = new Float32Array(K * 9);
    for (let i = 0; i < K - 1; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j; idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
    g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); g.setAttribute('v', new THREE.BufferAttribute(this.V, 3));
    this.k = { value: 1 }; this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { ...U, tN: { value: noiseTex }, k: this.k, uLit: WATER.uLit }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: BEND_PARS + BEND_FN + 'attribute vec3 v;varying vec3 vV;void main(){vV=v;gl_Position=projectionMatrix*viewMatrix*vec4(position+bendOff(position),1.);}',
      fragmentShader: 'uniform sampler2D tN;uniform float uTime,k,uLit;varying vec3 vV;void main(){float n=texture2D(tN,vec2(vV.x*.22,vV.z*.05)).r,u=abs(vV.x);float n2=texture2D(tN,vec2(vV.x*.5+.3,vV.z*.13)).r;float w=.80+(n-.5)*.34;float e=smoothstep(.17,.03,abs(u-w))*smoothstep(.36,.6,n2+(1.-vV.y)*.2);float c=smoothstep(.5,.0,u)*smoothstep(.48,.66,n*.5+n2*.5+(1.-vV.y)*.16);float a=clamp((e*.8+c*.75)*pow(1.-vV.y,1.5)*smoothstep(0.,.05,vV.y)*k,0.,1.);gl_FragColor=vec4(vec3(uLit*.75+.25)*a,a);}'
    })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; scene.add(this.mesh);
  },
  reset(x) { this.H = []; for (let i = 60; i >= 0; i--) this.H.push([World.S - i * .8, x]); },
  push(x, z) { const p = World.S - z, H = this.H, l = H[H.length - 1]; if (!l || p > l[0] + .35) H.push([p, x]); else if (p > l[0] - .5) l[1] = x; if (H.length > 220) H.splice(0, 60); },
  // Position latérale du bateau quand il était à la distance d derrière
  at(d, z) { const p = World.S - z - d, H = this.H; for (let i = H.length - 1; i > 0; i--) if (H[i - 1][0] <= p) { const a = H[i - 1], b = H[i], t = clamp((p - a[0]) / (b[0] - a[0] || 1), 0, 1); return lerp(a[1], b[1], t); } return H.length ? H[0][1] : 0; },
  update(x, z, boost) {
    this.push(x, z); const K = this.K; this.k.value = damp(this.k.value, .8 + boost * .8, 6, .016);
    for (let i = 0; i < K; i++) { const t = i / (K - 1), d = -1.6 + t * 21, cx = d < 0 ? x : this.at(d, z), w = .55 + Math.pow(t, .75) * (2.7 + boost); for (let j = 0; j < 3; j++) { const o = i * 9 + j * 3; this.P[o] = cx + (j - 1) * w; this.P[o + 1] = .13; this.P[o + 2] = z + d; this.V[o] = j - 1; this.V[o + 1] = t; this.V[o + 2] = World.S - z - d; } }
    this.mesh.geometry.attributes.position.needsUpdate = this.mesh.geometry.attributes.v.needsUpdate = true;
  }
};

/* ─── Projectiles (un seul objet par famille) ─── */
class Shots {
  constructor(geo, col, k, N) { this.L = []; this.N = N; const m = patch(new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k) }), false); this.m = new THREE.InstancedMesh(geo, m, N); this.m.frustumCulled = false; this.m.count = 0; this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(this.m); }
  add(x, z, vx, vz, o = {}) { if (this.L.length < this.N) this.L.push({ x, z, vx, vz, l: 3.2, r: .35, d: 1, y: .9, ...o }); }
  draw() { this.L.forEach((b, i) => { _m.compose(_p.set(b.x, b.y, b.z), _q.setFromEuler(_e.set(0, Math.atan2(b.vx, b.vz), 0)), _s.setScalar(b.k || 1)); this.m.setMatrixAt(i, _m); }); this.m.count = this.L.length; this.m.instanceMatrix.needsUpdate = true; }
  clear() { this.L.length = 0; this.draw(); }
}

/* ─── Textes flottants ─── */
const _v = new THREE.Vector3();
function toScreen(x, y, z) { const d = Math.max(0, U.uBendZ.value - z), b = U.uBend.value; _v.set(x + b.x * d * d, y - b.y * d * d, z).project(camera); return [(_v.x * .5 + .5) * Gfx.w, (-_v.y * .5 + .5) * Gfx.h]; }
const Pop = {
  L: [], i: 0,
  init() { const h = $('pops'); for (let i = 0; i < 14; i++) { const e = document.createElement('div'); e.className = 'pop'; h.appendChild(e); this.L.push(e); } },
  show(txt, x, y, z, cls = '') { const e = this.L[this.i = (this.i + 1) % this.L.length], s = toScreen(x, y, z); e.textContent = txt; e.className = 'pop'; e.style.left = clamp(s[0], 46, Gfx.w - 46) + 'px'; e.style.top = clamp(s[1], 90, Gfx.h - 60) + 'px'; void e.offsetWidth; e.className = 'pop go ' + cls; }
};
