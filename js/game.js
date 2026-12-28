/* ══════════════════════════════════════════════════════════════
   HORMUZ 3D — le jeu : pilotage, rencontres, combat, boss, caméra
   ══════════════════════════════════════════════════════════════ */
'use strict';
let S = { running: false, score: 0, lives: 1, level: 1, gameSeconds: 0 }; // partie en cours
let MAX_LIVES = 1, nextFrancBonus = FRANC_BONUS, paused = false;
const G = { mode: 'menu', ts: 1, stop: 0, slowmo: 0, shake: 0, camK: 0, camA: .5, fov: 0, wave: null, dead: 0, dist: 0, T: 0, choose: null };
const boat = { x: 0, z: 0, vx: 0, vz: 0, m: null, inv: 0, dash: 0, dx: 0, sink: 0, roll: 0, flap: 0, fire: 0 };
const E = [];              // tout ce qui flotte, nage ou vole
let boss = null, subs = [], marks = [], lanes = [], bolts = [], convoy = [];
let pb, eb, tb;            // tirs du joueur, tirs ennemis, torpilles alliées
/* Un niveau = une barre de points à remplir, puis le boss s'il y en a un */
const lvNeed = lv => PTS_LVL + PTS_UP * (lv - 1);
const prog = () => S.level >= MAX_LVL ? 1 : clamp((S.score - (S.lvAt || 0)) / lvNeed(S.level), 0, 1);
const isMS = () => S.level >= MAX_LVL;
const up = k => (S.up && S.up[k]) || 0;      // rang d'une amélioration
const comboT = () => COMBO_TIME + up('chain') * 1.5, dashCost = () => 30 - up('dash') * 7;

function add(t, x, z, o = {}) {
  const k = K[t], hp = k.hp ? k.one ? k.hp : Math.round(k.hp * hpK(S.level)) : 0;
  const e = { t, x, z, y: 0, vx: 0, vz: 0, ang: 0, r: k.r, lx: k.lx || 0, lz: k.lz || 0, hp, max: hp, near: 9, ph: rnd(TAU), age: 0, fl: 0, foam: k.foam, ...o };
  e.m = Pool.get(t, e); if (t === 'trunk') { e.lx *= e.sc || 1; e.m.scale.setScalar(e.sc || 1); }
  place(e); E.push(e); return e;
}
function kill(i) { const e = E[i]; if (e.loot) { e.loot.forEach(c => Pool.put(c.m)); e.loot = null; } if (e.fl > 0) Pool.flash(e.m, false); Pool.put(e.m); E.splice(i, 1); }
function drop(e) { const i = E.indexOf(e); if (i >= 0) kill(i); }
function place(e) { e.m.position.set(e.x, e.y, e.z); e.m.rotation.y = e.ang; }
const flowBase = () => (12 + (S.level - 1) * .6 + Math.min(20, (S.msT || 0) * .07)) * (S.ev && EV[S.ev.k].flow || 1); // la mort subite accélère sans cesse

/* ─── Partie ─── */
function startGame(r) { // r : partie interrompue à reprendre
  Sound.init(); clearRun(); if (!r) Run.archive(); const lv = r ? r.lv : 1, bi = biomeOf(lv);
  MAX_LIVES = Math.max(hasFranc ? 10 : 1, r ? r.m : 1); nextFrancBonus = r ? r.nf : FRANC_BONUS; paused = false; G.choose = null;
  S = { running: true, lives: MAX_LIVES, score: 0, level: 1, lvAt: 0, gameSeconds: 0, combo: 0, mult: 1, ct: 0, best: 0, saved: 0, kills: 0, en: 100, crow: 0, shield: 0, multi: 0, magnet: 0, slow: 0, rec: getTop3()[0] || 0, recDone: false, tip: 0, up: {}, sv: 3 };
  if (r) Object.assign(S, { lives: r.l, score: r.s, level: lv, lvAt: r.at, up: r.up, gameSeconds: r.t, saved: r.sv, kills: r.k, best: r.b, shield: r.sh, crow: r.cr, evDone: r.ev, bossDone: r.bd, msT: r.ms, crate1: 1, tip: 9, recDone: r.s > (getTop3()[0] || 0) });
  Object.assign(boat, { vx: 0, vz: 0, inv: r ? 3 : 1.5, dash: 0, sink: 0, tx: null, fire: 0 }); In.reset();
  if (World.bi !== bi || r) World.reset(bi); else { World.hour = 16; World.weather = { type: 'clear', t: 0, k: 0 }; }
  G.mode = 'play'; G.dead = 0; G.ts = 1; G.slowmo = 0; G.runs = +store.get('hz_runs', 0); store.set('hz_runs', G.runs + 1);
  Spawn.reset(); World.prepare(biomeOf(Math.min(MAX_LVL, lv + 1))); Sound.bi = bi; Sound.inten = clamp((lv - 1) / 14, .1, 1); Sound.boss = false; Sound.muffle(false); Sound.play('crow'); boat.flap = 1.2; UI.start(lv, bi); Run.save();
}
/* Partie interrompue (appel, appli fermée, menu) : on peut la reprendre là où elle en était */
const Run = {
  save() { if (S.running && S.lives > 0) store.set('hz_run', JSON.stringify({ s: S.score, l: S.lives, m: MAX_LIVES, lv: S.level, at: S.lvAt, up: S.up, t: S.gameSeconds | 0, sv: S.saved, k: S.kills, b: S.best, sh: S.shield, cr: S.crow | 0, nf: nextFrancBonus, ev: S.evDone ? 1 : 0, bd: S.bossDone ? 1 : 0, ms: S.msT || 0 })); },
  load() {
    try {
      const r = JSON.parse(store.get('hz_run', '') || 'null'); if (!r || !r.up || !['s', 'l', 'm', 'lv', 'at', 't', 'sv', 'k', 'b', 'sh', 'cr', 'nf', 'ev', 'bd', 'ms'].every(k => Number.isFinite(r[k]) && r[k] >= 0)) return null;
      const u = {}; for (const k in UPS) { const n = clamp(r.up[k] | 0, 0, UPS[k]); if (n) u[k] = n; } r.up = u; r.lv |= 0; r.m = clamp(r.m | 0, 1, 10); r.l = clamp(r.l | 0, 0, r.m);
      return r.lv >= 1 && r.lv <= MAX_LVL && r.l > 0 && r.s > 0 ? r : null;
    } catch (e) { return null; }
  },
  clear() { store.set('hz_run', ''); },
  archive() { const r = this.load(); if (r) saveScore(r.s); this.clear(); }   // nouvelle partie : le score de l'ancienne compte quand même
};
function clearRun() { while (E.length) kill(0); for (const c of convoy) Pool.put(c.m); convoy = []; for (const s of subs) Pool.put(s.m); subs = []; marks = []; lanes = []; bolts = []; if (boss) { Pool.flash(boss.m, false); Pool.put(boss.m); boss = null; } pb.clear(); eb.clear(); tb.clear(); G.wave = null; G.choose = null; Parts.clear(); UI.boss(null); }
function toMenu() { clearRun(); S.running = false; paused = false; G.mode = 'menu'; G.dead = 0; boat.sink = 0; boat.dash = 0; boat.inv = 0; G.ts = 1; World.reset(0); Sound.boss = false; Sound.inten = 0; Sound.bi = 0; Sound.muffle(false); UI.menu(); }
function gameOver() {
  S.running = false; G.mode = 'over'; G.dead = .001; G.slowmo = 1.1; Sound.boss = false; Sound.muffle(true); Sound.play('bigboom'); Sound.play('over'); haptic('error');
  Parts.boom(boat.x, 1.2, boat.z, 2); Parts.feathers(boat.x, 2, boat.z, 26, ['#ff9a3c', '#0fb5a6', '#1f5bff']); saveScore(S.score); Run.clear(); UI.over();
}
function togglePause(force) { if (!S.running || G.choose) return; paused = force === undefined ? !paused : force; if (paused) { Sound.muffle(true); Run.save(); } else { Sound.muffle(false); if (G.T - (S.res ?? -9) > 5) { S.res = G.T; G.ts = .12; G.slowmo = Math.max(G.slowmo, .7); } } UI.pause(paused); }

