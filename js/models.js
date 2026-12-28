/* ══════════════════════════════════════════════════════════════
   HORMUZ 3D — modèles : tout est sculpté en code, aucune image
   Convention : l'avant regarde vers -z ; les ennemis sont tournés vers le joueur.
   ══════════════════════════════════════════════════════════════ */
'use strict';
const GC = {};
const part = (key, fn, mat = MAT) => { const g = GC[key] || (GC[key] = (() => { const q = new Geo(); fn(q); return q.build(); })()); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.castShadow = true; m.userData.mat = mat; return m; };
const grp = (...m) => { const g = new THREE.Group(); m.forEach(x => g.add(x)); return g; };
const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
const PI = Math.PI, H2 = PI / 2;

/* yeux : blanc + pupille */
function eyes(g, x, y, z, r, white = '#ffffff', pup = '#12161f', em = 0, dz = 1) { for (const s of [-1, 1]) g.sph(r, white, { seg: 8, seg2: 6, p: [s * x, y, z], emit: em, gloss: 1 }).sph(r * .55, pup, { seg: 7, seg2: 5, p: [s * x * 1.03, y + r * .08, z + dz * r * .62], gloss: 1 }); }

/* Voile gonflée avec motif */
function sail(g, w, h, y, z, bulge, color, o = {}) {
  const nx = 9, ny = 7, P = (i, j) => { const u = i / nx * 2 - 1, v = j / ny; return [u * w * (1 - .1 * (1 - v)), y + v * h, z - bulge * (1 - u * u * .75) * Math.sin(v * PI * .86 + .22)]; };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const c = color(i / nx + .5 / nx, j / ny + .5 / ny); g.quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), c, { sway: .045, ...o }); }
}

