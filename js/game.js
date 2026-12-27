/* ══════════════════════════════════════════════════════════════
   HORMUZ 3D — le jeu : pilotage, rencontres, combat, boss, caméra
   ══════════════════════════════════════════════════════════════ */
'use strict';
let S = { running: false, score: 0, lives: 1, level: 1, gameSeconds: 0 }; // partie en cours
let MAX_LIVES = 1, nextFrancBonus = FRANC_BONUS, paused = false;
const G = { mode: 'menu', ts: 1, stop: 0, slowmo: 0, shake: 0, camK: 0, camA: .5, fov: 0, wave: null, dead: 0, dist: 0, T: 0 };
const boat = { x: 0, z: 0, vx: 0, vz: 0, m: null, inv: 0, dash: 0, dx: 0, sink: 0, roll: 0, flap: 0, fire: 0 };
const E = [];              // tout ce qui flotte, nage ou vole
let boss = null, subs = [], marks = [], convoy = [];
let pb, eb, tb;            // tirs du joueur, tirs ennemis, torpilles alliées
const lvStart = l => PTS_LVL / 2 * l * (l - 1);                 // score qui ouvre le niveau l
const getLv = () => { let l = 1; while (l < MAX_LVL && S.score >= lvStart(l + 1)) l++; return l; };
const isMS = () => getLv() >= MAX_LVL;

/* ─── Fiche de chaque rencontre ───
   r rayon · lx/lz demi-longueur · hp résistance · hurt blesse · sm fracassable au turbo · foam écume */
const K = {
  chick: { r: .85, foam: 1.15, good: 1 }, gold: { r: 1.2, foam: 1.6, good: 1 }, crate: { r: 1.35, foam: 1.7, good: 1 }, candy: { r: 1.2, foam: 1.4, good: 1 },
  rock: { r: 1.25, foam: 2.1, hurt: 1, sm: 1, hard: 1 }, trunk: { r: .5, lx: 2.3, hp: 3, foam: 0, hurt: 1, sm: 1 }, croco: { r: .62, lz: 1.7, hp: 3, foam: 2, hurt: 1, eat: 1, pts: 1 },
  mine: { r: .85, hp: 2, foam: 1.3, hurt: 1, sm: 1, boom: 4.2, pts: 1 }, hippo: { r: 1.25, lz: .8, hp: 7, foam: 2.2, hurt: 1, eat: 1, pts: 2 }, enemy: { r: 1.15, lz: 1.6, hp: 5, foam: 2.6, hurt: 1, pts: 2 },
  hunter: { r: 1.15, lz: 1.6, hp: 6, foam: 2.6, hurt: 1, pts: 3 }, barrel: { r: .7, hp: 2, foam: 1.1, hurt: 1, sm: 1, boom: 6, pts: 1 }, turtle: { r: 1, hp: 4, foam: 1.6, hurt: 1, pts: 1 },
  shark: { r: .7, lz: 1.8, hp: 5, foam: 1.7, hurt: 1, eat: 1, pts: 2 }, snake: { r: .5, hp: 4, foam: 0, hurt: 1, eat: 1, pts: 2 }, eagle: { r: .8, lx: 1, hp: 3, foam: 0, hurt: 1, air: 1, pts: 2 },
  whirl: { r: 3.4, foam: 0 }, current: { r: 0, foam: 0 }, island: { r: 3.1, foam: 5, hurt: 1, hard: 1, solid: 1 }, gate: { r: 0, foam: 0 }, tentacle: { r: .95, hurt: 1, hp: 6, foam: 0, stay: 1 }
};
const POWS = ['shield', 'multi', 'magnet', 'slow'];
const SHOOT = e => { const k = K[e.t]; return k.hp && !e.dead && !(e.t === 'hippo' && e.up < .5) && !(e.t === 'tentacle' && e.up < .5) && !(e.t === 'eagle' && e.y > 5); };

function add(t, x, z, o = {}) {
  const k = K[t], lv = getLv(), hp = k.hp ? Math.round(k.hp * (1 + (lv - 1) * .13)) : 0;
  const e = { t, x, z, y: 0, vx: 0, vz: 0, ang: 0, r: k.r, lx: k.lx || 0, lz: k.lz || 0, hp, max: hp, near: 9, ph: rnd(TAU), age: 0, fl: 0, foam: k.foam, ...o };
  e.m = Pool.get(t, e); if (t === 'trunk') { e.lx *= e.sc || 1; e.m.scale.setScalar(e.sc || 1); }
  place(e); E.push(e); return e;
}
function kill(i) { const e = E[i]; if (e.fl > 0) Pool.flash(e.m, false); Pool.put(e.m); E.splice(i, 1); }
function drop(e) { const i = E.indexOf(e); if (i >= 0) kill(i); }
function place(e) { e.m.position.set(e.x, e.y, e.z); e.m.rotation.y = e.ang; }
const flowBase = () => 12 + (getLv() - 1) * 1.15 + Math.min(9, (S.msT || 0) * .045); // la mort subite accélère sans cesse

/* ─── Apparitions ─── */
const MAXN = { hippo: 1, croco: 2, shark: 2, snake: 1, eagle: 1, hunter: 2, enemy: 2, mine: 4, barrel: 3, whirl: 1, island: 1, turtle: 2, rock: 5, trunk: 3, current: 1 };
const Spawn = {
  obs: 0, chk: 0, crt: 0, lx: 0,
  reset() { const s = World.S; this.obs = s + 26; this.chk = s + 4; this.crt = s + 34; this.lx = 0; },
  soft: () => getLv() > 1 ? 0 : smooth(40, 4, S.gameSeconds),     // départ en douceur : 1 → 0 pendant les 40 premières secondes
  x(m = 1.6) { let x, n = 0; do { x = Math.random() < .3 * (1 - this.soft()) ? clamp(boat.x + rnd(-2, 2), -LIMX, LIMX) : rnd(-RIVER + m, RIVER - m); } while (Math.abs(x - this.lx) < 3.4 && n++ < 6); return this.lx = x; },
  step() {
    const lv = getLv(), s = World.S, Z = -128;
    if (s > this.chk) { this.chicks(lv, Z); this.chk = s + rnd(66, 88) + lv * 1.6; }
    if (s > this.crt) { const first = !S.crate1; S.crate1 = 1; add('crate', first ? rnd(-3, 3) : this.x(), Z, { pow: first ? 'shield' : pick(boss ? ['shield', 'multi', 'multi'] : POWS) }); this.crt = s + rnd(260, 360); }
    if (s > this.obs) { this.obs = s + (lerp(17, 12.2, (lv - 1) / 10) - Math.min(3, (S.msT || 0) * .012)) * (boss ? 2.6 : 1) * (1 + this.soft() * .9) * rnd(.75, 1.25); this.obstacle(lv, Z); }
  },
  chicks(lv, Z) {
    const pts = () => { const r = Math.random(); return lv >= 5 && r < .1 ? 4 : r < .22 ? 3 : r < .5 ? 2 : 1; }, r = Math.random(), x = this.x(2.2);
    if (Math.random() < .055) { add('gold', x, Z); return; }
    if (r < .3) for (let i = 0; i < 3; i++) add('chick', x, Z - i * 4, { pts: 1 });
    else if (r < .55) { const d = x > 0 ? -1 : 1; for (let i = 0; i < 4; i++) add('chick', clamp(x + d * i * 1.8, -LIMX, LIMX), Z - i * 3.8, { pts: i === 3 ? 2 : 1 }); }
    else if (r < .72) { for (let i = 0; i < 5; i++) add('chick', clamp(x + Math.sin(i * 1.1) * 2.6, -LIMX, LIMX), Z - i * 4, { pts: 1 }); }
    else if (r < .86 && lv >= 2) { const c = clamp(x, -5, 5); add('chick', c, Z, { pts: lv >= 5 ? 4 : 3 }); add('mine', c - 3.4, Z, { still: 1 }); add('mine', c + 3.4, Z, { still: 1 }); }
    else for (let i = 0; i < 2; i++) add('chick', clamp(x + rnd(-2, 2), -LIMX, LIMX), Z - i * 6, { pts: pts() });
  },
  obstacle(lv, Z) {
    const w = []; const P = (t, n) => { for (let i = 0; i < n; i++) w.push(t); };
    if (boss) { P('rock', 3); P('trunk', 2); if (lv > 5) P('mine', 2); } else {
      P('rock', 4); P('trunk', 3); P('croco', 3); P('row', lv >= 2 ? 2 : 0);
      if (lv >= 2) P('mine', 3); if (lv >= 3) P('hippo', 3); if (lv >= 4) { P('enemy', 3); P('current', 1); P('barrel', 3); P('turtle', 2); } if (lv >= 5) { P('whirl', 2); P('snake', 2); } if (lv >= 6) P('hunter', 3);
      if (lv >= 7) { P('candy', 1); P('shark', 3); } if (lv >= 8) P('island', 2); if (lv >= 10) P('eagle', 3); if (lv >= 11) P('hunter', 2);
    }
    const on = {}; for (const e of E) if (e.z < 10) on[e.t] = (on[e.t] || 0) + 1;
    const L = w.filter(t => !MAXN[t] || (on[t] || 0) < MAXN[t]); if (!L.length) return; const t = pick(L);
    if (t === 'row') { // barrage de rochers avec un passage
      const gap = rnd(-5, 5); for (let x = -RIVER + 1.2; x < RIVER; x += 2.75) if (Math.abs(x - gap) > 3) add('rock', x + rnd(-.4, .4), Z + rnd(-1.2, 1.2), { v: rnd(3) }); add('chick', gap, Z, { pts: 2 }); this.obs += 9; return;
    }
    if (t === 'rock') add('rock', this.x(), Z, { v: rnd(3) });
    else if (t === 'trunk') { const sc = rnd(.75, 1.15); add('trunk', this.x(3.2), Z, { sc, ang: rnd(-.6, .6), vx: rnd(-.7, .7), rs: rnd(-.12, .12) }); }
    else if (t === 'croco') add('croco', this.x(), Z, { vz: rnd(1, 3.5) });
    else if (t === 'mine') { const n = lv >= 6 && Math.random() < .4 ? 3 : 1, x = this.x(); for (let i = 0; i < n; i++) add('mine', clamp(x + (i - 1) * 4.2 * (n > 1), -LIMX, LIMX), Z - Math.abs(i - 1) * 3 * (n > 1), { amp: rnd(1, 2.4) }); }
    else if (t === 'hippo') add('hippo', this.x(2.4), Z, { up: 0, pop: rnd(-46, -30) });
    else if (t === 'enemy') add('enemy', this.x(2.4), Z, { vz: 1.5, shot: rnd(1.5, 3) });
    else if (t === 'hunter') add('hunter', this.x(2.4), Z, { vz: 0, shot: rnd(1, 2), smart: lv >= 10 });
    else if (t === 'barrel') { const x = this.x(); for (let i = 0; i < (lv > 6 ? 3 : 2); i++) add('barrel', clamp(x + rnd(-2.4, 2.4), -LIMX, LIMX), Z - i * 3.2); }
    else if (t === 'turtle') add('turtle', this.x(), Z, { vx: rnd(-1.6, 1.6), vz: 1 });
    else if (t === 'whirl') add('whirl', clamp(this.x(4), -5.4, 5.4), Z);
    else if (t === 'snake') add('snake', 0, Z, { ax: rnd(3.5, 6), vz: 2.5, H: [] });
    else if (t === 'candy') add('candy', this.x(), Z);
    else if (t === 'shark') { if (lv >= 9 && Math.random() < .45) { add('shark', this.x(), 30, { back: 1, ang: PI }); UI.warnBack(); } else add('shark', this.x(), Z, { vz: 4 }); }
    else if (t === 'island') { add('island', rnd(-2.4, 2.4), Z, { ang: rnd(-.5, .5) }); this.obs += 12; }
    else if (t === 'eagle') { const d = Math.random() < .5 ? -1 : 1; add('eagle', d * 24, -58, { d, y: 11, st: 0 }); }
    else if (t === 'current') add('current', rnd(-3, 3), Z, { d: Math.random() < .5 ? -1 : 1, hw: 5, hl: 9 });
  }
};

