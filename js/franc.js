/* ══════════════════════════════════════════════════════════════
   HORMUZ 3D — Telegram, wallet $FRANC et scores locaux
   (même service et mêmes données enregistrées que la version 1)
   ══════════════════════════════════════════════════════════════ */
'use strict';
const SUPABASE_URL = 'https://mubqtnqulpyehkgubhnh.supabase.co/functions/v1';
const WALLET_URL = 'https://t.me/FrancisLeCoqBot/wallet';
let hasFranc = store.get('flc_holder', '') === 'true';   // dernier état connu, revérifié au chargement
let francBalance = Number(store.get('flc_balance', 0)) || 0, walletLinked = false, unlockReason = store.get('flc_reason', '') || null; // "solana" | "ton" | "stars"
let _detecting = false, _lastDetect = 0, _walletAt = 0;
const TG = () => window.Telegram && window.Telegram.WebApp;

function openWallet() { _walletAt = Date.now(); const tg = TG(); if (tg && tg.initData && tg.openTelegramLink) tg.openTelegramLink(WALLET_URL); else window.open(WALLET_URL, '_blank', 'noopener'); }

async function detectFranc() {
  if (_detecting || Date.now() - _lastDetect < 4000) return; _detecting = true; _lastDetect = Date.now(); const tg = TG();
  try {
    const res = await fetch(SUPABASE_URL + '/check-franc', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ initData: (tg && tg.initData) || '', game_id: 'hormuz' }) });
    if (res.ok) {
      const d = await res.json(); walletLinked = !!(d && d.walletLinked);
      hasFranc = !!(d && (d.unlocked ?? (d.walletLinked && d.hasFranc)));   // nouveau service, sinon ancien
      unlockReason = (d && d.reason) || (hasFranc ? 'solana' : null); francBalance = hasFranc ? Number(d.balance || 0) : 0;
      store.set('flc_holder', JSON.stringify(hasFranc)); store.set('flc_balance', String(francBalance)); store.set('flc_walletLinked', JSON.stringify(walletLinked)); store.set('flc_reason', unlockReason || '');
    }
  } catch (e) {} // réseau coupé : on garde le dernier état connu
  finally { _detecting = false; }
  if (!S.running) MAX_LIVES = hasFranc ? 10 : 1; else if (hasFranc && MAX_LIVES === 1) { MAX_LIVES = 10; S.lives += 9; UI.hud(true); } // $FRANC trouvé juste après le départ
  UI.franc();
}

/* Scores 100 % locaux */
function getTop3() { try { const a = JSON.parse(store.get('hormuz_top3', '[]')); return Array.isArray(a) ? a.filter(n => Number.isFinite(n) && n > 0) : []; } catch (e) { return []; } }
function saveScore() { if (S.score > 0) store.set('hormuz_top3', JSON.stringify([...getTop3(), S.score].sort((a, b) => b - a).slice(0, 3))); }

/* Vibrations */
function haptic(t) {
  const h = TG() && TG().HapticFeedback;
  try { if (h && TG().initData) { t === 'success' || t === 'error' ? h.notificationOccurred(t) : h.impactOccurred(t); return; } if (navigator.vibrate && isTouch) navigator.vibrate({ light: 8, medium: 18, heavy: 45, success: [12, 40, 20], error: [60, 50, 120] }[t] || 10); } catch (e) {}
}

function initTelegram() {
  // Le script de Telegram se charge à part : s'il tarde ou ne répond pas, le jeu démarre quand même
  const go = () => { const tg = TG(); if (tg) try { tg.ready(); tg.expand(); tg.disableVerticalSwipes?.(); tg.setHeaderColor?.('#06182a'); tg.setBackgroundColor?.('#06182a'); } catch (e) {} clearTimeout(late); again(); };
  const again = () => { if (_detecting) return setTimeout(again, 500); _lastDetect = 0; detectFranc(); };
  const late = setTimeout(() => detectFranc(), 3000), s = $('tgs'); if (TG() || window.tgKO) go(); else if (s) { s.addEventListener('load', go); s.addEventListener('error', go); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (S.running && !paused) togglePause(true); Sound.suspend(true); } else { Sound.suspend(false); if (!S.running) detectFranc(); } });
  // Au menu : revérification rapide seulement si le joueur vient d'ouvrir son wallet, sinon toutes les 2 min
  setInterval(() => { if (S.running || hasFranc || document.hidden) return; if (Date.now() - _walletAt < 300000 || Date.now() - _lastDetect > 120000) detectFranc(); }, 10000);
}
