// ---- Update 4.0: Shop-Oberfläche, Kauf-Präsentation, Konto -----------------------------------------------------------
let SHOW = null;                                   // aktuell laufender Showroom (Garage/Helmeditor)
function killShow() { if (SHOW) { try { SHOW.dispose(); } catch (e) { /* schon weg */ } SHOW = null; } }
const has3D = () => typeof Showroom === 'function' && !!window.WebGLRenderingContext;
const fn2 = n => typeof window[n] === 'function' ? window[n] : null;      // Funktionsdeklarationen hängen am window
function cv2(w, h) { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; }
function swatchBox(cols, w, h) { const c = cv2(w, h), g = c.getContext('2d'), n = cols.length; cols.forEach((col, i) => { g.fillStyle = col; g.fillRect(i * w / n, 0, w / n + 1, h); }); return c; }

// 2D-Vorschauen für Kategorien ohne eigenen Painter im Showroom-Modul
function animThumb(d, s) { const c = cv2(s, s * 0.7), g = c.getContext('2d'); g.fillStyle = '#0d0f14'; g.fillRect(0, 0, c.width, c.height); const R = mkRng(d.kind.length * 77 + d.c1.charCodeAt(1));
  for (let i = 0; i < 46; i++) { const a = R() * 6.283, r = R() * s * 0.4; g.fillStyle = i % 2 ? d.c1 : d.c2; if (d.kind === 'confetti' || d.kind === 'golden') g.fillRect(c.width / 2 + Math.cos(a) * r - 2, c.height / 2 + Math.sin(a) * r * 0.7 - 1, 5, 3); else { g.beginPath(); g.arc(c.width / 2 + Math.cos(a) * r, c.height / 2 + Math.sin(a) * r * 0.7, d.kind === 'flames' ? 4 : 2.4, 0, 6.283); g.fill(); } }
  g.font = '28px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(d.kind === 'fireworks' ? '🎆' : d.kind === 'flames' ? '🔥' : d.kind === 'smoke' ? '💨' : d.kind === 'spin' ? '🌀' : '🎉', c.width / 2, c.height / 2); return c; }
function numThumb(d, s) { const c = cv2(s, s * 0.6), g = c.getContext('2d'); g.fillStyle = '#0d0f14'; g.fillRect(0, 0, c.width, c.height); const f = { impact: '800 54px Impact, "Arial Narrow", sans-serif', mono: '700 50px "IBM Plex Mono", monospace', serif: '700 52px Georgia, serif', round: '800 52px "Trebuchet MS", sans-serif' }[d.font] || '800 52px sans-serif';
  g.font = f; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 5; g.strokeStyle = d.edge; g.strokeText('44', c.width / 2, c.height / 2); const gr = g.createLinearGradient(0, 0, c.width, c.height); gr.addColorStop(0, d.col); gr.addColorStop(0.5, d.fin === 'chrome' || d.fin === 'gold' ? '#ffffff' : d.col); gr.addColorStop(1, d.col); g.fillStyle = gr; g.fillText('44', c.width / 2, c.height / 2); return c; }
function sponThumb(d, name, s) { const c = cv2(s, s * 0.5), g = c.getContext('2d'); g.fillStyle = '#0d0f14'; g.fillRect(0, 0, c.width, c.height); const w = c.width * 0.8, h = c.height * 0.5, x = (c.width - w) / 2, y = (c.height - h) / 2; g.fillStyle = d.c1; g.beginPath(); if (d.shape === 'pill') g.roundRect ? g.roundRect(x, y, w, h, h / 2) : g.rect(x, y, w, h); else if (d.shape === 'tag') { g.moveTo(x, y); g.lineTo(x + w - 12, y); g.lineTo(x + w, y + h / 2); g.lineTo(x + w - 12, y + h); g.lineTo(x, y + h); g.closePath(); } else g.rect(x, y, w, h); g.fill();
  g.fillStyle = d.c2; g.font = '800 ' + Math.round(h * 0.5) + 'px "Big Shoulders Display", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, c.width / 2, c.height / 2 + 1); return c; }
function bannerThumb(d, w, h) { const c = cv2(w, h), g = c.getContext('2d'); g.fillStyle = d.c1; g.fillRect(0, 0, w, h); g.fillStyle = d.c2; g.globalAlpha = 0.55;
  if (d.pat === 'diag') for (let i = -h; i < w; i += 18) { g.beginPath(); g.moveTo(i, h); g.lineTo(i + 9, h); g.lineTo(i + 9 + h, 0); g.lineTo(i + h, 0); g.fill(); }
  else if (d.pat === 'stripes') for (let i = 0; i < w; i += 20) g.fillRect(i, 0, 10, h);
  else if (d.pat === 'dots') for (let i = 6; i < w; i += 16) for (let j = 6; j < h; j += 16) { g.beginPath(); g.arc(i, j, 3, 0, 6.283); g.fill(); }
  else if (d.pat === 'waves') for (let j = 8; j < h; j += 14) { g.beginPath(); for (let i = 0; i <= w; i += 6) g.lineTo(i, j + Math.sin(i / 10 + j) * 4); g.lineWidth = 4; g.strokeStyle = d.c2; g.stroke(); }
  else { for (let i = 0; i < w; i += 16) g.fillRect(i, 0, 1, h); for (let j = 0; j < h; j += 16) g.fillRect(0, j, w, 1); } g.globalAlpha = 1; return c; }
function frameThumb(d, s) { const c = cv2(s, s * 0.75), g = c.getContext('2d'); g.fillStyle = '#0d0f14'; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = d.col; g.lineWidth = 6; if (d.style === 'dashed') g.setLineDash([10, 6]); if (d.style === 'glow') { g.shadowColor = d.col; g.shadowBlur = 14; } g.strokeRect(14, 14, c.width - 28, c.height - 28); g.setLineDash([]); if (d.style === 'double') { g.lineWidth = 2; g.strokeRect(24, 24, c.width - 48, c.height - 48); } g.shadowBlur = 0; g.fillStyle = '#2b2e36'; g.beginPath(); g.arc(c.width / 2, c.height / 2 - 4, 14, 0, 6.283); g.fill(); g.fillRect(c.width / 2 - 20, c.height / 2 + 14, 40, 14); return c; }

function itemThumb(it, w) {
  w = w || 150; const d = it.d; let c = null;
  try {
    switch (it.cat) {
      case 'liv': { const f = fn2('carThumb2D'); c = f ? f(livNorm(d), TEAMS[state.teamIdx], w, Math.round(w * 0.5)) : swatchBox([d.main, d.sec, d.acc], w, w * 0.5); break; }
      case 'helm': { const f = fn2('helmetThumb2D'); c = f ? f(helmNorm(d), Math.round(w * 0.75)) : swatchBox([d.base || d.main, d.acc], w * 0.75, w * 0.75); break; }
      case 'suit': { const f = fn2('suitThumb2D'); c = f ? f(suitNorm(d), w, Math.round(w * 0.75)) : swatchBox([d.main, d.sec, d.acc], w, w * 0.5); break; }
      case 'glove': { const f = fn2('gloveThumb2D'); c = f ? f(gloveNorm(d), Math.round(w * 0.8), Math.round(w * 0.6)) : swatchBox([d.main, d.acc], w, w * 0.4); break; }
      case 'rim': { const f = fn2('rimThumb2D'); c = f ? f(rimNorm(d), Math.round(w * 0.6)) : swatchBox([d.col], w * 0.5, w * 0.5); break; }
      case 'wheel': { const f = fn2('wheelThumb2D'); c = f ? f(wheelNorm(d), w, Math.round(w * 0.6)) : swatchBox([d.body, d.acc, d.btn], w, w * 0.4); break; }
      case 'visor': { const f = fn2('visorThumb2D'); c = f ? f(d, w, Math.round(w * 0.4)) : swatchBox([d.visor], w, w * 0.3); break; }
      case 'deco': { const f = fn2('decoThumb2D'); c = f ? f(decoNorm(d), Math.round(w * 0.6)) : swatchBox([d.c1, d.c2], w * 0.5, w * 0.4); break; }
      case 'anim': c = animThumb(animNorm(d), w); break;
      case 'num': c = numThumb(d, w); break;
      case 'spon': c = sponThumb(d, itName(it), w); break;
      case 'banner': c = bannerThumb(d, w, Math.round(w * 0.5)); break;
      case 'frame': c = frameThumb(d, w); break;
      default: if (typeof metaThumb === 'function' && it.meta) c = metaThumb(it, w); break;
    }
  } catch (e) { c = swatchBox(['#444', '#222'], w, w * 0.5); }
  return c || swatchBox(['#444'], w, w * 0.5);
}

// ---- Tabs ----------------------------------------------------------------------------------------------------------
let ecoTab = 'shop', shopSec = 'liv', ecoSub = '';
const ECO_TABS = ['shop', 'driver', 'garage', 'helm', 'collection', 'profile', 'sponsors', 'account', 'world'];
const TAB_KEY = { driver: 'm_driver', shop: 'm_shop', garage: 'm_garage', helm: 'm_helmed', collection: 'm_collection', profile: 'm_profile', sponsors: 'm_sponsors', account: 'm_account', world: 'm_world' };
function openEco(tab, sub) { ecoTab = ECO_TABS.includes(tab) ? tab : (tab === 'stats' ? 'profile' : 'shop'); ecoSub = tab === 'stats' ? 'stats' : (sub || ''); showScreen('eco'); renderEco(); }
function renderEco() {
  killShow();
  const r = $('#eco'); r.classList.toggle('wide', ecoTab === 'garage' || ecoTab === 'helm');
  r.innerHTML = `<div class="ecowrap"><header class="ecohd"><div class="brand">Grand<i>·</i>Prix</div>
      <nav class="ecotabs">${ECO_TABS.map(t => `<button class="pill${ecoTab === t ? ' on' : ''}" data-t="${t}" type="button">${tr(TAB_KEY[t])}${t === 'shop' && ecoX().shop.pending ? ' <i class="dot"></i>' : ''}</button>`).join('')}</nav>
      <div class="bal" id="balChip"><small>${tr('eco_coins')}</small><b>${fmtCoins(eco().bal)}</b></div>
      <button class="btn" id="ecoBack" type="button">${tr('btn_back')}</button></header>
    <div id="ecoBody" class="ecobody"></div><p class="mute small">${tr('eco_note')}</p></div>`;
  r.querySelectorAll('.ecotabs .pill').forEach(b => b.onclick = () => { ecoTab = b.dataset.t; ecoSub = ''; Aud.ui('tick'); renderEco(); });
  $('#ecoBack').onclick = () => { killShow(); renderMain(); };
  ({ shop: renderShop, driver: renderDriverKit, garage: renderGarage, helm: renderHelmEditor, collection: renderCollection, profile: renderProfile, sponsors: renderSponsors, account: renderAccount, world: renderWorld })[ecoTab]();
}
function refreshBal() { const b = $('#balChip b'); if (b) b.textContent = fmtCoins(eco().bal); }
function rarPill(r) { return `<span class="rar" style="--rc:${RARITY[r]}">${tr('rar_' + r)}</span>`; }
function toastShop(t, bad) { const e = el('div', 'stoast' + (bad ? ' bad' : ''), t); document.body.appendChild(e); setTimeout(() => e.remove(), 2000); }
const catLabel = c => tr('cat_' + c);
const priceTxt = it => fmtCoins(it.p);

// ---- Shop ------------------------------------------------------------------------------------------------------------
function expLabel(o) { if (o.evTxt) return o.evTxt; const n = offerLeft(o); return n <= 1 ? tr('shop_exp1') : tr('shop_expn', { n }); }
function renderShop() {
  const body = $('#ecoBody'), x = ecoX(), sh = x.shop, offers = shopOffers(), notice = sh.notice.slice(); sh.pending = false; sh.notice = []; ecoSave();
  const secs = ['liv', 'helm', 'wear', 'acc', 'skins', 'pets', 'fun', 'limited', 'coll', 'wish'];
  const inSec = o => { const it = CAT[o.id]; if (shopSec === 'coll') return it.r === 'collector'; if (it.r === 'collector') return false; if (shopSec === 'limited') return false; return SECTIONS[shopSec] && SECTIONS[shopSec].includes(it.cat); };
  const collN = offers.filter(o => CAT[o.id].r === 'collector').length;
  body.innerHTML = `${notice.length ? `<div class="wishbanner">★ ${tr('shop_wishhit', { n: notice.map(id => itName(CAT[id])).join(', ') })}</div>` : ''}
    <div class="shophead"><div><b>${tr('shop_round', { n: sh.n })}</b><small class="mute"> · ${tr('shop_refresh_note')}</small></div></div>
    <div class="shoptabs">${secs.map(s => `<button class="pill${shopSec === s ? ' on' : ''}${s === 'coll' ? ' gold' : ''}" data-s="${s}" type="button">${tr('sec_' + s)}${s === 'coll' && collN ? ` <b>${collN}</b>` : ''}${s === 'wish' ? ` <b>${Object.keys(sh.wish).length}</b>` : ''}</button>`).join('')}</div>
    <div class="shopgrid shop-in" id="shopGrid"></div>`;
  body.querySelectorAll('.shoptabs .pill').forEach(b => b.onclick = () => { shopSec = b.dataset.s; Aud.ui('tick'); renderShop(); });
  const grid = $('#shopGrid');
  if (shopSec === 'wish') {
    const ids = Object.keys(sh.wish).filter(id => CAT[id]);
    if (!ids.length) grid.innerHTML = `<p class="mute">${tr('shop_wish_empty')}</p>`;
    ids.forEach((id, i) => grid.appendChild(shopCard(CAT[id], offers.find(o => o.id === id), i)));
    return;
  }
  if (shopSec === 'limited') {
    const evs = typeof activeEvents === 'function' ? activeEvents() : [], its = typeof META_ITEMS !== 'undefined' ? META_ITEMS.filter(i => i.ev && evs.some(e => e.id === i.ev)) : [];
    if (!its.length) grid.innerHTML = `<p class="mute">${tr('shop_lim_empty')}</p>`;
    its.forEach((it, i) => { const e = evs.find(x => x.id === it.ev); grid.appendChild(shopCard(it, { id: it.id, exp: 0, evTxt: evName(e) + ' · ' + evLeft(e) }, i)); }); return;
  }
  const list = offers.filter(inSec).sort((a, b) => RI(CAT[b.id].r) - RI(CAT[a.id].r) || CAT[a.id].p - CAT[b.id].p);
  if (!list.length) grid.innerHTML = `<p class="mute">${shopSec === 'coll' ? tr('shop_coll_empty') : tr('eco_none')}</p>`;
  list.forEach((o, i) => grid.appendChild(shopCard(CAT[o.id], o, i)));
}
function shopCard(it, offer, i) {
  const x = ecoX(), wished = !!x.shop.wish[it.id], own = owns(it.id);
  const c = el('div', 'scard r-' + it.r + (it.r === 'collector' ? ' coll' : '') + (own ? ' owned' : '')); c.style.setProperty('--rc', RARITY[it.r]); c.style.setProperty('--i', i || 0);
  c.innerHTML = `<div class="th"></div><button class="heart${wished ? ' on' : ''}" type="button" aria-label="${tr('shop_wish')}" title="${tr('shop_wish')}">${wished ? '♥' : '♡'}</button>
    <div class="nm">${itName(it)}</div><div class="sb">${rarPill(it.r)} <span class="catl">${CAT_ICON[it.cat]} ${catLabel(it.cat)}</span></div>
    ${it.r === 'collector' ? `<div class="rare-note">${tr('shop_rare_note')}</div>` : ''}<div class="exp">${offer ? '⏱ ' + expLabel(offer) : ''}</div>`;
  c.querySelector('.th').appendChild(itemThumb(it, 150));
  { const pv = el('button', 'prev', '🔍'); pv.type = 'button'; pv.title = tr('shop_preview'); pv.onclick = e => { e.stopPropagation(); previewItem(it); }; c.appendChild(pv); }
  if (it.desc) { const ds = el('div', 'idesc', itemDesc(it)); c.insertBefore(ds, c.querySelector('.exp')); }
  c.querySelector('.heart').onclick = e => { e.stopPropagation(); if (x.shop.wish[it.id]) delete x.shop.wish[it.id]; else x.shop.wish[it.id] = 1; ecoSave(); Aud.ui('tick'); if (shopSec === 'wish') renderShop(); else { const h = c.querySelector('.heart'); h.classList.toggle('on'); h.textContent = h.classList.contains('on') ? '♥' : '♡'; } };
  const row = el('div', 'act');
  if (own) { row.innerHTML = `<span class="ok">✓ ${tr('shop_owned')}</span>`; const b = el('button', 'btn', isEquipped(it) ? tr('shop_equipped_b') : tr('shop_equip')); b.type = 'button'; b.onclick = () => { equipItem(it); toastShop(tr('shop_equipped')); renderShop(); }; row.appendChild(b); }
  else if (!offer) row.innerHTML = `<span class="lk">${tr('shop_na')}</span><span class="pr">${priceTxt(it)}</span>`;
  else { const b = el('button', 'btn pri', `${tr('shop_buy')} · ${priceTxt(it)}`); b.type = 'button'; if (eco().bal < it.p) b.classList.add('poor'); b.onclick = () => buyItem(it); row.appendChild(b); }
  c.appendChild(row); return c;
}

// ---- Kaufen + Präsentation -------------------------------------------------------------------------------------------
function buyItem(it) {
  const d = eco(); if (owns(it.id)) return;
  if (it.vip && vipTier() < it.vip) { toastShop(tr('shop_vip_need', { t: vipName(it.vip) }), true); return; }
  if (d.bal < it.p) { toastShop(tr('shop_poor') + ' (' + fmtCoins(it.p - d.bal) + ')', true); return; }
  if (it.p >= 500000 || it.p > d.bal * 0.6) { confirmBuy(it); return; }
  doBuy(it);
}
function confirmBuy(it) {
  const ov = el('div', 'buyov conf'); ov.innerHTML = `<div class="buybox"><h3>${tr('shop_confirm')}</h3><div class="th"></div><b>${itName(it)}</b> ${rarPill(it.r)}<p>${fmtCoins(it.p)}</p><div class="rowbtn"><button class="btn pri" id="cbY" type="button">${tr('shop_buy')}</button><button class="btn" id="cbN" type="button">${tr('btn_back')}</button></div></div>`;
  ov.querySelector('.th').appendChild(itemThumb(it, 160)); document.body.appendChild(ov);
  $('#cbN').onclick = () => ov.remove(); $('#cbY').onclick = () => { ov.remove(); doBuy(it); };
}
function doBuy(it) {
  const d = eco(); d.own[it.id] = 1; ecoAdd(-it.p, 'eco_buy', itName(it)); delete ecoX().shop.wish[it.id]; ecoSave(); refreshBal(); Aud.ui('confirm');
  presentPurchase(it);
}
function presentPurchase(it) {
  const hi = RI(it.r), ov = el('div', 'buyov r-' + it.r); ov.style.setProperty('--rc', RARITY[it.r]);
  ov.innerHTML = `<div class="rays"></div><canvas class="fxcv"></canvas><div class="buybox big"><small>${tr('shop_unlocked')}</small><h2>${itName(it)}</h2>${rarPill(it.r)}
    <div class="stage"><div class="th"></div><canvas class="p3d" width="520" height="340" hidden></canvas></div>
    <div class="rowbtn"><button class="btn pri" id="pbEq" type="button">${tr('shop_equip')}</button><button class="btn" id="pbOk" type="button">${tr('btn_continue')}</button></div></div>`;
  ov.querySelector('.th').appendChild(itemThumb(it, 240)); document.body.appendChild(ov);
  let pv = null; const close = () => { if (pv) { try { pv.dispose(); } catch (e) { /* weg */ } } ov.remove(); if ($('#ecoBody')) renderEco(); };
  $('#pbOk').onclick = close; $('#pbEq').onclick = () => { equipItem(it); toastShop(tr('shop_equipped')); close(); };
  // Konfetti / Funken je nach Seltenheit
  const fx = ov.querySelector('.fxcv'); fx.width = innerWidth; fx.height = innerHeight; const g = fx.getContext('2d'), P = [], n = [0, 0, 0, 40, 110, 220, 380, 300][hi]; const R = Math.random;
  for (let i = 0; i < n; i++) P.push({ x: innerWidth / 2, y: innerHeight * 0.45, vx: (R() - 0.5) * 16, vy: -R() * 16 - 2, c: hi >= 5 ? ['#ffd60a', '#ff4d6d', '#ffffff', '#27f4d2'][i % 4] : RARITY[it.r], s: 3 + R() * 4, a: R() * 6.28 });
  let raf = 0; const tick = () => { if (!fx.isConnected) return; g.clearRect(0, 0, fx.width, fx.height); P.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += 0.35; p.a += 0.2; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); g.restore(); }); raf = requestAnimationFrame(tick); }; if (n) tick();
  // Nahaufnahme in 3D für hochwertige Helme, Lackierungen, Anzüge, Lenkräder (Legendär und höher)
  const kind = { helm: 'helmet', liv: 'car', suit: 'suit', glove: 'glove', wheel: 'wheel', rim: 'rim', visor: 'visor' }[it.cat];
  if (hi >= 4 && kind && has3D()) {
    try {
      const cv = ov.querySelector('.p3d'); cv.hidden = false; ov.querySelector('.th').hidden = true;
      pv = new Showroom(cv, { mode: 'studio' }); pv.start();
      const dsg = it.cat === 'helm' ? helmNorm(it.d) : it.cat === 'liv' ? livNorm(it.d) : it.cat === 'suit' ? suitNorm(it.d) : it.cat === 'glove' ? gloveNorm(it.d) : it.cat === 'wheel' ? wheelNorm(it.d) : it.cat === 'rim' ? rimNorm(it.d) : it.d;
      if (it.cat === 'liv') pv.setLoadout({ team: TEAMS[state.teamIdx], drv: TEAMS[state.teamIdx].drivers[state.drvIdx], liv: dsg }); pv.setHero(kind, dsg);
      pv.present(kind, RARITY[it.r]).catch(() => 0);
    } catch (e) { const cv = ov.querySelector('.p3d'); cv.hidden = true; ov.querySelector('.th').hidden = false; pv = null; }
  }
}