/* ─── Partie ─── */
function startGame() {
  Sound.init(); clearRun(); MAX_LIVES = hasFranc ? 10 : 1; nextFrancBonus = FRANC_BONUS; paused = false;
  S = { running: true, lives: MAX_LIVES, score: 0, level: 1, gameSeconds: 0, combo: 0, mult: 1, ct: 0, best: 0, saved: 0, kills: 0, en: 100, crow: 0, shield: 0, multi: 0, magnet: 0, slow: 0, rec: getTop3()[0] || 0, recDone: false, tip: 0 };
  Object.assign(boat, { vx: 0, vz: 0, inv: 1.5, dash: 0, sink: 0, tx: null, fire: 0 }); In.reset();
  if (World.bi !== 0) World.reset(0); else { World.hour = 16; World.weather = { type: 'clear', t: 0, k: 0 }; }
  G.mode = 'play'; G.dead = 0; G.ts = 1; G.slowmo = 0; G.runs = +store.get('hz_runs', 0); store.set('hz_runs', G.runs + 1);
  Spawn.reset(); World.prepare(1); Sound.bi = 0; Sound.inten = .1; Sound.boss = false; Sound.muffle(false); Sound.play('crow'); boat.flap = 1.2; UI.start();
}
function clearRun() { while (E.length) kill(0); for (const c of convoy) Pool.put(c.m); convoy = []; for (const s of subs) Pool.put(s.m); subs = []; marks = []; if (boss) { Pool.flash(boss.m, false); Pool.put(boss.m); boss = null; } pb.clear(); eb.clear(); tb.clear(); G.wave = null; Parts.clear(); UI.boss(null); }
function toMenu() { clearRun(); S.running = false; paused = false; G.mode = 'menu'; G.dead = 0; boat.sink = 0; boat.dash = 0; boat.inv = 0; G.ts = 1; World.reset(0); Sound.boss = false; Sound.inten = 0; Sound.bi = 0; Sound.muffle(false); UI.menu(); }
function gameOver() {
  S.running = false; G.mode = 'over'; G.dead = .001; G.slowmo = 1.1; Sound.boss = false; Sound.muffle(true); Sound.play('bigboom'); Sound.play('over'); haptic('error');
  Parts.boom(boat.x, 1.2, boat.z, 2); Parts.feathers(boat.x, 2, boat.z, 26, ['#ff9a3c', '#0fb5a6', '#1f5bff']); saveScore(); UI.over();
}
function togglePause(force) { if (!S.running) return; paused = force === undefined ? !paused : force; if (paused) Sound.muffle(true); else { Sound.muffle(false); if (G.T - (S.res ?? -9) > 5) { S.res = G.T; G.ts = .12; G.slowmo = Math.max(G.slowmo, .7); } } UI.pause(paused); }

function addScore(n, x, y, z, cls) {
  S.score += n; if (x !== undefined) Pop.show('+' + n, x, y, z, cls);
  while (hasFranc && S.score >= nextFrancBonus) { nextFrancBonus += FRANC_BONUS; if (S.lives < MAX_LIVES) { S.lives++; Pop.show(T('life'), boat.x, 4, boat.z, 'life'); Sound.play('gold'); } }
  if (!S.recDone && S.rec > 0 && S.score > S.rec) { S.recDone = true; UI.toast(T('newRec'), 'gold'); Sound.play('gold'); }
}
function comboUp(n = 1) { S.combo += n; S.ct = COMBO_TIME; const m = S.combo >= 40 ? 5 : S.combo >= 22 ? 4 : S.combo >= 10 ? 3 : S.combo >= 3 ? 2 : 1; if (m > S.mult) { S.mult = m; UI.combo(true); Sound.play('ready'); haptic('light'); } S.best = Math.max(S.best, S.combo); }
const gain = (en, cr) => { S.en = Math.min(100, S.en + en); const b = S.crow; S.crow = Math.min(100, S.crow + cr); if (b < 100 && S.crow >= 100) { Sound.play('ready'); haptic('success'); UI.crowReady(); } };

function save(e) { // un poussin est sauvé
  const n = e.lost ? 1 : e.pts; comboUp(); S.saved++; addScore(n * S.mult, e.x, 2.4, e.z, S.mult > 1 ? 'gold' : ''); Sound.play('chick', S.combo - 1); haptic('light'); gain(9, 2.2 + n); Parts.feathers(e.x, 1, e.z, 7); boat.flap = Math.max(boat.flap, .4);
  if (convoy.length < 9) { const m = Pool.get('chick', { pts: e.pts }); m.scale.setScalar(.92); convoy.push({ m, pts: e.pts, x: e.x, z: e.z, h: 0, j: 1 }); }
}
function take(e) { // bonus ramassé
  const t = e.t; if (t === 'chick') return save(e);
  Parts.burst(e.x, 1.4, e.z, 20, { c: ['#ffffff', '#ffe37a'], v: 9, l: .6, s: .34, add: 1, g: 6 }); haptic('success');
  if (t === 'gold') { comboUp(2); S.saved++; addScore(10, e.x, 3, e.z, 'huge'); if (S.lives < MAX_LIVES) { S.lives++; Pop.show(T('life'), boat.x, 4.6, boat.z, 'life'); } gain(40, 20); Sound.play('gold'); }
  else if (t === 'candy') { boat.inv = Math.max(boat.inv, 5); boat.star = 5; UI.toast(T('candy'), 'pink'); Sound.play('power'); }
  else { const p = e.pow; if (p === 'shield') S.shield = 1; else S[p] = p === 'slow' ? 6 : 11; UI.toast(T(p), p); Sound.play('power'); }
}
function explode(x, z, r, by) { // explosion en chaîne
  Parts.boom(x, .8, z, r / 5); Decals2.push({ t: DEC.ring, x, z, r: 1, vr: r * 3.2, a: 1, c: '#ffb060', k: 2.4, l: .35, m: .35 }); Sound.play('boom'); shake(.35);
  for (const o of E.slice()) if (o !== by && !o.dead && K[o.t].hp && Math.hypot(o.x - x, o.z - z) < r + o.r) hurtE(o, 5, true);
  if (!K[by?.t]?.good && Math.hypot(boat.x - x, boat.z - z) < r * .52) hitBoat();
}
function hurtE(e, d, chain) {
  if (e.dead || !e.hp) return; e.hp -= d; if (e.hp > 0) { e.fl = .07; Pool.flash(e.m, true); Sound.play('hit'); return; } destroy(e, chain);
}
function destroy(e, silent) {
  if (e.dead) return; e.dead = 1; const k = K[e.t]; S.kills++; if (S.ct > 0) S.ct = Math.min(COMBO_TIME, S.ct + 1.2); gain(5, 1.8);
  if (k.pts) addScore(k.pts, e.x, 2.6, e.z, 'kill'); const x = e.x, z = e.z, t = e.t, y = Math.max(.8, e.y); drop(e);
  if (k.boom) { explode(x, z, k.boom, { t: 'chick' }); return; }
  if (t === 'trunk') { Parts.burst(x, .6, z, 16, { c: ['#8a5530', '#e8bd86', '#6b3f20'], v: 8, l: .9, s: .5 }); Sound.play('smash'); return; }
  if (t === 'eagle') Parts.feathers(x, y, z, 18, ['#ffffff', '#7a4a2c', '#4a2c1a']); else if (t === 'enemy' || t === 'hunter' || t === 'barrel') Parts.boom(x, 1, z, 1.15); else { Parts.splash(x, z, 1.5); Parts.burst(x, 1, z, 9, { c: ['#ffffff', '#ffe9a8'], v: 7, l: .5, s: .5, add: 1, g: 4 }); }
  Sound.play(t === 'enemy' || t === 'hunter' ? 'boom' : 'splash'); shake(.16);
  if ((t === 'enemy' || t === 'hunter') && Math.random() < .3) add('crate', x, z, { pow: pick(POWS) });
}
function hitBoat(force) {
  if (!S.running || boat.inv > 0 || boat.dash > 0) return false;
  Sound.play('hurt'); haptic('heavy'); shake(1); Gfx.hit = 1; Parts.boom(boat.x, .8, boat.z + .6, .34); G.stop = .09;
  if (S.shield) { S.shield = 0; boat.inv = 1.6; Sound.play('shield'); Parts.burst(boat.x, 1.4, boat.z, 26, { c: ['#38e8ff', '#ffffff'], v: 12, l: .7, s: .4, add: 1, g: 3 }); return true; }
  S.lives--; S.combo = 0; S.mult = 1; S.ct = 0; UI.combo(false); if (S.lives <= 0) { S.lives = 0; UI.hud(true); gameOver(); return true; }
  boat.inv = 3.2; boat.vz += 9; eb.clear();
  if (convoy.length) { Pop.show(T('lost'), boat.x, 4, boat.z, 'bad'); convoy.forEach(c => { Pool.put(c.m); const a = rnd(TAU); add('chick', clamp(c.x + Math.cos(a) * 1.5, -LIMX, LIMX), Math.min(c.z, boat.z) - 3, { pts: c.pts, lost: 1, vx: Math.cos(a) * 7, vz: -World.flow - rnd(8, 17), safe: .5 }); }); convoy = []; }
  return true;
}
const shake = v => { if (!calm) G.shake = Math.min(1.2, Math.max(G.shake, v)); };

