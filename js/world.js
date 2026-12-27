/* ══════════════════════════════════════════════════════════════
   HORMUZ 3D — le monde : ciel, eau, berges, biomes, jour/nuit, météo
   ══════════════════════════════════════════════════════════════ */
'use strict';
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, 1, .5, 420);
scene.fog = new THREE.Fog(0x88bbdd, 45, 165);

const hemi = new THREE.HemisphereLight(0xffffff, 0x446688, 1.2);
const sun = new THREE.DirectionalLight(0xffffff, 2.2);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
{ const c = sun.shadow.camera; c.left = -34; c.right = 34; c.top = 46; c.bottom = -46; c.near = 5; c.far = 150; sun.shadow.bias = -.002; sun.shadow.normalBias = .12; }
const lampLight = new THREE.PointLight(0xffc27a, 0, 26, 1.6);   // lanterne du bateau
const boomLight = new THREE.PointLight(0xff8a3a, 0, 60, 1.4);   // explosions
scene.add(hemi, sun, sun.target, lampLight, boomLight);

/* ─── Les 11 mondes : deux niveaux chacun, le dernier est la mort subite ───
   g sol · deep/shal eau · tint/ta teinte du ciel · hill relief · terr falaises en marches
   nt lueurs allumées même de jour · dark lanternes sombres · win heures du monde (la course du soleil s'y arrête) */
const BIOMES = [
  { k: 'jungle', g: ['#c9a86a', '#4f9a3a', '#2f7a34', '#3f8f3a'], deep: '#04566e', shal: '#22c7b0', tint: '#bff0d0', ta: .12, hill: 9 },
  { k: 'ruins', g: ['#8a8560', '#4c7a4a', '#3d6b52', '#5d7f58'], deep: '#0a4a4a', shal: '#3fb58a', tint: '#a8d8b8', ta: .22, hill: 6 },
  { k: 'canyon', g: ['#e8b377', '#d98a4e', '#c4623a', '#a8492f'], deep: '#085a86', shal: '#2fd0cf', tint: '#ffcf9a', ta: .3, hill: 19, terr: 3 },
  { k: 'swamp', g: ['#5d5a44', '#46603a', '#33503c', '#4d4a5e'], deep: '#12332c', shal: '#7a9a34', tint: '#b48ae0', ta: .34, hill: 5, nt: .6, dark: 1, win: [19.1, 20.1] },
  { k: 'fjord', g: ['#b9cfe0', '#eef6ff', '#ffffff', '#9fb8d0'], deep: '#0a3a66', shal: '#7ad3f2', tint: '#d6ecff', ta: .35, hill: 17, aur: 1, snow: 1, win: [19.4, 3] },
  { k: 'egypt', g: ['#f3d695', '#ecc47c', '#e0b066', '#c98f4a'], deep: '#0a6480', shal: '#35d0bd', tint: '#ffdf9a', ta: .3, hill: 8, win: [8.5, 17.6] },
  { k: 'lagoon', g: ['#fff0c8', '#66d47a', '#3fbf70', '#ffd9a0'], deep: '#0579bd', shal: '#46f2e2', tint: '#c0f4ff', ta: .16, hill: 5, win: [9, 16.5] },
  { k: 'crystal', g: ['#4a4478', '#3a3568', '#4a3f88', '#5a4a98'], deep: '#14145c', shal: '#7a5cf0', tint: '#8a6aff', ta: .5, hill: 20, nt: 1, dark: 1, win: [20.4, 3] },
  { k: 'neon', g: ['#4a5068', '#333a4e', '#2b3246', '#3a4058'], deep: '#0c1440', shal: '#3a5cc0', tint: '#7a4aff', ta: .45, hill: 2, nt: 1, dark: 1, win: [20.6, 3] },
  { k: 'volcano', g: ['#3a3236', '#2b2529', '#231d22', '#4a3436'], deep: '#160f26', shal: '#7a3444', tint: '#c25a3a', ta: .5, hill: 15, nt: .55, dark: 1 },
  { k: 'hell', g: ['#3a1414', '#260b10', '#1a070c', '#4a1010'], deep: '#1c0308', shal: '#a51616', tint: '#e02a1a', ta: .78, hill: 18, hell: 1, dark: 1 }
];
const HELL = BIOMES.length - 1;
const biomeOf = lv => lv >= MAX_LVL ? HELL : (lv - 1) >> 1;

/* ─── Relief ─── */
const KZ = TAU / CHUNK;
const edgeAt = p => RIVER + .8 * Math.sin(p * KZ) + .5 * Math.sin(p * KZ * 3 + 1.3);
const EDGE_GLSL = `float edgeAt(float p){return ${RIVER.toFixed(2)}+.8*sin(p*${KZ.toFixed(7)})+.5*sin(p*${(KZ * 3).toFixed(7)}+1.3);}`;
function heightAt(o, p, B, s, a, b) {
  const base = o < 0 ? lerp(-1.7, .05, smooth(-2, 0, o)) : o < 3 ? lerp(.05, 1, o / 3) : 1 + (o - 3) * .07;
  const w = smooth(0, 7, p) * smooth(0, 7, CHUNK - p);
  const n = .5 + .26 * Math.sin(p * KZ * 2 + o * .19 * s + a) + .24 * Math.sin(p * KZ * 3 - o * .12 + b);
  const nE = .45 + .2 * Math.sin(o * .27);
  let h = lerp(9 * nE, B.hill * n, w) * smooth(5, 26, o);
  if (B.terr && o > 5) h = lerp(h, Math.floor(h / B.terr) * B.terr + B.terr * smooth(.55, .8, h / B.terr % 1), w);
  return base + h;
}