/* ─── Francis et son navire ─── */
function rooster(g, k = 1, p = [0, 0, 0]) {
  const w = (x, y, z) => [p[0] + x * k, p[1] + y * k, p[2] + z * k];
  g.sph(.62 * k, '#c9511f', { p: w(0, .75, 0), s: [.92, 1.02, 1.12], top: '#ff9a3c' });                                    // corps
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; g.cone(.2 * k, .62 * k, i % 2 ? '#ffb347' : '#ff8a2b', { seg: 4, p: w(Math.sin(a) * .36, 1.22, Math.cos(a) * .36 - .1), r: [Math.cos(a) * -.55 + PI, 0, Math.sin(a) * .55] }); } // collerette
  g.cyl(.2 * k, .34 * k, .6 * k, '#ff9a3c', { seg: 9, p: w(0, 1.4, -.12), top: '#ffbf5e' }).sph(.31 * k, '#ffb347', { p: w(0, 1.78, -.16) });
  g.dome(.36 * k, '#1f5bff', { p: w(0, 1.82, -.15), gloss: .7, top: '#4f86ff' }).cyl(.34 * k, .34 * k, .06 * k, '#1746d8', { seg: 12, p: w(0, 1.84, -.42), s: [.95, 1, .85] }).sph(.07 * k, '#ffffff', { seg: 6, seg2: 4, p: w(0, 2.19, -.15) }); // casquette
  for (let i = 0; i < 3; i++) g.sph(.12 * k, '#ff2f45', { seg: 6, seg2: 5, p: w(0, 1.93 - i * .16, .19 + i * .05), s: [.5, 1, 1] });   // crête sous la casquette
  g.cone(.12 * k, .34 * k, '#ffc52e', { seg: 5, p: w(0, 1.7, -.55), r: [-H2, 0, 0] }).sph(.1 * k, '#ff2f45', { seg: 6, seg2: 5, p: w(0, 1.52, -.42), s: [.8, 1.5, .6] });
  eyes({ sph: (r, c, o) => g.sph(r, c, o) }, .2 * k, p[1] + 1.8 * k, p[2] - .36 * k, .085 * k, '#ffffff', '#12161f', 0, -1);
  const T = ['#0fb5a6', '#0a8f9c', '#17d1b0', '#0a7f8f', '#12c2a8', '#0b98a0', '#1ae0bb'];                                // panache
  for (let i = 0; i < 7; i++) { const a = (i - 3) * .33; for (let j = 0; j < 4; j++) { const t = j / 3, r = .35 + t * .95; g.box(.17 * k * (1 - t * .35), .1 * k, .42 * k, T[(i + j) % 7], { p: w(Math.sin(a) * r * .95, 1.0 + Math.sin(t * 2.3) * .82 * Math.cos(a * .8), .48 + t * .72 * Math.cos(a * .5)), r: [-1.15 + t * 1.5, a * .7, -a * .55], gloss: .5, sway: .02 * j }); } }
}
function makeBoat() {
  const g = new THREE.Group();
  const hull = part('boat', q => {
    q.hull(5.2, 1.22, 1.0, '#b5652b', '#ffd36b', '#d9a066');
    q.box(.09, .5, 5.0, '#f4f1e6', { p: [0, -.12, 0] });
    for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) q.sph(.15, '#2a2f3d', { seg: 7, seg2: 5, p: [s * 1.2, .62, 1.3 - i * .8], gloss: 1 }); q.cyl(.26, .26, .14, '#ff5a4f', { seg: 12, p: [s * 1.3, .55, -1.4], r: [0, 0, H2] }).cyl(.13, .13, .16, '#ffffff', { seg: 10, p: [s * 1.31, .55, -1.4], r: [0, 0, H2] }); }
    q.cyl(.09, .12, 4.3, '#7a4a26', { seg: 7, p: [0, 2.6, -1.15] }).cyl(.06, .06, 3.1, '#7a4a26', { seg: 6, p: [0, 4.35, -1.15], r: [0, 0, H2] }).cyl(.05, .05, 2.8, '#7a4a26', { seg: 6, p: [0, 2.45, -1.15], r: [0, 0, H2] });
    q.sph(.13, '#ffd36b', { seg: 7, seg2: 5, p: [0, 4.8, -1.15], gloss: 1 }).cone(.13, 1.5, '#7a4a26', { seg: 6, p: [0, 1.5, -3.05], r: [-1.3, 0, 0] });
    q.tor(.34, .05, '#8a5a30', { p: [0, 1.55, -.55], r: [-.35, 0, 0] }); for (let i = 0; i < 4; i++) q.box(.05, .92, .05, '#a87440', { p: [0, 1.55, -.55], r: [-.35, 0, i * PI / 4] });
    q.box(.7, .42, .5, '#8a5a30', { p: [.05, .95, -1.75], top: '#b67c43' }); for (let i = 0; i < 9; i++) q.cyl(.12, .12, .05, '#ffd23f', { seg: 8, p: [-.55 + (i % 3) * .2, .78 + i * .035, .95 + (i % 2) * .22], r: [i * .4, 0, i * .3], gloss: 1, emit: .12 });
    q.box(.08, .7, .08, '#5b4632', { p: [0, 1.35, 2.35] }).box(.28, .36, .28, '#ffc35c', { p: [0, 1.85, 2.35], emit: -2.2 }).cone(.26, .2, '#3a2c22', { seg: 4, p: [0, 2.13, 2.35], r: [0, .78, 0] });
    rooster(q, .92, [0, .55, .62]);
  });
  // Voile tricolore frappée d'une étoile
  const sl = part('boatSail', q => sail(q, 1.5, 1.86, 2.46, -1.12, .62, (u, v) => { const d = Math.hypot((u - .5) * 1.7, v - .5); return d < .17 ? '#ffd23f' : u < .33 ? '#2457ff' : u < .67 ? '#ffffff' : '#ff3b4e'; }), MAT2);
  const flag = part('boatFlag', q => { for (let i = 0; i < 4; i++) q.quad([.02 + i * .2, 4.72, -1.15], [.22 + i * .2, 4.70, -1.15], [.22 + i * .2, 4.98 - i * .02, -1.15], [.02 + i * .2, 5.0 - i * .02, -1.15], i % 2 ? '#ffd23f' : '#ff3b4e', { sway: .05 + i * .03 }); }, MAT2);
  const wing = s => { const m = part('wing' + s, q => { for (let i = 0; i < 4; i++) q.sph(.3 - i * .04, i % 2 ? '#e2661f' : '#0fa39c', { seg: 7, seg2: 5, p: [s * (.1 + i * .05), -.12 - i * .13, i * .12], s: [.42, 1, 1.2] }); }); return at(m, s * .55, 1.42, .66); };
  g.add(hull, sl, flag); g.userData = { hull, sail: sl, wl: wing(-1), wr: wing(1) }; g.add(g.userData.wl, g.userData.wr);
  // Bouclier
  const sh = new THREE.Mesh(new THREE.IcosahedronGeometry(3.3, 3), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, k: { value: 0 }, col: { value: new THREE.Color('#38e8ff') } }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec3 vN,vV,vP;void main(){vP=position;vec4 m=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normalize(position);vV=-m.xyz;gl_Position=projectionMatrix*m;}',
    fragmentShader: 'uniform float uTime,k;uniform vec3 col;varying vec3 vN,vV,vP;void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.4);vec2 q=vec2(atan(vP.x,vP.z)*4.5,vP.y*2.2);q.x+=step(1.,mod(q.y,2.))*.5;vec2 e=abs(fract(q)-.5);float h=smoothstep(.40,.48,max(e.x,e.y));float s=smoothstep(.12,0.,abs(fract(vP.y*.16-uTime*.7)-.5));gl_FragColor=vec4(col*(f*1.7+h*.28+s*.22),f*.25)*k;}' }));
  sh.frustumCulled = false; sh.renderOrder = 6; sh.position.y = 1.3; sh.visible = false; g.add(sh); g.userData.sh = sh;
  return g;
}

