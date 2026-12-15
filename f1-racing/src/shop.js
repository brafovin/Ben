// ---- Wirtschaft: F1-Coins (nur Spielgeld), Prämien, Shop, Garage (Lackierung + Helm), Konto -------------
const RARITY = { common: '#9aa3b2', rare: '#4da3ff', epic: '#b66dff', legendary: '#ffc933' };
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
const fmtCoins = n => Math.round(n).toLocaleString(LANG === 'de' ? 'de-DE' : 'en-GB') + ' €';
function ecoAdd(amount, key, extra) {
  const d = eco(); d.bal += amount; d.hist.unshift({ t: Date.now(), k: key, x: extra || '', a: amount, b: d.bal }); if (d.hist.length > 80) d.hist.length = 80; ecoSave();
}
function ecoLook() {
  const d = eco();
  return { livery: d.liv.on ? { main: d.liv.main, sec: d.liv.sec, acc: d.liv.acc, pat: d.liv.pat } : null, helmet: d.helm.on ? d.helm : null };
}
const unlocked = it => !it.unlock || UNLOCKS[it.unlock](eco().stats);
const nm = it => (it.n && (it.n[LANG] || it.n.de)) || it.id;

// Belohnung nach einem Rennen. Liefert Aufstellung (Zeilen) und schreibt sie auf das Konto.
function ecoRaceReward(o) { // o: {pos, laps, diff, pole, fl, overs, clean, start, track}
  const lapMul = { 1: 0.4, 2: 0.6, 3: 0.8, 5: 1, 10: 1.5 }[o.laps] || 1, diffMul = [0.7, 1, 1.4][o.diff] || 1, m = lapMul * diffMul;
  const rows = [];
  rows.push(['eco_race', o.dnf ? 1000 : Math.round(REWARD_TABLE[clamp(o.pos - 1, 0, 21)] * m), 'P' + o.pos]);
  if (!o.dnf) {
    if (o.pole) rows.push(['eco_pole', Math.round(20000 * m), '']);
    if (o.fl) rows.push(['eco_fl', Math.round(15000 * m), '']);
    if (o.overs > 0) rows.push(['eco_ot', Math.round(Math.min(20, o.overs) * 1500 * m), '×' + o.overs]);
    if (o.clean) rows.push(['eco_clean', Math.round(8000 * m), '']);
    const gain = o.start - o.pos; if (gain >= 5) rows.push(['eco_comeback', Math.round((gain - 4) * 3000 * m), '+' + gain]);
  }
  rows.forEach(r => ecoAdd(r[1], r[0], r[2] ? r[2] + ' · ' + o.track : o.track));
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

// ---- Oberfläche: Shop / Garage / Konto ------------------------------------------------------------------------
let ecoTab = 'shop', shopTab = 'liv', garTab = 'liv', garT = 0;
function openEco(tab) { ecoTab = tab || 'shop'; showScreen('eco'); renderEco(); }
function renderEco() {
  const r = $('#eco');
  r.innerHTML = `<div class="ecowrap"><header class="ecohd"><div class="brand">Grand<i>·</i>Prix</div>
      <nav class="ecotabs">${['shop', 'garage', 'account'].map(t => `<button class="pill${ecoTab === t ? ' on' : ''}" data-t="${t}" type="button">${tr('m_' + (t === 'shop' ? 'shop' : t === 'garage' ? 'garage' : 'account'))}</button>`).join('')}</nav>
      <div class="bal" id="balChip"><small>${tr('eco_coins')}</small><b>${fmtCoins(eco().bal)}</b></div>
      <button class="btn" id="ecoBack" type="button">${tr('btn_back')}</button></header>
    <div id="ecoBody"></div><p class="mute small">${tr('eco_note')}</p></div>`;
  r.querySelectorAll('.ecotabs .pill').forEach(b => b.onclick = () => { ecoTab = b.dataset.t; Aud.ui('tick'); renderEco(); });
  $('#ecoBack').onclick = renderMain;
  if (ecoTab === 'shop') renderShop(); else if (ecoTab === 'garage') renderGarage(); else renderAccount();
}
function refreshBal() { const b = $('#balChip b'); if (b) b.textContent = fmtCoins(eco().bal); }
function rarPill(r) { return `<span class="rar" style="--rc:${RARITY[r]}">${tr('rar_' + r)}</span>`; }
function liveryThumb(d, w, h) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); g.translate(w / 2, h / 2); const s = w / 60; g.scale(s, s); carShape(g, d.main, d.acc, '', 0, d); return cv; }
function helmetThumb(d, w) { const cv = document.createElement('canvas'); cv.width = w; cv.height = w; drawHelmet(cv, d, 0); return cv; }
function swatchThumb(cols) { const e = el('div', 'swatches'); cols.forEach(c => { const i = el('i'); i.style.background = c; e.appendChild(i); }); return e; }

