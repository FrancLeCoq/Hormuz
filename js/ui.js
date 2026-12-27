/* ══════════════════════════════════════════════════════════════
   HORMUZ 3D — interface : menu, affichage en jeu, pause, bilan
   ══════════════════════════════════════════════════════════════ */
'use strict';
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 21S2.5 15 2.5 8.6A5.1 5.1 0 0 1 12 6.1a5.1 5.1 0 0 1 9.5 2.5C21.5 15 12 21 12 21z"/></svg>';
/* Icônes des améliorations */
const UPI = {
  cannon: 'M10.2 21V6L12 2l1.8 4v15zM5 21v-8l1.5-3.5L8 13v8zM16 21v-8l1.5-3.5L19 13v8z', rate: 'M13.5 2 4.8 13.4h5.6L9 22l9.6-12h-6z', pierce: 'M2 10.6h11.5V6L22 12l-8.5 6v-4.6H2z', blast: 'm12 1.5 2.4 6 6.1-2.3-2.7 5.9 5.7 2.9-6.2 1.6 1 6.4-6.3-2.4L7 23.2l.5-6.5L1.4 14l5.9-2.5L4.6 5l6 2.4z',
  dash: 'M4 5l7 7-7 7V5zm8 0 7 7-7 7V5z', boom: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 3a7 7 0 1 1 0 14 7 7 0 0 1 0-14zm0 3.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z', voice: 'M3 9.5v5h3.6L12 19V5L6.6 9.5zM14.5 8.2v7.6a4.3 4.3 0 0 0 0-7.6zm0-4.2v2.2a6.2 6.2 0 0 1 0 11.6V20a8.3 8.3 0 0 0 0-16z', magnet: 'M4 4h5v8a3 3 0 0 0 6 0V4h5v8a8 8 0 0 1-16 0z',
  aegis: 'M12 2.5 20 5.4v6c0 5-3.4 8.6-8 10.1-4.6-1.5-8-5.1-8-10.1v-6z', guard: 'M12 4a4 4 0 0 1 3.9 4.9A6.5 6.5 0 0 1 12 21 6.5 6.5 0 0 1 8.100 8.900 4 4 0 0 1 12 4zm5.500 3.200 4 1.300-4 1.300z', chain: 'M8.500 7h3v2.600h-3a2.400 2.400 0 0 0 0 4.800h3V17h-3a5 5 0 0 1 0-10zm4 0h3a5 5 0 0 1 0 10h-3v-2.600h3a2.400 2.400 0 0 0 0-4.800h-3zM9 10.700h6v2.600H9z', long: 'M4 8.500 12 4l8 4.500v7L12 20l-8-4.500zM12 6.700 7.500 9.200 12 11.700l4.500-2.500z', ram: 'M3 7h9c5 0 9 5 9 5s-4 5-9 5H3l3-5z',
  heart: 'M12 21S2.5 15 2.5 8.6A5.1 5.1 0 0 1 12 6.1a5.1 5.1 0 0 1 9.5 2.5C21.5 15 12 21 12 21z'
};
const UI = {
  canStart: false, c: {}, tt: 0,
  init() {
    const on = (id, f) => $(id).addEventListener('click', e => { Sound.init(); Sound.play('click'); f(e); });
    on('btnPlay', () => startGame()); on('btnCont', () => startGame(Run.load())); on('btnRetry', () => startGame()); on('btnMenu', () => toMenu()); on('btnQuit', () => { togglePause(false); toMenu(); }); on('btnResume', () => togglePause(false)); on('btnPause', () => togglePause(true));
    on('btnScores', () => { const b = $('scoresBox'), o = b.hidden; b.hidden = !o; $('btnScores').setAttribute('aria-expanded', o); if (o) this.scores(); }); on('wallet', () => { if (!hasFranc) openWallet(); });
    document.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => { LANG = b.dataset.lang; store.set('hormuz_lang', LANG); this.lang(); }));
    for (const [id, f] of [['btnDash', dash], ['btnCrow', crow]]) $(id).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); f(); });
    // Réglages
    const seg = (id, get, set) => { const el = $(id), r = () => el.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === String(get()))); el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; set(b.dataset.v); Sound.play('click'); r(); }); r(); };
    seg('sMus', () => Sound.musOn ? 1 : 0, v => Sound.setMus(v === '1')); seg('sSfx', () => Sound.sfxOn ? 1 : 0, v => Sound.setSfx(v === '1')); seg('sGfx', () => Gfx.auto ? 'auto' : Gfx.q, v => Gfx.setQuality(v === 'auto' ? v : +v)); seg('sCtl', () => In.mode, v => { In.mode = v; store.set('rm', v); In.reset(); });
    $('cards').addEventListener('click', e => { const b = e.target.closest('button'); if (b) chooseUp(+b.dataset.i); }); document.body.classList.toggle('touch', isTouch); this.lang();
  },
  show(id) { for (const p of ['menu', 'pause', 'over', 'choose']) $(p).classList.toggle('on', p === id); document.body.classList.toggle('playing', !id); },
  ready() { this.canStart = true; $('btnPlay').disabled = false; this.saved(); },
  // Une partie interrompue attend : on propose d'abord de la reprendre
  saved() { const r = Run.load(), c = $('btnCont'), p = $('btnPlay'); c.hidden = !r; if (r) c.firstElementChild.textContent = T('cont') + ' · ' + (r.lv >= MAX_LVL ? T('sudden') : T('next') + ' ' + r.lv); p.className = r ? 'flat' : 'big'; p.firstElementChild.textContent = T(!this.canStart ? 'loading' : r ? 'newGame' : 'play'); },
  lang() {
    document.documentElement.lang = LANG; document.querySelectorAll('[data-t]').forEach(e => { e.textContent = T(e.dataset.t); }); document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === LANG));
    this.saved(); this.franc(); if (!$('scoresBox').hidden) this.scores(); this.c = {};
  },
  scores() { const t = getTop3(), b = $('scoresBox'); b.textContent = ''; if (!t.length) { b.textContent = T('noScores'); return; } t.forEach((s, i) => { const d = document.createElement('div'); d.className = 'sc sc' + i; const r = document.createElement('i'), v = document.createElement('b'); r.textContent = i + 1; v.textContent = s.toLocaleString(LANG); d.append(r, v); b.append(d); }); },
  franc() {
    const w = $('wallet'); w.classList.toggle('ok', hasFranc); w.disabled = hasFranc; $('wTitle').textContent = T(hasFranc ? 'walletOk' : 'walletNo');
    $('wSub').textContent = !hasFranc ? T(walletLinked ? 'walletEmpty' : 'walletNoSub') : unlockReason === 'stars' ? T('stars') : (unlockReason === 'ton' ? 'TON' : 'Solana') + ' · ' + (francBalance ? francBalance.toLocaleString(LANG) : '?') + ' $FRANC'; $('rNo').classList.toggle('me', !hasFranc); $('rYes').classList.toggle('me', hasFranc);
  },
  menu() { this.show('menu'); this.saved(); this.franc(); if (!$('scoresBox').hidden) this.scores(); },
  start(lv, bi) { this.show(null); this.c = {}; this.combo(false); this.boss(null); $('banner').className = ''; $('tip').className = ''; $('toast').className = ''; this.hud(true); this.level(lv, bi); },
  choose(L) { if (!L) { this.show(null); return; } const h = $('cards'); h.textContent = ''; L.forEach((k, i) => { const b = document.createElement('button'), n = UPS[k] > 8 ? 0 : UPS[k]; b.dataset.i = i; b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${UPI[k]}"/></svg><span><b>${T('u_' + k)}</b><small>${T('d_' + k)}</small></span>` + (n > 1 ? `<em>${'<i></i>'.repeat(n)}</em>` : ''); b.querySelectorAll('em i').forEach((q, j) => { q.className = j < up(k) ? 'on' : j === up(k) ? 'next' : ''; }); h.append(b); }); this.show('choose'); },
  pause(v) { this.show(v ? 'pause' : null); if (v) setTimeout(() => paused && $('btnResume').focus({ preventScroll: true }), 80); },
  over() {
    const best = Math.max(S.score, getTop3()[0] || 0), rec = S.score > 0 && S.score > (S.rec || 0); $('tip').className = '';
    setTimeout(() => {
      if (G.mode !== 'over') return; $('ovTitle').textContent = rec ? T('record') : T('gameOver'); $('over').classList.toggle('rec', rec); $('ovLv').textContent = isMS() ? T('sudden') : T('level') + ' ' + S.level + ' ' + T('of') + ' · ' + T('b' + biomeOf(S.level)); $('ovSaved').textContent = S.saved; $('ovCombo').textContent = S.best; $('ovKills').textContent = S.kills;
      const s = S.gameSeconds | 0; $('ovTime').textContent = (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0'); $('ovBest').textContent = best.toLocaleString(LANG); this.show('over'); const end = S.score, t0 = performance.now(), run = n => { const k = clamp((n - t0) / 900, 0, 1); $('ovScore').textContent = Math.round(end * (1 - Math.pow(1 - k, 3))).toLocaleString(LANG); if (k < 1 && G.mode === 'over') requestAnimationFrame(run); }; $('ovScore').textContent = end.toLocaleString(LANG); if (!calm) requestAnimationFrame(run); setTimeout(() => G.mode === 'over' && $('btnRetry').focus({ preventScroll: true }), 80);
    }, 1500);
  },
  set(k, v, f) { if (this.c[k] !== v) { this.c[k] = v; f(v); } },
  hud(force) {
    if (force) this.c = {}; const lv = S.level, ms = lv >= MAX_LVL, bl = !!BOSS_AT[lv] && !S.bossDone;
    this.set('sc', S.score, v => { const e = $('score'); e.textContent = v.toLocaleString(LANG); e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); });
    this.set('lv', lv + LANG + bl, () => { $('lvA').textContent = ms ? T('sudden') : T('next') + ' ' + lv; $('lvB').textContent = ms ? '' : bl ? 'BOSS' : lv + 1; $('lvB').className = bl && !ms ? 'bs' : ''; document.body.classList.toggle('ms', ms); }); this.set('pr', prog() * 100, v => $('lvFill').style.transform = `scaleX(${v / 100})`);
    this.set('li', S.lives + '/' + MAX_LIVES, () => { $('lives').innerHTML = HEART + '<b>' + S.lives + '</b>'; $('lives').classList.toggle('low', S.lives === 1); });
    this.set('fr', hasFranc ? ms ? 'ms' + LANG : nextFrancBonus + LANG : '', v => { $('nextLife').textContent = !v ? '' : isMS() ? T('noLife') : T('nextLife') + ' ' + nextFrancBonus; });
    const h = World.hour | 0, m = (World.hour % 1) * 60 / 10 | 0; this.set('ck', h * 10 + m + LANG, () => { $('clock').textContent = LANG === 'fr' ? h + 'h' + m + '0' : (h % 12 || 12) + ':' + m + '0' + (h < 12 ? ' am' : ' pm'); }); this.set('nt', h < 6 || h >= 19, v => $('clock').classList.toggle('night', v));
    this.set('en', S.en | 0, v => { $('btnDash').style.setProperty('--v', v); $('btnDash').classList.toggle('no', v < dashCost()); }); this.set('cr', S.crow | 0, v => { $('btnCrow').style.setProperty('--v', v); $('btnCrow').classList.toggle('full', v >= 100); });
    this.set('ct', S.mult > 1 ? Math.round(S.ct / comboT() * 50) : 0, v => $('comboFill').style.transform = `scaleX(${v / 50})`); for (const k of ['multi', 'magnet', 'slow']) this.set(k, Math.ceil(S[k] * 5), v => { const e = $('p_' + k); e.classList.toggle('on', v > 0); e.style.setProperty('--v', v / 5 / ((k === 'slow' ? 6 : 11) * (1 + up('long') * .4)) * 100); }); this.set('sh', S.shield, v => $('p_shield').classList.toggle('on', !!v));
  },
  combo(on) { const e = $('combo'); $('comboX').textContent = '×' + S.mult; e.classList.toggle('on', !!on && S.mult > 1); e.dataset.m = S.mult; if (on) { e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); } },
  toast(t, cls = '') { const e = $('toast'); e.textContent = t; e.className = ''; void e.offsetWidth; e.className = 'go ' + cls; },
  tip(t) { const e = $('tip'); e.textContent = t; e.className = 'go'; clearTimeout(this.tt); this.tt = setTimeout(() => e.className = '', 4300); },
  level(lv, bi) { const e = $('banner'); $('bnA').textContent = lv >= MAX_LVL ? T('sudden') : T('level') + ' ' + lv; $('bnB').textContent = bi >= 0 ? T('b' + bi) : ''; e.className = ''; void e.offsetWidth; e.className = 'go' + (lv >= MAX_LVL ? ' red' : ''); },
  event(n) { const e = $('banner'); $('bnA').textContent = n; $('bnB').textContent = T('warn'); e.className = ''; void e.offsetWidth; e.className = 'go ev'; },
  bossIn(n) { const e = $('banner'); $('bnA').textContent = n; $('bnB').textContent = T('warn'); e.className = ''; void e.offsetWidth; e.className = 'go red boss'; },
  boss(b) { $('boss').classList.toggle('on', !!b); $('hud').classList.toggle('bs', !!b); if (!b) return; $('bossN').textContent = T(b.name); $('bossFill').style.transform = `scaleX(${clamp(b.hp / b.max, 0, 1)})`; },
  warnBack() { const e = $('back'); e.textContent = T('behind'); e.className = ''; void e.offsetWidth; e.className = 'go'; Sound.play('near'); },
  crowReady() { this.toast(T('crowReady'), 'gold'); }, deny() { const e = $('btnDash'); e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake'); },
  joy(j, x, y) { const b = $('joy'); if (!j) { b.className = ''; return; } b.className = 'on'; b.style.left = j.ox + 'px'; b.style.top = j.oy + 'px'; b.firstElementChild.style.transform = `translate(${x}px,${y}px)`; }
};

/* ─── Démarrage ─── */
(function boot() {
  let ok = false; try { ok = Gfx.init(); } catch (e) { console.error(e); }
  if (!ok) { document.body.classList.add('no3d'); UI.init(); return; }   // pas de 3D : renvoi vers la version classique
  Parts.init(); Decals.init(); Wake.init(); Pop.init();
  pb = new Shots(new THREE.SphereGeometry(.2, 6, 5).scale(1, 1, 4.4), '#5fe9ff', 3.2, 90); eb = new Shots(new THREE.IcosahedronGeometry(.42, 1), '#ff2ab8', 3.2, 60); tb = new Shots(new THREE.SphereGeometry(.26, 8, 6).scale(1, 1, 3.4), '#ffb45a', 2.6, 24);
  Beams.init(); World.init(); boat.m = makeBoat(); scene.add(boat.m); Wake.reset(0); In.init(); UI.init(); Gfx.resize();
  G.mode = 'menu'; step(1 / 60); moveCam(10); present(.016); UI.show('menu'); UI.ready(); initTelegram(); _raf = requestAnimationFrame(loop);
})();