/* ─── Turbo et Cocorico ─── */
function dash() {
  if (!S.running || paused || boat.dash > 0) return; if (S.en < 30) { Sound.play('deny'); UI.deny(); return; }
  S.en -= 30; boat.dash = .5; const d = In.dir(); boat.dx = Math.abs(d) > .25 ? Math.sign(d) : 0; Sound.play('dash'); haptic('medium'); Parts.splash(boat.x, boat.z + 2, 1.4); G.fov = 1; S.dashed = 1;
}
function crow() {
  if (!S.running || paused || S.crow < 100) { if (S.running && !paused) Sound.play('deny'); return; }
  S.crow = 0; S.crowed = 1; boat.flap = 1.8; boat.inv = Math.max(boat.inv, 1.4); G.wave = { r: 1, x: boat.x, z: boat.z, b: 0 }; Sound.play('crow'); haptic('success'); shake(.7); G.slowmo = .35; UI.toast(T('crow'), 'gold'); eb.clear(); boomLight.color.set('#ffd23f'); boomLight.position.set(boat.x, 5, boat.z); boomLight.intensity = 900;
}

/* ─── Tir automatique ─── */
function autoFire(dt) {
  boat.fire -= dt; if (boat.fire > 0 || boat.sink) return; const lv = getLv(); let tg = null, bs = 1e9;
  for (const e of E) if (SHOOT(e) && e.z < boat.z - 2 && e.z > boat.z - 72) { const s = Math.abs(e.x - boat.x) * 3.2 + (boat.z - e.z) * .5 + (e.t === 'trunk' ? 14 : 0); if (Math.abs(e.x - boat.x) < 5.5 && s < bs) { bs = s; tg = e; } }
  if (boss && boss.hit && boss.z < boat.z - 3 && (!tg || bs > 22)) tg = boss; if (!tg) return;
  const n = (lv >= 9 ? 3 : lv >= 4 ? 2 : 1) + (S.multi > 0 ? 2 : 0), sp = 74, dz = boat.z - 2.4 - tg.z, a0 = clamp(Math.atan2(tg.x + (tg.vx || 0) * dz / sp - boat.x, dz), -.3, .3);
  for (let i = 0; i < n; i++) { const o = i - (n - 1) / 2, a = a0 + (S.multi > 0 ? o * .085 : 0); pb.add(boat.x + o * .5, boat.z - 2.6, Math.sin(a) * sp, -Math.cos(a) * sp, { l: 1.15, r: .5 }); }
  Parts.emit(boat.x, 1.1, boat.z - 2.9, 0, 0, 0, .07, 1.7, '#8ff3ff', 2.5); Sound.play('shoot'); boat.fire = lerp(.46, .24, (lv - 1) / 10) * (S.multi > 0 ? .8 : 1);
}
function enemyShot(x, z, sp, o = {}) { const d = Math.hypot(boat.x - x, boat.z - z) || 1, a = Math.atan2(boat.x - x, boat.z - z) + (o.a || 0); eb.add(x, z, Math.sin(a) * sp, Math.cos(a) * sp, { l: 5, r: .5, ...o }); Parts.emit(x, 1.2, z, 0, 0, 0, .1, 2.4, '#ff7ae0', 2.4); }