/* ─── Décors ─── */
function palm(g, x, y, z, k, R, leaf = '#3fa54a', trunk = '#8a6238') {
  const lean = (R() - .5) * .9, ly = R() * TAU, n = 5; let px = x, pz = z, py = y;
  for (let i = 0; i < n; i++) {
    const nx = x + Math.cos(ly) * lean * k * Math.pow((i + 1) / n, 2) * 2.4, nz = z + Math.sin(ly) * lean * k * Math.pow((i + 1) / n, 2) * 2.4;
    g.cyl(.17 * k * (1 - i * .11), .23 * k * (1 - i * .1), 1.15 * k, i % 2 ? trunk : '#9b7044', { seg: 6, p: [(px + nx) / 2, py + .5 * k, (pz + nz) / 2], r: [(nz - pz) * .7 / k, 0, -(nx - px) * .7 / k] });
    px = nx; pz = nz; py += k;
  }
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU + R(), L = (1.9 + R() * .7) * k, ca = Math.cos(a), sa = Math.sin(a), w = .34 * k, d = .55 * k + R() * .3, col = i % 2 ? leaf : '#57bd52', o = { sway: .1 * k };
    const m1 = [px + ca * L * .5, py + .42 * k, pz + sa * L * .5], e = [px + ca * L, py - d, pz + sa * L], c0 = [px, py + .1, pz];
    const l = [m1[0] - sa * w, m1[1] - .16 * k, m1[2] + ca * w], r = [m1[0] + sa * w, m1[1] - .16 * k, m1[2] - ca * w];
    for (const q of [[c0, m1, l], [l, m1, e], [c0, r, m1], [r, e, m1]]) g.tri(q[0], q[1], q[2], col, o).tri(q[0], q[2], q[1], col, o);
  }
  g.sph(.16 * k, '#6b4220', { seg: 5, seg2: 4, p: [px + .15 * k, py - .05, pz] });
}
function tree(g, x, y, z, k, R, cols) {
  g.cyl(.2 * k, .34 * k, 2.6 * k, '#6b4a30', { seg: 6, p: [x, y + 1.1 * k, z], r: [(R() - .5) * .2, 0, (R() - .5) * .2] });
  for (let i = 0; i < 4; i++) g.ico((1.35 - i * .16) * k, cols[i % cols.length], { det: 1, jit: .3, rng: R, p: [x + (R() - .5) * 1.7 * k, y + (2.7 + i * .62) * k, z + (R() - .5) * 1.7 * k], s: [1, .78, 1], top: cols[(i + 1) % cols.length], sway: .06 * k });
}
function pine(g, x, y, z, k, R) {
  g.cyl(.14 * k, .22 * k, 1.2 * k, '#5a4334', { seg: 5, p: [x, y + .5 * k, z] });
  for (let i = 0; i < 4; i++) { const r = (1.35 - i * .3) * k; g.cone(r, 1.4 * k, '#2c6a5c', { seg: 7, p: [x, y + (1.4 + i * .82) * k, z], r: [0, R() * 3, 0], top: '#e9f6ff', sway: .02 * i }); }
}
function rockD(g, x, y, z, k, R, c, top) { g.ico(k, c, { det: 1, jit: .42 * k, rng: R, p: [x, y + k * .25, z], r: [R() * 3, R() * 3, 0], s: [1.15, .85, 1], top }); }
function lantern(g, x, y, z, s, dark) {
  g.cyl(.07, .1, 3, dark || '#5b4632', { seg: 5, p: [x, y + 1.5, z] }).box(1, .09, .09, dark || '#5b4632', { p: [x - s * .45, y + 2.95, z] });
  g.box(.34, .46, .34, '#ffb84d', { p: [x - s * .85, y + 2.6, z], emit: -1.5 }).cone(.3, .24, '#3a2c22', { seg: 4, p: [x - s * .85, y + 2.95, z], r: [0, .78, 0] });
}
const DECOR = {
  jungle(g, R, put, s) {
    for (let i = 0; i < 11; i++) { const [x, y, z, o] = put(2 + R() * 9); R() < .55 ? palm(g, x, y, z, .9 + R() * .55, R) : tree(g, x, y, z, .75 + R() * .5, R, ['#2f8f3f', '#4fb04a', '#79c653']); }
    for (let i = 0; i < 12; i++) { const [x, y, z] = put(11 + R() * 26); tree(g, x, y, z, 1.2 + R() * .9, R, ['#1f7a3c', '#3a9a45', '#5eb850']); }
    for (let i = 0; i < 16; i++) { const [x, y, z] = put(.8 + R() * 8); const c = pick2(R, ['#ff6b8b', '#ffd23f', '#ff9f43', '#c77dff', '#ffffff']); g.ico(.45 + R() * .3, '#3d9a3f', { p: [x, y + .1, z], s: [1, .6, 1], top: '#7ed957', sway: .04 }); g.ico(.16, c, { p: [x + .2, y + .5, z + .1], sway: .05 }); }
    for (let i = 0; i < 4; i++) { const [x, y, z] = put(.6 + R() * 2.5); rockD(g, x, y, z, .5 + R() * .6, R, '#7d8a80', '#7fb35c'); }
    if (R() < .7) { const [x, y, z] = put(6.5); g.cyl(1.7, 1.7, 1.7, '#c89b62', { seg: 9, p: [x, y + 1.3, z] }).cone(2.7, 2.1, '#b98a3c', { seg: 10, p: [x, y + 3.1, z], top: '#ecca78' }).box(.75, 1.1, .2, '#ffb84d', { p: [x - s * 1.65, y + 1.1, z], r: [0, Math.PI / 2, 0], emit: -1.2 }); }
  },
  ruins(g, R, put, s) {
    const st = '#a9b0a0', st2 = '#c9cfb8';
    for (let i = 0; i < 6; i++) {
      const [x, y, z] = put(1.6 + R() * 5), h = 2 + R() * 4.5, br = R() < .5;
      g.box(1.5, .45, 1.5, st, { p: [x, y + .2, z], r: [0, R(), 0] }).cyl(.5, .58, h, st2, { seg: 10, p: [x, y + h / 2 + .3, z], r: [br ? 0 : (R() - .5) * .1, 0, br ? 0 : (R() - .5) * .12], top: '#dfe5cf' });
      if (!br) g.box(1.5, .4, 1.5, st, { p: [x, y + h + .4, z] }); else g.ico(.5, '#5d8f4c', { p: [x, y + h + .3, z], s: [1, .4, 1] });
      g.box(.12, .9, .05, '#4dffd2', { p: [x - s * .52, y + 1.6, z], r: [0, Math.PI / 2, 0], emit: 1 });
    }
    { // tête colossale
      const [x, y, z] = put(8), k = 2.3 + R(); const o = { r: [0, -s * Math.PI / 2, 0] }; const w = (a, b, c) => [x - s * c * k, y + b * k, z + s * a * k];
      g.box(1.5 * k, 2.3 * k, 1.4 * k, st, { p: w(0, 1, 0), ...o, top: st2 }).box(1.7 * k, .35 * k, .3 * k, st2, { p: w(0, 1.55, .72), ...o }).box(.38 * k, .8 * k, .4 * k, st2, { p: w(0, 1.1, .8), ...o }).box(.8 * k, .16 * k, .2 * k, '#6d7568', { p: w(0, .45, .72), ...o });
      for (const e of [-.42, .42]) g.box(.34 * k, .18 * k, .1 * k, '#4dffd2', { p: w(e, 1.28, .73), ...o, emit: 1.6 });
      g.ico(1.1 * k, '#4f8a48', { det: 1, jit: .3, rng: R, p: w(0, 2.3, -.1), s: [1, .35, 1] });
    }
    for (let i = 0; i < 15; i++) { const [x, y, z] = put(5 + R() * 30); tree(g, x, y, z, 1 + R() * .9, R, ['#2d6b4a', '#437f52', '#6b9a5a']); }
    for (let i = 0; i < 10; i++) { const [x, y, z] = put(.6 + R() * 6); g.ico(.5 + R() * .3, '#4a8450', { p: [x, y, z], s: [1, .6, 1], top: '#8fbf6a', sway: .04 }); }
    for (let i = 0; i < 3; i++) { const [x, y, z] = put(3 + R() * 6); g.box(1.4, 1, 1, st, { p: [x, y + .3, z], r: [R() * .5, R() * 3, R() * .5] }); }
  },
  canyon(g, R, put, s) {
    for (let i = 0; i < 5; i++) { // mesas en strates
      const [x, y, z] = put(13 + R() * 20), w = 3 + R() * 3.5, L = ['#b4512f', '#d9773f', '#efa868', '#c4623a', '#e08d52'];
      for (let k = 0, n = 4 + (R() * 3 | 0); k < n; k++) g.cyl(w * (1 - k * .06) * (.9 + R() * .15), w * (1 - k * .05), 1.9, L[k % 5], { seg: 9, jit: .5, rng: R, p: [x, y + k * 1.8, z], r: [0, R() * 3, 0] });
    }
    for (let i = 0; i < 6; i++) { const [x, y, z] = put(2 + R() * 8), k = .7 + R() * .6; const c = '#4f9a5a'; g.cyl(.3 * k, .34 * k, 3 * k, c, { seg: 8, p: [x, y + 1.4 * k, z], top: '#7cc36f' }).sph(.3 * k, '#7cc36f', { seg: 7, seg2: 5, p: [x, y + 2.9 * k, z] }); for (const e of [-1, 1]) g.cyl(.17 * k, .17 * k, .7 * k, c, { seg: 6, p: [x + e * .5 * k, y + (1.4 + e * .3) * k, z], r: [0, 0, 1.57] }).cyl(.17 * k, .17 * k, 1 * k, c, { seg: 6, p: [x + e * .8 * k, y + (1.8 + e * .3) * k, z], top: '#ff7aa8' }); }
    for (let i = 0; i < 4; i++) { const [x, y, z] = put(1.5 + R() * 4); palm(g, x, y, z, 1 + R() * .5, R, '#5fae4a', '#a5713f'); }
    for (let i = 0; i < 9; i++) { const [x, y, z] = put(.8 + R() * 14); rockD(g, x, y, z, .5 + R() * 1.1, R, '#a84a2e', '#e59a5f'); }
    if (R() < .65) { const [x, y, z] = put(6); g.cone(2.5, 2.7, '#e9dcc0', { seg: 6, p: [x, y + 1.3, z], top: '#d1495b' }).box(.1, 1.6, 1, '#ffb84d', { p: [x - s * 1.75, y + .7, z], r: [0, 0, s * .65], emit: -1 }); }
  },
  fjord(g, R, put, s) {
    for (let i = 0; i < 20; i++) { const [x, y, z] = put(2 + R() * 30); pine(g, x, y, z, 1 + R() * 1.1, R); }
    for (let i = 0; i < 8; i++) { const [x, y, z] = put(-.8 + R() * 3.5); g.ico(.8 + R() * 1.3, '#8fd6f5', { p: [x, y + .3, z], r: [R() * 3, R() * 3, 0], s: [1, 1.5, .9], top: '#f4fcff', gloss: 1 }); }
    for (let i = 0; i < 4; i++) { const [x, y, z] = put(15 + R() * 16); g.cone(5 + R() * 4, 11 + R() * 8, '#7f9ab5', { seg: 7, jit: 1.2, rng: R, p: [x, y + 4, z], top: '#ffffff' }); }
    { const [x, y, z] = put(6.5); g.box(3, 1.8, 2.6, '#7a4a30', { p: [x, y + 1, z] }); for (const e of [-1, 1]) g.box(2.5, .3, 3.2, '#f2f9ff', { p: [x + e * .9, y + 2.5, z], r: [0, 0, -e * .72] }); g.box(.1, .7, .7, '#ffc35c', { p: [x - s * 1.52, y + 1.1, z - .6], emit: -1.8 }).box(.1, .7, .7, '#ffc35c', { p: [x - s * 1.52, y + 1.1, z + .6], emit: -1.8 }); }
  },
  volcano(g, R, put, s) {
    for (let i = 0; i < 11; i++) { const [x, y, z] = put(.5 + R() * 8); for (let k = 0; k < 4; k++) { const h = 1 + R() * 4; g.cyl(.55, .6, h, '#2e272c', { seg: 6, p: [x + (R() - .5) * 2, y + h / 2 - .4, z + (R() - .5) * 2], top: '#57474d', gloss: .4 }); } }
    for (let i = 0; i < 4; i++) { const [x, y, z] = put(17 + R() * 14); g.cyl(1.5, 6 + R() * 3, 11 + R() * 7, '#2a2126', { seg: 9, jit: 1, rng: R, p: [x, y + 4, z], top: '#5a2a26' }); }
    for (let i = 0; i < 7; i++) { const [x, y, z] = put(1.5 + R() * 11); g.box(.35 + R() * .5, .16, 2 + R() * 4, '#ff5a1f', { p: [x, y + .14, z], r: [0, R() * 3, s * .1], emit: 1.7 }); }
    for (let i = 0; i < 6; i++) { const [x, y, z] = put(2 + R() * 8); g.cyl(.07, .2, 3, '#1d171b', { seg: 5, p: [x, y + 1.4, z], r: [(R() - .5) * .4, 0, (R() - .5) * .4] }).cyl(.04, .1, 1.5, '#1d171b', { seg: 4, p: [x + .4, y + 2.4, z], r: [0, 0, -.9] }); }
    for (let i = 0; i < 4; i++) { const [x, y, z] = put(1 + R() * 4); g.add(new THREE.OctahedronGeometry(.6 + R() * .5), '#ff7a2f', { p: [x, y + .5, z], s: [.6, 1.7, .6], r: [R() * .5, R(), R() * .5], emit: .9, gloss: 1 }); }
  },
  hell(g, R, put, s) {
    for (let i = 0; i < 18; i++) { const [x, y, z] = put(.3 + R() * 14), h = 2 + R() * 6; g.cone(.5 + R() * .7, h, '#1c0a10', { seg: 5, p: [x, y + h / 2 - .4, z], r: [(R() - .5) * .5, 0, s * (.1 + R() * .4)], top: '#7a1a1a', gloss: .6 }); }
    for (let i = 0; i < 12; i++) { const [x, y, z] = put(1 + R() * 13); g.box(.4 + R() * .7, .18, 3 + R() * 5, '#ff2a12', { p: [x, y + .15, z], r: [0, R() * 3, s * .1], emit: 1.9 }); }
    for (let i = 0; i < 2; i++) { const [x, y, z] = put(5 + R() * 3), k = 1.7 + R(); g.sph(1.2 * k, '#d8c9b0', { seg: 9, seg2: 7, p: [x, y + 1.1 * k, z] }).box(1 * k, .7 * k, 1.1 * k, '#cbb99c', { p: [x - s * .45 * k, y + .3 * k, z] }); for (const e of [-.42, .42]) g.sph(.3 * k, '#ff3b14', { seg: 6, seg2: 5, p: [x - s * 1.02 * k, y + 1.15 * k, z + e * k], emit: 2 }); }
    for (let i = 0; i < 4; i++) { const [x, y, z] = put(18 + R() * 13); g.cone(5 + R() * 3, 13 + R() * 9, '#1a080d', { seg: 6, jit: 1, rng: R, p: [x, y + 4, z], top: '#6a1414' }); }
  }
};
const pick2 = (R, a) => a[R() * a.length | 0];

