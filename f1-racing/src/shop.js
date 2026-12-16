// ---- Wirtschaft: F1-Coins (nur Spielgeld), Prämien, Shop, Garage (Lackierung + Helm), Konto -------------
const RARITY = { common: '#9aa3b2', uncommon: '#4ade80', rare: '#4da3ff', epic: '#b66dff', legendary: '#ffc933', mythic: '#ff4d6d', collector: '#ffe08a' };
const RAR_ORDER = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic', 'collector'];
const PAL = ['#e8002d', '#ff8000', '#ffd60a', '#36d17a', '#04794f', '#27f4d2', '#0090ff', '#1b3a8f', '#7a3cff', '#ff4fa3', '#f4f4f6', '#8a93a6', '#2b2e36', '#0b0c10'];
const PAL_PACKS = {
  c_metal: { r: 'rare', p: 30000, n: { de: 'Metallic-Farben', en: 'Metallic colours' }, cols: ['#c9ced6', '#d4af37', '#b87333', '#7e8794', '#3f4a5e', '#8c1d2b'] },
  c_neon: { r: 'epic', p: 80000, n: { de: 'Neon-Farben', en: 'Neon colours' }, cols: ['#00f0ff', '#ff2bd6', '#b6ff00', '#ff5e00', '#7a00ff', '#00ff85'] },
};
const PATTERNS = [
  { id: 'p_stripe', pat: 'stripe', r: 'common', p: 10000 }, { id: 'p_dual', pat: 'dual', r: 'common', p: 15000 },
  { id: 'p_split', pat: 'split', r: 'rare', p: 40000 }, { id: 'p_checker', pat: 'checker', r: 'rare', p: 45000 }, { id: 'p_chevron', pat: 'chevron', r: 'epic', p: 90000 },
];
const LIVERIES = [
  { id: 'l_red', r: 'common', p: 20000, n: { de: 'Klassisch Rot', en: 'Classic Red' }, d: { main: '#d11a2a', sec: '#151515', acc: '#ffffff', pat: 'stripe' } },
  { id: 'l_navy', r: 'common', p: 20000, n: { de: 'Nachtblau', en: 'Midnight Blue' }, d: { main: '#0d1b4c', sec: '#1f6fff', acc: '#ffffff', pat: 'dual' } },
  { id: 'l_green', r: 'common', p: 22000, n: { de: 'Waldgrün', en: 'Forest Green' }, d: { main: '#0b5d3b', sec: '#e8d44d', acc: '#ffffff', pat: 'stripe' } },
  { id: 'l_silver', r: 'common', p: 25000, n: { de: 'Silberpfeil', en: 'Silver Arrow' }, d: { main: '#aeb4bd', sec: '#22252b', acc: '#2fe6d0', pat: 'split' } },
  { id: 'l_sunset', r: 'rare', p: 60000, n: { de: 'Sonnenuntergang', en: 'Sunset' }, d: { main: '#ff6a00', sec: '#7a1fa2', acc: '#ffd60a', pat: 'split' } },
  { id: 'l_neon', r: 'rare', p: 65000, n: { de: 'Neon Grid', en: 'Neon Grid' }, d: { main: '#0b0b12', sec: '#00f0ff', acc: '#ff2bd6', pat: 'chevron' } },
  { id: 'l_ice', r: 'rare', p: 60000, n: { de: 'Eisbär', en: 'Polar Bear' }, d: { main: '#e9f3ff', sec: '#5aa9ff', acc: '#0a2a5c', pat: 'dual' } },
  { id: 'l_carbon', r: 'epic', p: 150000, n: { de: 'Carbon Gold', en: 'Carbon Gold' }, d: { main: '#111114', sec: '#d4af37', acc: '#f5e6a8', pat: 'checker' } },
  { id: 'l_corsa', r: 'epic', p: 160000, n: { de: 'Rosso Corsa', en: 'Rosso Corsa' }, d: { main: '#b50011', sec: '#ffd24d', acc: '#111111', pat: 'chevron' } },
  { id: 'l_gold', r: 'legendary', p: 400000, unlock: 'title', n: { de: 'Champion Gold', en: 'Champion Gold' }, d: { main: '#d4af37', sec: '#fff3b0', acc: '#7a5c00', pat: 'stripe' } },
  { id: 'l_rain', r: 'legendary', p: 350000, unlock: 'rainwin', n: { de: 'Regenkönig', en: 'Rain King' }, d: { main: '#1a3a6a', sec: '#7fd4ff', acc: '#ffffff', pat: 'chevron' } },
  { id: 'l_slam', r: 'legendary', p: 450000, unlock: 'grand', n: { de: 'Grand Slam', en: 'Grand Slam' }, d: { main: '#6a00ff', sec: '#ff00aa', acc: '#00ffd5', pat: 'dual' } },
];
const HPATS = [
  { id: 'hp_stripe', pat: 'stripe', r: 'common', p: 8000 }, { id: 'hp_dual', pat: 'dual', r: 'common', p: 10000 },
  { id: 'hp_bolt', pat: 'bolt', r: 'rare', p: 30000 }, { id: 'hp_flames', pat: 'flames', r: 'rare', p: 35000 }, { id: 'hp_stars', pat: 'stars', r: 'epic', p: 70000 },
];
const HELMETS = [
  { id: 'h_race', r: 'common', p: 15000, n: { de: 'Rennstreifen', en: 'Race Stripe' }, d: { main: '#f2f2f2', acc: '#e8002d', pat: 'stripe', visor: '#111111' } },
  { id: 'h_bolt', r: 'rare', p: 50000, n: { de: 'Blitz', en: 'Lightning' }, d: { main: '#101018', acc: '#ffd60a', pat: 'bolt', visor: '#111111' } },
  { id: 'h_flame', r: 'rare', p: 55000, n: { de: 'Flammen', en: 'Flames' }, d: { main: '#15151a', acc: '#ff7a00', pat: 'flames', visor: '#111111' } },
  { id: 'h_stars', r: 'epic', p: 120000, n: { de: 'Sternenhimmel', en: 'Starfield' }, d: { main: '#0d1b4c', acc: '#ffe27a', pat: 'stars', visor: '#2a3550' } },
  { id: 'h_gold', r: 'legendary', p: 300000, unlock: 'wins3', n: { de: 'Champion Gold', en: 'Champion Gold' }, d: { main: '#d4af37', acc: '#fff3b0', pat: 'dual', visor: '#2b2000' } },
];
const VISORS = [
  { id: 'v_blue', r: 'common', p: 8000, n: { de: 'Blau getönt', en: 'Blue tint' }, c: '#2b6fff' },
  { id: 'v_gold', r: 'rare', p: 25000, n: { de: 'Gold verspiegelt', en: 'Gold mirror' }, c: '#e0b84a' },
  { id: 'v_mirror', r: 'legendary', p: 150000, unlock: 'races', n: { de: 'Chrom-Spiegel', en: 'Chrome mirror' }, c: '#cfd8e6' },
];
const UNLOCKS = {
  title: s => s.titles >= 1, rainwin: s => s.rainWins >= 1, grand: s => s.grand >= 1, races: s => s.races >= 25, wins3: s => s.wins >= 3,
};
const UNLOCK_TXT = { title: 'unlock_title', rainwin: 'unlock_rainwin', grand: 'unlock_grand', races: 'unlock_races', wins3: 'unlock_wins3' };
const REWARD_TABLE = [100000, 75000, 60000, 45000, 35000, 20000, 20000, 20000, 20000, 20000, 10000, 10000, 10000, 10000, 10000, 5000, 5000, 5000, 5000, 5000, 2000, 2000];