function addScore(n, x, y, z, cls) {
  S.score += n; if (x !== undefined) Pop.show('+' + n, x, y, z, cls);
  while (hasFranc && !isMS() && S.score >= nextFrancBonus) { nextFrancBonus += FRANC_BONUS; if (S.lives < MAX_LIVES) { S.lives++; Pop.show(T('life'), boat.x, 4, boat.z, 'life'); Sound.play('gold'); } }
  if (!S.recDone && S.rec > 0 && S.score > S.rec) { S.recDone = true; UI.toast(T('newRec'), 'gold'); Sound.play('gold'); }
}
function comboUp(n = 1) { S.combo += n; S.ct = comboT(); const m = S.combo >= 40 ? 5 : S.combo >= 22 ? 4 : S.combo >= 10 ? 3 : S.combo >= 3 ? 2 : 1; if (m > S.mult) { S.mult = m; UI.combo(true); Sound.play('ready'); haptic('light'); } S.best = Math.max(S.best, S.combo); }
const gain = (en, cr) => { S.en = Math.min(100, S.en + en); const b = S.crow; S.crow = Math.min(100, S.crow + cr * (1 + up('voice') * .35)); if (b < 100 && S.crow >= 100) { Sound.play('ready'); haptic('success'); UI.crowReady(); } };