const chunkCache = {};
function chunkGeo(bi, v) {
  const key = bi + '_' + v; if (chunkCache[key]) return chunkCache[key];
  const B = BIOMES[bi], R = seeded(bi * 97 + v * 31 + 5), g = new Geo(), cols = B.g.map(c => new THREE.Color(c));
  const O = [-2.2, -.7, .5, 1.8, 3.6, 6, 9.5, 14, 20, 27, 36, 48], nz = 14, c = new THREE.Color();
  for (const s of [-1, 1]) {
    const a = R() * 6, b = R() * 6, H = (o, p) => heightAt(o, p, B, s, a, b);
    const V = []; for (let j = 0; j <= nz; j++) { const p = j / nz * CHUNK, row = []; for (const o of O) row.push([s * (edgeAt(p) + o), H(o, p), -p]); V.push(row); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < O.length - 1; i++) {
      const A = V[j][i], Bv = V[j][i + 1], C = V[j + 1][i + 1], D = V[j + 1][i];
      for (const t of (i + j) % 2 ? [[A, Bv, C], [A, C, D]] : [[A, Bv, D], [Bv, C, D]]) {
        const y = (t[0][1] + t[1][1] + t[2][1]) / 3, st = Math.max(t[0][1], t[1][1], t[2][1]) - Math.min(t[0][1], t[1][1], t[2][1]);
        if (i < 2) c.copy(cols[0]); else if (B.terr) c.copy(cols[1 + (Math.abs(Math.round(y / 1.7)) % 3)]); else if (st > 3.4) c.copy(cols[3]).multiplyScalar(.85); else c.copy(cols[1]).lerp(cols[2], clamp(y / 8, 0, 1));
        c.multiplyScalar(.93 + R() * .14);
        s > 0 ? g.tri(t[0], t[1], t[2], c) : g.tri(t[0], t[2], t[1], c);
      }
    }
    const put = o => { const p = 1.5 + R() * (CHUNK - 3); return [s * (edgeAt(p) + o), H(o, p) - .1, -p, o]; };
    DECOR[B.k](g, R, put, s);
    for (const p of [8, 24, 40]) lantern(g, s * (edgeAt(p) + 1.5), H(1.5, p) - .1, -p, s, B.dark ? '#1d171b' : 0);
  }
  return chunkCache[key] = g.build();
}

