/* ══════════════════════════════════════════════════════════════
   HORMUZ 3D — les rencontres : fiches, apparitions par monde, comportements
   ══════════════════════════════════════════════════════════════ */
'use strict';

/* ─── Fiche de chaque rencontre ───
   r rayon · lx/lz demi-longueur · hp résistance · hurt blesse · sm fracassable au turbo · foam écume
   brk disparaît en touchant le bateau · air vole · fixed ignore les tourbillons · free peut sortir du lit · one résistance fixe
   En jeu : e.off = inoffensif pour l'instant · e.ns = hors d'atteinte des tirs */
const K = {
  chick: { r: .85, foam: 1.15, good: 1 }, gold: { r: 1.2, foam: 1.6, good: 1 }, crate: { r: 1.35, foam: 1.7, good: 1 }, candy: { r: 1.2, foam: 1.4, good: 1 },
  rock: { r: 1.25, foam: 2.1, hurt: 1, sm: 1, hard: 1 }, trunk: { r: .5, lx: 2.3, hp: 3, foam: 0, hurt: 1, sm: 1, brk: 1 }, croco: { r: .62, lz: 1.7, hp: 3, foam: 2, hurt: 1, eat: 1, pts: 1 },
  mine: { r: .85, hp: 2, foam: 1.3, hurt: 1, sm: 1, boom: 4.2, pts: 1 }, hippo: { r: 1.25, lz: .8, hp: 7, foam: 2.2, hurt: 1, eat: 1, pts: 2 }, enemy: { r: 1.15, lz: 1.6, hp: 5, foam: 2.6, hurt: 1, pts: 2, fx: 'boom', gift: .3 },
  hunter: { r: 1.15, lz: 1.6, hp: 6, foam: 2.6, hurt: 1, pts: 3, fx: 'boom', gift: .3 }, barrel: { r: .7, hp: 2, foam: 1.1, hurt: 1, sm: 1, boom: 6, pts: 1 }, turtle: { r: 1, hp: 4, foam: 1.6, hurt: 1, pts: 1, brk: 1 },
  shark: { r: .7, lz: 1.8, hp: 5, foam: 1.7, hurt: 1, eat: 1, pts: 2 }, snake: { r: .5, hp: 4, foam: 0, hurt: 1, eat: 1, pts: 2, free: 1 }, eagle: { r: .8, lx: 1, hp: 3, foam: 0, hurt: 1, air: 1, pts: 2, free: 1, brk: 1, fx: 'feather' },
  whirl: { r: 3.4, foam: 0, fixed: 1 }, current: { r: 0, foam: 0, fixed: 1 }, island: { r: 3.1, foam: 5, hurt: 1, hard: 1, solid: 1 }, gate: { r: 0, foam: 0, fixed: 1 }, tentacle: { r: .95, hurt: 1, hp: 6, foam: 0, fixed: 1, free: 1 },
  piranha: { r: .5, hp: 1, foam: .8, hurt: 1, brk: 1, pts: 1, one: 1, air: 1 }, fox: { r: 1.05, lz: 1.7, hp: 7, foam: 1.9, pts: 5, fixed: 1, free: 1, fx: 'boom' }, bat: { r: .55, lx: .6, hp: 2, foam: 0, hurt: 1, brk: 1, air: 1, pts: 1 },
  toad: { r: 1.05, hp: 5, foam: 1.8, hurt: 1, air: 1, pts: 2 }, ghost: { r: .9, hp: 3, foam: 1.1, hurt: 1, air: 1, pts: 2, fx: 'ghost' }, witch: { r: 1.1, hp: 7, foam: 1.9, hurt: 1, pts: 4, fx: 'potion', gift: .35 },
  iceberg: { r: 1.85, hp: 7, foam: 3, hurt: 1, sm: 1, pts: 2 }, icebit: { r: .8, hp: 2, foam: 1.3, hurt: 1, sm: 1, brk: 1, pts: 1 }, yeti: { r: 1.75, hp: 8, foam: 3, hurt: 1, pts: 4, gift: .35 }, snowball: { r: .9, hp: 3, foam: 1.7, hurt: 1, sm: 1, brk: 1, air: 1 },
  scarab: { r: .62, hp: 2, foam: 0, hurt: 1, brk: 1, air: 1, pts: 1 }, mummy: { r: 1, lz: 1.3, hp: 5, foam: 2.2, hurt: 1, pts: 3 }, puffer: { r: .8, hp: 4, foam: 1.6, hurt: 1, pts: 2 }, crab: { r: 1.05, lx: .9, hp: 6, foam: 2.7, hurt: 1, eat: 1, pts: 2 },
  jelly: { r: .82, hp: 6, foam: 0, hurt: 1, pts: 3, fixed: 1, free: 1 }, spider: { r: .95, hp: 4, foam: 0, hurt: 1, brk: 1, air: 1, pts: 2 }, drone: { r: .75, hp: 3, foam: 0, air: 1, pts: 2, fx: 'boom' },
  laser: { r: .5, foam: 0, hurt: 1, fixed: 1, free: 1, ray: 1 }, imp: { r: .75, lz: .8, hp: 4, foam: 1.6, hurt: 1, brk: 1, pts: 2, fx: 'fire' }, geyser: { r: 1.3, foam: 1.9, hurt: 1, fixed: 1, free: 1, ray: 1 }
};
const POWS = ['shield', 'multi', 'magnet', 'slow'];
const SHOOT = e => K[e.t].hp && !e.dead && !e.ns;
const hpK = lv => 1 + (lv - 1) * .1;                       // les ennemis durcissent avec les niveaux

/* ─── Déroulé des 20 niveaux ─── */
const BOSS_AT = { 4: 'galleon', 6: 'foxboat', 8: 'toadking', 10: 'kraken', 12: 'hydra', 14: 'crocboss', 16: 'colossus', 18: 'mecha', 20: 'dragon' };  // garde la sortie du niveau
const EVENT_AT = { 3: 'chicks', 5: 'rapids', 7: 'raid', 9: 'storm', 11: 'swarm', 13: 'chicks', 15: 'rapids', 17: 'ambush', 19: 'fire' };              // temps fort à mi-niveau
const WEATHER_AT = { 3: 'rain', 7: 'fog', 10: 'snow', 14: 'rain', 17: 'rain' };