/* ─── Comportements ─── */
const UPD = {
  chick(e, dt, m) { e.y = .12 + Math.sin(G.T * 4 + e.ph) * .12; m.rotation.z = Math.sin(G.T * 3 + e.ph) * .16; e.ang = Math.sin(G.T * 1.3 + e.ph) * .5; const f = Math.sin(G.T * 17 + e.ph) * .8; m.userData.w1.rotation.z = -f; m.userData.w2.rotation.z = f; if (e.safe > 0) e.safe -= dt; if (e.lost) { e.vx *= 1 - 2 * dt; e.vz = damp(e.vz, 0, 1.6, dt); }
    const d = Math.hypot(boat.x - e.x, boat.z - e.z); if (S.magnet > 0 && d < 15) { const k = 26 * dt / d; e.x += (boat.x - e.x) * k; e.z += (boat.z - e.z) * k; } else if (d < 3.6) { const k = 5 * dt / d; e.x += (boat.x - e.x) * k; e.z += (boat.z - e.z) * k; } },
  gold(e, dt, m) { UPD.chick(e, dt, m); e.ang = G.T * 2; if (Math.random() < dt * 14) Parts.emit(e.x + rnd(-1, 1), rnd(.5, 2.6), e.z + rnd(-1, 1), 0, 1.5, 0, .6, .35, '#ffd23f', 3); },
  crate(e, dt, m) { e.y = Math.sin(G.T * 2.4 + e.ph) * .18; const u = m.userData; u.ic.rotation.y = G.T * 2.2; u.r.rotation.y = G.T * 1.3; u.r.rotation.x = Math.sin(G.T) * .3; if (S.magnet > 0) UPD.pull(e, dt); },
  pull(e, dt) { const d = Math.hypot(boat.x - e.x, boat.z - e.z); if (d < 13) { e.x += (boat.x - e.x) * 14 * dt / d; e.z += (boat.z - e.z) * 14 * dt / d; } },
  candy(e, dt) { e.ang = G.T * 2; e.y = .2 + Math.sin(G.T * 2.4 + e.ph) * .15; },
  trunk(e, dt, m) { e.ang += e.rs * dt; m.rotation.z = Math.sin(G.T * 1.4 + e.ph) * .05; e.y = Math.sin(G.T * 1.8 + e.ph) * .08; if (Math.abs(e.x) > RIVER - 2.6) e.vx = -Math.sign(e.x) * Math.abs(e.vx); },
  croco(e, dt, m) { e.vx = Math.sin(e.age * 1.5 + e.ph) * 1.7 + (e.z > -32 && e.z < boat.z ? clamp(boat.x - e.x, -1, 1) * 1.7 : 0); e.ang = e.vx * .13; const u = m.userData, bite = smooth(20, 7, boat.z - e.z), o = Math.max(.08, bite * (.45 + .3 * Math.sin(G.T * 11))); u.up.rotation.x = -o; u.dn.rotation.x = o * .4; u.tail.rotation.y = Math.sin(G.T * 6 + e.ph) * .45; },
  mine(e, dt, m) { e.y = Math.sin(G.T * 2 + e.ph) * .13; if (!e.still) e.x = clamp(e.x + Math.cos(e.age * 1.6 + e.ph) * (e.amp || 1.4) * 1.5 * dt, -LIMX - .6, LIMX + .6); m.rotation.y = G.T * .5; m.userData.l.scale.setScalar(Math.sin(G.T * 9 + e.ph) > .1 ? 1.35 : .5); },
  hippo(e, dt, m) { const want = e.z > e.pop ? 1 : 0; if (want && !e.pd) { e.pd = 1; Parts.splash(e.x, e.z, 1.8); Sound.play('splash'); } e.up = damp(e.up, want, 5, dt); e.y = lerp(-2.6, -.05, e.up) + Math.sin(G.T * 2) * .06; e.vx = e.up > .5 ? Math.sin(e.age * .9 + e.ph) * 1.8 : 0; m.userData.j.rotation.x = .1 + Math.max(0, Math.sin(G.T * 3 + e.ph)) * .5 * e.up; e.foam = 1.3 + e.up; if (e.up < .3 && Math.random() < dt * 9) Parts.emit(e.x + rnd(-1, 1), .1, e.z + rnd(-1, 1), 0, 1, 0, .6, .3, '#dff8ff', 0, 0, .6, .8); },
  enemy(e, dt, m) { e.vx = Math.sin(e.age * .7 + e.ph) * 1.6; e.ang = e.vx * .08; m.rotation.z = Math.sin(G.T * 1.5 + e.ph) * .05; e.shot -= dt; if (e.shot < 0 && e.z > -70 && e.z < boat.z - 23) { e.shot = 3.2; enemyShot(e.x, e.z + 2.6, 17); } },
  hunter(e, dt, m) { e.vx = damp(e.vx, clamp(boat.x - e.x, -1, 1) * (e.smart ? 5 : 3.2), 2, dt); e.ang = e.vx * .07; m.rotation.z = -e.vx * .03; if (e.z > -44 && e.age < 13) e.vz = damp(e.vz, -World.flow + 2.5, 2.4, dt); else e.vz = damp(e.vz, 3, 1, dt); e.shot -= dt; if (e.shot < 0 && e.z > -72 && e.z < boat.z - 21) { e.shot = e.smart ? 1.6 : 2.1; for (const s of [-.07, .07]) enemyShot(e.x, e.z + 2.6, 19, { a: s }); } },
  barrel(e, dt, m) { e.y = Math.sin(G.T * 2.6 + e.ph) * .16; m.rotation.z = Math.sin(G.T * 1.7 + e.ph) * .2; if (Math.random() < dt * 9) Parts.emit(e.x + .17, 1.6 + e.y, e.z, rnd(-.6, .6), 2, 0, .4, .3, '#ffb040', 3); },
  turtle(e, dt, m) { if (Math.abs(e.x) > LIMX) e.vx = -Math.sign(e.x) * Math.abs(e.vx); e.ang = e.vx * .3; e.y = Math.sin(G.T * 2 + e.ph) * .07; const f = Math.sin(G.T * 4 + e.ph) * .5; m.userData.f1.rotation.y = f; m.userData.f2.rotation.y = -f; },
  shark(e, dt, m) { if (e.back) { e.vz = -World.flow - 8.5; if (e.z > boat.z - 2) e.vx = damp(e.vx, clamp(boat.x - e.x, -1, 1) * 4.5, 2, dt); e.ang = PI + e.vx * .06; } else { e.vx = damp(e.vx, (e.z > -60 ? clamp(boat.x - e.x, -1, 1) * 5.2 : Math.sin(e.age) * 3), 2, dt); e.ang = e.vx * .09; } const j = !e.back && e.z > boat.z - 17 ? clamp((e.z - boat.z + 17) / 15, 0, 1) : 0; if (j > 0 && !e.jp) { e.jp = 1; Parts.splash(e.x, e.z, 1.5); Sound.play('splash'); } e.y = -.22 + Math.sin(j * PI) * 1.5; m.rotation.x = -Math.cos(j * PI) * .5 * (j > 0 && j < 1); m.userData.t.rotation.y = Math.sin(G.T * 9 + e.ph) * .4; },
  snake(e, dt, m) { e.x = Math.sin(e.age * 1.25 + e.ph) * e.ax; e.H.unshift(e.x); if (e.H.length > 100) e.H.pop(); const s = m.userData.s; m.rotation.y = 0; e.segs = e.segs || []; for (let i = 0; i < s.length; i++) { const t = i * .075, x = Math.sin((e.age - t) * 1.25 + e.ph) * e.ax; s[i].position.set(x - e.x, Math.sin(G.T * 6 - i * .9) * .13, -i * .62); s[i].rotation.y = Math.cos((e.age - t) * 1.25 + e.ph) * .9; e.segs[i] = [x, e.z - i * .62]; } },
  eagle(e, dt, m) { const u = m.userData; if (e.st === 0) { e.x = damp(e.x, e.d * 3, 1.1, dt); e.z = -46; e.vz = -World.flow; e.y = 9 + Math.sin(G.T * 2) * .4; e.ang = -e.d * .3; if (e.age > 2.1) { e.st = 1; e.tx = boat.x; Sound.play('near'); } } else { const T = 1.25, t = Math.min(1, (e.sa = (e.sa || 0) + dt) / T); if (t < .35) e.tx = damp(e.tx, boat.x, 3, dt); e.z = lerp(-46, boat.z, t) + (e.sa > T ? (e.sa - T) * 45 : 0); e.vz = -World.flow; e.x = lerp(e.d * 3, e.tx, smooth(0, .8, t)); e.y = e.sa > T ? 1.1 + (e.sa - T) * 13 : lerp(9, 1.1, smooth(0, .85, t)); e.ang = 0; } const f = e.st ? .5 + Math.sin(G.T * 5) * .08 : Math.sin(G.T * 8) * .55; u.w1.rotation.z = -f; u.w2.rotation.z = f; m.rotation.x = e.st && e.sa < 1.2 ? .4 : 0; },
  whirl(e, dt) { for (const o of E) if (o !== e && !K[o.t].hard && !K[o.t].air && o.t !== 'whirl' && o.t !== 'gate' && o.t !== 'current') { const dx = e.x - o.x, dz = e.z - o.z, d = Math.hypot(dx, dz); if (d < 5.2 && d > .1) { const f = (5.6 - d) * 1.7 * dt / d; o.x += (dx + dz * .9) * f; o.z += (dz - dx * .9) * f; o.ang += dt * 5; if (d < .9) { if (o.t === 'chick') Pop.show('…', o.x, 1, o.z, 'bad'); Parts.splash(o.x, o.z, 1); o.gone = 1; } } }
    const dx = e.x - boat.x, dz = e.z - boat.z, d = Math.hypot(dx, dz); if (d < 6.2 && boat.dash <= 0 && S.running) { const f = (6.6 - d) * 3.1 * dt / (d || 1); boat.x += (dx + dz * .8) * f; boat.z += (dz - dx * .8) * f * .6; boat.roll += dt * 1.5; if (d < 1.3) hitBoat(); } if (Math.random() < dt * 20) { const a = rnd(TAU); Parts.emit(e.x + Math.cos(a) * 3.2, .2, e.z + Math.sin(a) * 3.2, -Math.cos(a) * 4 - Math.sin(a) * 4, .6, -Math.sin(a) * 4 + Math.cos(a) * 4 - World.flow * .5, .6, .3, '#ffffff', 0, 0, 0, .8); } },
  current(e, dt) { if (S.running && Math.abs(boat.x - e.x) < e.hw && Math.abs(boat.z - e.z) < e.hl && boat.dash <= 0) boat.x += e.d * 7.5 * dt; },
  tentacle(e, dt, m) { e.vz = -World.flow; if (e.age < 1.2) e.up = 0; else { if (!e.pd) { e.pd = 1; Parts.splash(e.x, e.z, 2); Sound.play('splash'); shake(.2); } e.up = e.age < e.hold ? damp(e.up, 1, 13, dt) : damp(e.up, -.2, 9, dt); } if (e.age > e.hold + .6) e.gone = 1; e.y = lerp(-5.6, -.4, e.up); m.rotation.z = Math.sin(G.T * 5 + e.ph) * .16; m.rotation.x = Math.sin(G.T * 3.4 + e.ph) * .12; e.near = 9; }
};