/* ─── Poussins ─── */
const CHICK_COL = { 1: ['#35d07f', '#ffffff'], 2: ['#ff9a2f', '#ffffff'], 3: ['#ff4d5e', '#ffffff'], 4: ['#b05cff', '#ffffff'] };
function chickGeo(q, pts, gold) {
  const y = gold ? '#ff9d00' : '#ffc814', c = gold ? ['#ffffff', '#ffb300'] : CHICK_COL[pts], e = gold ? .14 : 0;
  for (let i = 0; i < 8; i++) q.tor(.66, .22, c[i % 2], { seg: 3, seg2: 7, arc: TAU / 8 + .02, r: [H2, 0, i * TAU / 8], p: [0, .12, 0], gloss: .5 });
  q.sph(.52, y, { p: [0, .38, 0], top: gold ? '#ffc93c' : '#ffdf3a', emit: e, gloss: gold ? 1 : 0 }).sph(.41, y, { p: [0, 1.0, .05], top: gold ? '#ffd23f' : '#ffe858', emit: e, gloss: gold ? 1 : 0 });
  eyes(q, .19, 1.06, .36, .085, '#12161f', '#ffffff'); q.cone(.12, .24, '#ff8a1f', { seg: 5, p: [0, .93, .5], r: [H2, 0, 0] });
  for (let i = 0; i < 3; i++) q.cone(.05, .24, y, { seg: 4, p: [(i - 1) * .07, 1.47, 0], r: [0, 0, -(i - 1) * .5] });
  if (gold) for (let i = 0; i < 5; i++) q.cone(.09, .3, '#fff3b0', { seg: 4, p: [Math.sin(i / 5 * TAU) * .24, 1.5, Math.cos(i / 5 * TAU) * .24], emit: .35, gloss: 1 });
}
const chickWing = s => at(part('cw' + s, q => q.sph(.24, '#ffbd0a', { seg: 7, seg2: 5, p: [s * .14, 0, 0], s: [1.3, .32, .8] })), s * .44, .55, 0);
function makeChick(pts, gold) { const w1 = chickWing(-1), w2 = chickWing(1), g = grp(part('chick' + (gold ? 'G' : pts), q => chickGeo(q, pts, gold)), w1, w2); g.userData = { w1, w2 }; g.scale.setScalar(gold ? 1.5 : .92 + pts * .16); return g; }