/* Faune de chaque monde : espèce → [niveau d'arrivée, fréquence] */
const FAUNA = [
  { rock: [1, 4], trunk: [1, 3], croco: [1, 3], mine: [2, 2], piranha: [2, 4], row: [2, 2] },
  { rock: [3, 3], trunk: [3, 2], croco: [3, 2], row: [3, 1], piranha: [3, 2], hippo: [3, 4], turtle: [3, 2], mine: [3, 2], enemy: [4, 4], barrel: [4, 3] },
  { rock: [5, 3], row: [5, 2], bat: [5, 4], barrel: [5, 2], enemy: [5, 2], current: [5, 1], snake: [5, 3], mine: [5, 1], eagle: [6, 3], whirl: [6, 2] },
  { trunk: [7, 3], croco: [7, 2], toad: [7, 5], mine: [7, 2], snake: [7, 1], witch: [7, 4], ghost: [8, 5], whirl: [8, 1], bat: [8, 1] },
  { rock: [9, 1], iceberg: [9, 5], shark: [9, 4], mine: [9, 2], yeti: [9, 3], hunter: [10, 4], current: [9, 1], eagle: [10, 1] },
  { rock: [11, 2], row: [11, 1], scarab: [11, 4], croco: [11, 2], snake: [11, 2], mummy: [11, 5], hunter: [12, 2], hippo: [12, 1], turtle: [11, 1] },
  { puffer: [13, 5], crab: [13, 4], shark: [13, 2], island: [13, 2], turtle: [13, 1], candy: [13, 1], hunter: [13, 2], jelly: [14, 4], whirl: [14, 1], barrel: [13, 1] },
  { rock: [15, 1], row: [15, 1], spider: [15, 5], bat: [15, 3], ghost: [15, 2], jelly: [15, 2], toad: [16, 1], hunter: [16, 2], mine: [15, 1] },
  { drone: [17, 4], laser: [17, 4], hunter: [17, 3], mine: [17, 2], barrel: [17, 1], shark: [17, 1], enemy: [18, 2], puffer: [18, 1] },
  { imp: [19, 4], geyser: [19, 4], rock: [19, 2], eagle: [19, 2], hunter: [19, 2], whirl: [20, 1], bat: [20, 2], drone: [20, 1] },
  { imp: [21, 3], geyser: [21, 3], ghost: [21, 2], spider: [21, 2], scarab: [21, 2], mummy: [21, 1], drone: [21, 2], laser: [21, 1], puffer: [21, 2], toad: [21, 2], hunter: [21, 3], shark: [21, 2], eagle: [21, 2], jelly: [21, 1], row: [21, 1], candy: [21, 1] }
];
const MAXN = { hippo: 1, croco: 2, shark: 2, snake: 1, eagle: 1, hunter: 2, enemy: 2, mine: 4, barrel: 3, whirl: 1, island: 1, turtle: 2, rock: 5, trunk: 3, current: 1, piranha: 4, bat: 3, toad: 2, ghost: 2, witch: 1, iceberg: 2, yeti: 1, scarab: 4, mummy: 2, puffer: 3, crab: 1, jelly: 1, spider: 2, drone: 2, laser: 1, imp: 2, geyser: 3 };

/* ─── Apparitions ─── */
const line = (n, dz, f) => { for (let i = 0; i < n; i++) f(i, -i * dz); };
const PUT = {
  row(lv, Z, gap = rnd(-5, 5)) { for (let x = -RIVER + 1.2; x < RIVER; x += 2.75) if (Math.abs(x - gap) > 3) add('rock', x + rnd(-.4, .4), Z + rnd(-1.2, 1.2), { v: rnd(3) }); add('chick', gap, Z, { pts: 2 }); Spawn.obs += 9; },   // barrage de rochers avec un passage
  rock(lv, Z) { add('rock', Spawn.x(), Z, { v: rnd(3) }); },
  trunk(lv, Z) { const sc = rnd(.75, 1.15); add('trunk', Spawn.x(3.2), Z, { sc, ang: rnd(-.6, .6), vx: rnd(-.7, .7), rs: rnd(-.12, .12) }); },
  croco(lv, Z) { add('croco', Spawn.x(), Z, { vz: rnd(1, 3.5) }); },
  mine(lv, Z) { const n = lv >= 6 && Math.random() < .4 ? 3 : 1, x = Spawn.x(); for (let i = 0; i < n; i++) add('mine', clamp(x + (i - 1) * 4.2 * (n > 1), -LIMX, LIMX), Z - Math.abs(i - 1) * 3 * (n > 1), { amp: rnd(1, 2.4) }); },
  hippo(lv, Z) { add('hippo', Spawn.x(2.4), Z, { up: 0, pop: rnd(-46, -30) }); },
  enemy(lv, Z) { add('enemy', Spawn.x(2.4), Z, { vz: 1.5, shot: rnd(1.5, 3) }); },
  hunter(lv, Z) { add('hunter', Spawn.x(2.4), Z, { vz: 0, shot: rnd(1, 2), smart: lv >= 15 }); },
  barrel(lv, Z) { const x = Spawn.x(); line(lv > 8 ? 3 : 2, 3.2, (i, z) => add('barrel', clamp(x + rnd(-2.4, 2.4), -LIMX, LIMX), Z + z)); },
  turtle(lv, Z) { add('turtle', Spawn.x(), Z, { vx: rnd(-1.6, 1.6), vz: 1 }); },
  whirl(lv, Z) { add('whirl', clamp(Spawn.x(4), -5.4, 5.4), Z); },
  snake(lv, Z) { add('snake', 0, Z, { ax: rnd(3.5, 6), vz: 2.5, H: [] }); },
  candy(lv, Z) { add('candy', Spawn.x(), Z); },
  shark(lv, Z) { if (lv >= 10 && Math.random() < .4) { add('shark', Spawn.x(), 30, { back: 1, ang: PI }); UI.warnBack(); } else add('shark', Spawn.x(), Z, { vz: 4 }); },
  island(lv, Z) { add('island', rnd(-2.4, 2.4), Z, { ang: rnd(-.5, .5) }); Spawn.obs += 12; },
  eagle() { const d = Math.random() < .5 ? -1 : 1; add('eagle', d * 24, -58, { d, y: 11, st: 0 }); },
  current(lv, Z) { add('current', rnd(-3, 3), Z, { d: Math.random() < .5 ? -1 : 1, hw: 5, hl: 9 }); },
  piranha(lv, Z) { const s = Math.random() < .5 ? -1 : 1, n = lv > 2 ? 5 : 4, x = s * rnd(5, 7.4); line(n, 1.1, (i, z) => add('piranha', x - s * i * 2.15, Z + z, { ph: -i * .75, vz: 1.5 })); },
  bat(lv, Z) { const x = Spawn.x(3), p = rnd(TAU); line(lv > 12 ? 4 : 3, 3.4, (i, z) => add('bat', x, Z + z, { ph: p - i * .55, vz: 5 })); },
  toad(lv, Z) { add('toad', Spawn.x(), Z, { c: rnd(1) }); },
  ghost(lv, Z) { add('ghost', Spawn.x(), Z, { vz: 1 }); },
  witch(lv, Z) { add('witch', Spawn.x(2.4), Z, { shot: 1.4 }); },
  iceberg(lv, Z) { add('iceberg', Spawn.x(2.8), Z, { vx: rnd(-1, 1), ang: rnd(TAU) }); },
  yeti(lv, Z) { add('yeti', Spawn.x(3), Z, { shot: 1.5 }); },
  scarab(lv, Z) { const g = { n: 5, k: 0, ph: rnd(TAU) }, cx = rnd(-2.5, 2.5); for (let i = -2; i < 3; i++) add('scarab', cx, Z - Math.abs(i) * 2.4, { g, cx, dx: i * 1.75, vz: 4 }); },
  mummy(lv, Z) { add('mummy', Spawn.x(2.2), Z, { vz: .8 }); },
  puffer(lv, Z) { add('puffer', Spawn.x(2), Z); },
  crab(lv, Z) { add('crab', Spawn.x(2.6), Z, { vx: (Math.random() < .5 ? -1 : 1) * 6 }); },
  jelly(lv, Z) { add('jelly', 0, Z, { cx: rnd(-4.6, 4.6), ph: rnd(2.6) }); Spawn.obs += 5; },
  spider(lv, Z) { const x = Spawn.x(3); add('spider', x, Z, { cx: x, y: 17 }); },
  drone(lv, Z) { add('drone', Spawn.x(), Z, { vz: 3, shot: .3, y: 3.5 }); },
  laser(lv, Z) { const s = Math.random() < .5 ? -1 : 1, i = rnd(-2.4, 1.6), a = [s * (RIVER - .3), -s * i].sort((p, q) => p - q); add('laser', (a[0] + a[1]) / 2, Z, { x0: a[0], x1: a[1], ph: rnd(2.7) }); Spawn.obs += 7; },
  imp(lv, Z) { add('imp', 0, Z, { vz: 2, shot: rnd(1, 2) }); },
  geyser(lv, Z) { const p = rnd(2.9), x = rnd(-3, 3), s = Math.random() < .5 ? -1 : 1; line(2 + (Math.random() < .5), 5, (i, z) => add('geyser', clamp(x + s * (i - .5) * 5.4, -LIMX, LIMX), Z + z, { ph: p + i * .9 })); }
};