/* ─── Boss ─── */
function spawnBoss(kind, tier = 0) {
  const D = { galleon: { hp: 105, z: -34, r: 3, lz: 4, n: 'boss1' }, kraken: { hp: 170, z: -31, r: 3.4, lz: 0, n: 'boss2' }, crocboss: { hp: 240, z: -34, r: 2.1, lz: 5, n: 'boss3' } }[kind];
  const hp = Math.round(D.hp * (1 + tier * .22)); boss = { kind, hp, max: hp, x: 0, z: -125, hz: D.z, vx: 0, r: D.r, lz: D.lz, lx: 0, ang: 0, t: 0, atk: 2.5, n: 0, st: 'in', fl: 0, m: Pool.get(kind), hit: true, tier, name: D.n };
  if (kind === 'kraken') { boss.z = -40; boss.dy = -9; } Sound.boss = true; Sound.play('alarm'); setTimeout(() => S.running && Sound.play('roar'), 900); UI.bossIn(T(D.n)); UI.boss(boss); shake(.6); haptic('heavy');
}
function hurtBoss(d) { if (!boss || boss.dead) return; boss.hp -= d; if (G.T - (boss.lf || 0) > .26) { boss.lf = G.T; boss.fl = .07; Pool.flash(boss.m, true); } Sound.play('hit'); gain(0, .12 * d); UI.boss(boss); if (boss.hp <= 0) killBoss(); }
function killBoss() {
  const b = boss; b.dead = 1; b.dt = 0; b.hit = false; marks = []; for (const e of E) if (e.t === 'tentacle') e.age = Math.max(e.age, e.hold); eb.clear(); G.slowmo = .9; Sound.play('bigboom'); shake(1.2); haptic('success'); addScore(10, boat.x, 4, boat.z - 5, 'huge'); UI.toast(T('bossDown'), 'gold'); UI.boss(null); Sound.boss = false; S.kills++; gain(100, 40); S.bosses = (S.bosses || 0) + 1;
}
function mortar(x, z, r = 2.4, t = 1.15) { marks.push({ x: clamp(x, -LIMX, LIMX), z, r, t, m: t }); }
function updBoss(dt) {
  const b = boss, m = b.m; b.t += dt; if (b.fl > 0 && (b.fl -= dt) <= 0) Pool.flash(m, false);
  if (b.dead) { b.dt += dt; if (Math.random() < dt * 11) { Parts.boom(b.x + rnd(-3, 3), rnd(1, 5), b.z + rnd(-3, 3), rnd(.8, 1.7)); Sound.play('boom'); shake(.3); } m.position.y = -b.dt * b.dt * 1.5 + (b.dy || 0); m.rotation.z = b.dt * .25; if (b.dt > 2.3) { Parts.boom(b.x, 1, b.z, 3); Decals2.push({ t: DEC.ring, x: b.x, z: b.z, r: 2, vr: 40, a: 1, c: '#ffd23f', k: 3, l: .9, m: .9 }); add('gold', clamp(b.x, -6, 6), b.z); add('crate', clamp(-b.x, -6, 6), b.z - 5, { pow: 'shield' }); for (let i = 0; i < 5; i++) add('chick', clamp(b.x + (i - 2) * 2, -LIMX, LIMX), b.z - 9 - Math.abs(i - 2) * 2, { pts: 2 }); Pool.flash(m, false); Pool.put(m); boss = null; } return; }
  const rage = 1 + (1 - b.hp / b.max) * .55 + b.tier * .12;
  if (b.st === 'in') { if (b.kind === 'kraken') { b.dy = damp(b.dy, -.6, 1.4, dt); if (b.dy > -1.1) b.st = 'fight'; } else { b.z = damp(b.z, b.hz, 1.5, dt); if (b.z > b.hz - 1.5) b.st = 'fight'; } }
  b.atk -= dt * rage; const u = m.userData, go = b.st === 'fight' && b.atk < 0;
  if (b.kind === 'galleon') {
    b.vx = Math.cos(b.t * .55) * 3; b.x = Math.sin(b.t * .55) * 5; m.rotation.z = Math.sin(b.t * 1.3) * .05; b.ang = b.vx * .06;
    if (go) { const k = b.n++ % 3; b.atk = [2.5, 2.7, 3][k]; if (k === 0) { for (let i = -2; i < 3; i++) enemyShot(b.x, b.z + 7, 18, { a: i * .15, k: 1.5, r: .62 }); Sound.play('boom'); } else if (k === 1) { mortar(boat.x, boat.z); mortar(boat.x + rnd(3, 5), boat.z + rnd(-3, 3)); mortar(boat.x - rnd(3, 5), boat.z + rnd(-3, 3)); Sound.play('boom'); } else for (let i = -1; i < 2; i++) add('barrel', b.x + i * 3.4, b.z + 6, { vz: rnd(-3, 2), vx: i * .6 }); }
  } else if (b.kind === 'kraken') {
    b.x = Math.sin(b.t * .4) * 3.6; b.z = b.hz + Math.sin(b.t * .8) * 1.5; u.T.forEach((t, i) => { t.rotation.z = Math.sin(b.t * 2 + i) * .22; t.rotation.x = Math.sin(b.t * 1.6 + i * 2) * .16; }); const s = 1 + Math.sin(b.t * 2.6) * .03; m.scale.set(s, 1 / s, s);
    if (b.q) b.q = b.q.map(t => t - dt).filter(t => { if (t > 0) return true; add('tentacle', boat.x + boat.vx * .12, boat.z - rnd(0, 1.5), { up: 0, hold: 1.85 }); return false; });   // une seule dressée à la fois : il reste toujours une issue
    if (go) { const k = b.n++ % 3; b.atk = [4.4, 2.6, 3.8][k]; if (k === 0) b.q = [0, .8, 1.6]; else if (k === 1) for (let i = -1; i < 2; i++) enemyShot(b.x, b.z + 3, 16, { a: i * .2, k: 1.7, r: .7 }); else { const gap = rnd(4) | 0; for (let i = 0; i < 4; i++) if (i !== gap) add('tentacle', -6.6 + i * 4.4, boat.z - 2, { up: 0, hold: 2.3 }); } }
  } else {
    u.tail.rotation.y = Math.sin(b.t * 4) * .4; const O = b.st === 'charge' ? .75 : .14 + Math.max(0, Math.sin(b.t * 2.2)) * .22; u.up.rotation.x = damp(u.up.rotation.x, -O, 8, dt); u.dn.rotation.x = -u.up.rotation.x * .4;
    if (b.st === 'fight') { b.vx = clamp(boat.x - b.x, -1, 1) * 3.6; b.x = clamp(b.x + b.vx * dt, -6.4, 6.4); b.ang = b.vx * .05; b.z = b.hz + Math.sin(b.t) * 1.5; if (go) { if (b.n++ % 2 === 0) { b.st = 'aim'; b.sa = 1.15 / rage; Sound.play('alarm'); } else { b.atk = 1.8; for (let i = -1; i < 2; i++) enemyShot(b.x, b.z + 6, 19, { a: i * .17, k: 1.4, r: .6 }); if (E.filter(e => e.t === 'croco').length < 2) add('croco', clamp(b.x + pick([-5, 5]), -LIMX, LIMX), b.z - 8, { vz: 3 }); } } }
    else if (b.st === 'aim') { b.ang = 0; b.sa -= dt; b.x += Math.sin(b.t * 40) * .02; if (b.sa <= 0) { b.st = 'charge'; Sound.play('roar'); shake(.4); } }
    else if (b.st === 'charge') { b.z += 40 * dt; if (Math.random() < dt * 30) Parts.splash(b.x + rnd(-2.5, 2.5), b.z + 5, 1.2); if (b.z > 40) { b.z = -125; b.st = 'in'; b.atk = 1.6; b.x = rnd(-4, 4); } }
  }
  m.position.set(b.x, (b.dy || 0) + (b.kind === 'galleon' ? Math.sin(b.t * 1.7) * .15 : 0), b.z); m.rotation.y = b.ang;
  if (S.running && b.st !== 'in' && dist(b) < 0 && boat.inv <= 0) { if (boat.dash > 0) { hurtBoss(7); boat.dash = 0; boat.inv = .9; boat.vz = 26; shake(.7); Parts.boom(boat.x, 1, boat.z - 2, 1); } else hitBoat(); }
}

/* Distance bateau ↔ objet (capsules) : négative = contact */
function segD(px, pz, e) { let dx = 0, dz = 0; if (e.lx) { dx = Math.cos(e.ang) * e.lx; dz = -Math.sin(e.ang) * e.lx; } else if (e.lz) { dx = Math.sin(e.ang) * e.lz; dz = Math.cos(e.ang) * e.lz; } const l = dx * dx + dz * dz, t = l ? clamp(((px - e.x) * dx + (pz - e.z) * dz) / l, -1, 1) : 0; return Math.hypot(px - e.x - dx * t, pz - e.z - dz * t); }
function dist(e) { if (e.segs) { let d = 9; for (const s of e.segs) d = Math.min(d, Math.hypot(boat.x - s[0], boat.z - 1.2 - s[1]), Math.hypot(boat.x - s[0], boat.z + 1 - s[1])); return d - e.r - .72; } return Math.min(segD(boat.x, boat.z - 1.35, e) + .12, segD(boat.x, boat.z, e), segD(boat.x, boat.z + 1.3, e)) - e.r - .78; }
const inShot = (b, e) => { if (e.segs) return e.segs.some(s => Math.hypot(b.x - s[0], b.z - s[1]) < e.r + b.r + .2); return segD(b.x, b.z, e) < e.r + b.r + .15; };

/* Effets au sol éphémères */
const Decals2 = [];

