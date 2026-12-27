/* ══════════════════════════════════════════════════════════════
   HORMUZ 3D — interface : menu, affichage en jeu, pause, bilan
   ══════════════════════════════════════════════════════════════ */
'use strict';
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 21S2.5 15 2.5 8.6A5.1 5.1 0 0 1 12 6.1a5.1 5.1 0 0 1 9.5 2.5C21.5 15 12 21 12 21z"/></svg>';
const UI = {
  canStart: false, c: {}, tt: 0,
  init() {
    const on = (id, f) => $(id).addEventListener('click', e => { Sound.init(); Sound.play('click'); f(e); });
    on('btnPlay', () => startGame()); on('btnRetry', () => startGame()); on('btnMenu', () => toMenu()); on('btnQuit', () => { togglePause(false); toMenu(); }); on('btnResume', () => togglePause(false)); on('btnPause', () => togglePause(true));
    on('btnScores', () => { const b = $('scoresBox'), o = b.hidden; b.hidden = !o; $('btnScores').setAttribute('aria-expanded', o); if (o) this.scores(); }); on('wallet', () => { if (!hasFranc) openWallet(); });
    document.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => { LANG = b.dataset.lang; store.set('hormuz_lang', LANG); this.lang(); }));
    for (const [id, f] of [['btnDash', dash], ['btnCrow', crow]]) $(id).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); f(); });
    // Réglages
    const seg = (id, get, set) => { const el = $(id), r = () => el.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === String(get()))); el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; set(b.dataset.v); Sound.play('click'); r(); }); r(); };
    seg('sMus', () => Sound.musOn ? 1 : 0, v => Sound.setMus(v === '1')); seg('sSfx', () => Sound.sfxOn ? 1 : 0, v => Sound.setSfx(v === '1')); seg('sGfx', () => Gfx.auto ? 'auto' : Gfx.q, v => Gfx.setQuality(v === 'auto' ? v : +v)); seg('sCtl', () => In.mode, v => { In.mode = v; store.set('rm', v); In.reset(); });
    document.body.classList.toggle('touch', isTouch); this.lang();
  },
  show(id) { for (const p of ['menu', 'pause', 'over']) $(p).classList.toggle('on', p === id); document.body.classList.toggle('playing', !id); },
  ready() { this.canStart = true; const b = $('btnPlay'); b.disabled = false; b.querySelector('span').textContent = T('play'); },
  lang() {
    document.documentElement.lang = LANG; document.querySelectorAll('[data-t]').forEach(e => { e.textContent = T(e.dataset.t); }); document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === LANG));
    if (!this.canStart) $('btnPlay').querySelector('span').textContent = T('loading'); this.franc(); if (!$('scoresBox').hidden) this.scores(); this.c = {};
  },
  scores() { const t = getTop3(), b = $('scoresBox'); b.textContent = ''; if (!t.length) { b.textContent = T('noScores'); return; } t.forEach((s, i) => { const d = document.createElement('div'); d.className = 'sc sc' + i; const r = document.createElement('i'), v = document.createElement('b'); r.textContent = i + 1; v.textContent = s.toLocaleString(LANG); d.append(r, v); b.append(d); }); },
  franc() {
    const w = $('wallet'); w.classList.toggle('ok', hasFranc); w.disabled = hasFranc; $('wTitle').textContent = T(hasFranc ? 'walletOk' : 'walletNo');
    $('wSub').textContent = !hasFranc ? T(walletLinked ? 'walletEmpty' : 'walletNoSub') : unlockReason === 'stars' ? T('stars') : (unlockReason === 'ton' ? 'TON' : 'Solana') + ' · ' + (francBalance ? francBalance.toLocaleString(LANG) : '?') + ' $FRANC'; $('rNo').classList.toggle('me', !hasFranc); $('rYes').classList.toggle('me', hasFranc);
  },
  menu() { this.show('menu'); this.franc(); if (!$('scoresBox').hidden) this.scores(); },
  start() { this.show(null); this.c = {}; this.combo(false); this.boss(null); $('banner').className = ''; $('tip').className = ''; $('toast').className = ''; this.hud(true); this.level(1, 0); },
  pause(v) { this.show(v ? 'pause' : null); if (v) setTimeout(() => paused && $('btnResume').focus({ preventScroll: true }), 80); },
  over() {
    const best = Math.max(S.score, getTop3()[0] || 0), rec = S.score > 0 && S.score > (S.rec || 0); $('tip').className = '';
    setTimeout(() => {
      if (G.mode !== 'over') return; $('ovTitle').textContent = rec ? T('record') : T('gameOver'); $('over').classList.toggle('rec', rec); $('ovLv').textContent = isMS() ? T('sudden') : T('level') + ' ' + getLv() + ' · ' + T('b' + biomeOf(getLv())); $('ovSaved').textContent = S.saved; $('ovCombo').textContent = S.best; $('ovKills').textContent = S.kills;
      const s = S.gameSeconds | 0; $('ovTime').textContent = (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0'); $('ovBest').textContent = best.toLocaleString(LANG); this.show('over'); const end = S.score, t0 = performance.now(), run = n => { const k = clamp((n - t0) / 900, 0, 1); $('ovScore').textContent = Math.round(end * (1 - Math.pow(1 - k, 3))).toLocaleString(LANG); if (k < 1 && G.mode === 'over') requestAnimationFrame(run); }; $('ovScore').textContent = end.toLocaleString(LANG); if (!calm) requestAnimationFrame(run); setTimeout(() => G.mode === 'over' && $('btnRetry').focus({ preventScroll: true }), 80);
    }, 1500);
  },
  set(k, v, f) { if (this.c[k] !== v) { this.c[k] = v; f(v); } },
  hud(force) {
    if (force) this.c = {}; const lv = getLv(), ms = lv >= MAX_LVL;
    this.set('sc', S.score, v => { const e = $('score'); e.textContent = v.toLocaleString(LANG); e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); });
    this.set('lv', lv + LANG, () => { $('lvA').textContent = ms ? T('sudden') : T('next') + ' ' + lv; $('lvB').textContent = ms ? '' : lv + 1; document.body.classList.toggle('ms', ms); }); this.set('pr', ms ? 100 : (S.score - lvStart(lv)) / (PTS_LVL * lv) * 100, v => $('lvFill').style.transform = `scaleX(${v / 100})`);
    this.set('li', S.lives + '/' + MAX_LIVES, () => { $('lives').innerHTML = HEART + '<b>' + S.lives + '</b>'; $('lives').classList.toggle('low', S.lives === 1); });
    this.set('fr', hasFranc ? nextFrancBonus + LANG : '', v => { $('nextLife').textContent = v ? T('nextLife') + ' ' + nextFrancBonus : ''; });
    const h = World.hour | 0, m = (World.hour % 1) * 60 / 10 | 0; this.set('ck', h * 10 + m + LANG, () => { $('clock').textContent = LANG === 'fr' ? h + 'h' + m + '0' : (h % 12 || 12) + ':' + m + '0' + (h < 12 ? ' am' : ' pm'); }); this.set('nt', U.uNight.value > .5, v => $('clock').classList.toggle('night', v));
    this.set('en', S.en | 0, v => { $('btnDash').style.setProperty('--v', v); $('btnDash').classList.toggle('no', v < 30); }); this.set('cr', S.crow | 0, v => { $('btnCrow').style.setProperty('--v', v); $('btnCrow').classList.toggle('full', v >= 100); });
    this.set('ct', S.mult > 1 ? Math.round(S.ct / COMBO_TIME * 50) : 0, v => $('comboFill').style.transform = `scaleX(${v / 50})`); for (const k of ['multi', 'magnet', 'slow']) this.set(k, Math.ceil(S[k] * 5), v => { const e = $('p_' + k); e.classList.toggle('on', v > 0); e.style.setProperty('--v', v / 5 / (k === 'slow' ? 6 : 11) * 100); }); this.set('sh', S.shield, v => $('p_shield').classList.toggle('on', !!v));
  },
  combo(on) { const e = $('combo'); $('comboX').textContent = '×' + S.mult; e.classList.toggle('on', !!on && S.mult > 1); e.dataset.m = S.mult; if (on) { e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); } },
  toast(t, cls = '') { const e = $('toast'); e.textContent = t; e.className = ''; void e.offsetWidth; e.className = 'go ' + cls; },
  tip(t) { const e = $('tip'); e.textContent = t; e.className = 'go'; clearTimeout(this.tt); this.tt = setTimeout(() => e.className = '', 4300); },
  level(lv, bi) { const e = $('banner'); $('bnA').textContent = lv >= MAX_LVL ? T('sudden') : T('level') + ' ' + lv; $('bnB').textContent = bi >= 0 ? T('b' + bi) : ''; e.className = ''; void e.offsetWidth; e.className = 'go' + (lv >= MAX_LVL ? ' red' : ''); },
  bossIn(n) { const e = $('banner'); $('bnA').textContent = n; $('bnB').textContent = T('warn'); e.className = ''; void e.offsetWidth; e.className = 'go red boss'; },
  boss(b) { $('boss').classList.toggle('on', !!b); if (!b) return; $('bossN').textContent = T(b.name); $('bossFill').style.transform = `scaleX(${clamp(b.hp / b.max, 0, 1)})`; },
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
  World.init(); boat.m = makeBoat(); scene.add(boat.m); Wake.reset(0); In.init(); UI.init(); Gfx.resize();
  G.mode = 'menu'; step(1 / 60); moveCam(10); present(.016); UI.show('menu'); UI.ready(); initTelegram(); _raf = requestAnimationFrame(loop);
})();