function save(e) { // un poussin est sauvé
  const n = e.lost ? 1 : e.pts; comboUp(); S.saved++; addScore(n * S.mult, e.x, 2.4, e.z, S.mult > 1 ? 'gold' : ''); Sound.play('chick', S.combo - 1); haptic('light'); gain(9, 2.2 + n); Parts.feathers(e.x, 1, e.z, 7); boat.flap = Math.max(boat.flap, .4);
  if (convoy.length < 9) { const m = Pool.get('chick', { pts: e.pts }); m.scale.setScalar(.92); convoy.push({ m, pts: e.pts, x: e.x, z: e.z, h: 0, j: 1 }); }
}
function take(e) { // bonus ramassé
  const t = e.t; if (t === 'chick') return save(e);
  Parts.burst(e.x, 1.4, e.z, 20, { c: ['#ffffff', '#ffe37a'], v: 9, l: .6, s: .34, add: 1, g: 6 }); haptic('success');
  if (t === 'gold') { comboUp(2); S.saved++; addScore(10, e.x, 3, e.z, 'huge'); if (S.lives < MAX_LIVES) { S.lives++; Pop.show(T('life'), boat.x, 4.6, boat.z, 'life'); } gain(40, 20); Sound.play('gold'); }
  else if (t === 'candy') { boat.inv = Math.max(boat.inv, 5); boat.star = 5; UI.toast(T('candy'), 'pink'); Sound.play('power'); }
  else { const p = e.pow; if (p === 'shield') S.shield = 1; else S[p] = (p === 'slow' ? 6 : 11) * (1 + up('long') * .4); UI.toast(T(p), p); Sound.play('power'); }
}
function explode(x, z, r, by) { // explosion en chaîne
  Parts.boom(x, .8, z, r / 5); Decals2.push({ t: DEC.ring, x, z, r: 1, vr: r * 3.2, a: 1, c: '#ffb060', k: 2.4, l: .35, m: .35 }); Sound.play('boom'); shake(.35);
  for (const o of E.slice()) if (o !== by && !o.dead && K[o.t].hp && Math.hypot(o.x - x, o.z - z) < r + o.r) hurtE(o, 5 * hpK(S.level), true);
  if (!K[by?.t]?.good && Math.hypot(boat.x - x, boat.z - z) < r * .52) hitBoat();
}
function hurtE(e, d, chain) {
  if (e.dead || !e.hp) return; e.hp -= d; if (e.hp > 0) { e.fl = .07; Pool.flash(e.m, true); Sound.play('hit'); return; } destroy(e, chain);
}
// Souffle sans danger pour le joueur : turbo de choc, tirs explosifs
function blast(x, z, r, d, c = '#ffb060') { Decals2.push({ t: DEC.ring, x, z, r: 1, vr: r * 3, a: 1, c, k: 2, l: .34, m: .34 }); for (const o of E.slice()) if (!o.dead && !K[o.t].good && Math.hypot(o.x - x, o.z - z) < r + o.r) { if (o.t === 'rock') smash(o); else if (K[o.t].hp && !o.ns) hurtE(o, d * hpK(S.level), true); } }
function destroy(e, chain) {
  if (e.dead) return; if (DIE[e.t]?.(e)) return; e.dead = 1; const k = K[e.t]; S.kills++; if (S.ct > 0) S.ct = Math.min(comboT(), S.ct + 1.2); gain(5, 1.8);
  if (k.pts) addScore(k.pts, e.x, 2.6 + e.y, e.z, 'kill'); const x = e.x, z = e.z, t = e.t, y = Math.max(.8, e.y); drop(e);
  if (k.boom) { explode(x, z, k.boom, { t: 'chick' }); return; }
  if (up('blast') && !chain) { Parts.boom(x, 1, z, .7); blast(x, z, 4.2, 3); }
  if (t === 'trunk') { Parts.burst(x, .6, z, 16, { c: ['#8a5530', '#e8bd86', '#6b3f20'], v: 8, l: .9, s: .5 }); Sound.play('smash'); return; }
  if (k.fx === 'feather') Parts.feathers(x, y, z, 18, ['#ffffff', '#7a4a2c', '#4a2c1a']); else if (k.fx === 'boom') Parts.boom(x, y, z, 1.15); else if (k.fx === 'ghost') Parts.burst(x, 1.5, z, 22, { c: ['#bff6ff', '#ffffff'], v: 6, up: 2, l: 1, s: .7, add: 1, g: -3 }); else if (k.fx === 'potion') { Parts.burst(x, 1, z, 26, { c: ['#7dff4a', '#b48aff', '#e8ffd0'], v: 11, up: 1.6, l: .9, s: .6, add: 1, g: 9 }); Parts.splash(x, z, 1.5); } else if (k.fx === 'fire') Parts.burst(x, 1, z, 24, { c: ['#ff5a1f', '#ffc23f'], v: 10, l: .7, s: .8, add: 1, g: 3 });
  else { Parts.splash(x, z, 1.5); Parts.burst(x, y, z, 9, { c: ['#ffffff', '#ffe9a8'], v: 7, l: .5, s: .5, add: 1, g: 4 }); }
  Sound.play(k.fx === 'boom' || k.fx === 'fire' ? 'boom' : 'splash'); shake(.16); if (k.gift && Math.random() < k.gift) add('crate', x, z, { pow: pick(POWS) });
}
function hitBoat(force) {
  if (!S.running || boat.inv > 0 || boat.dash > 0) return false;
  Sound.play('hurt'); haptic('heavy'); shake(1); Gfx.hit = 1; Parts.boom(boat.x, .8, boat.z + .6, .34); G.stop = .09;
  if (S.shield) { S.shield = 0; boat.inv = 1.6; Sound.play('shield'); Parts.burst(boat.x, 1.4, boat.z, 26, { c: ['#38e8ff', '#ffffff'], v: 12, l: .7, s: .4, add: 1, g: 3 }); return true; }
  S.lives--; S.combo = 0; S.mult = 1; S.ct = 0; UI.combo(false); if (S.lives <= 0) { S.lives = 0; UI.hud(true); gameOver(); return true; }
  boat.inv = 3.2; boat.vz += 9; eb.clear();
  if (convoy.length) { Pop.show(T('lost'), boat.x, 4, boat.z, 'bad'); convoy.forEach(c => { Pool.put(c.m); const a = rnd(TAU); add('chick', clamp(c.x + Math.cos(a) * 1.5, -LIMX, LIMX), Math.min(c.z, boat.z) - 3, { pts: c.pts, lost: 1, vx: Math.cos(a) * 7, vz: -World.flow - rnd(8, 17), safe: .5 }); }); convoy = []; }
  Run.save(); return true;
}
const shake = v => { if (!calm) G.shake = Math.min(1.2, Math.max(G.shake, v)); };

/* ─── Turbo et Cocorico ─── */
function dash() {
  if (!S.running || paused || boat.dash > 0) return; if (S.en < dashCost()) { Sound.play('deny'); UI.deny(); return; }
  S.en -= dashCost(); if (up('boom')) blast(boat.x, boat.z - 2, 7, 5, '#38e8ff'); boat.dash = .5; const d = In.dir(); boat.dx = Math.abs(d) > .25 ? Math.sign(d) : 0; Sound.play('dash'); haptic('medium'); Parts.splash(boat.x, boat.z + 2, 1.4); G.fov = 1; S.dashed = 1;
}
function crow() {
  if (!S.running || paused || S.crow < 100) { if (S.running && !paused) Sound.play('deny'); return; }
  S.crow = 0; S.crowed = 1; boat.flap = 1.8; boat.inv = Math.max(boat.inv, 1.4); G.wave = { r: 1, x: boat.x, z: boat.z, b: 0 }; Sound.play('crow'); haptic('success'); shake(.7); G.slowmo = .35; UI.toast(T('crow'), 'gold'); eb.clear(); boomLight.color.set('#ffd23f'); boomLight.position.set(boat.x, 5, boat.z); boomLight.intensity = 900;
}

/* ─── Tir automatique ─── */
function autoFire(dt) {
  boat.fire -= dt; if (boat.fire > 0 || boat.sink) return; const lv = S.level; let tg = null, bs = 1e9;
  for (const e of E) if (SHOOT(e) && e.z < boat.z - 2 && e.z > boat.z - 72) { const s = Math.abs(e.x - boat.x) * 3.2 + (boat.z - e.z) * .5 + (e.t === 'trunk' ? 14 : e.t === 'fox' ? -12 : 0); if (Math.abs(e.x - boat.x) < 5.5 && s < bs) { bs = s; tg = e; } }
  if (boss && boss.hit && boss.z < boat.z - 3 && (!tg || bs > 22)) tg = boss; if (!tg) return;
  const n = (lv >= 13 ? 3 : lv >= 5 ? 2 : 1) + up('cannon') + (S.multi > 0 ? 2 : 0), tx = tg.ax ?? tg.x, sp = 74, dz = boat.z - 2.4 - tg.z, a0 = clamp(Math.atan2(tx + (tg.vx || 0) * dz / sp - boat.x, dz), -.3, .3);
  for (let i = 0; i < n; i++) { const o = i - (n - 1) / 2, a = a0 + (S.multi > 0 ? o * .085 : n > 3 ? o * .03 : 0); pb.add(boat.x + o * .5, boat.z - 2.6, Math.sin(a) * sp, -Math.cos(a) * sp, { l: 1.15, r: .5, p: up('pierce') * 2 }); }
  Parts.emit(boat.x, 1.1, boat.z - 2.9, 0, 0, 0, .07, 1.7, '#8ff3ff', 2.5); Sound.play('shoot'); boat.fire = lerp(.46, .27, (lv - 1) / (MAX_LVL - 1)) * (S.multi > 0 ? .8 : 1) * Math.pow(.85, up('rate')); boat.tg = tg;
}
// Poussins canonniers : plus le convoi est long, plus il tire
function guardFire(dt) {
  if (!up('guard') || !convoy.length || (S.gf = (S.gf || 0) - dt) > 0) return; const t = boat.tg; if (!t || t.dead || (t !== boss && !E.includes(t)) || t.z > boat.z - 4) return; S.gf = clamp(2.6 / convoy.length, .26, 1.6) / up('guard');
  const c = pick(convoy), dx = (t.ax ?? t.x) - c.x, dz = t.z - c.z, d = Math.hypot(dx, dz) || 1; pb.add(c.x, c.z - 1, dx / d * 66, dz / d * 66, { l: 1.5, r: .5, k: .7 }); c.j = Math.max(c.j, .12);
}