/* ─── Obstacles ─── */
function makeCroc(boss) {
  const c1 = boss ? '#2f5a2a' : '#5c8f3a', c2 = boss ? '#6fae3c' : '#9cc65a', em = boss ? 2.4 : 0, ey = boss ? '#ff3b1f' : '#ffe14d', K = boss ? 'B' : '';
  const body = part('croc' + K, q => {
    q.sph(.72, c1, { p: [0, .12, -.4], s: [1, .55, 1.9], top: c2 }).sph(.52, c1, { p: [0, .16, 1.0], s: [1, .6, 1.1], top: c2 });
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) q.cone(.13, .3 + (boss ? .2 : 0), boss ? '#c9e86a' : '#3f6b2a', { seg: 4, p: [s * .22, .52 - Math.abs(i - 2.5) * .035, .7 - i * .4], r: [.35, 0, 0] });
    for (const s of [-1, 1]) for (const z of [.5, -1.1]) q.sph(.24, c1, { seg: 7, seg2: 5, p: [s * .82, .02, z], s: [1.5, .5, .8] });
    q.sph(.17, c2, { p: [-.26, .56, 1.3] }).sph(.17, c2, { p: [.26, .56, 1.3] }); eyes(q, .27, .62, 1.38, .11, ey, '#141a10', em);
  });
  const up = part('crocU' + K, q => { q.box(.66, .22, 1.5, c1, { p: [0, .06, .75], top: c2 }).sph(.13, c2, { p: [-.17, .22, 1.4] }).sph(.13, c2, { p: [.17, .22, 1.4] }); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) q.cone(.06, .2, '#ffffff', { seg: 4, p: [s * .3, -.12, .3 + i * .22], r: [PI, 0, 0] }); });
  const dn = part('crocD' + K, q => { q.box(.58, .14, 1.4, boss ? '#a8c95a' : '#cfe08a', { p: [0, -.05, .7] }).box(.36, .06, 1.1, '#e2566a', { p: [0, .05, .65] }); });
  at(up, 0, .22, 1.35); at(dn, 0, .08, 1.35);
  const tail = part('crocT' + K, q => { for (let i = 0; i < 5; i++) q.sph(.42 - i * .07, c1, { seg: 8, seg2: 6, p: [0, .08, -.35 - i * .5], s: [.8, .6, 1.1], top: c2 }).cone(.09, .3, '#3f6b2a', { seg: 4, p: [0, .4 - i * .04, -.35 - i * .5] }); });
  at(tail, 0, .05, -1.5);
  const g = grp(body, up, dn, tail); g.userData = { up, dn, tail }; return g;
}
function pirate(kind) { // 0 brigand · 1 chasseur · 2 galion (boss)
  const C = [['#6b3f22', '#d9a441', '#a8703c', '#2a2a33'], ['#3c2160', '#b56bff', '#5d3a8c', '#1c1030'], ['#231a26', '#ff5a3c', '#5a3a3a', '#17121c']][kind], k = kind === 2 ? 1 : 1;
  const hull = part('pir' + kind, q => {
    const m4 = new THREE.Matrix4().makeRotationY(PI);
    const h = new Geo(); h.hull(5, 1.35, 1.25, C[0], C[1], C[2], { stern: .85 });
    for (let i = 0; i < h.p.length; i += 3) { h.p[i] *= -1; h.p[i + 2] *= -1; h.n[i] *= -1; h.n[i + 2] *= -1; } q.p.push(...h.p); q.n.push(...h.n); q.c.push(...h.c); q.a.push(...h.a);
    q.box(2.05, .8, 1.1, C[0], { p: [0, 1.35, -1.9], top: C[2] }).box(2.2, .12, 1.25, C[1], { p: [0, 1.8, -1.9] });
    for (const s of [-.5, .5]) q.box(.4, .34, .1, '#ffb84d', { p: [s, 1.42, -1.32], emit: -1.6 });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) q.cyl(.13, .17, .7, '#22242e', { seg: 8, p: [s * 1.35, .85, -.8 + i * .9], r: [0, 0, H2], gloss: 1 });
    q.cyl(.2, .26, 1.1, '#22242e', { seg: 9, p: [0, 1.25, 1.6], r: [H2 - .1, 0, 0], gloss: 1 }).tor(.21, .05, C[1], { p: [0, 1.31, 2.15], gloss: 1, emit: kind ? 1 : 0 });
    q.cyl(.1, .14, 4.6, '#4a3322', { seg: 7, p: [0, 2.9, 0] }).cyl(.06, .06, 3.2, '#4a3322', { seg: 6, p: [0, 4.7, 0], r: [0, 0, H2] }).cyl(.06, .06, 3, '#4a3322', { seg: 6, p: [0, 2.6, 0], r: [0, 0, H2] }).cone(.13, 1.4, '#4a3322', { seg: 6, p: [0, 1.9, 2.9], r: [1.25, 0, 0] });
    // capitaine
    q.cyl(.2, .27, .6, kind ? '#8c3cff' : '#c0392b', { seg: 8, p: [0, 2.1, -1.9] }).sph(.22, '#f2c79b', { seg: 8, seg2: 6, p: [0, 2.55, -1.9] }).box(.72, .16, .3, '#17171f', { p: [0, 2.72, -1.9] }).box(.36, .2, .24, '#17171f', { p: [0, 2.85, -1.9] }).box(.12, .08, .06, '#17171f', { p: [.08, 2.58, -1.69] });
  });
  const sl = part('pirS' + kind, q => {
    sail(q, 1.55, 2.05, 2.62, 0, -.7, (u, v) => (u + v * .5) % .5 < .25 && kind === 0 ? '#3a3a46' : C[3]);
    q.sph(.42, '#f4efe2', { seg: 9, seg2: 7, p: [0, 3.85, .72], s: [1, 1, .4], emit: kind ? .06 : 0 }).box(.42, .24, .2, '#f4efe2', { p: [0, 3.45, .78], emit: kind ? .06 : 0 });
    for (const s of [-1, 1]) q.sph(.12, kind ? C[1] : '#17171f', { seg: 6, seg2: 5, p: [s * .16, 3.87, .9], emit: kind ? 1.7 : 0 }).box(1.35, .12, .08, '#f4efe2', { p: [0, 3.3, .72], r: [0, 0, s * .4], emit: kind ? .06 : 0 });
  }, MAT2);
  const g = grp(hull, sl); g.userData = { sail: sl }; return g;
}
const TENT = (q) => { for (let i = 0; i < 9; i++) { const t = i / 8, a = t * 1.5; q.sph(.62 * (1 - t * .72), '#7a2f8f', { seg: 9, seg2: 6, p: [Math.sin(a) * t * .6, i * .62, -Math.cos(a) * 0 + t * t * 1.4], top: '#c25bd0' }); if (i < 8) q.sph(.2 * (1 - t * .6), '#ffb3d9', { seg: 6, seg2: 4, p: [Math.sin(a) * t * .6, i * .62, t * t * 1.4 + .52 * (1 - t * .7)] }); } };