/* ─── Un pas de simulation ─── */
function step(rdt) {
  const play = S.running; let k = 1; if (G.stop > 0) { G.stop -= rdt; k = .04; } else if (G.slowmo > 0) { G.slowmo -= rdt; k = .28; }
  G.ts = damp(G.ts, k, 16, rdt); const dt = rdt * G.ts, wdt = dt * (play && S.slow > 0 ? .5 : 1); G.T += dt;
  const lv = getLv(), base = G.mode === 'play' ? flowBase() : G.mode === 'over' ? 3 : 7; World.flow = damp(World.flow, base * (boat.dash > 0 ? 2.5 : 1), boat.dash > 0 ? 12 : 3, dt); World.update(rdt, wdt); G.dist = World.S;
  if (play) {
    S.gameSeconds += dt; if (S.ct > 0 && (S.ct -= wdt) <= 0) { S.combo = 0; S.mult = 1; UI.combo(false); } for (const q of ['multi', 'magnet', 'slow']) if (S[q] > 0) S[q] = Math.max(0, S[q] - dt); S.en = Math.min(100, S.en + 8 * dt);
    if (lv >= MAX_LVL) S.msT = (S.msT || 0) + dt;
    if (lv !== S.level) levelUp(lv); Spawn.step(); autoFire(dt); tips();
  }
  moveBoat(dt); if (boss) updBoss(wdt);
  // Rencontres
  for (let i = E.length - 1; i >= 0; i--) {
    const e = E[i]; if (!e) continue; e.age += wdt; UPD[e.t]?.(e, wdt, e.m); if (e.gone) { drop(e); continue; }
    e.x += e.vx * wdt; e.z += (World.flow + e.vz) * wdt; if (K[e.t].hp && e.t !== 'eagle' && e.t !== 'snake' && e.t !== 'tentacle') e.x = clamp(e.x, -RIVER + .8, RIVER - .8); place(e); if (e.fl > 0 && (e.fl -= dt) <= 0) Pool.flash(e.m, false);
    if (e.z > 32 || (e.back && e.z < -95)) { drop(e); continue; } if (!play || !S.running) continue; const c = K[e.t];
    if (c.good) { if (!(e.safe > 0) && Math.hypot(e.x - boat.x, e.z - clamp(e.z, boat.z - 1.7, boat.z + 1.7)) < e.r + 1.15) { drop(e); take(e); } continue; }
    if (c.eat && !e.fed) for (const o of E) if (o.t === 'chick' && !o.gone && Math.hypot(o.x - e.x, o.z - e.z) < 1.7 && e.z < boat.z && e.z > -70 && !(e.t === 'hippo' && e.up < .6)) { o.gone = 1; e.fed = 1; Pop.show(T('eaten'), e.x, 2.4, e.z, 'bad'); Parts.feathers(o.x, 1, o.z, 12); Sound.play('eaten'); break; }
    if (!c.hurt || (e.t === 'hippo' && e.up < .6) || (e.t === 'tentacle' && e.up < .55) || (e.t === 'eagle' && e.y > 2.6)) continue;
    if (e.z < boat.z - 9 || e.z > boat.z + 9) { if (e.z > boat.z + 5 && e.near < 1.05 && !e.nm && boat.inv <= 0 && !e.back) nearMiss(e); continue; }
    const d = dist(e); if (d >= 0) { e.near = Math.min(e.near, d); if (e.z > boat.z + 3.4 + e.lz && e.near < 1.05 && !e.nm && boat.inv <= 0 && !e.back) nearMiss(e); continue; }
    e.nm = 1; if (c.solid) { const a = Math.atan2(boat.x - e.x, .001 + boat.z - e.z); boat.x = clamp(boat.x + Math.sign(boat.x - e.x || 1) * 12 * dt, -LIMX, LIMX); if (boat.dash > 0) boat.dash = 0; hitBoat(); continue; }
    if (boat.dash > 0 || boat.star > 0) { if (c.sm || c.hp) { smash(e); } continue; }
    if (boat.inv > 0) continue; if (c.boom) { drop(e); Parts.boom(e.x, .8, e.z, 1.1); Sound.play('boom'); hitBoat(); } else { hitBoat(); if (e.t === 'trunk' || e.t === 'eagle' || e.t === 'turtle') destroy(e); }
  }
  // Tirs
  for (let i = pb.L.length - 1; i >= 0; i--) {
    const b = pb.L[i]; b.x += b.vx * dt; b.z += b.vz * dt; b.l -= dt; let hit = b.l <= 0 || Math.abs(b.x) > RIVER + 1.5;
    if (!hit) for (const e of E) { const c = K[e.t]; if (c.hard && !c.good) { if (Math.hypot(b.x - e.x, b.z - e.z) < e.r + .3) { hit = true; Sound.play('tink'); Parts.burst(b.x, 1, b.z, 3, { c: ['#cfd6e0', '#8ff3ff'], v: 5, l: .3, s: .25 }); break; } } else if (SHOOT(e) && inShot(b, e)) { hit = true; Parts.burst(b.x, 1, b.z, 3, { c: ['#8ff3ff', '#ffffff'], v: 7, l: .25, s: .4, add: 1 }); hurtE(e, b.d); break; } }
    if (!hit && boss && boss.hit && segD(b.x, b.z, boss) < boss.r + .4) { hit = true; Parts.burst(b.x, 1.6, b.z, 3, { c: ['#ffe37a', '#ffffff'], v: 8, l: .25, s: .5, add: 1 }); hurtBoss(b.d); }
    if (hit) pb.L.splice(i, 1);
  }
  for (let i = eb.L.length - 1; i >= 0; i--) {
    const b = eb.L[i]; b.x += b.vx * wdt; b.z += b.vz * wdt; b.l -= wdt; if (Math.random() < wdt * 26) Parts.emit(b.x, b.y, b.z, 0, .4, 0, .3, .7, '#ff3fc4', 1.5);
    if (b.l <= 0 || b.z > 30 || Math.abs(b.x) > RIVER + 3) { eb.L.splice(i, 1); continue; } if (play && S.running && Math.hypot(b.x - boat.x, b.z - clamp(b.z, boat.z - 1.6, boat.z + 1.5)) < b.r + .72) { if (boat.inv > 0 || boat.dash > 0) { if (boat.dash > 0) eb.L.splice(i, 1); continue; } eb.L.splice(i, 1); hitBoat(); break; }
  }
  updSubs(wdt); updMarks(wdt); updWave(dt); updConvoy(dt);
  for (let i = Decals2.length - 1; i >= 0; i--) { const d = Decals2[i]; d.l -= wdt; d.r += d.vr * wdt; d.z += World.flow * wdt * .4; if (d.l <= 0) Decals2.splice(i, 1); }
}
function nearMiss(e) { e.nm = 1; Pop.show(T('near'), boat.x + Math.sign(e.x - boat.x) * 1.5, 2.6, boat.z, 'near'); gain(14, 4); if (S.ct > 0) S.ct = Math.min(COMBO_TIME, S.ct + 1.5); Sound.play('near'); haptic('light'); }
function smash(e) { const x = e.x, z = e.z, t = e.t; G.stop = .045; shake(.45); haptic('medium'); if (t === 'rock') { drop(e); S.kills++; addScore(1, x, 2.4, z, 'kill'); Parts.burst(x, .8, z, 22, { c: ['#8b929e', '#c3c9d2', '#6f7683'], v: 13, up: 1.3, l: .9, s: .7 }); Parts.splash(x, z, 1.4); Sound.play('smash'); if (!S.sm) { S.sm = 1; Pop.show(T('smash'), x, 4, z, 'gold'); } } else if (K[t].boom) { S.kills++; drop(e); addScore(1, x, 2.4, z, 'kill'); Parts.boom(x, 1, z, 1.2); Sound.play('boom'); } else { e.hp -= 8; if (e.hp <= 0) destroy(e); else { e.fl = .08; Pool.flash(e.m, true); boat.inv = Math.max(boat.inv, .35); } } }

function levelUp(lv) {
  const up = lv > S.level; S.level = lv; if (!up) return; const bi = biomeOf(lv), nb = bi !== World.bi; World.setBiome(bi); World.prepare(biomeOf(Math.min(11, lv + 1))); Sound.inten = clamp((lv - 1) / 8, .1, 1); Sound.bi = bi; Sound.play('level'); haptic('success'); UI.level(lv, nb ? bi : -1);
  if (nb) add('gate', 0, World.S - World.next * CHUNK, { bi }); Parts.burst(boat.x, 2, boat.z, 34, { c: ['#ffd23f', '#38e8ff', '#ff4d5e', '#ffffff'], v: 13, up: 1.6, l: 1.2, s: .38, add: 1, g: 9, k: 1.8 });
  const w = { 3: 'rain', 5: 'fog', 7: 'snow', 9: 'fog' }[lv]; if (w) World.setWeather(w, 36); if (convoy.length) { gain(0, convoy.length * 3); Pop.show(T('delivered') + ' ×' + convoy.length, boat.x, 4.4, boat.z, 'gold'); convoy.forEach(c => { Parts.feathers(c.x, 1, c.z, 6); Pool.put(c.m); }); convoy = []; }
  const b = { 4: 'galleon', 7: 'kraken', 10: 'crocboss' }[lv]; if (b) S.bossAt = { t: 3.2, k: b, tier: 0 }; if (lv >= 5 && !b) callSub();
}
function callSub() { const s = boat.x > 0 ? -1 : 1; subs.push({ m: Pool.get('sub'), x: s * 5.4, z: 34, t: .6 }); }
function updSubs(dt) {
  if (S.running) {
    if (S.bossAt && !boss && (S.bossAt.t -= dt) <= 0) { spawnBoss(S.bossAt.k, S.bossAt.tier); S.bossAt = null; }
    if (isMS() && !boss && !S.bossAt && S.score >= (S.nextBoss || (S.nextBoss = S.score + 120))) { S.nextBoss = S.score + 260; S.msN = (S.msN || 0) + 1; S.bossAt = { t: 1, k: ['galleon', 'kraken', 'crocboss'][S.msN % 3], tier: S.msN }; }
  }
  for (let i = subs.length - 1; i >= 0; i--) {
    const s = subs[i]; s.z -= 11 * dt; s.t -= dt; s.m.position.set(s.x, Math.sin(G.T * 1.6) * .12 - .1, s.z); s.m.rotation.z = Math.sin(G.T) * .03; if (Math.random() < dt * 22) Parts.emit(s.x + rnd(-.8, .8), .2, s.z + 4, rnd(-1, 1), 1, 2, .7, .5, '#ffffff', 0, 4, .4, .8);
    if (s.t <= 0 && s.z < 12) { s.t = .42; let g = null, bd = 60; for (const e of E) if (!K[e.t].good && K[e.t].hurt && !e.aim && !(e.t === 'hippo' && e.up < .5) && !K[e.t].solid && e.z < 8) { const d = Math.hypot(e.x - s.x, e.z - s.z); if (d < bd) { bd = d; g = e; } } if (!g && boss?.hit) g = boss; if (g) { if (g !== boss) g.aim = 1; tb.add(s.x, s.z - 3, 0, -14, { g, l: 4, y: .6 }); Sound.play('dash'); } }
    if (s.z < -130) { Pool.put(s.m); subs.splice(i, 1); }
  }
  for (let i = tb.L.length - 1; i >= 0; i--) { const b = tb.L[i], g = b.g; b.l -= dt; Parts.emit(b.x, .5, b.z, rnd(-.5, .5), .5, 3, .45, .6, '#d5f6ff', 0, 0, .6, .7); if (b.l <= 0 || (g !== boss && !E.includes(g))) { tb.L.splice(i, 1); continue; } const dx = g.x - b.x, dz = g.z - b.z, d = Math.hypot(dx, dz) || 1; b.vx = damp(b.vx, dx / d * 48, 7, dt); b.vz = damp(b.vz, dz / d * 48, 7, dt); b.x += b.vx * dt; b.z += b.vz * dt; if (d < g.r + 1) { tb.L.splice(i, 1); if (g === boss) { hurtBoss(6); Parts.boom(b.x, 1, b.z, .9); Sound.play('boom'); } else if (K[g.t].hp) hurtE(g, 12); else { drop(g); addScore(1, g.x, 2, g.z, 'kill'); Parts.boom(g.x, 1, g.z, 1); Sound.play('boom'); } } }
}
function updMarks(dt) { for (let i = marks.length - 1; i >= 0; i--) { const m = marks[i]; m.t -= dt; if (m.t <= 0) { marks.splice(i, 1); Parts.boom(m.x, .5, m.z, .5); Parts.splash(m.x, m.z, 1); Sound.play('boom'); shake(.3); if (S.running && Math.hypot(boat.x - m.x, boat.z - m.z) < m.r + .3) hitBoat(); } } }
function updWave(dt) {
  const w = G.wave; if (!w) return; w.r += (28 + w.r * 1.7) * dt; if (boss?.hit && !w.b && w.r > boat.z - boss.z) { w.b = 1; hurtBoss(Math.round(10 + boss.max * .1)); }
  for (const e of E.slice()) { const c = K[e.t]; if (e.wv || Math.hypot(e.x - w.x, e.z - w.z) > w.r) continue; e.wv = 1; if (e.t === 'chick') { drop(e); save(e); } else if (e.t === 'gold') { drop(e); take(e); } else if (e.t === 'rock') { drop(e); addScore(1, e.x, 2.4, e.z, 'kill'); Parts.burst(e.x, .8, e.z, 12, { c: ['#8b929e', '#c3c9d2'], v: 11, l: .8, s: .6 }); } else if (c.hp) { e.hp = 0; if (c.boom) { drop(e); S.kills++; addScore(1, e.x, 2.4, e.z, 'kill'); Parts.boom(e.x, 1, e.z, 1); } else destroy(e); } }
  if (w.r > 135) G.wave = null;
}
function updConvoy(dt) { convoy.forEach((c, i) => { const d = 3.7 + i * 1.75, tz = boat.z + d, tx = Wake.at(d, boat.z); c.j = Math.max(0, c.j - dt * 1.9); const k = c.j > 0 ? 7 : 18; c.x = damp(c.x, tx, k, dt); c.z = damp(c.z, tz, k, dt); c.m.position.set(c.x, .08 + Math.sin(c.j * PI) * 3 + Math.sin(G.T * 5 + i) * .1, c.z); c.m.rotation.set(0, PI + Math.sin(G.T * 2 + i) * .2 + c.j * 9, Math.sin(G.T * 4 + i) * .14); const f = Math.sin(G.T * 12 + i) * .5; c.m.userData.w1.rotation.z = -f; c.m.userData.w2.rotation.z = f; if (G.mode === 'over') c.z += dt * 2; }); }