/* Distance bateau ↔ objet (capsules) : négative = contact */
function segD(px, pz, e) { let dx = 0, dz = 0; if (e.lx) { dx = Math.cos(e.ang) * e.lx; dz = -Math.sin(e.ang) * e.lx; } else if (e.lz) { dx = Math.sin(e.ang) * e.lz; dz = Math.cos(e.ang) * e.lz; } const l = dx * dx + dz * dz, t = l ? clamp(((px - e.x) * dx + (pz - e.z) * dz) / l, -1, 1) : 0; return Math.hypot(px - e.x - dx * t, pz - e.z - dz * t); }
function dist(e) { if (e.segs) { let d = 9; for (const s of e.segs) if (!s.hi) d = Math.min(d, Math.hypot(boat.x - s[0], boat.z - 1.2 - s[1]), Math.hypot(boat.x - s[0], boat.z + 1 - s[1])); return d - e.r - .72; } return Math.min(segD(boat.x, boat.z - 1.35, e) + .12, segD(boat.x, boat.z, e), segD(boat.x, boat.z + 1.3, e)) - e.r - .78; }
const inShot = (b, e) => { if (e.segs) return e.segs.some(s => Math.hypot(b.x - s[0], b.z - s[1]) < e.r + b.r + .2); return segD(b.x, b.z, e) < e.r + b.r + .15; };

/* Effets au sol éphémères */
const Decals2 = [];