const MAKE = {
  chick: o => makeChick(o.pts, false), gold: () => makeChick(3, true),
  rock: o => { const v = o.v | 0; const m = part('rock' + v, q => { const R = seeded(v + 3); q.ico(1.25, '#6f7683', { det: 1, jit: .5, rng: R, p: [0, .35, 0], s: [1.1, 1.0, 1], top: '#c3c9d2' }).ico(.7, '#7d8492', { det: 1, jit: .3, rng: R, p: [.95, .1, .35], top: '#aeb5c0' }).ico(.55, '#7d8492', { det: 1, jit: .3, rng: R, p: [-.9, .1, -.4], top: '#aeb5c0' }).ico(.55, '#5f9a48', { det: 1, jit: .2, rng: R, p: [-.1, 1.25, -.05], s: [1.5, .4, 1.3], top: '#9fd068' }); }); m.rotation.y = rnd(TAU); return grp(m); },
  trunk: () => { const m = part('trunk', q => { const o = { r: [0, 0, H2] }; q.cyl(.52, .6, 5.2, '#8a5530', { seg: 9, jit: .12, rng: seeded(4), p: [0, .2, 0], ...o }); for (const s of [-1, 1]) q.cyl(.5, .5, .06, '#e8bd86', { seg: 10, p: [s * 2.62, .2, 0], ...o }).cyl(.3, .3, .08, '#c98f55', { seg: 10, p: [s * 2.64, .2, 0], ...o }).cyl(.13, .13, .1, '#e8bd86', { seg: 8, p: [s * 2.65, .2, 0], ...o }); q.cyl(.1, .18, 1, '#7a4826', { seg: 6, p: [-.9, .85, .1], r: [.3, 0, .5] }).cyl(.08, .14, .8, '#7a4826', { seg: 6, p: [1.2, .6, .5], r: [1, 0, -.3] }).ico(.32, '#5fae4a', { p: [-1.2, 1.35, .25], s: [1.2, .6, 1] }); for (let i = 0; i < 5; i++) q.ico(.35, '#6fae4a', { p: [-2 + i * .95, .7, (i % 2 - .5) * .3], s: [1.4, .28, 1], top: '#a6d868' }); }); return grp(m); },
  croco: () => makeCroc(false),
  mine: () => { const b = part('mine', q => { q.sph(.72, '#262a38', { p: [0, .35, 0], gloss: 1, top: '#4a5068' }).tor(.73, .07, '#ff3b3b', { p: [0, .35, 0], r: [H2, 0, 0], gloss: 1 }); for (let i = 0; i < 14; i++) { const y = 1 - i / 13 * 1.5, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4; const d = [Math.cos(a) * r, y, Math.sin(a) * r]; q.cyl(.07, .12, .3, '#c9ced9', { seg: 6, p: [d[0] * .82, .35 + d[1] * .82, d[2] * .82], r: [Math.acos(clamp(d[1], -1, 1)) * Math.sin(a), 0, -Math.acos(clamp(d[1], -1, 1)) * Math.cos(a)] }); } }); const l = part('mineL', q => q.sph(.17, '#ff2a2a', { seg: 8, seg2: 6, p: [0, 1.15, 0], emit: 2.6 })); const g = grp(b, l); g.userData = { l }; return g; },
  hippo: () => {
    const b = part('hippo', q => { q.sph(1.15, '#7c7f9c', { p: [0, .0, -1.3], s: [1.1, .8, 1.35], top: '#a3a7c4' }).sph(.82, '#7c7f9c', { p: [0, .4, .2], s: [1, .95, 1.05], top: '#a9adca' }).sph(.76, '#8c86a6', { p: [0, .32, 1.05], s: [1.22, .72, .85], top: '#b9b3cf' }); for (const s of [-1, 1]) q.sph(.2, '#8c86a6', { seg: 8, seg2: 6, p: [s * .5, 1.18, -.15], s: [1, 1.2, .6] }).sph(.11, '#e59ab0', { seg: 6, seg2: 5, p: [s * .5, 1.2, -.05] }).sph(.13, '#4a4560', { seg: 7, seg2: 5, p: [s * .34, .78, 1.52] }); eyes(q, .42, .98, .55, .15); });
    const j = part('hippoJ', q => { q.sph(.68, '#c96f85', { p: [0, 0, .45], s: [1.2, .3, .95], top: '#ff9db0' }); for (const s of [-1, 1]) q.cyl(.09, .1, .34, '#ffffff', { seg: 6, p: [s * .5, .22, .95] }).cyl(.08, .09, .22, '#ffffff', { seg: 6, p: [s * .2, .18, 1.05] }); }); at(j, 0, -.02, .7);
    const g = grp(b, j); g.userData = { j }; return g;
  },
  enemy: () => pirate(0), hunter: () => pirate(1),
  barrel: () => grp(part('barrel', q => { const o = {}; q.cyl(.58, .5, .6, '#a5672f', { seg: 12, p: [0, .8, 0], top: '#c98645' }).cyl(.5, .58, .6, '#8a5324', { seg: 12, p: [0, .2, 0], top: '#a5672f' }).cyl(.5, .5, .04, '#d9a05a', { seg: 12, p: [0, 1.1, 0] }); for (const y of [.02, .5, .98]) q.tor(y === .5 ? .6 : .55, .06, '#3b4052', { p: [0, y, 0], r: [H2, 0, 0], gloss: 1 }); q.cyl(.61, .61, .26, '#ff3b30', { seg: 12, p: [0, .5, 0], emit: .35 }).cyl(.04, .04, .4, '#e8e0c8', { seg: 5, p: [.1, 1.28, 0], r: [0, 0, -.3] }).sph(.13, '#ffd23f', { seg: 6, seg2: 5, p: [.17, 1.5, 0], emit: 3.2 }); })),
  turtle: () => {
    const b = part('turt', q => { q.dome(1, '#b5561f', { p: [0, .12, 0], s: [1, .78, 1.15], top: '#ff9a3c', gloss: .5 }).tor(1, .13, '#ffcf6b', { p: [0, .16, 0], r: [H2, 0, 0], s: [1, 1.15, 1] }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; q.cyl(.24, .28, .08, '#7a3512', { seg: 6, p: [Math.sin(a) * .56, .68, Math.cos(a) * .62], r: [Math.cos(a) * .7, 0, -Math.sin(a) * .7] }); } q.cyl(.28, .34, .1, '#7a3512', { seg: 6, p: [0, .9, 0] }).cyl(.2, .28, .5, '#5fbf45', { seg: 8, p: [0, .35, 1.15], r: [.8, 0, 0] }).sph(.38, '#5fbf45', { p: [0, .72, 1.42], top: '#9be86a' }); eyes(q, .2, .88, 1.66, .15); });
    const f = s => at(part('turtF' + s, q => q.sph(.36, '#4fa83a', { seg: 8, seg2: 6, p: [s * .34, 0, 0], s: [1.5, .28, .75] })), s * .85, .12, .55), f1 = f(-1), f2 = f(1), g = grp(b, f1, f2); g.userData = { f1, f2 }; return g;
  },
  shark: () => {
    const b = part('shark', q => { q.sph(.72, '#4d6580', { p: [0, .1, 0], s: [1, .85, 2.5], top: '#7f9cba', gloss: .8 }).sph(.55, '#e6eef5', { p: [0, -.12, .85], s: [1, .65, 1.5] }).cone(.42, 1.35, '#4d6580', { seg: 4, p: [0, 1.05, -.1], r: [-.4, .78, 0], s: [.35, 1, 1], gloss: .8 }).box(.75, .1, .3, '#7a1020', { p: [0, .02, 1.62] }); for (const s of [-1, 1]) q.cone(.34, 1.25, '#4d6580', { seg: 4, p: [s * .95, .05, .3], r: [0, 0, -s * 1.85], s: [1, 1, .4] }); for (let i = 0; i < 6; i++) q.cone(.06, .18, '#ffffff', { seg: 4, p: [-.3 + i * .12, .1, 1.7], r: [PI, 0, 0] }); eyes(q, .47, .34, 1.18, .12, '#ffffff', '#101318'); });
    const t = part('sharkT', q => q.sph(.38, '#4d6580', { p: [0, .08, -.4], s: [.7, .8, 1.6] }).cone(.32, 1.4, '#5a7592', { seg: 4, p: [0, .6, -1.15], r: [-.7, .78, 0], s: [.3, 1, 1] }).cone(.26, .9, '#5a7592', { seg: 4, p: [0, -.3, -1.1], r: [-2.4, .78, 0], s: [.3, 1, 1] })); at(t, 0, .05, -1.35); const g = grp(b, t); g.userData = { t }; return g;
  },
  snake: () => { const g = new THREE.Group(), s = []; const h = part('snH', q => { q.sph(.42, '#4fa02f', { p: [0, .3, .1], s: [1, .7, 1.35], top: '#b7e84a' }); eyes(q, .24, .55, .38, .12, '#ffe14d', '#1a1208'); q.box(.05, .03, .5, '#ff3b4e', { p: [0, .25, .82] }).box(.05, .03, .2, '#ff3b4e', { p: [.07, .25, 1.12], r: [0, .6, 0] }).box(.05, .03, .2, '#ff3b4e', { p: [-.07, .25, 1.12], r: [0, -.6, 0] }); }); s.push(h); g.add(h); for (let i = 1; i < 12; i++) { const m = part('snB' + i % 2, q => q.sph(.4, i % 2 ? '#e8d23a' : '#3f8f2a', { seg: 9, seg2: 7, p: [0, .12, 0], s: [1, .75, 1.15], top: i % 2 ? '#fff08a' : '#79c943' })); m.scale.setScalar(1.12 - i * .055); s.push(m); g.add(m); } g.userData = { s }; return g; },
  eagle: () => {
    const b = part('eag', q => { q.sph(.42, '#5a3520', { p: [0, 0, 0], s: [1, .9, 2], top: '#8a5636' }).sph(.34, '#ffffff', { p: [0, .16, .95] }).cone(.14, .42, '#ffc52e', { seg: 5, p: [0, .08, 1.38], r: [H2 + .25, 0, 0] }); for (let i = -2; i < 3; i++) q.box(.2, .05, .9, '#ffffff', { p: [i * .16, 0, -1.15], r: [0, -i * .16, 0] }); eyes(q, .17, .26, 1.18, .08, '#ffe14d'); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) q.cone(.05, .3, '#ffc52e', { seg: 4, p: [s * .2 + (i - 1) * .08, -.5, .3], r: [2.6, 0, 0] }); });
    const w = s => at(part('eagW' + s, q => { q.box(1.2, .1, .85, '#7a4a2c', { p: [s * .7, 0, .05] }); for (let i = 0; i < 6; i++) q.box(.95, .06, .24, i % 2 ? '#4a2c1a' : '#5f3a22', { p: [s * (1.55 + (5 - i) * .06), 0, .42 - i * .2], r: [0, s * (i * .16 - .15), 0] }); }), s * .25, .12, 0), w1 = w(-1), w2 = w(1), g = grp(b, w1, w2); g.userData = { w1, w2 }; return g;
  },
  whirl: () => new THREE.Group(), current: () => new THREE.Group(),
  island: () => grp(part('isl', q => { const R = seeded(12); q.cyl(3.1, 3.9, 1, '#e8c880', { seg: 14, jit: .35, rng: R, p: [0, .05, 0], top: '#fbe6ae' }).cyl(2.1, 2.6, .5, '#6fbf4a', { seg: 11, jit: .3, rng: R, p: [0, .65, -.7], top: '#a3e065' }); palm(q, -.9, .7, -1.2, .78, R); palm(q, .9, .7, -1.7, .6, R);
    q.cyl(.05, .05, 2, '#f4f1e6', { seg: 5, p: [1.4, 1.4, .8], r: [0, 0, -.15] }); for (let i = 0; i < 8; i++) q.add(new THREE.ConeGeometry(1.15, .55, 1, 1, true, i / 8 * TAU, TAU / 8), i % 2 ? '#ff4d5e' : '#ffffff', { p: [1.55, 2.4, .8], r: [0, 0, -.15] });
    for (const [x, z, a, sk, sh, sho] of [[-.9, 1.5, .5, '#4fae4a', '#2f7ae0', '#ff9a2f'], [.5, 1.9, -.4, '#5ecfd6', '#ff8a2b', '#4fae4a'], [1.7, 1.4, -1.1, '#b0703c', '#9a4fe0', '#6b4a30']]) { const c = Math.cos(a), s = Math.sin(a), w = (u, v) => [x + u * c + v * s, .72, z - u * s + v * c], o = { r: [0, a, 0] }; q.box(.62, .06, 1.7, '#ffffff', { p: [w(0, 0)[0], .6, w(0, 0)[2]], ...o }).box(.42, .24, .62, sh, { p: w(0, -.1), ...o }).sph(.25, sk, { seg: 8, seg2: 6, p: w(0, -.6) }).box(.36, .1, .12, '#17171f', { p: [w(0, -.62)[0], .95, w(0, -.62)[2]], ...o }).box(.15, .16, .6, sho, { p: w(-.13, .48), ...o }).box(.15, .16, .6, sho, { p: w(.13, .48), ...o }); }
  }, MAT)),
  candy: () => grp(part('candy', q => { q.cyl(.07, .07, 1.7, '#ffffff', { seg: 7, p: [0, .5, 0] }); for (let i = 0; i < 10; i++) q.add(new THREE.CylinderGeometry(.78, .78, .3, 4, 1, false, i / 10 * TAU, TAU / 10), i % 2 ? '#ff4fb0' : '#ffffff', { p: [0, 1.75, 0], r: [H2, 0, 0], emit: .4, gloss: 1 }); })),
  crate: o => { const C = { shield: '#38e8ff', multi: '#ffd23f', magnet: '#ff4d5e', slow: '#b98cff' }[o.pow]; const ic = part('pow' + o.pow, q => {
    if (o.pow === 'shield') q.cyl(.62, .1, .95, C, { seg: 6, p: [0, 0, 0], s: [1, 1, .38], emit: .7, gloss: 1 }).cyl(.36, .06, .55, '#ffffff', { seg: 6, p: [0, .06, .1], s: [1, 1, .38], emit: .8 });
    if (o.pow === 'multi') for (let i = -1; i < 2; i++) q.cyl(.15, .15, .7, C, { seg: 8, p: [i * .4, i ? -.08 : .08, 0], emit: .7, gloss: 1 }).cone(.15, .35, '#ffffff', { seg: 8, p: [i * .4, (i ? -.08 : .08) + .52, 0], emit: .9 });
    if (o.pow === 'magnet') { q.tor(.42, .17, C, { arc: PI, p: [0, .1, 0], emit: .5, gloss: 1 }); for (const s of [-1, 1]) q.cyl(.17, .17, .3, C, { seg: 8, p: [s * .42, -.03, 0], emit: .5 }).cyl(.17, .17, .24, '#ffffff', { seg: 8, p: [s * .42, -.3, 0], emit: .8 }); }
    if (o.pow === 'slow') q.cyl(.62, .62, .2, C, { seg: 18, r: [H2, 0, 0], emit: .5, gloss: 1 }).cyl(.48, .48, .24, '#ffffff', { seg: 18, r: [H2, 0, 0], emit: .7 }).box(.08, .4, .3, '#3a2560', { p: [0, .17, 0] }).box(.32, .08, .3, '#3a2560', { p: [.14, 0, 0] });
  }); const r = part('powR' + o.pow, q => q.tor(1.12, .06, C, { seg: 26, emit: 2, r: [0, 0, 0] })); at(ic, 0, 1.4, 0); at(r, 0, 1.4, 0); const g = grp(ic, r); g.userData = { ic, r, C }; return g; },
  sub: () => { const g = grp(part('sub', q => { q.sph(1, '#2b3346', { seg: 16, p: [0, .1, 0], s: [1, .82, 3.9], top: '#55627f', gloss: 1 }).box(.8, 1, 1.7, '#2b3346', { p: [0, 1.1, -.2], top: '#4a5670' }).tor(.98, .05, '#ff8a2b', { p: [0, .1, 1.3], s: [1, .82, 1], emit: .5 }).tor(.98, .05, '#ff8a2b', { p: [0, .1, -1.3], s: [1, .82, 1], emit: .5 }).cyl(.05, .05, 1.1, '#aeb6c8', { seg: 6, p: [.2, 2, -.5] }).box(.2, .14, .34, '#38e8ff', { p: [.2, 2.55, -.6], emit: 1.8 }).box(1.9, .1, .5, '#2b3346', { p: [0, 1.15, -.4] }).box(2.4, .1, .6, '#2b3346', { p: [0, .1, 3.5] }).box(.1, 1.4, .6, '#2b3346', { p: [0, .5, 3.5] });
    q.box(.55, .6, .36, '#ffffff', { p: [0, 1.95, .25] }).sph(.29, '#f7c79c', { seg: 9, seg2: 7, p: [0, 2.48, .22] }).dome(.33, '#e8212f', { p: [0, 2.52, .22] }).cyl(.3, .3, .05, '#e8212f', { seg: 10, p: [0, 2.54, -.05] }).sph(.24, '#ffd76a', { seg: 7, seg2: 5, p: [0, 2.46, .38], s: [1.1, .7, .7] }); })); return g; },
  torpedo: () => null,
  tentacle: () => grp(part('tent', TENT)),
  gate: o => { const c = [['#8a6238', '#ffd23f'], ['#a9b0a0', '#4dffd2'], ['#c4623a', '#ffcf6b'], ['#4a4038', '#9dff5a'], ['#bfe6f7', '#7ae8ff'], ['#e0b066', '#ffd23f'], ['#ff9ab8', '#46f2e2'], ['#51479c', '#ff5cd0'], ['#333a55', '#22e6ff'], ['#3a3036', '#ff7a2f'], ['#2a0b10', '#ff2a12']][o.bi]; return grp(part('gate' + o.bi, q => { const R = seeded(o.bi + 40); for (const s of [-1, 1]) { for (let i = 0; i < 7; i++) q.box(3.4 - i * .16, 3.5, 3.4 - i * .16, c[0], { jit: .25, rng: R, p: [s * (RIVER + 3.4), 1 + i * 3.35, 0], r: [0, i * .06, 0] }); q.box(.3, 14, .5, c[1], { p: [s * (RIVER + 1.75), 10, 1.4], emit: 1.7 }).sph(1.1, c[1], { p: [s * (RIVER + 3.4), 25.2, 0], emit: 1.9 }); } q.box(2 * RIVER + 12, 2.6, 2.8, c[0], { p: [0, 23, 0] }).box(2 * RIVER + 6, .35, .3, c[1], { p: [0, 23, 1.5], emit: 1.9 }); for (let i = -3; i < 4; i++) q.cone(.7, 2.2, c[1], { seg: 4, p: [i * 3, 25.2, 0], emit: 1.1 }); })); },
  galleon: () => { const g = pirate(2); g.scale.setScalar(2.5); return g; },
  kraken: () => {
    const b = part('krk', q => { q.sph(2.6, '#6a2580', { seg: 18, seg2: 13, p: [0, 2.6, -.6], s: [1, 1.25, 1.1], top: '#c050d8' }).sph(2.1, '#6a2580', { p: [0, .8, .6], s: [1.15, .8, 1], top: '#9a3cb5' }); for (let i = 0; i < 9; i++) q.sph(.28 + (i % 3) * .1, '#ff9be0', { seg: 7, seg2: 5, p: [Math.sin(i * 2.2) * 1.9, 3.8 + Math.cos(i * 1.7) * 1.1, 1 + Math.cos(i * 2.2) * .5], emit: .8 }); for (const s of [-1, 1]) q.sph(.72, '#ffe27a', { p: [s * 1.15, 1.75, 1.85], emit: .16, gloss: 1 }).box(.34, 1.05, .2, '#15061c', { p: [s * 1.1, 1.75, 2.5] }).box(1.4, .3, .5, '#4a1560', { p: [s * 1.15, 2.5, 2.1], r: [0, 0, -s * .4] }); q.cone(.55, 1.1, '#ffb347', { seg: 6, p: [0, .7, 2.6], r: [H2 + .4, 0, 0] }); });
    const T = []; const g = grp(b); for (let i = 0; i < 4; i++) { const t = part('tent', TENT); t.position.set([-4.2, -2.8, 2.8, 4.2][i], -1.2, [.5, 2, 2, .5][i]); t.rotation.y = [.9, .4, -.4, -.9][i]; T.push(t); g.add(t); } g.userData = { T }; return g;
  },
  crocboss: () => { const g = makeCroc(true); g.scale.setScalar(3); return g; }
};
/* Réserve d'objets : évite de recréer les modèles en pleine partie */
const Pool = {
  P: {},
  get(t, o = {}) { const k = t + (o.pts || '') + (o.pow || '') + (o.bi === undefined ? '' : o.bi), a = this.P[k] || (this.P[k] = []); const m = a.pop() || MAKE[t](o); m.userData.k = k; m.visible = true; m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); if (m.userData.bs === undefined) m.userData.bs = m.scale.x; m.scale.setScalar(m.userData.bs); scene.add(m); return m; },
  put(m) { if (!m || !m.userData.k) return; scene.remove(m); this.P[m.userData.k].push(m); },
  flash(m, on) { m.traverse(x => { if (x.isMesh && x.userData.mat) x.material = on ? MATHIT : x.userData.mat; }); }
};