function buy(it, onDone) {
  const d = eco();
  if (d.own[it.id]) return;
  if (!unlocked(it)) { toastShop(tr('shop_locked')); return; }
  if (d.bal < it.p) { toastShop(tr('shop_poor'), true); return; }
  d.own[it.id] = 1; ecoAdd(-it.p, 'eco_buy', it.n ? nm(it) : it.id); Aud.ui('confirm'); toastShop(tr('shop_bought')); onDone();
}
function toastShop(t, bad) { const e = el('div', 'stoast' + (bad ? ' bad' : ''), t); document.body.appendChild(e); setTimeout(() => e.remove(), 1800); }
function renderShop() {
  const body = $('#ecoBody'), d = eco();
  const tabs = ['liv', 'pat', 'helm'];
  body.innerHTML = `<div class="shoptabs">${tabs.map(t => `<button class="pill${shopTab === t ? ' on' : ''}" data-t="${t}" type="button">${tr('shop_tab_' + t)}</button>`).join('')}</div><div class="shopgrid" id="shopGrid"></div>`;
  body.querySelectorAll('.shoptabs .pill').forEach(b => b.onclick = () => { shopTab = b.dataset.t; Aud.ui('tick'); renderShop(); });
  const grid = $('#shopGrid');
  const card = (it, thumb, name, sub, action) => {
    const c = el('div', 'scard'); c.style.setProperty('--rc', RARITY[it.r]);
    const own = d.own[it.id], lock = !unlocked(it);
    c.innerHTML = `<div class="th"></div><div class="nm">${name}</div><div class="sb">${rarPill(it.r)} ${sub || ''}</div>`;
    c.querySelector('.th').appendChild(thumb);
    const row = el('div', 'act');
    if (own) { row.innerHTML = `<span class="ok">✓ ${tr('shop_owned')}</span>`; if (action) { const b = el('button', 'btn', tr('shop_equip')); b.type = 'button'; b.onclick = action; row.appendChild(b); } }
    else if (lock) row.innerHTML = `<span class="lk">🔒 ${tr(UNLOCK_TXT[it.unlock])}</span><span class="pr">${fmtCoins(it.p)}</span>`;
    else { const b = el('button', 'btn pri', `${tr('shop_buy')} · ${fmtCoins(it.p)}`); b.type = 'button'; b.onclick = () => buy(it, () => { refreshBal(); renderShop(); }); row.appendChild(b); }
    c.appendChild(row); grid.appendChild(c);
  };
  if (shopTab === 'liv') LIVERIES.forEach(it => card(it, liveryThumb(it.d, 150, 70), nm(it), '', () => { Object.assign(eco().liv, it.d, { on: true }); ecoSave(); Aud.ui('confirm'); toastShop(tr('shop_equipped')); }));
  else if (shopTab === 'pat') {
    PATTERNS.forEach(it => card(it, liveryThumb({ main: '#8a93a6', sec: '#2b2e36', acc: '#ffd60a', pat: it.pat }, 150, 70), tr('pat_' + it.pat), ''));
    Object.keys(PAL_PACKS).forEach(id => { const p = PAL_PACKS[id]; card({ id, r: p.r, p: p.p }, swatchThumb(p.cols), nm(p), ''); });
  } else {
    HELMETS.forEach(it => card(it, helmetThumb(it.d, 96), nm(it), '', () => { Object.assign(eco().helm, it.d, { on: true }); ecoSave(); Aud.ui('confirm'); toastShop(tr('shop_equipped')); }));
    HPATS.forEach(it => card(it, helmetThumb({ main: '#d9dde6', acc: '#e8002d', pat: it.pat, visor: '#111' }, 96), tr('pat_' + it.pat), ''));
    VISORS.forEach(it => card(it, swatchThumb([it.c]), nm(it), ''));
  }
}

