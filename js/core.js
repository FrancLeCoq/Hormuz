/* ══════════════════════════════════════════════════════════════
   HORMUZ 3D — socle : réglages, textes FR/EN, outils, constructeur
   de modèles et matériau commun (monde courbé, reflets, lueurs).
   ══════════════════════════════════════════════════════════════ */
'use strict';

/* ─── Réglages du jeu ─── */
const PTS_LVL = 30, PTS_UP = 40;   // points à gagner dans un niveau : 30 au niveau 1, puis 40 de plus à chaque niveau
const FRANC_BONUS = 250;     // avec $FRANC : une vie offerte tous les 250 pts
const MAX_LVL = 21;          // 20 niveaux, puis la mort subite
const RIVER = 9.5;           // demi-largeur de la rivière
const LIMX = RIVER - 1.7;    // limite latérale du bateau
const ZMIN = -19, ZMAX = 4;  // limites avant / arrière du bateau
const CHUNK = 48;            // longueur d'un tronçon de berge
const COMBO_TIME = 5;        // secondes pour enchaîner un combo

/* ─── Outils ─── */
const TAU = Math.PI * 2;
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
};
// Générateur pseudo-aléatoire à graine : décors identiques d'une partie à l'autre
function seeded(s) {
  return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

const isTouch = matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ─── Langues ─── */
let LANG = store.get('hormuz_lang', 'fr');
const I18N = {
  fr: {
    subtitle: 'Sauve les poussins. Survis au fleuve.', play: 'JOUER', loading: 'Chargement…', scores: 'Meilleurs scores',
    noFranc: 'Sans $FRANC', oneLife: '1 vie', withFranc: 'Avec $FRANC', tenLives: '10 vies + bonus',
    walletOk: 'Wallet connecté', walletOkSub: 'Connecté', walletNo: 'Débloque 10 vies', walletNoSub: 'Wallet non connecté', walletEmpty: 'Wallet connecté, sans $FRANC', stars: 'Débloqué avec des Stars',
    gameOver: 'NAUFRAGE', record: 'NOUVEAU RECORD', score: 'Score', level: 'Niveau', best: 'Record', retry: 'REJOUER', menu: 'Menu',
    noScores: 'Aucun score pour le moment', saved: 'Poussins', combo: 'Combo max', kills: 'Coulés', time: 'Durée',
    pause: 'PAUSE', resume: 'REPRENDRE', quit: 'Quitter', music: 'Musique', sfx: 'Effets', gfx: 'Graphismes', ctrl: 'Contrôle',
    auto: 'Auto', high: 'Haut', mid: 'Moyen', low: 'Bas', drag: 'Glisser', joy: 'Joystick', on: 'Oui', off: 'Non',
    sudden: 'MORT SUBITE', done20: '20 NIVEAUX VAINCUS !', noLife: 'Plus de vie bonus', next: 'Niv', near: 'FRÔLÉ !', eaten: 'Miam !', crow: 'COCORICO !', crowBtn: 'Cocorico', crowReady: 'COCORICO PRÊT', newRec: 'NOUVEAU RECORD !',
    shield: 'BOUCLIER', multi: 'TIR TRIPLE', magnet: 'AIMANT', slow: 'RALENTI', candy: 'INVINCIBLE', life: '+1 VIE', lost: 'Convoi dispersé !', delivered: 'Convoi à l’abri',
    behind: 'DERRIÈRE TOI !', warn: 'ALERTE', turbo: 'TURBO', noEnergy: 'Énergie !', smash: 'PULVÉRISÉ !', nextLife: 'Vie bonus à',
    galleon: 'LE GALION NOIR', foxboat: 'LE BARON GOUPIL', toadking: 'LE ROI CRAPAUD', kraken: 'LE KRAKEN', hydra: 'L’HYDRE DU NIL', crocboss: 'CROCOZILLA', colossus: 'LE COLOSSE DE CRISTAL', mecha: 'MÉCA-GOUPIL', dragon: 'LE DRAGON DU VOLCAN', bossDown: 'BOSS VAINCU', flee: 'On se reverra !',
    b0: 'Jungle d’émeraude', b1: 'Ruines englouties', b2: 'Canyon d’Ormuz', b3: 'Marais maudit', b4: 'Fjord gelé', b5: 'Vallée des pharaons', b6: 'Lagon des coraux', b7: 'Grottes de cristal', b8: 'Cité des néons', b9: 'Gueule du volcan', b10: 'Mer des enfers',
    e_chicks: 'PLUIE DE POUSSINS', e_rapids: 'RAPIDES !', e_raid: 'RAID DE GOUPIL', e_storm: 'TEMPÊTE', e_swarm: 'ESSAIM SACRÉ', e_ambush: 'EMBUSCADE', e_fire: 'PLUIE DE FEU',
    stolen: 'VOLÉ !', back: 'RENDUS !', swarmDone: 'ESSAIM DÉTRUIT', choose: 'Choisis une amélioration', cont: 'REPRENDRE', newGame: 'Nouvelle partie', of: '/ 20',
    m_piranha: 'Piranhas : passe quand ils sautent, ou tire dessus', m_fox: 'Baron Goupil vole tes poussins : coule-le pour les récupérer !', m_bat: 'Chauves-souris : elles zigzaguent vite', m_toad: 'Crapaud : le cercle montre où il va retomber', m_ghost: 'Fantôme : inoffensif quand il est transparent', m_witch: 'Sorcière : évite les cercles roses', m_iceberg: 'Iceberg : il se brise en deux', m_yeti: 'Yéti : il lance des boules de neige géantes', m_scarab: 'Scarabées : détruis tout l’essaim pour un bonus', m_mummy: 'Momie : elle se relève une fois', m_puffer: 'Poisson-globe : tire avant qu’il éclate', m_crab: 'Crabe géant : il court d’une rive à l’autre', m_jelly: 'Méduses : passe quand l’arc s’éteint', m_spider: 'Araignée : elle tombe du plafond', m_drone: 'Drone : il largue des bombes sur son passage', m_laser: 'Barrière laser : passe quand elle s’éteint', m_imp: 'Diablotin : il surfe et tire', m_geyser: 'Geyser : reste loin quand il bouillonne',
    u_cannon: 'Canon de plus', d_cannon: '+1 tir à chaque salve', u_rate: 'Cadence', d_rate: 'Tu tires 15 % plus vite', u_pierce: 'Tirs perçants', d_pierce: 'Tes tirs traversent les ennemis', u_blast: 'Tirs explosifs', d_blast: 'Chaque ennemi coulé explose', u_dash: 'Turbo économe', d_dash: 'Le turbo coûte moins d’énergie', u_boom: 'Turbo de choc', d_boom: 'Le turbo souffle les ennemis proches', u_voice: 'Grande voix', d_voice: 'Le cocorico se charge plus vite', u_magnet: 'Aimant à poussins', d_magnet: 'Les poussins viennent de plus loin', u_aegis: 'Garde du corps', d_aegis: 'Un bouclier à chaque niveau', u_guard: 'Poussins canonniers', d_guard: 'Ton convoi tire avec toi', u_chain: 'Longue chaîne', d_chain: 'Le combo dure plus longtemps', u_long: 'Caisses géantes', d_long: 'Les bonus durent 40 % de plus', u_ram: 'Proue blindée', d_ram: 'Le turbo frappe les boss deux fois plus fort', u_heart: 'Trousse de secours', d_heart: '+2 vies',
    tMoveT: 'Glisse ton doigt pour piloter', tMoveK: 'Pilote à la souris ou aux flèches', tChick: 'Rattrape les poussins : 3 d’affilée = combo',
    tDashT: 'Tape deux fois (ou TURBO) pour foncer à travers les rochers', tDashK: 'Espace ou clic : TURBO, pour foncer à travers les rochers',
    tCrowT: 'Jauge pleine : appuie sur COCORICO !', tCrowK: 'Jauge pleine : touche E pour le COCORICO !',
    keys: 'Souris ou flèches : piloter · Espace : turbo · E : cocorico · P : pause',
    no3d: 'Ton appareil n’affiche pas la 3D. Tu peux jouer à la version classique.', classic: 'Version classique'
  },
  en: {
    subtitle: 'Save the chicks. Survive the river.', play: 'PLAY', loading: 'Loading…', scores: 'High scores',
    noFranc: 'Without $FRANC', oneLife: '1 life', withFranc: 'With $FRANC', tenLives: '10 lives + bonuses',
    walletOk: 'Wallet connected', walletOkSub: 'Connected', walletNo: 'Unlock 10 lives', walletNoSub: 'Wallet not connected', walletEmpty: 'Wallet connected, no $FRANC', stars: 'Unlocked with Stars',
    gameOver: 'SHIPWRECK', record: 'NEW RECORD', score: 'Score', level: 'Level', best: 'Best', retry: 'RETRY', menu: 'Menu',
    noScores: 'No scores yet', saved: 'Chicks', combo: 'Best combo', kills: 'Sunk', time: 'Time',
    pause: 'PAUSED', resume: 'RESUME', quit: 'Quit', music: 'Music', sfx: 'Effects', gfx: 'Graphics', ctrl: 'Controls',
    auto: 'Auto', high: 'High', mid: 'Mid', low: 'Low', drag: 'Drag', joy: 'Joystick', on: 'On', off: 'Off',
    sudden: 'SUDDEN DEATH', done20: 'ALL 20 LEVELS BEATEN!', noLife: 'No more bonus lives', next: 'Lvl', near: 'CLOSE CALL!', eaten: 'Yum!', crow: 'COCK-A-DOODLE!', crowBtn: 'Crow', crowReady: 'CROW READY', newRec: 'NEW RECORD!',
    shield: 'SHIELD', multi: 'TRIPLE SHOT', magnet: 'MAGNET', slow: 'SLOW MOTION', candy: 'INVINCIBLE', life: '+1 LIFE', lost: 'Convoy scattered!', delivered: 'Convoy safe',
    behind: 'BEHIND YOU!', warn: 'WARNING', turbo: 'TURBO', noEnergy: 'Energy!', smash: 'SMASHED!', nextLife: 'Bonus life at',
    galleon: 'THE BLACK GALLEON', foxboat: 'BARON FOX', toadking: 'THE TOAD KING', kraken: 'THE KRAKEN', hydra: 'THE NILE HYDRA', crocboss: 'CROCOZILLA', colossus: 'THE CRYSTAL COLOSSUS', mecha: 'MECHA-FOX', dragon: 'THE VOLCANO DRAGON', bossDown: 'BOSS DEFEATED', flee: 'We’ll meet again!',
    b0: 'Emerald jungle', b1: 'Sunken ruins', b2: 'Hormuz canyon', b3: 'Cursed swamp', b4: 'Frozen fjord', b5: 'Valley of the pharaohs', b6: 'Coral lagoon', b7: 'Crystal caves', b8: 'Neon city', b9: 'Volcano’s maw', b10: 'Sea of hell',
    e_chicks: 'CHICK SHOWER', e_rapids: 'RAPIDS!', e_raid: 'FOX RAID', e_storm: 'STORM', e_swarm: 'SACRED SWARM', e_ambush: 'AMBUSH', e_fire: 'RAIN OF FIRE',
    stolen: 'STOLEN!', back: 'RESCUED!', swarmDone: 'SWARM CLEARED', choose: 'Choose an upgrade', cont: 'CONTINUE', newGame: 'New game', of: '/ 20',
    m_piranha: 'Piranhas: slip under when they leap, or shoot them', m_fox: 'Baron Fox steals your chicks: sink him to get them back!', m_bat: 'Bats: they zigzag fast', m_toad: 'Toad: the circle shows where it will land', m_ghost: 'Ghost: harmless while see-through', m_witch: 'Witch: avoid the pink circles', m_iceberg: 'Iceberg: it splits in two', m_yeti: 'Yeti: it throws giant snowballs', m_scarab: 'Scarabs: clear the whole swarm for a bonus', m_mummy: 'Mummy: it gets back up once', m_puffer: 'Pufferfish: shoot it before it bursts', m_crab: 'Giant crab: it runs from bank to bank', m_jelly: 'Jellyfish: go when the arc is off', m_spider: 'Spider: it drops from above', m_drone: 'Drone: it drops bombs as it flies by', m_laser: 'Laser gate: go when it is off', m_imp: 'Imp: it surfs and shoots', m_geyser: 'Geyser: stay away when it bubbles',
    u_cannon: 'Extra cannon', d_cannon: '+1 shot per volley', u_rate: 'Rapid fire', d_rate: 'You shoot 15% faster', u_pierce: 'Piercing shots', d_pierce: 'Your shots go through enemies', u_blast: 'Explosive shots', d_blast: 'Every sunk enemy explodes', u_dash: 'Thrifty turbo', d_dash: 'Turbo costs less energy', u_boom: 'Shock turbo', d_boom: 'Turbo blasts nearby enemies', u_voice: 'Mighty voice', d_voice: 'The crow charges faster', u_magnet: 'Chick magnet', d_magnet: 'Chicks come from further away', u_aegis: 'Bodyguard', d_aegis: 'A shield at every level', u_guard: 'Gunner chicks', d_guard: 'Your convoy shoots with you', u_chain: 'Long chain', d_chain: 'Combos last longer', u_long: 'Giant crates', d_long: 'Bonuses last 40% longer', u_ram: 'Armoured bow', d_ram: 'Turbo hits bosses twice as hard', u_heart: 'First-aid kit', d_heart: '+2 lives',
    tMoveT: 'Slide your finger to steer', tMoveK: 'Steer with the mouse or arrow keys', tChick: 'Catch the chicks: 3 in a row = combo',
    tDashT: 'Double-tap (or TURBO) to smash through rocks', tDashK: 'Space or click: TURBO, to smash through rocks',
    tCrowT: 'Gauge full: hit the CROW button!', tCrowK: 'Gauge full: press E to CROW!',
    keys: 'Mouse or arrows: steer · Space: turbo · E: crow · P: pause',
    no3d: 'Your device cannot display 3D. You can play the classic version.', classic: 'Classic version'
  }
};
const T = k => (I18N[LANG] && I18N[LANG][k]) || I18N.en[k] || k;

/* ─── Uniformes partagés par tous les matériaux ─── */
const U = {
  uTime: { value: 0 }, uScroll: { value: 0 },
  uBend: { value: new THREE.Vector2(0, .0011) }, uBendZ: { value: 2 },
  uFlip: { value: 1 }, uNight: { value: 0 },
  uSunV: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color(1, 1, 1) },
  uRim: { value: new THREE.Color(.5, .6, .8) }
};
// Courbure du monde + passe de reflet (monde retourné sous l'eau)
const BEND_PARS = 'uniform float uTime,uBendZ,uFlip;uniform vec2 uBend;\n';
const BEND_FN = `vec3 bendOff(vec3 w){float d=max(0.,uBendZ-w.z);return vec3(uBend.x*d*d,-uBend.y*d*d,0.);}\n`;
const PROJECT = `
vec4 wp=vec4(transformed,1.);
#ifdef USE_INSTANCING
wp=instanceMatrix*wp;
#endif
wp=modelMatrix*wp;
if(uFlip<0.)wp.y=min(wp.y,0.);
vec4 mvPosition=viewMatrix*vec4(wp.xyz+bendOff(wp.xyz),1.);
gl_Position=projectionMatrix*mvPosition;
`;
function patch(mat, full) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\n' + BEND_PARS + BEND_FN + (full ? 'attribute vec3 aux;varying vec3 vAux;\n' : ''))
      .replace('#include <project_vertex>', PROJECT)
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n#if defined(USE_SHADOWMAP)\nworldPosition.y*=uFlip;\n#endif\n');
    if (!full) return;
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
       vAux=aux;
       if(aux.y>0.){transformed.x+=sin(uTime*1.6+position.z*.3+position.y*.5)*aux.y;transformed.z+=cos(uTime*1.3+position.x*.4)*aux.y*.6;}`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vAux;uniform float uNight;uniform vec3 uSunV,uSunCol,uRim;')
      .replace('#include <emissivemap_fragment>', 'float em=vAux.x<0.?-vAux.x*uNight:vAux.x;totalEmissiveRadiance+=diffuseColor.rgb*em*2.4;')
      .replace('#include <opaque_fragment>',
        `vec3 rn=normalize(vNormal);vec3 rv=normalize(vViewPosition);
         float fr=pow(1.-clamp(dot(rn,rv),0.,1.),3.);
         outgoingLight+=uRim*fr*(.32+vAux.z*.6)*(1.-min(1.,abs(em)));
         outgoingLight+=uSunCol*pow(max(dot(rn,normalize(uSunV+rv)),0.),46.)*vAux.z*1.4;
         outgoingLight=min(max(outgoingLight,vec3(0.)),vec3(30.));
         #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'hz' + (full ? 1 : 0);
  return mat;
}
const MAT = patch(new THREE.MeshLambertMaterial({ vertexColors: true }), true);
const MAT2 = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), true); // voiles, feuilles
const MATHIT = patch(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: .42, side: THREE.DoubleSide }), true); // éclair d'impact

