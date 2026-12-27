/* ══════════════════════════════════════════════════════════════
   HORMUZ 3D — les 9 boss et leurs attaques : cercles au sol (marks),
   couloirs (lanes), rayons lumineux (Beams)
   Règle d'équité : toute attaque s'annonce, et laisse toujours une issue.
   ══════════════════════════════════════════════════════════════ */
'use strict';

/* ─── Rayons : lasers, arcs, langue, fil d'araignée (un seul objet) ─── */
const Beams = {
  N: 60, n: 0,
  init() { const m = this.m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1, 1, 1, 16), patch(new THREE.MeshBasicMaterial({ transparent: true, opacity: .88, depthWrite: false }), false), this.N); m.frustumCulled = false; m.count = 0; m.renderOrder = 6; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, _c.set('#fff')); m.instanceColor.setUsage(THREE.DynamicDrawUsage); scene.add(m); },
  add(x, y, z, sx, sy, sz, col, k = 2, ry = 0, rz = 0) { if (this.n >= this.N) return; _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, ry, rz)), _s.set(sx, sy, sz)); this.m.setMatrixAt(this.n, _m); this.m.setColorAt(this.n++, _c.set(col).multiplyScalar(k)); },
  // Arc électrique brisé entre deux points de même profondeur
  arc(x0, x1, y, z, col, w = .14) { const n = 5; let a = x0, h = y; for (let i = 1; i <= n; i++) { const b = lerp(x0, x1, i / n), q = i === n ? y : y + rnd(-.55, .55), L = Math.hypot(b - a, q - h); this.add((a + b) / 2, (h + q) / 2, z, L, w, w, col, 3.4, 0, Math.atan2(q - h, b - a)); a = b; h = q; } },
  begin() { this.n = 0; }, end() { this.m.count = this.n; this.m.instanceMatrix.needsUpdate = this.m.instanceColor.needsUpdate = true; }
};

/* ─── Cercles au sol : m.f = point de départ du projectile, k = éclair ou météore ─── */
function mortar(x, z, r = 2.4, t = 1.15, o = {}) { marks.push({ x: clamp(x, -LIMX, LIMX), z: clamp(z, ZMIN - 14, ZMAX + 4), r, t, m: t, c: '#ff3b2f', ...o }); }
function updMarks(dt) {
  for (let i = marks.length - 1; i >= 0; i--) {
    const m = marks[i]; m.t -= dt; const p = 1 - clamp(m.t / m.m, 0, 1);
    if (m.t > 0) { if (m.f) Parts.emit(lerp(m.f[0], m.x, p), 1.6 + Math.sin(p * PI) * 6, lerp(m.f[1], m.z, p), 0, 0, 0, .28, .95, m.c, 2.2); else if (m.k === 'meteor' && p > .45) { const q = (1 - p) / .55; Parts.emit(m.x + q * 7, 1 + q * 26, m.z - q * 10, 0, 0, 0, .3, 1.7, '#ffb03a', 2.8); } continue; }
    marks.splice(i, 1); if (m.k === 'bolt') { bolts.push({ x: m.x, z: m.z, l: .16 }); World.flash = .25; Parts.burst(m.x, .6, m.z, 14, { c: ['#bfeaff', '#ffffff'], v: 11, l: .4, s: .45, add: 1, g: 6 }); Sound.play('zap'); } else if (m.c === '#ff4fb0') { Parts.burst(m.x, .5, m.z, 18, { c: ['#7dff4a', '#b8ff7a', '#e8ffd0'], v: 8, up: 1.5, l: .6, s: .6, add: 1, g: 10 }); Sound.play('splash'); } else { Parts.boom(m.x, .5, m.z, .5); Sound.play('boom'); }
    Parts.splash(m.x, m.z, 1); shake(.28); if (S.running && Math.hypot(boat.x - m.x, boat.z - m.z) < m.r + .3) hitBoat();
  }
  for (let i = bolts.length - 1; i >= 0; i--) if ((bolts[i].l -= dt) <= 0) bolts.splice(i, 1);
}

