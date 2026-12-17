// ===== CASE-SYSTEM (Cases öffnen, Inventar, Sammlung, Markt, Case Management im Owner Panel) =====
// Währung: nur Spiel-Coins. Alles läuft lokal im Browser (kein Server): Zufall = Web-Crypto im Browser,
// Ergebnis wird vor der Animation festgelegt und gespeichert. Siehe Hinweis im Case Management.
const CSR_DEF = [
  { id: 'consumer', n: ['Consumer Grade', 'Consumer Grade'], c: '#9aa3b2', p: 50, v: 150 },
  { id: 'industrial', n: ['Industrial Grade', 'Industrial Grade'], c: '#7ec8ff', p: 25, v: 500 },
  { id: 'milspec', n: ['Mil-Spec', 'Mil-Spec'], c: '#4b69ff', p: 15, v: 1500 },
  { id: 'restricted', n: ['Restricted', 'Restricted'], c: '#8847ff', p: 7, v: 6000 },
  { id: 'classified', n: ['Classified', 'Classified'], c: '#e04bd8', p: 2, v: 25000 },
  { id: 'covert', n: ['Covert', 'Covert'], c: '#eb4b4b', p: 0.9, v: 100000 },
  { id: 'extra', n: ['Extraordinary', 'Extraordinary'], c: '#ffd700', p: 0.1, v: 750000 },
];
const CS_CATS = [['liv', '🎨', 'Lackierungen', 'Liveries'], ['car', '🏎', 'F1-Fahrzeuge', 'F1 cars'], ['helm', '🪖', 'Helme', 'Helmets'], ['suit', '🥋', 'Rennanzüge', 'Race suits'], ['glove', '🧤', 'Handschuhe', 'Gloves'], ['rim', '⚙', 'Felgen', 'Rims'], ['logo', '🏷', 'Sponsorenlogos', 'Sponsor logos'], ['decor', '🖼', 'Garagen-Deko', 'Garage decor'], ['sim', '🕹', 'Simracing-Ausrüstung', 'Simracing gear'], ['trophy', '🏆', 'Pokale', 'Trophies'], ['collect', '💎', 'Sammlerstücke', 'Collectibles'], ['anim', '✨', 'Animationen', 'Animations']];
const CS_WEAR = [['FN', 'Factory New', 0.07], ['MW', 'Minimal Wear', 0.15], ['FT', 'Field-Tested', 0.38], ['WW', 'Well-Worn', 0.45], ['BS', 'Battle-Scarred', 1.01]];
const CS_WEARCAT = ['liv', 'car', 'helm', 'suit', 'glove', 'rim'];
const CS_DESIGNS = {
  standard: { n: ['Standard Case', 'Standard Case'], a: '#9aa3b2', b: '#3b4150', ic: '📦', dur: 6, fx: 'none' },
  premium: { n: ['Premium Case', 'Premium Case'], a: '#ffd700', b: '#7a5a00', ic: '💠', dur: 7, fx: 'flash' },
  legendary: { n: ['Legendary Case', 'Legendary Case'], a: '#ff9f1c', b: '#b00020', ic: '👑', dur: 8, fx: 'sparks' },
  racing: { n: ['Racing Case', 'Racing Case'], a: '#e10600', b: '#150000', ic: '🏁', dur: 5.5, fx: 'flash' },
  team: { n: ['Team Case', 'Team Case'], a: '#00c853', b: '#003d1b', ic: '🛠', dur: 6, fx: 'none' },
  season: { n: ['Season Case', 'Season Case'], a: '#4da3ff', b: '#0a2a55', ic: '🌍', dur: 6.5, fx: 'confetti' },
  limited: { n: ['Limited Edition Case', 'Limited Edition Case'], a: '#ff4d6d', b: '#ffd700', ic: '⭐', dur: 8, fx: 'sparks' },
  anniversary: { n: ['Anniversary Case', 'Anniversary Case'], a: '#b66dff', b: '#ffd700', ic: '🎉', dur: 7, fx: 'confetti' },
  mystery: { n: ['Mystery Case', 'Mystery Case'], a: '#6a6f7c', b: '#101216', ic: '❓', dur: 9, fx: 'flash' },
};
const CS_ITEMS0 = [ // cat, id, de, en, rarity, c1, c2, limit
  ['liv', 'l_asph', 'Asphalt-Grau', 'Asphalt Grey', 'consumer', '#8a8f98', '#3a3d42'], ['liv', 'l_beton', 'Beton-Streifen', 'Concrete Stripe', 'consumer', '#9aa0a8', '#55595f'], ['liv', 'l_kies', 'Kies-Staub', 'Gravel Dust', 'consumer', '#b3a58a', '#6b5f4b'],
  ['liv', 'l_blau', 'Blaustahl', 'Blue Steel', 'industrial', '#5a8fc2', '#1d3350'], ['liv', 'l_tunnel', 'Tunnel-Licht', 'Tunnel Light', 'industrial', '#7ec8ff', '#27475f'],
  ['liv', 'l_pazi', 'Pazifik-Welle', 'Pacific Wave', 'milspec', '#2f6bff', '#0a1f5c'], ['liv', 'l_wald', 'Waldlauf', 'Forest Run', 'milspec', '#2e8b57', '#0d2b1a'],
  ['liv', 'l_blitz', 'Violetter Blitz', 'Violet Bolt', 'restricted', '#8847ff', '#220c55'], ['liv', 'l_nacht', 'Nachtfahrt', 'Night Drive', 'restricted', '#3a2a7a', '#0b0820'],
  ['liv', 'l_neon', 'Neon-Pulsar', 'Neon Pulsar', 'classified', '#e04bd8', '#3a0a38'], ['liv', 'l_lava', 'Lava-Strom', 'Lava Flow', 'covert', '#ff3b2f', '#3a0a05'], ['liv', 'l_gold', 'Goldrausch', 'Gold Rush', 'extra', '#ffd700', '#6b4a00', 100],
  ['car', 'c_stadt', 'Stadtflitzer-Replik', 'City Dasher Replica', 'milspec', '#4b69ff', '#101a40'], ['car', 'c_alpha', 'Prototyp Alpha', 'Prototype Alpha', 'covert', '#eb4b4b', '#2a0808'], ['car', 'c_silber', 'Silberpfeil Vision', 'Silver Arrow Vision', 'extra', '#e6e9ef', '#7a8190', 25],
  ['helm', 'h_karo', 'Karo-Helm', 'Checker Helmet', 'consumer', '#f2f2f2', '#111111'], ['helm', 'h_strei', 'Streifen-Helm', 'Stripe Helmet', 'industrial', '#f2f2f2', '#2a7fff'], ['helm', 'h_funk', 'Funken-Helm', 'Spark Helmet', 'milspec', '#ffb703', '#8a2a00'], ['helm', 'h_komet', 'Kometen-Helm', 'Comet Helmet', 'restricted', '#7a5cff', '#12082a'], ['helm', 'h_eis', 'Eisdrachen-Helm', 'Ice Dragon Helmet', 'classified', '#aee8ff', '#134a63'], ['helm', 'h_sonne', 'Sonnenkönig-Helm', 'Sun King Helmet', 'covert', '#ffcf3d', '#b3200a'], ['helm', 'h_champ', 'Goldener Champion-Helm', 'Golden Champion Helmet', 'extra', '#ffd700', '#5a3d00', 50],
  ['suit', 's_werk', 'Werkstatt-Overall', 'Workshop Overall', 'consumer', '#5a6372', '#222831'], ['suit', 's_boxen', 'Boxen-Overall', 'Pit Overall', 'industrial', '#e8eef7', '#4da3ff'], ['suit', 's_nova', 'Rennanzug Nova', 'Race Suit Nova', 'milspec', '#2f6bff', '#0a1f5c'], ['suit', 's_orbit', 'Rennanzug Orbit', 'Race Suit Orbit', 'restricted', '#8847ff', '#220c55'], ['suit', 's_phoenix', 'Rennanzug Phoenix', 'Race Suit Phoenix', 'classified', '#ff7a1a', '#5a1500'], ['suit', 's_platin', 'Platin-Anzug', 'Platinum Suit', 'extra', '#e5e4e2', '#5b5f66', 30],
  ['glove', 'g_grip', 'Grip-Handschuhe', 'Grip Gloves', 'consumer', '#3b3f47', '#111'], ['glove', 'g_carb', 'Carbon-Handschuhe', 'Carbon Gloves', 'milspec', '#222', '#555'], ['glove', 'g_neon', 'Neon-Handschuhe', 'Neon Gloves', 'restricted', '#3dff9a', '#073a22'],
  ['rim', 'r_stahl', 'Stahl-Felgen', 'Steel Rims', 'consumer', '#aab0ba', '#3d4350'], ['rim', 'r_speed', 'Speed-Felgen', 'Speed Rims', 'industrial', '#7ec8ff', '#1d3350'], ['rim', 'r_turb', 'Turbine-Felgen', 'Turbine Rims', 'milspec', '#4b69ff', '#0a1f5c'], ['rim', 'r_chrom', 'Chrom-Felgen', 'Chrome Rims', 'restricted', '#e6ecf5', '#6b7585'], ['rim', 'r_gold', 'Gold-Felgen', 'Gold Rims', 'classified', '#ffd24a', '#6b4a00'],
  ['logo', 'x_fix', 'Sponsor Fritten-Fix', 'Sponsor Fries-Fix', 'consumer', '#ffb703', '#8a2a00'], ['logo', 'x_turbo', 'Sponsor Turbo-Tank', 'Sponsor Turbo-Tank', 'industrial', '#4da3ff', '#0a2a55'], ['logo', 'x_blitz', 'Sponsor Blitz-Bank', 'Sponsor Bolt Bank', 'milspec', '#ffd60a', '#1a1a1a'], ['logo', 'x_aurum', 'Sponsor Aurum', 'Sponsor Aurum', 'restricted', '#ffd700', '#3a2a00'],
  ['decor', 'd_reifen', 'Reifenstapel', 'Tyre Stack', 'consumer', '#333', '#111'], ['decor', 'd_werk', 'Werkzeugwagen', 'Tool Cart', 'industrial', '#e10600', '#3a0000'], ['decor', 'd_schild', 'Neon-Schild', 'Neon Sign', 'milspec', '#e04bd8', '#2a0a28'], ['decor', 'd_regal', 'Podest-Regal', 'Podium Shelf', 'restricted', '#b0b6c3', '#3d4350'], ['decor', 'd_kranz', 'Siegerkranz-Wand', 'Winners Wreath Wall', 'classified', '#2fcf5a', '#07290f'],
  ['sim', 'm_lenk', 'Lenkrad-Basic', 'Basic Wheel', 'industrial', '#9aa3b2', '#2a2e36'], ['sim', 'm_pedal', 'Pedalset Pro', 'Pedal Set Pro', 'milspec', '#e10600', '#2a0000'], ['sim', 'm_mon', 'Dreifach-Monitor', 'Triple Monitor', 'restricted', '#4da3ff', '#071a33'], ['sim', 'm_sitz', 'Rennsitz Carbon', 'Carbon Race Seat', 'classified', '#444', '#0c0c0c'],
  ['trophy', 't_bronze', 'Bronze-Pokal', 'Bronze Trophy', 'industrial', '#cd7f32', '#4a2a0a'], ['trophy', 't_silber', 'Silber-Pokal', 'Silver Trophy', 'milspec', '#d7dbe2', '#555b66'], ['trophy', 't_gold', 'Gold-Pokal', 'Gold Trophy', 'restricted', '#ffd700', '#6b4a00'], ['trophy', 't_kristall', 'Kristall-Pokal', 'Crystal Trophy', 'covert', '#bfefff', '#2a6f8a'],
  ['collect', 'k_chip', 'Sammler-Chip', 'Collector Chip', 'restricted', '#7ec8ff', '#0a2a55', 500], ['collect', 'k_muenze', 'Meisterschaftsmünze', 'Championship Coin', 'classified', '#ffd24a', '#5a3d00', 200], ['collect', 'k_stern', 'Jubiläumsstern', 'Anniversary Star', 'extra', '#fff3a0', '#8a6a00', 50],
  ['anim', 'a_qualm', 'Reifenqualm-Start', 'Tyre Smoke Start', 'milspec', '#cfd3dc', '#3a3f4a'], ['anim', 'a_funk', 'Funken-Einfahrt', 'Sparks Entrance', 'restricted', '#ffb703', '#5a2a00'], ['anim', 'a_gold', 'Goldregen-Podium', 'Golden Rain Podium', 'covert', '#ffd700', '#5a3d00'],
];
const CS = { ui: null, tab: 'cases', busy: false, filt: { rar: '', cat: '', sort: 'new', q: '' }, mkt: 'buy' };
const csT = (a, i) => (Array.isArray(a) ? (typeof LANG !== 'undefined' && LANG === 'en' ? a[1] : a[0]) : a);
const csE = x => String(x == null ? '' : x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const csFmt = n => Math.round(n).toLocaleString('de-DE');
const csPct = n => (Math.round(n * 1000) / 1000).toLocaleString('de-DE', { maximumFractionDigits: 3 }) + ' %';

// ---- Daten (Owner-Konfiguration) ----
function csDefCases() {
  const by = r => CS_ITEMS0.filter(x => x[4] === r).map(x => x[1]);
  const mk = (id, n, d, design, price, key, cats) => { const it = CS_ITEMS0.filter(x => !cats || cats.includes(x[0])).map(x => x[1]); return { id, n, d, design, price, key, from: '', to: '', ev: '', st: 'pub', items: it.map(i => ({ i, w: 0 })) }; };
  const cs = [
    mk('c_std', 'Standard Case', 'Ein bunter Mix aus Lackierungen, Helmen und Zubehör.', 'standard', 2500, 750, ['liv', 'helm', 'glove', 'rim', 'logo']),
    mk('c_race', 'Racing Case', 'Rennanzüge, Helme und Handschuhe für echte Fahrer.', 'racing', 3500, 1000, ['helm', 'suit', 'glove', 'rim']),
    mk('c_team', 'Team Case', 'Garagen-Deko, Sponsoren und Simracing-Ausrüstung.', 'team', 3500, 1000, ['decor', 'sim', 'logo', 'trophy']),
    mk('c_prem', 'Premium Case', 'Seltene Fahrzeuge und Lackierungen.', 'premium', 7500, 2500, ['liv', 'car', 'trophy', 'anim']),
    mk('c_leg', 'Legendary Case', 'Alles – inklusive der extrem seltenen Sammlerstücke.', 'legendary', 15000, 5000, null),
  ];
  cs.forEach(c => csAuto(c, CSR_DEF, CS_ITEMS0.map(x => ({ id: x[1], r: x[4] }))));
  return cs;
}
let _csRaw = null, _csObj = null, _csIdx = null;
function csD() {
  const raw = store.get('cs.d', 'null'); if (_csObj && raw === _csRaw) return _csObj;
  let d = admGet('cs.d', null);
  if (!d || !d.cases) { d = { v: 1, rars: JSON.parse(JSON.stringify(CSR_DEF)), items: [], cases: csDefCases(), opens: {}, rc: {}, log: [] }; admSet('cs.d', d); }
  _csRaw = store.get('cs.d', 'null'); _csObj = d; _csIdx = null; return d;
}
const csSave = () => admSet('cs.d', CS.d || csD());
function csRars() { return csD().rars; }
function csRar(id) { return csRars().find(r => r.id === id) || csRars()[0]; }
function csItems() { return CS_ITEMS0.map(x => ({ id: x[1], cat: x[0], n: [x[2], x[3]], r: x[4], c1: x[5], c2: x[6], lim: x[7] || 0 })).filter(it => !(csD().hid || []).includes(it.id)).concat(csD().items); }
function csItem(id) { const d = csD(); if (!_csIdx) { _csIdx = {}; for (const it of csItems()) _csIdx[it.id] = it; } return _csIdx[id]; }
function csAuto(cs, rars, items) { // Gewichte aus den Seltenheits-Chancen verteilen: Seltenheits-% / Anzahl Items dieser Stufe
  const lst = cs.items.map(x => items.find(i => i.id === x.i)).filter(Boolean), tier = {};
  lst.forEach(i => { tier[i.r] = (tier[i.r] || 0) + 1; }); const act = rars.filter(r => tier[r.id]), sum = act.reduce((a, r) => a + r.p, 0) || 1;
  cs.items.forEach(x => { const it = items.find(i => i.id === x.i); if (!it) { x.w = 0; return; } const r = rars.find(q => q.id === it.r); x.w = (r ? r.p : 1) / sum * 100 / tier[it.r]; });
}
function csProbs(cs, extraGone) { // tatsächliche Gewinnwahrscheinlichkeiten (normalisiert auf 100 %)
  const rows = cs.items.map(x => ({ x, it: csItem(x.i) })).filter(r => r.it && !(extraGone && extraGone[r.it.id]) && r.x.w > 0 && !csSoldOut(r.it));
  const tot = rows.reduce((a, r) => a + r.x.w, 0); return { rows: rows.map(r => ({ it: r.it, w: r.x.w, p: tot ? r.x.w / tot * 100 : 0 })), tot };
}
function csSoldOut(it) { return it.lim > 0 && ((csD().ser || {})[it.id] || 0) >= it.lim; }
function csRnd() { const a = new Uint32Array(2); crypto.getRandomValues(a); return (a[0] * 2097152 + (a[1] >>> 11)) / 9007199254740992; }
function csWear(f) { return CS_WEAR.find(w => f < w[2]) || CS_WEAR[4]; }
function csDraw(cs, test) { // legt das Ergebnis EINMAL fest (nur hier wird gewürfelt)
  let P; if (test && test.cache && test.cache.k === Object.keys(test.gone || {}).length) P = test.cache.P; else { P = csProbs(cs, test && test.gone); if (test) test.cache = { k: Object.keys(test.gone || {}).length, P }; } if (!P.rows.length) throw new Error(MZ('Der Case enthält keine ziehbaren Items.', 'The case has no drawable items.'));
  let r = csRnd() * P.tot, pick = P.rows[P.rows.length - 1];
  for (const row of P.rows) { if (r < row.w) { pick = row; break; } r -= row.w; }
  const it = pick.it, out = { i: it.id, w: CS_WEARCAT.includes(it.cat) ? csRnd() : null, st: CS_WEARCAT.includes(it.cat) && csRnd() < 0.1 ? 0 : null, num: 0 };
  if (it.lim > 0) { if (test) { test.gone = test.gone || {}; test.ser = test.ser || {}; test.ser[it.id] = (test.ser[it.id] || 0) + 1; out.num = test.ser[it.id]; } else { const d = csD(); d.ser = d.ser || {}; d.ser[it.id] = (d.ser[it.id] || 0) + 1; out.num = d.ser[it.id]; } }
  return out;
}
// ---- Spieler-Inventar ----
function csInv() { let v = null; try { v = JSON.parse(store.get('cs.inv', 'null')); } catch (e) { v = null; } if (!v || !v.items) v = { items: [], cases: {}, fav: {}, eq: {}, hist: [], mkt: { list: [], sales: [], buys: [], bought: {} }, opens: 0, spent: 0, seen: {} }; v.mkt = v.mkt || { list: [], sales: [], buys: [], bought: {} }; return v; }
const csInvSave = v => store.set('cs.inv', JSON.stringify(v));
const csUid = () => 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
function csVal(it, wear) { const r = csRar(it.r), base = r.v || 150; const k = wear == null ? 1 : 1.25 - wear * 0.5; return Math.max(10, Math.round(base * k)); }
function csCaseOpen(cs) { // verfügbar? (Status + Zeitraum)
  if (cs.st !== 'pub') return false; const n = Date.now(); if (cs.from && n < new Date(cs.from).getTime()) return false; if (cs.to && n > new Date(cs.to).getTime() + 86400000 - 1) return false; return true;
}
// ---- Illustration (SVG, eigene Zeichnungen) ----
function csArt(it, big) {
  const r = csRar(it.r), c1 = it.c1 || '#888', c2 = it.c2 || '#222', id = 'g' + Math.random().toString(36).slice(2, 7), ic = (CS_CATS.find(c => c[0] === it.cat) || [])[1] || '❓';
  let body = '';
  if (it.cat === 'liv' || it.cat === 'car') body = `<path d="M12 64 L30 64 L38 52 L64 50 L72 40 L112 40 L116 52 L150 54 L150 64 L146 70 L16 70 Z" fill="${c1}"/><path d="M40 52 L66 50 L74 41 L108 41 L112 52 Z" fill="${c2}" opacity=".75"/><rect x="6" y="46" width="22" height="6" fill="${c2}"/><rect x="140" y="50" width="14" height="5" fill="${c2}"/><circle cx="40" cy="70" r="11" fill="#111"/><circle cx="124" cy="70" r="11" fill="#111"/><circle cx="40" cy="70" r="5" fill="${c1}"/><circle cx="124" cy="70" r="5" fill="${c1}"/>`;
  else if (it.cat === 'helm') body = `<path d="M44 74 Q44 28 82 26 Q120 28 120 70 L116 78 L50 78 Z" fill="${c1}"/><path d="M60 50 Q82 44 116 52 L116 66 Q84 62 60 66 Z" fill="#111"/><path d="M48 64 Q60 40 84 30" stroke="${c2}" stroke-width="7" fill="none"/>`;
  else body = `<text x="80" y="74" font-size="46" text-anchor="middle" fill="${c1}" style="filter:drop-shadow(0 2px 4px #000a)">${ic}</text>`;
  return `<svg viewBox="0 0 160 90" class="cs-art${big ? ' big' : ''}"><defs><radialGradient id="${id}" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="${r.c}" stop-opacity=".55"/><stop offset="1" stop-color="${c2}" stop-opacity=".35"/></radialGradient></defs><rect width="160" height="90" rx="8" fill="url(#${id})"/>${body}</svg>`;
}
function csCaseArt(cs) { const d = CS_DESIGNS[cs.design] || CS_DESIGNS.standard; return `<div class="cs-crate" style="--a:${d.a};--b:${d.b}"><i>${d.ic}</i><b>${csE(cs.n)}</b><small>${csE(csT(d.n))}</small></div>`; }

// ---- Überlagerung ----
function csOpenUI(tab) {
  if (CS.ui) { CS.ui.remove(); }
  CS.d = csD(); CS.tab = tab || CS.tab || 'cases'; const o = el('div', 'ov cs-ov'); o.style.zIndex = 450; CS.ui = o; document.body.appendChild(o); csRender(); csMktTick();
  window.addEventListener('keydown', csKey);
}
function csClose() { if (CS.busy) return; window.removeEventListener('keydown', csKey); if (CS.ui) CS.ui.remove(); CS.ui = null; if (typeof renderMain === 'function') try { renderMain(); } catch (e) { /* */ } }
function csKey(e) { if (e.key === 'Escape' && CS.ui && !CS.busy && !CS.reveal) csClose(); }
function csRender() {
  const o = CS.ui; if (!o) return; const inv = csInv(), tabs = [['cases', '🎁', MZ('Cases', 'Cases')], ['inv', '🎒', MZ('Inventar', 'Inventory')], ['coll', '🏆', MZ('Sammlung', 'Collection')], ['mkt', '🔄', MZ('Marktplatz', 'Market')], ['hist', '📜', MZ('Verlauf & Statistik', 'History & stats')]];
  o.innerHTML = `<div class="cs-box"><header><h2>🎁 ${MZ('CASE-SYSTEM', 'CASE SYSTEM')}</h2><div class="cs-bal">🪙 <b id="csBal">${csFmt(eco().bal)}</b> Coins</div><button class="btn" id="csX" type="button">✕ ${MZ('Schließen', 'Close')}</button></header>
  <nav>${tabs.map(t => `<button class="pill${CS.tab === t[0] ? ' on' : ''}" data-t="${t[0]}" type="button">${t[1]} ${t[2]}</button>`).join('')}</nav><div class="cs-body" id="csBody"></div></div>`;
  $('#csX', o).onclick = csClose; $$cs('nav .pill', o).forEach(b => b.onclick = () => { CS.tab = b.dataset.t; csRender(); });
  const b = $('#csBody', o); ({ cases: csTabCases, inv: csTabInv, coll: csTabColl, mkt: csTabMkt, hist: csTabHist })[CS.tab](b, inv);
}
const $$cs = (s, r) => [...(r || document).querySelectorAll(s)];
const csBal = () => { const e = $('#csBal'); if (e) e.textContent = csFmt(eco().bal); };
function csProbTable(cs) {
  const P = csProbs(cs), by = {}; P.rows.forEach(r => { by[r.it.r] = (by[r.it.r] || 0) + r.p; });
  return `<table class="cs-tbl"><tr><th>${MZ('Seltenheit', 'Rarity')}</th><th>${MZ('Chance', 'Chance')}</th></tr>${csRars().filter(r => by[r.id]).map(r => `<tr><td><span class="cs-dot" style="background:${r.c}"></span>${csE(csT(r.n))}</td><td>${csPct(by[r.id])}</td></tr>`).join('')}</table>`;
}
function csTabCases(b, inv) {
  const cs = CS.d.cases.filter(c => c.st === 'pub' && csCaseOpen(c));
  b.innerHTML = `<p class="cs-note">${MZ('Alle Gewinnchancen stehen vor dem Öffnen offen. Es wird nur mit Spiel-Coins bezahlt – keine Echtgeld-Käufe.', 'All odds are shown before opening. Only in-game coins are used – no real-money purchases.')}</p><div class="cs-grid">${cs.map(c => { const n = inv.cases[c.id] || 0; return `<div class="cs-card" data-id="${c.id}">${csCaseArt(c)}<p>${csE(c.d || '')}</p>${c.ev ? `<span class="cs-ev">🎉 ${csE(c.ev)}${c.to ? ' · ' + MZ('bis ', 'until ') + csE(c.to) : ''}</span>` : ''}<div class="cs-pr">${MZ('Preis', 'Price')}: <b>${csFmt(c.price)}</b> · ${MZ('Öffnen', 'Open')}: <b>${csFmt(c.key)}</b> 🪙</div><div class="cs-row"><button class="btn" data-a="buy" type="button">🛒 ${MZ('Kaufen', 'Buy')}</button><button class="btn pri" data-a="open" type="button">🎁 ${MZ('Öffnen', 'Open')} ${n ? '(' + n + ')' : ''}</button><button class="btn" data-a="odds" type="button">📊 ${MZ('Chancen', 'Odds')}</button></div></div>`; }).join('') || `<p>${MZ('Aktuell sind keine Cases verfügbar.', 'No cases available right now.')}</p>`}</div>`;
  $$cs('.cs-card', b).forEach(card => { const c = CS.d.cases.find(x => x.id === card.dataset.id);
    $('[data-a=buy]', card).onclick = () => csBuyCase(c); $('[data-a=open]', card).onclick = () => csTryOpen(c); $('[data-a=odds]', card).onclick = () => csOdds(c); });
}
function csBuyCase(c) { if (CS.busy) return; if (eco().bal < c.price) return csToast(MZ('Nicht genug Coins.', 'Not enough coins.')); ecoAdd(-c.price, 'cs_buy', c.n); const inv = csInv(); inv.cases[c.id] = (inv.cases[c.id] || 0) + 1; inv.spent += c.price; csInvSave(inv); csToast(MZ('Case gekauft: ', 'Case bought: ') + c.n); Aud.ui && Aud.ui('confirm'); csRender(); }
function csTryOpen(c) {
  if (CS.busy) return; const inv = csInv(); if (!csCaseOpen(c)) return csToast(MZ('Dieser Case ist gerade nicht verfügbar.', 'This case is not available right now.'));
  if (!(inv.cases[c.id] > 0)) { if (eco().bal < c.price + c.key) return csToast(MZ('Nicht genug Coins für Case + Öffnen.', 'Not enough coins for case + opening.')); } else if (eco().bal < c.key) return csToast(MZ('Nicht genug Coins zum Öffnen.', 'Not enough coins to open.'));
  csConfirmOdds(c, () => csDoOpen(c));
}
function csConfirmOdds(c, go) {
  const ov = el('div', 'ov cs-sub'); ov.style.zIndex = 470; const own = (csInv().cases[c.id] || 0) > 0, cost = (own ? 0 : c.price) + c.key;
  ov.innerHTML = `<div class="cs-box sm"><h3>${csE(c.n)}</h3><p>${MZ('Kosten', 'Cost')}: <b>${csFmt(cost)} 🪙</b> ${own ? '(' + MZ('Case im Inventar', 'case in inventory') + ')' : ''}</p>${csProbTable(c)}<div class="cs-row"><button class="btn pri" id="csGo" type="button">🎁 ${MZ('Jetzt öffnen', 'Open now')}</button><button class="btn" id="csNo" type="button">${MZ('Abbrechen', 'Cancel')}</button></div></div>`;
  document.body.appendChild(ov); $('#csNo', ov).onclick = () => ov.remove(); $('#csGo', ov).onclick = () => { ov.remove(); go(); };
}
function csOdds(c) {
  const ov = el('div', 'ov cs-sub'); ov.style.zIndex = 470; const P = csProbs(c);
  ov.innerHTML = `<div class="cs-box sm"><h3>📊 ${csE(c.n)} – ${MZ('Gewinnchancen', 'Odds')}</h3>${csProbTable(c)}<div class="cs-list">${P.rows.sort((a, b) => b.p - a.p).map(r => `<div><span class="cs-dot" style="background:${csRar(r.it.r).c}"></span>${csE(csT(r.it.n))}${r.it.lim ? ' <small>(' + MZ('limitiert ', 'limited ') + r.it.lim + ')</small>' : ''}<b>${csPct(r.p)}</b></div>`).join('')}</div><p class="cs-note">${MZ('Summe: 100 %. Zustand (Wear) wird je Item zufällig 0–1 gezogen: FN 7 %, MW 8 %, FT 23 %, WW 7 %, BS 55 %. 10 % der Lackierungen/Helme/Anzüge/Handschuhe/Felgen sind Stat-Zähler-Varianten.', 'Sum: 100%. Wear is drawn 0–1 per item: FN 7%, MW 8%, FT 23%, WW 7%, BS 55%. 10% of liveries/helmets/suits/gloves/rims are stat-counter variants.')}</p><button class="btn" id="csOk" type="button">OK</button></div>`;
  document.body.appendChild(ov); $('#csOk', ov).onclick = () => ov.remove();
}
function csToast(t) { const e = el('div', 'stoast', t); e.style.zIndex = 700; document.body.appendChild(e); setTimeout(() => e.remove(), 2200); }

// ---- Öffnen: Ergebnis zuerst bestimmen & speichern, dann Animation ----
function csDoOpen(c, test) {
  if (CS.busy) return; CS.busy = true; let res, inv = null;
  try {
    if (!test) { inv = csInv(); const own = inv.cases[c.id] > 0, cost = (own ? 0 : c.price) + c.key; if (eco().bal < cost) { CS.busy = false; return csToast(MZ('Nicht genug Coins.', 'Not enough coins.')); }
      res = csDraw(c); if (own) inv.cases[c.id]--; else inv.spent += c.price; if (cost) ecoAdd(-cost, 'cs_open', c.n); inv.spent += c.key; const uid = csUid(); inv.items.push({ u: uid, i: res.i, w: res.w, st: res.st, num: res.num, t: Date.now() }); inv.opens++; inv.seen[res.i] = 1; inv.hist.unshift({ t: Date.now(), c: c.id, cn: c.n, i: res.i, u: uid, w: res.w, cost }); if (inv.hist.length > 300) inv.hist.length = 300;
      const d = csD(); d.opens[c.id] = (d.opens[c.id] || 0) + 1; const it = csItem(res.i); d.rc[it.r] = (d.rc[it.r] || 0) + 1; csSave(); csInvSave(inv); res.u = uid; try { s2Fire('case_open', {}); if (csRars().findIndex(r => r.id === it.r) >= 4) s2Fire('case_rare', {}); } catch (e) { /* */ } }
    else res = csDraw(c, test);
  } catch (e) { CS.busy = false; return csToast(e.message); }
  csRoulette(c, res, test);
}
function csRoulette(c, res, test) {
  const des = CS_DESIGNS[c.design] || CS_DESIGNS.standard, P = csProbs(c).rows, win = csItem(res.i), N = 64, WI = 54, CW = 140;
  const pool = P.length ? P : [{ it: win, p: 1 }], pickRand = () => { let r = Math.random() * 100, a = pool[0].it; for (const x of pool) { if (r < x.p) { a = x.it; break; } r -= x.p; } return a; };
  const cards = Array.from({ length: N }, (_, k) => k === WI ? win : pickRand());
  const ov = el('div', 'ov cs-roul'); ov.style.zIndex = 480; ov.style.setProperty('--a', des.a); ov.style.setProperty('--b', des.b);
  ov.innerHTML = `<div class="cs-box wide"><h3>${csE(c.n)}${test ? ' <span class="cs-test">TEST</span>' : ''}</h3><div class="cs-win"><div class="cs-mark"></div><div class="cs-strip" id="csStrip">${cards.map(it => `<div class="cs-rc" style="--rc:${csRar(it.r).c}">${csArt(it)}<span>${csE(csT(it.n))}</span></div>`).join('')}</div></div><div class="cs-row"><button class="btn" id="csSkip" type="button">⏭ ${MZ('Überspringen', 'Skip')}</button></div></div>`;
  document.body.appendChild(ov); const strip = $('#csStrip', ov), win0 = $('.cs-win', ov), jit = (Math.random() - 0.5) * (CW - 30);
  const finalX = -(WI * CW + CW / 2 + jit) + win0.clientWidth / 2; let done = false, last = -1, raf;
  const finish = () => { if (done) return; done = true; cancelAnimationFrame(raf); strip.style.transition = 'none'; strip.style.transform = `translateX(${finalX}px)`; setTimeout(() => { ov.remove(); csReveal(res, win, test, c); }, 350); };
  requestAnimationFrame(() => { strip.style.transition = `transform ${des.dur}s cubic-bezier(.08,.62,.1,1)`; strip.style.transform = `translateX(${finalX}px)`; });
  const tick = () => { if (done) return; const m = new DOMMatrix(getComputedStyle(strip).transform), idx = Math.floor((win0.clientWidth / 2 - m.m41) / CW); if (idx !== last) { last = idx; Aud.beep && Aud.beep(500 + (idx % 5) * 40, 0.03); } raf = requestAnimationFrame(tick); }; tick();
  strip.addEventListener('transitionend', finish); $('#csSkip', ov).onclick = finish; setTimeout(finish, des.dur * 1000 + 1500);
}
function csReveal(res, it, test, c) {
  const r = csRar(it.r), w = res.w == null ? null : csWear(res.w), ov = el('div', 'ov cs-rev'); ov.style.zIndex = 490; ov.style.setProperty('--rc', r.c); CS.reveal = true;
  const hi = csRars().indexOf(r) >= 4; try { Aud.sfx(hi ? 'cheer' : 'lightsout'); } catch (e) { /* */ } try { Aud.ui('confirm'); } catch (e) { /* */ }
  ov.innerHTML = `<div class="cs-rays"></div><div class="cs-box sm win"><div class="cs-tilt" id="csTilt">${csArt(it, true)}</div><h2 style="color:${r.c}">${csE(csT(it.n))}</h2><p><span class="cs-dot" style="background:${r.c}"></span>${csE(csT(r.n))} · ${csE(csT((CS_CATS.find(x => x[0] === it.cat) || [0, 0, it.cat, it.cat]).slice(2)))}</p>${w ? `<p>${w[1]} · ${res.w.toFixed(4)}</p>` : ''}${res.st != null ? `<p>📈 ${MZ('Stat-Zähler-Variante', 'Stat-counter variant')}</p>` : ''}${res.num ? `<p>🔢 ${MZ('Nummeriert', 'Numbered')} #${res.num}/${it.lim}</p>` : ''}${test ? `<p class="cs-test">${MZ('Testöffnung – verändert nichts', 'Test opening – changes nothing')}</p>` : `<p>${MZ('Zum Inventar hinzugefügt.', 'Added to your inventory.')}</p>`}<div class="cs-row">${test ? '' : `<button class="btn pri" id="csEq" type="button">${MZ('Ausrüsten', 'Equip')}</button><button class="btn" id="csSell" type="button">💰 ${MZ('Verkaufen', 'Sell')} (${csFmt(csVal(it, res.w))})</button>`}<button class="btn" id="csAgain" type="button">${test ? 'OK' : MZ('Weiter', 'Continue')}</button></div></div>`;
  document.body.appendChild(ov);
  const tl = $('#csTilt', ov); ov.onpointermove = e => { const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5; tl.style.transform = `perspective(600px) rotateY(${x * 40}deg) rotateX(${-y * 30}deg)`; };
  const end = () => { ov.remove(); CS.reveal = false; CS.busy = false; if (CS.ui) csRender(); }; $('#csAgain', ov).onclick = end;
  if (!test) { $('#csEq', ov).onclick = () => { csEquip(res.u); csToast(MZ('Ausgerüstet.', 'Equipped.')); end(); }; $('#csSell', ov).onclick = () => { csSell(res.u); end(); }; }
}
function csSell(u) { const inv = csInv(), k = inv.items.findIndex(x => x.u === u); if (k < 0) return; const x = inv.items[k], it = csItem(x.i), v = csVal(it, x.w); inv.items.splice(k, 1); Object.keys(inv.eq).forEach(c => { if (inv.eq[c] === u) delete inv.eq[c]; }); delete inv.fav[u]; csInvSave(inv); ecoAdd(v, 'cs_sell', csT(it.n)); csToast('+' + csFmt(v) + ' 🪙'); }
function csEquip(u) { // Lackierung/Helm wirken im Rennen (verbunden mit Garage/Editor); andere Kategorien werden gemerkt.
  const inv = csInv(), x = inv.items.find(y => y.u === u); if (!x) return; const it = csItem(x.i); inv.eq[it.cat] = u; csInvSave(inv);
  const d = eco(); if (it.cat === 'liv') { d.liv = Object.assign(d.liv || {}, { on: true, main: it.c1, sec: it.c2, acc: '#ffffff', pat: ['stripe', 'dual', 'chevron', 'diag', 'fade'][it.id.length % 5] }); ecoSave(); } else if (it.cat === 'helm') { d.helm = Object.assign(d.helm || {}, { on: true, main: it.c1, acc: it.c2, pat: ['stripe', 'bolt', 'wave', 'stars', 'diag'][it.id.length % 5], visor: '#111111' }); ecoSave(); }
}
// ---- Inventar ----
function csTabInv(b, inv) {
  const F = CS.filt, rars = csRars(); let list = inv.items.map(x => ({ x, it: csItem(x.i) })).filter(r => r.it);
  if (F.rar) list = list.filter(r => r.it.r === F.rar); if (F.cat) list = list.filter(r => r.it.cat === F.cat); if (F.q) list = list.filter(r => csT(r.it.n).toLowerCase().includes(F.q.toLowerCase()));
  const ri = id => rars.findIndex(r => r.id === id); list.sort((a, b) => F.sort === 'rar' ? ri(b.it.r) - ri(a.it.r) : F.sort === 'val' ? csVal(b.it, b.x.w) - csVal(a.it, a.x.w) : F.sort === 'name' ? csT(a.it.n).localeCompare(csT(b.it.n)) : b.x.t - a.x.t);
  b.innerHTML = `<div class="cs-filters"><input id="csQ" placeholder="🔎 ${MZ('Suchen', 'Search')}" value="${csE(F.q)}"><select id="csR"><option value="">${MZ('Alle Seltenheiten', 'All rarities')}</option>${rars.map(r => `<option value="${r.id}" ${F.rar === r.id ? 'selected' : ''}>${csE(csT(r.n))}</option>`).join('')}</select><select id="csC"><option value="">${MZ('Alle Kategorien', 'All categories')}</option>${CS_CATS.map(c => `<option value="${c[0]}" ${F.cat === c[0] ? 'selected' : ''}>${c[1]} ${csT([c[2], c[3]])}</option>`).join('')}</select><select id="csS">${[['new', MZ('Neueste', 'Newest')], ['rar', MZ('Seltenheit', 'Rarity')], ['val', MZ('Wert', 'Value')], ['name', 'Name']].map(s => `<option value="${s[0]}" ${F.sort === s[0] ? 'selected' : ''}>${s[1]}</option>`).join('')}</select></div>
  <p class="cs-note">${inv.items.length} Items · ${Object.values(inv.cases).reduce((a, n) => a + n, 0)} Cases</p><div class="cs-grid sm">${list.map(({ x, it }) => `<div class="cs-item" data-u="${x.u}" style="--rc:${csRar(it.r).c}">${csArt(it)}<b>${inv.fav[x.u] ? '★ ' : ''}${csE(csT(it.n))}</b><small>${x.w != null ? csWear(x.w)[0] + ' ' : ''}${x.st != null ? '📈' + x.st + ' ' : ''}${x.num ? '#' + x.num : ''}${Object.values(inv.eq).includes(x.u) ? ' ✔' : ''}</small></div>`).join('') || `<p>${MZ('Noch keine Items – öffne einen Case!', 'No items yet – open a case!')}</p>`}</div>`;
  const re = () => csRender(); $('#csQ', b).onchange = e => { F.q = e.target.value; re(); }; $('#csR', b).onchange = e => { F.rar = e.target.value; re(); }; $('#csC', b).onchange = e => { F.cat = e.target.value; re(); }; $('#csS', b).onchange = e => { F.sort = e.target.value; re(); };
  $$cs('.cs-item', b).forEach(d => d.onclick = () => csItemDetail(d.dataset.u));
}
function csItemDetail(u) {
  const inv = csInv(), x = inv.items.find(y => y.u === u); if (!x) return; const it = csItem(x.i), r = csRar(it.r), w = x.w == null ? null : csWear(x.w), ov = el('div', 'ov cs-sub'); ov.style.zIndex = 470; ov.style.setProperty('--rc', r.c);
  ov.innerHTML = `<div class="cs-box sm win"><div class="cs-tilt" id="csTilt2">${csArt(it, true)}</div><h2 style="color:${r.c}">${csE(csT(it.n))}</h2><p><span class="cs-dot" style="background:${r.c}"></span>${csE(csT(r.n))}</p>${w ? `<p>${w[1]} (${x.w.toFixed(4)})</p>` : ''}${x.st != null ? `<p>📈 ${MZ('Stat-Zähler', 'Stat counter')}: <b>${x.st}</b> ${MZ('Rennen', 'races')}</p>` : ''}${x.num ? `<p>🔢 #${x.num}/${it.lim}</p>` : ''}<p>${MZ('Wert', 'Value')}: ${csFmt(csVal(it, x.w))} 🪙 · ${MZ('Erhalten', 'Obtained')}: ${new Date(x.t).toLocaleDateString('de-DE')}</p>
  <div class="cs-row"><button class="btn pri" id="dEq" type="button">${MZ('Ausrüsten', 'Equip')}</button><button class="btn" id="dFav" type="button">${inv.fav[u] ? '★' : '☆'} ${MZ('Favorit', 'Favourite')}</button><button class="btn" id="dSell" type="button">💰 ${MZ('Verkaufen', 'Sell')}</button><button class="btn" id="dMk" type="button">🔄 ${MZ('Auf Markt', 'List')}</button><button class="btn" id="dX" type="button">✕</button></div></div>`;
  document.body.appendChild(ov); const tl = $('#csTilt2', ov); ov.onpointermove = e => { const a = e.clientX / innerWidth - 0.5, c = e.clientY / innerHeight - 0.5; tl.style.transform = `perspective(600px) rotateY(${a * 40}deg) rotateX(${-c * 30}deg)`; };
  $('#dX', ov).onclick = () => ov.remove(); $('#dEq', ov).onclick = () => { csEquip(u); ov.remove(); csToast(MZ('Ausgerüstet.', 'Equipped.')); csRender(); };
  $('#dFav', ov).onclick = () => { const i2 = csInv(); if (i2.fav[u]) delete i2.fav[u]; else i2.fav[u] = 1; csInvSave(i2); ov.remove(); csRender(); };
  $('#dSell', ov).onclick = () => admConfirm(MZ('Item wirklich für ', 'Really sell item for ') + csFmt(csVal(it, x.w)) + ' Coins?', () => { csSell(u); ov.remove(); csRender(); });
  $('#dMk', ov).onclick = () => { const v = prompt(MZ('Verkaufspreis in Coins:', 'Listing price in coins:'), String(Math.round(csVal(it, x.w) * 1.1))); const p = Math.round(Number(v)); if (!(p > 0)) return; const i2 = csInv(), k = i2.items.findIndex(y => y.u === u); if (k < 0) return; const it2 = i2.items.splice(k, 1)[0]; Object.keys(i2.eq).forEach(c => { if (i2.eq[c] === u) delete i2.eq[c]; }); i2.mkt.list.push({ id: csUid(), item: it2, p, t: Date.now() }); csInvSave(i2); ov.remove(); CS.tab = 'mkt'; CS.mkt = 'sell'; csRender(); };
}
// ---- Sammlung ----
function csTabColl(b, inv) {
  const all = csItems(), have = inv.seen || {}; inv.items.forEach(x => { have[x.i] = 1; }); const n = all.filter(i => have[i.id]).length;
  b.innerHTML = `<div class="cs-prog"><i style="width:${all.length ? n / all.length * 100 : 0}%"></i><span>${n}/${all.length} ${MZ('gesammelt', 'collected')} (${all.length ? (n / all.length * 100).toFixed(1) : 0} %)</span></div>
  ${CS_CATS.map(cat => { const li = all.filter(i => i.cat === cat[0]); if (!li.length) return ''; return `<h4>${cat[1]} ${csT([cat[2], cat[3]])} <small>${li.filter(i => have[i.id]).length}/${li.length}</small></h4><div class="cs-grid sm">${li.sort((a, c) => csRars().findIndex(r => r.id === a.r) - csRars().findIndex(r => r.id === c.r)).map(i => `<div class="cs-item ${have[i.id] ? '' : 'miss'}" style="--rc:${csRar(i.r).c}">${csArt(i)}<b>${csE(csT(i.n))}</b><small>${csE(csT(csRar(i.r).n))}${i.lim ? ' · ' + MZ('limitiert', 'limited') + ' ' + ((csD().ser || {})[i.id] || 0) + '/' + i.lim : ''}</small></div>`).join('')}</div>`; }).join('')}`;
}
// ---- Marktplatz (Offline, NPC-Händler) ----
function csSeed(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 1e6) / 1e6; }; }
function csNpcList() { const day = Math.floor(Date.now() / 86400000), R = csSeed('mk' + day), items = csItems(); return Array.from({ length: 24 }, (_, k) => { const it = items[Math.floor(R() * items.length)], w = CS_WEARCAT.includes(it.cat) ? R() : null; return { id: 'n' + day + '_' + k, i: it.id, w, p: Math.round(csVal(it, w) * (0.85 + R() * 0.55)), seller: ['TurboTim', 'BoxenBerta', 'DriftDora', 'KurvenKarl', 'PitPeter', 'GridGreta'][Math.floor(R() * 6)] }; }); }
function csMktTick() { const inv = csInv(); let ch = false; inv.mkt.list = inv.mkt.list.filter(l => { const it = csItem(l.item.i); if (!it) return false; const ref = csVal(it, l.item.w), age = (Date.now() - l.t) / 1000; if (age > 45 && l.p <= ref * 1.3 && Math.random() < Math.min(0.9, age / 600 + 0.15)) { const fee = Math.round(l.p * 0.05); ecoAdd(l.p - fee, 'cs_msell', csT(it.n)); inv.mkt.sales.unshift({ t: Date.now(), i: l.item.i, p: l.p, fee }); ch = true; return false; } return true; }); if (ch) csInvSave(inv); }
function csTabMkt(b, inv) {
  csMktTick(); const inv2 = csInv(), M = CS.mkt, tabs = [['buy', MZ('Angebote', 'Offers')], ['sell', MZ('Meine Angebote', 'My listings')], ['hist', MZ('Historie', 'History')]];
  b.innerHTML = `<p class="cs-note">${MZ('Offline-Marktplatz: Angebote kommen von NPC-Händlern, deine Angebote werden mit der Zeit an NPCs verkauft (5 % Gebühr). Echter Handel zwischen Spielern braucht einen Server und ist hier nicht enthalten.', 'Offline market: offers come from NPC traders, your listings are sold to NPCs over time (5% fee). Real player trading needs a server and is not included.')}</p><nav class="cs-sub">${tabs.map(t => `<button class="pill${M === t[0] ? ' on' : ''}" data-m="${t[0]}" type="button">${t[1]}</button>`).join('')}</nav><div id="csM"></div>`;
  $$cs('nav.cs-sub .pill', b).forEach(p => p.onclick = () => { CS.mkt = p.dataset.m; csRender(); }); const m = $('#csM', b);
  if (M === 'buy') { const F = CS.filt; const rows = csNpcList().filter(l => !inv2.mkt.bought[l.id]).map(l => ({ l, it: csItem(l.i) })).filter(r => r.it && (!F.rar || r.it.r === F.rar) && (!F.q || csT(r.it.n).toLowerCase().includes(F.q.toLowerCase())));
    m.innerHTML = `<div class="cs-filters"><input id="mQ" placeholder="🔎 ${MZ('Suchen', 'Search')}" value="${csE(F.q)}"><select id="mR"><option value="">${MZ('Alle Seltenheiten', 'All rarities')}</option>${csRars().map(r => `<option value="${r.id}" ${F.rar === r.id ? 'selected' : ''}>${csE(csT(r.n))}</option>`).join('')}</select></div><div class="cs-grid sm">${rows.map(({ l, it }) => `<div class="cs-item" data-id="${l.id}" style="--rc:${csRar(it.r).c}">${csArt(it)}<b>${csE(csT(it.n))}</b><small>${l.w != null ? csWear(l.w)[0] + ' · ' : ''}${csE(l.seller)}</small><button class="btn sm" type="button">🪙 ${csFmt(l.p)}</button></div>`).join('')}</div>`;
    $('#mQ', m).onchange = e => { F.q = e.target.value; csRender(); }; $('#mR', m).onchange = e => { F.rar = e.target.value; csRender(); };
    $$cs('.cs-item', m).forEach(d => $('button', d).onclick = () => { const l = csNpcList().find(x => x.id === d.dataset.id); if (!l || eco().bal < l.p) return csToast(MZ('Nicht genug Coins.', 'Not enough coins.')); const i3 = csInv(); if (i3.mkt.bought[l.id]) return; i3.mkt.bought[l.id] = 1; i3.items.push({ u: csUid(), i: l.i, w: l.w, st: null, num: 0, t: Date.now() }); i3.seen[l.i] = 1; i3.mkt.buys.unshift({ t: Date.now(), i: l.i, p: l.p }); csInvSave(i3); ecoAdd(-l.p, 'cs_mbuy', l.i); csToast(MZ('Gekauft.', 'Bought.')); csRender(); }); }
  else if (M === 'sell') { m.innerHTML = `<div class="cs-grid sm">${inv2.mkt.list.map(l => { const it = csItem(l.item.i); return `<div class="cs-item" data-id="${l.id}" style="--rc:${csRar(it.r).c}">${csArt(it)}<b>${csE(csT(it.n))}</b><small>🪙 ${csFmt(l.p)}</small><button class="btn sm" type="button">↩ ${MZ('Zurückziehen', 'Withdraw')}</button></div>`; }).join('') || `<p>${MZ('Keine Angebote. Im Inventar „Auf Markt“ wählen.', 'No listings. Use “List” in the inventory.')}</p>`}</div>`;
    $$cs('.cs-item', m).forEach(d => $('button', d).onclick = () => { const i3 = csInv(), k = i3.mkt.list.findIndex(l => l.id === d.dataset.id); if (k < 0) return; i3.items.push(i3.mkt.list.splice(k, 1)[0].item); csInvSave(i3); csRender(); }); }
  else m.innerHTML = `<h4>${MZ('Käufe', 'Purchases')}</h4>${csHistRows(inv2.mkt.buys, r => `-${csFmt(r.p)}`)}<h4>${MZ('Verkäufe', 'Sales')}</h4>${csHistRows(inv2.mkt.sales, r => `+${csFmt(r.p - r.fee)} (${MZ('Gebühr', 'fee')} ${csFmt(r.fee)})`)}`;
}
const csHistRows = (rows, f) => rows.length ? `<table class="cs-tbl">${rows.slice(0, 40).map(r => { const it = csItem(r.i); return `<tr><td>${new Date(r.t).toLocaleString('de-DE')}</td><td>${csE(it ? csT(it.n) : r.i)}</td><td>${f(r)} 🪙</td></tr>`; }).join('')}</table>` : `<p>—</p>`;
// ---- Verlauf & Statistik ----
function csTabHist(b, inv) {
  const d = CS.d, byR = {}; inv.hist.forEach(h => { const it = csItem(h.i); if (it) byR[it.r] = (byR[it.r] || 0) + 1; });
  b.innerHTML = `<div class="cs-stats"><div><small>${MZ('Geöffnet', 'Opened')}</small><b>${inv.opens}</b></div><div><small>${MZ('Ausgegeben', 'Spent')}</small><b>${csFmt(inv.spent)} 🪙</b></div><div><small>${MZ('Besitz', 'Owned')}</small><b>${inv.items.length}</b></div></div>
  <h4>${MZ('Deine Treffer nach Seltenheit', 'Your hits by rarity')}</h4><table class="cs-tbl">${csRars().map(r => `<tr><td><span class="cs-dot" style="background:${r.c}"></span>${csE(csT(r.n))}</td><td>${byR[r.id] || 0}</td><td>${inv.hist.length ? csPct((byR[r.id] || 0) / inv.hist.length * 100) : '—'}</td></tr>`).join('')}</table>
  <h4>${MZ('Gewinnhistorie', 'Win history')}</h4>${inv.hist.length ? `<table class="cs-tbl">${inv.hist.slice(0, 60).map(h => { const it = csItem(h.i); return `<tr><td>${new Date(h.t).toLocaleString('de-DE')}</td><td>${csE(h.cn)}</td><td style="color:${it ? csRar(it.r).c : '#fff'}">${csE(it ? csT(it.n) : h.i)}</td><td>${h.w != null ? csWear(h.w)[0] : ''}</td></tr>`; }).join('')}</table>` : '<p>—</p>'}`;
}
// ===== OWNER: CASE MANAGEMENT =====
const CSM = { sub: 'cases', sel: '', msg: '' };
function csMgr(b) {
  CS.d = csD(); const d = CS.d, subs = [['cases', '🎁', MZ('Cases', 'Cases')], ['items', '🎽', MZ('Items', 'Items')], ['rars', '💎', MZ('Seltenheiten', 'Rarities')], ['test', '🧪', MZ('Testöffnungen', 'Test openings')], ['stats', '📊', MZ('Statistiken', 'Statistics')]];
  b.innerHTML = `<h4>🎁 CASE MANAGEMENT</h4><p class="crnote">${MZ('<b>Wichtig:</b> Dieses Spiel läuft ohne Server. Der Zufall kommt aus dem Browser (Web-Crypto), das Ergebnis wird vor der Animation bestimmt und gespeichert – es gibt aber keine serverseitige Kontrolle. Es werden nur Spiel-Coins verwendet. Vor einer Verbindung mit Echtgeld oder echt handelbaren Werten müssen Glücksspiel-, Jugendschutz- und Verbraucherrecht rechtlich geprüft werden.', '<b>Important:</b> This game runs without a server. Randomness comes from the browser (Web Crypto), the result is decided and stored before the animation – but there is no server-side control. Only in-game coins are used. Before connecting real money or truly tradable values, gambling, minor-protection and consumer law must be legally reviewed.')}</p>
  <nav class="occnav">${subs.map(s => `<button class="pill${CSM.sub === s[0] ? ' on' : ''}" data-s="${s[0]}" type="button">${s[1]} ${s[2]}</button>`).join('')}</nav><div id="csmB"></div><div id="csmMsg" class="crok">${csE(CSM.msg)}</div>`;
  $$cs('.occnav .pill', b).forEach(p => p.onclick = () => { CSM.sub = p.dataset.s; CSM.msg = ''; csMgr(b); });
  ({ cases: csMgCases, items: csMgItems, rars: csMgRars, test: csMgTest, stats: csMgStats })[CSM.sub]($('#csmB', b), () => csMgr(b));
}
function csStatusTxt(c) { return c.st === 'pub' ? (csCaseOpen(c) ? '🟢 ' + MZ('veröffentlicht', 'published') : '🟡 ' + MZ('geplant/abgelaufen', 'scheduled/expired')) : c.st === 'off' ? '⚫ ' + MZ('deaktiviert', 'disabled') : '⚪ ' + MZ('Entwurf', 'draft'); }
function csMgCases(m, re) {
  const d = CS.d; const sel = d.cases.find(c => c.id === CSM.sel);
  const list = `<div class="admrow crbtn"><button class="btn pri" id="cNew" type="button">➕ ${MZ('Neuer Case', 'New case')}</button>${['Weekend', 'Halloween', 'Christmas', 'Grand Prix', 'Championship', 'Anniversary'].map(n => `<button class="btn sm" data-ev="${n}" type="button">🎉 ${n}</button>`).join('')}</div>
  <table class="tbl"><tr><th>Case</th><th>${MZ('Status', 'Status')}</th><th>${MZ('Preis', 'Price')}</th><th>${MZ('Öffnen', 'Open')}</th><th>Items</th><th>${MZ('Geöffnet', 'Opened')}</th><th></th></tr>${d.cases.map(c => `<tr data-id="${c.id}"><td><b>${csE(c.n)}</b>${c.ev ? ' 🎉' : ''}</td><td>${csStatusTxt(c)}</td><td>${csFmt(c.price)}</td><td>${csFmt(c.key)}</td><td>${c.items.length}</td><td>${d.opens[c.id] || 0}</td><td><button class="btn sm" data-a="edit" type="button">✎</button><button class="btn sm" data-a="pub" type="button">${c.st === 'pub' ? '⏸' : '▶'}</button><button class="btn sm" data-a="dup" type="button">⧉</button><button class="btn sm" data-a="prev" type="button">👁</button><button class="btn sm danger" data-a="del" type="button">🗑</button></td></tr>`).join('')}</table>`;
  m.innerHTML = list + (sel ? csMgEdit(sel) : '');
  const mk = (n, ev) => { const c = { id: 'c' + Date.now().toString(36), n: n || MZ('Neuer Case', 'New case'), d: '', design: ev ? 'limited' : 'standard', price: 2500, key: 750, from: '', to: '', ev: ev || '', st: 'draft', items: [] }; d.cases.push(c); CSM.sel = c.id; csSave(); ocLog('Case erstellt: ' + c.n); re(); };
  $('#cNew', m).onclick = () => mk(); $$cs('[data-ev]', m).forEach(b => b.onclick = () => mk(b.dataset.ev + ' Case', b.dataset.ev));
  $$cs('tr[data-id]', m).forEach(tr => { const c = d.cases.find(x => x.id === tr.dataset.id); $$cs('button', tr).forEach(btn => btn.onclick = () => { const a = btn.dataset.a;
    if (a === 'edit') { CSM.sel = c.id; re(); } else if (a === 'pub') { c.st = c.st === 'pub' ? 'off' : 'pub'; csSave(); ocLog('Case ' + c.st + ': ' + c.n); re(); }
    else if (a === 'dup') { const n = JSON.parse(JSON.stringify(c)); n.id = 'c' + Date.now().toString(36); n.n += ' (Kopie)'; n.st = 'draft'; d.cases.push(n); csSave(); re(); }
    else if (a === 'prev') csOdds(c); else if (a === 'del') admConfirm(MZ('Case „', 'Delete case “') + csE(c.n) + MZ('“ löschen?', '”?'), () => { d.cases = d.cases.filter(x => x.id !== c.id); if (CSM.sel === c.id) CSM.sel = ''; csSave(); ocLog('Case gelöscht: ' + c.n); re(); }); }); });
  if (sel) csMgBind(m, sel, re);
}
function csMgEdit(c) {
  const P = csProbs(c), items = csItems(), inC = new Set(c.items.map(x => x.i)), sumW = c.items.reduce((a, x) => a + (x.w || 0), 0);
  return `<h4>✎ ${csE(c.n)}</h4><div class="cs-prev">${csCaseArt(c)}</div>
  <div class="admrow"><label>${MZ('Name', 'Name')}<input data-f="n" value="${csE(c.n)}" maxlength="40"></label><label>${MZ('Beschreibung', 'Description')}<input data-f="d" value="${csE(c.d)}" maxlength="120"></label><label>${MZ('Design', 'Design')}<select data-f="design">${Object.keys(CS_DESIGNS).map(k => `<option value="${k}" ${c.design === k ? 'selected' : ''}>${csE(csT(CS_DESIGNS[k].n))}</option>`).join('')}</select></label></div>
  <div class="admrow"><label>${MZ('Case-Preis (Coins)', 'Case price (coins)')}<input data-f="price" type="number" min="0" value="${c.price}"></label><label>${MZ('Öffnungskosten (Coins)', 'Opening cost (coins)')}<input data-f="key" type="number" min="0" value="${c.key}"></label><label>${MZ('Verfügbar ab', 'Available from')}<input data-f="from" type="date" value="${csE(c.from)}"></label><label>${MZ('Verfügbar bis', 'Available until')}<input data-f="to" type="date" value="${csE(c.to)}"></label><label>${MZ('Event-Name (optional)', 'Event name (optional)')}<input data-f="ev" value="${csE(c.ev)}" maxlength="30"></label></div>
  <div class="admrow crbtn"><span>${csStatusTxt(c)}</span><button class="btn" data-st="pub" type="button">🟢 ${MZ('Veröffentlichen', 'Publish')}</button><button class="btn" data-st="off" type="button">⚫ ${MZ('Deaktivieren', 'Disable')}</button><button class="btn" data-st="draft" type="button">⚪ ${MZ('Entwurf', 'Draft')}</button></div>
  <h4>${MZ('Items & Drop-Chancen', 'Items & drop chances')}</h4>
  <div class="admrow crbtn"><select id="addIt"><option value="">${MZ('Item hinzufügen …', 'Add item …')}</option>${items.filter(i => !inC.has(i.id)).map(i => `<option value="${i.id}">${csE(csT(i.n))} – ${csE(csT(csRar(i.r).n))}</option>`).join('')}</select><button class="btn" id="addAll" type="button">${MZ('Alle Items', 'All items')}</button><button class="btn" id="aAuto" type="button">⚖ ${MZ('Auto-Verteilung nach Seltenheit', 'Auto-distribute by rarity')}</button><button class="btn" id="aNorm" type="button">∑ ${MZ('Auf 100 % normalisieren', 'Normalise to 100%')}</button></div>
  <p class="${Math.abs(sumW - 100) < 0.01 ? 'crok' : 'crwarn'}">${MZ('Summe der Gewichte', 'Sum of weights')}: ${sumW.toFixed(3)} ${Math.abs(sumW - 100) < 0.01 ? '✔' : '– ' + MZ('wird beim Ziehen und in der Anzeige auf 100 % normalisiert (Anzeige = echte Chance).', 'is normalised to 100% when drawing and in the display (display = real chance).')}</p>
  <table class="tbl"><tr><th>Item</th><th>${MZ('Seltenheit', 'Rarity')}</th><th>${MZ('Gewicht', 'Weight')}</th><th>${MZ('Echte Chance', 'Real chance')}</th><th></th></tr>${c.items.map(x => { const it = csItem(x.i), pr = P.rows.find(r => r.it.id === x.i); return it ? `<tr data-i="${x.i}"><td>${csE(csT(it.n))}${it.lim ? ' 🔢' + it.lim : ''}</td><td style="color:${csRar(it.r).c}">${csE(csT(csRar(it.r).n))}</td><td><input data-w type="number" min="0" step="0.001" value="${Math.round(x.w * 1000) / 1000}" style="width:90px"></td><td>${pr ? csPct(pr.p) : '0 %'}</td><td><button class="btn sm danger" data-rm type="button">✕</button></td></tr>` : ''; }).join('')}</table>
  <div class="admrow crbtn"><button class="btn" id="aTest" type="button">🧪 ${MZ('Testöffnung (verändert nichts)', 'Test opening (changes nothing)')}</button><button class="btn" id="aClose" type="button">✔ ${MZ('Fertig', 'Done')}</button></div>`;
}
function csMgBind(m, c, re) {
  const d = CS.d, upd = () => { csSave(); }; $$cs('[data-f]', m).forEach(i => i.onchange = () => { const f = i.dataset.f; c[f] = ['price', 'key'].includes(f) ? Math.max(0, Math.round(Number(i.value) || 0)) : i.value; upd(); ocLog('Case bearbeitet: ' + c.n + ' (' + f + ')'); re(); });
  $$cs('[data-st]', m).forEach(b => b.onclick = () => { if (b.dataset.st === 'pub') { if (!csProbs(c).rows.length) { CSM.msg = MZ('Kann nicht veröffentlicht werden: keine ziehbaren Items.', 'Cannot publish: no drawable items.'); return re(); } } c.st = b.dataset.st; upd(); ocLog('Case ' + c.st + ': ' + c.n); re(); });
  $('#addIt', m).onchange = e => { if (e.target.value) { c.items.push({ i: e.target.value, w: 1 }); upd(); re(); } }; $('#addAll', m).onclick = () => { const have = new Set(c.items.map(x => x.i)); csItems().forEach(i => { if (!have.has(i.id)) c.items.push({ i: i.id, w: 1 }); }); csAuto(c, d.rars, csItems()); upd(); re(); };
  $('#aAuto', m).onclick = () => { csAuto(c, d.rars, csItems()); upd(); ocLog('Case Auto-Verteilung: ' + c.n); re(); }; $('#aNorm', m).onclick = () => { const s = c.items.reduce((a, x) => a + x.w, 0) || 1; c.items.forEach(x => { x.w = x.w / s * 100; }); upd(); re(); };
  $$cs('tr[data-i]', m).forEach(tr => { const x = c.items.find(y => y.i === tr.dataset.i); $('[data-w]', tr).onchange = e => { x.w = Math.max(0, Number(e.target.value) || 0); upd(); re(); }; $('[data-rm]', tr).onclick = () => { c.items = c.items.filter(y => y !== x); upd(); re(); }; });
  $('#aTest', m).onclick = () => { try { csDoOpenTest(c); } catch (e) { CSM.msg = e.message; re(); } }; $('#aClose', m).onclick = () => { CSM.sel = ''; re(); };
}
function csDoOpenTest(c) { csDoOpen(c, {}); }
function csMgItems(m, re) {
  const d = CS.d, cu = d.items, cat = sel => CS_CATS.map(c => `<option value="${c[0]}" ${c[0] === sel ? 'selected' : ''}>${c[1]} ${csT([c[2], c[3]])}</option>`).join(''), rr = sel => csRars().map(r => `<option value="${r.id}" ${r.id === sel ? 'selected' : ''}>${csE(csT(r.n))}</option>`).join('');
  m.innerHTML = `<h4>➕ ${MZ('Eigenes Item erstellen', 'Create custom item')}</h4><div class="admrow"><label>${MZ('Name (DE)', 'Name (DE)')}<input id="iD" maxlength="40"></label><label>${MZ('Name (EN)', 'Name (EN)')}<input id="iE" maxlength="40"></label><label>${MZ('Kategorie', 'Category')}<select id="iC">${cat('liv')}</select></label><label>${MZ('Seltenheit', 'Rarity')}<select id="iR">${rr('consumer')}</select></label><label>${MZ('Farbe 1', 'Colour 1')}<input id="i1" type="color" value="#e10600"></label><label>${MZ('Farbe 2', 'Colour 2')}<input id="i2" type="color" value="#111111"></label><label>${MZ('Limit (0 = unbegrenzt)', 'Limit (0 = unlimited)')}<input id="iL" type="number" min="0" value="0"></label></div><div class="admrow crbtn"><button class="btn pri" id="iAdd" type="button">${MZ('Item anlegen', 'Create item')}</button></div>
  <h4>${MZ('Eigene Items', 'Custom items')} (${cu.length})</h4><table class="tbl">${cu.map(i => `<tr data-id="${i.id}"><td>${csArt(i)}</td><td><input data-k="n0" value="${csE(i.n[0])}"></td><td><select data-k="cat">${cat(i.cat)}</select></td><td><select data-k="r">${rr(i.r)}</select></td><td><input data-k="c1" type="color" value="${i.c1}"><input data-k="c2" type="color" value="${i.c2}"></td><td><button class="btn sm danger" data-del type="button">🗑</button></td></tr>`).join('') || `<tr><td>${MZ('Noch keine eigenen Items.', 'No custom items yet.')}</td></tr>`}</table>
  <p class="crnote">${MZ('Standard-Items (' + CS_ITEMS0.length + ') lassen sich in Cases verwenden; ihre Seltenheit ist fest. Eigene Items erscheinen automatisch in Cases (nach Hinzufügen), im Inventar und in der Sammlung.', 'Default items (' + CS_ITEMS0.length + ') can be used in cases; their rarity is fixed. Custom items appear automatically in cases (once added), the inventory and the collection.')}</p>`;
  $('#iAdd', m).onclick = () => { const n = $('#iD', m).value.trim(); if (!n) { CSM.msg = MZ('Bitte einen Namen eingeben.', 'Please enter a name.'); return re(); } d.items.push({ id: 'ci' + Date.now().toString(36), cat: $('#iC', m).value, n: [n, $('#iE', m).value.trim() || n], r: $('#iR', m).value, c1: $('#i1', m).value, c2: $('#i2', m).value, lim: Math.max(0, Math.round(Number($('#iL', m).value) || 0)) }); csSave(); ocLog('Case-Item erstellt: ' + n); CSM.msg = '✔ ' + n; re(); };
  $$cs('tr[data-id]', m).forEach(tr => { const i = cu.find(x => x.id === tr.dataset.id); $$cs('[data-k]', tr).forEach(inp => inp.onchange = () => { const k = inp.dataset.k; if (k === 'n0') { i.n[0] = inp.value || i.n[0]; if (i.n[1] === undefined) i.n[1] = i.n[0]; } else i[k] = inp.value; csSave(); re(); }); $('[data-del]', tr).onclick = () => admConfirm(MZ('Item löschen? Es wird auch aus allen Cases entfernt.', 'Delete item? It is also removed from all cases.'), () => { d.items = d.items.filter(x => x !== i); d.cases.forEach(c => { c.items = c.items.filter(x => x.i !== i.id); }); csSave(); re(); }); });
}
function csMgRars(m, re) {
  const d = CS.d; const sum = d.rars.reduce((a, r) => a + r.p, 0);
  m.innerHTML = `<p class="${Math.abs(sum - 100) < 0.001 ? 'crok' : 'crwarn'}">${MZ('Summe der Basis-Chancen', 'Sum of base chances')}: ${sum.toFixed(3)} % ${Math.abs(sum - 100) < 0.001 ? '✔' : '– ' + MZ('für die Auto-Verteilung wird automatisch auf 100 % normalisiert.', 'normalised to 100% for auto-distribution.')}</p>
  <table class="tbl"><tr><th>${MZ('Name', 'Name')}</th><th>${MZ('Farbe', 'Colour')}</th><th>${MZ('Basis-Chance %', 'Base chance %')}</th><th>${MZ('Basiswert 🪙', 'Base value 🪙')}</th><th></th></tr>${d.rars.map((r, k) => `<tr data-k="${k}"><td><input data-f="n" value="${csE(r.n[0])}"></td><td><input data-f="c" type="color" value="${r.c}"></td><td><input data-f="p" type="number" min="0" step="0.001" value="${r.p}"></td><td><input data-f="v" type="number" min="1" value="${r.v}"></td><td>${k >= CSR_DEF.length ? '<button class="btn sm danger" data-del type="button">🗑</button>' : ''}</td></tr>`).join('')}</table>
  <div class="admrow crbtn"><button class="btn" id="rAdd" type="button">➕ ${MZ('Eigene Seltenheit', 'Custom rarity')}</button><button class="btn" id="rReset" type="button">↺ ${MZ('Standardwerte', 'Defaults')}</button></div>`;
  $$cs('tr[data-k]', m).forEach(tr => { const r = d.rars[+tr.dataset.k]; $$cs('[data-f]', tr).forEach(i => i.onchange = () => { const f = i.dataset.f; if (f === 'n') r.n = [i.value || r.n[0], i.value || r.n[1]]; else if (f === 'c') r.c = i.value; else r[f] = Math.max(0, Number(i.value) || 0); csSave(); ocLog('Seltenheit bearbeitet: ' + r.id); re(); }); const del = $('[data-del]', tr); if (del) del.onclick = () => { if (csItems().some(i => i.r === r.id)) { CSM.msg = MZ('Seltenheit wird noch von Items verwendet.', 'Rarity is still used by items.'); return re(); } d.rars = d.rars.filter(x => x !== r); csSave(); re(); }; });
  $('#rAdd', m).onclick = () => { d.rars.push({ id: 'rx' + Date.now().toString(36), n: ['Neue Seltenheit', 'New rarity'], c: '#00e5ff', p: 1, v: 1000 }); csSave(); re(); };
  $('#rReset', m).onclick = () => admConfirm(MZ('Seltenheiten auf Standard zurücksetzen? (Eigene bleiben, wenn Items sie nutzen.)', 'Reset rarities to defaults? (Custom ones stay if items use them.)'), () => { const keep = d.rars.filter((r, k) => k >= CSR_DEF.length && csItems().some(i => i.r === r.id)); d.rars = JSON.parse(JSON.stringify(CSR_DEF)).concat(keep); csSave(); re(); });
}
function csMgTest(m, re) {
  const d = CS.d; m.innerHTML = `<p class="crnote">${MZ('Testöffnungen laufen in einem Sandkasten: keine Coins, kein Inventar, keine Statistik werden verändert.', 'Test openings run in a sandbox: no coins, inventory or statistics are changed.')}</p><div class="admrow"><label>Case<select id="tC">${d.cases.map(c => `<option value="${c.id}">${csE(c.n)}</option>`).join('')}</select></label><label>${MZ('Anzahl Öffnungen', 'Number of openings')}<input id="tN" type="number" min="1" max="200000" value="10000"></label></div><div class="admrow crbtn"><button class="btn pri" id="tRun" type="button">▶ ${MZ('Simulation', 'Simulate')}</button><button class="btn" id="tOne" type="button">🎬 ${MZ('Einzelne Testöffnung mit Animation', 'Single test opening with animation')}</button></div><div id="tOut"></div>`;
  $('#tOne', m).onclick = () => { const c = d.cases.find(x => x.id === $('#tC', m).value); if (c) try { csDoOpenTest(c); } catch (e) { CSM.msg = e.message; re(); } };
  $('#tRun', m).onclick = () => { const c = d.cases.find(x => x.id === $('#tC', m).value), n = Math.min(200000, Math.max(1, Math.round(Number($('#tN', m).value) || 1))); if (!c) return; let P; try { P = csProbs(c); if (!P.rows.length) throw new Error(MZ('Keine ziehbaren Items.', 'No drawable items.')); } catch (e) { $('#tOut', m).textContent = e.message; return; }
    const cnt = {}, sb = {}, test = { ser: {}, gone: {} }; let val = 0; for (let k = 0; k < n; k++) { const r = csDraw(c, test), it = csItem(r.i); cnt[r.i] = (cnt[r.i] || 0) + 1; sb[it.r] = (sb[it.r] || 0) + 1; val += csVal(it, r.w); }
    $('#tOut', m).innerHTML = `<p>${n.toLocaleString('de-DE')} ${MZ('Öffnungen', 'openings')} · ${MZ('Ø Wert', 'avg value')}: <b>${csFmt(val / n)}</b> 🪙 · ${MZ('Kosten', 'cost')}: ${csFmt(c.price + c.key)} 🪙</p><table class="tbl"><tr><th>${MZ('Seltenheit', 'Rarity')}</th><th>${MZ('Erwartet', 'Expected')}</th><th>${MZ('Tatsächlich', 'Actual')}</th></tr>${csRars().filter(r => sb[r.id] || P.rows.some(x => x.it.r === r.id)).map(r => `<tr><td style="color:${r.c}">${csE(csT(r.n))}</td><td>${csPct(P.rows.filter(x => x.it.r === r.id).reduce((a, x) => a + x.p, 0))}</td><td>${csPct((sb[r.id] || 0) / n * 100)}</td></tr>`).join('')}</table>`; };
}
function csMgStats(m) {
  const d = CS.d, tot = Object.values(d.opens).reduce((a, n) => a + n, 0), rc = Object.values(d.rc).reduce((a, n) => a + n, 0);
  m.innerHTML = `<div class="crdash"><div class="crc"><small>${MZ('Echte Öffnungen', 'Real openings')}</small><b>${tot}</b></div><div class="crc"><small>Cases</small><b>${d.cases.length}</b><span>${d.cases.filter(c => c.st === 'pub').length} ${MZ('veröffentlicht', 'published')}</span></div><div class="crc"><small>Items</small><b>${csItems().length}</b></div></div>
  <h4>${MZ('Öffnungen je Case', 'Openings per case')}</h4><table class="tbl">${d.cases.map(c => `<tr><td>${csE(c.n)}</td><td>${d.opens[c.id] || 0}</td></tr>`).join('')}</table>
  <h4>${MZ('Drop-Verteilung (echte Öffnungen)', 'Drop distribution (real openings)')}</h4><table class="tbl"><tr><th>${MZ('Seltenheit', 'Rarity')}</th><th>${MZ('Anzahl', 'Count')}</th><th>%</th></tr>${csRars().map(r => `<tr><td style="color:${r.c}">${csE(csT(r.n))}</td><td>${d.rc[r.id] || 0}</td><td>${rc ? csPct((d.rc[r.id] || 0) / rc * 100) : '—'}</td></tr>`).join('')}</table>`;
}
crReg('casemgr', '🎁', 'Case Management', 'Case Management', csMgr);
// Stat-Zähler: ausgerüstete Items mit Zähler zählen abgeschlossene Rennen
(function () { const base = ecoRaceReward; ecoRaceReward = function (o) { const rw = base.apply(this, arguments); try { const inv = csInv(); let ch = false; Object.values(inv.eq).forEach(u => { const x = inv.items.find(y => y.u === u); if (x && x.st != null) { x.st++; ch = true; } }); if (ch) csInvSave(inv); } catch (e) { /* */ } return rw; }; })();
// Hauptmenü-Eintrag
(function () {
  try {
    I18N.de.m_cases = 'Cases'; I18N.de.m_cases_d = 'Cases öffnen, Lackierungen, Helme und Sammlerstücke gewinnen. Inventar, Sammlung und Marktplatz inklusive.'; I18N.en.m_cases = 'Cases'; I18N.en.m_cases_d = 'Open cases and win liveries, helmets and collectibles. Inventory, collection and market included.';
    if (MODE_LIST.indexOf('cases') < 0) { MODE_LIST.splice(Math.max(0, MODE_LIST.indexOf('tut')), 0, 'cases'); MODE_ICON.cases = '🎁'; MODE_HANDLERS.cases = () => csOpenUI('cases'); }
  } catch (e) { /* später */ }
})();