const Spawn = {
  obs: 0, chk: 0, crt: 0, lx: 0, n: 0,
  reset() { const s = World.S; this.obs = s + 26; this.chk = s + 4; this.crt = s + 34; this.lx = 0; this.fox = 0; },
  soft: () => S.level > 1 ? 0 : smooth(40, 4, S.gameSeconds),     // départ en douceur : 1 → 0 pendant les 40 premières secondes
  x(m = 1.6) { let x, n = 0; do { x = Math.random() < .3 * (1 - this.soft()) ? clamp(boat.x + rnd(-2, 2), -LIMX, LIMX) : rnd(-RIVER + m, RIVER - m); } while (Math.abs(x - this.lx) < 3.4 && n++ < 6); return this.lx = x; },
  step(dt) {
    const lv = S.level, s = World.S, Z = -128, ev = S.ev && S.ev.k;
    if (ev && EV[ev].calm) this.chk = Math.max(this.chk, s + 6); else if (s > this.chk) { this.chicks(lv, Z); this.chk = s + rnd(66, 88) + lv; }
    if (s > this.crt) { const first = !S.crate1; S.crate1 = 1; add('crate', first ? rnd(-3, 3) : this.x(), Z, { pow: first ? 'shield' : pick(boss ? ['shield', 'multi', 'multi'] : POWS) }); this.crt = s + rnd(270, 370); }
    if (ev) { EV[ev].f(S.ev, dt, lv, Z); this.obs = Math.max(this.obs, s + 14); }
    else if (s > this.obs) { this.obs = s + (lerp(17, 12.4, (lv - 1) / (MAX_LVL - 1)) - Math.min(7, (S.msT || 0) * .035)) * (boss ? 2.7 : 1) * (1 + this.soft() * .9) * rnd(.75, 1.25); this.obstacle(lv, Z); }
    // Goupil rôde dès qu'un convoi vaut le coup
    if (lv >= 3 && !boss && !ev && convoy.length > 2 && S.gameSeconds > (this.fox || (this.fox = S.gameSeconds + 7)) && !E.some(e => e.t === 'fox')) { this.fox = S.gameSeconds + rnd(38, 62); this.sneak(); }
  },
  sneak(s = boat.x > 0 ? -1 : 1) { add('fox', s * 5, 31, { ang: PI, st: 0 }); UI.warnBack(); Sound.play('laugh'); },
  chicks(lv, Z) {
    const pts = () => { const r = Math.random(); return lv >= 5 && r < .1 ? 4 : r < .22 ? 3 : r < .5 ? 2 : 1; }, r = Math.random(), x = this.x(2.2);
    if (Math.random() < .055) { add('gold', x, Z); return; }
    if (r < .3) line(3, 4, (i, z) => add('chick', x, Z + z, { pts: 1 }));
    else if (r < .55) { const d = x > 0 ? -1 : 1; line(4, 3.8, (i, z) => add('chick', clamp(x + d * i * 1.8, -LIMX, LIMX), Z + z, { pts: i === 3 ? 2 : 1 })); }
    else if (r < .72) line(5, 4, (i, z) => add('chick', clamp(x + Math.sin(i * 1.1) * 2.6, -LIMX, LIMX), Z + z, { pts: 1 }));
    else if (r < .86 && lv >= 2) { const c = clamp(x, -5, 5); add('chick', c, Z, { pts: lv >= 5 ? 4 : 3 }); add('mine', c - 3.4, Z, { still: 1 }); add('mine', c + 3.4, Z, { still: 1 }); }
    else line(2, 6, (i, z) => add('chick', clamp(x + rnd(-2, 2), -LIMX, LIMX), Z + z, { pts: pts() }));
  },
  obstacle(lv, Z) {
    const F = FAUNA[biomeOf(lv)], w = []; if (boss) w.push('rock', 'rock', lv > 7 ? 'mine' : 'trunk', 'trunk'); else for (const t in F) if (lv >= F[t][0]) for (let i = 0; i < F[t][1] + (lv === F[t][0] && lv > 1 ? 1 : 0); i++) w.push(t);
    const on = {}; for (const e of E) if (e.z < 10) on[e.t] = (on[e.t] || 0) + 1;
    const L = w.filter(t => !MAXN[t] || (on[t] || 0) < MAXN[t]), big = E.filter(e => e.z < 0 && /^(hunter|witch|yeti|enemy)$/.test(e.t)).length, M = big > 1 ? L.filter(t => !/^(hunter|witch|yeti|enemy)$/.test(t)) : L; if (M.length) PUT[pick(M)](lv, Z);
  }
};

