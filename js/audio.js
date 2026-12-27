/* ══════════════════════════════════════════════════════════════
   HORMUZ 3D — son : effets et musique entièrement synthétisés
   ══════════════════════════════════════════════════════════════ */
'use strict';
/* Une grille par monde : r fondamentales des 8 mesures · s gamme (1 = mineur puis majeur) */
const SONGS = [
  { r: [50, 50, 46, 48, 50, 50, 53, 48], s: 1 }, { r: [45, 45, 41, 43, 45, 48, 41, 43], s: 1 }, { r: [52, 52, 53, 52, 50, 50, 53, 52], s: [0, 1, 4, 7, 10, 12] }, { r: [43, 43, 46, 42, 43, 43, 39, 42], s: [0, 3, 6, 10, 12, 15] },
  { r: [47, 43, 50, 45, 47, 43, 50, 54], s: 1 }, { r: [45, 46, 45, 43, 45, 46, 48, 46], s: [0, 1, 4, 5, 8, 12] }, { r: [48, 53, 45, 43, 48, 53, 50, 43], s: [0, 4, 7, 9, 12, 16] }, { r: [49, 45, 47, 52, 49, 45, 40, 47], s: [0, 2, 7, 9, 12, 14] },
  { r: [42, 42, 50, 52, 42, 42, 45, 47], s: 0 }, { r: [41, 41, 44, 39, 41, 41, 37, 39], s: 0 }, { r: [40, 40, 41, 40, 40, 43, 41, 40], s: 0 }
];
const Sound = {
  ac: null, sfxOn: store.get('hz_sfx', '1') === '1', musOn: store.get('hz_mus', '1') === '1', last: {}, inten: 0, boss: false, bi: 0, step: 0, nt: 0,
  init() {
    if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume(); return; }
    try {
      const ac = this.ac = new (window.AudioContext || window.webkitAudioContext)();
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(ac.destination);
      this.master = ac.createGain(); this.master.gain.value = .8; this.master.connect(comp);
      this.sfx = ac.createGain(); this.sfx.gain.value = this.sfxOn ? .75 : 0; this.sfx.connect(this.master);
      this.mus = ac.createGain(); this.mus.gain.value = this.musOn ? .34 : 0; this.lp = ac.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 9000; this.mus.connect(this.lp); this.lp.connect(this.master);
      const d = ac.createDelay(1), fb = ac.createGain(), dw = ac.createGain(); d.delayTime.value = .33; fb.gain.value = .34; dw.gain.value = .3; this.echo = d; d.connect(fb); fb.connect(d); d.connect(dw); dw.connect(this.mus);
      const n = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), a = n.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; this.nb = n;
      // Rumeur de l'eau
      const s = ac.createBufferSource(); s.buffer = n; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = .6; this.amb = ac.createGain(); this.amb.gain.value = 0; s.connect(f); f.connect(this.amb); this.amb.connect(this.sfx); s.start(); this.ambF = f;
      this.nt = ac.currentTime + .1; setInterval(() => this.tick(), 60);
    } catch (e) { this.ac = null; }
  },
  setSfx(v) { this.sfxOn = v; store.set('hz_sfx', v ? '1' : '0'); if (this.ac) this.sfx.gain.setTargetAtTime(v ? .75 : 0, this.ac.currentTime, .05); },
  setMus(v) { this.musOn = v; store.set('hz_mus', v ? '1' : '0'); if (this.ac) this.mus.gain.setTargetAtTime(v ? .34 : 0, this.ac.currentTime, .1); },
  ambient(speed, rain) { if (!this.ac) return; const t = this.ac.currentTime; this.amb.gain.setTargetAtTime(.07 + speed * .12 + rain * .2, t, .25); this.ambF.frequency.setTargetAtTime(400 + speed * 700 + rain * 900, t, .25); },
  muffle(v) { if (this.ac) this.lp.frequency.setTargetAtTime(v ? 480 : 9000, this.ac.currentTime, .12); },
  suspend(v) { if (this.ac) v ? this.ac.suspend() : this.ac.resume(); },

  tone(f0, f1, d, o = {}) {
    const ac = this.ac, t = ac.currentTime + (o.t || 0), s = ac.createOscillator(), g = ac.createGain(); s.type = o.w || 'sine';
    s.frequency.setValueAtTime(f0, t); if (f1 !== f0) s.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.v || .2, t + (o.a || .006)); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(g); g.connect(o.out || this.sfx); s.start(t); s.stop(t + d + .02);
  },
  noise(d, o = {}) {
    const ac = this.ac, t = ac.currentTime + (o.t || 0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = this.nb; s.loop = true;
    f.type = o.f || 'lowpass'; f.frequency.setValueAtTime(o.f0 || 900, t); f.frequency.exponentialRampToValueAtTime(o.f1 || o.f0 || 200, t + d); f.Q.value = o.q || .8;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.v || .4, t + (o.a || .005)); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(f); f.connect(g); g.connect(o.out || this.sfx); s.start(t, Math.random()); s.stop(t + d + .02);
  },
  play(n, p = 0) {
    if (!this.ac || !this.sfxOn) return; const now = performance.now(), gap = { shoot: 55, hit: 45, boom: 70, splash: 90, tink: 60, zap: 160, croak: 240, laser: 120, fire: 200 }[n] || 20; if (now - (this.last[n] || 0) < gap) return; this.last[n] = now;
    const S = this, r = .94 + Math.random() * .12;
    try {
      ({
        shoot() { S.tone(760 * r, 190, .09, { w: 'square', v: .05 }); S.noise(.05, { f: 'highpass', f0: 2600, v: .05 }); },
        hit() { S.tone(260 * r, 110, .08, { w: 'triangle', v: .16 }); },
        tink() { S.tone(1900 * r, 1500, .07, { w: 'triangle', v: .07 }); },
        boom() { S.noise(.55, { f0: 1500, f1: 70, v: .6 }); S.tone(150 * r, 34, .42, { v: .5 }); },
        bigboom() { S.noise(1.5, { f0: 2200, f1: 45, v: .9 }); S.tone(120, 24, 1.2, { v: .8 }); S.noise(.9, { f0: 700, f1: 90, v: .5, t: .22 }); },
        // Le « cui » monte d'un ton à chaque poussin du combo
        chick() { const k = Math.pow(2, Math.min(p, 14) * 2 / 12) * .8; S.tone(1250 * k, 1900 * k, .08, { w: 'triangle', v: .22 }); S.tone(1500 * k, 2300 * k, .09, { w: 'triangle', v: .2, t: .07 }); S.tone(520 * k, 520 * k, .22, { v: .1, t: .02 }); },
        gold() { [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => S.tone(620 * Math.pow(2, s / 12), 620 * Math.pow(2, s / 12), .28, { w: 'triangle', v: .16, t: i * .055 })); },
        power() { [0, 5, 12].forEach((s, i) => S.tone(420 * Math.pow(2, s / 12), 840 * Math.pow(2, s / 12), .2, { w: 'sawtooth', v: .07, t: i * .06 })); S.noise(.4, { f: 'bandpass', f0: 600, f1: 5000, v: .12, q: 3 }); },
        level() { [0, 4, 7, 12].forEach((s, i) => { for (const o of [1, 2]) S.tone(392 * o * Math.pow(2, s / 12), 392 * o * Math.pow(2, s / 12), .5, { w: 'triangle', v: .15 / o, t: i * .1 }); }); },
        dash() { S.noise(.5, { f: 'bandpass', f0: 500, f1: 3600, v: .4, q: 1.3, a: .05 }); S.tone(130, 420, .3, { w: 'sawtooth', v: .08 }); },
        near() { S.noise(.22, { f: 'bandpass', f0: 3000, f1: 900, v: .2, q: 2 }); S.tone(980, 1470, .12, { w: 'triangle', v: .1 }); },
        smash() { S.noise(.3, { f0: 3200, f1: 180, v: .55 }); S.tone(210 * r, 60, .2, { w: 'square', v: .16 }); },
        hurt() { S.tone(420, 60, .55, { w: 'sawtooth', v: .28 }); S.noise(.5, { f0: 1800, f1: 90, v: .5 }); },
        shield() { S.tone(1300, 300, .4, { w: 'triangle', v: .25 }); S.noise(.35, { f: 'highpass', f0: 3500, f1: 6000, v: .2 }); },
        eaten() { S.tone(300, 80, .15, { w: 'sawtooth', v: .13 }); },
        splash() { S.noise(.3, { f: 'bandpass', f0: 1300, f1: 400, v: .25, q: .8 }); },
        deny() { S.tone(170, 120, .14, { w: 'square', v: .08 }); },
        click() { S.tone(660, 880, .06, { w: 'triangle', v: .12 }); },
        ready() { S.tone(660, 660, .12, { w: 'triangle', v: .14 }); S.tone(990, 990, .25, { w: 'triangle', v: .14, t: .1 }); },
        roar() { S.tone(95, 42, 1.3, { w: 'sawtooth', v: .4, a: .15 }); S.tone(63, 38, 1.3, { w: 'square', v: .2, a: .1 }); S.noise(1.2, { f: 'bandpass', f0: 420, f1: 130, v: .5, q: 1.4, a: .12 }); },
        alarm() { for (let i = 0; i < 3; i++) { S.tone(520, 520, .16, { w: 'square', v: .09, t: i * .34 }); S.tone(390, 390, .16, { w: 'square', v: .09, t: i * .34 + .17 }); } },
        thunder() { S.noise(2.2, { f0: 900, f1: 50, v: .5, a: .03, t: .25 }); S.noise(.3, { f0: 4000, f1: 400, v: .25, t: .2 }); },
        over() { [0, -3, -7, -12].forEach((s, i) => S.tone(392 * Math.pow(2, s / 12), 392 * Math.pow(2, s / 12), .7, { w: 'triangle', v: .22, t: i * .24 })); },
        crow() { S.crow(); },
        laugh() { for (let i = 0; i < 5; i++) S.tone((620 - i * 34) * r, (430 - i * 26) * r, .1, { w: 'sawtooth', v: .1, t: i * .115 }); },
        laser() { S.tone(1500, 240, .5, { w: 'sawtooth', v: .13 }); S.tone(90, 70, .5, { w: 'square', v: .12 }); },
        zap() { S.noise(.18, { f: 'bandpass', f0: 4200, f1: 1800, v: .14, q: 4 }); S.tone(240 * r, 90, .15, { w: 'square', v: .06 }); },
        fire() { S.noise(.9, { f0: 500, f1: 1500, v: .5, a: .12 }); S.tone(80, 46, .8, { w: 'sawtooth', v: .2, a: .1 }); },
        croak() { for (let i = 0; i < 3; i++) S.tone(150 * r, 95, .07, { w: 'square', v: .1, t: i * .075 }); },
        steal() { [0, -2, -5].forEach((s, i) => S.tone(700 * Math.pow(2, s / 12), 640 * Math.pow(2, s / 12), .12, { w: 'square', v: .08, t: i * .1 })); }
      })[n]?.();
    } catch (e) {}
  },
  // Chant du coq : co-co-ri-COOO, voix passée dans des formants
  crow() {
    const ac = this.ac, t0 = ac.currentTime, o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), v = ac.createOscillator(), vg = ac.createGain(); o.type = 'sawtooth'; o2.type = 'square'; v.frequency.value = 27; vg.gain.value = 16; v.connect(vg); vg.connect(o.frequency); vg.connect(o2.frequency);
    const N = [[0, 520, .12], [.17, 640, .12], [.34, 820, .14], [.52, 980, .3], [.82, 860, .55]]; g.gain.setValueAtTime(0, t0);
    for (const [t, f, d] of N) { for (const q of [o, o2]) { q.frequency.setValueAtTime(f * .86, t0 + t); q.frequency.linearRampToValueAtTime(f, t0 + t + .05); q.frequency.linearRampToValueAtTime(f * (t > .8 ? .55 : .95), t0 + t + d); } g.gain.linearRampToValueAtTime(.5, t0 + t + .03); g.gain.linearRampToValueAtTime(.02, t0 + t + d); }
    const sum = ac.createGain(); sum.gain.value = 1.1; for (const [f, q, k] of [[1100, 5, 1], [2300, 7, .7], [3400, 8, .35]]) { const b = ac.createBiquadFilter(), bg = ac.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; bg.gain.value = k; g.connect(b); b.connect(bg); bg.connect(sum); }
    const o2g = ac.createGain(); o2g.gain.value = .25; o.connect(g); o2.connect(o2g); o2g.connect(g); sum.connect(this.sfx); for (const q of [o, o2, v]) { q.start(t0); q.stop(t0 + 1.5); }
    this.noise(1.1, { f0: 300, f1: 3000, v: .35, t: .5, a: .1 }); this.tone(60, 40, 1.2, { v: .5, t: .52 });
  },
  /* ─── Musique : boucle de 64 pas, s'intensifie avec le niveau et les boss ─── */
  tick() {
    const ac = this.ac; if (!ac || ac.state !== 'running') return; if (this.nt < ac.currentTime - .3) this.nt = ac.currentTime + .05;
    const bpm = this.boss ? 138 : 104 + this.inten * 22, st = 60 / bpm / 4;
    while (this.nt < ac.currentTime + .18) { if (this.musOn) this.note(this.step, this.nt - ac.currentTime, st); this.step = (this.step + 1) % 128; this.nt += st; }
  },
  note(s, t, st) {
    const M = this.mus, I = this.inten, B = this.boss, m = n => 440 * Math.pow(2, (n - 69) / 12), bar = s >> 4, k = s % 16;
    const Z = SONGS[this.bi] || SONGS[0], R = (B ? [45, 45, 48, 44, 45, 45, 50, 44] : Z.r)[bar], minor = [0, 3, 7, 10, 12, 15], sc = B ? minor : Array.isArray(Z.s) ? Z.s : Z.s && bar % 4 > 1 ? [0, 4, 7, 11, 12, 16] : minor;
    const x = { out: M, t: Math.max(0, t) };
    if (k === 0) for (const n of [0, 2, 4]) { this.tone(m(R + 12 + sc[n]), m(R + 12 + sc[n]), st * 15, { ...x, w: 'triangle', v: .05, a: .25 }); }
    const bp = B ? [0, 2, 3, 6, 8, 10, 11, 14] : I > .3 ? [0, 3, 6, 8, 11, 14] : [0, 6, 8]; if (bp.includes(k)) this.tone(m(R - 12), m(R - 12), st * 1.9, { ...x, w: 'sawtooth', v: .11 }), this.tone(m(R - 12), m(R - 12), st * 2, { ...x, v: .22 });
    const ap = [0, 2, 4, 1, 3, 5, 2, 4, 1, 3, 0, 5, 4, 2, 3, 1]; if (k % 2 === 0 || (I > .5 && (s * 7) % 5 < 2)) { const f = m(R + 24 + sc[(ap[k] + bar) % 6]); this.tone(f, f, .3, { ...x, w: 'triangle', v: .1, a: .003 }); this.tone(f * 3, f * 3, .06, { ...x, v: .035 }); if (k % 4 === 2) this.tone(f, f, .2, { ...x, out: this.echo, w: 'triangle', v: .09 }); }
    if (k % 8 === 0 || (I > .45 && k === 10) || (B && k % 4 === 0)) this.tone(150, 42, .18, { ...x, v: .5 });
    if (k % 8 === 4) { this.noise(.13, { ...x, f: 'bandpass', f0: 1900, q: .8, v: .2 }); this.tone(230, 150, .08, { ...x, v: .13 }); }
    if (k % 2 === 0 || I > .4) this.noise(.035, { ...x, f: 'highpass', f0: 7500, v: k % 4 === 2 ? .08 : .04 });
    if (B && (k === 3 || k === 7 || k === 12)) this.tone(m(R + sc[k % 3]), m(R + sc[k % 3]), st * 1.4, { ...x, w: 'square', v: .06 });
  }
};