// ---- Konto ------------------------------------------------------------------------------------------------------------
function renderAccount() {
  const body = $('#ecoBody'), d = eco(), s = d.stats;
  const earned = d.hist.filter(h => h.a > 0).reduce((a, h) => a + h.a, 0), spent = -d.hist.filter(h => h.a < 0).reduce((a, h) => a + h.a, 0);
  const rows = d.hist.length ? d.hist.slice(0, 60).map(h => `<tr><td>${new Date(h.t).toLocaleDateString(langInfo().loc)}</td><td>${tr(h.k)}</td><td class="mute">${h.x || ''}</td><td class="${h.a > 0 ? 'pos' : 'neg'}">${h.a > 0 ? '+' : ''}${fmtCoins(h.a)}</td><td>${fmtCoins(h.b)}</td></tr>`).join('') : `<tr><td colspan="5" class="mute">${tr('eco_none')}</td></tr>`;
  body.innerHTML = `<div class="acc"><div class="accsum"><div><small>${tr('eco_balance')}</small><b>${fmtCoins(d.bal)}</b></div><div><small>+</small><b class="pos">${fmtCoins(earned)}</b></div><div><small>−</small><b class="neg">${fmtCoins(spent)}</b></div>
    <div><small>${tr('res_pos')} 1</small><b>${s.wins}</b></div><div><small>Podium</small><b>${s.podiums}</b></div><div><small>Pole</small><b>${s.poles}</b></div></div>
    <p class="mute small">${tr('eco_goal_note')}</p><h3>${tr('eco_history')}</h3><div class="tblwrap"><table class="tbl"><tbody>${rows}</tbody></table></div></div>`;
}