/* ─── Couloirs : t = annonce (hachures), d = durée active, vx = balayage ─── */
function lane(x, w, t, d, o = {}) { lanes.push({ x, w, t, m: t, d, D: d, vx: 0, z0: -70, z1: 14, c: '#ff3b2f', k: 'laser', ...o }); }
function updLanes(dt) {
  for (let i = lanes.length - 1; i >= 0; i--) {
    const l = lanes[i]; if (l.t > 0) { l.t -= dt; if (l.t <= 0 && l.d > 0) { Sound.play(l.k === 'fire' ? 'fire' : l.k === 'tongue' ? 'steal' : 'laser'); shake(.3); } continue; }
    l.d -= dt; if (l.d <= 0) { lanes.splice(i, 1); continue; } l.x += l.vx * dt;
    if (l.k === 'fire') for (let q = 0; q < 2; q++) Parts.emit(l.x + rnd(-l.w, l.w) * .8, rnd(.3, 1.4), rnd(-46, 3), rnd(-1, 1), rnd(3, 7), rnd(0, 6), .5, rnd(1.1, 2), pick(['#ff5a1f', '#ff9a2f', '#ffd45a']), 2.4, -2); else if (l.k === 'laser') Parts.emit(l.x + rnd(-l.w, l.w), .3, rnd(-24, 8), rnd(-5, 5), rnd(3, 7), 0, .3, .4, l.c, 3, 10);
    if (S.running && Math.abs(boat.x - l.x) < l.w + .55 && boat.z > l.z0 && boat.z < l.z1) hitBoat();
  }
}
// Cinq couloirs parallèles : on en allume plusieurs, deux voisins restent toujours libres
const LX = [-6.4, -3.2, 0, 3.2, 6.4];
function lanes5(n) { const s = rnd(4) | 0; return LX.filter((x, i) => i !== s && i !== s + 1).sort(() => Math.random() - .5).slice(0, n); }

/* ─── Fiches et comportements des boss ───
   hp résistance · z distance de combat · r/lz gabarit · act(n) lance l'attaque n et renvoie le délai avant la suivante */