/* ─── Temps forts : f = une étape de simulation, d = durée, calm = pas de poussins ordinaires ─── */
const heart = [[0, 0], [-1, 1], [1, 1], [-2, 2], [2, 2], [-3, 3], [3, 3], [-2.6, 4.2], [2.6, 4.2], [-1.1, 4.4], [1.1, 4.4], [0, 3.5]];
const every = (v, dt, k, t) => { v[k] = (v[k] === undefined ? 0 : v[k]) - dt; if (v[k] <= 0) { v[k] += t; return true; } return false; };
const EV = {
  chicks: { d: 13, calm: 1, f(v, dt, lv, Z) { if (every(v, dt, 'a', 1.9)) { const k = v.n = (v.n || 0) + 1, x = rnd(-4, 4), c = i => ({ pts: i % 4 === 3 ? 3 : i % 2 ? 2 : 1 }); if (k % 3 === 1) heart.forEach(([a, b], i) => add('chick', x + a * 1.15, Z - b * 2, c(i))); else if (k % 3 === 2) line(9, 2.6, (i, z) => add('chick', Math.sin(i * .75 + k) * 6, Z + z, c(i))); else for (let i = 0; i < 9; i++) add('chick', clamp(x + Math.cos(i / 9 * TAU) * 3.2, -LIMX, LIMX), Z + Math.sin(i / 9 * TAU) * 4.5, c(i)); } if (every(v, dt, 'b', 3.4) && v.n > 1) add('mine', rnd(-6, 6), Z - 6, { still: 1 }); } },
  rapids: { d: 14, calm: 1, flow: 1.42, f(v, dt, lv, Z) { if (World.S > (v.s || 0)) { v.s = World.S + 34; const g = v.g = clamp((v.g || 0) + rnd(3.4, 6.5) * (v.g > 1.5 ? -1 : v.g < -1.5 ? 1 : pick([-1, 1])), -5.8, 5.8); PUT.row(lv, Z, g); line(3, 5, (i, z) => add('chick', g + rnd(-.6, .6), Z - 10 + z, { pts: 2 })); } } },
  raid: { d: 15, f(v, dt, lv, Z) { if (every(v, dt, 'a', 6)) Spawn.sneak((v.n = (v.n || 0) + 1) % 2 ? 1 : -1); if (every(v, dt, 'b', 2.6)) add('chick', rnd(-6, 6), Z, { pts: 2 }); if (every(v, dt, 'c', 3.8)) PUT[pick(['mine', 'rock', 'trunk'])](lv, Z); } },
  storm: { d: 14, w: 'snow', f(v, dt, lv, Z) { if (every(v, dt, 'a', .82)) { mortar(boat.x + boat.vx * rnd(0, .4), boat.z + rnd(-2, 1), 1.9, 1.05, { c: '#ff4a6a', k: 'bolt' }); if (Math.random() < .6) mortar(boat.x + pick([-1, 1]) * rnd(4, 7), boat.z + rnd(-6, 2), 1.9, 1.15, { c: '#ff4a6a', k: 'bolt' }); } if (every(v, dt, 'b', 3)) PUT[pick(['iceberg', 'rock', 'mine'])](lv, Z); } },
  fire: { d: 15, f(v, dt, lv, Z) { if (every(v, dt, 'a', .72)) { mortar(boat.x + boat.vx * rnd(0, .4), boat.z + rnd(-2, 1), 1.9, 1.05, { c: '#ff3b1f', k: 'meteor' }); if (Math.random() < .7) mortar(boat.x + pick([-1, 1]) * rnd(4, 7), boat.z + rnd(-6, 2), 1.9, 1.15, { c: '#ff3b1f', k: 'meteor' }); } if (every(v, dt, 'b', 3)) PUT[pick(['geyser', 'rock', 'imp'])](lv, Z); } },
  swarm: { d: 13, f(v, dt, lv, Z) { if (every(v, dt, 'a', 2.7)) PUT.scarab(lv, Z); if (every(v, dt, 'b', 3.6)) PUT[pick(['rock', 'croco'])](lv, Z); } },
  ambush: { d: 15, f(v, dt, lv, Z) { if (every(v, dt, 'a', 5)) { for (const s of [-1, 1]) add('hunter', s * 4.6, Z - (s > 0) * 6, { shot: rnd(1, 2), smart: 0 }); } if (every(v, dt, 'b', 4)) PUT.drone(lv, Z); if (every(v, dt, 'c', 4.5)) PUT[pick(['mine', 'barrel'])](lv, Z); } }
};

function enemyShot(x, z, sp, o = {}) { const d = Math.hypot(boat.x - x, boat.z - z) || 1, a = Math.atan2(boat.x - x, boat.z - z) + (o.a || 0); eb.add(x, z, Math.sin(a) * sp, Math.cos(a) * sp, { l: 5, r: .5, ...o }); Parts.emit(x, 1.2, z, 0, 0, 0, .1, 2.4, '#ff7ae0', 2.4); }