// ---- Konto -----------------------------------------------------------------------------------------------
let ECO_D = null;
function eco() {
  if (ECO_D) return ECO_D;
  let d = null; try { d = JSON.parse(store.get('eco', 'null')); } catch (e) { d = null; }
  if (!d || typeof d !== 'object') d = {};
  d.bal = Number.isFinite(d.bal) ? d.bal : 50000; d.hist = d.hist || []; d.own = d.own || {};
  d.liv = d.liv || { on: false, main: '#e8002d', sec: '#151515', acc: '#ffffff', pat: 'none' };
  d.helm = d.helm || { on: false, main: '#f2f2f2', acc: '#e8002d', pat: 'none', visor: '#111111' };
  d.slotsL = d.slotsL || [null, null, null, null, null]; d.slotsH = d.slotsH || [null, null, null, null, null];
  d.stats = Object.assign({ races: 0, wins: 0, poles: 0, rainWins: 0, grand: 0, titles: 0, podiums: 0 }, d.stats || {});
  return (ECO_D = d);
}
const ecoSave = () => store.set('eco', JSON.stringify(eco()));
const fmtCoins = n => Math.round(n).toLocaleString(langInfo().loc) + ' Coins';
function ecoAdd(amount, key, extra) {
  const d = eco(); d.bal += amount; d.hist.unshift({ t: Date.now(), k: key, x: extra || '', a: amount, b: d.bal }); if (d.hist.length > 80) d.hist.length = 80; ecoSave();
}
const unlocked = it => !it.unlock || UNLOCKS[it.unlock](eco().stats);
const nm = it => (it.n && (it.n[LANG] || it.n.de)) || it.id;