function ownedColors() { const d = eco(); let c = PAL.slice(); for (const id in PAL_PACKS) if (d.own[id]) c = c.concat(PAL_PACKS[id].cols); return c; }
function ownedPats() { const d = eco(); return ['none'].concat(PATTERNS.filter(p => d.own[p.id]).map(p => p.pat)); }
function ownedHPats() { const d = eco(); return ['none'].concat(HPATS.filter(p => d.own[p.id]).map(p => p.pat)); }
function ownedVisors() { const d = eco(); return ['#111111', '#2a3550'].concat(VISORS.filter(v => d.own[v.id]).map(v => v.c)); }
function renderGarage() {
  const body = $('#ecoBody'), d = eco();
  body.innerHTML = `<div class="shoptabs"><button class="pill${garTab === 'liv' ? ' on' : ''}" data-t="liv" type="button">${tr('gar_liv')}</button><button class="pill${garTab === 'helm' ? ' on' : ''}" data-t="helm" type="button">${tr('gar_helm')}</button></div>
    <div class="garage"><div class="garprev"><canvas id="garCv" width="520" height="${garTab === 'liv' ? 260 : 300}"></canvas>
      <div class="slots" id="slots"></div>
      <div class="codebox"><input id="codeIn" type="text" placeholder="${tr('gar_code')}" aria-label="${tr('gar_code')}"><button class="btn" id="codeCopy" type="button">${tr('gar_copy')}</button><button class="btn" id="codeImp" type="button">${tr('gar_import')}</button></div>
      <p class="mute small">${tr('gar_share_note')}</p></div>
      <div class="garctl" id="garCtl"></div></div>`;
  body.querySelectorAll('.shoptabs .pill').forEach(b => b.onclick = () => { garTab = b.dataset.t; Aud.ui('tick'); renderGarage(); });
  const L = garTab === 'liv', cur = L ? d.liv : d.helm, ctl = $('#garCtl');
  const team = TEAMS[state.teamIdx];
  const colorRow = (label, key) => {
    const row = el('div', 'crow', `<label>${label}</label>`); const sw = el('div', 'cols');
    ownedColors().forEach(c => { const b = el('button', 'sw' + (cur[key] === c ? ' on' : '')); b.type = 'button'; b.style.background = c; b.setAttribute('aria-label', c); b.onclick = () => { cur[key] = c; cur.on = true; ecoSave(); Aud.ui('tick'); renderGarage(); }; sw.appendChild(b); });
    row.appendChild(sw); ctl.appendChild(row);
  };
  const patRow = (label, list) => {
    const row = el('div', 'crow', `<label>${label}</label>`); const sw = el('div', 'pats');
    list.forEach(p => { const b = el('button', 'pill' + (cur.pat === p ? ' on' : ''), tr('pat_' + p)); b.type = 'button'; b.onclick = () => { cur.pat = p; cur.on = true; ecoSave(); Aud.ui('tick'); renderGarage(); }; sw.appendChild(b); });
    row.appendChild(sw); ctl.appendChild(row);
  };
  if (L) {
    colorRow(tr('gar_main'), 'main'); colorRow(tr('gar_sec'), 'sec'); colorRow(tr('gar_acc'), 'acc'); patRow(tr('gar_pat'), ownedPats());
    const b = el('button', 'btn', tr('gar_default')); b.type = 'button'; b.onclick = () => { cur.on = false; ecoSave(); renderGarage(); }; ctl.appendChild(b);
  } else {
    colorRow(tr('gar_main'), 'main'); colorRow(tr('gar_acc'), 'acc'); patRow(tr('gar_pat'), ownedHPats());
    const row = el('div', 'crow', `<label>${tr('gar_visor')}</label>`); const sw = el('div', 'cols');
    ownedVisors().forEach(c => { const b = el('button', 'sw' + (cur.visor === c ? ' on' : '')); b.type = 'button'; b.style.background = c; b.onclick = () => { cur.visor = c; cur.on = true; ecoSave(); Aud.ui('tick'); renderGarage(); }; sw.appendChild(b); });
    row.appendChild(sw); ctl.appendChild(row);
  }
  // Speicherplätze
  const slotsArr = L ? d.slotsL : d.slotsH, sl = $('#slots'); sl.innerHTML = `<b>${tr('gar_slots')}</b>`;
  slotsArr.forEach((s, i) => {
    const b = el('button', 'slot' + (s ? ' full' : ''), s ? '' : '+'); b.type = 'button';
    if (s) b.appendChild(L ? liveryThumb(s, 90, 44) : helmetThumb(s, 46));
    b.title = s ? tr('gar_load') : tr('gar_save');
    b.onclick = () => { if (s) { Object.assign(cur, s, { on: true }); } else slotsArr[i] = Object.assign({}, cur); ecoSave(); Aud.ui('confirm'); renderGarage(); };
    b.oncontextmenu = e => { e.preventDefault(); slotsArr[i] = null; ecoSave(); renderGarage(); };
    sl.appendChild(b);
  });
  // Design-Code teilen
  $('#codeCopy').onclick = () => { const code = btoa(unescape(encodeURIComponent(JSON.stringify({ k: garTab, d: cur })))); $('#codeIn').value = code; try { navigator.clipboard.writeText(code); } catch (e) { /* manuell kopieren */ } toastShop(tr('gar_copied')); };
  $('#codeImp').onclick = () => {
    try { const o = JSON.parse(decodeURIComponent(escape(atob($('#codeIn').value.trim())))); if (o.k !== garTab || typeof o.d !== 'object') throw 0; const keys = L ? ['main', 'sec', 'acc', 'pat'] : ['main', 'acc', 'pat', 'visor']; const ok = /^#[0-9a-f]{6}$/i; keys.forEach(k => { if (k !== 'pat' ? ok.test(o.d[k]) : typeof o.d[k] === 'string') cur[k] = o.d[k]; }); if (!(L ? ownedPats() : ownedHPats()).includes(cur.pat)) cur.pat = 'none'; cur.on = true; ecoSave(); renderGarage(); }
    catch (e) { toastShop(tr('gar_bad'), true); }
  };
  const cvg = $('#garCv'); garT = 0;
  const drawG = () => {
    if (!cvg.isConnected) return; garT += 0.016; const g = cvg.getContext('2d');
    if (L) { g.clearRect(0, 0, cvg.width, cvg.height); g.save(); g.translate(cvg.width / 2, cvg.height / 2); g.rotate(-0.1 + Math.sin(garT) * 0.03); g.scale(10, 10); const lv = d.liv.on ? d.liv : { main: team.color, sec: team.color, acc: team.accent, pat: 'none' }; carShape(g, lv.main, lv.acc, TEAMS[state.teamIdx].drivers[state.drvIdx].num, Math.sin(garT * 1.3) * 0.25, lv); g.restore(); }
    else drawHelmet(cvg, d.helm, garT);
    requestAnimationFrame(drawG);
  };
  drawG();
}
function renderAccount() {
  const body = $('#ecoBody'), d = eco(), s = d.stats;
  const earned = d.hist.filter(h => h.a > 0).reduce((a, h) => a + h.a, 0), spent = -d.hist.filter(h => h.a < 0).reduce((a, h) => a + h.a, 0);
  const rows = d.hist.length ? d.hist.slice(0, 40).map(h => `<tr><td>${new Date(h.t).toLocaleDateString(LANG === 'de' ? 'de-DE' : 'en-GB')}</td><td>${tr(h.k)}</td><td class="mute">${h.x || ''}</td><td class="${h.a > 0 ? 'pos' : 'neg'}">${h.a > 0 ? '+' : ''}${fmtCoins(h.a)}</td><td>${fmtCoins(h.b)}</td></tr>`).join('') : `<tr><td colspan="5" class="mute">${tr('eco_none')}</td></tr>`;
  body.innerHTML = `<div class="acc"><div class="accsum"><div><small>${tr('eco_balance')}</small><b>${fmtCoins(d.bal)}</b></div><div><small>+</small><b class="pos">${fmtCoins(earned)}</b></div><div><small>−</small><b class="neg">${fmtCoins(spent)}</b></div>
    <div><small>${tr('res_pos')} 1</small><b>${s.wins}</b></div><div><small>Podium</small><b>${s.podiums}</b></div><div><small>Pole</small><b>${s.poles}</b></div></div>
    <h3>${tr('eco_history')}</h3><div class="tblwrap"><table class="tbl"><tbody>${rows}</tbody></table></div></div>`;
}