/* ─── Comportements ─── */
const UPD = {
  chick(e, dt, m) { e.y = .12 + Math.sin(G.T * 4 + e.ph) * .12; m.rotation.z = Math.sin(G.T * 3 + e.ph) * .16; e.ang = Math.sin(G.T * 1.3 + e.ph) * .5; const f = Math.sin(G.T * 17 + e.ph) * .8; m.userData.w1.rotation.z = -f; m.userData.w2.rotation.z = f; if (e.safe > 0) e.safe -= dt; if (e.lost) { e.vx *= 1 - 2 * dt; e.vz = damp(e.vz, 0, 1.6, dt); }
    const d = Math.hypot(boat.x - e.x, boat.z - e.z); if (S.magnet > 0 && d < 15) { const k = 26 * dt / d; e.x += (boat.x - e.x) * k; e.z += (boat.z - e.z) * k; } else if (d < 3.6 + up('magnet') * 2.6) { const k = (5 + up('magnet') * 3) * dt / d; e.x += (boat.x - e.x) * k; e.z += (boat.z - e.z) * k; } },
  gold(e, dt, m) { UPD.chick(e, dt, m); e.ang = G.T * 2; if (Math.random() < dt * 14) Parts.emit(e.x + rnd(-1, 1), rnd(.5, 2.6), e.z + rnd(-1, 1), 0, 1.5, 0, .6, .35, '#ffd23f', 3); },
  crate(e, dt, m) { e.y = Math.sin(G.T * 2.4 + e.ph) * .18; const u = m.userData; u.ic.rotation.y = G.T * 2.2; u.r.rotation.y = G.T * 1.3; u.r.rotation.x = Math.sin(G.T) * .3; if (S.magnet > 0) UPD.pull(e, dt); },
  pull(e, dt) { const d = Math.hypot(boat.x - e.x, boat.z - e.z); if (d < 13) { e.x += (boat.x - e.x) * 14 * dt / d; e.z += (boat.z - e.z) * 14 * dt / d; } },
  candy(e, dt) { e.ang = G.T * 2; e.y = .2 + Math.sin(G.T * 2.4 + e.ph) * .15; },
  trunk(e, dt, m) { e.ang += e.rs * dt; m.rotation.z = Math.sin(G.T * 1.4 + e.ph) * .05; e.y = Math.sin(G.T * 1.8 + e.ph) * .08; if (Math.abs(e.x) > RIVER - 2.6) e.vx = -Math.sign(e.x) * Math.abs(e.vx); },
  croco(e, dt, m) { e.vx = Math.sin(e.age * 1.5 + e.ph) * 1.7 + (e.z > -32 && e.z < boat.z ? clamp(boat.x - e.x, -1, 1) * 1.7 : 0); e.ang = e.vx * .13; const u = m.userData, bite = smooth(20, 7, boat.z - e.z), o = Math.max(.08, bite * (.45 + .3 * Math.sin(G.T * 11))); u.up.rotation.x = -o; u.dn.rotation.x = o * .4; u.tail.rotation.y = Math.sin(G.T * 6 + e.ph) * .45; },
  mine(e, dt, m) { e.y = Math.sin(G.T * 2 + e.ph) * .13; if (!e.still) e.x = clamp(e.x + Math.cos(e.age * 1.6 + e.ph) * (e.amp || 1.4) * 1.5 * dt, -LIMX - .6, LIMX + .6); m.rotation.y = G.T * .5; m.userData.l.scale.setScalar(Math.sin(G.T * 9 + e.ph) > .1 ? 1.35 : .5); },
  hippo(e, dt, m) { const want = e.z > e.pop ? 1 : 0; if (want && !e.pd) { e.pd = 1; Parts.splash(e.x, e.z, 1.8); Sound.play('splash'); } e.up = damp(e.up, want, 5, dt); e.y = lerp(-2.6, -.05, e.up) + Math.sin(G.T * 2) * .06; e.vx = e.up > .5 ? Math.sin(e.age * .9 + e.ph) * 1.8 : 0; m.userData.j.rotation.x = .1 + Math.max(0, Math.sin(G.T * 3 + e.ph)) * .5 * e.up; e.foam = 1.3 + e.up; e.off = e.up < .6; e.ns = e.up < .5; if (e.up < .3 && Math.random() < dt * 9) Parts.emit(e.x + rnd(-1, 1), .1, e.z + rnd(-1, 1), 0, 1, 0, .6, .3, '#dff8ff', 0, 0, .6, .8); },
  enemy(e, dt, m) { e.vx = Math.sin(e.age * .7 + e.ph) * 1.6; e.ang = e.vx * .08; m.rotation.z = Math.sin(G.T * 1.5 + e.ph) * .05; e.shot -= dt; if (e.shot < 0 && e.z > -70 && e.z < boat.z - 23) { e.shot = 3.2; enemyShot(e.x, e.z + 2.6, 17); } },
  hunter(e, dt, m) { e.vx = damp(e.vx, clamp(boat.x - e.x, -1, 1) * (e.smart ? 5 : 3.2), 2, dt); e.ang = e.vx * .07; m.rotation.z = -e.vx * .03; if (e.z > -44 && e.age < 13) e.vz = damp(e.vz, -World.flow + 2.5, 2.4, dt); else e.vz = damp(e.vz, 3, 1, dt); e.shot -= dt; if (e.shot < 0 && e.z > -72 && e.z < boat.z - 21) { e.shot = e.smart ? 1.6 : 2.1; for (const s of [-.07, .07]) enemyShot(e.x, e.z + 2.6, 19, { a: s }); } },
  barrel(e, dt, m) { e.y = Math.sin(G.T * 2.6 + e.ph) * .16; m.rotation.z = Math.sin(G.T * 1.7 + e.ph) * .2; if (Math.random() < dt * 9) Parts.emit(e.x + .17, 1.6 + e.y, e.z, rnd(-.6, .6), 2, 0, .4, .3, '#ffb040', 3); },
  turtle(e, dt, m) { if (Math.abs(e.x) > LIMX) e.vx = -Math.sign(e.x) * Math.abs(e.vx); e.ang = e.vx * .3; e.y = Math.sin(G.T * 2 + e.ph) * .07; const f = Math.sin(G.T * 4 + e.ph) * .5; m.userData.f1.rotation.y = f; m.userData.f2.rotation.y = -f; },
  shark(e, dt, m) { if (e.back) { e.vz = -World.flow - 8.5; if (e.z > boat.z - 2) e.vx = damp(e.vx, clamp(boat.x - e.x, -1, 1) * 4.5, 2, dt); e.ang = PI + e.vx * .06; } else { e.vx = damp(e.vx, (e.z > -60 ? clamp(boat.x - e.x, -1, 1) * 5.2 : Math.sin(e.age) * 3), 2, dt); e.ang = e.vx * .09; } const j = !e.back && e.z > boat.z - 17 ? clamp((e.z - boat.z + 17) / 15, 0, 1) : 0; if (j > 0 && !e.jp) { e.jp = 1; Parts.splash(e.x, e.z, 1.5); Sound.play('splash'); } e.y = -.22 + Math.sin(j * PI) * 1.5; m.rotation.x = -Math.cos(j * PI) * .5 * (j > 0 && j < 1); m.userData.t.rotation.y = Math.sin(G.T * 9 + e.ph) * .4; },
  snake(e, dt, m) { e.x = Math.sin(e.age * 1.25 + e.ph) * e.ax; e.H.unshift(e.x); if (e.H.length > 100) e.H.pop(); const s = m.userData.s; m.rotation.y = 0; e.segs = e.segs || []; for (let i = 0; i < s.length; i++) { const t = i * .075, x = Math.sin((e.age - t) * 1.25 + e.ph) * e.ax; s[i].position.set(x - e.x, Math.sin(G.T * 6 - i * .9) * .13, -i * .62); s[i].rotation.y = Math.cos((e.age - t) * 1.25 + e.ph) * .9; e.segs[i] = [x, e.z - i * .62]; } },
  eagle(e, dt, m) { const u = m.userData; if (e.st === 0) { e.x = damp(e.x, e.d * 3, 1.1, dt); e.z = -46; e.vz = -World.flow; e.y = 9 + Math.sin(G.T * 2) * .4; e.ang = -e.d * .3; if (e.age > 2.1) { e.st = 1; e.tx = boat.x; Sound.play('near'); } } else { const T = 1.25, t = Math.min(1, (e.sa = (e.sa || 0) + dt) / T); if (t < .35) e.tx = damp(e.tx, boat.x, 3, dt); e.z = lerp(-46, boat.z, t) + (e.sa > T ? (e.sa - T) * 45 : 0); e.vz = -World.flow; e.x = lerp(e.d * 3, e.tx, smooth(0, .8, t)); e.y = e.sa > T ? 1.1 + (e.sa - T) * 13 : lerp(9, 1.1, smooth(0, .85, t)); e.ang = 0; } const f = e.st ? .5 + Math.sin(G.T * 5) * .08 : Math.sin(G.T * 8) * .55; u.w1.rotation.z = -f; u.w2.rotation.z = f; m.rotation.x = e.st && e.sa < 1.2 ? .4 : 0; e.off = e.y > 2.6; e.ns = e.y > 5; },
  whirl(e, dt) { for (const o of E) if (o !== e && !K[o.t].hard && !K[o.t].air && !K[o.t].fixed) { const dx = e.x - o.x, dz = e.z - o.z, d = Math.hypot(dx, dz); if (d < 5.2 && d > .1) { const f = (5.6 - d) * 1.7 * dt / d; o.x += (dx + dz * .9) * f; o.z += (dz - dx * .9) * f; o.ang += dt * 5; if (d < .9) { if (o.t === 'chick') Pop.show('…', o.x, 1, o.z, 'bad'); Parts.splash(o.x, o.z, 1); o.gone = 1; } } }
    const dx = e.x - boat.x, dz = e.z - boat.z, d = Math.hypot(dx, dz); if (d < 6.2 && boat.dash <= 0 && S.running) { const f = (6.6 - d) * 3.1 * dt / (d || 1); boat.x += (dx + dz * .8) * f; boat.z += (dz - dx * .8) * f * .6; boat.roll += dt * 1.5; if (d < 1.3) hitBoat(); } if (Math.random() < dt * 20) { const a = rnd(TAU); Parts.emit(e.x + Math.cos(a) * 3.2, .2, e.z + Math.sin(a) * 3.2, -Math.cos(a) * 4 - Math.sin(a) * 4, .6, -Math.sin(a) * 4 + Math.cos(a) * 4 - World.flow * .5, .6, .3, '#ffffff', 0, 0, 0, .8); } },
  current(e, dt) { if (S.running && Math.abs(boat.x - e.x) < e.hw && Math.abs(boat.z - e.z) < e.hl && boat.dash <= 0) boat.x += e.d * 7.5 * dt; },
  tentacle(e, dt, m) { e.vz = -World.flow; if (e.age < 1.2) e.up = 0; else { if (!e.pd) { e.pd = 1; Parts.splash(e.x, e.z, 2); Sound.play('splash'); shake(.2); } e.up = e.age < e.hold ? damp(e.up, 1, 13, dt) : damp(e.up, -.2, 9, dt); } if (e.age > e.hold + .6) e.gone = 1; e.y = lerp(-5.6, -.4, e.up); e.off = e.up < .55; e.ns = e.up < .5; m.rotation.z = Math.sin(G.T * 5 + e.ph) * .16; m.rotation.x = Math.sin(G.T * 3.4 + e.ph) * .12; e.near = 9; },

  /* ─── Nouveaux monstres ─── */
  piranha(e, dt, m) { // le banc ondule : chacun saute à son tour
    const j = Math.sin(e.age * 3 + e.ph), up = j > 0; if (up !== e.jp) { e.jp = up; if (e.z > -80) Parts.splash(e.x, e.z, .55); } e.y = up ? j * 2.6 : j * .4 - .15; e.off = e.y > 1.45; e.ns = e.y < -.35; m.rotation.x = -Math.cos(e.age * 3 + e.ph) * .75; m.userData.t.rotation.y = Math.sin(G.T * 16 + e.ph) * .6; },
  fox(e, dt, m) { // Baron Goupil : arrive par l'arrière, pille le convoi, nargue le joueur puis s'enfuit
    const u = m.userData, go = (tx, tz, kx, kz, mx, mz) => { e.vx = damp(e.vx, clamp((tx - e.x) * kx, -mx, mx), 7, dt); e.vz = clamp((tz - e.z) * kz, -mz, mz) - World.flow; }; e.rt = (e.rt || 0) + dt; let look = 0;
    if (!e.st) { const c = convoy[convoy.length - 1]; if (!c || e.rt > 7) { e.st = c ? 'go' : 'taunt'; e.rt = 0; } else { go(c.x, c.z + .4, 5, 3, 11, 15); if (Math.hypot(c.x - e.x, c.z - e.z) < 1.9) { const n = Math.min(3, Math.ceil(convoy.length / 2)); e.loot = convoy.splice(-n); for (const q of e.loot) Parts.feathers(q.x, 1.4, q.z, 6); Pop.show(T('stolen') + ' −' + n, boat.x, 4.4, boat.z, 'bad'); Sound.play('steal'); Sound.play('laugh'); haptic('medium'); e.st = 'run'; e.rt = 0; e.sd = boat.x > 0 ? -1 : 1; } } }
    else if (e.st === 'run') { go(clamp(boat.x + e.sd * 4.6, -LIMX, LIMX), -40, 6, 2, 13, 21); if (e.z < boat.z - 14) { e.st = 'taunt'; e.rt = 0; Sound.play('laugh'); } }
    else if (e.st === 'taunt') { look = PI; go(Math.sin(e.age * 1.35 + e.ph) * 6, -30 + Math.sin(e.age * 1.1) * 5, 3, 2.2, 8, 12); if (e.rt > (e.loot ? 9 : 4)) { e.st = 'go'; Sound.play('dash'); } }
    else { e.vz = -World.flow - 30; if (e.z < -112) e.gone = 1; }
    e.ang = PI - e.vx * .06; m.rotation.z = -e.vx * .05; e.y = Math.sin(G.T * 7) * .06 + .05; u.f.rotation.y = damp(u.f.rotation.y, look, 6, dt); u.f.position.y = look ? Math.abs(Math.sin(G.T * 9)) * .22 : 0; u.net.visible = !!e.loot;
    if (Math.random() < dt * 34) Parts.emit(e.x + rnd(-.5, .5), .4, e.z + 2.2, rnd(-2, 2), rnd(2, 5), rnd(3, 8), .5, .5, '#ffffff', 0, 12, 0, .9);
    if (e.loot) e.loot.forEach((c, i) => { c.m.position.set(e.x + (i - (e.loot.length - 1) / 2) * .8, .3 + Math.abs(Math.sin(G.T * 8 + i)) * .3, e.z + 3.9 + (i % 2) * .5); c.m.rotation.set(0, Math.sin(G.T * 9 + i) * .5, 0); });
    if (S.running && boat.dash > 0 && dist(e) < .2) smash(e); },
  bat(e, dt, m) { e.y = 1.35 + Math.sin(e.age * 3.4 + e.ph) * .5; e.vx = Math.cos(e.age * 2.1 + e.ph) * 6.4; m.rotation.z = -e.vx * .06; const f = Math.sin(G.T * 15 + e.ph) * .75; m.userData.w1.rotation.z = -f; m.userData.w2.rotation.z = f; },
  toad(e, dt, m) { // assis une seconde, puis bond vers le joueur : le cercle marque l'arrivée
    e.c = (e.c || 0) + dt; const th = m.userData.th, sit = 1.05, T = .85; if (!e.j) { e.vz = 0; th.scale.setScalar(1 + Math.max(0, Math.sin(e.c * 9)) * .35); m.scale.y = m.userData.bs * (e.c > sit - .22 ? .78 : 1); if (e.c > sit) { e.j = 1; e.c = 0; e.x0 = e.x; e.tx = clamp(e.x + clamp(boat.x - e.x, -4.4, 4.4) * rnd(.55, 1), -LIMX, LIMX); if (e.z > -80) { Sound.play('croak'); Parts.splash(e.x, e.z, 1); } } }
    else { const t = Math.min(1, e.c / T); e.vz = 7; e.x = lerp(e.x0, e.tx, t); e.y = Math.sin(t * PI) * 3.2; m.scale.y = m.userData.bs * 1.12; m.rotation.x = -Math.cos(t * PI) * .4; if (t >= 1) { e.j = 0; e.c = 0; e.y = 0; m.rotation.x = 0; if (e.z > -80) { Parts.splash(e.x, e.z, 1.7); Sound.play('splash'); Decals2.push({ t: DEC.ring, x: e.x, z: e.z, r: 1, vr: 9, a: .8, c: '#d8f07a', k: 1.4, l: .4, m: .4 }); } } }
    e.off = e.y > 1.9; e.ang = clamp((boat.x - e.x) * .05, -.4, .4); },
  ghost(e, dt, m) { // alterne transparent (inoffensif, intouchable) et solide
    const c = e.age % 3.3, on = c > 1.7, bl = c > 1.35 && !on && Math.sin(G.T * 40) > 0; e.off = e.ns = !on; e.y = .35 + Math.sin(G.T * 2.2 + e.ph) * .25; e.vx = damp(e.vx, clamp(boat.x - e.x, -1, 1) * (on ? .8 : 3.6), 3, dt); m.rotation.z = -e.vx * .05 + Math.sin(G.T * 1.7 + e.ph) * .06;
    const b = m.userData.b, M = on || bl ? MAT : MATG; b.userData.mat = M; if (!(e.fl > 0)) b.material = M; if (on && !e.s1) { e.s1 = 1; if (e.z > -70) Parts.burst(e.x, 1.4, e.z, 8, { c: ['#bff6ff'], v: 5, l: .4, s: .4, add: 1, g: 0 }); } else if (!on) e.s1 = 0; },
  witch(e, dt, m) { // tient la distance et lance ses potions
    const u = m.userData; e.vx = damp(e.vx, Math.sin(e.age * .9 + e.ph) * 3.4, 2, dt); e.ang = e.vx * .06; if (e.z > -42 && e.age < 15) e.vz = damp(e.vz, -World.flow + 2, 2.4, dt); else e.vz = damp(e.vz, 3, 1, dt); u.st.rotation.y = G.T * 2.6; u.w.rotation.x = Math.sin(G.T * 2) * .08; e.y = Math.sin(G.T * 2 + e.ph) * .12;
    if (Math.random() < dt * 9) Parts.emit(e.x + rnd(-.6, .6), 1.4, e.z + rnd(-.5, .5), 0, 1.8, 0, .7, .4, '#9dff5a', 1.4, -1); e.shot -= dt; if (e.shot < 0 && e.z > -72 && e.z < boat.z - 14) { e.shot = 3.1; mortar(boat.x + boat.vx * .25, boat.z, 2.1, 1.55, { c: '#ff4fb0', f: [e.x, e.z] }); if (S.level > 11) mortar(boat.x + pick([-5, 5]), boat.z - 1, 2.1, 1.75, { c: '#ff4fb0', f: [e.x, e.z] }); Sound.play('splash'); } },
  iceberg(e, dt, m) { if (Math.abs(e.x) > RIVER - 3) e.vx = -Math.sign(e.x) * Math.abs(e.vx); e.ang += dt * .12; e.y = Math.sin(G.T * 1.2 + e.ph) * .1; m.rotation.z = Math.sin(G.T * .9 + e.ph) * .05; },
  icebit(e, dt, m) { e.vx *= 1 - 1.3 * dt; e.ang += dt * 1.4; e.y = Math.sin(G.T * 2 + e.ph) * .1; },
  yeti(e, dt, m) { // sur son bloc de glace : il lève les bras, puis lance
    e.vz = damp(e.vz, e.z > -52 ? -World.flow * .42 : 0, 1.5, dt); e.vx = Math.sin(e.age * .6 + e.ph) * .8; const a = m.userData.a; e.shot -= dt; const w = e.shot < .55 && e.z > -90; a.rotation.x = damp(a.rotation.x, w ? -.55 : .35, w ? 7 : 16, dt); m.rotation.z = Math.sin(G.T * 1.4 + e.ph) * .04;
    if (e.shot < 0) { e.shot = 2.5; if (e.z > -88 && e.z < boat.z - 20) { const v = World.flow + 8, tt = (boat.z - e.z - 2) / v; add('snowball', e.x, e.z + 2.6, { vz: 8, vx: clamp((boat.x - e.x) / tt, -4.6, 4.6), y: .6 }); Sound.play('smash'); } } },
  snowball(e, dt, m) { e.y = .55 + Math.abs(Math.sin(e.age * 7)) * .3; m.rotation.x = e.age * 9; if (Math.random() < dt * 22) Parts.emit(e.x + rnd(-.6, .6), .4, e.z - .8, 0, 2, 0, .5, .5, '#ffffff', 0, 8, 0, .9); if (Math.abs(e.x) > LIMX) e.vx *= -1; },
  scarab(e, dt, m) { e.vx = 0; e.x = clamp(e.cx + Math.sin(e.age * 1.25 + e.g.ph) * 3.6 + e.dx, -RIVER + 1, RIVER - 1); e.y = 1.15 + Math.sin(e.age * 4 + e.ph) * .15; m.rotation.z = -Math.cos(e.age * 1.25 + e.g.ph) * .3; const f = Math.sin(G.T * 40 + e.ph) * .7; m.userData.w1.rotation.z = -f - .3; m.userData.w2.rotation.z = f + .3; },
  mummy(e, dt, m) { const u = m.userData; if (e.dn > 0) { e.dn -= dt; e.off = e.ns = true; u.body.rotation.x = damp(u.body.rotation.x, -1.45, 9, dt); e.vx = 0; if (e.dn <= 0) { e.off = e.ns = false; Sound.play('eaten'); Parts.burst(e.x, 1.4, e.z, 12, { c: ['#efe2c2', '#ffe03a'], v: 6, l: .6, s: .4 }); } } else { u.body.rotation.x = damp(u.body.rotation.x, Math.sin(G.T * 2.4 + e.ph) * .07, 7, dt); u.body.rotation.z = Math.sin(G.T * 3.1 + e.ph) * .1; e.vx = damp(e.vx, clamp(boat.x - e.x, -1, 1) * 2.6, 2, dt); e.off = e.ns = false; } u.a.rotation.x = Math.sin(G.T * 3 + e.ph) * .12; e.ang = e.vx * .08; e.y = Math.sin(G.T * 1.8 + e.ph) * .07; },
  puffer(e, dt, m) { // gonfle puis éclate en épines si on le laisse faire
    e.y = Math.sin(G.T * 2.6 + e.ph) * .12; e.vx = Math.sin(e.age * 1.3 + e.ph) * 1.3; if (e.z > boat.z - (World.flow * 1.25 + 10)) e.inf = (e.inf || 0) + dt / 1.2; const k = e.inf || 0; e.r = .8 + k * .65; m.scale.setScalar(m.userData.bs * (1 + k * .85 + (k > 0 ? Math.sin(G.T * 30) * .05 * k : 0))); if (k > .35 && !(e.fl > 0) && Math.sin(G.T * 26) > .55) { e.fl = .05; Pool.flash(m, true); }
    if (k >= 1) { e.gone = 1; for (let i = 0; i < 9; i++) { const a = (i + .5) / 9 * TAU; eb.add(e.x, e.z, Math.sin(a) * 10, Math.cos(a) * 10 + World.flow * .35, { l: 2.6, r: .4, k: .8 }); } Parts.burst(e.x, .8, e.z, 20, { c: ['#ffb52e', '#fff6dc', '#ff4d3a'], v: 11, l: .6, s: .5, add: 1, g: 5 }); Sound.play('boom'); shake(.2); } },
  crab(e, dt, m) { if (Math.abs(e.x) > 6.6 && Math.sign(e.vx) === Math.sign(e.x)) e.vx *= -1; e.y = Math.abs(Math.sin(e.age * 9)) * .16; const u = m.userData, c = Math.sin(e.age * 5) * .35; u.c1.rotation.y = c - .1; u.c2.rotation.y = -c + .1; u.c1.rotation.x = u.c2.rotation.x = -.2 + Math.sin(e.age * 5) * .18; m.rotation.z = -e.vx * .015; },
  jelly(e, dt, m) { // deux méduses reliées par un arc : 1,3 s allumé, 1,3 s éteint
    e.x = clamp(e.cx + Math.sin(e.age * .8 + e.ph) * 2, -RIVER + 4.3, RIVER - 4.3); const h = 3.1, c = (e.age + e.ph) % 2.6, on = c < 1.3; e.pre = !on && c > 2.25; if (on && !e.on && e.z > -60 && e.z < 6) Sound.play('zap'); e.on = on; const p = 1 + Math.sin(G.T * 4 + e.ph) * .07; for (const [q, s] of [[m.userData.a, -1], [m.userData.b, 1]]) { q.position.set(s * h, Math.sin(G.T * 2.4 + s) * .15, 0); q.scale.set(p, 2 - p, p); } e.segs = [[e.x - h, e.z], [e.x + h, e.z]]; if (on) for (let i = -2; i < 3; i++) e.segs.push([e.x + i * 1.05, e.z]); },
  spider(e, dt, m) { // tombe du plafond le long de son fil
    if (e.z > -66) e.dr = Math.min(1, (e.dr || 0) + dt / 1.1); const k = e.dr || 0; e.y = lerp(17, 1.25, 1 - Math.pow(1 - k, 3)) + Math.sin(e.age * 3) * .2 * k; e.x = clamp(e.cx + Math.sin(e.age * 1.7 + e.ph) * 3.2 * k, -LIMX, LIMX); e.off = e.y > 3; e.ns = e.y > 5; e.ang = Math.sin(e.age * 2) * .2; m.rotation.z = Math.sin(e.age * 1.7 + e.ph + 1.5) * .18; },
  drone(e, dt, m) { e.vx = damp(e.vx, clamp(boat.x - e.x, -1, 1) * 3.4, 2, dt); e.y = 3.5 + Math.sin(G.T * 3 + e.ph) * .2; m.rotation.z = -e.vx * .06; m.rotation.x = .12; for (const r of m.userData.R) r.rotation.y = G.T * 34; e.shot -= dt; if (e.shot < 0 && e.z > -50 && e.z < boat.z - 3) { e.shot = .62; mortar(e.x, e.z + 7, 1.75, .85, { c: '#ff3b5e', f: [e.x, e.z] }); } },
  laser(e, dt, m) { // barrière partielle : clignote, puis s'éteint
    const c = (e.age + e.ph) % 2.7, on = c < 1.35; e.pre = !on && c > 2.3; if (on && !e.on && e.z > -60 && e.z < 6) Sound.play('zap'); e.on = on; m.userData.a.position.x = e.x0 - e.x; m.userData.b.position.x = e.x1 - e.x; e.segs = [[e.x0, e.z], [e.x1, e.z]]; if (on) for (let x = e.x0 + .95; x < e.x1; x += .95) e.segs.push([x, e.z]); },
  imp(e, dt, m) { e.vx = Math.cos(e.age * 1.9 + e.ph) * 7.4; e.ang = e.vx * .08; m.rotation.z = -e.vx * .045; e.y = .1 + Math.abs(Math.sin(e.age * 3.8)) * .25; if (Math.random() < dt * 20) Parts.emit(e.x + rnd(-.3, .3), .3, e.z - 1.6, rnd(-1, 1), 2, -2, .45, .7, '#ff3b1f', 2.2); e.shot -= dt; if (e.shot < 0 && e.z > -70 && e.z < boat.z - 21) { e.shot = 2.5; enemyShot(e.x, e.z + 1.6, 18); } },
  geyser(e, dt, m) { // bouillonne (cercle), puis jaillit
    const c = (e.age + e.ph) % 2.9, on = c > 1.6; e.warn = !on && c > .5; if (on && !e.on && e.z > -80 && e.z < 8) { Sound.play('fire'); Parts.splash(e.x, e.z, 1.6); } e.on = on; e.up = damp(e.up || 0, on ? 1 : 0, on ? 14 : 8, dt); e.off = e.up < .4; const u = m.userData.c; u.visible = e.up > .03; u.scale.set(1 + Math.sin(G.T * 21) * .07, Math.max(.02, e.up), 1 + Math.cos(G.T * 18) * .07); if ((on || e.warn) && Math.random() < dt * (on ? 40 : 14)) Parts.emit(e.x + rnd(-.8, .8), on ? rnd(2, 6) : .3, e.z + rnd(-.8, .8), rnd(-3, 3), on ? rnd(2, 6) : 3, rnd(-2, 2), .6, on ? .9 : .45, pick(['#ff7a2f', '#ffc23f']), 2.6, 9); }
};