function tips() {
  if (S.crow >= 100 && !S.crowed && !S.tc) { S.tc = 1; if (G.runs < 4) UI.tip(T(isTouch ? 'tCrowT' : 'tCrowK')); } if (G.runs > 1) return; const t = S.gameSeconds;
  if (S.tip === 0 && t > .8) { S.tip = 1; UI.tip(T(isTouch ? 'tMoveT' : 'tMoveK')); } else if (S.tip === 1 && t > 5.5) { S.tip = 2; UI.tip(T('tChick')); } else if (S.tip === 2 && t > 11) { S.tip = 3; if (!S.dashed) UI.tip(T(isTouch ? 'tDashT' : 'tDashK')); }
}

/* ─── Pilotage ─── */
const In = {
  keys: {}, mode: store.get('rm', 'drag'), pt: null, mouse: false, joy: null, last: 0, lx: 0, ly: 0,
  reset() { this.pt = null; this.joy = null; boat.tx = null; UI.joy(null); },
  kx() { const k = this.keys; return (k.ArrowRight || k.KeyD ? 1 : 0) - (k.ArrowLeft || k.KeyA ? 1 : 0); },
  kz() { const k = this.keys; return (k.ArrowDown || k.KeyS ? 1 : 0) - (k.ArrowUp || k.KeyW ? 1 : 0); },
  dir() { const k = this.kx(); if (k) return k; if (this.joy) return this.joy.x; return boat.vx / 9; },
  world(cx, cy) { _v.set(cx / Gfx.w * 2 - 1, 1 - cy / Gfx.h * 2, .5).unproject(camera).sub(camera.position); if (_v.y >= -.01) return null; const t = (.6 - camera.position.y) / _v.y; return [camera.position.x + _v.x * t, camera.position.z + _v.z * t]; },
  init() {
    const c = $('gc');
    addEventListener('keydown', e => { if (e.target.closest?.('button') && (e.code === 'Space' || e.code === 'Enter') && (G.mode !== 'play' || paused)) return; this.keys[e.code] = true; if (/^Arrow|Space/.test(e.code)) e.preventDefault(); if (e.repeat) return; if (e.code === 'Escape' || e.code === 'KeyP') togglePause(); else if (e.code === 'Space') { if (paused) togglePause(); else dash(); } else if (e.code === 'KeyE' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') crow(); else if (e.code === 'Enter') { if (paused) togglePause(); else if (G.mode !== 'play' && UI.canStart) startGame(); } if (this.kx() || this.kz()) boat.tx = null; });
    addEventListener('keyup', e => { this.keys[e.code] = false; }); addEventListener('blur', () => { this.keys = {}; });
    c.addEventListener('pointerdown', e => {
      if (!S.running || paused) return; e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch (_) {} if (e.pointerType === 'mouse') { if (e.button === 2) crow(); else dash(); return; }
      const now = e.timeStamp; if (this.pt !== null && this.pt !== e.pointerId) { dash(); return; } if (now - this.last < 300 && Math.hypot(e.clientX - this.lx, e.clientY - this.ly) < 60) { dash(); this.last = 0; } else this.last = now; this.lx = e.clientX; this.ly = e.clientY; this.pt = e.pointerId; this.px = e.clientX; this.py = e.clientY;
      if (this.mode === 'joystick') { this.joy = { x: 0, y: 0, ox: e.clientX, oy: e.clientY }; UI.joy(this.joy, 0, 0); } else { boat.tx = boat.x; boat.tz = boat.z; }
    });
    c.addEventListener('pointermove', e => {
      if (!S.running || paused) return; if (e.pointerType === 'mouse') { const w = this.world(e.clientX, e.clientY); if (w) { boat.tx = clamp(w[0], -LIMX, LIMX); boat.tz = clamp(w[1], ZMIN, ZMAX); } return; } if (e.pointerId !== this.pt) return;
      if (this.joy) { const dx = e.clientX - this.joy.ox, dy = e.clientY - this.joy.oy, d = Math.hypot(dx, dy), R = 56, m = Math.min(d, R); this.joy.x = d > 5 ? dx / d * m / R : 0; this.joy.y = d > 5 ? dy / d * m / R : 0; UI.joy(this.joy, this.joy.x * R, this.joy.y * R); if (d > R * 1.5) { this.joy.ox += dx * .15; this.joy.oy += dy * .15; } return; }
      const k = 2 * camera.position.distanceTo(_v.set(boat.x, 0, boat.z)) * Math.tan(camera.fov * PI / 360) / Gfx.h * 1.45; boat.tx = clamp((boat.tx ?? boat.x) + (e.clientX - this.px) * k, -LIMX, LIMX); boat.tz = clamp((boat.tz ?? boat.z) + (e.clientY - this.py) * k * 1.35, ZMIN, ZMAX); this.px = e.clientX; this.py = e.clientY;
    });
    const up = e => { if (e.pointerId === this.pt) { this.pt = null; this.joy = null; boat.tx = null; UI.joy(null); } }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('contextmenu', e => e.preventDefault()); c.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  }
};
function moveBoat(dt) {
  const b = boat, play = S.running; let wx = 0, wz = 0;
  if (play) { const kx = In.kx(), kz = In.kz(); if (kx || kz) { wx = kx * 17; wz = kz * 14; } else if (In.joy) { const n = Math.hypot(In.joy.x, In.joy.y), c = .45 + n * .55; wx = In.joy.x * c * 20; wz = In.joy.y * c * 16; } else if (b.tx !== null && b.tx !== undefined) { wx = clamp((b.tx - b.x) * 10, -27, 27); wz = clamp((b.tz - b.z) * 9, -21, 21); } } else { wx = (0 - b.x) * 1.2; wz = (0 - b.z) * 1.2; if (G.mode === 'over') wx = wz = 0; }
  if (b.dash > 0) { b.dash -= dt; wx += b.dx * 17; wz -= 15; if (Math.random() < dt * 90) Parts.emit(b.x + rnd(-.9, .9), .5, b.z + 2.2, rnd(-3, 3), rnd(1, 4), rnd(4, 10), .5, .7, pick(['#8ff3ff', '#ffffff', '#38e8ff']), 1.6, 6); } b.star = Math.max(0, (b.star || 0) - dt);
  b.vx = damp(b.vx, wx, 13, dt); b.vz = damp(b.vz, wz, 11, dt); b.x = clamp(b.x + b.vx * dt, -LIMX, LIMX); b.z = clamp(b.z + b.vz * dt, ZMIN, ZMAX); if (b.inv > 0) b.inv -= dt; b.flap = Math.max(0, b.flap - dt);
  if (Math.abs(b.x) >= LIMX - .02 && Math.abs(b.vx) > 5 && Math.random() < dt * 20) Parts.splash(b.x + Math.sign(b.x), b.z, .7);
  if (Math.random() < dt * (World.flow * 1.5 + Math.abs(b.vx))) { const s = pick([-1, 1]); Parts.emit(b.x + s * .8, .3, b.z - 1.8 + rnd(-.4, .4), s * rnd(1.5, 4) + b.vx * .2, rnd(1, 3), rnd(-2, 2), .5, .34, '#ffffff', 0, 12, 0, .85); }
  const m = b.m, t = G.T; if (G.mode === 'over') { G.dead += dt; b.sink = Math.min(1, G.dead / 3.4); if (Math.random() < dt * 14) Parts.emit(b.x + rnd(-1, 1), 1.5, b.z + rnd(-1.5, 1.5), 0, 3, 0, 1.4, 1.6, '#3a3640', 0, -2, 1.5, .5); if (Math.random() < dt * 10) Parts.emit(b.x + rnd(-1, 1), 1, b.z + rnd(-1, 1), 0, 3, 0, .5, 1.2, '#ff7a2f', 2.6); }
  b.roll = damp(b.roll, 0, 3, dt); m.position.set(b.x, Math.sin(t * 2.1) * .09 + .06 - b.sink * b.sink * 5.4 + (b.dash > 0 ? .3 : 0), b.z);
  m.rotation.set(clamp(b.vz * .012, -.2, .2) + Math.sin(t * 1.7) * .025 + (b.dash > 0 ? .16 : 0) - b.sink * .7, -b.vx * .021 + Math.sin(b.roll) * .5, -b.vx * .024 + Math.sin(t * 1.3) * .03 + b.sink * .65);
  const u = m.userData, f = b.flap > 0 ? Math.sin(t * 34) * .9 + .5 : Math.sin(t * 2.4) * .06; u.wl.rotation.z = -f; u.wr.rotation.z = f; const blink = b.inv > 0 && !b.star && b.dash <= 0 && play && Math.sin(t * 34) > .35; m.children.forEach(c => { if (c !== u.sh) c.visible = !blink; });
  const sh = u.sh, sk = S.shield || b.star > 0 ? 1 : 0; sh.material.uniforms.k.value = damp(sh.material.uniforms.k.value, play ? sk : 0, 7, dt); sh.visible = sh.material.uniforms.k.value > .02; if (b.star > 0) sh.material.uniforms.col.value.setHSL(t * .9 % 1, 1, .6); else sh.material.uniforms.col.value.set('#38e8ff');
  lampLight.position.set(b.x, 4.4, b.z + 2.6); lampLight.intensity = U.uNight.value * 11 * (1 - b.sink); Wake.update(b.x, b.z, b.dash > 0 ? 1 : 0); if (b.sink > .5) Wake.k.value = 0;
}

/* ─── Caméra ─── */
const cam = { p: new THREE.Vector3(0, 6, 12), l: new THREE.Vector3(), x: 0 };
function moveCam(dt) {
  G.camK = damp(G.camK, G.mode === 'play' ? 1 : 0, G.mode === 'play' ? 2.6 : 2, dt); G.camA += dt * .12; const a = camera.aspect, P = smooth(1.35, .55, a), k = smooth(0, 1, G.camK);
  cam.x = damp(cam.x, boat.x, 6, dt); const gx = cam.x * lerp(.55, .74, P), pz = boat.z;
  const H = lerp(11.6, 15.6, P), D = lerp(15.5, 18.6, P), L = lerp(-17, -17.5, P);
  const over = G.mode === 'over', an = over ? .7 + G.dead * .16 : Math.sin(G.camA) * .55 + .35, R = over ? lerp(12, 15, P) : lerp(11.5, 14, P), hy = over ? 6 : 4.4 + Math.sin(G.camA * .7) * .8;
  const sx = !over && P < .5 ? 3.6 * (1 - P) : 0; // sur grand écran le menu est à gauche, le bateau à droite
  _p.set(lerp(boat.x + Math.sin(an) * R, gx, k), lerp(hy, H, k), lerp(boat.z + Math.cos(an) * R, D + pz * .3, k)); cam.p.copy(_p);
  cam.l.set(lerp(boat.x - sx * Math.cos(an), cam.x * lerp(.62, .82, P), k), lerp(lerp(2, -1.4, P), 0, k), lerp(boat.z + sx * Math.sin(an), L + pz * .45, k));
  G.shake = damp(G.shake, 0, 5, dt); const s = G.shake * G.shake * .8, t = performance.now() * .05; camera.position.set(cam.p.x + Math.sin(t * 1.3) * s, cam.p.y + Math.sin(t * 1.7 + 1) * s, cam.p.z + Math.sin(t * 1.1 + 2) * s * .5);
  camera.lookAt(cam.l); camera.rotateZ(-boat.vx * .0016 * k + Math.sin(t * 1.9) * s * .012); G.fov = damp(G.fov, boat.dash > 0 ? 1 : 0, 7, dt); camera.fov = lerp(lerp(42, 52, P), lerp(50, 60, P), k) + G.fov * 11; camera.updateProjectionMatrix(); U.uBendZ.value = lerp(-6, 0, k) + Math.min(0, pz);
}

/* ─── Marques sur l'eau ─── */
function drawDecals() {
  const D = Decals; D.begin();
  for (const e of E) { const c = K[e.t]; if (e.z < -115 && e.t !== 'whirl') continue;
    if (e.t === 'whirl') D.add(DEC.whirl, e.x, e.z, 5, 5, 1, '#8a6bff'); else if (e.t === 'current') D.add(DEC.arrows, e.x, e.z, e.hw, e.hl, 1, '#7af0ff', e.d > 0 ? PI : 0); else if (e.t === 'eagle') D.add(DEC.shadow, e.x, e.z, 2.6 - e.y * .1, 1.6, clamp(1.2 - e.y * .08, .3, 1)); else if (e.t === 'trunk') D.add(DEC.foam, e.x, e.z, e.lx * 1.45, 1.7, .8, '#fff', e.ang, e.ph); else if (e.foam) D.add(DEC.foam, e.x, e.z - (e.lz ? .2 : 0), e.foam, e.foam + e.lz * .8, .85, '#fff', e.ang, e.ph);
    if (e.back && e.z > boat.z + 1) D.add(DEC.lane, e.x, boat.z + 3, 1.3, 7, .9, '#ff3b2f'); // couloir du requin qui arrive par derrière
    if (e.t === 'crate') D.add(DEC.glow, e.x, e.z, 3.4, 3.4, .55 + Math.sin(G.T * 5) * .15, e.m.userData.C, 0, 0, 1); if (e.t === 'gold') D.add(DEC.glow, e.x, e.z, 3.6, 3.6, .6, '#ffc21a'); if (e.t === 'hippo' && e.up < .4 && e.z > -70) D.add(DEC.target, e.x, e.z, 2, 2, .4, '#ffb347'); if (e.t === 'tentacle' && e.age < 1.3) D.add(DEC.target, e.x, e.z, 1.9, 1.9, 1, '#ff3b5e'); if (e.t === 'eagle' && e.st && e.sa < 1.2) D.add(DEC.target, e.tx, boat.z, 1.6, 1.6, .9, '#ff3b5e'); if (e.t === 'mine') D.add(DEC.glow, e.x, e.z, 2.2, 2.2, .35 + Math.sin(G.T * 9 + e.ph) * .25, '#ff2a2a'); }
  if (boss && !boss.dead) { D.add(DEC.foam, boss.x, boss.z, boss.r * 1.7, boss.r * 1.7 + boss.lz, 1); if (boss.st === 'aim') D.add(DEC.lane, boss.x, boat.z - 10, 2.9, 30, .8, '#ff3b2f'); }
  for (const m of marks) D.add(DEC.target, m.x, m.z, m.r * (1 + m.t * .25), m.r * (1 + m.t * .25), 1, '#ff3b2f'); for (const s of subs) D.add(DEC.foam, s.x, s.z, 2, 5, .9); for (const c of convoy) if (c.j <= 0) D.add(DEC.foam, c.x, c.z, 1, 1, .7);
  for (const b of eb.L) D.add(DEC.glow, b.x, b.z, 1.9 * (b.k || 1), 1.9 * (b.k || 1), .75, '#ff1fb4');
  if (G.wave) { D.add(DEC.ring, G.wave.x, G.wave.z, G.wave.r * 1.16, G.wave.r * 1.16, clamp(1.4 - G.wave.r / 100, 0, 1), '#ffb82e', 0, 0, 1.5); D.add(DEC.ring, G.wave.x, G.wave.z, G.wave.r * .8, G.wave.r * .8, clamp(1 - G.wave.r / 80, 0, 1), '#ffffff', 0, 0, .7); }
  for (const d of Decals2) D.add(d.t, d.x, d.z, d.r, d.r, d.a * d.l / d.m, d.c, 0, 0, d.k); if (S.magnet > 0) D.add(DEC.ring, boat.x, boat.z, 4 + G.T * 9 % 9, 4 + G.T * 9 % 9, 1 - (G.T * 9 % 9) / 9, '#ffd23f', 0, 0, 1.1); if (boat.sink < .5) D.add(DEC.shadow, boat.x, boat.z + .2, 1.8, 3.3, .8); D.end();
}

/* ─── Boucle principale ─── */
let _ts = 0, _raf = 0;
function advance(dt) { let t = Math.min(dt, .1); while (t > 0) { const h = Math.min(t, 1 / 60 + .001); if (!paused) step(h); t -= h; } }
function present(dt) {
  if (!paused) { moveCam(dt); Parts.update(dt, dt * G.ts); pb.draw(); eb.draw(); tb.draw(); drawDecals(); }
  Gfx.hit = damp(Gfx.hit, 0, 4, dt); const o = Gfx.mOut.uniforms; o.uSpeed.value = damp(o.uSpeed.value, calm ? 0 : boat.dash > 0 ? 1 : 0, 8, dt); o.uSlow.value = damp(o.uSlow.value, S.running && S.slow > 0 ? 1 : 0, 5, dt); o.uDead.value = damp(o.uDead.value, G.mode === 'over' ? 1 : 0, 1.4, dt); WATER.uSpeed.value = o.uSpeed.value;
  if (S.running) UI.hud(); Sound.ambient(S.running ? clamp((World.flow - 10) / 26, 0, 1) : 0, RAIN.uAmt.value); Gfx.render();
}
function loop(now) { _raf = requestAnimationFrame(loop); const ms = _ts ? now - _ts : 16; _ts = now; try { advance(ms / 1000); present(Math.min(ms / 1000, .1)); if (S.running && !paused) Gfx.adapt(ms); } catch (e) { console.error('Hormuz:', e); } }