/* ─── Un pas de simulation ─── */
function step(rdt) {
  const play = S.running; let k = 1; if (G.stop > 0) { G.stop -= rdt; k = .04; } else if (G.slowmo > 0) { G.slowmo -= rdt; k = .28; }
  G.ts = damp(G.ts, k, 16, rdt); const dt = rdt * G.ts, wdt = dt * (play && S.slow > 0 ? .5 : 1); G.T += dt;
  const lv = S.level, base = G.mode === 'play' ? flowBase() : G.mode === 'over' ? 3 : 7; World.flow = damp(World.flow, base * (boat.dash > 0 ? 2.5 : 1), boat.dash > 0 ? 12 : 3, dt); World.update(rdt, wdt); G.dist = World.S;
  if (play) {
    S.gameSeconds += dt; if (S.ct > 0 && (S.ct -= wdt) <= 0) { S.combo = 0; S.mult = 1; UI.combo(false); } for (const q of ['multi', 'magnet', 'slow']) if (S[q] > 0) S[q] = Math.max(0, S[q] - dt); S.en = Math.min(100, S.en + 8 * dt);
    if (lv >= MAX_LVL) S.msT = (S.msT || 0) + dt;
    story(dt); Spawn.step(dt); autoFire(dt); guardFire(dt); tips(dt); if ((S.sv -= rdt) < 0) { S.sv = 5; Run.save(); }
  }
  moveBoat(dt); if (boss) updBoss(wdt);
  // Rencontres
  for (let i = E.length - 1; i >= 0; i--) {
    const e = E[i]; if (!e) continue; e.age += wdt; UPD[e.t]?.(e, wdt, e.m); if (e.gone) { drop(e); continue; }
    e.x += e.vx * wdt; e.z += (World.flow + e.vz) * wdt; if (K[e.t].hp && !K[e.t].free) e.x = clamp(e.x, -RIVER + .8, RIVER - .8); place(e); if (e.fl > 0 && (e.fl -= dt) <= 0) Pool.flash(e.m, false);
    if (e.z > 32 || (e.back && e.z < -95)) { drop(e); continue; } if (!play || !S.running) continue; const c = K[e.t];
    if (c.good) { if (!(e.safe > 0) && Math.hypot(e.x - boat.x, e.z - clamp(e.z, boat.z - 1.7, boat.z + 1.7)) < e.r + 1.15) { drop(e); take(e); } continue; }
    if (c.eat && !e.fed) for (const o of E) if (o.t === 'chick' && !o.gone && Math.hypot(o.x - e.x, o.z - e.z) < 1.7 && e.z < boat.z && e.z > -70 && !e.off) { o.gone = 1; e.fed = 1; Pop.show(T('eaten'), e.x, 2.4, e.z, 'bad'); Parts.feathers(o.x, 1, o.z, 12); Sound.play('eaten'); break; }
    if (!c.hurt || e.off) continue;
    if (e.z < boat.z - 9 || e.z > boat.z + 9) { if (e.z > boat.z + 5 && e.near < 1.05 && !e.nm && boat.inv <= 0 && !e.back) nearMiss(e); continue; }
    const d = dist(e); if (d >= 0) { e.near = Math.min(e.near, d); if (e.z > boat.z + 3.4 + e.lz && e.near < 1.05 && !e.nm && boat.inv <= 0 && !e.back) nearMiss(e); continue; }
    e.nm = 1; if (c.solid) { const a = Math.atan2(boat.x - e.x, .001 + boat.z - e.z); boat.x = clamp(boat.x + Math.sign(boat.x - e.x || 1) * 12 * dt, -LIMX, LIMX); if (boat.dash > 0) boat.dash = 0; hitBoat(); continue; }
    if (boat.dash > 0 || boat.star > 0) { if (!c.ray && (c.sm || c.hp)) smash(e); continue; }
    if (boat.inv > 0) continue; if (c.boom) { drop(e); Parts.boom(e.x, .8, e.z, 1.1); Sound.play('boom'); hitBoat(); } else { hitBoat(); if (c.brk) destroy(e, true); }
  }
  // Tirs
  for (let i = pb.L.length - 1; i >= 0; i--) {
    const b = pb.L[i]; b.x += b.vx * dt; b.z += b.vz * dt; b.l -= dt; let hit = b.l <= 0 || Math.abs(b.x) > RIVER + 1.5;
    if (!hit) for (const e of E) { const c = K[e.t]; if (c.hard && !c.good) { if (Math.hypot(b.x - e.x, b.z - e.z) < e.r + .3) { hit = true; Sound.play('tink'); Parts.burst(b.x, 1, b.z, 3, { c: ['#cfd6e0', '#8ff3ff'], v: 5, l: .3, s: .25 }); break; } } else if (SHOOT(e) && b.o !== e && inShot(b, e)) { if (b.p > 0) { b.p--; b.o = e; } else hit = true; Parts.burst(b.x, 1, b.z, 3, { c: ['#8ff3ff', '#ffffff'], v: 7, l: .25, s: .4, add: 1 }); hurtE(e, b.d); if (hit) break; } }
    if (!hit && boss?.hit && boss.D.block?.(boss, b.x, b.z)) { hit = true; Sound.play('tink'); Parts.burst(b.x, 1.6, b.z, 4, { c: ['#4fd8ff', '#ffffff'], v: 8, l: .3, s: .3, add: 1 }); }
    if (!hit && boss && boss.hit && inShot(b, boss)) { hit = true; Parts.burst(b.x, 1.6, b.z, 3, { c: ['#ffe37a', '#ffffff'], v: 8, l: .25, s: .5, add: 1 }); hurtBoss(b.d); }
    if (hit) pb.L.splice(i, 1);
  }
  for (let i = eb.L.length - 1; i >= 0; i--) {
    const b = eb.L[i]; b.x += b.vx * wdt; b.z += b.vz * wdt; b.l -= wdt; if (Math.random() < wdt * 26) Parts.emit(b.x, b.y, b.z, 0, .4, 0, .3, .7, '#ff3fc4', 1.5);
    if (b.l <= 0 || b.z > 30 || Math.abs(b.x) > RIVER + 3) { eb.L.splice(i, 1); continue; } if (play && S.running && Math.hypot(b.x - boat.x, b.z - clamp(b.z, boat.z - 1.6, boat.z + 1.5)) < b.r + .72) { if (boat.inv > 0 || boat.dash > 0) { if (boat.dash > 0) eb.L.splice(i, 1); continue; } eb.L.splice(i, 1); hitBoat(); break; }
  }
  updSubs(wdt); updMarks(wdt); updLanes(wdt); updWave(dt); updConvoy(dt);
  for (let i = Decals2.length - 1; i >= 0; i--) { const d = Decals2[i]; d.l -= wdt; d.r += d.vr * wdt; d.z += World.flow * wdt * .4; if (d.l <= 0) Decals2.splice(i, 1); }
}
function nearMiss(e) { e.nm = 1; Pop.show(T('near'), boat.x + Math.sign(e.x - boat.x) * 1.5, 2.6, boat.z, 'near'); gain(14, 4); if (S.ct > 0) S.ct = Math.min(comboT(), S.ct + 1.5); Sound.play('near'); haptic('light'); }
function smash(e) { const x = e.x, z = e.z, t = e.t; G.stop = .045; shake(.45); haptic('medium'); if (t === 'rock') { drop(e); S.kills++; addScore(1, x, 2.4, z, 'kill'); Parts.burst(x, .8, z, 22, { c: ['#8b929e', '#c3c9d2', '#6f7683'], v: 13, up: 1.3, l: .9, s: .7 }); Parts.splash(x, z, 1.4); Sound.play('smash'); if (!S.sm) { S.sm = 1; Pop.show(T('smash'), x, 4, z, 'gold'); } } else if (K[t].boom) { S.kills++; drop(e); addScore(1, x, 2.4, z, 'kill'); Parts.boom(x, 1, z, 1.2); Sound.play('boom'); } else { e.hp -= 8 * hpK(S.level); if (e.hp <= 0) destroy(e); else { e.fl = .08; Pool.flash(e.m, true); boat.inv = Math.max(boat.inv, .35); } } }