/* À la destruction : renvoie vrai si le monstre s'en sort ou s'occupe lui-même de sa fin */
const DIE = {
  mummy(e) { if (e.rev) return false; e.rev = 1; e.dn = 1.5; e.hp = Math.ceil(e.max * .5); e.fl = .12; Pool.flash(e.m, true); Sound.play('eaten'); Parts.burst(e.x, 1.4, e.z, 14, { c: ['#efe2c2', '#cdb98c'], v: 7, l: .8, s: .5 }); return true; },
  iceberg(e) { for (const s of [-1, 1]) add('icebit', clamp(e.x + s * 1.2, -LIMX, LIMX), e.z, { vx: s * 4.6, vz: rnd(-1, 1.5) }); ice(e.x, e.z, 26, 1); },
  icebit(e) { ice(e.x, e.z, 12, .6); }, snowball(e) { ice(e.x, e.z, 14, .6); },
  scarab(e) { const g = e.g; if (++g.k === g.n) { addScore(10, e.x, 4, e.z, 'huge'); Pop.show(T('swarmDone'), e.x, 6, e.z, 'gold'); gain(30, 14); Sound.play('gold'); } },
  fox(e) { loot(e); add('crate', clamp(e.x, -LIMX, LIMX), e.z, { pow: pick(POWS) }); Pop.show(T('back'), e.x, 5, e.z, 'gold'); Sound.play('ready'); }
};
const ice = (x, z, n, k) => { Parts.burst(x, .9, z, n, { c: ['#d6f1ff', '#ffffff', '#8fd6f5'], v: 11 * k + 3, up: 1.3, l: .9, s: .6 }); Sound.play('smash'); };
// Goupil lâche les poussins volés : ils repartent vers le joueur
function loot(e) { if (!e.loot) return; e.loot.forEach((c, i) => { Pool.put(c.m); add('chick', clamp(e.x + (i - 1) * 1.6, -LIMX, LIMX), e.z + 1, { pts: c.pts, lost: 1, vx: (i - 1) * 5, vz: -4, safe: .2 }); }); e.loot = null; }