const BOSS = {
  galleon: { hp: 110, z: -34, r: 3, lz: 4,
    upd(b, dt, u, m) { b.vx = Math.cos(b.t * .55) * 3; b.x = Math.sin(b.t * .55) * 5; m.rotation.z = Math.sin(b.t * 1.3) * .05; b.ang = b.vx * .06; b.y = Math.sin(b.t * 1.7) * .15; },
    act(b, n) { n %= 3; const f = [b.x, b.z + 4]; if (n === 0) { for (let i = -2; i < 3; i++) enemyShot(b.x, b.z + 7, 18, { a: i * .15, k: 1.5, r: .62 }); Sound.play('boom'); } else if (n === 1) { mortar(boat.x, boat.z, 2.4, 1.2, { f }); mortar(boat.x + rnd(3, 5), boat.z + rnd(-3, 3), 2.4, 1.25, { f }); mortar(boat.x - rnd(3, 5), boat.z + rnd(-3, 3), 2.4, 1.3, { f }); Sound.play('boom'); } else for (let i = -1; i < 2; i++) add('barrel', b.x + i * 3.4, b.z + 6, { vz: rnd(-3, 2), vx: i * .6 }); return [2.5, 2.7, 3][n]; } },

  /* Baron Goupil en hors-bord : rapide, sournois, et il s'enfuit à la fin */
  foxboat: { hp: 135, z: -28, r: 2.1, lz: 2.6, flee: 1,
    upd(b, dt, u, m) { if (b.st === 'fight') { b.x = damp(b.x, Math.sin(b.t * 1.15) * 5.9, 5, dt); b.vx = Math.cos(b.t * 1.15) * 6.8; b.z = b.hz + Math.sin(b.t * .8) * 3; b.ang = b.vx * .06; } m.rotation.z = -b.vx * .03; u.f.position.y = Math.abs(Math.sin(b.t * 7)) * .12; if (Math.random() < dt * 26) Parts.emit(b.x + rnd(-1.4, 1.4), .4, b.z - 4.5, rnd(-2, 2), rnd(2, 5), -rnd(2, 8), .5, .7, '#ffffff', 0, 12, 0, .8); volley(b, dt, () => { enemyShot(b.x - 1.2, b.z + 3, 21); enemyShot(b.x + 1.2, b.z + 3, 21); }); },
    act(b, n) { n %= 4; if (n === 0) b.vq = [0, .32, .64]; else if (n === 1) for (let i = -1; i < 2; i++) add('mine', clamp(b.x + i * 4, -LIMX, LIMX), b.z + 3, { still: 1, vz: -2 }); else if (n === 2) { if (convoy.length > 1 && !E.some(e => e.t === 'fox')) Spawn.sneak(); else for (let i = -2; i < 3; i++) enemyShot(b.x, b.z + 3, 17, { a: i * .19 }); } else { charge(b, 1.05, 2.5); return 1.6; } return [2.3, 2.4, 2.6][n]; } },

  /* Roi Crapaud : saute sur le joueur, tire la langue, appelle sa cour */
  toadking: { hp: 200, z: -31, r: 2.6, lz: .4,
    upd(b, dt, u, m) {
      const S0 = m.userData.bs; u.th.scale.setScalar(1 + Math.max(0, Math.sin(b.t * 5)) * .25);
      if (b.st === 'fight') { b.x = damp(b.x, b.tg ?? Math.sin(b.t * .6) * 4.6, 2.4, dt); b.z = damp(b.z, b.hz, 3, dt); b.y = Math.abs(Math.sin(b.t * 2.4)) * .5; m.scale.set(S0 * (1 + .04 * Math.sin(b.t * 4.8)), S0 * (1 - .05 * Math.sin(b.t * 4.8)), S0); if (b.tg !== undefined && (b.tt -= dt) <= 0) b.tg = undefined; }
      else if (b.st === 'jump') { b.jt += dt; const T = b.back ? 1.15 : 1.5, t = Math.min(1, b.jt / T); if (!b.back && t < .4) { b.x1 = damp(b.x1, boat.x, 5, dt); b.z1 = boat.z - 1; } b.x = lerp(b.x0, b.x1, t); b.z = lerp(b.z0, b.z1, t); b.y = Math.sin(t * PI) * 13; m.rotation.x = -Math.cos(t * PI) * .35; m.scale.set(S0, S0 * 1.15, S0); if (t >= 1) { m.rotation.x = 0; b.y = 0; b.st = b.back ? 'fight' : 'land'; b.jt = 0; shake(b.back ? .4 : 1); Sound.play('bigboom'); Parts.splash(b.x, b.z, 4); Decals2.push({ t: DEC.ring, x: b.x, z: b.z, r: 3, vr: 22, a: 1, c: '#d8f07a', k: 2, l: .5, m: .5 }); if (!b.back && S.running && Math.hypot(boat.x - b.x, boat.z - b.z) < 4.4) hitBoat(); } }
      else if (b.st === 'land') { b.jt += dt; m.scale.set(S0 * 1.12, S0 * .82, S0 * 1.1); if (b.jt > .9) this.leap(b, 1); }
      b.hi = b.y > 2.4; },
    leap(b, back) { b.st = 'jump'; b.back = back; b.jt = 0; b.x0 = b.x; b.z0 = b.z; b.x1 = back ? rnd(-4, 4) : boat.x; b.z1 = back ? b.hz : boat.z - 1; Sound.play('croak'); Sound.play('dash'); Parts.splash(b.x, b.z, 2.5); },
    act(b, n) { n %= 4; if (n === 0 || n === 3) { this.leap(b, 0); return 1.7; } if (n === 1) { b.tg = boat.x; b.tt = 1.9; lane(boat.x, .95, 1.05, .5, { k: 'tongue', c: '#ff6fa8', b }); return 2.5; } for (let i = -1; i < 2; i++) enemyShot(b.x, b.z + 3, 17, { a: i * .24, k: 1.4, r: .6 }); if (E.filter(e => e.t === 'toad').length < 2) for (const s of [-1, 1]) add('toad', clamp(b.x + s * 4.5, -LIMX, LIMX), b.z + 2); return 3; } },

  kraken: { hp: 230, z: -31, r: 3.4, lz: 0, rise: 1,
    upd(b, dt, u, m) { b.x = Math.sin(b.t * .4) * 3.6; if (b.st === 'fight') b.z = b.hz + Math.sin(b.t * .8) * 1.5; u.T.forEach((t, i) => { t.rotation.z = Math.sin(b.t * 2 + i) * .22; t.rotation.x = Math.sin(b.t * 1.6 + i * 2) * .16; }); const s = 1 + Math.sin(b.t * 2.6) * .03; m.scale.set(s, 1 / s, s); volley(b, dt, () => add('tentacle', boat.x + boat.vx * .12, boat.z - rnd(0, 1.5), { up: 0, hold: 1.85 })); },   // une seule tentacule dressée à la fois : il reste toujours une issue
    act(b, n) { n %= 3; if (n === 0) b.vq = [0, .8, 1.6]; else if (n === 1) for (let i = -1; i < 2; i++) enemyShot(b.x, b.z + 3, 16, { a: i * .2, k: 1.7, r: .7 }); else { const gap = rnd(4) | 0; for (let i = 0; i < 4; i++) if (i !== gap) add('tentacle', -6.6 + i * 4.4, boat.z - 2, { up: 0, hold: 2.3 }); } return [4.4, 2.6, 3.8][n]; } },

  /* Hydre du Nil : trois têtes de cobra ; elle en perd une à 66 % puis à 33 % */
  hydra: { hp: 300, z: -30, r: 1.45, lz: 0, rise: 1,
    init(b, u) { b.H = u.H.map((h, i) => ({ i, x: (i - 1) * 5.2, y: 3, z: b.hz, bx: (i - 1) * 5.2, st: 0, t: 0, on: true })); u.H.forEach(h => { h.visible = true; }); },
    upd(b, dt, u) {
      const left = b.hp > b.max * .66 ? 3 : b.hp > b.max * .33 ? 2 : 1, alive = b.H.filter(h => h.on);
      if (alive.length > left && !b.dead) { const h = alive[[1, 0, 0][3 - alive.length] || 0]; h.on = false; u.H[h.i].visible = false; Parts.boom(h.x, h.y, h.z, 2); Sound.play('bigboom'); shake(.8); Parts.burst(h.x, h.y, h.z, 24, { c: ['#4fd8c8', '#ffd23f'], v: 13, l: 1, s: .7 }); G.slowmo = .4; }
      if (left === 1) for (const h of b.H) if (h.on) h.bx = damp(h.bx, 0, 1, dt);
      let ax = 0, bd = 99; b.segs = []; const base = lerp(-7, 0, clamp(1 + (b.dy || 0) / 9, 0, 1));
      for (const h of b.H) {
        const g = u.H[h.i], G2 = g.userData; h.t += dt; if (!h.on) continue; const ix = h.bx + Math.sin(b.t * 1.1 + h.i * 2.1) * 1.5, iy = 3.9 + Math.sin(b.t * 1.7 + h.i) * .5, iz = b.hz + Math.sin(b.t * .9 + h.i * 1.4) * 1.6;
        if (h.st === 0) { h.x = damp(h.x, ix, 4, dt); h.y = damp(h.y, iy, 4, dt); h.z = damp(h.z, iz, 4, dt); }
        else if (h.st === 1) { h.x = damp(h.x, h.lx, 7, dt); h.y = damp(h.y, 5, 6, dt); h.z = damp(h.z, b.hz - 3, 6, dt); if (h.t > .95) { h.st = 2; h.t = 0; Sound.play('near'); } }
        else if (h.st === 2) { const k = Math.min(1, h.t / .3); h.z = lerp(b.hz - 3, boat.z + 2, k * k); h.y = lerp(5, .95, k); if (k >= 1) { if (!h.s) { h.s = 1; Parts.splash(h.x, h.z, 2.2); Sound.play('splash'); shake(.5); } if (h.t > .55) { h.st = 3; h.t = 0; h.s = 0; } } }
        else { const k = Math.min(1, h.t / .7); h.z = damp(h.z, iz, 5, dt); h.y = damp(h.y, iy, 5, dt); if (k >= 1) h.st = 0; }
        const y = h.y + base; G2.h.position.set(h.x, y, h.z); G2.h.rotation.set(h.st === 2 ? .1 : .25 + Math.sin(b.t * 2 + h.i) * .08, clamp((boat.x - h.x) * .03, -.4, .4), 0); G2.N.forEach((n, j) => { const t = (j + 1) / 8.6, q = 1 - t; n.position.set(lerp(h.x, h.bx * .6, t) + Math.sin(t * PI) * Math.sin(b.t * 1.4 + h.i) * .7, base + lerp(h.y - .5, -1.4, t * t) + Math.sin(t * PI) * 1.2, lerp(h.z - 1.1, b.hz - 1.8, t)); n.scale.setScalar(.85 + t * .55); });
        b.segs.push([h.x, h.z]); if (h.y > 2.6) b.segs[b.segs.length - 1].hi = 1; const d = Math.abs(h.x - boat.x); if (d < bd) { bd = d; ax = h.x; }
      }
      b.ax = ax; b.x = ax; b.z = b.hz; volley(b, dt, i => { const L = b.H.filter(h => h.on && h.st === 0); if (!L.length) return; const h = L.sort((p, q) => Math.abs(p.x - boat.x) - Math.abs(q.x - boat.x))[0]; h.st = 1; h.t = 0; h.lx = clamp(boat.x, -6.6, 6.6); lane(h.lx, 1.35, .98, 0, { c: '#ff3b1f' }); }); },
    act(b, n) { const L = b.H.filter(h => h.on); n %= 4; if (n === 0) { b.vq = [0, .95, 1.9].slice(0, 4 - (L.length === 3 ? 0 : 1)); return 4.2; } if (n === 1) { L.forEach((h, i) => mortar(i ? boat.x + pick([-1, 1]) * rnd(3.4, 6) : boat.x, boat.z - i, 2.2, 1.25 + i * .15, { c: '#ff4fb0', f: [h.x, h.z] })); return 2.4; } if (n === 2) { for (const h of L) for (const s of L.length < 3 ? [-.12, .12] : [0]) enemyShot(h.x, h.z + 2, 18, { a: s, k: 1.3, r: .55 }); return 2.3; } const T = lanes5(L.length).sort((p, q) => p - q); L.forEach((h, i) => { h.st = 1; h.t = 0; h.lx = T[i]; lane(T[i], 1.35, .98, 0, { c: '#ff3b1f' }); }); return 3.4; } },

  crocboss: { hp: 340, z: -34, r: 2.1, lz: 5,
    upd(b, dt, u) { u.tail.rotation.y = Math.sin(b.t * 4) * .4; const O = b.st === 'charge' ? .75 : .14 + Math.max(0, Math.sin(b.t * 2.2)) * .22; u.up.rotation.x = damp(u.up.rotation.x, -O, 8, dt); u.dn.rotation.x = -u.up.rotation.x * .4; if (b.st === 'fight') { b.vx = clamp(boat.x - b.x, -1, 1) * 3.6; b.x = clamp(b.x + b.vx * dt, -6.4, 6.4); b.ang = b.vx * .05; b.z = b.hz + Math.sin(b.t) * 1.5; } },
    act(b, n) { n %= 3; if (n === 0) { charge(b, 1.15, 2.9); return 1.8; } if (n === 1) { for (let i = -1; i < 2; i++) enemyShot(b.x, b.z + 6, 19, { a: i * .17, k: 1.4, r: .6 }); if (E.filter(e => e.t === 'croco').length < 2) add('croco', clamp(b.x + pick([-5, 5]), -LIMX, LIMX), b.z - 8, { vz: 3 }); return 2; } for (let i = 0; i < 3; i++) mortar(boat.x + (i - 1) * 4.6, boat.z - i % 2 * 2, 2, 1.2 + i * .2, { f: [b.x, b.z + 5] }); return 2.6; } },

  /* Colosse de cristal : des éclats tournants parent les tirs ; poings et rayons */
  colossus: { hp: 390, z: -33, r: 3.2, lz: 0, rise: 1,
    upd(b, dt, u, m) {
      b.x = Math.sin(b.t * .5) * 3.4; b.ang = Math.sin(b.t * .7) * .12; m.rotation.z = Math.sin(b.t * .9) * .03; b.cast = Math.max(0, (b.cast || 0) - dt);
      u.O.forEach((o, i) => { const a = b.t * 1.25 + i / 5 * TAU, R = 5.2; o.position.set(Math.cos(a) * R, 2.4 + Math.sin(b.t * 2 + i) * .4, Math.sin(a) * R * .75); o.rotation.y = b.t * 2; });
      b.F = b.F || [{ s: -1 }, { s: 1 }]; for (const f of b.F) { const g = f.s < 0 ? u.f1 : u.f2, rx = f.s * 4.3, ry = 2.2 + Math.sin(b.t * 1.8 + f.s) * .4, rz = 1.6; if (f.t > 0) { f.t -= dt; const p = 1 - clamp(f.t / f.m, 0, 1), up = p < .75 ? smooth(0, .75, p) : 1, dn = clamp((p - .82) / .18, 0, 1), tx = f.x - b.x, tz = f.z - b.z; g.position.set(lerp(rx, tx, up), lerp(ry, 10, up) * (1 - dn) + .6 * dn, lerp(rz, tz, up)); f.h = .45; } else if (f.h > 0) f.h -= dt; else { g.position.x = damp(g.position.x, rx, 5, dt); g.position.y = damp(g.position.y, ry, 5, dt); g.position.z = damp(g.position.z, rz, 5, dt); } }
      volley(b, dt, i => { if (b.vk === 'fist') { const f = b.F[b.fn = (b.fn || 0) ^ 1]; f.m = f.t = 1.25; f.x = clamp(boat.x, -LIMX, LIMX); f.z = boat.z; mortar(f.x, f.z, 2.9, 1.25, { c: '#ff5cd0' }); } else for (const x of lanes5(3)) lane(x, 1.5, 1.05, .6, { c: '#ff5cd0' }); }); },
    block(b, x, z) { return b.m.userData.O.some(o => Math.hypot(b.x + o.position.x - x, b.z + o.position.z - z) < .95); },
    act(b, n) { n %= 4; if (n === 0) { b.vk = 'fist'; b.vq = [0, .85, 1.7]; return 3.6; } if (n === 1) { b.vk = 'ray'; b.vq = [0, 1.75]; return 4.4; } if (n === 2) { for (let i = -2; i < 3; i++) enemyShot(b.x, b.z + 3, 18, { a: i * .17, k: 1.4, r: .6 }); return 2.2; } mortar(boat.x, boat.z, 2, 1.2, { c: '#ff5cd0', k: 'meteor' }); for (let i = 0; i < 5; i++) mortar(rnd(-7.4, 7.4), boat.z + rnd(-7, 2), 2, 1.3 + i * .16, { c: '#ff5cd0', k: 'meteor' }); return 3.2; } },

  /* Méca-Goupil : le baron revient dans une machine de guerre */
  mecha: { hp: 450, z: -34, r: 3, lz: 0,
    upd(b, dt, u, m) { b.vx = Math.cos(b.t * .7) * 3.4; b.x = Math.sin(b.t * .7) * 4.8; b.y = .5 + Math.sin(b.t * 2.2) * .25; m.rotation.z = -b.vx * .025; b.ang = b.vx * .04; u.a1.rotation.x = Math.sin(b.t * 2) * .12 - (b.vq ? .7 : 0); u.a2.rotation.x = -Math.sin(b.t * 2) * .12 - (b.vq ? .7 : 0); u.c.position.y = Math.abs(Math.sin(b.t * 6)) * .1; if (Math.random() < dt * 20) Parts.emit(b.x + rnd(-3, 3), .3, b.z + rnd(-2, 2), rnd(-3, 3), 1, 0, .5, .9, '#ff7ae0', 1.2); if (!b.p2 && b.hp < b.max * .5) { b.p2 = 1; Sound.play('laugh'); Sound.play('alarm'); shake(.6); Parts.boom(b.x, 4, b.z, 2); } volley(b, dt, i => { mortar(boat.x + boat.vx * .3, boat.z, 2, 1.1, { f: [b.x + (i % 2 ? 2.8 : -2.8), b.z + 3] }); Sound.play('dash'); }); },
    act(b, n) { n %= 5; if (n === 0) { b.vq = b.p2 ? [0, .38, .76, 1.14, 1.52, 1.9] : [0, .42, .84, 1.26]; return 3.6; } if (n === 1) { const g = clamp(boat.x + pick([-1, 1]) * rnd(1, 5), -5, 5), H = 3; lane((-11 + g - H) / 2, (11 + g - H) / 2, 1.35, .8, { c: '#ff2f7a' }); lane((11 + g + H) / 2, (11 - g - H) / 2, 1.35, .8, { c: '#ff2f7a' }); return 3; } if (n === 2) { for (let i = -3; i < 4; i++) enemyShot(b.x, b.z + 3, 17, { a: i * .2 + .1, k: 1.3, r: .55 }); return 2.1; } if (n === 3) { if (E.filter(e => e.t === 'drone').length < 2) for (const s of [-1, 1]) add('drone', s * 5, b.z - 14 - s * 5, { vz: 1.5 - World.flow * .3, shot: .8, y: 3.5 }); return 3.2; } const s = boat.x > 0 ? 1 : -1; lane(s * 9, 1.2, 1.05, 1.5, { vx: -s * 7.6, c: '#ff3fc0' }); return 3; } },   // balayage : le dernier tiers de l'autre rive reste libre

  /* Dragon du volcan : boules de feu, couloirs de flammes, piqué, geysers */
  dragon: { hp: 560, z: -37, r: 2.7, lz: 2.5, fly: 3.4,
    upd(b, dt, u, m) {
      if (b.st === 'fight') { b.x = damp(b.x, Math.sin(b.t * .62) * 5, 3, dt); b.vx = Math.cos(b.t * .62) * 3.1; b.z = b.hz + Math.sin(b.t * .9) * 2; b.y = damp(b.y, 3.4 + Math.sin(b.t * 2.2) * .5, 3, dt); b.ang = b.vx * .05; } else if (b.st === 'aim') b.y = damp(b.y, 7, 3, dt); else if (b.st === 'charge') b.y = damp(b.y, .9, 6, dt); else b.y = damp(b.y || 9, 3.4, 1.5, dt);
      const f = Math.sin(b.t * (b.st === 'charge' ? 3 : 6.4)) * .6 + .15; u.w1.rotation.z = -f; u.w2.rotation.z = f; const hx = clamp((boat.x - b.x) * .16, -2.4, 2.4), hy = 2 + Math.sin(b.t * 1.8) * .4, hz = 6.2; u.head.position.set(hx, hy, hz); u.head.rotation.y = clamp((boat.x - b.x) * .05, -.6, .6); u.head.rotation.x = .18; u.N.forEach((n, i) => { const t = (i + 1) / 7; n.position.set(lerp(hx, 0, t * t), lerp(hy - .3, .4, t) + Math.sin(t * PI) * 1.1, lerp(hz - .9, 2, t)); n.scale.setScalar(.8 + t * .55); });
      b.mouth = Math.max(0, (b.mouth || 0) - dt); u.j.rotation.x = damp(u.j.rotation.x, b.mouth > 0 ? .6 : .08, 9, dt); b.hi = b.y > 2.3; if (b.mouth > 0 && Math.random() < dt * 40) Parts.emit(b.x + hx, b.y + hy - .5, b.z + hz + 2.6, rnd(-2, 2), rnd(-1, 2), rnd(4, 12), .4, 1.3, pick(['#ff7a2f', '#ffc23f']), 2.6);
      if (!b.p2 && b.hp < b.max * .45) { b.p2 = 1; Sound.play('roar'); shake(.9); UI.toast('!!!', ''); }
      volley(b, dt, i => { b.mouth = .5; if (b.vk === 'ball') { enemyShot(b.x + hx, b.z + hz + 2, 20, { k: 1.7, r: .7 }); if (b.p2) for (const s of [-.22, .22]) enemyShot(b.x + hx, b.z + hz + 2, 18, { a: s }); } else { b.mouth = 1.8; for (const x of lanes5(3)) lane(x, 1.5, 1.2, .9, { k: 'fire', c: '#ff7a2f' }); } }); },
    act(b, n) { n %= 5; if (n === 0) { b.vk = 'ball'; b.vq = [0, .5, 1]; return 2.7; } if (n === 1) { b.vk = 'fire'; b.vq = b.p2 ? [0, 2.1] : [0]; return b.p2 ? 5 : 3.4; } if (n === 2) { charge(b, 1.2, 3); Sound.play('roar'); return 1.8; } if (n === 3) { const x = rnd(-2, 2); for (const s of [-1, 0, 1]) add('geyser', clamp(x + s * 5.4, -LIMX, LIMX), boat.z - 30 - Math.abs(s) * 5, { ph: 1.2 }); return 2.4; } b.mouth = 1; mortar(boat.x, boat.z, 2, 1.15, { c: '#ff3b1f', k: 'meteor' }); for (let i = 0; i < (b.p2 ? 6 : 4); i++) mortar(rnd(-7.4, 7.4), boat.z + rnd(-7, 2), 2, 1.25 + i * .17, { c: '#ff3b1f', k: 'meteor' }); return 3; } }
};
// Salve : b.vq = délais des coups à venir, en temps de jeu (une pause ne les efface pas)
function volley(b, dt, f) { if (!b.vq) return; b.vq = b.vq.map(t => t - dt).filter(t => { if (t > 0) return true; f(b.vn = (b.vn || 0) + 1); return false; }); if (!b.vq.length) b.vq = null; }
function charge(b, t, w) { b.st = 'aim'; b.sa = t; b.cw = w; b.vx = 0; Sound.play('alarm'); }