/* ─── Fil de la partie : temps fort à mi-niveau, boss en fin de niveau, niveau suivant ─── */
function story(dt) {
  if (S.pickT > 0 && (S.pickT -= dt) <= 0) { if (boss || S.bossAt || boat.inv > 2) S.pickT = .5; else openChoice(); }
  if (S.ev) { S.ev.t -= dt; if (S.ev.t <= 0) { const k = S.ev.k; S.ev = null; S.evDone = 1; add('crate', clamp(boat.x + rnd(-3, 3), -6, 6), -128, { pow: pick(POWS) }); add('gold', rnd(-5, 5), -136); if (k === 'rapids') UI.toast(T('delivered') + ' !', 'gold'); } return; }
  const lv = S.level, p = prog(); if (boss || S.bossAt) return;
  if (lv >= MAX_LVL) { if ((S.msE = (S.msE ?? 26) - dt) < 0) { S.msE = 24; startEvent(pick(['raid', 'storm', 'swarm', 'ambush', 'fire'])); } return; }
  const k = EVENT_AT[lv]; if (k && !S.evDone && p >= .45) { startEvent(k); return; }
  if (p >= 1) { const b = BOSS_AT[lv]; if (b && !S.bossDone) S.bossAt = { t: .8, k: b, tier: 0 }; else levelUp(lv + 1); }
}
function startEvent(k) { S.ev = { k, t: EV[k].d }; Spawn.chk = World.S; UI.event(T('e_' + k)); Sound.play('alarm'); haptic('medium'); if (EV[k].w) World.setWeather(EV[k].w, EV[k].d); }
function levelUp(lv) {
  if (convoy.length) { const n = convoy.length; gain(0, n * 3); addScore(n * 2); Pop.show(T('delivered') + ' +' + n * 2, boat.x, 4.4, boat.z, 'gold'); convoy.forEach(c => { Parts.feathers(c.x, 1, c.z, 6); Pool.put(c.m); }); convoy = []; }
  S.level = lv; S.lvAt = S.score; S.evDone = S.bossDone = 0; const bi = biomeOf(lv), nb = bi !== World.bi; World.setBiome(bi); World.prepare(biomeOf(Math.min(MAX_LVL, lv + 1))); Sound.inten = clamp((lv - 1) / 14, .1, 1); Sound.bi = bi; Sound.play('level'); haptic('success'); UI.level(lv, nb ? bi : -1);
  if (nb) { add('gate', 0, World.S - World.next * CHUNK, { bi }); if (lv < MAX_LVL) S.pickT = 2.6; else { UI.toast(T('done20'), 'gold'); addScore(200, boat.x, 4, boat.z, 'gold'); for (let i = 0; i < 5; i++) Parts.burst(rnd(-7, 7), 3, boat.z - rnd(4, 16), 26, { c: ['#1f5bff', '#ffffff', '#ff3b4a', '#ffd23f'], v: 12, up: 2, l: 1.8, s: .4, g: 7 }); } } Parts.burst(boat.x, 2, boat.z, 34, { c: ['#ffd23f', '#38e8ff', '#ff4d5e', '#ffffff'], v: 13, up: 1.6, l: 1.2, s: .38, add: 1, g: 9, k: 1.8 });
  const w = WEATHER_AT[lv]; if (w) World.setWeather(w, 34); if (up('aegis')) S.shield = 1; if (lv >= 5 && lv % 2) callSub(); Spawn.fox = 0; Run.save();
}

/* ─── Améliorations : une carte à choisir à l'entrée de chaque monde ─── */
const UPS = { cannon: 2, rate: 3, pierce: 1, blast: 1, dash: 2, boom: 1, voice: 2, magnet: 2, aegis: 1, guard: 2, chain: 2, long: 2, ram: 1, heart: 9 };
function openChoice() {
  const L = Object.keys(UPS).filter(k => up(k) < UPS[k] && (k !== 'heart' || (hasFranc && S.lives <= MAX_LIVES - 2))).sort(() => Math.random() - .5).slice(0, 3); if (!L.length) return;
  paused = true; G.choose = L; G.chT = performance.now(); In.reset(); Sound.play('ready'); Sound.muffle(true); UI.choose(L);
}
function chooseUp(i) {
  if (!G.choose || !G.choose[i] || performance.now() - G.chT < 600) return; const k = G.choose[i]; G.choose = null; paused = false; S.up[k] = up(k) + 1; if (k === 'heart') S.lives = Math.min(MAX_LIVES, S.lives + 2); if (k === 'aegis') S.shield = 1;
  Sound.muffle(false); Sound.play('power'); haptic('success'); UI.choose(null); UI.toast(T('u_' + k), 'gold'); G.ts = .12; G.slowmo = .7; boat.inv = Math.max(boat.inv, 1); Run.save();
}
function callSub() { const s = boat.x > 0 ? -1 : 1; subs.push({ m: Pool.get('sub'), x: s * 5.4, z: 34, t: .6 }); }
function updSubs(dt) {
  if (S.running) {
    if (S.bossAt && !boss && (S.bossAt.t -= dt) <= 0) { spawnBoss(S.bossAt.k, S.bossAt.tier); S.bossAt = null; }
    if (isMS() && !boss && !S.bossAt && !S.ev && S.score >= (S.nextBoss || (S.nextBoss = S.score + 150))) { S.nextBoss = S.score + 420; S.msN = (S.msN || 0) + 1; if (!S.msL?.length) S.msL = Object.values(BOSS_AT).sort(() => Math.random() - .5); S.bossAt = { t: 1, k: S.msL.pop(), tier: S.msN }; }
  }
  for (let i = subs.length - 1; i >= 0; i--) {
    const s = subs[i]; s.z -= 11 * dt; s.t -= dt; s.m.position.set(s.x, Math.sin(G.T * 1.6) * .12 - .1, s.z); s.m.rotation.z = Math.sin(G.T) * .03; if (Math.random() < dt * 22) Parts.emit(s.x + rnd(-.8, .8), .2, s.z + 4, rnd(-1, 1), 1, 2, .7, .5, '#ffffff', 0, 4, .4, .8);
    if (s.t <= 0 && s.z < 12) { s.t = .42; let g = null, bd = 60; for (const e of E) if (!K[e.t].good && (K[e.t].hurt || e.t === 'fox') && !e.aim && !e.ns && !K[e.t].ray && !K[e.t].solid && e.z < 8) { const d = Math.hypot(e.x - s.x, e.z - s.z); if (d < bd) { bd = d; g = e; } } if (!g && boss?.hit) g = boss; if (g) { if (g !== boss) g.aim = 1; tb.add(s.x, s.z - 3, 0, -14, { g, l: 4, y: .6 }); Sound.play('dash'); } }
    if (s.z < -130) { Pool.put(s.m); subs.splice(i, 1); }
  }
  for (let i = tb.L.length - 1; i >= 0; i--) { const b = tb.L[i], g = b.g; b.l -= dt; Parts.emit(b.x, .5, b.z, rnd(-.5, .5), .5, 3, .45, .6, '#d5f6ff', 0, 0, .6, .7); if (b.l <= 0 || (g !== boss && !E.includes(g))) { tb.L.splice(i, 1); continue; } const dx = g.x - b.x, dz = g.z - b.z, d = Math.hypot(dx, dz) || 1; b.vx = damp(b.vx, dx / d * 48, 7, dt); b.vz = damp(b.vz, dz / d * 48, 7, dt); b.x += b.vx * dt; b.z += b.vz * dt; if (d < g.r + 1) { tb.L.splice(i, 1); if (g === boss) { hurtBoss(6); Parts.boom(b.x, 1, b.z, .9); Sound.play('boom'); } else if (K[g.t].hp) hurtE(g, 12 * hpK(S.level)); else { drop(g); addScore(1, g.x, 2, g.z, 'kill'); Parts.boom(g.x, 1, g.z, 1); Sound.play('boom'); } } }
}
function updWave(dt) {
  const w = G.wave; if (!w) return; w.r += (28 + w.r * 1.7) * dt; if (boss?.hit && !w.b && w.r > boat.z - boss.z) { w.b = 1; hurtBoss(Math.round(10 + boss.max * .1)); }
  for (const e of E.slice()) { const c = K[e.t]; if (e.wv || Math.hypot(e.x - w.x, e.z - w.z) > w.r) continue; e.wv = 1; if (e.t === 'chick') { drop(e); save(e); } else if (e.t === 'gold') { drop(e); take(e); } else if (e.t === 'rock') { drop(e); addScore(1, e.x, 2.4, e.z, 'kill'); Parts.burst(e.x, .8, e.z, 12, { c: ['#8b929e', '#c3c9d2'], v: 11, l: .8, s: .6 }); } else if (c.hp && e.dn > 0) e.wv = 0; else if (c.hp) { e.hp = 0; e.rev = 1; if (c.boom) { drop(e); S.kills++; addScore(1, e.x, 2.4, e.z, 'kill'); Parts.boom(e.x, 1, e.z, 1); } else destroy(e); } }
  if (w.r > 135) G.wave = null;
}
function updConvoy(dt) { convoy.forEach((c, i) => { const d = 3.7 + i * 1.75, tz = boat.z + d, tx = Wake.at(d, boat.z); c.j = Math.max(0, c.j - dt * 1.9); const k = c.j > 0 ? 7 : 18; c.x = damp(c.x, tx, k, dt); c.z = damp(c.z, tz, k, dt); c.m.position.set(c.x, .08 + Math.sin(c.j * PI) * 3 + Math.sin(G.T * 5 + i) * .1, c.z); c.m.rotation.set(0, PI + Math.sin(G.T * 2 + i) * .2 + c.j * 9, Math.sin(G.T * 4 + i) * .14); const f = Math.sin(G.T * 12 + i) * .5; c.m.userData.w1.rotation.z = -f; c.m.userData.w2.rotation.z = f; if (G.mode === 'over') c.z += dt * 2; }); }