// Belohnung nach einem Rennen. Liefert Aufstellung (Zeilen) und schreibt sie auf das Konto.
function ecoRaceReward(o) { // o: {pos, laps, diff, pole, fl, overs, clean, start, track}
  const lapMul = clamp(0.3 + o.laps * 0.14, 0.4, 1.8), diffMul = [0.55, 0.78, 1, 1.25, 1.5][o.diff] || 1, m = lapMul * diffMul * (o.rw == null ? 1 : o.rw);
  const rows = [];
  rows.push(['eco_race', o.dnf ? 1000 : Math.round(REWARD_TABLE[clamp(o.pos - 1, 0, 21)] * m), 'P' + o.pos]);
  if (!o.dnf) {
    if (o.pole) rows.push(['eco_pole', Math.round(20000 * m), '']);
    if (o.fl) rows.push(['eco_fl', Math.round(15000 * m), '']);
    if (o.overs > 0) rows.push(['eco_ot', Math.round(Math.min(20, o.overs) * 1500 * m), '×' + o.overs]);
    if (o.clean) rows.push(['eco_clean', Math.round(8000 * m), '']);
    const gain = o.start - o.pos; if (gain >= 5) rows.push(['eco_comeback', Math.round((gain - 4) * 3000 * m), '+' + gain]);
  }
  if (typeof sponsorRows === 'function') sponsorRows(o).forEach(r => rows.push(r));
  rows.forEach(r => ecoAdd(r[1], r[0], r[2] ? r[2] + ' · ' + o.track : o.track));
  rows.shop = (typeof shopRefresh === 'function' && !o.noShop) ? shopRefresh() : null;       // Shop wechselt nach jedem abgeschlossenen Rennen
  return rows;
}
function ecoStats(o) {
  const s = eco().stats; s.races++;
  if (!o.dnf) { if (o.pos === 1) { s.wins++; if (o.rain) s.rainWins++; if (o.pole && o.fl) s.grand++; } if (o.pos <= 3) s.podiums++; if (o.pole) s.poles++; }
  ecoSave();
}

// ---- Zeichnen: Lackierung (2D) und Helm --------------------------------------------------------------------
function drawPattern2D(g, lv) {
  g.save(); g.clip();
  const f = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  if (lv.pat === 'stripe') f(lv.acc, -25, -1.7, 50, 3.4);
  else if (lv.pat === 'dual') { f(lv.acc, -25, -4.2, 50, 1.6); f(lv.acc, -25, 2.6, 50, 1.6); }
  else if (lv.pat === 'split') f(lv.sec, -25, 0, 50, 9);
  else if (lv.pat === 'checker') { for (let i = -7; i < 8; i++) for (let j = 0; j < 3; j++) f((i + j) % 2 ? lv.acc : lv.sec, i * 3, -4.5 + j * 3, 3, 3); }
  else if (lv.pat === 'chevron') { g.fillStyle = lv.acc; for (let i = -3; i < 4; i++) { g.beginPath(); g.moveTo(i * 6, -9); g.lineTo(i * 6 + 4, 0); g.lineTo(i * 6, 9); g.lineTo(i * 6 + 2.2, 9); g.lineTo(i * 6 + 6.2, 0); g.lineTo(i * 6 + 2.2, -9); g.fill(); } }
  g.restore();
}
function drawHelmet(cv, h, t) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height; g.clearRect(0, 0, W, H);
  g.save(); g.translate(W / 2, H / 2 + 4); const s = Math.min(W, H) / 120; g.scale(s, s); g.rotate(Math.sin((t || 0) * 0.8) * 0.06);
  const dome = () => { g.beginPath(); g.moveTo(-38, 14); g.bezierCurveTo(-46, -34, -14, -52, 12, -50); g.bezierCurveTo(40, -48, 52, -18, 48, 14); g.bezierCurveTo(46, 34, 30, 44, 8, 44); g.bezierCurveTo(-14, 44, -30, 38, -38, 14); g.closePath(); };
  dome(); g.fillStyle = h.main; g.fill(); g.save(); g.clip();
  g.fillStyle = h.acc;
  if (h.pat === 'stripe') g.fillRect(-60, -6, 130, 9);
  else if (h.pat === 'dual') { g.fillRect(-60, -20, 130, 6); g.fillRect(-60, 6, 130, 6); }
  else if (h.pat === 'bolt') { g.beginPath(); g.moveTo(-6, -50); g.lineTo(22, -50); g.lineTo(8, -14); g.lineTo(26, -14); g.lineTo(-16, 36); g.lineTo(-2, 0); g.lineTo(-20, 0); g.closePath(); g.fill(); }
  else if (h.pat === 'flames') { for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-50 + i * 18, 46); g.quadraticCurveTo(-46 + i * 18, 8 - (i % 2) * 14, -34 + i * 18, -6 - (i % 3) * 8); g.quadraticCurveTo(-30 + i * 18, 16, -28 + i * 18, 46); g.fill(); } }
  else if (h.pat === 'stars') { for (let i = 0; i < 14; i++) { const x = -34 + (i * 37) % 80, y = -40 + (i * 23) % 80; g.beginPath(); g.arc(x, y, 1.8 + (i % 3) * 0.9, 0, 6.283); g.fill(); } }
  g.restore();
  dome(); g.lineWidth = 2; g.strokeStyle = 'rgba(0,0,0,.45)'; g.stroke();
  // Visier
  g.beginPath(); g.moveTo(2, -10); g.bezierCurveTo(26, -14, 46, -8, 50, 6); g.bezierCurveTo(40, 16, 18, 18, 2, 14); g.closePath(); g.fillStyle = h.visor; g.fill();
  g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.moveTo(8, -6); g.quadraticCurveTo(26, -9, 40, -3); g.quadraticCurveTo(26, -2, 10, 0); g.fill();
  g.restore();
}