/* ─── Vie d'un boss ─── */
function spawnBoss(kind, tier = 0) {
  const D = BOSS[kind], hp = Math.round(D.hp * (1 + tier * .16)); boss = { kind, D, hp, max: hp, x: 0, y: 0, z: D.rise ? D.z : -125, hz: D.z, vx: 0, r: D.r, lz: D.lz, lx: 0, ang: 0, t: 0, atk: 2.4, n: 0, st: 'in', fl: 0, m: Pool.get(kind), hit: true, tier, name: kind };
  if (D.rise) { boss.dy = -9; if (kind === 'kraken') boss.z = -40; } if (D.fly) boss.y = 12; D.init?.(boss, boss.m.userData);
  Sound.boss = true; Sound.play('alarm'); setTimeout(() => S.running && Sound.play(kind === 'foxboat' || kind === 'mecha' ? 'laugh' : 'roar'), 900); UI.bossIn(T(kind)); UI.boss(boss); shake(.6); haptic('heavy');
}
function hurtBoss(d) { if (!boss || boss.dead) return; boss.hp -= d; if (G.T - (boss.lf || 0) > .5) { boss.lf = G.T; boss.fl = .05; Pool.flash(boss.m, true); } Sound.play('hit'); gain(0, .12 * d); UI.boss(boss); if (boss.hp <= 0) killBoss(); }
function killBoss() {
  const b = boss; b.dead = 1; b.dt = 0; b.hit = false; b.vq = null; marks = []; lanes = []; for (const e of E) if (e.t === 'tentacle') e.age = Math.max(e.age, e.hold); eb.clear(); G.slowmo = .9; Sound.play('bigboom'); shake(1.2); haptic('success'); addScore(10 + S.level, boat.x, 4, boat.z - 5, 'huge'); UI.toast(T('bossDown'), 'gold'); UI.boss(null); Sound.boss = false; S.kills++; gain(100, 40); S.bosses = (S.bosses || 0) + 1;
  if (b.D.flee) { Pop.show(T('flee'), b.x, 7, b.z, 'bad'); Sound.play('laugh'); }
}
function bossGone(b) {
  Parts.boom(b.x, 1, b.z, 3); Decals2.push({ t: DEC.ring, x: b.x, z: b.z, r: 2, vr: 40, a: 1, c: '#ffd23f', k: 3, l: .9, m: .9 }); const z = Math.max(b.z, -40);
  add('gold', clamp(b.x, -6, 6), z); add('crate', clamp(-b.x, -6, 6), z - 5, { pow: 'shield' }); for (let i = 0; i < 5; i++) add('chick', clamp(b.x + (i - 2) * 2, -LIMX, LIMX), z - 9 - Math.abs(i - 2) * 2, { pts: 2 });
  Pool.flash(b.m, false); Pool.put(b.m); boss = null; S.bossDone = 1;
}
function updBoss(dt) {
  const b = boss, m = b.m, D = b.D, u = m.userData; b.t += dt; if (b.fl > 0 && (b.fl -= dt) <= 0) Pool.flash(m, false);
  if (b.dead) {
    b.dt += dt; if (Math.random() < dt * 11) { Parts.boom(b.x + rnd(-3, 3), rnd(1, 5), b.z + rnd(-3, 3), rnd(.8, 1.7)); Sound.play('boom'); shake(.3); }
    if (D.flee) { b.z -= b.dt * 46 * dt; b.x = damp(b.x, 0, 1, dt); m.position.set(b.x, 0, b.z); m.rotation.y = damp(m.rotation.y, PI, 5, dt); m.rotation.z = Math.sin(b.t * 14) * .12; } else { m.position.y = -b.dt * b.dt * 1.5 + (b.dy || 0) + (b.y || 0); m.rotation.z = b.dt * .25; }
    if (b.dt > 2.3) { if (D.flee) b.z = -34; bossGone(b); } return;
  }
  const rage = 1 + (1 - b.hp / b.max) * .45 + b.tier * .1;
  if (b.st === 'in') { if (D.rise) { b.dy = damp(b.dy, b.kind === 'kraken' ? -.6 : 0, 1.4, dt); if (b.kind === 'kraken') b.z = damp(b.z, b.hz, 1.5, dt); if (b.dy > (b.kind === 'kraken' ? -1.1 : -.5)) b.st = 'fight'; } else { b.z = damp(b.z, b.hz, 1.5, dt); if (b.z > b.hz - 1.5) b.st = 'fight'; } } else if (b.dy) b.dy = damp(b.dy, b.kind === 'kraken' ? -.6 : 0, 1.4, dt);
  if (b.st === 'aim') { b.ang = 0; b.sa -= dt; b.x += Math.sin(b.t * 40) * .02; if (b.sa <= 0) { b.st = 'charge'; Sound.play('roar'); shake(.4); } }
  else if (b.st === 'charge') { b.z += 40 * dt; if (Math.random() < dt * 30) Parts.splash(b.x + rnd(-2.5, 2.5), b.z + 5, 1.2); if (b.z > 40) { b.z = -125; b.st = 'in'; b.atk = 1.6; b.x = rnd(-4, 4); if (D.fly) b.y = 9; } }
  if (b.st !== 'in') b.atk -= dt * rage; D.upd(b, dt, u, m); if (b.st === 'fight' && b.atk < 0 && S.running) b.atk = D.act(b, b.n++);
  if (b.kind !== 'hydra') { m.position.set(b.x, (b.dy || 0) + (b.y || 0), b.z); m.rotation.y = b.ang; }
  if (S.running && b.st !== 'in' && !b.hi && boat.inv <= 0 && dist(b) < 0) { if (boat.dash > 0) { hurtBoss(Math.max(7, Math.round(b.max * .045)) * (1 + up('ram'))); boat.dash = 0; boat.inv = .9; boat.vz = 26; shake(.7); Parts.boom(boat.x, 1, boat.z - 2, 1); } else hitBoat(); }
}