/* Conseils : chaque nouvel ennemi se présente les deux premières fois */
const Seen = { L: null, run: {}, has(t) { if (!this.L) try { this.L = JSON.parse(store.get('hz_seen', '{}')) || {}; } catch (e) { this.L = {}; } return this.run[t] === S.up || (this.L[t] || 0) > 1; }, add(t) { this.run[t] = S.up; this.L[t] = (this.L[t] || 0) + 1; store.set('hz_seen', JSON.stringify(this.L)); } };
function tips(dt) {
  if ((S.meet = (S.meet || 0) - dt) < 0) { S.meet = .4; for (const e of E) if (e.z > -72 && e.z < -8 && I18N.fr['m_' + e.t] && !Seen.has(e.t)) { Seen.add(e.t); S.meet = 5; UI.tip(T('m_' + e.t)); break; } }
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
    addEventListener('keydown', e => { if (e.target.closest?.('button') && (e.code === 'Space' || e.code === 'Enter') && (G.mode !== 'play' || paused)) return; this.keys[e.code] = true; if (/^Arrow|Space/.test(e.code)) e.preventDefault(); if (e.repeat) return; if (G.choose) { const n = ['Digit1', 'Digit2', 'Digit3', 'Numpad1', 'Numpad2', 'Numpad3'].indexOf(e.code); if (n >= 0) chooseUp(n % 3); return; } if (e.code === 'Escape' || e.code === 'KeyP') togglePause(); else if (e.code === 'Space') { if (paused) togglePause(); else dash(); } else if (e.code === 'KeyE' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') crow(); else if (e.code === 'Enter') { if (paused) togglePause(); else if (G.mode !== 'play' && UI.canStart) startGame(G.mode === 'menu' ? Run.load() : null); } if (this.kx() || this.kz()) boat.tx = null; });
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
    if (e.t === 'whirl') D.add(DEC.whirl, e.x, e.z, 5, 5, 1, '#8a6bff'); else if (e.t === 'current') D.add(DEC.arrows, e.x, e.z, e.hw, e.hl, 1, '#7af0ff', e.d > 0 ? PI : 0); else if (e.t === 'eagle') D.add(DEC.shadow, e.x, e.z, 2.6 - e.y * .1, 1.6, clamp(1.2 - e.y * .08, .3, 1)); else if (e.t === 'trunk') D.add(DEC.foam, e.x, e.z, e.lx * 1.45, 1.7, .8, '#fff', e.ang, e.ph); else if (e.foam && e.y < 1.8) D.add(DEC.foam, e.x, e.z - (e.lz ? .2 : 0), e.foam, e.foam + e.lz * .8, .85, '#fff', e.ang, e.ph);
    if (e.back && e.z > boat.z + 1) D.add(DEC.lane, e.x, boat.z + 3, 1.3, 7, .9, '#ff3b2f'); // couloir du requin qui arrive par derrière
    if (e.t === 'crate') D.add(DEC.glow, e.x, e.z, 3.4, 3.4, .55 + Math.sin(G.T * 5) * .15, e.m.userData.C, 0, 0, 1); if (e.t === 'gold') D.add(DEC.glow, e.x, e.z, 3.6, 3.6, .6, '#ffc21a'); if (e.t === 'hippo' && e.up < .4 && e.z > -70) D.add(DEC.target, e.x, e.z, 2, 2, .4, '#ffb347'); if (e.t === 'tentacle' && e.age < 1.3) D.add(DEC.target, e.x, e.z, 1.9, 1.9, 1, '#ff3b5e'); if (e.t === 'toad' && e.j) D.add(DEC.target, e.tx, e.z + (World.flow + 7) * (.85 - e.c), 1.7, 1.7, .9, '#ffb347'); if (e.t === 'spider' && e.y > 2.6 && e.z > -70) D.add(DEC.target, e.x, e.z, 1.6, 1.6, .9, '#ff3b5e'); if (e.t === 'geyser' && e.warn) D.add(DEC.target, e.x, e.z, 1.9, 1.9, 1, '#ff8a2f'); if (e.t === 'puffer' && e.inf > 0) D.add(DEC.target, e.x, e.z, 1.2 + e.inf * 2, 1.2 + e.inf * 2, .9, '#ff3b2f'); if (e.t === 'drone') D.add(DEC.shadow, e.x, e.z, 1.7, 1.7, .8); if (e.t === 'bat' || e.t === 'scarab' || (e.t === 'spider' && e.y < 4)) D.add(DEC.shadow, e.x, e.z, 1.3, 1, .8); if (e.t === 'jelly') for (const s of [-1, 1]) D.add(DEC.glow, e.x + s * 3.1, e.z, 2.2, 2.2, .5, '#c04aff'); if (e.t === 'laser') D.add(DEC.lane, e.x, e.z, .5, (e.x1 - e.x0) / 2, e.on ? .8 : e.pre ? .5 : .22, '#ff2f6a', H2); if (e.t === 'eagle' && e.st && e.sa < 1.2) D.add(DEC.target, e.tx, boat.z, 1.6, 1.6, .9, '#ff3b5e'); if (e.t === 'mine') D.add(DEC.glow, e.x, e.z, 2.2, 2.2, .35 + Math.sin(G.T * 9 + e.ph) * .25, '#ff2a2a'); }
  if (boss && !boss.dead) { if (!(boss.y > 1.5) && boss.kind !== 'hydra') D.add(DEC.foam, boss.x, boss.z, boss.r * 1.7, boss.r * 1.7 + boss.lz, 1); else if (boss.y > 1.5) D.add(DEC.shadow, boss.x, boss.z, 5, 5, .9); if (boss.st === 'aim') D.add(DEC.lane, boss.x, boat.z - 10, boss.cw, 30, .8, '#ff3b2f'); if (boss.st === 'jump' && !boss.back) D.add(DEC.target, boss.x1, boss.z1, 4.1, 4.1, 1, '#ff3b2f'); if (boss.kind === 'hydra' && boss.segs) for (const s of boss.segs) D.add(DEC.shadow, s[0], s[1], 1.7, 1.7, .7); }
  for (const m of marks) D.add(DEC.target, m.x, m.z, m.r * (1 + m.t * .25), m.r * (1 + m.t * .25), 1, m.c);
  for (const l of lanes) { if (l.t > 0) { if (l.vx) D.add(DEC.lane, l.x + l.vx * l.D / 2, -14, Math.abs(l.vx * l.D) / 2 + l.w, 36, .4, l.c); D.add(DEC.lane, l.x, -14, l.w, 36, .55 + .4 * (1 - l.t / l.m), l.c); } else D.add(DEC.lane, l.x, -14, l.w, 36, 1, l.c); } for (const s of subs) D.add(DEC.foam, s.x, s.z, 2, 5, .9); for (const c of convoy) if (c.j <= 0) D.add(DEC.foam, c.x, c.z, 1, 1, .7);
  for (const b of eb.L) D.add(DEC.glow, b.x, b.z, 1.9 * (b.k || 1), 1.9 * (b.k || 1), .75, '#ff1fb4');
  if (G.wave) { D.add(DEC.ring, G.wave.x, G.wave.z, G.wave.r * 1.16, G.wave.r * 1.16, clamp(1.4 - G.wave.r / 100, 0, 1), '#ffb82e', 0, 0, 1.5); D.add(DEC.ring, G.wave.x, G.wave.z, G.wave.r * .8, G.wave.r * .8, clamp(1 - G.wave.r / 80, 0, 1), '#ffffff', 0, 0, .7); }
  for (const d of Decals2) D.add(d.t, d.x, d.z, d.r, d.r, d.a * d.l / d.m, d.c, 0, 0, d.k); if (S.magnet > 0) D.add(DEC.ring, boat.x, boat.z, 4 + G.T * 9 % 9, 4 + G.T * 9 % 9, 1 - (G.T * 9 % 9) / 9, '#ffd23f', 0, 0, 1.1); if (boat.sink < .5) D.add(DEC.shadow, boat.x, boat.z + .2, 1.8, 3.3, .8); D.end(); drawBeams();
}
function drawBeams() {
  const B = Beams; B.begin();
  for (const e of E) {
    if (e.z < -110 || e.z > 24) continue;
    if (e.t === 'jelly') { if (e.on) { B.arc(e.x - 2.5, e.x + 2.5, .95, e.z, '#ff9af0'); B.arc(e.x - 2.5, e.x + 2.5, .95, e.z, '#bfeaff', .08); } else if (e.pre && Math.sin(G.T * 50) > 0) B.arc(e.x - 2.5, e.x + 2.5, .95, e.z, '#ff9af0', .05); }
    else if (e.t === 'laser') { const w = e.x1 - e.x0, x = (e.x0 + e.x1) / 2; if (e.on) { for (const y of [.75, 1.55]) B.add(x, y, e.z, w, .2 + Math.sin(G.T * 40) * .04, .2, '#ff2f6a', 4); } else if (e.pre && Math.sin(G.T * 50) > 0) B.add(x, 1.2, e.z, w, .06, .06, '#ff2f6a', 2); }
    else if (e.t === 'spider') B.add(e.x, e.y + 15.6, e.z - .85, .05, 30, .05, '#e6f4ff', .9);
  }
  for (const l of lanes) if (!(l.t > 0) && l.d > 0) { const p = Math.min(1, (l.D - l.d) * 9, l.d * 9); if (l.k === 'tongue' && boss) { const z0 = boss.z + 2.4, L = (9 - z0) * p; B.add(l.x, 1, z0 + L / 2, .8, .34, L, '#ff5a8a', 1.1); B.add(l.x, 1, z0 + L, 1.5, .6, 1.6, '#ff8ab0', 1.1); } else if (l.k === 'laser') { B.add(l.x, 1.3, -27, l.w * 1.5 * p, 2.2, 84, l.c, .7); B.add(l.x, 1.3, -27, l.w * .4 * p, .8, 84, '#ffffff', 1.5); } }
  for (const b of bolts) { let x = b.x + 3, y = 26; for (let i = 1; i <= 6; i++) { const nx = lerp(b.x + 3, b.x, i / 6) + (i < 6 ? rnd(-1.3, 1.3) : 0), ny = 26 - i * 4.33, L = Math.hypot(nx - x, ny - y); B.add((x + nx) / 2, (y + ny) / 2, b.z, .32, L, .32, '#bfeaff', 5, 0, Math.atan2(nx - x, y - ny)); x = nx; y = ny; } }
  B.end();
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