/* ─── Bruit en texture (vagues, écume, nuages) ─── */
const noiseTex = (() => {
  const N = 256, h = new Float32Array(N * N), R = seeded(7), lat = {};
  const L = (o, x, y) => { const k = o * 1e6 + x * 1e3 + y; return lat[k] === undefined ? lat[k] = R() : lat[k]; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let v = 0, amp = .5;
    for (let o = 0; o < 4; o++) { const f = 8 << o, u = x / N * f, w = y / N * f, xi = u | 0, yi = w | 0, fx = smooth(0, 1, u - xi), fy = smooth(0, 1, w - yi), x1 = (xi + 1) % f, y1 = (yi + 1) % f; v += amp * lerp(lerp(L(o, xi, yi), L(o, x1, yi), fx), lerp(L(o, xi, y1), L(o, x1, y1), fx), fy); amp *= .5; }
    h[y * N + x] = v;
  }
  const C = 10, pt = []; for (let i = 0; i < C * C; i++) pt.push([R(), R()]);
  const d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, g = (a, b) => h[((b + N) % N) * N + (a + N) % N], u = x / N * C, w = y / N * C, xi = u | 0, yi = w | 0; let f1 = 9, f2 = 9;
    for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const q = pt[((yi + b + C) % C) * C + (xi + a + C) % C], D = Math.hypot(xi + a + q[0] - u, yi + b + q[1] - w); if (D < f1) { f2 = f1; f1 = D; } else if (D < f2) f2 = D; }
    d[i * 4] = h[i] / .94 * 255; d[i * 4 + 1] = clamp(128 + (g(x - 1, y) - g(x + 1, y)) * 1500, 0, 255); d[i * 4 + 2] = clamp(128 + (g(x, y - 1) - g(x, y + 1)) * 1500, 0, 255); d[i * 4 + 3] = clamp(1 - (f2 - f1) * 2.6, 0, 1) * 255;
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
})();