/* ─── Constructeur de modèles : assemble des formes en une seule géométrie ─── */
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), _c2 = new THREE.Color();
class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.a = []; }
  /* o : p position · r rotation · s échelle · top 2e couleur en haut · emit lueur (négatif = la nuit) · sway vent · gloss brillance · sm lissé · jit bosselé · rng */
  add(g, color, o = {}) {
    if (g.index) g = g.toNonIndexed(); else g = g.clone();
    if (o.jit) {
      const a = g.attributes.position, mem = {}, R = o.rng || Math.random;
      for (let i = 0; i < a.count; i++) {
        const k = a.getX(i).toFixed(2) + a.getY(i).toFixed(2) + a.getZ(i).toFixed(2);
        const j = mem[k] || (mem[k] = [(R() - .5) * o.jit, (R() - .5) * o.jit, (R() - .5) * o.jit]);
        a.setXYZ(i, a.getX(i) + j[0], a.getY(i) + j[1], a.getZ(i) + j[2]);
      }
    }
    const src = g.attributes.position; let y0 = 1e9, y1 = -1e9;
    if (o.top !== undefined) for (let i = 0; i < src.count; i++) { const y = src.getY(i); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const mix = []; if (o.top !== undefined) for (let i = 0; i < src.count; i++) mix.push((src.getY(i) - y0) / (y1 - y0 || 1));
    const s = o.s === undefined ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s, r = o.r || [0, 0, 0], p = o.p || [0, 0, 0];
    _m.compose(_p.set(...p), _q.setFromEuler(_e.set(...r)), _s.set(...s));
    if (o.m) _m.premultiply(o.m);
    g.applyMatrix4(_m);
    if (!o.sm || o.jit) { g.deleteAttribute('normal'); g.computeVertexNormals(); }
    const P = g.attributes.position, N = g.attributes.normal; _c.set(color); if (o.top !== undefined) _c2.set(o.top);
    const flip = _m.determinant() < 0;
    for (let i = 0; i < P.count; i++) {
      const k = flip ? i - i % 3 + [0, 2, 1][i % 3] : i;
      this.p.push(P.getX(k), P.getY(k), P.getZ(k)); this.n.push(N.getX(k), N.getY(k), N.getZ(k));
      const t = mix[k] || 0, v = o.top !== undefined;
      this.c.push(v ? lerp(_c.r, _c2.r, t) : _c.r, v ? lerp(_c.g, _c2.g, t) : _c.g, v ? lerp(_c.b, _c2.b, t) : _c.b);
      const sw = o.sway ? (typeof o.sway === 'function' ? o.sway(P.getX(k), P.getY(k), P.getZ(k)) : o.sway) : 0;
      this.a.push(o.emit || 0, sw, o.gloss || 0);
    }
    return this;
  }
  tri(a, b, c, color, o = {}) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    _c.set(color);
    for (const v of [a, b, c]) { this.p.push(v[0], v[1], v[2]); this.n.push(nx, ny, nz); this.c.push(_c.r, _c.g, _c.b); this.a.push(o.emit || 0, o.sway || 0, o.gloss || 0); }
    return this;
  }
  quad(a, b, c, d, color, o) { return this.tri(a, b, c, color, o).tri(a, c, d, color, o); }
  box(w, h, d, c, o) { return this.add(new THREE.BoxGeometry(w, h, d), c, o); }
  cyl(rt, rb, h, c, o = {}) { return this.add(new THREE.CylinderGeometry(rt, rb, h, o.seg || 8), c, o); }
  cone(r, h, c, o = {}) { return this.add(new THREE.ConeGeometry(r, h, o.seg || 7), c, o); }
  sph(r, c, o = {}) { return this.add(new THREE.SphereGeometry(r, o.seg || 12, o.seg2 || 9), c, { sm: 1, ...o }); }
  dome(r, c, o = {}) { return this.add(new THREE.SphereGeometry(r, o.seg || 12, 6, 0, TAU, 0, Math.PI / 2), c, { sm: 1, ...o }); }
  ico(r, c, o = {}) { return this.add(new THREE.IcosahedronGeometry(r, o.det || 0), c, o); }
  tor(r, t, c, o = {}) { return this.add(new THREE.TorusGeometry(r, t, o.seg2 || 6, o.seg || 16, o.arc || TAU), c, { sm: 1, ...o }); }
  // Coque de bateau, proue vers -z
  hull(L, W, H, side, trim, deck, o = {}) {
    const n = 12, prof = t => t < .55 ? lerp(o.stern || .74, 1, smooth(0, .55, t)) : Math.pow(Math.max(0, 1 - Math.pow((t - .55) / .45, 2.3)), .62);
    const top = t => H * (1 + .55 * Math.pow(Math.abs(2 * t - .85), 2.2)), y0 = o.y || 0, G = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, w = W * prof(t), z = L / 2 - t * L, h = top(t);
      G.push({ z, w, h, r: [[-w, y0 + h, z - (i === n ? .25 : 0)], [-w * .93, y0 + h * .55, z], [-w * .66, y0 + h * .08, z], [0, y0 - H * .45, z], [w * .66, y0 + h * .08, z], [w * .93, y0 + h * .55, z], [w, y0 + h, z - (i === n ? .25 : 0)]] });
    }
    const dk = new THREE.Color(side).multiplyScalar(.72), md = new THREE.Color(side).multiplyScalar(.86);
    for (let i = 0; i < n; i++) {
      const A = G[i].r, B = G[i + 1].r;
      for (let k = 0; k < 6; k++) this.quad(A[k], A[k + 1], B[k + 1], B[k], k === 0 || k === 5 ? side : k === 1 || k === 4 ? md : dk, { gloss: .15 });
      const a = G[i], b = G[i + 1], dy = H * .32, tone = i % 2 ? deck : new THREE.Color(deck).multiplyScalar(.9);
      this.quad([-a.w * .97, y0 + a.h - dy, a.z], [a.w * .97, y0 + a.h - dy, a.z], [b.w * .97, y0 + b.h - dy, b.z], [-b.w * .97, y0 + b.h - dy, b.z], tone);
      for (const s of [-1, 1]) {
        const o1 = [s * a.w * 1.07, y0 + a.h + .07, a.z], i1 = [s * a.w * .9, y0 + a.h + .07, a.z], o2 = [s * b.w * 1.07, y0 + b.h + .07, b.z], i2 = [s * b.w * .9, y0 + b.h + .07, b.z];
        s > 0 ? this.quad(i1, o1, o2, i2, trim) : this.quad(o1, i1, i2, o2, trim);
        const ob1 = [o1[0], o1[1] - .2, o1[2]], ob2 = [o2[0], o2[1] - .2, o2[2]], ib1 = [i1[0], i1[1] - .42, i1[2]], ib2 = [i2[0], i2[1] - .42, i2[2]];
        s > 0 ? this.quad(o1, ob1, ob2, o2, trim).quad(ib1, i1, i2, ib2, dk) : this.quad(ob1, o1, o2, ob2, trim).quad(i1, ib1, ib2, i2, dk);
      }
    }
    const e = G[0].r; for (let k = 0; k < 6; k++) this.tri([0, y0 + G[0].h * .5, G[0].z], e[k + 1], e[k], k % 2 ? side : md);
    this.quad(e[0], [0, y0 + G[0].h * .5, G[0].z], e[6], [0, y0 + G[0].h, G[0].z], side);
    this.top = top; this.prof = prof;
    return this;
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aux', new THREE.Float32BufferAttribute(this.a, 3));
    return g;
  }
  mesh(mat = MAT) { const m = new THREE.Mesh(this.build(), mat); m.frustumCulled = false; m.castShadow = true; return m; }
}
