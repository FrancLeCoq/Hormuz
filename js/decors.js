/* ══════════════════════════════════════════════════════════════
   HORMUZ 3D — décors des mondes 4, 6, 7, 8 et 9 : marais, vallée
   des pharaons, lagon, grottes de cristal, cité des néons
   put(o) donne un point de la berge à la distance o de l'eau · s côté (-1 gauche, 1 droite)
   ══════════════════════════════════════════════════════════════ */
'use strict';

/* Arbre mort tordu, avec sa mousse qui pend */
function deadTree(g, x, y, z, k, R) {
  let px = x, py = y - .2, pz = z, a = R() * TAU, ln = .12;
  for (let i = 0; i < 5; i++) {
    const h = 1.15 * k, nx = px + Math.cos(a) * ln * k * (i + 1), nz = pz + Math.sin(a) * ln * k * (i + 1); a += (R() - .5) * 2.6;
    g.cyl(.24 * k * (1 - i * .15), .34 * k * (1 - i * .15), h * 1.12, '#4a3d34', { seg: 6, p: [(px + nx) / 2, py + h / 2, (pz + nz) / 2], r: [(nz - pz) / h, 0, -(nx - px) / h], top: '#6b5a4a' });
    px = nx; pz = nz; py += h;
    if (i > 1) for (let b = 0; b < 2; b++) { const q = R() * TAU, L = (1.1 + R() * .9) * k, bx = px + Math.cos(q) * L * .45, bz = pz + Math.sin(q) * L * .45; g.cone(.1 * k, L, '#4a3d34', { seg: 4, p: [bx, py + .2 * k, bz], r: [Math.sin(q) * 1.15, 0, -Math.cos(q) * 1.15] });
      const mx = px + Math.cos(q) * L * .6, mz = pz + Math.sin(q) * L * .6, w = .22 * k, d = (.7 + R() * .8) * k, c = '#7f9a4c', o = { sway: .07 }; g.tri([mx - w, py + .2 * k, mz], [mx + w, py + .2 * k, mz], [mx, py - d, mz], c, o).tri([mx + w, py + .2 * k, mz], [mx - w, py + .2 * k, mz], [mx, py - d, mz], c, o); }
  }
}
function mushroom(g, x, y, z, k, R, cap, dot, em) {
  g.cyl(.16 * k, .26 * k, 1.3 * k, '#e3dac4', { seg: 7, p: [x, y + .55 * k, z], r: [(R() - .5) * .25, 0, (R() - .5) * .25] }).dome(.82 * k, cap, { seg: 10, p: [x, y + 1.12 * k, z], s: [1, .75, 1], emit: em || 0 });
  for (let i = 0; i < 4; i++) { const a = i * 1.7 + R(); g.sph(.11 * k, dot, { seg: 5, seg2: 4, p: [x + Math.cos(a) * .5 * k, y + 1.55 * k, z + Math.sin(a) * .5 * k], emit: em ? 1 : 0 }); }
}
function crystal(g, x, y, z, h, w, c, R, em = .5) { g.add(new THREE.OctahedronGeometry(1), c, { p: [x, y + h * .32, z], s: [w, h * .62, w], r: [(R() - .5) * .7, R() * 3, (R() - .5) * .7], emit: em, gloss: 1, top: '#' + new THREE.Color(c).lerp(_c2.set('#ffffff'), .45).getHexString() }); }