/* ─── Ciel ─── */
const SKY = {
  uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(0, .3, -1) }, uSunC: { value: new THREE.Color() },
  uStars: { value: 0 }, uAur: { value: 0 }, uHell: { value: 0 }, uMnt: { value: new THREE.Color() }, tN: { value: noiseTex }, uTime: U.uTime, uCloud: { value: .6 }, uMoon: { value: 0 }, uFlash: { value: 0 }
};
const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: SKY,
  vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `
  uniform vec3 uZen,uHor,uSunDir,uSunC,uMnt;uniform float uStars,uAur,uHell,uTime,uCloud,uMoon,uFlash;uniform sampler2D tN;varying vec3 vD;
  float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
  float mnt(float a,float s,float o){return texture2D(tN,vec2(a*s+o,.37+o)).r*.6+texture2D(tN,vec2(a*s*3.1+o,.71)).r*.25;}
  void main(){
    vec3 d=normalize(vD);float y=d.y+.2,az=atan(d.x,-d.z);
    vec3 c=mix(uHor,uZen,pow(clamp(y*1.7,0.,1.),.62));
    float sd=max(dot(d,normalize(uSunDir-vec3(0.,.2,0.))),0.);
    c+=uSunC*(pow(sd,9.)*.30+pow(sd,70.)*.55);
    float disc=smoothstep(.9982,.9988,sd);
    vec3 dc=mix(uSunC*7.,vec3(1.6,1.75,2.1)*(.75+.35*texture2D(tN,d.xy*3.).r),uMoon);
    c=mix(c,dc,disc);
    if(uStars>.01&&y>0.){vec2 q=vec2(az*70.,d.y*90.);vec2 id=floor(q);float h=hash(id);vec2 f=fract(q)-.5-(vec2(hash(id+3.),hash(id+7.))-.5)*.6;
      c+=uStars*step(.86,h)*smoothstep(.13,.0,length(f))*(1.2+sin(uTime*3.+h*90.)*.6)*vec3(.9,.95,1.2);}
    if(uAur>.01&&y>0.){float w=texture2D(tN,vec2(az*.35+uTime*.006,uTime*.01)).r;float b=smoothstep(.0,.05,y-.05-w*.14)*exp(-(y-.05-w*.14)*9.);
      c+=uAur*b*mix(vec3(.1,1.3,.7),vec3(.6,.25,1.3),clamp(y*2.6,0.,1.))*(.6+.6*texture2D(tN,vec2(az*2.3,uTime*.02)).r);}
    if(y>0.){vec2 cp=d.xz/(y+.13);float n=texture2D(tN,cp*.045+vec2(uTime*.0016,0.)).r*.65+texture2D(tN,cp*.12-vec2(uTime*.002,0.)).r*.35;
      float cl=smoothstep(.62-uCloud*.18,.86-uCloud*.1,n)*smoothstep(0.,.12,y);
      vec3 cc=mix(uHor*1.05+uSunC*(.1+pow(sd,5.)*.6),vec3(.3,.02,.01)+uSunC*.12,uHell);c=mix(c,cc,cl*.75);}
    float m2=mnt(az,.35,.1)*.17+.01,m1=mnt(az,.55,.45)*.13-.01;
    c=mix(c,mix(uMnt,uHor,.62),smoothstep(.004,-.004,y-m2));
    c=mix(c,mix(uMnt,uHor,.34),smoothstep(.004,-.004,y-m1));
    c=mix(c,uHor,smoothstep(.07,.0,y));
    c+=uFlash*vec3(.6,.7,1.);
    gl_FragColor=vec4(c,1.);
  }`
}));
sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);

/* ─── Eau ─── */
const WATER = {
  ...U, tN: { value: noiseTex }, tR: { value: null }, uRefl: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) },
  uDeep: { value: new THREE.Color() }, uShal: { value: new THREE.Color() }, uZen: SKY.uZen, uHor: SKY.uHor, uSunDir: SKY.uSunDir, uSunC: SKY.uSunC, uLit: { value: 1 },
  uFog: { value: new THREE.Vector2(45, 165) }, uFogC: { value: scene.fog.color }, uSpeed: { value: 0 }, uHell: SKY.uHell, uRain: { value: 0 }
};
const water = new THREE.Mesh((() => { const g = new THREE.PlaneGeometry(1, 1, 40, 110); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = .5 - p.getZ(i); p.setXYZ(i, p.getX(i) * 2 * (12 + 34 * Math.pow(t, 1)), 0, 34 - Math.pow(t, 1.55) * 220); } return g; })(), new THREE.ShaderMaterial({
  uniforms: WATER,
  vertexShader: BEND_PARS + BEND_FN + `uniform float uScroll;varying vec3 vW;varying float vD;
  void main(){vec3 w=(modelMatrix*vec4(position,1.)).xyz;float p=uScroll-w.z;
    w.y+=sin(p*.55+w.x*.32+uTime*1.5)*.08+sin(p*.23-w.x*.5+uTime*1.1)*.09-.05;
    vW=vec3(w.x,w.y,p);vec4 m=viewMatrix*vec4(w+bendOff(w),1.);vD=-m.z;gl_Position=projectionMatrix*m;}`,
  fragmentShader: `
  uniform sampler2D tN,tR;uniform vec2 uRes,uFog;uniform vec3 uDeep,uShal,uZen,uHor,uSunDir,uSunC,uFogC;uniform float uTime,uScroll,uRefl,uLit,uSpeed,uHell,uRain;
  varying vec3 vW;varying float vD;${EDGE_GLSL}
  void main(){
    vec2 p=vec2(vW.x,vW.z);
    vec4 a=texture2D(tN,p*vec2(.055,.034)+vec2(uTime*.011,uTime*.018)),b=texture2D(tN,p*vec2(.13,.09)-vec2(uTime*.021,-uTime*.03)),e=texture2D(tN,p*.31+vec2(0.,uTime*.05));
    vec2 n=(a.gb-.5)*1.+(b.gb-.5)*.6+(e.gb-.5)*(.22+uRain*1.4);
    float far=smoothstep(20.,120.,vD);
    vec3 N=normalize(vec3(n.x*(.5-.38*far),1.,n.y*(.5-.38*far)));
    vec3 wp=vec3(vW.x,vW.y,uScroll-vW.z);vec3 V=normalize(cameraPosition-wp);vec3 R=reflect(-V,N);R.y=abs(R.y);
    float fr=.04+.72*pow(1.-max(dot(N,V),0.),3.4);
    float d=edgeAt(vW.z)-abs(vW.x);
    float sh=smoothstep(6.5,-.2,d+a.r*2.-1.);
    vec3 col=mix(uDeep,uShal,clamp(sh*.8+a.r*.34-.06+vW.y*.5,0.,1.))*uLit;
    float ca=pow(texture2D(tN,p*vec2(.085,.06)+n*.05+vec2(uTime*.012,0.)).a,7.);
    float cb=pow(texture2D(tN,p*vec2(.085,.06)*1.27-n*.05-vec2(0.,uTime*.016)).a,7.);
    col+=min(ca,cb)*uShal*(1.1+sh)*uLit*(1.-far);
    vec3 rf=mix(uHor,uZen,pow(clamp(R.y*1.5,0.,1.),.6));
    if(uRefl>.5){vec2 uv=gl_FragCoord.xy/uRes+N.xz*vec2(.085,.05);vec4 t=texture2D(tR,uv);rf=mix(rf,t.rgb,clamp(t.a,0.,1.));fr=max(fr,.30*clamp(t.a,0.,1.));}
    col=mix(col,rf,clamp(fr,0.,.86));
    vec3 sd=normalize(uSunDir+vec3(0.,.04,0.));float sp=max(dot(R,sd),0.);
    float lo=1.-smoothstep(.3,.72,uSunDir.y)*.94;col+=uSunC*(pow(sp,300.)*3.2+pow(sp,34.)*.13)*lo;
    float gl=smoothstep(.86,1.,e.r*b.r*1.75)*pow(sp,10.);col+=uSunC*gl*1.4*lo;
    // écume des rives
    float f1=smoothstep(.55,-.1,d-(b.r-.5)*1.3);
    float f2=smoothstep(.72,.95,sin(d*2.6-uTime*1.7+a.r*7.)*.5+.5)*smoothstep(3.4,.4,d)*smoothstep(.36,.62,b.r);
    // filets de courant
    float st=smoothstep(.7,.92,texture2D(tN,vec2(vW.x*.11+a.g*.05,vW.z*.012-uTime*.015)).r)*smoothstep(.4,.7,e.r)*(.16+uSpeed*.5);
    vec3 fo=mix(vec3(1.),vec3(1.6,.5,.12),uHell)*(uLit*.75+.25);
    col=mix(col,fo,clamp(f1*.9+f2*.6+st,0.,.92));
    col=mix(col,uFogC,smoothstep(uFog.x,uFog.y,vD));
    gl_FragColor=vec4(col,1.);
  }`
}));
water.frustumCulled = false; water.renderOrder = 1; scene.add(water);