Object.assign(DECOR, {
  /* Marais maudit : arbres morts, champignons géants, tombes, cabane de sorcière */
  swamp(g, R, put, s) {
    for (let i = 0; i < 9; i++) { const [x, y, z] = put(1.6 + R() * 9); deadTree(g, x, y, z, .95 + R() * .6, R); }
    for (let i = 0; i < 8; i++) { const [x, y, z] = put(12 + R() * 22); tree(g, x, y, z, 1.3 + R() * .8, R, ['#2c4a34', '#3f6040', '#567a48']); }
    for (let i = 0; i < 8; i++) { const [x, y, z] = put(.9 + R() * 6); const v = R() < .5; mushroom(g, x, y, z, .7 + R() * 1.2, R, v ? '#a03ae0' : '#e0502f', '#fff2c0', v ? .25 : 0); }
    for (let i = 0; i < 16; i++) { const [x, y, z] = put(-.5 + R() * 2); for (let k = 0; k < 3; k++) { const h = 1.3 + R(), dx = (R() - .5) * .7, dz = (R() - .5) * .7; g.cone(.05, h, '#6f8f3c', { seg: 4, p: [x + dx, y + h / 2, z + dz], sway: .05 }); if (k === 0) g.cyl(.09, .09, .42, '#6b3f22', { seg: 6, p: [x + dx, y + h, z + dz], sway: .05 }); } }
    for (let i = 0; i < 5; i++) { const [x, y, z] = put(2 + R() * 5), t = { r: [(R() - .5) * .3, s * -H2 + (R() - .5) * .6, (R() - .5) * .3] }; g.box(.85, 1, .24, '#8d93a6', { p: [x, y + .5, z], ...t, top: '#b9bfd0' }).cyl(.42, .42, .24, '#b9bfd0', { seg: 12, p: [x, y + 1, z], r: [H2, t.r[1], 0] }); }
    if (R() < .75) { const [x, y, z] = put(6); for (const a of [-1, 1]) for (const b of [-1, 1]) g.cyl(.12, .14, 3, '#4a3d34', { seg: 5, p: [x + a, y + 1, z + b] }); g.box(2.8, 1.9, 2.8, '#5d4636', { p: [x, y + 3.2, z], r: [0, 0, .06], top: '#7a5c44' }).cone(2.6, 3.4, '#3a2a55', { seg: 5, p: [x + .2, y + 5.6, z], r: [0, R(), -.14], top: '#7a4fb0' }).box(.1, .8, .8, '#9dff5a', { p: [x - s * 1.42, y + 3.3, z - .5], emit: 1.4 }).box(.1, .6, .5, '#9dff5a', { p: [x - s * 1.42, y + 3.4, z + .8], emit: 1.4 }); }
  },
  /* Vallée des pharaons : pyramides, obélisques, statues, temples à colonnes */
  egypt(g, R, put, s) {
    for (let i = 0; i < 2; i++) { const [x, y, z] = put(19 + R() * 12), k = 7 + R() * 5; for (let j = 0; j < 7; j++) g.cone(k * (1 - j * .125), k * .95 * (1 - j * .125), j % 2 ? '#e8bb6a' : '#dcab58', { seg: 4, p: [x, y - 1 + j * k * .062 + k * .4, z], r: [0, .78, 0], top: '#fff0b8' }); g.cone(k * .17, k * .17, '#ffd23f', { seg: 4, p: [x, y + k * .87, z], r: [0, .78, 0], emit: .5, gloss: 1 }); }
    for (let i = 0; i < 3; i++) { const [x, y, z] = put(2.2 + R() * 4), h = 4.5 + R() * 2.5; g.box(1.5, .5, 1.5, '#d9a75a', { p: [x, y + .2, z] }).cyl(.36, .62, h, '#f0c87e', { seg: 4, p: [x, y + h / 2 + .3, z], r: [0, .78, 0], top: '#ffe6ae' }).cone(.42, .7, '#ffd23f', { seg: 4, p: [x, y + h + .62, z], r: [0, .78, 0], emit: .4, gloss: 1 }); for (let j = 0; j < 4; j++) g.box(.06, .28, .3 - j % 2 * .12, '#1f8fd0', { p: [x - s * (.46 - j * .035), y + 1.2 + j * .75, z] }); }
    if (R() < .85) { // chacal gardien
      const [x, y, z] = put(6.4), k = 1.5, w = (a, b, c) => [x - s * c * k, y + b * k, z + s * a * k], o = { r: [0, -s * H2, 0] }, B = '#2b2636', D = '#ffd23f';
      g.box(1.5 * k, .6 * k, 3.6 * k, '#e0b066', { p: w(0, .2, 0), ...o, top: '#ffe0a0' }).box(.95 * k, .85 * k, 2.6 * k, B, { p: w(0, .95, -.2), ...o, top: '#4a4260' }).box(.32 * k, .3 * k, 1.1 * k, B, { p: w(-.3, .68, 1.35), ...o }).box(.32 * k, .3 * k, 1.1 * k, B, { p: w(.3, .68, 1.35), ...o }).cyl(.34 * k, .46 * k, 1.2 * k, B, { seg: 7, p: w(0, 1.75, .85), ...o }).box(.62 * k, .55 * k, .7 * k, B, { p: w(0, 2.45, .95), ...o }).box(.3 * k, .28 * k, .7 * k, B, { p: w(0, 2.35, 1.5), ...o }).cyl(.5 * k, .56 * k, .22 * k, D, { seg: 9, p: w(0, 1.5, .85), ...o, gloss: 1 });
      for (const e of [-1, 1]) g.cone(.16 * k, .85 * k, B, { seg: 4, p: w(e * .22, 3.05, .8), ...o, top: D }).box(.08 * k, .12 * k, .14 * k, D, { p: w(e * .33, 2.52, 1.12), ...o, emit: 1.2 });
    }
    { const [x0, y, z0] = put(9.5); for (let i = 0; i < 4; i++) { const z = z0 + (i - 1.5) * 2.4; g.cyl(.5, .58, 4, '#e8c38a', { seg: 9, p: [x0, y + 2, z], top: '#ffe2ae' }).cyl(.85, .45, .7, i % 2 ? '#2f9fb8' : '#d9533f', { seg: 9, p: [x0, y + 4.2, z] }).cyl(.6, .6, .3, '#2f9fb8', { seg: 9, p: [x0, y + .7, z] }); } g.box(1.8, .8, 9.4, '#e0b066', { p: [x0, y + 4.9, z0], top: '#ffe0a0' }); }
    for (let i = 0; i < 6; i++) { const [x, y, z] = put(1.6 + R() * 11); palm(g, x, y, z, .95 + R() * .5, R, '#5fae4a', '#a5713f'); }
    for (let i = 0; i < 7; i++) { const [x, y, z] = put(.8 + R() * 14); rockD(g, x, y, z, .4 + R() * .8, R, '#c99a56', '#f6d592'); }
    for (let i = 0; i < 3; i++) { const [x, y, z] = put(1 + R() * 3); g.sph(.42, '#c4623a', { seg: 9, seg2: 6, p: [x, y + .5, z], s: [1, 1.3, 1], top: '#f0a05a' }).cyl(.2, .3, .3, '#2f9fb8', { seg: 9, p: [x, y + 1.05, z] }); }
  },
  /* Lagon : coraux, palmiers, paillotes sur pilotis, épaves et phare */
  lagoon(g, R, put, s) {
    const C = ['#ff6fa8', '#ff8f4f', '#b07aff', '#ffd23f', '#ff5a6e', '#37d8c8'];
    for (let i = 0; i < 17; i++) { const [x, y, z] = put(-1.3 + R() * 3.4), c = pick2(R, C), k = .6 + R() * .7; if (R() < .6) for (let b = 0; b < 5; b++) { const a = b * 1.26 + R(), t = .25 + R() * .35, h = (.8 + R() * .8) * k; g.cyl(.09 * k, .16 * k, h, c, { seg: 5, p: [x + Math.cos(a) * t * h * .6, y + h * .5, z + Math.sin(a) * t * h * .6], r: [Math.sin(a) * t, 0, -Math.cos(a) * t], top: '#fff0f4' }).sph(.12 * k, '#fff0f4', { seg: 5, seg2: 4, p: [x + Math.cos(a) * t * h * 1.15, y + h, z + Math.sin(a) * t * h * 1.15] }); } else g.sph(.6 * k, c, { seg: 9, seg2: 6, jit: .12, rng: R, p: [x, y + .15, z], s: [1, .75, 1], top: '#fff0f4' }); }
    for (let i = 0; i < 8; i++) { const [x, y, z] = put(1.8 + R() * 9); palm(g, x, y, z, 1 + R() * .7, R); }
    for (let i = 0; i < 7; i++) { const [x, y, z] = put(10 + R() * 22); tree(g, x, y, z, 1.1 + R() * .8, R, ['#2fa35a', '#57c268', '#8fe07a']); }
    for (let i = 0; i < 10; i++) { const [x, y, z] = put(3 + R() * 9); g.ico(.5 + R() * .3, '#3fae58', { p: [x, y + .1, z], s: [1, .6, 1], top: '#9be86a', sway: .04 }).ico(.18, pick2(R, ['#ff6b8b', '#ffffff', '#ffd23f']), { p: [x + .2, y + .5, z + .1], sway: .05 }); }
    if (R() < .7) { const [x, y, z] = put(3); for (const a of [-1, 1]) for (const b of [-1, 1]) g.cyl(.09, .1, 2.4, '#8a6238', { seg: 5, p: [x + a * 1.1, y + .6, z + b * 1.1] }); g.box(3, .2, 3, '#b98a4c', { p: [x, y + 1.6, z] }).cyl(1.25, 1.25, 1.4, '#d9ab6a', { seg: 9, p: [x, y + 2.4, z] }).cone(2.3, 1.9, '#c89640', { seg: 10, p: [x, y + 4, z], top: '#ffe08a' }).box(.1, 1, .8, '#ffb84d', { p: [x - s * 1.24, y + 2.3, z], emit: -1.4 }); }
    if (R() < .5) { const [x, y, z] = put(12); g.cyl(1, 1.5, 3, '#ffffff', { seg: 12, p: [x, y + 1.5, z] }).cyl(.85, 1, 2.6, '#ff4d5e', { seg: 12, p: [x, y + 4.2, z] }).cyl(.72, .85, 2.6, '#ffffff', { seg: 12, p: [x, y + 6.8, z] }).cyl(.6, .6, 1.1, '#ffe08a', { seg: 10, p: [x, y + 8.6, z], emit: 1 }).cone(.95, 1.1, '#ff4d5e', { seg: 12, p: [x, y + 9.7, z] }); }
    else { const [x, y, z] = put(1.2); for (let i = 0; i < 6; i++) g.tor(1.35 - Math.abs(i - 2.5) * .16, .1, '#7a5236', { arc: PI, p: [x, y + .1, z + i * .85 - 2], r: [0, 0, s * .25] }); g.box(.2, .2, 5.4, '#6b4630', { p: [x, y, z] }).cyl(.1, .13, 3.6, '#6b4630', { seg: 6, p: [x, y + 1.6, z], r: [0, 0, s * .6] }); }
  },
  /* Grottes de cristal : gemmes géantes, stalagmites, champignons lumineux */
  crystal(g, R, put, s) {
    const C = ['#4fd8ff', '#a65cff', '#ff5cd0', '#5f7dff', '#4dffc8'];
    for (let i = 0; i < 12; i++) { const [x, y, z] = put(.8 + R() * 8), c = pick2(R, C), h = 1.6 + R() * 3; crystal(g, x, y, z, h, .35 + h * .09, c, R, .42); crystal(g, x + .6, y, z + .5, h * .55, .3, c, R, .42); crystal(g, x - .5, y, z + .3, h * .4, .26, c, R, .42); }
    for (let i = 0; i < 6; i++) { const [x, y, z] = put(11 + R() * 14); crystal(g, x, y, z, 8 + R() * 8, 1.2 + R(), pick2(R, C), R, .32); }
    for (let i = 0; i < 12; i++) { const [x, y, z] = put(1 + R() * 14), h = 1.5 + R() * 5; g.cone(.5 + h * .12, h, '#4a4482', { seg: 6, jit: .2, rng: R, p: [x, y + h / 2 - .3, z], top: '#9a90e8' }); }
    for (let i = 0; i < 7; i++) { const [x, y, z] = put(.7 + R() * 5); mushroom(g, x, y, z, .6 + R() * .9, R, '#28b8d8', '#e8ffff', .5); }
    for (let i = 0; i < 5; i++) { const [x, y, z] = put(20 + R() * 14); g.cone(5 + R() * 4, 14 + R() * 10, '#352f62', { seg: 6, jit: 1.2, rng: R, p: [x, y + 5, z], top: '#7a6cd8' }); }
  },
  /* Cité des néons : tours éclairées, enseignes, quais */
  neon(g, R, put, s) {
    const C = ['#22e6ff', '#ff3fc0', '#ffd23f', '#7a5cff', '#3dff9e', '#ff6a3a'];
    const tower = (o, w, h, n) => {
      const [x, y, z] = put(o), c = pick2(R, C), c2 = pick2(R, C), f = x - s * (w / 2 + .05); g.box(w, h, w, '#2c3450', { p: [x, y + h / 2 - .5, z], top: '#4a5580' }).box(w * .6, 1.2, w * .6, '#3a4468', { p: [x, y + h, z] }).cyl(.05, .08, 2.4, '#8a94b8', { seg: 4, p: [x, y + h + 1.6, z] }).sph(.16, '#ff3b3b', { seg: 5, seg2: 4, p: [x, y + h + 2.9, z], emit: 2 });
      for (let i = 0; i < n; i++) { const yy = y + 1.6 + i * (h - 2.4) / n; g.box(.08, .5, w * .78, i % 3 === 1 ? c2 : '#ffe6a8', { p: [f, yy, z], emit: i % 3 === 1 ? 1 : .75 }); if (R() < .5) g.box(w * .78, .5, .08, '#ffe6a8', { p: [x, yy, z + w / 2 + .05], emit: .75 }); }
      g.box(.12, h - 1, .12, c, { p: [f, y + h / 2, z + w * .46], emit: 1.7 }).box(.12, h - 1, .12, c, { p: [f, y + h / 2, z - w * .46], emit: 1.7 }); };
    for (let i = 0; i < 6; i++) tower(7 + R() * 6, 2.6 + R() * 1.6, 6 + R() * 8, 4); for (let i = 0; i < 7; i++) tower(18 + R() * 16, 4 + R() * 3, 16 + R() * 18, 6);
    for (let i = 0; i < 4; i++) { // enseignes sur pied, tournées vers le fleuve
      const [x, y, z] = put(2 + R() * 2.4), c = C[i % 6], k = i % 4, o = { emit: 1.8 }; g.cyl(.09, .12, 4, '#5a648a', { seg: 5, p: [x, y + 2, z] }).box(.16, 2.3, 2.6, '#1a2038', { p: [x, y + 4.6, z] }); const f = x - s * .14;
      if (k === 0) g.tor(.75, .1, c, { p: [f, y + 4.6, z], r: [0, H2, 0], ...o }).tor(.38, .08, '#ffffff', { p: [f, y + 4.6, z], r: [0, H2, 0], ...o }); else if (k === 1) for (let j = 0; j < 3; j++) g.box(.1, .16, 1.5 - j * .4, c, { p: [f, y + 4 + j * .55, z], ...o }); else if (k === 2) g.tor(.8, .1, c, { seg: 3, p: [f, y + 4.5, z], r: [0, H2, 0], ...o }); else for (const e of [-.5, 0, .5]) g.box(.1, .2, 1, c, { p: [f, y + 4.6, z + e], r: [.8, 0, 0], ...o });
    }
    for (let i = 0; i < 4; i++) { const [x, y, z] = put(1.6 + R() * 3); g.cyl(.1, .14, 3.4, '#ff3fc0', { seg: 6, p: [x, y + 1.7, z], emit: .9 }); for (let j = 0; j < 6; j++) { const a = j / 6 * TAU; g.box(1.5, .07, .22, '#3dff9e', { p: [x + Math.cos(a) * .68, y + 3.3, z - Math.sin(a) * .68], r: [0, a, -.42], emit: 1.1 }); } }
    for (let p = 2; p < CHUNK; p += 6) g.box(.5, 1.1, 5.6, '#59638a', { p: [s * (edgeAt(p + 1) + .5), .35, -p - 1], top: '#8a96c0' }).box(.1, .14, 5, p % 12 < 6 ? '#22e6ff' : '#ff3fc0', { p: [s * (edgeAt(p + 1) + .22), .62, -p - 1], emit: 1.5 });
    for (let i = 0; i < 8; i++) { const [x, y, z] = put(1.4 + R() * 5); g.box(1 + R(), .8 + R() * .8, 1 + R(), pick2(R, ['#5a4a8a', '#3a6a9a', '#8a4a6a']), { p: [x, y + .4, z], r: [0, R(), 0], top: '#a0a8d0' }); }
  }
});