/* ─── Pluie et neige : calculées par la carte graphique. Rien d'autre ne flotte devant le joueur. ─── */
const AMB = { uTime: U.uTime, uScroll: U.uScroll, uAmt: { value: 0 }, uPx: { value: 1 } };
const ambient = new THREE.Points((() => { const n = 170, a = new Float32Array(n * 3), g = new THREE.BufferGeometry(); for (let i = 0; i < a.length; i++) a[i] = Math.random(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); return g; })(), new THREE.ShaderMaterial({
  uniforms: AMB, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: `uniform float uTime,uScroll,uPx;
  void main(){vec3 s=position;float ph=s.x*40.+s.y*17.;vec3 w=vec3((s.x-.5)*50.+sin(uTime*.8+ph)*2.,17.-mod(s.y*17.+uTime*3.2,17.),4.-mod(s.z*70.-uScroll,70.));
    vec4 m=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(.17*uPx/-m.z,1.,9.);}`,
  fragmentShader: 'uniform float uAmt;void main(){float a=smoothstep(.5,.05,length(gl_PointCoord-.5))*uAmt;gl_FragColor=vec4(.9)*a;}'
})); ambient.frustumCulled = false; ambient.renderOrder = 8; ambient.visible = false; scene.add(ambient);
const RAIN = { uTime: U.uTime, uAmt: { value: 0 }, uScroll: U.uScroll };
const rain = new THREE.Mesh((() => { const n = 380, p = [], q = []; for (let i = 0; i < n; i++) { const a = Math.random(), b = Math.random(), c = Math.random(); for (const v of [[-1, 0], [1, 0], [0, 1]]) { p.push(a, b, c); q.push(v[0], v[1]); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(q, 2)); return g; })(), new THREE.ShaderMaterial({
  uniforms: RAIN, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: 'attribute vec2 q;uniform float uTime,uScroll;void main(){vec3 s=position;vec3 w=vec3((s.x-.5)*44.,20.-mod(s.y*20.+uTime*34.,20.),18.-mod(s.z*60.-uScroll,60.));w.x+=q.x*.022;w.y+=q.y*1.5;w.z-=q.y*.3;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
  fragmentShader: 'uniform float uAmt;void main(){gl_FragColor=vec4(.8,.92,1.1,.26*uAmt);}'
})); rain.frustumCulled = false; rain.renderOrder = 9; rain.visible = false; scene.add(rain);

/* ─── Cycle jour / nuit ─── */
const DAY = [
  [0, '#0b1740', '#24457e', '#9db9ff', 1.15, .95], [5, '#0e1b48', '#31487f', '#9db9ff', 1.1, .95], [6.6, '#3a5ea8', '#ff9f7c', '#ffb07a', 2, 1.15],
  [8.5, '#1c74ea', '#a6dcff', '#fff0cf', 2.6, 1.5], [12, '#0b62ee', '#93d4ff', '#fff6df', 2.9, 1.6], [16, '#1670e6', '#ffdca4', '#ffe0a0', 2.8, 1.45],
  [18.4, '#3b4fa6', '#ff9350', '#ff9a4a', 2.5, 1.2], [19.6, '#2b2c74', '#e05a7c', '#ff6a50', 1.6, 1.05], [20.8, '#0e1a48', '#2c4684', '#9db9ff', 1.1, .95], [24, '#0b1740', '#24457e', '#9db9ff', 1.15, .95]
].map(k => ({ h: k[0], z: new THREE.Color(k[1]), o: new THREE.Color(k[2]), s: new THREE.Color(k[3]), i: k[4], a: k[5] }));

const World = {
  S: 0, hour: 16, bi: 0, flow: 6, chunks: [], next: 0, weather: { type: 'clear', t: 0, k: 0 }, flash: 0,
  pal: { deep: new THREE.Color(BIOMES[0].deep), shal: new THREE.Color(BIOMES[0].shal), tint: new THREE.Color(BIOMES[0].tint), ta: BIOMES[0].ta, hell: 0, aur: 0 }, bend: 0, bendT: 0,
  init() {
    for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(chunkGeo(0, i % 3), MAT); m.frustumCulled = false; m.receiveShadow = true; m.castShadow = true; m.userData.i = i - 1; scene.add(m); this.chunks.push(m); }
    this.next = 4;
  },
  reset(bi = 0) { this.setBiome(bi); this.chunks.forEach((m, k) => m.geometry = chunkGeo(bi, k % 3)); const B = BIOMES[bi], P = this.pal; P.deep.set(B.deep); P.shal.set(B.shal); P.tint.set(B.tint); P.ta = B.ta; P.hell = B.hell || 0; P.nt = B.nt || 0; P.aur = 0; this.weather = { type: 'clear', t: 0, k: 0 }; this.hour = 16; },
  setBiome(bi) { this.bi = bi; },
  // Construit le décor du monde suivant par petits bouts et libère ceux qui sont loin derrière
  prepare(bi) { for (const k in chunkCache) { const b = parseInt(k); if (b && b !== bi && Math.abs(b - this.bi) > 1) { chunkCache[k].dispose(); delete chunkCache[k]; } } if (!BIOMES[bi]) return; let v = 0; const go = () => { if (v < 3) { chunkGeo(bi, v++); setTimeout(go, 220); } }; setTimeout(go, 400); },
  setWeather(type, t = 40) { this.weather = { type, t, k: this.weather.k }; },
  update(dt, wdt) {
    this.S += this.flow * wdt; U.uTime.value += wdt; U.uScroll.value = this.S;
    for (const m of this.chunks) {
      let z = this.S - m.userData.i * CHUNK;
      if (z - CHUNK > 26) { m.userData.i = this.next++; m.geometry = chunkGeo(this.bi, m.userData.i % 3); z = this.S - m.userData.i * CHUNK; }
      m.position.z = z;
    }
    // Méandres
    this.bendT += wdt; this.bend = damp(this.bend, Math.sin(this.bendT * .17) * .0011 + Math.sin(this.bendT * .071 + 2) * .0009, .8, wdt); U.uBend.value.x = this.bend;
    // Heure : la nuit passe plus vite que le jour
    const w = BIOMES[this.bi].win, h = this.hour, inside = !w || (w[0] < w[1] ? h >= w[0] && h <= w[1] : h >= w[0] || h <= w[1]);
    if (!w) this.hour = (h + wdt * (h > 20.5 || h < 5 ? .085 : .05)) % 24; else if (!inside) this.hour = (h + wdt * .95) % 24; else if (Math.abs(h - w[1]) > .1) this.hour = (h + wdt * .02) % 24;
    this.light(dt, wdt);
  },
  light(dt, wdt) {
    const h = this.hour; let i = 0; while (DAY[i + 1].h < h) i++;
    const A = DAY[i], B = DAY[i + 1], t = smooth(A.h, B.h, h), P = this.pal, bio = BIOMES[this.bi], W = this.weather, k = 1 - Math.exp(-.7 * dt);
    P.deep.lerp(_c.set(bio.deep), k); P.shal.lerp(_c.set(bio.shal), k); P.tint.lerp(_c.set(bio.tint), k); P.ta = lerp(P.ta, bio.ta, k); P.hell = lerp(P.hell, bio.hell || 0, k); P.aur = lerp(P.aur, bio.aur || 0, k);
    const night = 1 - smooth(5, 6.8, h) * (1 - smooth(19, 20.6, h)); U.uNight.value = Math.max(night, P.hell, W.k * .6, P.nt = lerp(P.nt || 0, bio.nt || 0, k));
    if (W.t > 0) { W.t -= wdt; W.k = damp(W.k, W.t > 4 ? 1 : 0, .5, wdt); } else { W.k = damp(W.k, 0, 1, wdt); if (W.k < .02) W.type = 'clear'; }
    const rainy = W.type === 'rain' ? W.k : 0, mist = W.type === 'fog' ? W.k : 0;
    const bright = lerp(1 - night * .72, .42, P.hell);
    SKY.uZen.value.copy(A.z).lerp(B.z, t).lerp(_c.copy(P.tint).multiplyScalar(bright * (.5 - P.hell * .42)), P.ta * .4).lerp(_c.set('#3a4a5e').multiplyScalar(bright), rainy * .7).lerp(_c.set('#16040c'), P.hell * .94);
    SKY.uHor.value.copy(A.o).lerp(B.o, t).lerp(_c.copy(P.tint).multiplyScalar(bright * (1 - P.hell * .45)), P.ta * .8).lerp(_c.set('#7d93a6').multiplyScalar(bright), rainy * .65).lerp(_c.set('#b3240f'), P.hell * .94);
    const sc = SKY.uSunC.value.copy(A.s).lerp(B.s, t).lerp(_c.set('#ff4a22'), P.hell * .8).multiplyScalar((1 - night * .55) * (1 - rainy * .75) * (1 - mist * .5));
    const el = night > .5 ? .2 + .1 * Math.sin((h > 12 ? h - 24 : h) * .4) : .03 + .95 * Math.sin(clamp((h - 6) / 13.6, 0, 1) * Math.PI), az = night > .5 ? .2 : lerp(-.34, .28, clamp((h - 6) / 14, 0, 1));
    SKY.uSunDir.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)); SKY.uMoon.value = smooth(.45, .7, night) * (1 - P.hell);
    SKY.uStars.value = night * (1 - rainy) * (1 - P.hell * .8); SKY.uAur.value = P.aur * smooth(.3, 1, night) * 1.2 + P.aur * .12; SKY.uHell.value = P.hell; SKY.uCloud.value = .35 + rainy * 1.4 + P.hell * .6; SKY.uMnt.value.copy(P.deep).lerp(_c.set(bio.g[2]), .5).multiplyScalar(.25 + bright * .6);
    // Lumière principale : même teinte que le soleil, toujours assez haute pour bien éclairer
    const L = sun.position.copy(SKY.uSunDir.value); L.x += .75; L.y = Math.max(L.y, .3) + .62; L.z = L.z * .3 + .32; L.normalize().multiplyScalar(70); L.z -= 14; sun.target.position.set(0, 0, -14);
    sun.color.copy(A.s).lerp(B.s, t).lerp(_c.set('#ff5a34'), P.hell * .7); sun.intensity = lerp(A.i, B.i, t) * (1 - rainy * .5) * (1 - mist * .25) * (1 - P.hell * .35);
    hemi.color.copy(SKY.uZen.value).lerp(SKY.uHor.value, .55).lerp(_c.set('#ffffff'), .38); hemi.groundColor.copy(P.shal).multiplyScalar(.32 + bright * .4); hemi.intensity = lerp(A.a, B.a, t) * 1.25;
    U.uSunV.value.copy(L).sub(sun.target.position).normalize().transformDirection(camera.matrixWorldInverse); U.uSunCol.value.copy(sun.color).multiplyScalar(.45 * bright + .25); U.uRim.value.copy(SKY.uHor.value).lerp(_c.set('#a8d0ff'), .35).multiplyScalar(.75);
    // Éclairs
    if (rainy > .6 && Math.random() < wdt * .13) { this.flash = 1; if (typeof Sound !== 'undefined') Sound.play('thunder'); }
    this.flash = damp(this.flash, 0, 5, dt); SKY.uFlash.value = this.flash * .55; hemi.intensity += this.flash * 2.4;
    WATER.uDeep.value.copy(P.deep); WATER.uShal.value.copy(P.shal); WATER.uLit.value = .3 + bright * .75; WATER.uRain.value = rainy;
    const F = scene.fog; F.color.copy(SKY.uHor.value); const near = lerp(lerp(66, 34, rainy), 14, mist), farD = lerp(lerp(188, 145, rainy), 92, mist); F.near = near; F.far = farD; WATER.uFog.value.set(near, farD);
    AMB.uAmt.value = damp(AMB.uAmt.value, W.type === 'snow' ? .3 + W.k * .45 : bio.snow ? .3 : 0, .8, dt); ambient.visible = AMB.uAmt.value > .02;
    rain.visible = rainy > .02; RAIN.uAmt.value = rainy;
  }
};
