// mgrui.js – Benutzeroberfläche des Manager-Modus ("F1 Empire"). Nur API-Aufrufe aus MGR_SPEC.md; alle Namen mgrui*/MGRUI_*.
const MGRUI_TABS = [['dash', '📊', 'Dashboard', 'Dashboard'], ['wk', '🏁', 'Rennwochenende', 'Race weekend'], ['drv', '🧑‍✈️', 'Fahrer', 'Drivers'], ['staff', '👥', 'Personal', 'Staff'],
  ['dev', '🔧', 'Fahrzeugentwicklung', 'Car development'], ['fac', '🏭', 'Forschung & Fabrik', 'Research & factory'], ['fin', '💶', 'Finanzen', 'Finances'], ['spon', '🤝', 'Sponsoren & Marketing', 'Sponsors & marketing'],
  ['mkt', '🔁', 'Transfermarkt', 'Transfer market'], ['acad', '🎓', 'Akademie', 'Academy'], ['board', '🏛', 'Vorstand', 'Boardroom'], ['cal', '📅', 'Rennkalender', 'Race calendar'],
  ['news', '📰', 'Nachrichten', 'News feed'], ['stat', '📈', 'Statistiken & Historie', 'Statistics & history'], ['rules', '⚖️', 'Regeln & Abstimmungen', 'Rules & votes'], ['save', '💾', 'Spielstand', 'Save games']];
const MGRUI_AREAS = [['aero', '🌀', 'Aerodynamik', 'Aerodynamics'], ['engine', '⚙️', 'Motor', 'Engine'], ['chassis', '🧱', 'Chassis', 'Chassis'], ['susp', '🔩', 'Aufhängung', 'Suspension'], ['tyres', '🛞', 'Reifen', 'Tyres']];
const MGRUI_ATTR = [['speed', 'Tempo', 'Speed'], ['cons', 'Konstanz', 'Consistency'], ['exp', 'Erfahrung', 'Experience'], ['wet', 'Regen', 'Wet'], ['iq', 'Rennintelligenz', 'Race IQ']];
const MGRUI_ROLES = [['prin', '👔', 'Teamchef', 'Team principal'], ['tech', '🧪', 'Technischer Direktor', 'Technical director'], ['chief', '🧭', 'Chefingenieur', 'Chief engineer'], ['eng', '🔧', 'Ingenieure', 'Engineers'], ['mech', '🛠', 'Mechaniker', 'Mechanics'], ['aero', '🌀', 'Aerodynamiker', 'Aerodynamicists']];
const MGRUI_PERS = { leader: ['Anführer', 'Leader'], calm: ['Ruhig', 'Calm'], hot: ['Hitzkopf', 'Hot-headed'], team: ['Teamplayer', 'Team player'], diva: ['Diva', 'Diva'], rookie: ['Frischling', 'Rookie'] };
const MGRUI_S = { tab: 'dash', dlg: null, prev: {}, wiz: null, drvSel: null, devArea: 'aero', statTab: 'seasons', statDrv: null, newsF: 'all', budget: null, wkStep: null, review: null, raceOn: false, mkTab: 'drv', mkSort: 'pot', raf: 0, cd: 0, liveCd: 0, spTab: 'sp', focusSave: 0 };
const MGRUI_R = {};
// ---------- Helfer ----------
const mgruiH = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const mgruiFn = n => { try { return new Function('return typeof ' + n + '==="function"?' + n + ':null')(); } catch (e) { return null; } };
const mgruiHas = n => !!mgruiFn(n);
function mgruiCall(n, ...a) { const f = mgruiFn(n); if (!f) return undefined; try { return f(...a); } catch (e) { console.error('mgrui', n, e); toastShop('⚠ ' + n + ': ' + (e && e.message || e), true); return { ok: false, err: String(e && e.message || e) }; } }
const mgruiM = () => { const f = mgruiFn('mgr'); try { return f ? f() : null; } catch (e) { return null; } };
const mgruiMe = () => { const m = mgruiM(); return m && m.teams ? m.teams[m.me] : null; };
const mgruiMoney = n => { const f = mgruiFn('mgrMoney'); if (f) { try { return f(n); } catch (e) { /* */ } } const a = Math.abs(n); return (n < 0 ? '-' : '') + (a >= 1e6 ? (a / 1e6).toFixed(1).replace('.', LANG === 'de' ? ',' : '.') + MZ(' Mio. €', 'M €') : fmtN(a) + ' €'); };
const mgruiMC = (v, dec) => { const a = Math.abs(v); return (v < 0 ? '-' : '') + (a >= 1e6 ? (a / 1e6).toFixed(dec != null ? dec : a >= 1e8 ? 0 : 1).replace('.', LANG === 'de' ? ',' : '.') + 'M' : a >= 1e3 ? Math.round(a / 1e3) + 'k' : Math.round(a)); };
const mgruiNum = (n, d) => Number(n || 0).toLocaleString(langInfo().loc, { maximumFractionDigits: d == null ? 0 : d, minimumFractionDigits: d || 0 });
const mgruiRisk = r => Math.round(r <= 1 ? r * 100 : r);
const mgruiLum = c => { const m = /^#?([0-9a-f]{6})$/i.exec(c || ''); if (!m) return 0.5; const n = parseInt(m[1], 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
function mgruiTheme(o, col, acc) { const a = mgruiLum(acc) > 0.35 ? acc : mgruiLum(col) > 0.35 ? col : '#ffd60a'; o.style.setProperty('--tc', col || '#e8002d'); o.style.setProperty('--ta', a); o.style.setProperty('--tct', mgruiLum(col) > 0.6 ? '#101114' : '#fff'); o.style.setProperty('--tat', '#111'); }
const mgruiClamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mgruiPct = v => Math.round(mgruiClamp(+v || 0, 0, 100));
const mgruiTeamOf = tid => { const m = mgruiM(); return m && m.teams && m.teams[tid] || null; };
const mgruiDrvOf = did => { const m = mgruiM(); return m && m.drivers && m.drivers[did] || null; };
const mgruiDName = d => d ? (d.first ? d.first[0] + '. ' : '') + d.last : '–';
const mgruiTName = tid => { const t = mgruiTeamOf(tid); return t ? t.short || t.name : '–'; };
const mgruiRound = v => Math.round(+v || 0);
function mgruiToast(t, bad) { toastShop(t, bad); }
// Aktion: API aufrufen, Fehler als Toast, danach neu rendern
function mgruiAct(name, args, okMsg, keep) {
  const r = mgruiCall(name, ...(args || []));
  if (r === undefined) { mgruiToast(MZ('Diese Funktion ist noch nicht verfügbar.', 'This function is not available yet.'), true); return r; }
  if (r && r.ok === false) mgruiToast(r.err || MZ('Aktion nicht möglich.', 'Action not possible.'), true);
  else { const msg = okMsg === false ? '' : (okMsg || (r && r.msg) || ''); if (msg) mgruiToast(msg); }
  if (!keep) mgruiRender();
  return r;
}
// ---------- Overlay ----------
const mgruiOv = () => { let o = $('#mgrOv'); if (!o) { o = el('div', 'ov mgov'); o.id = 'mgrOv'; o.hidden = true; document.body.appendChild(o); } return o; };
function mgrOpen(tab) {
  const o = mgruiOv(); o.hidden = false; o.className = 'ov mgov';
  if (mgruiHas('mgrEnter') && mgruiM()) { try { mgrEnter(); } catch (e) { /* */ } }
  if (tab && MGRUI_TABS.some(t => t[0] === tab)) MGRUI_S.tab = tab;
  const m0 = mgruiM(); if (MGRUI_S.raceOn && m0 && m0.round > (MGRUI_S.launchRound || 0) && (tab || 'wk') === 'wk') { MGRUI_S.tab = 'wk'; MGRUI_S.wkStep = 'review'; MGRUI_S.review = mgruiHas('mgrRaceReview') ? mgruiCall('mgrRaceReview') : null; } else if (MGRUI_S.raceOn && tab === 'wk') MGRUI_S.wkStep = null;
  MGRUI_S.raceOn = false; mgruiRender();
}
function mgruiHide() { const o = $('#mgrOv'); if (o) o.hidden = true; mgruiDlgClose(); }
function mgrClose() {
  const o = $('#mgrOv'); if (o) { o.hidden = true; o.innerHTML = ''; } mgruiDlgClose();
  if (mgruiHas('mgrActive') && mgruiCall('mgrActive')) mgruiCall('mgrExit');
  if (scr === 'main' && typeof renderMain === 'function') renderMain();
}
function mgruiRender() {
  const o = mgruiOv(); if (o.hidden) return;
  const keepD = MGRUI_S.dlg, sc = $('#mgMain'), st = sc ? sc.scrollTop : 0, nv = $('.mg-nav'), ns = nv ? [nv.scrollTop, nv.scrollLeft] : [0, 0];
  const m = mgruiM();
  if (!m) { mgruiWizard(o); return; }
  const t = mgruiMe(); if (!t) { mgruiWizard(o); return; }
  const d = mgruiCall('mgrDate') || {}, fin = mgruiFinance();
  const tab = MGRUI_TABS.find(x => x[0] === MGRUI_S.tab) || MGRUI_TABS[0];
  const bd = m.board || {}, ph = m.phase === 'offseason';
  mgruiTheme(o, t.color, t.accent);
  o.innerHTML = `<div class="mg-wrap"><header class="mg-hd"><canvas class="mg-lg" data-t="${mgruiH(t.id)}" width="96" height="96"></canvas>
    <div class="mg-ti"><b>${mgruiH(t.name)}</b><small>${mgruiH(d.label || (m.season + ' · ' + MZ('Lauf ', 'Round ') + (m.round + 1)))}${ph ? ' · ' + MZ('Zwischensaison', 'Off-season') : ''}</small></div>
    <div class="mg-chips"><div class="mg-chip"><small>${MZ('Kasse', 'Cash')}</small><b class="${fin.cash < 0 ? 'neg' : ''}" data-cnt="${fin.cash}" data-f="m" data-k="hd.cash"></b></div>
    <div class="mg-chip"><small>${MZ('Vertrauen', 'Trust')}</small><b data-cnt="${mgruiPct(bd.trust)}" data-f="p" data-k="hd.trust"></b></div>
    <div class="mg-chip"><small>${MZ('Fans', 'Fans')}</small><b data-cnt="${mgruiPct(t.fansT != null ? t.fansT : m.fans)}" data-f="p" data-k="hd.fans"></b></div></div>
    <button class="btn mg-bk" id="mgBack" type="button">${MZ('Menü', 'Menu')} ✕</button></header>
    <div class="mg-body"><nav class="mg-nav">${MGRUI_TABS.map(x => `<button class="mg-nb${MGRUI_S.tab === x[0] ? ' on' : ''}" data-t="${x[0]}" type="button"><i>${x[1]}</i><b>${MZ(x[2], x[3])}</b>${mgruiBadge(x[0], m, t)}</button>`).join('')}</nav>
    <main class="mg-main" id="mgMain"><h2 class="mg-h2">${tab[1]} ${MZ(tab[2], tab[3])}</h2><div id="mgTab"></div></main></div></div>`;
  o.querySelectorAll('.mg-nb').forEach(b => b.onclick = () => { MGRUI_S.tab = b.dataset.t; try { Aud.ui('tick'); } catch (e) { /* */ } mgruiRender(); const mm = $('#mgMain'); if (mm) mm.scrollTop = 0; });
  $('#mgBack').onclick = mgrClose;
  if (bd.fired && MGRUI_S.tab !== 'save') { mgruiFiredScreen($('#mgTab')); }
  else { try { MGRUI_R[MGRUI_S.tab]($('#mgTab')); } catch (e) { console.error('mgrui tab', MGRUI_S.tab, e); $('#mgTab').innerHTML = `<div class="mg-card"><p class="mg-bad">⚠ ${mgruiH(e.message)}</p></div>`; } }
  const mm = $('#mgMain'); if (mm) mm.scrollTop = st; const nn = $('.mg-nav'); if (nn) { nn.scrollTop = ns[0]; nn.scrollLeft = ns[1]; }
  const act = nn && nn.querySelector('.on'); if (act && act.scrollIntoView && window.innerWidth <= 800) { try { nn.scrollLeft = act.offsetLeft - 20; } catch (e) { /* */ } }
  mgruiPost(o);
  if (keepD && !document.body.contains(keepD)) MGRUI_S.dlg = null;
}
function mgruiBadge(k, m, t) {
  let n = 0;
  if (k === 'rules') n = ((m.rules && m.rules.votes) || []).filter(v => !v.done && v.my == null).length;
  else if (k === 'spon') n = (mgruiCall('mgrSponsorOffers') || []).length ? 0 : 0;
  else if (k === 'drv') n = (t.drivers || []).filter(id => { const d = m.drivers[id]; return d && d.contract && d.contract.until <= m.season; }).length;
  else if (k === 'board') n = (m.board && m.board.warn) || 0;
  return n ? `<em>${n}</em>` : '';
}
function mgruiFiredScreen(b) {
  b.innerHTML = `<div class="mg-card mg-fired"><h3>🚪 ${MZ('Du wurdest entlassen', 'You have been fired')}</h3><p>${MZ('Der Vorstand hat das Vertrauen verloren. Deine Karriere bei diesem Team ist beendet.', 'The board lost its trust. Your career with this team is over.')}</p>
    <div class="btns"><button class="btn pri" id="fiNew" type="button">${MZ('Neue Karriere', 'New career')}</button><button class="btn" id="fiSave" type="button">${MZ('Spielstände', 'Save games')}</button></div></div>`;
  $('#fiNew').onclick = () => mgruiNewCareer(); $('#fiSave').onclick = () => { MGRUI_S.tab = 'save'; mgruiRender(); };
}
function mgruiNewCareer() {
  mgruiConfirm(MZ('Aktuelle Karriere löschen und neu beginnen? Nicht gespeicherte Fortschritte gehen verloren (vorher einen Slot speichern).', 'Delete the current career and start over? Unsaved progress is lost (save a slot first).'), () => {
    if (mgruiHas('mgrReset')) { const r = mgruiCall('mgrReset'); if (r && r.ok === false) { mgruiToast(r.err, true); return; } }
    MGRUI_S.wiz = null; MGRUI_S.tab = 'dash'; mgruiRender();
  });
}
// ---------- Dialoge ----------
function mgruiDlgClose() { if (MGRUI_S.dlg) { MGRUI_S.dlg.remove(); MGRUI_S.dlg = null; } }
function mgruiDlg(o) {
  mgruiDlgClose(); const host = mgruiOv(); const bg = el('div', 'mg-dlgbg'); bg.innerHTML = `<div class="mg-dlg" role="dialog" aria-modal="true"><h3>${o.title || ''}</h3><div class="mg-dlgb">${o.html || ''}</div><div class="mg-dlgf"></div></div>`;
  const f = bg.querySelector('.mg-dlgf');
  (o.btns || [{ t: MZ('Schließen', 'Close') }]).forEach(b => { const x = el('button', 'btn' + (b.cls ? ' ' + b.cls : ''), b.t); x.type = 'button'; x.onclick = () => { const keep = b.fn && b.fn(bg, x) === false; if (!keep && b.keep !== true) mgruiDlgClose(); }; f.appendChild(x); });
  bg.addEventListener('mousedown', e => { if (e.target === bg) mgruiDlgClose(); });
  host.appendChild(bg); MGRUI_S.dlg = bg; if (o.open) o.open(bg); mgruiPost(bg); return bg;
}
function mgruiConfirm(text, yes, yesTxt) { mgruiDlg({ title: MZ('Bestätigen', 'Confirm'), html: `<p>${text}</p>`, btns: [{ t: MZ('Abbrechen', 'Cancel') }, { t: yesTxt || MZ('Ja, ausführen', 'Yes, do it'), cls: 'pri danger', fn: () => { yes(); } }] }); }
window.addEventListener('keydown', e => {
  const o = $('#mgrOv'); if (!o || o.hidden) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (MGRUI_S.dlg) mgruiDlgClose(); else if (mgruiM() && mgruiMe() || MGRUI_S.wiz) mgrClose(); else mgrClose(); }
}, true);
// ---------- Animation / Nachbearbeitung ----------
function mgruiPost(root) {
  root.querySelectorAll('canvas.mg-lg').forEach(cv => { const t = mgruiTeamOf(cv.dataset.t); if (t) mgruiLogo(cv, t.logo, t.color, t.accent, t.short || t.name); else { const tm = TEAMS.find(x => x.id === cv.dataset.t); if (tm) mgruiLogo(cv, null, tm.color, tm.accent, tm.short); } });
  root.querySelectorAll('[data-cnt]').forEach(n => mgruiCount(n));
  requestAnimationFrame(() => requestAnimationFrame(() => root.querySelectorAll('[data-w]').forEach(n => { n.style.width = n.dataset.w + '%'; })));
  root.querySelectorAll('canvas[data-car]').forEach(cv => { const t = mgruiMe(); if (t) mgruiCar(cv, cv.dataset.col || t.color, cv.dataset.acc || t.accent, cv.dataset.car ? cv.dataset.car.split(',') : []); });
  root.querySelectorAll('canvas[data-trk]').forEach(cv => mgruiTrack(cv, +cv.dataset.trk));
  root.querySelectorAll('canvas[data-radar]').forEach(cv => mgruiRadarC(cv, cv.dataset.radar.split(',').map(Number)));
}
function mgruiFmtV(n, f) { return f === 'm' ? mgruiMoney(n) : f === 'p' ? Math.round(n) + '%' : f === 'd' ? mgruiNum(n, 1) : mgruiNum(n); }
function mgruiCount(n) {
  const to = +n.dataset.cnt || 0, f = n.dataset.f || 'n', k = n.dataset.k || (n.dataset.k = 'c' + Math.random()), from = k in MGRUI_S.prev ? MGRUI_S.prev[k] : 0; MGRUI_S.prev[k] = to;
  if (from === to || window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { n.textContent = mgruiFmtV(to, f); return; }
  const t0 = performance.now(), D = 650; n.textContent = mgruiFmtV(from, f);
  const step = now => { if (!document.body.contains(n)) return; const p = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - p, 3); n.textContent = mgruiFmtV(from + (to - from) * e, f); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
const mgruiBar = (p, label, cls) => `<div class="mg-bar${cls ? ' ' + cls : ''}"><i data-w="${mgruiPct(p)}" style="width:0"></i>${label != null ? `<span>${label}</span>` : ''}</div>`;
const mgruiCnt = (v, f, k) => `<b data-cnt="${+v || 0}" data-f="${f || 'n'}"${k ? ` data-k="${k}"` : ''}>${mgruiFmtV(+v || 0, f)}</b>`;
const mgruiKpi = (label, v, f, k, sub, cls) => `<div class="mg-kpi${cls ? ' ' + cls : ''}"><small>${label}</small>${mgruiCnt(v, f, k)}${sub ? `<em>${sub}</em>` : ''}</div>`;
const mgruiCard = (title, body, cls) => `<section class="mg-card${cls ? ' ' + cls : ''}">${title ? `<h3>${title}</h3>` : ''}${body}</section>`;
const mgruiEmpty = t => `<p class="mg-mute">${t}</p>`;
// ---------- Daten-Normalisierung (tolerant) ----------
function mgruiFinance() { const r = mgruiCall('mgrFinance'); const t = mgruiMe() || {}; const o = (r && r.ok !== false && typeof r === 'object') ? r : {}; const sum = v => v && typeof v === 'object' ? (v.total != null ? +v.total : Object.keys(v).reduce((a, k) => a + (+v[k] || 0), 0)) : +v || 0; return Object.assign({ cash: t.cash || 0, debt: t.debt || 0, cap: 0, capUsed: 0, ledger: t.ledger, ledHist: t.ledHist || [] }, o, { inc: sum(o.inc), exp: sum(o.exp), incO: o.inc, expO: o.exp, net: o.net != null ? o.net : sum(o.inc) - sum(o.exp), cash: o.cash != null ? o.cash : t.cash || 0 }); }
function mgruiStd() {
  const m = mgruiM(), r = mgruiCall('mgrStandings') || {}; const dr = (r.drivers || []).map(x => Array.isArray(x) ? { did: x[0], name: x[1], tid: x[2], pts: x[3], w: x[4], p: x[5] } : { did: x.did || x.id, name: x.name, tid: x.tid || x.team, pts: x.pts || 0, w: x.w || x.wins || 0, p: x.p || x.pods || 0 });
  dr.forEach(x => { const d = mgruiDrvOf(x.did); if (d) { x.name = x.name || mgruiDName(d); x.tid = x.tid || d.team; } });
  const tm = (r.teams || []).map(x => Array.isArray(x) ? { tid: x[0], pts: x[1] } : { tid: x.tid || x.id, pts: x.pts || 0, w: x.w });
  return { drivers: dr, teams: tm, pos: tm.findIndex(x => x.tid === (m && m.me)) + 1 };
}
const mgruiNews = (n, f) => { const r = mgruiCall('mgrNews', n || 30, f); if (Array.isArray(r)) return r; const m = mgruiM(); return (m && m.news || []).slice(-(n || 30)).reverse(); };
function mgruiTrk(i) { return TRACKS[+i] || TRACKS[0]; }
// ---------- Zeichnen: Logo, Auto, Strecke, Radar ----------
function mgruiLogo(cv, lg, c1, c2, nm) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height; g.clearRect(0, 0, W, H); lg = lg || {}; const a = lg.c1 || c1 || '#e8002d', b = lg.c2 || c2 || '#ffd60a', s = lg.shape == null ? 1 : lg.shape, gl = (lg.glyph || (nm || 'F')[0] || 'F').toString().slice(0, 2).toUpperCase();
  g.save(); g.translate(W / 2, H / 2); const R = W * 0.44; g.beginPath();
  if (s === 0) g.arc(0, 0, R, 0, 7);
  else if (s === 1) { g.moveTo(-R, -R * .85); g.lineTo(R, -R * .85); g.lineTo(R, R * .15); g.quadraticCurveTo(R * .9, R * .75, 0, R); g.quadraticCurveTo(-R * .9, R * .75, -R, R * .15); g.closePath(); }
  else if (s === 2) { const r = R * .3; g.moveTo(-R + r, -R); g.arcTo(R, -R, R, R, r); g.arcTo(R, R, -R, R, r); g.arcTo(-R, R, -R, -R, r); g.arcTo(-R, -R, R, -R, r); }
  else if (s === 3) { for (let i = 0; i < 6; i++) { const an = Math.PI / 3 * i - Math.PI / 2; g[i ? 'lineTo' : 'moveTo'](Math.cos(an) * R, Math.sin(an) * R); } g.closePath(); }
  else if (s === 4) { g.moveTo(0, -R); g.lineTo(R, 0); g.lineTo(0, R); g.lineTo(-R, 0); g.closePath(); }
  else { for (let i = 0; i < 10; i++) { const an = Math.PI / 5 * i - Math.PI / 2, rr = i % 2 ? R * .5 : R; g[i ? 'lineTo' : 'moveTo'](Math.cos(an) * rr, Math.sin(an) * rr); } g.closePath(); }
  g.fillStyle = a; g.fill(); g.lineWidth = W * .045; g.strokeStyle = b; g.stroke();
  g.save(); g.clip(); g.fillStyle = b; g.globalAlpha = .28; g.fillRect(-R, R * .2, R * 2, R * .25); g.globalAlpha = 1; g.restore();
  g.fillStyle = b; g.font = `900 ${Math.round(W * (gl.length > 1 ? .34 : .46))}px "Big Shoulders Display", Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(gl, 0, W * .02); g.restore();
}
function mgruiCar(cv, col, acc, parts) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height; g.clearRect(0, 0, W, H); const u = W / 400, has = k => parts.indexOf(k) >= 0;
  g.save(); g.scale(u, u); const y0 = H / u / 2 + 10;
  g.fillStyle = 'rgba(255,255,255,.04)'; g.fillRect(0, y0 + 30, 400, 2);
  const glow = k => has(k) ? (g.shadowColor = acc, g.shadowBlur = 12) : (g.shadowBlur = 0);
  // Unterboden
  glow('floor'); g.fillStyle = has('floor') ? acc : '#222'; g.fillRect(70, y0 + 14, 220, 6); g.shadowBlur = 0;
  // Karosserie
  g.fillStyle = col; g.beginPath(); g.moveTo(40, y0 + 12); g.lineTo(150, y0 - 4); g.lineTo(190, y0 - 22); g.lineTo(240, y0 - 22); g.lineTo(270, y0 - 6); g.lineTo(350, y0 - 2); g.lineTo(350, y0 + 14); g.closePath(); g.fill();
  glow('nose'); g.fillStyle = has('nose') ? acc : col; g.beginPath(); g.moveTo(30, y0 + 12); g.lineTo(80, y0 + 2); g.lineTo(80, y0 + 14); g.closePath(); g.fill(); g.shadowBlur = 0;
  glow('side'); g.fillStyle = has('side') ? acc : '#00000055'; g.fillRect(150, y0 - 4, 70, 12); g.shadowBlur = 0;
  g.fillStyle = acc; g.fillRect(100, y0 + 4, 150, 3);
  // Cockpit / Halo
  g.fillStyle = '#10131a'; g.beginPath(); g.arc(205, y0 - 20, 10, Math.PI, 0); g.fill(); glow('halo'); g.strokeStyle = has('halo') ? acc : '#8b92a1'; g.lineWidth = 3; g.beginPath(); g.arc(205, y0 - 20, 14, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); g.shadowBlur = 0;
  // Flügel
  glow('fw'); g.fillStyle = has('fw') ? acc : '#e9edf5'; g.fillRect(14, y0 + 14, 56, 5); g.fillRect(14, y0 + 6, 5, 13); g.shadowBlur = 0;
  glow('rw'); g.fillStyle = has('rw') ? acc : '#e9edf5'; g.fillRect(320, y0 - 24, 46, 6); g.fillRect(350, y0 - 24, 5, 38); g.shadowBlur = 0;
  glow('diff'); g.fillStyle = has('diff') ? acc : '#444'; g.beginPath(); g.moveTo(290, y0 + 20); g.lineTo(350, y0 + 8); g.lineTo(350, y0 + 20); g.closePath(); g.fill(); g.shadowBlur = 0;
  // Räder
  [[85, 14], [300, 16]].forEach(([x, r]) => { g.fillStyle = '#0b0c10'; g.beginPath(); g.arc(x, y0 + 22, r + 6, 0, 7); g.fill(); g.strokeStyle = '#333'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#888'; g.beginPath(); g.arc(x, y0 + 22, r - 6, 0, 7); g.fill(); g.fillStyle = acc; g.fillRect(x - r - 5, y0 + 22 - 1.5, 6, 3); });
  g.restore();
}
function mgruiTrack(cv, ti) {
  const tk = mgruiTrk(ti), g = cv.getContext('2d'), W = cv.width, H = cv.height; g.clearRect(0, 0, W, H); const p = tk.pts || []; if (!p.length) return;
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; p.forEach(q => { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); });
  const pad = 14, sc = Math.min((W - pad * 2) / (x1 - x0 || 1), (H - pad * 2) / (y1 - y0 || 1)), ox = (W - (x1 - x0) * sc) / 2 - x0 * sc, oy = (H - (y1 - y0) * sc) / 2 - y0 * sc;
  g.lineJoin = 'round'; g.lineCap = 'round'; const path = () => { g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0] * sc + ox, q[1] * sc + oy)); g.closePath(); };
  g.strokeStyle = '#000'; g.lineWidth = 11; path(); g.stroke(); g.strokeStyle = '#3a4050'; g.lineWidth = 8; path(); g.stroke(); g.strokeStyle = getComputedStyle(cv).getPropertyValue('--tc') || '#e8002d'; g.lineWidth = 2; path(); g.stroke();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(p[0][0] * sc + ox, p[0][1] * sc + oy, 4, 0, 7); g.fill();
}
function mgruiRadarSvg(vals, labels, col, size) {
  const n = vals.length, R = size / 2 - 34, c = size / 2, pt = (i, r) => { const a = Math.PI * 2 * i / n - Math.PI / 2; return [c + Math.cos(a) * r, c + Math.sin(a) * r]; };
  let s = `<svg class="mg-radar" viewBox="-40 0 ${size + 80} ${size}">`;
  [0.25, 0.5, 0.75, 1].forEach(k => { s += `<polygon points="${vals.map((_, i) => pt(i, R * k).join(',')).join(' ')}" fill="none" stroke="#2a2f3b"/>`; });
  vals.forEach((_, i) => { const p = pt(i, R); s += `<line x1="${c}" y1="${c}" x2="${p[0]}" y2="${p[1]}" stroke="#2a2f3b"/>`; const l = pt(i, R + 18); s += `<text x="${l[0]}" y="${l[1]}" text-anchor="middle" dominant-baseline="middle" class="rl">${labels[i]}</text>`; });
  s += `<polygon points="${vals.map((v, i) => pt(i, R * mgruiClamp(v, 0, 100) / 100).join(',')).join(' ')}" fill="${col}" fill-opacity=".28" stroke="${col}" stroke-width="2"/>`;
  vals.forEach((v, i) => { const p = pt(i, R * mgruiClamp(v, 0, 100) / 100); s += `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="${col}"><title>${labels[i]}: ${Math.round(v)}</title></circle>`; });
  return s + '</svg>';
}
function mgruiRadarC() { /* Radar läuft über SVG */ }
// ---------- Diagramme (SVG) ----------
function mgruiLine(series, o) {
  o = o || {}; const W = o.w || 560, H = o.h || 200, L = o.fmt ? 58 : 42, B = 24, Tp = 12, Rr = 10; let mx = -1e18, mn = 1e18, N = 0;
  series.forEach(s => { N = Math.max(N, s.d.length); s.d.forEach(v => { if (v != null && isFinite(v)) { mx = Math.max(mx, v); mn = Math.min(mn, v); } }); });
  if (!N || mx < mn) return mgruiEmpty(MZ('Noch keine Daten.', 'No data yet.'));
  if (o.zero) mn = Math.min(0, mn); if (o.min != null) mn = o.min; if (o.max != null) mx = o.max; if (mx === mn) { mx += 1; mn -= 1; }
  if (o.int) { mn = o.min != null ? o.min : Math.floor(mn); mx = o.max != null ? o.max : Math.max(mn + 1, Math.ceil(mx)); } else if (!o.max) { const pad = (mx - mn) * .08; mx += pad; if (o.min == null && !o.zero) mn -= pad; }
  const X = i => L + (N <= 1 ? (W - L - Rr) / 2 : i * (W - L - Rr) / (N - 1)), Y = v => o.rev ? Tp + (v - mn) / (mx - mn) * (H - B - Tp) : H - B - (v - mn) / (mx - mn) * (H - B - Tp), fm = o.fmt === mgruiMC ? (v => mgruiMC(v, mx - mn < 3e6 ? 2 : mx - mn < 3e7 ? 1 : 0)) : (o.fmt || (v => mgruiNum(v)));
  let s = `<svg class="mg-chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">`;
  const TK = o.int ? Math.max(1, Math.min(4, Math.round(mx - mn))) : 4; for (let i = 0; i <= TK; i++) { const v = mn + (mx - mn) * i / TK, y = Y(v); s += `<line x1="${L}" x2="${W - Rr}" y1="${y}" y2="${y}" stroke="#232733"/><text x="${L - 6}" y="${y}" text-anchor="end" dominant-baseline="middle" class="al">${fm(v)}</text>`; }
  if (mn < 0 && mx > 0) s += `<line x1="${L}" x2="${W - Rr}" y1="${Y(0)}" y2="${Y(0)}" stroke="#56607a" stroke-dasharray="3 3"/>`;
  const labs = o.labels || []; const stepL = Math.max(1, Math.ceil(N / 10));
  for (let i = 0; i < N; i += stepL) if (labs[i] != null) s += `<text x="${X(i)}" y="${H - 6}" text-anchor="middle" class="al">${labs[i]}</text>`;
  series.forEach((sr, si) => {
    const pts = sr.d.map((v, i) => v == null ? null : [X(i), Y(v)]).filter(Boolean); if (!pts.length) return; const c = sr.c || '#ffd60a';
    if (si === 0 && o.area !== false && pts.length > 1) s += `<path d="M${pts[0][0]},${H - B} L${pts.map(p => p.join(',')).join(' L')} L${pts[pts.length - 1][0]},${H - B} Z" fill="${c}" fill-opacity=".12"/>`;
    s += `<path d="M${pts.map(p => p.join(',')).join(' L')}" fill="none" stroke="${c}" stroke-width="2.4" stroke-linejoin="round" class="mg-ln"/>`;
    sr.d.forEach((v, i) => { if (v != null) s += `<circle cx="${X(i)}" cy="${Y(v)}" r="${N > 30 ? 2 : 3.4}" fill="${c}"><title>${sr.n ? sr.n + ' · ' : ''}${labs[i] != null ? labs[i] + ': ' : ''}${fm(v)}</title></circle>`; });
  });
  s += '</svg>';
  if (series.length > 1 || (series[0] && series[0].n)) s += `<div class="mg-leg">${series.map(x => `<span><i style="background:${x.c}"></i>${x.n || ''}</span>`).join('')}</div>`;
  return s;
}
function mgruiStack(items, o) { // items: [{l, a:[v..]}], cols
  o = o || {}; const W = o.w || 560, H = o.h || 200, L = 52, B = 24, Tp = 10, cols = o.cols || ['#36d17a', '#ffd60a', '#4f7dff', '#ff8a1f', '#c06bff', '#2fb7ff', '#ff5a4a'];
  const tot = items.map(x => x.a.reduce((p, c) => p + Math.max(0, c), 0)), mx = Math.max(1, ...tot), bw = (W - L - 10) / Math.max(1, items.length), fm = o.fmt || (v => mgruiMoney(v));
  let s = `<svg class="mg-chart" viewBox="0 0 ${W} ${H}">`; for (let i = 0; i <= 4; i++) { const y = H - B - (H - B - Tp) * i / 4; s += `<line x1="${L}" x2="${W - 8}" y1="${y}" y2="${y}" stroke="#232733"/><text x="${L - 6}" y="${y}" text-anchor="end" dominant-baseline="middle" class="al">${fm(mx * i / 4)}</text>`; }
  items.forEach((it, i) => { let y = H - B; const x = L + i * bw + bw * .15; it.a.forEach((v, j) => { const h = Math.max(0, v) / mx * (H - B - Tp); y -= h; if (h > 0) s += `<rect x="${x}" y="${y}" width="${bw * .7}" height="${h}" fill="${cols[j % cols.length]}"><title>${(o.names && o.names[j]) || ''}: ${fm(v)}</title></rect>`; }); if (i % Math.ceil(items.length / 10) === 0) s += `<text x="${x + bw * .35}" y="${H - 6}" text-anchor="middle" class="al">${it.l}</text>`; });
  s += '</svg>'; if (o.names) s += `<div class="mg-leg">${o.names.map((n, j) => `<span><i style="background:${cols[j % cols.length]}"></i>${n}</span>`).join('')}</div>`; return s;
}
function mgruiDonut(items, o) {
  o = o || {}; const tot = items.reduce((a, b) => a + Math.max(0, b.v), 0) || 1, R = 54, C = 2 * Math.PI * R; let off = 0, s = `<svg class="mg-donut" viewBox="0 0 140 140"><circle cx="70" cy="70" r="${R}" fill="none" stroke="#1d212b" stroke-width="20"/>`;
  items.forEach(it => { const l = Math.max(0, it.v) / tot * C; s += `<circle cx="70" cy="70" r="${R}" fill="none" stroke="${it.c}" stroke-width="20" stroke-dasharray="${l} ${C - l}" stroke-dashoffset="${-off}" transform="rotate(-90 70 70)"><title>${it.n}: ${o.fmt ? o.fmt(it.v) : Math.round(it.v / tot * 100) + '%'}</title></circle>`; off += l; });
  return s + `<text x="70" y="70" text-anchor="middle" dominant-baseline="middle" class="dc">${o.center || ''}</text></svg><div class="mg-leg">${items.map(x => `<span><i style="background:${x.c}"></i>${x.n} ${o.fmt ? o.fmt(x.v) : Math.round(x.v / tot * 100) + '%'}</span>`).join('')}</div>`;
}
const mgruiGauge = (v, label) => { const p = mgruiPct(v), a = Math.PI * (1 - p / 100), x = 100 + Math.cos(a) * 70, y = 100 - Math.sin(a) * 70, col = p > 66 ? '#36d17a' : p > 33 ? '#ffd60a' : '#ff5a4a'; return `<svg class="mg-gauge" viewBox="0 0 200 120"><path d="M30,100 A70,70 0 0 1 170,100" fill="none" stroke="#1d212b" stroke-width="16" stroke-linecap="round"/><path d="M30,100 A70,70 0 0 1 ${x},${y}" fill="none" stroke="${col}" stroke-width="16" stroke-linecap="round" class="mg-gp"/><text x="100" y="92" text-anchor="middle" class="gv">${p}</text><text x="100" y="112" text-anchor="middle" class="al">${label || ''}</text></svg>`; };
const mgruiPips = (n, max) => `<span class="mg-pips">${Array.from({ length: max || 5 }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
function mgruiTable(head, rows, cls) { return `<div class="mg-tw"><table class="mg-tb${cls ? ' ' + cls : ''}"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr${r.cls ? ` class="${r.cls}"` : ''}>${(r.c || r).map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; }
// ---------- Start-Assistent ----------
const MGRUI_DIFF = [[1, 'Einfach', 'Easy', 'Mehr Startkapital, geduldiger Vorstand.', 'More starting cash, patient board.'], [2, 'Normal', 'Normal', 'Ausgewogene Herausforderung.', 'Balanced challenge.'], [3, 'Schwer', 'Hard', 'Knappes Budget, strenger Vorstand, starke KI.', 'Tight budget, strict board, strong AI.']];
function mgruiTeamPreview(i) {
  const t = TEAMS[i], str = mgruiClamp((t.pace - 0.86) / 0.13, 0, 1), rank = TEAMS.filter(x => x.pace > t.pace).length;
  const inf = mgruiCall('mgrTeamInfo', t.id); const o = inf && typeof inf === 'object' ? inf : {};
  const budget = o.budget != null ? o.budget : Math.round((55 + str * 135) * 1e6), goalDe = rank < 2 ? 'Weltmeisterschaft' : rank < 4 ? 'Podium in der WM' : rank < 7 ? 'Top 6' : 'Top 10 / Punkte', goalEn = rank < 2 ? 'World championship' : rank < 4 ? 'Championship podium' : rank < 7 ? 'Top 6' : 'Top 10 / points';
  return { str: o.strength != null ? o.strength : Math.round(str * 100), budget, goal: o.goal || MZ(goalDe, goalEn), est: o.budget == null, rank: rank + 1 };
}
function mgruiWizard(o) {
  const W = MGRUI_S.wiz || (MGRUI_S.wiz = { step: 0, mode: 'take', ti: 0, name: '', short: '', color: '#e8002d', accent: '#ffd60a', logo: { shape: 1, glyph: '', c1: '#e8002d', c2: '#ffd60a' }, replace: TEAMS.length - 1, diff: 2 });
  mgruiTheme(o, W.mode === 'found' ? W.color : (TEAMS[W.ti] || TEAMS[0]).color, W.mode === 'found' ? W.accent : (TEAMS[W.ti] || TEAMS[0]).accent);
  const slots = mgruiHas('mgrSlots') ? (mgruiCall('mgrSlots') || []) : [];
  const diffH = `<div class="mg-diff">${MGRUI_DIFF.map(d => `<button type="button" class="mg-dbtn${W.diff === d[0] ? ' on' : ''}" data-d="${d[0]}"><b>${MZ(d[1], d[2])}</b><small>${MZ(d[3], d[4])}</small></button>`).join('')}</div>`;
  let body;
  if (W.mode === 'take') {
    body = `<div class="mg-teams">${TEAMS.map((t, i) => { const p = mgruiTeamPreview(i); return `<button type="button" class="mg-tcard${W.ti === i ? ' on' : ''}" data-i="${i}" style="--c:${t.color};--a:${t.accent}"><canvas class="mg-lg" data-t="${t.id}" width="96" height="96"></canvas>
      <div class="ti"><b>${mgruiH(t.name)}</b><small>#${p.rank} · ${MZ('Ziel', 'Goal')}: ${mgruiH(p.goal)}</small></div>
      <div class="st"><span>${MZ('Stärke', 'Strength')}</span>${mgruiBar(p.str, p.str + '')}</div>
      <div class="bu"><span>${MZ('Budget', 'Budget')}${p.est ? ' ≈' : ''}</span><b>${mgruiMoney(p.budget)}</b></div>
      <div class="dr">${t.drivers.map(d => `<i>${mgruiH(d.tla)} <small>${Math.round(d.skill * 100)}</small></i>`).join('')}</div></button>`; }).join('')}</div>`;
  } else {
    const L = W.logo, pv = { short: W.short || 'XYZ' };
    body = `<div class="mg-found"><div class="mg-card"><h3>${MZ('Teamdaten', 'Team data')}</h3>
      <label class="mg-fl">${MZ('Teamname', 'Team name')}<input id="wzName" maxlength="26" value="${mgruiH(W.name)}" placeholder="${MZ('z. B. Nordlicht Racing', 'e.g. Northern Lights Racing')}"></label>
      <label class="mg-fl">${MZ('Kürzel (2–4 Zeichen)', 'Short name (2–4 chars)')}<input id="wzShort" maxlength="4" value="${mgruiH(W.short)}" placeholder="NLR"></label>
      <div class="mg-row2"><label class="mg-fl">${MZ('Teamfarbe', 'Team colour')}<input type="color" id="wzC1" value="${W.color}"></label><label class="mg-fl">${MZ('Akzentfarbe', 'Accent colour')}<input type="color" id="wzC2" value="${W.accent}"></label></div>
      <label class="mg-fl">${MZ('Ersetzt dieses Team im Starterfeld', 'Replaces this team on the grid')}<select id="wzRep">${TEAMS.map((t, i) => `<option value="${t.id}"${W.replace === i ? ' selected' : ''}>${mgruiH(t.name)} (#${mgruiTeamPreview(i).rank})</option>`).join('')}</select></label>
      <p class="mg-mute">${MZ('Neues Team: kleines Budget, junge Fahrer, geringes Ansehen – die Herausforderung beginnt ganz unten.', 'New team: small budget, young drivers, low reputation – the challenge starts at the bottom.')}</p></div>
      <div class="mg-card"><h3>${MZ('Logo-Editor', 'Logo editor')}</h3><div class="mg-logoed"><canvas id="wzLogo" width="220" height="220"></canvas><div class="mg-lctl">
        <div class="mg-shapes">${[0, 1, 2, 3, 4, 5].map(s => `<button type="button" class="mg-shp${L.shape === s ? ' on' : ''}" data-s="${s}"><canvas width="44" height="44" data-shp="${s}"></canvas></button>`).join('')}</div>
        <label class="mg-fl">${MZ('Glyphe (1–2 Zeichen)', 'Glyph (1–2 chars)')}<input id="wzGl" maxlength="2" value="${mgruiH(L.glyph)}" placeholder="${mgruiH((W.name || 'F')[0].toUpperCase())}"></label>
        <div class="mg-glyphs">${['⚡', '★', '▲', 'X', 'R', 'V', 'Ω', 'Σ', 'M', 'N'].map(g => `<button type="button" class="mg-gb" data-g="${g}">${g}</button>`).join('')}</div>
        <div class="mg-row2"><label class="mg-fl">${MZ('Logo-Füllung', 'Logo fill')}<input type="color" id="wzL1" value="${L.c1}"></label><label class="mg-fl">${MZ('Logo-Rand', 'Logo outline')}<input type="color" id="wzL2" value="${L.c2}"></label></div>
        <button type="button" class="btn" id="wzSync">${MZ('Teamfarben übernehmen', 'Use team colours')}</button></div></div></div>
      <div class="mg-card"><h3>${MZ('Lackierungsvorschau', 'Livery preview')}</h3><canvas id="wzCar" width="440" height="140" class="mg-carcv"></canvas><div class="mg-prevtag"><canvas id="wzTag" width="64" height="64" class="mg-lg"></canvas><b>${mgruiH(W.name || MZ('Dein Team', 'Your team'))}</b><span>${mgruiH((W.short || 'XYZ').toUpperCase())}</span></div></div></div>`;
  }
  o.innerHTML = `<div class="mg-wrap mg-wz"><header class="mg-hd"><div class="mg-ti"><b>🏎 F1 EMPIRE</b><small>${MZ('Teammanager – Neue Karriere', 'Team manager – new career')}</small></div><button class="btn mg-bk" id="mgBack" type="button">${MZ('Menü', 'Menu')} ✕</button></header>
    <div class="mg-wzbody"><div class="mg-seg"><button type="button" class="${W.mode === 'take' ? 'on' : ''}" data-m="take"><b>🏁 ${MZ('Bestehendes Team übernehmen', 'Take over an existing team')}</b><small>${MZ('Elf Teams der Startaufstellung', 'Eleven teams from the grid')}</small></button>
      <button type="button" class="${W.mode === 'found' ? 'on' : ''}" data-m="found"><b>🌱 ${MZ('Neues Team gründen', 'Found a new team')}</b><small>${MZ('Eigenes Logo, Farben, Name', 'Own logo, colours, name')}</small></button></div>
      ${body}<div class="mg-card"><h3>${MZ('Schwierigkeit', 'Difficulty')}</h3>${diffH}</div>
      <div class="mg-wzf"><button class="btn pri big" id="wzGo" type="button">🚀 ${MZ('Karriere starten', 'Start career')}</button>${slots.length ? `<button class="btn" id="wzLoad" type="button">💾 ${MZ('Spielstand laden', 'Load save')} (${slots.length})</button>` : ''}${mgruiHas('mgrImport') || true ? `<button class="btn" id="wzImp" type="button">⬆ ${MZ('JSON importieren', 'Import JSON')}</button>` : ''}</div></div></div>`;
  $('#mgBack').onclick = mgrClose;
  o.querySelectorAll('.mg-seg button').forEach(b => b.onclick = () => { W.mode = b.dataset.m; mgruiRender(); });
  o.querySelectorAll('.mg-tcard').forEach(b => b.onclick = () => { W.ti = +b.dataset.i; mgruiRender(); });
  o.querySelectorAll('.mg-dbtn').forEach(b => b.onclick = () => { W.diff = +b.dataset.d; mgruiRender(); });
  if (W.mode === 'found') {
    const L = W.logo, paint = () => { const cv = $('#wzLogo'); if (!cv) return; mgruiLogo(cv, L, W.color, W.accent, W.name || 'F'); mgruiCar($('#wzCar'), W.color, W.accent, ['fw', 'rw']); mgruiLogo($('#wzTag'), L, W.color, W.accent, W.name || 'F'); o.querySelectorAll('[data-shp]').forEach(c => mgruiLogo(c, { shape: +c.dataset.shp, glyph: L.glyph, c1: L.c1, c2: L.c2 }, W.color, W.accent, W.name || 'F')); mgruiTheme(o, W.color, W.accent); };
    const bind = (id, k, tgt, up) => { const e = $('#' + id); e.oninput = () => { (tgt || W)[k] = up ? e.value.toUpperCase() : e.value; paint(); const t = $('.mg-prevtag b'); if (t) t.textContent = W.name || MZ('Dein Team', 'Your team'); const s = $('.mg-prevtag span'); if (s) s.textContent = (W.short || 'XYZ').toUpperCase(); }; };
    bind('wzName', 'name'); bind('wzShort', 'short', null, true); bind('wzC1', 'color'); bind('wzC2', 'accent'); bind('wzGl', 'glyph', L, true); bind('wzL1', 'c1', L); bind('wzL2', 'c2', L);
    $('#wzRep').onchange = e => { W.replace = TEAMS.findIndex(t => t.id === e.target.value); };
    o.querySelectorAll('.mg-shp').forEach(b => b.onclick = () => { L.shape = +b.dataset.s; o.querySelectorAll('.mg-shp').forEach(x => x.classList.toggle('on', x === b)); paint(); });
    o.querySelectorAll('.mg-gb').forEach(b => b.onclick = () => { L.glyph = b.dataset.g; $('#wzGl').value = L.glyph; paint(); });
    $('#wzSync').onclick = () => { L.c1 = W.color; L.c2 = W.accent; $('#wzL1').value = L.c1; $('#wzL2').value = L.c2; paint(); };
    paint();
  }
  $('#wzGo').onclick = () => {
    let opts;
    if (W.mode === 'take') opts = { mode: 'take', teamId: TEAMS[W.ti].id, difficulty: W.diff, diff: W.diff };
    else {
      const nm = (W.name || '').trim(), sh = (W.short || '').trim().toUpperCase();
      if (nm.length < 3) { mgruiToast(MZ('Bitte einen Teamnamen mit mindestens 3 Zeichen eingeben.', 'Please enter a team name of at least 3 characters.'), true); return; }
      if (sh.length < 2) { mgruiToast(MZ('Bitte ein Kürzel mit 2–4 Zeichen eingeben.', 'Please enter a short name of 2–4 characters.'), true); return; }
      opts = { mode: 'found', name: nm, short: sh, color: W.color, accent: W.accent, logo: { shape: W.logo.shape, glyph: (W.logo.glyph || nm[0]).toUpperCase(), c1: W.logo.c1, c2: W.logo.c2 }, replaceId: TEAMS[W.replace].id, difficulty: W.diff, diff: W.diff };
    }
    const r = mgruiCall('mgrNew', opts);
    if (r === undefined) { mgruiToast(MZ('Der Manager-Kern ist noch nicht verfügbar.', 'The manager core is not available yet.'), true); return; }
    if (r && r.ok === false) { mgruiToast(r.err || 'Fehler', true); return; }
    MGRUI_S.wiz = null; MGRUI_S.tab = 'dash'; MGRUI_S.prev = {}; mgruiToast(MZ('Willkommen im Team!', 'Welcome to the team!')); mgruiRender();
  };
  const ld = $('#wzLoad'); if (ld) ld.onclick = () => mgruiSlotDlg();
  $('#wzImp').onclick = () => mgruiImport();
  mgruiPost(o);
}
function mgruiSlotDlg() {
  const sl = mgruiCall('mgrSlots') || [];
  mgruiDlg({ title: MZ('Spielstand laden', 'Load save'), html: sl.map(s => `<div class="mg-slot"><div><b>${mgruiH(s.name)}</b><small>${mgruiH(s.desc || '')} · ${s.t ? new Date(s.t).toLocaleString(langInfo().loc) : ''}</small></div><button class="btn pri" data-id="${mgruiH(s.id)}" type="button">${MZ('Laden', 'Load')}</button></div>`).join('') || mgruiEmpty(MZ('Keine Spielstände.', 'No saves.')),
    open: bg => bg.querySelectorAll('[data-id]').forEach(b => b.onclick = () => { const r = mgruiCall('mgrLoad', b.dataset.id); if (r && r.ok === false) { mgruiToast(r.err, true); return; } mgruiDlgClose(); MGRUI_S.wiz = null; MGRUI_S.prev = {}; mgruiRender(); }) });
}
// ---------- Tab: Dashboard ----------
const mgruiGoalP = g => g.prog != null ? (g.prog <= 1 ? g.prog * 100 : g.prog) : g.done ? 100 : 0;
const mgruiGoalT = g => g.txt || g.text || g.name || g.label || '';
function mgruiNextRace() { const c = mgruiCall('mgrCalendar') || []; return c.find(x => !x.done) || null; }
function mgruiOvr(d) { const a = d && d.attr || {}; return Math.round(((a.speed || 0) * 1.4 + (a.cons || 0) + (a.exp || 0) * .6 + (a.wet || 0) * .5 + (a.iq || 0) * .5) / 4); }
function mgruiRating(t) { const c = t.car || {}; return Math.round(MGRUI_AREAS.reduce((a, x) => a + (c[x[0]] || 0), 0) / MGRUI_AREAS.length); }
MGRUI_R.dash = function (b) {
  const m = mgruiM(), t = mgruiMe(), fin = mgruiFinance(), std = mgruiStd(), nr = mgruiNextRace(), bd = mgruiCall('mgrBoard') || m.board || {}, news = mgruiNews(6);
  const mor = (t.drivers || []).map(id => (mgruiDrvOf(id) || {}).morale || 0), am = mor.length ? mor.reduce((a, c) => a + c, 0) / mor.length : 0, myP = (t.season && t.season.pts) || 0, rating = mgruiRating(t);
  const hist = (t.ledHist || fin.ledHist || []), sH = (m.hist && m.hist.seasons) || [], vis = (t.parts || []).filter(p => p.ok !== false).map(p => p.visual);
  const goals = bd.goals || [];
  b.innerHTML = `<div class="mg-kpis">${mgruiKpi(MZ('Kasse', 'Cash'), fin.cash, 'm', 'd.cash', MZ('Prognose ', 'Forecast ') + mgruiMoney(fin.forecast != null ? fin.forecast : fin.net), fin.cash < 0 ? 'neg' : '')}
    ${mgruiKpi(MZ('WM-Platz (Team)', 'Standing (team)'), std.pos || (t.season && t.season.pos) || 0, 'n', 'd.pos', myP + ' ' + MZ('Punkte', 'points'))}
    ${mgruiKpi(MZ('Autowertung', 'Car rating'), rating, 'n', 'd.rat', MZ('Zuverlässigkeit ', 'Reliability ') + mgruiPct(t.reliab) + '%')}
    ${mgruiKpi(MZ('Vorstandsvertrauen', 'Board trust'), mgruiPct(bd.trust), 'p', 'd.tr', MZ('Verwarnungen ', 'Warnings ') + (bd.warn || 0) + '/3')}
    ${mgruiKpi(MZ('Fanbasis', 'Fan base'), mgruiPct(t.fansT != null ? t.fansT : m.fans), 'p', 'd.fan')}
    ${mgruiKpi(MZ('Fahrermoral', 'Driver morale'), am, 'p', 'd.mor')}</div>
    <div class="mg-grid">
    ${mgruiCard('🏁 ' + MZ('Nächstes Rennen', 'Next race'), nr ? (() => { const tk = mgruiTrk(nr.trk); return `<div class="mg-next"><canvas data-trk="${nr.trk}" width="260" height="170" class="mg-trkcv"></canvas><div><b class="big">${mgruiH(tk.circuit || tk.id)}</b><p class="mg-mute">${mgruiH(tk.city || '')}, ${mgruiH(tk.country || '')} · ${tk.km} km · ${tk.turns} ${MZ('Kurven', 'turns')}</p>
      <p>${MZ('Lauf', 'Round')} <b>${nr.round + 1}/24</b> ${nr.sprint ? '<span class="mg-tag warn">Sprint</span>' : ''}${nr.date ? ' · ' + mgruiH(nr.date) : ''}</p><div class="btns"><button class="btn pri" data-go="wk" type="button">🏁 ${MZ('Zum Rennwochenende', 'To race weekend')}</button></div></div></div>`; })()
      : `<p>${m.phase === 'offseason' ? MZ('Saisonpause – Verträge, Regeln und Entwicklung für die nächste Saison planen.', 'Off-season – plan contracts, rules and development for next season.') : MZ('Alle Rennen der Saison sind gefahren.', 'All races of the season are done.')}</p><div class="btns"><button class="btn pri" data-go="wk" type="button">${m.phase === 'offseason' ? MZ('Zur Zwischensaison', 'To off-season') : MZ('Saison abschließen', 'Close season')}</button></div>`)}
    ${mgruiCard('🏎 ' + MZ('Fahrzeug', 'Car'), `<canvas data-car="${vis.join(',')}" width="440" height="110" class="mg-carcv"></canvas>${MGRUI_AREAS.map(a => `<div class="mg-rw"><span>${a[1]} ${MZ(a[2], a[3])}</span>${mgruiBar(t.car[a[0]], '')}${mgruiCnt(t.car[a[0]], 'd', 'd.car.' + a[0])}</div>`).join('')}`)}
    ${mgruiCard('🎯 ' + MZ('Saisonziele', 'Season goals'), goals.length ? goals.map(g => `<div class="mg-goal${g.done ? ' ok' : ''}"><span>${g.done ? '✔' : '◎'} ${mgruiH(mgruiGoalT(g))}</span>${mgruiBar(mgruiGoalP(g), Math.round(mgruiGoalP(g)) + '%', g.done ? 'ok' : '')}</div>`).join('') : mgruiEmpty(MZ('Keine Ziele gesetzt.', 'No goals set.')))}
    ${mgruiCard('📰 ' + MZ('Kurznews', 'Headlines'), news.length ? `<ul class="mg-news">${news.slice(0, 6).map(n => `<li><small>${mgruiH(n.t || '')}</small>${mgruiH(n.txt)}</li>`).join('')}</ul><button class="btn" data-go="news" type="button">${MZ('Alle Nachrichten', 'All news')}</button>` : mgruiEmpty(MZ('Noch keine Nachrichten.', 'No news yet.')))}
    ${mgruiCard('💶 ' + MZ('Kassenverlauf', 'Cash history'), mgruiLine([{ n: MZ('Kasse', 'Cash'), c: '#36d17a', d: hist.map(h => h.cash).concat([fin.cash]) }], { labels: hist.map(h => h.y).concat(['⟳']), fmt: mgruiMC, h: 170 }))}
    ${mgruiCard('🏆 ' + MZ('Platzierungen (Saisons)', 'Finishing positions'), sH.length ? mgruiLine([{ n: MZ('Team-Platz', 'Team position'), c: '#ffd60a', d: sH.map(s => s.me && s.me.pos) }], { labels: sH.map(s => s.year), rev: true, min: 1, max: 11, int: true, fmt: v => Math.round(v), h: 170 }) : mgruiEmpty(MZ('Nach der ersten Saison siehst du hier deine Entwicklung.', 'After the first season your progress shows up here.')))}
    ${mgruiCard('📋 ' + MZ('Tabelle', 'Standings'), mgruiTable([MZ('Fahrer', 'Driver'), 'Team', 'Pkt'], std.drivers.slice(0, 5).map(x => ({ cls: x.tid === m.me ? 'me' : '', c: [mgruiH(x.name), mgruiH(mgruiTName(x.tid)), x.pts] }))) + mgruiTable([MZ('Konstrukteure', 'Constructors'), 'Pkt'], std.teams.slice(0, 5).map(x => ({ cls: x.tid === m.me ? 'me' : '', c: [mgruiH(mgruiTName(x.tid)), x.pts] }))))}
    ${mgruiCard('🔧 ' + MZ('Laufende Projekte', 'Running projects'), (t.proj || []).length ? t.proj.map(p => `<div class="mg-goal"><span>${mgruiH(p.name)} <small class="mg-mute">${MZ('noch', 'in')} ${p.left} ${MZ('Rennen', 'races')}${p.delayed ? ' ⚠' : ''}</small></span>${mgruiBar(100 * (p.total - p.left) / Math.max(1, p.total), p.left > 0 ? '' : '🏭')}</div>`).join('') : mgruiEmpty(MZ('Kein Entwicklungsprojekt aktiv.', 'No development project running.')) + `<button class="btn" data-go="dev" type="button">${MZ('Entwicklung öffnen', 'Open development')}</button>`)}
    </div>`;
  b.querySelectorAll('[data-go]').forEach(x => x.onclick = () => { MGRUI_S.tab = x.dataset.go; mgruiRender(); });
};
// ---------- Tab: Fahrer ----------
const mgruiPersN = k => { const p = MGRUI_PERS[k]; return p ? MZ(p[0], p[1]) : (k || '–'); };
const mgruiYears = (d, m) => d.contract ? Math.max(0, d.contract.until - m.season + (m.phase === 'offseason' ? 0 : 1)) : 0;
function mgruiDrvCard(d, m, sel, tag) {
  const att = d.attr || {};
  return `<button type="button" class="mg-dc${sel ? ' on' : ''}" data-d="${d.id}"><div class="nm"><b>#${d.num} ${mgruiH(d.first)} ${mgruiH(d.last)}</b><small>${mgruiH(d.nat || '')} · ${d.age} ${MZ('J.', 'y')}${tag ? ' · ' + tag : ''}</small></div><div class="ov2"><i>${mgruiOvr(d)}</i><small>OVR</small></div>
    <div class="mr">${mgruiBar(d.morale, '', d.morale < 35 ? 'bad' : d.morale > 70 ? 'ok' : '')}<small>${MZ('Moral', 'Morale')} ${mgruiPct(d.morale)}</small></div><small class="ct">${d.contract ? mgruiMoney(d.contract.salary) + ' · ' + MZ('bis ', 'to ') + d.contract.until : MZ('kein Vertrag', 'no contract')}</small></button>`;
}
MGRUI_R.drv = function (b) {
  const m = mgruiM(), t = mgruiMe(), ids = (t.drivers || []).concat(t.reserve ? [t.reserve] : []);
  if (!MGRUI_S.drvSel || ids.indexOf(MGRUI_S.drvSel) < 0) MGRUI_S.drvSel = ids[0];
  const d = mgruiDrvOf(MGRUI_S.drvSel), isMain = d && (t.drivers || []).indexOf(d.id) >= 0, other = isMain ? (t.drivers || []).find(x => x !== d.id) : null;
  let det = mgruiEmpty(MZ('Kein Fahrer ausgewählt.', 'No driver selected.'));
  if (d) {
    const a = d.attr || {}, st = m.hist && m.hist.drv && m.hist.drv[d.id] || {}, car = st.career || [], pn = d.pers || {}, w = d.wants || {}, yl = mgruiYears(d, m), form = d.form || [], rv = d.rival && mgruiDrvOf(d.rival);
    det = `<div class="mg-dh"><div><h3>#${d.num} ${mgruiH(d.first)} ${mgruiH(d.last)} <small>${mgruiH(d.tla)}</small></h3><p class="mg-mute">${mgruiH(d.nat || '')} · ${d.age} ${MZ('Jahre', 'years')} · ${isMain ? MZ('Stammfahrer', 'Race driver') : MZ('Ersatzfahrer', 'Reserve')}${rv ? ' · ' + MZ('Rivale: ', 'Rival: ') + mgruiH(mgruiDName(rv)) : ''}</p></div><div class="ovr"><b>${mgruiOvr(d)}</b><small>OVR · ${MZ('Potenzial', 'Pot.')} ${mgruiPct(d.pot)}</small></div></div>
      <div class="mg-two"><div>${mgruiRadarSvg(MGRUI_ATTR.map(x => a[x[0]] || 0), MGRUI_ATTR.map(x => MZ(x[1], x[2])), 'var(--tc)', 260)}</div><div>${MGRUI_ATTR.map(x => `<div class="mg-rw"><span>${MZ(x[1], x[2])}</span>${mgruiBar(a[x[0]], '')}${mgruiCnt(a[x[0]], 'n', 'dr.' + d.id + x[0])}</div>`).join('')}
        <div class="mg-rw"><span>😊 ${MZ('Moral', 'Morale')}</span>${mgruiBar(d.morale, '', d.morale < 35 ? 'bad' : d.morale > 70 ? 'ok' : '')}${mgruiCnt(d.morale, 'n', 'dr.' + d.id + 'm')}</div>
        <div class="mg-chips2"><span class="mg-tag">${mgruiPersN(pn.kind)}</span><span class="mg-tag">Ego ${mgruiPct(pn.ego)}</span><span class="mg-tag">${MZ('Loyalität', 'Loyalty')} ${mgruiPct(pn.loyal)}</span>${form.length ? `<span class="mg-tag">${MZ('Form', 'Form')}: ${form.map(x => 'P' + x).join(' ')}</span>` : ''}</div></div></div>
      <div class="mg-two"><div class="mg-box"><h4>📑 ${MZ('Vertrag', 'Contract')}</h4>${d.contract ? `<p><b>${mgruiMoney(d.contract.salary)}</b> / ${MZ('Jahr', 'year')} · ${MZ('bis', 'until')} <b>${d.contract.until}</b> ${yl <= 1 ? `<span class="mg-tag bad">${MZ('läuft aus', 'expiring')}</span>` : ''}</p>` : `<p>${MZ('Kein Vertrag', 'No contract')}</p>`}<p class="mg-mute">${MZ('Wunsch', 'Wants')}: ${mgruiMoney(w.salary || 0)} · ${w.years || '?'} ${MZ('Jahre', 'years')}</p>
        <div class="btns"><button class="btn pri" id="drRen" type="button">✍ ${MZ('Verlängern / Verhandeln', 'Renew / negotiate')}</button><button class="btn danger" id="drFire" type="button">🚪 ${MZ('Entlassen', 'Fire')}</button></div></div>
        <div class="mg-box"><h4>🎤 ${MZ('Interview & Teamklima', 'Interview & team climate')}</h4><div class="btns"><button class="btn" data-iv="praise" type="button">👏 ${MZ('Loben', 'Praise')}</button><button class="btn" data-iv="neutral" type="button">😐 ${MZ('Neutral', 'Neutral')}</button><button class="btn" data-iv="critic" type="button">🗯 ${MZ('Kritisieren', 'Criticise')}</button></div>
        ${other ? `<div class="btns"><button class="btn" id="drDisp" type="button">🤝 ${MZ('Streit mit', 'Settle dispute with')} ${mgruiH(mgruiDName(mgruiDrvOf(other)))}</button></div>` : ''}</div></div>
      <div class="mg-box"><h4>📊 ${MZ('Karriere', 'Career')}</h4><div class="mg-chips2"><span class="mg-tag">${MZ('Rennen', 'Races')} ${st.races || 0}</span><span class="mg-tag">${MZ('Siege', 'Wins')} ${st.wins || 0}</span><span class="mg-tag">${MZ('Podien', 'Podiums')} ${st.pods || 0}</span><span class="mg-tag">Poles ${st.poles || 0}</span><span class="mg-tag gold">${MZ('Titel', 'Titles')} ${st.titles || 0}</span></div>
        ${car.length > 1 ? mgruiLine([{ n: MZ('WM-Platz', 'Standing'), c: '#ffd60a', d: car.map(c => c.pos) }], { labels: car.map(c => c.y), rev: true, min: 1, int: true, fmt: v => Math.round(v), h: 150 }) : ''}</div>`;
  }
  const cons = []; (t.drivers || []).concat(t.reserve ? [t.reserve] : []).concat(t.academy || []).forEach(id => { const x = mgruiDrvOf(id); if (x) cons.push({ k: 'd', n: mgruiDName(x), r: id === t.reserve ? MZ('Reserve', 'Reserve') : (t.academy || []).indexOf(id) >= 0 ? MZ('Akademie', 'Academy') : MZ('Fahrer', 'Driver'), s: x.contract ? x.contract.salary : 0, u: x.contract ? x.contract.until : '–' }); });
  Object.keys(t.staff || {}).forEach(r => [].concat(t.staff[r] || []).forEach(sid => { const s = m.staff[sid]; if (s) cons.push({ k: 's', n: s.name, r: (MGRUI_ROLES.find(x => x[0] === s.role) || [0, 0, s.role, s.role]).slice(2).filter((_, i) => i === (LANG === 'de' ? 0 : 1))[0], s: s.salary, u: s.until }); }));
  b.innerHTML = `<div class="mg-split"><div class="mg-list">${ids.map(id => mgruiDrvCard(mgruiDrvOf(id), m, id === MGRUI_S.drvSel, id === t.reserve ? '🪑' : '')).join('')}<button class="btn" data-go="mkt" type="button">🔁 ${MZ('Fahrer suchen', 'Find drivers')}</button></div><div class="mg-det mg-card">${det}</div></div>
    ${mgruiCard('📜 ' + MZ('Verträge-Übersicht', 'Contracts overview'), mgruiTable([MZ('Name', 'Name'), MZ('Rolle', 'Role'), MZ('Gehalt/Jahr', 'Salary/yr'), MZ('Bis', 'Until')], cons.map(c => ({ cls: c.u <= m.season ? 'warn' : '', c: [mgruiH(c.n), c.r, mgruiMoney(c.s), c.u] }))) + `<p class="mg-mute">${MZ('Gesamt', 'Total')}: <b>${mgruiMoney(cons.reduce((a, c) => a + c.s, 0))}</b> / ${MZ('Jahr', 'year')}</p>`)}`;
  b.querySelectorAll('.mg-dc').forEach(x => x.onclick = () => { MGRUI_S.drvSel = x.dataset.d; mgruiRender(); });
  b.querySelectorAll('[data-go]').forEach(x => x.onclick = () => { MGRUI_S.tab = x.dataset.go; mgruiRender(); });
  if (!d) return;
  $('#drRen').onclick = () => mgruiNegotiate(d.id, { mode: 'renew' });
  $('#drFire').onclick = () => mgruiConfirm(MZ(`${mgruiDName(d)} entlassen? Eine Abfindung wird fällig, die Moral im Team sinkt.`, `Fire ${mgruiDName(d)}? A severance payment is due and team morale drops.`), () => mgruiAct('mgrFire', [d.id], MZ('Fahrer entlassen.', 'Driver fired.')));
  b.querySelectorAll('[data-iv]').forEach(x => x.onclick = () => mgruiAct('mgrInterview', [d.id, x.dataset.iv], null));
  const dp = $('#drDisp'); if (dp) dp.onclick = () => mgruiAct('mgrDispute', [d.id, other], null);
};
// Gehaltsverhandlung (Verlängern / Verpflichten)
function mgruiNegotiate(did, o) {
  o = o || {}; const m = mgruiM(), t = mgruiMe(), d = mgruiDrvOf(did); if (!d) return; const w = d.wants || {}, base = w.salary || (d.contract && d.contract.salary) || 1e6; let sal = Math.round(base / 1e4) * 1e4, yrs = w.years || 2, ok = false, slot = o.slot != null ? o.slot : 0;
  const slotSel = o.mode === 'sign' ? `<label class="mg-fl">${MZ('Platz', 'Slot')}<select id="ngSlot">${(t.drivers || []).map((id, i) => `<option value="${i}">${MZ('Stammfahrer ersetzt: ', 'Replaces race driver: ')}${mgruiH(mgruiDName(mgruiDrvOf(id)))}</option>`).join('')}<option value="reserve">${MZ('Ersatzfahrer', 'Reserve driver')}</option><option value="academy">${MZ('Akademie', 'Academy')}</option></select></label>` : '';
  const html = `<p>${mgruiH(d.first + ' ' + d.last)} · ${mgruiPersN((d.pers || {}).kind)} · OVR ${mgruiOvr(d)} · ${MZ('Moral', 'Morale')} ${mgruiPct(d.morale)}</p><p class="mg-mute">${MZ('Wunsch', 'Wish')}: ${mgruiMoney(w.salary || base)} / ${w.years || 2} ${MZ('Jahre', 'years')}</p>${slotSel}
    <label class="mg-fl">${MZ('Gehalt pro Jahr', 'Salary per year')}: <b id="ngSalV"></b><input type="range" id="ngSal" min="${Math.round(base * .4 / 1e4) * 1e4}" max="${Math.round(base * 2.2 / 1e4) * 1e4}" step="10000" value="${sal}"></label>
    <label class="mg-fl">${MZ('Laufzeit', 'Duration')}<select id="ngYr">${[1, 2, 3, 4, 5].map(y => `<option value="${y}"${y === yrs ? ' selected' : ''}>${y} ${MZ(y === 1 ? 'Jahr' : 'Jahre', y === 1 ? 'year' : 'years')}</option>`).join('')}</select></label>
    <div class="mg-neg" id="ngMsg">${MZ('Mache dein Angebot.', 'Make your offer.')}</div><div class="btns"><button class="btn" id="ngAsk" type="button">💬 ${MZ('Angebot machen', 'Make offer')}</button><button class="btn pri" id="ngSign" type="button" hidden>✍ ${MZ('Unterschreiben', 'Sign')}</button><button class="btn" id="ngCnt" type="button" hidden></button></div>`;
  mgruiDlg({ title: (o.mode === 'sign' ? MZ('Verpflichten: ', 'Sign: ') : MZ('Vertrag verhandeln: ', 'Negotiate: ')) + mgruiH(mgruiDName(d)), html, open: bg => {
    const sv = () => { bg.querySelector('#ngSalV').textContent = mgruiMoney(sal); }; sv();
    bg.querySelector('#ngSal').oninput = e => { sal = +e.target.value; ok = false; bg.querySelector('#ngSign').hidden = true; sv(); };
    bg.querySelector('#ngYr').onchange = e => { yrs = +e.target.value; ok = false; bg.querySelector('#ngSign').hidden = true; };
    const sl = bg.querySelector('#ngSlot'); if (sl) sl.onchange = () => { slot = sl.value === 'reserve' || sl.value === 'academy' ? sl.value : +sl.value; }; if (sl) slot = +sl.value;
    bg.querySelector('#ngAsk').onclick = () => {
      const r = mgruiCall('mgrOffer', did, { salary: sal, years: yrs }), msg = bg.querySelector('#ngMsg'), cb = bg.querySelector('#ngCnt');
      if (r === undefined) { msg.textContent = MZ('Funktion noch nicht verfügbar.', 'Function not available yet.'); return; }
      if (r.ok === false) { msg.innerHTML = `<span class="mg-bad">${mgruiH(r.err)}</span>`; return; }
      cb.hidden = true; ok = !!r.accepted; msg.innerHTML = `${r.accepted ? '✅' : '❌'} ${mgruiH(r.msg || (r.accepted ? MZ('Angebot akzeptiert.', 'Offer accepted.') : MZ('Abgelehnt.', 'Rejected.')))}`;
      bg.querySelector('#ngSign').hidden = !ok;
      if (!r.accepted && r.counter) { cb.hidden = false; cb.textContent = `↩ ${MZ('Gegenangebot', 'Counter')}: ${mgruiMoney(r.counter.salary)} · ${r.counter.years} ${MZ('J.', 'y')}`; cb.onclick = () => { sal = r.counter.salary; yrs = r.counter.years; const sr = bg.querySelector('#ngSal'); sr.max = Math.max(+sr.max, sal); sr.value = sal; bg.querySelector('#ngYr').value = yrs; sv(); bg.querySelector('#ngAsk').click(); }; }
    };
    bg.querySelector('#ngSign').onclick = () => { if (!ok) return; const r = o.mode === 'sign' ? mgruiCall('mgrSign', did, { salary: sal, years: yrs }, slot) : mgruiCall('mgrRenew', did, { salary: sal, years: yrs }); if (r && r.ok === false) { mgruiToast(r.err, true); return; } mgruiDlgClose(); mgruiToast(o.mode === 'sign' ? MZ('Vertrag unterschrieben!', 'Contract signed!') : MZ('Vertrag verlängert!', 'Contract extended!')); mgruiRender(); };
  } });
}
// ---------- Tab: Personal ----------
const mgruiRoleName = r => { const x = MGRUI_ROLES.find(y => y[0] === r); return x ? MZ(x[2], x[3]) : r; };
function mgruiStaffCard(s, act) { return `<div class="mg-sc"><div class="nm"><b>${mgruiH(s.name)}</b><small>${mgruiRoleName(s.role)} · ${s.age} ${MZ('J.', 'y')}</small></div><div class="bs">${mgruiBar(s.skill, MZ('Können ', 'Skill ') + Math.round(s.skill))}${mgruiBar(s.exp, MZ('Erfahrung ', 'Exp. ') + Math.round(s.exp), 'alt')}</div><small>${mgruiMoney(s.salary)}${s.until ? ' · ' + MZ('bis ', 'to ') + s.until : ''}</small>${act || ''}</div>`; }
let mgruiRoleSel = 'prin';
MGRUI_R.staff = function (b) {
  const m = mgruiM(), t = mgruiMe(), role = mgruiRoleSel, cur = [].concat(t.staff && t.staff[role] || []).map(id => m.staff[id]).filter(Boolean), pool = (mgruiCall('mgrStaffPool', role) || []).filter(s => !s.team || s.team !== m.me), bon = mgruiCall('mgrStaffBonus', m.me) || {};
  const bl = { dev: ['Entwicklungstempo', 'Development speed'], aero: ['Aerodynamik', 'Aerodynamics'], eng: ['Technik', 'Engineering'], pit: ['Boxenstopps', 'Pit stops'], strategy: ['Strategie', 'Strategy'], quality: ['Setup/Qualität', 'Setup/quality'], mgmt: ['Management', 'Management'] };
  const bv = v => v * 100;
  b.innerHTML = `<div class="mg-tabs">${MGRUI_ROLES.map(r => `<button type="button" class="mg-tabb${role === r[0] ? ' on' : ''}" data-r="${r[0]}">${r[1]} ${MZ(r[2], r[3])} <em>${[].concat(t.staff && t.staff[r[0]] || []).length}</em></button>`).join('')}</div>
    <div class="mg-grid">${mgruiCard('👥 ' + MZ('Aktuell angestellt', 'Currently employed'), cur.length ? cur.map(s => mgruiStaffCard(s, `<button class="btn danger sm" data-fire="${s.id}" type="button">${MZ('Entlassen', 'Dismiss')}</button>`)).join('') : mgruiEmpty(MZ('Keine Mitarbeiter in dieser Rolle.', 'No staff in this role.')))}
    ${mgruiCard('⚡ ' + MZ('Effekte des Personals', 'Staff effects'), Object.keys(bon).filter(k => typeof bon[k] === 'number').map(k => { const v = bv(bon[k]); return `<div class="mg-rw"><span>${bl[k] ? MZ(bl[k][0], bl[k][1]) : k}</span>${mgruiBar(mgruiClamp(50 + v * 2.5, 0, 100), '')}<b>${v >= 0 ? '+' : ''}${mgruiNum(v, 1)}%</b></div>`; }).join('') || mgruiEmpty('–'))}</div>
    ${mgruiCard('🔎 ' + MZ('Verfügbare Kandidaten: ', 'Available candidates: ') + mgruiRoleName(role), pool.length ? `<div class="mg-cards">${pool.map(s => mgruiStaffCard(s, `<button class="btn pri sm" data-hire="${s.id}" type="button">${MZ('Einstellen', 'Hire')}</button>`)).join('')}</div>` : mgruiEmpty(MZ('Zurzeit keine Kandidaten am Markt.', 'No candidates on the market.')))}`;
  b.querySelectorAll('[data-r]').forEach(x => x.onclick = () => { mgruiRoleSel = x.dataset.r; mgruiRender(); });
  b.querySelectorAll('[data-fire]').forEach(x => x.onclick = () => { const s = m.staff[x.dataset.fire]; mgruiConfirm(MZ(`${s.name} entlassen?`, `Dismiss ${s.name}?`), () => mgruiAct('mgrFireStaff', [s.id], MZ('Mitarbeiter entlassen.', 'Staff dismissed.'))); });
  b.querySelectorAll('[data-hire]').forEach(x => x.onclick = () => mgruiHireDlg(m.staff[x.dataset.hire]));
};
function mgruiHireDlg(s) {
  let sal = s.salary, yrs = 3; mgruiDlg({ title: MZ('Einstellen: ', 'Hire: ') + mgruiH(s.name), html: mgruiStaffCard(s) + `<label class="mg-fl">${MZ('Gehalt/Jahr', 'Salary/yr')}: <b id="hrV"></b><input type="range" id="hrS" min="${Math.round(s.salary * .6 / 1e4) * 1e4}" max="${Math.round(s.salary * 1.8 / 1e4) * 1e4}" step="10000" value="${s.salary}"></label><label class="mg-fl">${MZ('Laufzeit', 'Duration')}<select id="hrY">${[1, 2, 3, 4, 5].map(y => `<option${y === 3 ? ' selected' : ''}>${y}</option>`).join('')}</select></label>`,
    open: bg => { const sv = () => bg.querySelector('#hrV').textContent = mgruiMoney(sal); sv(); bg.querySelector('#hrS').oninput = e => { sal = +e.target.value; sv(); }; bg.querySelector('#hrY').onchange = e => { yrs = +e.target.value; }; },
    btns: [{ t: MZ('Abbrechen', 'Cancel') }, { t: MZ('Einstellen', 'Hire'), cls: 'pri', fn: () => { const r = mgruiCall('mgrHire', s.id, { salary: sal, years: yrs }); if (r && r.ok === false) { const cur = !Array.isArray((mgruiMe().staff || {})[s.role]) && mgruiM().staff[(mgruiMe().staff || {})[s.role]]; if (cur && /besetzt|erst entlassen|occupied|taken|release/i.test(r.err || '')) { setTimeout(() => mgruiConfirm(MZ(`Die Stelle ist besetzt. ${cur.name} entlassen und durch ${s.name} ersetzen?`, `The position is taken. Dismiss ${cur.name} and replace with ${s.name}?`), () => { const f = mgruiCall('mgrFireStaff', cur.id); if (f && f.ok === false) { mgruiToast(f.err, true); return; } mgruiAct('mgrHire', [s.id, { salary: sal, years: yrs }], MZ('Eingestellt!', 'Hired!')); }, MZ('Ersetzen', 'Replace')), 30); return; } mgruiToast(r.err, true); return; } mgruiToast(MZ('Eingestellt!', 'Hired!')); mgruiRender(); } }] });
}
// ---------- Tab: Fahrzeugentwicklung ----------
function mgruiTreeSvg(tree, area) {
  const A = (tree && tree.areas || []).find(x => x.area === area); if (!A || !(A.nodes || []).length) return mgruiEmpty(MZ('Kein Entwicklungsbaum verfügbar.', 'No development tree available.'));
  const nodes = A.nodes, by = {}; nodes.forEach(n => by[n.id] = n); const dep = {}; const depth = n => { if (dep[n.id] != null) return dep[n.id]; dep[n.id] = 0; dep[n.id] = (n.needs || []).reduce((a, id) => Math.max(a, by[id] ? depth(by[id]) + 1 : 0), 0); return dep[n.id]; }; nodes.forEach(depth);
  const cols = {}; nodes.forEach(n => (cols[dep[n.id]] = cols[dep[n.id]] || []).push(n)); const nc = Object.keys(cols).length, mr = Math.max(...Object.values(cols).map(c => c.length)), cw = 180, rh = 62, W = nc * cw + 30, H = mr * rh + 20, pos = {};
  Object.keys(cols).forEach(c => cols[c].forEach((n, i) => { pos[n.id] = [20 + c * cw, 10 + i * rh + (mr - cols[c].length) * rh / 2]; }));
  const col = { done: '#36d17a', active: '#ffd60a', open: '#ffffff', locked: '#4a5060' };
  let s = `<svg class="mg-tree" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`;
  nodes.forEach(n => (n.needs || []).forEach(id => { if (pos[id]) s += `<path d="M${pos[id][0] + 146},${pos[id][1] + 22} C${pos[id][0] + 166},${pos[id][1] + 22} ${pos[n.id][0] - 20},${pos[n.id][1] + 22} ${pos[n.id][0]},${pos[n.id][1] + 22}" fill="none" stroke="${by[id].state === 'done' ? '#36d17a' : '#3a4050'}" stroke-width="2"/>`; }));
  nodes.forEach(n => { const p = pos[n.id], c = col[n.state] || '#888'; s += `<g class="tn ${n.state}" data-n="${mgruiH(n.id)}"><rect x="${p[0]}" y="${p[1]}" width="146" height="44" rx="6" fill="#12141a" stroke="${c}" stroke-width="${n.state === 'active' ? 2.5 : 1.5}" opacity="${n.state === 'locked' ? .55 : 1}"/><text x="${p[0] + 8}" y="${p[1] + 18}" class="tnt">${mgruiH((n.name || '').slice(0, 21))}</text><text x="${p[0] + 8}" y="${p[1] + 34}" class="tng" fill="${c}">${n.state === 'done' ? '✔' : n.state === 'active' ? '⏳' : n.state === 'locked' ? '🔒' : '▶'} ${n.gain != null ? '+' + mgruiNum(n.gain, 1) : ''}</text><title>${mgruiH(n.name)} (${n.state})</title></g>`; });
  return s + '</svg>';
}
MGRUI_R.dev = function (b) {
  const m = mgruiM(), t = mgruiMe(), ar = MGRUI_S.devArea, A = MGRUI_AREAS.find(x => x[0] === ar), opts = mgruiCall('mgrDevOptions', ar) || [], tree = mgruiCall('mgrDevTree'), bon = mgruiCall('mgrStaffBonus', m.me) || {};
  const proj = (t.proj || []).slice().sort((a, c) => ((t.prio || []).indexOf(a.id) + 1 || 99) - ((t.prio || []).indexOf(c.id) + 1 || 99)), parts = t.parts || [], vis = parts.filter(p => p.ok !== false).map(p => p.visual);
  b.innerHTML = `<div class="mg-areas">${MGRUI_AREAS.map(a => `<button type="button" class="mg-ar${ar === a[0] ? ' on' : ''}" data-a="${a[0]}"><i>${a[1]}</i><b>${MZ(a[2], a[3])}</b>${mgruiBar(t.car[a[0]], '')}<span>${mgruiNum(t.car[a[0]], 1)}</span>${proj.some(p => p.area === a[0]) ? '<em>⏳</em>' : ''}</button>`).join('')}</div>
    <div class="mg-grid">${mgruiCard('🔬 ' + MZ(A[2], A[3]) + ' – ' + MZ('Projekte', 'projects'), `<p class="mg-mute">${MZ('Entwicklungstempo durch Personal/Fabrik', 'Dev speed from staff/factory')}: <b>${bon.dev != null ? (bon.dev >= 0 ? '+' : '') + mgruiNum(bon.dev * 100, 0) + '%' : '–'}</b></p>` + (opts.length ? mgruiTable(['', MZ('Projekt', 'Project'), MZ('Kosten', 'Cost'), MZ('Dauer', 'Time'), MZ('Gewinn', 'Gain'), MZ('Risiko', 'Risk')], opts.map(o => ({ c: [`<button class="btn pri sm" data-st="${mgruiH(o.id)}" type="button">▶ ${MZ('Start', 'Start')}</button>`, mgruiH(o.name), mgruiMoney(o.cost), o.races + ' ' + MZ('Rennen', 'races'), '<b class="pos">+' + mgruiNum(o.gain, 1) + '</b>', `<span class="mg-risk r${mgruiRisk(o.risk) > 30 ? 3 : mgruiRisk(o.risk) > 15 ? 2 : 1}">${mgruiRisk(o.risk)}%</span>`] }))) : mgruiEmpty(MZ('Keine Projekte verfügbar (läuft bereits eines oder Bereich ausgereizt).', 'No projects available (one is running or area maxed).'))), 'wide')}
    ${mgruiCard('⏳ ' + MZ('Laufende Projekte', 'Running projects') + ` (${proj.length}/${(mgruiCall('mgrFacInfo') || {}).projSlots || '?'})`, proj.length ? proj.map(p => `<div class="mg-proj"><div><b>${mgruiH(p.name)}</b> <small class="mg-mute">${MZ((MGRUI_AREAS.find(x => x[0] === p.area) || [0, 0, p.area])[2], (MGRUI_AREAS.find(x => x[0] === p.area) || [0, 0, 0, p.area])[3])} · +${mgruiNum(p.gain, 1)} · ${MZ('Risiko', 'Risk')} ${mgruiRisk(p.risk || 0)}%${p.delayed ? ' · <span class="mg-bad">' + MZ('verzögert', 'delayed') + '</span>' : ''}</small></div>${p.left > 0 ? mgruiBar(100 * (p.total - p.left) / Math.max(1, p.total), MZ('Entwicklung: noch ', 'Development: ') + p.left + MZ(' Rennen', ' races left')) : mgruiBar(100, '🏭 ' + MZ('Produktion: ', 'Production: ') + (p.prodLeft != null ? p.prodLeft : '?') + MZ(' Einheiten offen', ' units left'), 'warn')}<div class="btns">${proj.length > 1 && proj.indexOf(p) > 0 ? `<button class="btn sm" data-up="${p.id}" type="button" title="${MZ('Produktions-Priorität erhöhen', 'Raise production priority')}">⬆</button>` : ''}<button class="btn danger sm" data-cx="${p.id}" type="button">${MZ('Abbrechen', 'Cancel')}</button></div></div>`).join('') : mgruiEmpty(MZ('Kein Projekt aktiv.', 'No project running.')))}
    ${mgruiCard('🌳 ' + MZ('Entwicklungsbaum', 'Development tree') + ' – ' + MZ(A[2], A[3]), `<div class="mg-treew">${mgruiTreeSvg(tree, ar)}</div><p class="mg-mute"><span class="lg done"></span>${MZ('fertig', 'done')} <span class="lg active"></span>${MZ('aktiv', 'active')} <span class="lg open"></span>${MZ('verfügbar', 'open')} <span class="lg locked"></span>${MZ('gesperrt', 'locked')}</p>`, 'wide')}
    ${mgruiCard('🔩 ' + MZ('Installierte Teile', 'Installed parts'), `<canvas data-car="${vis.join(',')}" width="440" height="110" class="mg-carcv"></canvas>` + (parts.length ? `<div class="mg-parts">${parts.slice().reverse().map(p => `<span class="mg-part${p.ok === false ? ' bad' : ''}">${mgruiH(p.name)} <small>+${mgruiNum(p.gain, 1)} · ${p.visual || ''} · R${(p.round || 0) + 1}${p.ok === false ? ' ✖' : ''}</small></span>`).join('')}</div>` : mgruiEmpty(MZ('Noch keine Teile installiert – sie erscheinen sichtbar am Auto im Rennen.', 'No parts installed yet – they show up on the car in the race.'))))}</div>`;
  b.querySelectorAll('[data-a]').forEach(x => x.onclick = () => { MGRUI_S.devArea = x.dataset.a; mgruiRender(); });
  b.querySelectorAll('[data-st]').forEach(x => x.onclick = () => mgruiAct('mgrStartProject', [ar, x.dataset.st], MZ('Projekt gestartet.', 'Project started.')));
  b.querySelectorAll('[data-up]').forEach(x => x.onclick = () => { const ids = proj.map(p => p.id), i = ids.indexOf(x.dataset.up); ids.splice(i - 1, 0, ids.splice(i, 1)[0]); mgruiAct('mgrSetProdPriority', [ids], MZ('Priorität geändert.', 'Priority changed.')); });
  b.querySelectorAll('[data-cx]').forEach(x => x.onclick = () => mgruiConfirm(MZ('Projekt abbrechen? Bereits investiertes Geld ist verloren.', 'Cancel project? Money already invested is lost.'), () => mgruiAct('mgrCancelProject', [x.dataset.cx], MZ('Projekt abgebrochen.', 'Project cancelled.'))));
  b.querySelectorAll('.tn.open').forEach(g => g.onclick = () => { const o = opts.find(x => x.id === g.dataset.n); if (o) mgruiConfirm(MZ(`Projekt "${o.name}" für ${mgruiMoney(o.cost)} starten?`, `Start "${o.name}" for ${mgruiMoney(o.cost)}?`), () => mgruiAct('mgrStartProject', [ar, o.id], MZ('Projekt gestartet.', 'Project started.')), MZ('Starten', 'Start')); });
};
// ---------- Tab: Forschung & Fabrik ----------
const MGRUI_FAC = [['rnd', '🔬', 'Forschungszentrum', 'Research centre', 'Schaltet bessere Entwicklungsprojekte frei und senkt Risiken.', 'Unlocks better development projects and lowers risks.'], ['wind', '🌬', 'Windkanal', 'Wind tunnel', 'Aerodynamik-Projekte: höherer Gewinn, geringeres Risiko.', 'Aero projects: higher gain, lower risk.'], ['sim', '🖥', 'Simulator', 'Simulator', 'Schnellere Entwicklung, bessere Setup-Vorhersage, Fahrertraining.', 'Faster development, better setup prediction, driver training.'],
  ['prod', '🏭', 'Produktion', 'Production', 'Mehr Teile pro Rennen, weniger Verzögerungen.', 'More parts per race, fewer delays.'], ['qual', '✅', 'Qualitätskontrolle', 'Quality control', 'Weniger Teilefehler und Ausfälle, höhere Zuverlässigkeit.', 'Fewer part failures and DNFs, higher reliability.'], ['hq', '🏢', 'Hauptquartier', 'Headquarters', 'Grundlage: Personalkapazität, Moral, Ansehen.', 'Base: staff capacity, morale, reputation.']];
function mgruiFacList() {
  const t = mgruiMe(), r = mgruiCall('mgrFacInfo'); let src = r && r.ok !== false ? (r.list || r.fac || r.facilities || r) : null, arr = [];
  if (Array.isArray(src)) arr = src; else if (src && typeof src === 'object') arr = Object.keys(src).filter(k => src[k] && typeof src[k] === 'object').map(k => Object.assign({ k }, src[k]));
  return MGRUI_FAC.map(f => { const i = arr.find(x => (x.k || x.id || x.kind) === f[0]) || {}; return { k: f[0], ic: f[1], name: MZ(f[2], f[3]), desc: i.effect || i.txt || i.desc || MZ(f[4], f[5]), lvl: i.lvl != null ? i.lvl : i.level != null ? i.level : (t.fac || {})[f[0]] || 1, cost: i.cost != null ? i.cost : i.next != null ? i.next : i.nextCost, time: i.races || i.time || i.left, now: i.now || i.cur }; });
}
MGRUI_R.fac = function (b) {
  const t = mgruiMe(), list = mgruiFacList(), fi = mgruiCall('mgrFacInfo') || {}, fb = t.facBuild, parts = (t.parts || []);
  b.innerHTML = `<div class="mg-kpis">${mgruiKpi(MZ('Produktionskapazität', 'Production capacity'), (fi.prodCap != null ? fi.prodCap : 0), 'd', 'f.cap', MZ('Einheiten pro Rennen · Projektplätze ', 'units per race · project slots ') + (fi.projSlots || '?') + ' · ' + MZ('Betrieb ', 'upkeep ') + mgruiMoney(fi.upkeep || 0) + '/' + MZ('Jahr', 'yr'))}${mgruiKpi(MZ('Zuverlässigkeit', 'Reliability'), mgruiPct(t.reliab), 'p', 'f.rel', MZ('Qualität bestimmt Ausfälle', 'quality drives DNFs'))}${mgruiKpi(MZ('Teile verbaut', 'Parts fitted'), parts.filter(p => p.ok !== false).length, 'n', 'f.pt', parts.filter(p => p.ok === false).length + ' ' + MZ('fehlerhaft', 'faulty'))}</div>
    ${fb ? mgruiCard('🏗 ' + MZ('Im Bau', 'Under construction'), `<div class="mg-proj"><div><b>${mgruiH((list.find(x => x.k === fb.k) || { name: fb.k }).name)}</b> <small class="mg-mute">${mgruiMoney(fb.cost)}</small></div>${mgruiBar(100 * (1 - fb.left / Math.max(1, fb.total || fb.left + 1)), MZ('noch ', '') + fb.left + MZ(' Rennen', ' races left'))}</div>`) : ''}
    <div class="mg-grid">${list.map(f => `<section class="mg-card mg-fc"><h3>${f.ic} ${f.name}</h3>${mgruiPips(f.lvl, 5)}<p class="mg-mute">${mgruiH(f.desc)}</p>
      <p>${MZ('Stufe', 'Level')} <b>${f.lvl}</b>/5${f.lvl < 5 ? ` · ${MZ('Ausbau', 'Upgrade')}: <b>${f.cost != null ? mgruiMoney(f.cost) : '–'}</b>${f.time ? ' · ' + f.time + ' ' + MZ('Rennen', 'races') : ''}` : ` · <span class="mg-tag gold">MAX</span>`}</p>
      <button class="btn pri" data-b="${f.k}" type="button"${f.lvl >= 5 || fb ? ' disabled' : ''}>${f.lvl >= 5 ? MZ('Maximal ausgebaut', 'Fully upgraded') : fb ? MZ('Bau läuft', 'Building') : '⬆ ' + MZ('Ausbauen auf Stufe ', 'Upgrade to level ') + (f.lvl + 1)}</button></section>`).join('')}</div>`;
  b.querySelectorAll('[data-b]').forEach(x => x.onclick = () => { const f = list.find(y => y.k === x.dataset.b); mgruiConfirm(MZ(`${f.name} auf Stufe ${f.lvl + 1} ausbauen${f.cost != null ? ' für ' + mgruiMoney(f.cost) : ''}?`, `Upgrade ${f.name} to level ${f.lvl + 1}${f.cost != null ? ' for ' + mgruiMoney(f.cost) : ''}?`), () => mgruiAct('mgrBuild', [f.k], MZ('Ausbau gestartet.', 'Upgrade started.')), MZ('Ausbauen', 'Upgrade')); });
};
// ---------- Tab: Finanzen ----------
const MGRUI_INC = { prize: ['Preisgeld', 'Prize money'], sponsor: ['Sponsoren', 'Sponsors'], merch: ['Merchandise', 'Merchandise'], bonus: ['Boni', 'Bonuses'], invest: ['Investoren', 'Investors'] };
const MGRUI_EXP = { drivers: ['Fahrergehälter', 'Driver salaries'], staff: ['Personal', 'Staff'], dev: ['Entwicklung', 'Development'], fac: ['Fabrik/Ausbau', 'Factory/upgrades'], prod: ['Produktion', 'Production'], race: ['Rennbetrieb', 'Race operations'], debt: ['Zinsen/Schulden', 'Interest/debt'] };
const MGRUI_COLS = ['#36d17a', '#ffd60a', '#4f7dff', '#ff8a1f', '#c06bff', '#2fb7ff', '#ff5a4a'];
MGRUI_R.fin = function (b) {
  const m = mgruiM(), t = mgruiMe(), f = mgruiFinance(), lg = f.ledger || t.ledger || { inc: {}, exp: {} }, hh = f.ledHist || t.ledHist || [];
  const incO = f.incO && typeof f.incO === 'object' ? f.incO : lg.inc || {}, expO = f.expO && typeof f.expO === 'object' ? f.expO : lg.exp || {}, ik = Object.keys(MGRUI_INC), ek = Object.keys(MGRUI_EXP);
  const bgt = MGRUI_S.budget || (MGRUI_S.budget = (() => { const q = f.bud || t.bud; return q ? { dev: Math.round(q.dev * 100), fac: Math.round(q.fac * 100), race: Math.round(q.race * 100) } : { dev: 40, fac: 20, race: 40 }; })());
  const capP = f.cap ? 100 * f.capUsed / f.cap : 0;
  b.innerHTML = `<div class="mg-kpis">${mgruiKpi(MZ('Kasse', 'Cash'), f.cash, 'm', 'f.cash', '', f.cash < 0 ? 'neg' : '')}${mgruiKpi(MZ('Schulden', 'Debt'), f.debt, 'm', 'f.debt', '', f.debt > 0 ? 'neg' : '')}${mgruiKpi(MZ('Einnahmen (Saison)', 'Income (season)'), f.inc, 'm', 'f.inc')}${mgruiKpi(MZ('Ausgaben (Saison)', 'Expenses (season)'), f.exp, 'm', 'f.exp')}${mgruiKpi(MZ('Ergebnis', 'Net'), f.net, 'm', 'f.net', MZ('Prognose ', 'Forecast ') + mgruiMoney(f.forecast != null ? f.forecast : f.net), f.net < 0 ? 'neg' : '')}</div>
    <div class="mg-grid">${mgruiCard('📉 ' + MZ('Kostenobergrenze', 'Cost cap'), f.cap ? `<p><b>${mgruiMoney(f.capUsed)}</b> / ${mgruiMoney(f.cap)}</p>${mgruiBar(capP, Math.round(capP) + '%', capP > 95 ? 'bad' : capP > 80 ? 'warn' : '')}<p class="mg-mute">${capP > 100 ? MZ('Obergrenze überschritten – Strafen drohen!', 'Cap exceeded – penalties loom!') : MZ('Entwicklung, Gehälter und Produktion zählen zur Grenze.', 'Development, salaries and production count towards the cap.')}</p>` : mgruiEmpty('–'))}
    ${mgruiCard('💹 ' + MZ('Kassenverlauf', 'Cash history'), mgruiLine([{ n: MZ('Kasse', 'Cash'), c: '#36d17a', d: hh.map(h => h.cash).concat([f.cash]) }], { labels: hh.map(h => h.y).concat([MZ('jetzt', 'now')]), fmt: mgruiMC, h: 190 }))}
    ${mgruiCard('📊 ' + MZ('Einnahmen vs. Ausgaben', 'Income vs. expenses'), mgruiLine([{ n: MZ('Einnahmen', 'Income'), c: '#36d17a', d: hh.map(h => sumO(h.inc)).concat([f.inc]) }, { n: MZ('Ausgaben', 'Expenses'), c: '#ff5a4a', d: hh.map(h => sumO(h.exp)).concat([f.exp]) }], { labels: hh.map(h => h.y).concat([MZ('jetzt', 'now')]), fmt: mgruiMC, h: 190, area: false }))}
    ${mgruiCard('🧾 ' + MZ('Ausgabenstruktur', 'Expense structure'), mgruiDonut(ek.filter(k => expO[k] > 0).map((k, i) => ({ n: MZ(MGRUI_EXP[k][0], MGRUI_EXP[k][1]), v: expO[k], c: MGRUI_COLS[i % 7] })), { center: mgruiMoney(f.exp), fmt: v => mgruiMoney(v) }) || '')}
    ${mgruiCard('💰 ' + MZ('Einnahmen & Ausgaben (laufende Saison)', 'Income & expenses (current season)'), `<div class="mg-two"><div>${mgruiTable([MZ('Einnahmen', 'Income'), ''], ik.map(k => [MZ(MGRUI_INC[k][0], MGRUI_INC[k][1]), '<b class="pos">' + mgruiMoney(incO[k] || 0) + '</b>']))}</div><div>${mgruiTable([MZ('Ausgaben', 'Expenses'), ''], ek.map(k => [MZ(MGRUI_EXP[k][0], MGRUI_EXP[k][1]), '<b class="neg">' + mgruiMoney(expO[k] || 0) + '</b>']))}</div></div>`, 'wide')}
    ${mgruiCard('🎚 ' + MZ('Budgetverteilung', 'Budget allocation'), ['dev', 'fac', 'race'].map(k => `<label class="mg-fl">${{ dev: MZ('Entwicklung', 'Development'), fac: MZ('Fabrik & Ausbau', 'Factory & upgrades'), race: MZ('Rennbetrieb & Reserve', 'Race ops & reserve') }[k]}: <b id="bg_${k}">${Math.round(bgt[k])}%</b><input type="range" min="0" max="100" value="${bgt[k]}" data-bg="${k}"></label>`).join('') + `<p class="mg-mute">${MZ('Anteile werden automatisch auf 100 % normiert.', 'Shares are normalised to 100 % automatically.')}</p><button class="btn pri" id="bgSet" type="button">${MZ('Verteilung übernehmen', 'Apply allocation')}</button>`)}
    ${mgruiCard('🚨 ' + MZ('Notfallfinanzierung', 'Emergency funding'), `<p class="mg-mute">${MZ('Wenn die Kasse leer ist: jede Option hat einen Preis.', 'When cash runs dry: every option has a price.')}</p><div class="mg-opts"><button class="btn" data-ef="loan" type="button"><b>🏦 ${MZ('Kredit', 'Loan')}</b><small>${MZ('Sofort Geld, Zinsen belasten künftige Saisons.', 'Instant cash, interest burdens future seasons.')}</small></button><button class="btn" data-ef="investor" type="button"><b>🤝 ${MZ('Investor', 'Investor')}</b><small>${MZ('Kapital gegen Mitsprache im Vorstand.', 'Capital in exchange for board influence.')}</small></button><button class="btn" data-ef="sellshare" type="button"><b>📉 ${MZ('Anteile verkaufen', 'Sell shares')}</b><small>${MZ('Bargeld jetzt, dauerhaft weniger Einnahmen.', 'Cash now, permanently lower income.')}</small></button></div>`)}</div>`;
  function sumO(v) { return v && typeof v === 'object' ? Object.values(v).reduce((a, c) => a + (+c || 0), 0) : +v || 0; }
  b.querySelectorAll('[data-bg]').forEach(x => x.oninput = () => { bgt[x.dataset.bg] = +x.value; const s = bgt.dev + bgt.fac + bgt.race || 1; ['dev', 'fac', 'race'].forEach(k => { const e = $('#bg_' + k); if (e) e.textContent = Math.round(100 * bgt[k] / s) + '%'; }); });
  $('#bgSet').onclick = () => { const s = bgt.dev + bgt.fac + bgt.race || 1, n = { dev: Math.round(100 * bgt.dev / s), fac: Math.round(100 * bgt.fac / s), race: 0 }; n.race = 100 - n.dev - n.fac; MGRUI_S.budget = n; mgruiAct('mgrSetBudget', [n], MZ('Budget verteilt.', 'Budget allocated.')); };
  b.querySelectorAll('[data-ef]').forEach(x => x.onclick = () => mgruiConfirm({ loan: MZ('Kredit aufnehmen? Zinsen belasten die nächsten Saisons.', 'Take a loan? Interest burdens upcoming seasons.'), investor: MZ('Investor aufnehmen? Er bekommt Anteile und Mitsprache.', 'Take an investor? They receive a stake and a say.'), sellshare: MZ('Anteile verkaufen? Langfristig sinken die Einnahmen.', 'Sell shares? Income drops in the long run.') }[x.dataset.ef], () => mgruiAct('mgrEmergencyFunding', [x.dataset.ef], MZ('Finanzierung erhalten.', 'Funding received.'))));
};
// ---------- Tab: Sponsoren & Marketing ----------
const mgruiBonusTxt = b => { if (!b) return '–'; const k = { pos: MZ(`Platz ≤ ${b.thr}`, `Finish ≤ P${b.thr}`), win: MZ('pro Sieg', 'per win'), pod: MZ('pro Podium', 'per podium'), champ: MZ('Titel', 'title'), pts: MZ(`ab ${b.thr} Pkt`, `from ${b.thr} pts`) }[b.kind] || b.kind; return `+${mgruiMoney(b.val)} (${k})`; };
const mgruiStars = n => '★'.repeat(n) + '☆'.repeat(Math.max(0, 4 - n));
MGRUI_R.spon = function (b) {
  const m = mgruiM(), t = mgruiMe(), offers = mgruiCall('mgrSponsorOffers') || [], sp = t.sponsors || [], mc = t.merch || { lvl: 0, perRace: 0 }, cp = t.campaign, tot = sp.reduce((a, s) => a + s.perRace, 0), fans = mgruiPct(t.fansT != null ? t.fansT : m.fans);
  b.innerHTML = `<div class="mg-kpis">${mgruiKpi(MZ('Sponsoren', 'Sponsors'), sp.length, 'n', 's.n', MZ('Einnahmen/Rennen ', 'Income/race ') + mgruiMoney(tot))}${mgruiKpi(MZ('Merchandise-Stufe', 'Merch level'), mc.lvl, 'n', 's.ml', mgruiMoney(mc.perRace) + ' / ' + MZ('Rennen', 'race'))}${mgruiKpi(MZ('Fanbasis', 'Fan base'), fans, 'p', 's.fan')}${mgruiKpi(MZ('Ansehen', 'Reputation'), mgruiPct(t.rep), 'p', 's.rep')}</div>
    <div class="mg-grid">${mgruiCard('📝 ' + MZ('Laufende Verträge', 'Active contracts'), sp.length ? mgruiTable([MZ('Sponsor', 'Sponsor'), MZ('Stufe', 'Tier'), MZ('Pro Rennen', 'Per race'), MZ('Bonus', 'Bonus'), MZ('Bis', 'Until'), MZ('Zufriedenheit', 'Satisfaction'), ''], sp.map(s => [mgruiH(s.name) + ` <small class="mg-mute">${mgruiH(s.sector || '')}</small>`, mgruiStars(s.tier), mgruiMoney(s.perRace), mgruiBonusTxt(s.bonus), s.until, mgruiBar(s.sat, Math.round(s.sat) + '%', s.sat < 35 ? 'bad' : s.sat > 70 ? 'ok' : ''), `<button class="btn danger sm" data-dr="${s.id}" type="button">${MZ('Kündigen', 'Drop')}</button>`])) : mgruiEmpty(MZ('Noch keine Sponsoren.', 'No sponsors yet.')), 'wide')}
    ${mgruiCard('📨 ' + MZ('Neue Angebote', 'New offers'), offers.length ? `<div class="mg-cards">${offers.map(o => `<div class="mg-sc"><div class="nm"><b>${mgruiH(o.name)}</b><small>${mgruiStars(o.tier)} · ${mgruiH(o.sector || '')}</small></div><p><b>${mgruiMoney(o.perRace)}</b> / ${MZ('Rennen', 'race')}</p><small>${MZ('Bonus', 'Bonus')}: ${mgruiBonusTxt(o.bonus)}<br>${MZ('Laufzeit', 'Term')}: ${o.years} ${MZ(o.years === 1 ? 'Jahr' : 'Jahre', o.years === 1 ? 'year' : 'years')}</small><button class="btn pri sm" data-sg="${o.id}" type="button">${MZ('Unterschreiben', 'Sign')}</button></div>`).join('')}</div>` : mgruiEmpty(MZ('Zurzeit keine Angebote – mit besseren Ergebnissen und mehr Ansehen kommen neue.', 'No offers right now – better results and more reputation attract new ones.')), 'wide')}
    ${mgruiCard('👕 ' + MZ('Merchandise', 'Merchandise'), `<p class="mg-mute">${MZ('Höhere Stufen kosten mehr, bringen aber mehr Einnahmen pro Rennen (abhängig von der Fanbasis).', 'Higher levels cost more but yield more per race (depends on fan base).')}</p><div class="mg-lvls">${[0, 1, 2, 3, 4, 5].map(l => `<button type="button" class="btn${mc.lvl === l ? ' pri' : ''}" data-ml="${l}">${l === 0 ? MZ('Aus', 'Off') : l}</button>`).join('')}</div>`)}
    ${mgruiCard('📣 ' + MZ('Marketingkampagnen', 'Marketing campaigns'), (cp ? `<p>${MZ('Aktiv', 'Active')}: <b>${mgruiH(((mgruiCall('mgrCampaigns') || []).find(c => c.id === cp.k) || { name: cp.k }).name)}</b> · ${MZ('noch', 'left')} ${cp.left} ${MZ('Rennen', 'races')} · +${cp.fansGain} ${MZ('Fans', 'fans')}</p>${mgruiBar(100 * (cp.total - cp.left) / Math.max(1, cp.total), '')}` : '') + `<div class="mg-opts">${(mgruiCall('mgrCampaigns') || []).map(c => `<button class="btn" data-cp="${c.id}" type="button"${cp ? ' disabled' : ''}><b>${{ social: '📱', tv: '📺', youth: '🎒', sponsor: '🥂' }[c.id] || '📣'} ${mgruiH(c.name)}</b><small>${mgruiMoney(c.cost)} · ${c.races} ${MZ('Rennen', 'races')} · +${c.fans} ${MZ('Fans', 'fans')}</small></button>`).join('')}</div>`)}
    ${mgruiCard('❤️ ' + MZ('Fanbasis', 'Fan base'), mgruiGauge(fans, MZ('Fanbasis', 'Fan base')) + mgruiBar(fans, fans + '%'))}</div>`;
  b.querySelectorAll('[data-dr]').forEach(x => x.onclick = () => { const s = sp.find(y => y.id === x.dataset.dr); mgruiConfirm(MZ(`Sponsor "${s.name}" kündigen? Das schadet dem Ansehen.`, `Drop sponsor "${s.name}"? This hurts reputation.`), () => mgruiAct('mgrDropSponsor', [s.id], MZ('Vertrag gekündigt.', 'Contract dropped.'))); });
  b.querySelectorAll('[data-sg]').forEach(x => x.onclick = () => mgruiAct('mgrSignSponsor', [x.dataset.sg], MZ('Sponsor unterschrieben!', 'Sponsor signed!')));
  b.querySelectorAll('[data-ml]').forEach(x => x.onclick = () => mgruiAct('mgrMerch', [+x.dataset.ml], MZ('Merchandise angepasst.', 'Merchandise updated.')));
  b.querySelectorAll('[data-cp]').forEach(x => x.onclick = () => mgruiAct('mgrCampaign', [x.dataset.cp], MZ('Kampagne gestartet.', 'Campaign started.')));
};
// ---------- Tab: Transfermarkt ----------
const mgruiSorts = { pot: (a, b) => b.pot - a.pot, ovr: (a, b) => mgruiOvr(b) - mgruiOvr(a), age: (a, b) => a.age - b.age, sal: (a, b) => ((a.wants || {}).salary || 0) - ((b.wants || {}).salary || 0) };
function mgruiTakeoverBox() {
  const m = mgruiM(), bd = mgruiCall('mgrBoard') || {}; let tk = bd.takeovers || [];
  if (!tk.length) tk = Object.values(m.teams).filter(x => x.id !== m.me && (x.cash < 0 || x.crisis)).map(x => ({ tid: x.id, name: x.name, cash: x.cash, reason: MZ('Finanzkrise', 'Financial crisis') }));
  return tk.length ? `<div class="mg-cards">${tk.map(x => `<div class="mg-sc"><div class="nm"><canvas class="mg-lg sm" data-t="${x.tid}" width="64" height="64"></canvas><b>${mgruiH(x.name)}</b></div><small>${mgruiH(x.reason || '')} · ${MZ('Kasse', 'Cash')} ${mgruiMoney(x.cash)}${x.rating != null ? ' · ' + MZ('Stärke', 'Rating') + ' ' + x.rating : ''}</small>${x.price != null ? `<p>${MZ('Preis', 'Price')}: <b>${mgruiMoney(x.price)}</b></p>` : ''}<button class="btn pri sm" data-to="${x.tid}" type="button">${MZ('Übernahme prüfen', 'Review takeover')}</button></div>`).join('')}</div>` : mgruiEmpty(MZ('Kein Team zum Verkauf. Übernahmeangebote gibt es vor allem in der Winterpause oder wenn du entlassen wurdest.', 'No team for sale. Takeover offers mainly come in the off-season or after you are fired.'));
}
MGRUI_R.mkt = function (b) {
  const m = mgruiM(), t = mgruiMe(), tab = MGRUI_S.mkTab; let body = '';
  if (tab === 'drv') {
    const fa = (mgruiCall('mgrFreeAgents') || []).filter(d => !d.tal).slice().sort(mgruiSorts[MGRUI_S.mkSort] || mgruiSorts.pot);
    body = `<p class="mg-mute">${MZ('Nachwuchstalente findest du in der Akademie.', 'Young talents are found in the academy.')}</p><div class="mg-tabs sm">${[['pot', MZ('Potenzial', 'Potential')], ['ovr', 'OVR'], ['age', MZ('Alter', 'Age')], ['sal', MZ('Gehalt', 'Salary')]].map(s => `<button type="button" class="mg-tabb${MGRUI_S.mkSort === s[0] ? ' on' : ''}" data-so="${s[0]}">${MZ('Sortieren: ', 'Sort: ')}${s[1]}</button>`).join('')}</div>` + (fa.length ? mgruiTable([MZ('Fahrer', 'Driver'), MZ('Alter', 'Age'), 'OVR', MZ('Pot.', 'Pot.'), MZ('Typ', 'Type'), MZ('Moral', 'Morale'), MZ('Wunsch', 'Wants'), ''], fa.map(d => [`<b>${mgruiH(mgruiDName(d))}</b> <small class="mg-mute">${mgruiH(d.nat || '')}</small>`, d.age, mgruiOvr(d), mgruiPct(d.pot), mgruiPersN((d.pers || {}).kind), mgruiPct(d.morale), mgruiMoney((d.wants || {}).salary || 0) + ' · ' + ((d.wants || {}).years || '?') + MZ(' J.', 'y'), `<button class="btn pri sm" data-sg="${d.id}" type="button">${MZ('Verhandeln', 'Negotiate')}</button>`])) : mgruiEmpty(MZ('Keine freien Fahrer.', 'No free drivers.')));
  } else if (tab === 'staff') {
    const pool = (mgruiCall('mgrStaffPool') || []);
    body = pool.length ? mgruiTable([MZ('Name', 'Name'), MZ('Rolle', 'Role'), MZ('Können', 'Skill'), MZ('Erfahrung', 'Exp.'), MZ('Alter', 'Age'), MZ('Gehalt', 'Salary'), ''], pool.map(s => [mgruiH(s.name), mgruiRoleName(s.role), Math.round(s.skill), Math.round(s.exp), s.age, mgruiMoney(s.salary), `<button class="btn pri sm" data-hs="${s.id}" type="button">${MZ('Einstellen', 'Hire')}</button>`])) : mgruiEmpty(MZ('Kein freies Personal.', 'No free staff.'));
  } else if (tab === 'ai') {
    const rows = []; Object.values(m.teams).filter(x => x.id !== m.me).forEach(x => (x.drivers || []).forEach(id => { const d = m.drivers[id]; if (d) rows.push({ d, x }); }));
    rows.sort((a, c) => (a.d.contract ? a.d.contract.until : 9999) - (c.d.contract ? c.d.contract.until : 9999));
    body = mgruiTable([MZ('Fahrer', 'Driver'), 'Team', 'OVR', MZ('Moral', 'Morale'), MZ('Vertrag bis', 'Contract to')], rows.map(r => ({ cls: r.d.contract && r.d.contract.until <= m.season ? 'warn' : '', c: [mgruiH(mgruiDName(r.d)), mgruiH(r.x.short || r.x.name), mgruiOvr(r.d), mgruiPct(r.d.morale), r.d.contract ? r.d.contract.until : '–'] }))) + `<p class="mg-mute">${MZ('Gelb markierte Verträge laufen am Saisonende aus – die Fahrer kommen dann eventuell auf den Markt.', 'Highlighted contracts expire at season end – these drivers may hit the market.')}</p>`;
  } else if (tab === 'take') body = mgruiTakeoverBox();
  else { const nw = mgruiNews(150).filter(n => /trans|mkt|market|contract|vertrag|signing|driver/i.test(n.cat || '')).slice(0, 25); body = nw.length ? `<ul class="mg-news">${nw.map(n => `<li><small>${mgruiH(n.t || '')}</small>${mgruiH(n.txt)}</li>`).join('')}</ul>` : mgruiEmpty(MZ('Keine Wechsel-News.', 'No transfer news.')); }
  b.innerHTML = `<div class="mg-tabs">${[['drv', '🧑‍✈️', MZ('Freie Fahrer', 'Free drivers')], ['staff', '👥', MZ('Freies Personal', 'Free staff')], ['ai', '🔎', MZ('Verträge der Konkurrenz', 'Rival contracts')], ['take', '🏦', MZ('Übernahmen', 'Takeovers')], ['news', '📰', MZ('Wechsel-News', 'Transfer news')]].map(s => `<button type="button" class="mg-tabb${tab === s[0] ? ' on' : ''}" data-mt="${s[0]}">${s[1]} ${s[2]}</button>`).join('')}</div>${mgruiCard('', body)}`;
  b.querySelectorAll('[data-mt]').forEach(x => x.onclick = () => { MGRUI_S.mkTab = x.dataset.mt; mgruiRender(); });
  b.querySelectorAll('[data-so]').forEach(x => x.onclick = () => { MGRUI_S.mkSort = x.dataset.so; mgruiRender(); });
  b.querySelectorAll('[data-sg]').forEach(x => x.onclick = () => mgruiNegotiate(x.dataset.sg, { mode: 'sign' }));
  b.querySelectorAll('[data-hs]').forEach(x => x.onclick = () => mgruiHireDlg(m.staff[x.dataset.hs]));
  b.querySelectorAll('[data-to]').forEach(x => x.onclick = () => mgruiTakeoverDlg(x.dataset.to));
};
function mgruiTakeoverDlg(tid) { const x = mgruiTeamOf(tid); mgruiConfirm(MZ(`Übernahme von ${x.name} versuchen? Du wechselst dann das Team (Vorstand muss zustimmen).`, `Attempt to take over ${x.name}? You would switch teams (the board must agree).`), () => { const r = mgruiAct('mgrTakeover', [tid], MZ('Übernahme erfolgreich!', 'Takeover successful!')); }, MZ('Übernehmen', 'Take over')); }
// ---------- Tab: Akademie ----------
MGRUI_R.acad = function (b) {
  const m = mgruiM(), t = mgruiMe(), ac = (t.academy || []).map(id => m.drivers[id]).filter(Boolean), tal = Object.values(m.drivers).filter(d => d.role === 'free' && d.tal).sort((a, c) => c.pot - a.pot), res = t.reserve && m.drivers[t.reserve];
  const card = (d, mine) => `<div class="mg-sc mg-tal"><div class="nm"><b>${mgruiH(mgruiDName(d))}</b><small>${mgruiH(d.nat || '')} · ${d.age} ${MZ('J.', 'y')} · OVR ${mgruiOvr(d)} · ${MZ('Potenzial', 'Pot.')} ${mgruiPct(d.pot)}</small></div>${MGRUI_ATTR.map(a => `<div class="mg-rw"><span>${MZ(a[1], a[2])}</span>${mgruiBar((d.attr || {})[a[0]], '')}<b>${Math.round((d.attr || {})[a[0]] || 0)}</b></div>`).join('')}
    ${mine ? `<div class="btns"><select data-fo="${d.id}">${MGRUI_ATTR.map(a => `<option value="${a[0]}">${MZ(a[1], a[2])}</option>`).join('')}</select><button class="btn sm" data-tr="${d.id}" type="button">🏋 ${MZ('Trainieren', 'Train')}</button><button class="btn sm" data-rt="${d.id}" type="button">🧪 ${MZ('Reserve-Test', 'Reserve test')}</button><button class="btn pri sm" data-pr="${d.id}" type="button">⬆ ${MZ('Befördern', 'Promote')}</button></div>` : `<button class="btn pri sm" data-as="${d.id}" type="button">${MZ('In Akademie aufnehmen', 'Sign to academy')} · ${mgruiMoney(((d.contract || d.wants || {}).salary) || 0)}</button>`}</div>`;
  b.innerHTML = `<div class="btns mg-bar2"><button class="btn" id="acJun" type="button">🏆 ${MZ('Junior-Serie auswerten', 'Evaluate junior series')}</button><button class="btn" id="acGen" type="button">🔭 ${MZ('Neuen Jahrgang sichten', 'Scout new intake')}</button></div>
    ${mgruiCard('🎓 ' + MZ('Eigene Talente', 'Your talents'), ac.length ? `<div class="mg-cards">${ac.map(d => card(d, true)).join('')}</div>` : mgruiEmpty(MZ('Noch keine Talente in der Akademie – sichte einen neuen Jahrgang.', 'No academy talents yet – scout a new intake.')))}
    ${res ? mgruiCard('🪑 ' + MZ('Ersatzfahrer', 'Reserve driver'), `<div class="mg-cards">${card(res, true)}</div>`) : ''}
    ${mgruiCard('🔭 ' + MZ('Talentmarkt', 'Talent market'), tal.length ? `<div class="mg-cards">${tal.map(d => card(d, false)).join('')}</div>` : mgruiEmpty(MZ('Kein aktueller Jahrgang – "Neuen Jahrgang sichten".', 'No current intake – use "Scout new intake".')))}
    ${mgruiCard('📜 ' + MZ('Letzte Junior-Serie', 'Last junior series'), MGRUI_S.junior ? mgruiGenericView(MGRUI_S.junior) : mgruiEmpty(MZ('Noch nicht ausgewertet.', 'Not evaluated yet.')))}`;
  $('#acJun').onclick = () => { const r = mgruiAct('mgrJuniorSeries', [], null, true); if (r && r.ok !== false) { MGRUI_S.junior = r; mgruiRender(); } };
  $('#acGen').onclick = () => { const r = mgruiAct('mgrGenTalents', [], MZ('Neuer Jahrgang gesichtet.', 'New intake scouted.'), true); if (r && r.ok !== false) { const l = r.talents || r.list || r.drivers || (Array.isArray(r) ? r : null); MGRUI_S.talents = l ? l.map(x => typeof x === 'object' ? mgruiDrvOf(x.id) || x : mgruiDrvOf(x)).filter(Boolean) : null; mgruiRender(); } };
  b.querySelectorAll('[data-tr]').forEach(x => x.onclick = () => mgruiAct('mgrAcademyTrain', [x.dataset.tr, b.querySelector(`[data-fo="${x.dataset.tr}"]`).value], MZ('Training abgeschlossen.', 'Training done.')));
  b.querySelectorAll('[data-rt]').forEach(x => x.onclick = () => { const r = mgruiAct('mgrReserveTest', [x.dataset.rt], null, true); if (r && r.ok !== false) mgruiToast(MZ('Reserve-Test: Setup-Wissen +', 'Reserve test: setup knowledge +') + r.gain); mgruiRender(); });
  b.querySelectorAll('[data-pr]').forEach(x => x.onclick = () => { const d = m.drivers[x.dataset.pr]; { let sl = 0; mgruiDlg({ title: MZ('Befördern: ', 'Promote: ') + mgruiH(mgruiDName(d)), html: `<p>${MZ('Welchen Stammfahrer ersetzt er? (Der Verdrängte wird Ersatzfahrer oder entlassen.)', 'Which race driver does he replace? (The displaced driver becomes reserve or is released.)')}</p><select id="prSl">${(t.drivers || []).map((id, i) => `<option value="${i}">${mgruiH(mgruiDName(m.drivers[id]))}</option>`).join('')}</select>`, open: bg => { bg.querySelector('#prSl').onchange = e => { sl = +e.target.value; }; }, btns: [{ t: MZ('Abbrechen', 'Cancel') }, { t: MZ('Befördern', 'Promote'), cls: 'pri', fn: () => { mgruiAct('mgrPromote', [d.id, sl], MZ('Befördert!', 'Promoted!')); } }] }); } });
  b.querySelectorAll('[data-as]').forEach(x => x.onclick = () => mgruiAct('mgrAcademySign', [x.dataset.as], MZ('Talent verpflichtet.', 'Talent signed.')));
};
// Generische Anzeige für unbekannt strukturierte Ergebnisse
function mgruiGenericView(v, depth) {
  depth = depth || 0; if (v == null) return '–'; if (typeof v !== 'object') return mgruiH(v);
  if (Array.isArray(v)) { if (!v.length) return '–'; if (v.every(x => typeof x !== 'object')) return mgruiH(v.join(', ')); if (v.every(x => x && typeof x === 'object' && !Array.isArray(x))) { const ks = Object.keys(v[0]).filter(k => typeof v[0][k] !== 'object').slice(0, 7); return mgruiTable(ks.map(k => mgruiH(k)), v.slice(0, 40).map(x => ks.map(k => mgruiH(mgruiRes(k, x[k]))))); } return `<ul>${v.map(x => `<li>${mgruiGenericView(x, depth + 1)}</li>`).join('')}</ul>`; }
  const KL = { gen: ['Generation', 'Generation'], reset: ['Reset-Anteil', 'Reset share'], pos: ['Platz', 'Position'], gain: ['Zuwachs', 'Gain'], pts: ['Punkte', 'Points'], name: ['Name', 'Name'] }, kl = k => KL[k] ? MZ(KL[k][0], KL[k][1]) : k; const ks = Object.keys(v).filter(k => k !== 'ok'); return `<dl class="mg-dl">${ks.map(k => `<dt>${mgruiH(kl(k))}</dt><dd>${typeof v[k] === 'object' && depth < 2 ? mgruiGenericView(v[k], depth + 1) : mgruiH(mgruiRes(k, v[k]))}</dd>`).join('')}</dl>`;
}
function mgruiRes(k, v) { if (typeof v === 'number') { if (/cash|money|cost|salary|prize|€|bonus|inc|exp/i.test(k) && Math.abs(v) > 1000) return mgruiMoney(v); return Math.round(v * 100) / 100; } if (v && typeof v === 'object') { const d = v.first ? mgruiDName(v) : v.name; return d || JSON.stringify(v); } if (typeof v === 'string' && /^d\d|^dr/.test(v) && mgruiDrvOf(v)) return mgruiDName(mgruiDrvOf(v)); return v; }
// ---------- Tab: Vorstand ----------
MGRUI_R.board = function (b) {
  const m = mgruiM(), t = mgruiMe(), bd = mgruiCall('mgrBoard') || m.board || {}, goals = bd.goals || [], inv = bd.investors || [], ex = bd.expect || bd.exp || {}, warn = bd.warn || 0;
  const danger = bd.trust < 25 || warn >= 2 ? [MZ('HOCH', 'HIGH'), 'bad'] : bd.trust < 45 || warn >= 1 ? [MZ('mittel', 'medium'), 'warn'] : [MZ('gering', 'low'), 'ok'];
  b.innerHTML = `<div class="mg-grid">${mgruiCard('🏛 ' + MZ('Vertrauen des Vorstands', 'Board trust'), mgruiGauge(bd.trust, MZ('Vertrauen', 'Trust')) + `<p class="ta">${MZ('Entlassungsgefahr', 'Risk of dismissal')}: <span class="mg-tag ${danger[1]}">${danger[0]}</span></p><div class="mg-rw"><span>${MZ('Verwarnungen', 'Warnings')}</span>${mgruiPips(warn, 3)}</div>`)}
    ${mgruiCard('🎯 ' + MZ('Erwartungen & Ziele', 'Expectations & goals'), `<p class="mg-mute">${ex.pos != null ? MZ('Erwartete WM-Platzierung', 'Expected finish') + ': <b>P' + ex.pos + '</b>' : ''}${ex.budget != null ? ' · ' + MZ('Budget', 'Budget') + ': <b>' + mgruiMoney(ex.budget) + '</b>' : ''}</p>` + (goals.length ? goals.map(g => `<div class="mg-goal${g.done ? ' ok' : ''}"><span>${g.done ? '✔' : '◎'} ${mgruiH(mgruiGoalT(g))}</span>${mgruiBar(mgruiGoalP(g), Math.round(mgruiGoalP(g)) + '%', g.done ? 'ok' : '')}</div>`).join('') : mgruiEmpty(MZ('Keine aktiven Ziele.', 'No active goals.'))))}
    ${mgruiCard('⚠️ ' + MZ('Warnungen & Krisen', 'Warnings & crises'), bd.crisis ? `<div class="mg-crisis"><b>${mgruiH(bd.crisis.title || bd.crisis.name || MZ('Krise', 'Crisis'))}</b><p>${mgruiH(bd.crisis.txt || bd.crisis.text || bd.crisis.desc || '')}</p></div>` : mgruiEmpty(MZ('Keine akute Krise. Der Vorstand beobachtet dich.', 'No acute crisis. The board is watching.')))}
    ${mgruiCard('💼 ' + MZ('Investoren', 'Investors'), inv.length ? mgruiTable([MZ('Investor', 'Investor'), MZ('Anteil', 'Stake'), MZ('Einfluss', 'Influence')], inv.map(i => [mgruiH(i.name), mgruiNum((i.stake <= 1 ? i.stake * 100 : i.stake), 1) + '%', mgruiH(i.say || i.infl || i.note || '–')])) : mgruiEmpty(MZ('Keine Investoren – du besitzt das Team allein.', 'No investors – you own the team outright.')))}
    ${mgruiCard('🏦 ' + MZ('Übernahmeangebote', 'Takeover offers'), `<p class="mg-mute">${MZ('Teams in finanzieller Krise können übernommen werden – ein Aufstieg für deine Karriere.', 'Teams in financial trouble can be taken over – a career step up.')}</p>` + mgruiTakeoverBox(), 'wide')}</div>`;
  b.querySelectorAll('[data-to]').forEach(x => x.onclick = () => mgruiTakeoverDlg(x.dataset.to));
};
// ---------- Tab: Rennkalender ----------
let mgruiCalSel = -1;
MGRUI_R.cal = function (b) {
  const m = mgruiM(), t = mgruiMe(), cal = mgruiCall('mgrCalendar') || [], nxt = cal.find(x => !x.done); if (mgruiCalSel < 0) mgruiCalSel = nxt ? nxt.round : 0; const sel = cal.find(x => x.round === mgruiCalSel) || cal[0];
  const resTxt = r => { if (!r) return '–'; if (typeof r !== 'object') return mgruiH(mgruiRes('', r)); const nm = id => { const d = mgruiDrvOf(id); return d ? mgruiDName(d) : (((mgruiM().hist || {}).drv || {})[id] || {}).name || id; }; return `🥇 ${mgruiH(r.winName || nm(r.win))}${r.team ? ' <small class="mg-mute">(' + mgruiH(mgruiTName(r.team)) + ')</small>' : ''}${r.pole ? ` · Pole: ${mgruiH(nm(r.pole))}` : ''}${r.wx === 'rain' ? ' 🌧' : ''}`; };
  const tk = sel ? mgruiTrk(sel.trk) : null;
  b.innerHTML = `<div class="mg-split mg-splitc"><div class="mg-card mg-cal">${mgruiTable(['#', MZ('Strecke', 'Circuit'), MZ('Datum', 'Date'), MZ('Ergebnis', 'Result')], cal.map(c => { const k = mgruiTrk(c.trk); return { cls: (c.round === mgruiCalSel ? 'mg-sel ' : '') + (nxt && c.round === nxt.round ? 'nxt ' : '') + (c.done ? 'done' : ''), c: [`<a data-r="${c.round}">${c.round + 1}</a>`, `<a data-r="${c.round}">${mgruiH(k.circuit || k.id)}</a> ${c.sprint ? '<span class="mg-tag warn">S</span>' : ''}<small class="mg-mute"> ${mgruiH(k.country || '')}</small>`, mgruiH(c.date || ''), c.done ? resTxt(c.result) : (nxt && c.round === nxt.round ? '<b>▶ ' + MZ('Nächstes', 'Next') + '</b>' : '')] }; }))}</div>
    <div class="mg-det mg-card">${tk ? `<h3>${mgruiH(tk.circuit || tk.id)}</h3><p class="mg-mute">${mgruiH(tk.city || '')}, ${mgruiH(tk.country || '')} · ${MZ('Lauf', 'Round')} ${sel.round + 1}</p><canvas data-trk="${sel.trk}" width="420" height="300" class="mg-trkcv big"></canvas>
      <div class="mg-chips2"><span class="mg-tag">${tk.km} km</span><span class="mg-tag">${tk.turns} ${MZ('Kurven', 'turns')}</span>${sel.sprint ? `<span class="mg-tag warn">Sprint</span>` : ''}${sel.done ? `<span class="mg-tag ok">${MZ('gefahren', 'done')}</span>` : ''}</div>${sel.done ? `<p>${resTxt(sel.result)}</p>` : ''}${nxt && sel.round === nxt.round ? `<button class="btn pri" data-go="wk" type="button">🏁 ${MZ('Zum Rennwochenende', 'To race weekend')}</button>` : ''}` : ''}</div></div>`;
  b.querySelectorAll('a[data-r]').forEach(x => x.onclick = () => { mgruiCalSel = +x.dataset.r; mgruiRender(); });
  b.querySelectorAll('[data-go]').forEach(x => x.onclick = () => { MGRUI_S.tab = x.dataset.go; mgruiRender(); });
};
// ---------- Tab: Nachrichten ----------
const MGRUI_NIC = { race: '🏁', transfer: '🔁', market: '🔁', contract: '📑', tech: '🔧', dev: '🔧', finance: '💶', money: '💶', board: '🏛', sponsor: '🤝', rules: '⚖️', driver: '🧑‍✈️', staff: '👥', academy: '🎓', world: '🌍' };
const MGRUI_CATN = { race: ['Rennen', 'Race'], transfer: ['Transfer', 'Transfer'], driver: ['Fahrer', 'Drivers'], board: ['Vorstand', 'Board'], rules: ['Regeln', 'Rules'], tech: ['Technik', 'Tech'], team: ['Team', 'Team'], fin: ['Finanzen', 'Finance'], sponsor: ['Sponsoren', 'Sponsors'], staff: ['Personal', 'Staff'], academy: ['Akademie', 'Academy'] };
const mgruiCatN = c => MGRUI_CATN[c] ? MZ(MGRUI_CATN[c][0], MGRUI_CATN[c][1]) : c;
MGRUI_R.news = function (b) {
  const all = mgruiNews(150), cats = [...new Set(all.map(n => n.cat).filter(Boolean))], f = MGRUI_S.newsF, list = all.filter(n => f === 'all' || n.cat === f || (f === '@me' && n.tid === mgruiM().me));
  b.innerHTML = `<div class="mg-tabs"><button type="button" class="mg-tabb${f === 'all' ? ' on' : ''}" data-f="all">${MZ('Alle', 'All')} <em>${all.length}</em></button><button type="button" class="mg-tabb${f === '@me' ? ' on' : ''}" data-f="@me">⭐ ${MZ('Mein Team', 'My team')}</button>${cats.map(c => `<button type="button" class="mg-tabb${f === c ? ' on' : ''}" data-f="${mgruiH(c)}">${MGRUI_NIC[c] || '•'} ${mgruiH(mgruiCatN(c))} <em>${all.filter(n => n.cat === c).length}</em></button>`).join('')}</div>
    ${mgruiCard('', list.length ? `<ul class="mg-news big">${list.map(n => `<li class="${n.tid === mgruiM().me ? 'me' : ''}"><i>${MGRUI_NIC[n.cat] || '•'}</i><div><small>${mgruiH(n.t || '')} · ${mgruiH(mgruiCatN(n.cat || ''))}${n.tid ? ' · ' + mgruiH(mgruiTName(n.tid)) : ''}</small>${mgruiH(n.txt)}</div></li>`).join('')}</ul>` : mgruiEmpty(MZ('Keine Nachrichten in dieser Kategorie.', 'No news in this category.')))}`;
  b.querySelectorAll('[data-f]').forEach(x => x.onclick = () => { MGRUI_S.newsF = x.dataset.f; mgruiRender(); });
};
// ---------- Tab: Statistiken & Historie ----------
MGRUI_R.stat = function (b) {
  const m = mgruiM(), t = mgruiMe(), H = m.hist || { seasons: [], drv: {}, teamsHist: {} }, tab = MGRUI_S.statTab, std = mgruiStd(); let body = '';
  const dn = id => { const d = mgruiDrvOf(id); return d ? mgruiDName(d) : String(id || '–'); };
  if (tab === 'seasons') {
    body = (H.seasons || []).length ? mgruiTable([MZ('Jahr', 'Year'), MZ('Weltmeister', 'Champion'), MZ('Konstrukteure', 'Constructors'), MZ('Dein Platz', 'Your pos.'), MZ('Punkte', 'Points'), ''], H.seasons.slice().reverse().map((s, i) => [s.year, '🏆 ' + mgruiH(dn(s.champD)), mgruiH(mgruiTName(s.champT)), s.me ? 'P' + s.me.pos : '–', s.me ? s.me.pts : '–', `<button class="btn sm" data-ss="${H.seasons.length - 1 - i}" type="button">${MZ('Details', 'Details')}</button>`])) : mgruiEmpty(MZ('Noch keine abgeschlossene Saison.', 'No completed season yet.'));
  } else if (tab === 'drivers') body = mgruiTable(['#', MZ('Fahrer', 'Driver'), 'Team', MZ('Pkt', 'Pts'), MZ('Siege', 'Wins'), MZ('Podien', 'Pod.')], std.drivers.map((x, i) => ({ cls: x.tid === m.me ? 'me' : '', c: [i + 1, mgruiH(x.name), mgruiH(mgruiTName(x.tid)), x.pts, x.w, x.p] }))) || '';
  else if (tab === 'teams') body = mgruiTable(['#', 'Team', MZ('Pkt', 'Pts')], std.teams.map((x, i) => ({ cls: x.tid === m.me ? 'me' : '', c: [i + 1, mgruiH(mgruiTName(x.tid)), x.pts] })));
  else if (tab === 'records') {
    const dr = Object.keys(H.drv || {}).map(id => ({ id, s: H.drv[id] })), top = (k, n) => dr.slice().sort((a, c) => (c.s[k] || 0) - (a.s[k] || 0)).filter(x => x.s[k]).slice(0, n || 5), rec = mgruiCall('mgrRecords');
    const list = (k, ti) => mgruiCard(ti, top(k).length ? mgruiTable(['#', MZ('Fahrer', 'Driver'), '∑'], top(k).map((x, i) => [i + 1, mgruiH(dn(x.id)), '<b>' + x.s[k] + '</b>'])) : mgruiEmpty('–'));
    const th = Object.keys(H.teamsHist || {}).map(id => ({ id, s: H.teamsHist[id] })).sort((a, c) => (c.s.titles || 0) - (a.s.titles || 0)).filter(x => x.s.titles || x.s.wins).slice(0, 5);
    body = `<div class="mg-grid">${list('titles', '🏆 ' + MZ('Weltmeistertitel', 'World titles'))}${list('wins', '🥇 ' + MZ('Siege', 'Wins'))}${list('poles', '⏱ Poles')}${list('pods', '🥉 ' + MZ('Podien', 'Podiums'))}${list('races', '🏎 ' + MZ('Rennen', 'Races'))}${mgruiCard('🏭 ' + MZ('Teams', 'Teams'), th.length ? mgruiTable(['Team', MZ('Titel', 'Titles'), MZ('Siege', 'Wins')], th.map(x => [mgruiH(mgruiTName(x.id)), x.s.titles || 0, x.s.wins || 0])) : mgruiEmpty('–'))}
      ${rec && rec.ok !== false && typeof rec === 'object' ? mgruiCard('📚 ' + MZ('Weitere Rekorde', 'More records'), mgruiGenericView(rec), 'wide') : ''}</div>`;
  } else if (tab === 'career') {
    const ids = Object.keys(H.drv || {}).filter(id => (H.drv[id].career || []).length), sel = MGRUI_S.statDrv && H.drv[MGRUI_S.statDrv] ? MGRUI_S.statDrv : ((t.drivers || [])[0] || ids[0]), car = (mgruiCall('mgrDriverCareer', sel) || null), cr = (car && Array.isArray(car) ? car : car && car.career) || (H.drv[sel] && H.drv[sel].career) || [];
    body = `<label class="mg-fl">${MZ('Fahrer', 'Driver')}<select id="stDrv">${ids.map(id => `<option value="${id}"${id === sel ? ' selected' : ''}>${mgruiH(dn(id))} (${H.drv[id].career.length} ${MZ('Saisons', 'seasons')})</option>`).join('')}</select></label>` + (cr.length ? `<div class="mg-two"><div>${mgruiLine([{ n: MZ('WM-Platz', 'Standing'), c: '#ffd60a', d: cr.map(c => c.pos) }], { labels: cr.map(c => c.y), rev: true, min: 1, int: true, fmt: v => Math.round(v), h: 180 })}</div><div>${mgruiLine([{ n: MZ('Punkte', 'Points'), c: '#4f7dff', d: cr.map(c => c.pts) }], { labels: cr.map(c => c.y), h: 180, zero: true })}</div></div>` + mgruiTable([MZ('Jahr', 'Year'), 'Team', MZ('Platz', 'Pos'), MZ('Punkte', 'Pts'), MZ('Siege', 'Wins'), MZ('Podien', 'Pod.')], cr.map(c => [c.y, mgruiH(mgruiTName(c.tid)), 'P' + c.pos, c.pts, c.w, c.p])) : mgruiEmpty(MZ('Noch keine Karrieredaten.', 'No career data yet.')));
  } else if (tab === 'multi') {
    const S = H.seasons || [], mine = S.map(s => s.me || {});
    body = S.length ? `<div class="mg-grid">${mgruiCard('🏆 ' + MZ('Teamplatz', 'Team position'), mgruiLine([{ n: MZ('Platz', 'Pos'), c: '#ffd60a', d: mine.map(x => x.pos) }], { labels: S.map(s => s.year), rev: true, min: 1, max: 11, int: true, fmt: v => Math.round(v), h: 170 }))}${mgruiCard('⭐ ' + MZ('Punkte', 'Points'), mgruiLine([{ n: MZ('Punkte', 'Points'), c: '#4f7dff', d: mine.map(x => x.pts) }], { labels: S.map(s => s.year), h: 170, zero: true }))}${mgruiCard('💶 ' + MZ('Budget', 'Budget'), mgruiLine([{ n: MZ('Budget', 'Budget'), c: '#36d17a', d: mine.map(x => x.budget) }], { labels: S.map(s => s.year), fmt: mgruiMC, h: 170 }))}
      ${mgruiCard('🚗 ' + MZ('Einnahmen vs. Ausgaben', 'Income vs. expenses'), (t.ledHist || []).length ? mgruiLine([{ n: MZ('Einnahmen', 'Income'), c: '#36d17a', d: t.ledHist.map(h => h.inc) }, { n: MZ('Ausgaben', 'Expenses'), c: '#ff5a4a', d: t.ledHist.map(h => h.exp) }], { labels: t.ledHist.map(h => h.y), fmt: mgruiMC, h: 170, area: false }) : mgruiEmpty('–'))}</div>` : mgruiEmpty(MZ('Mehrjahresdiagramme erscheinen nach der ersten Saison.', 'Multi-year charts appear after the first season.'));
  }
  b.innerHTML = `<div class="mg-tabs">${[['seasons', '📚', MZ('Saisonarchiv', 'Season archive')], ['drivers', '🧑‍✈️', MZ('Fahrertabelle', 'Driver table')], ['teams', '🏭', MZ('Teamtabelle', 'Team table')], ['records', '🏅', MZ('Rekorde', 'Records')], ['career', '📈', MZ('Karriereverläufe', 'Careers')], ['multi', '📊', MZ('Mehrjahresdiagramme', 'Multi-year charts')]].map(s => `<button type="button" class="mg-tabb${tab === s[0] ? ' on' : ''}" data-st="${s[0]}">${s[1]} ${s[2]}</button>`).join('')}</div>${tab === 'records' ? body : mgruiCard('', body)}`;
  b.querySelectorAll('[data-st]').forEach(x => x.onclick = () => { MGRUI_S.statTab = x.dataset.st; mgruiRender(); });
  const sd = $('#stDrv'); if (sd) sd.onchange = () => { MGRUI_S.statDrv = sd.value; mgruiRender(); };
  b.querySelectorAll('[data-ss]').forEach(x => x.onclick = () => { const s = H.seasons[+x.dataset.ss]; mgruiDlg({ title: MZ('Saison ', 'Season ') + s.year, html: `<h4>${MZ('Fahrer-WM', 'Drivers')}</h4>${mgruiTable(['#', MZ('Fahrer', 'Driver'), 'Team', MZ('Pkt', 'Pts'), MZ('S', 'W'), 'P'], (s.drvTable || []).map((r, i) => [i + 1, mgruiH(Array.isArray(r) ? (r[1] || dn(r[0])) : r.name), mgruiH(mgruiTName(Array.isArray(r) ? r[2] : r.tid)), Array.isArray(r) ? r[3] : r.pts, Array.isArray(r) ? r[4] : r.w, Array.isArray(r) ? r[5] : r.p]))}<h4>${MZ('Konstrukteure', 'Constructors')}</h4>${mgruiTable(['#', 'Team', MZ('Pkt', 'Pts')], (s.teamTable || []).map((r, i) => [i + 1, mgruiH(mgruiTName(r[0])), r[1]]))}<h4>${MZ('Rennen', 'Races')}</h4>${mgruiTable(['#', MZ('Strecke', 'Circuit'), MZ('Sieger', 'Winner'), 'Pole'], (s.results || []).map(r => [r.r + 1, mgruiH((mgruiTrk(r.trk).circuit || '').replace(/ (International|Circuit|Racing Course).*/, '')), mgruiH(dn(r.win)), mgruiH(dn(r.pole))]))}` }); });
};
// ---------- Tab: Regeln & Abstimmungen ----------
MGRUI_R.rules = function (b) {
  const m = mgruiM(), R = mgruiCall('mgrRules') || m.rules || {}, votes = R.votes || (m.rules && m.rules.votes) || [], log = R.log || (m.rules && m.rules.log) || [];
  const sect = (ti, o) => o && typeof o === 'object' ? mgruiCard(ti, mgruiGenericView(o)) : '';
  b.innerHTML = `<div class="mg-grid">${mgruiCard('💶 ' + MZ('Kostenobergrenze', 'Cost cap'), `<div class="mg-bigv">${mgruiMoney(R.cap != null ? R.cap : (m.rules || {}).cap || 0)}</div><p class="mg-mute">${MZ('Regelwerk', 'Regulations')} ${R.year || m.season}</p>`)}${sect('⚙️ ' + MZ('Motorenregeln', 'Engine rules'), R.engine)}${sect('🌀 ' + MZ('Aero-Regeln', 'Aero rules'), R.aero)}${R.next ? mgruiCard('🔮 ' + MZ('Nächste Änderungen', 'Upcoming changes'), mgruiGenericView(R.next)) : ''}</div>
    ${mgruiCard('🗳 ' + MZ('Abstimmungen', 'Votes'), votes.length ? votes.map(v => `<div class="mg-vote${v.done ? ' done' : ''}"><div><b>${mgruiH(v.txt)}</b><small class="mg-mute">${MZ('Dafür', 'Yes')} ${v.yes} · ${MZ('Dagegen', 'No')} ${v.no}${v.done ? ' · ' + MZ('beschlossen', 'decided') : ''}${v.my != null ? ' · ' + MZ('Deine Stimme: ', 'Your vote: ') + (v.my ? MZ('Ja', 'Yes') : MZ('Nein', 'No')) : ''}</small>${mgruiBar(100 * v.yes / Math.max(1, v.yes + v.no), '')}</div><div class="btns"><button class="btn sm${v.my === true ? ' pri' : ''}" data-v="${v.id}:1" type="button"${v.done ? ' disabled' : ''}>👍 ${MZ('Ja', 'Yes')}</button><button class="btn sm${v.my === false ? ' pri' : ''}" data-v="${v.id}:0" type="button"${v.done ? ' disabled' : ''}>👎 ${MZ('Nein', 'No')}</button></div></div>`).join('') : mgruiEmpty(MZ('Zurzeit keine offene Abstimmung.', 'No open vote right now.')))}
    ${mgruiCard('📜 ' + MZ('Regel-Chronik', 'Rule log'), log.length ? `<ul class="mg-news">${log.slice(-15).reverse().map(l => `<li>${mgruiH(typeof l === 'string' ? l : l.txt || JSON.stringify(l))}</li>`).join('')}</ul>` : mgruiEmpty('–'))}`;
  b.querySelectorAll('[data-v]').forEach(x => x.onclick = () => { const [id, y] = x.dataset.v.split(':'); mgruiAct('mgrVote', [id, y === '1'], MZ('Stimme abgegeben.', 'Vote cast.')); });
};
// ---------- Tab: Spielstand ----------
function mgruiExport() {
  const st = mgruiM(); if (!st) return; const mm = mgruiM(), blob = new Blob([JSON.stringify(st)], { type: 'application/json' }), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'f1-empire-' + (mm.name || 'karriere').replace(/[^\w-]+/g, '_') + '-' + mm.season + '.json'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); mgruiToast(MZ('Export gestartet.', 'Export started.'));
}
function mgruiImport() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json,text/plain'; inp.onchange = () => {
    const f = inp.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => {
      const txt = String(rd.result || ''); let z = txt;
      if (txt.trim()[0] === '{') { let o; try { o = JSON.parse(txt); } catch (e) { mgruiToast(MZ('Ungültige JSON-Datei.', 'Invalid JSON file.'), true); return; } if (!o || !o.teams || !o.drivers || o.me == null) { mgruiToast(MZ('Das ist kein Manager-Spielstand.', 'This is not a manager save.'), true); return; } z = mgruiHas('mgrZip') ? mgrZip(txt) : txt; }
      const r = mgruiCall('mgrImport', z); if (r === undefined) { mgruiToast(MZ('Import noch nicht verfügbar.', 'Import not available yet.'), true); return; }
      if (r && r.ok === false) { mgruiToast(r.err, true); return; }
      MGRUI_S.wiz = null; MGRUI_S.prev = {}; mgruiToast(MZ('Spielstand importiert.', 'Save imported.')); mgruiRender();
    }; rd.readAsText(f);
  }; inp.click();
}
MGRUI_R.save = function (b) {
  const m = mgruiM(), sl = mgruiCall('mgrSlots') || [];
  b.innerHTML = `<div class="mg-grid">${mgruiCard('💾 ' + MZ('Speichern', 'Save'), `<label class="mg-fl">${MZ('Name des Spielstands', 'Save name')}<input id="svName" maxlength="30" value="${mgruiH((m.name || 'Karriere') + ' ' + m.season + ' R' + (m.round + 1))}"></label><div class="btns"><button class="btn pri" id="svGo" type="button">💾 ${MZ('In neuem Slot speichern', 'Save to new slot')}</button></div><p class="mg-mute">${MZ('Dein Fortschritt wird außerdem automatisch gespeichert.', 'Your progress is also saved automatically.')}</p>`)}
    ${mgruiCard('📦 ' + MZ('Export / Import', 'Export / import'), `<p class="mg-mute">${MZ('Sichere deine Karriere als JSON-Datei oder lade eine Datei.', 'Back up your career as a JSON file or load one.')}</p><div class="btns"><button class="btn" id="svExp" type="button">⬇ ${MZ('Exportieren (JSON)', 'Export (JSON)')}</button><button class="btn" id="svImp" type="button">⬆ ${MZ('Importieren', 'Import')}</button></div>`)}
    ${mgruiCard('🆕 ' + MZ('Neue Karriere', 'New career'), `<p class="mg-mute">${MZ('Beginnt eine neue Karriere mit neuem Team. Speichere vorher einen Slot!', 'Start a new career with a new team. Save a slot first!')}</p><div class="btns"><button class="btn danger" id="svNew" type="button">🗑 ${MZ('Karriere zurücksetzen', 'Reset career')}</button></div>`)}</div>
    ${mgruiCard('🗂 ' + MZ('Spielstand-Slots', 'Save slots'), sl.length ? sl.map(s => `<div class="mg-slot"><div><b>${mgruiH(s.name)}</b><small>${mgruiH(s.desc || '')} · ${s.t ? new Date(s.t).toLocaleString(langInfo().loc) : ''}</small></div><div class="btns"><button class="btn pri sm" data-ld="${mgruiH(s.id)}" type="button">${MZ('Laden', 'Load')}</button><button class="btn danger sm" data-dl="${mgruiH(s.id)}" type="button">${MZ('Löschen', 'Delete')}</button></div></div>`).join('') : mgruiEmpty(MZ('Noch keine Slots.', 'No slots yet.')))}`;
  $('#svGo').onclick = () => mgruiAct('mgrSaveSlot', [$('#svName').value.trim() || 'Karriere'], MZ('Gespeichert.', 'Saved.'));
  $('#svExp').onclick = mgruiExport; $('#svImp').onclick = mgruiImport; $('#svNew').onclick = mgruiNewCareer;
  b.querySelectorAll('[data-ld]').forEach(x => x.onclick = () => mgruiConfirm(MZ('Spielstand laden? Der aktuelle, nicht gespeicherte Stand geht verloren.', 'Load save? Unsaved progress is lost.'), () => { const r = mgruiAct('mgrLoad', [x.dataset.ld], MZ('Geladen.', 'Loaded.')); }, MZ('Laden', 'Load')));
  b.querySelectorAll('[data-dl]').forEach(x => x.onclick = () => mgruiConfirm(MZ('Slot endgültig löschen?', 'Delete this slot permanently?'), () => mgruiAct('mgrDelSlot', [x.dataset.dl], MZ('Gelöscht.', 'Deleted.'))));
};
// ---------- Tab: Rennwochenende ----------
const MGRUI_STEPS = [['brief', '📋', 'Briefing', 'Briefing'], ['fp', '🛠', 'Training', 'Practice'], ['setup', '⚙️', 'Setup', 'Setup'], ['quali', '⏱', 'Qualifying', 'Qualifying'], ['race', '🏁', 'Rennen', 'Race'], ['review', '📊', 'Analyse', 'Analysis']];
const MGRUI_BR = { att: ['⚔️', 'Angriff', 'Attack', 'Mehr Tempo, mehr Risiko für Fehler und Kollisionen.', 'More pace, more risk of errors and contact.'], bal: ['⚖️', 'Ausgewogen', 'Balanced', 'Solider Kompromiss aus Tempo und Sicherheit.', 'Solid trade-off between pace and safety.'], con: ['🛡', 'Konservativ', 'Conservative', 'Sicher ins Ziel, weniger Fehler, etwas langsamer.', 'Safe to the flag, fewer errors, a bit slower.'] };
function mgruiAfterLaunch() { const m = mgruiM(); MGRUI_S.raceOn = true; MGRUI_S.launchRound = m ? m.round : 0; mgruiHide(); return true; }
function mgruiGoStep(s) { MGRUI_S.wkStep = s; const w = mgruiCall('mgrWeekend') || {}, a = MGRUI_STEPS.findIndex(x => x[0] === s), b = MGRUI_STEPS.findIndex(x => x[0] === w.stage); if (a > b && s !== 'review' && mgruiHas('mgrWeekendStage')) mgruiCall('mgrWeekendStage', s); mgruiRender(); }
function mgruiResultTable(rows) {
  return mgruiTable(['P', MZ('Fahrer', 'Driver'), 'Team', MZ('Zeit/Status', 'Time/Status'), MZ('Pkt', 'Pts')], rows.map((r, i) => { const o = Array.isArray(r) ? { did: r[0], tid: r[1], pts: r[2], st: r[3] } : r, d = mgruiDrvOf(o.did || o.id || o.d), tid = o.tid || (d && d.team), me = tid === mgruiM().me; return { cls: me ? 'me' : '', c: [o.pos || o.p || i + 1, mgruiH(d ? mgruiDName(d) : (o.name || o.did || '–')), mgruiH(mgruiTName(tid)), mgruiH(o.status || o.st || o.time || (o.dnf ? 'DNF' : '') || ''), o.pts != null ? o.pts : o.points != null ? o.points : ''] }; }));
}
function mgruiReviewView(r) {
  if (!r || typeof r !== 'object' || r.ok === false) return mgruiEmpty(MZ('Noch keine Analyse – fahre oder simuliere zuerst das Rennen.', 'No analysis yet – race or simulate first.'));
  const m = mgruiM(); let h = '';
  if (r.lines) h += mgruiCard('📊 ' + MZ('Analyse: ', 'Analysis: ') + mgruiH(r.track || '') + (r.wx === 'rain' ? ' 🌧' : ''), `<ul class="mg-news big">${r.lines.map(l => `<li><i>${{ pos: '🏎', mate: '🤝', setup: '⚙️', money: '💶', orders: '📻', wx: '🌦', tip: '💡' }[l.k] || '•'}</i><div>${mgruiH(l.txt)}${l.delta != null && l.delta !== 0 ? `<small class="${l.delta > 0 ? 'pos' : 'neg'}">${l.delta > 0 ? '▲' : '▼'} ${Math.abs(l.delta)} ${MZ('Plätze', 'places')}</small>` : ''}</div></li>`).join('')}</ul>`);
  if (r.rows) h += mgruiCard('🏁 ' + MZ('Ergebnis', 'Classification'), mgruiTable(['P', MZ('Start', 'Grid'), MZ('Fahrer', 'Driver'), 'Team', ''], r.rows.map(x => ({ cls: x.tid === m.me ? 'me' : '', c: [x.dnf ? 'DNF' : x.pos, x.grid, mgruiH(x.name || mgruiDName(mgruiDrvOf(x.did))), mgruiH(x.team || mgruiTName(x.tid)), (x.pole ? '<span class="mg-tag">POLE</span>' : '') + (x.fl ? '<span class="mg-tag gold">⏱ FL</span>' : '') + (!x.dnf && x.grid - x.pos ? `<small class="${x.grid > x.pos ? 'pos' : 'neg'}">${x.grid > x.pos ? '▲' : '▼'}${Math.abs(x.grid - x.pos)}</small>` : '')] }))), 'wide');
  return h || mgruiCard('', mgruiGenericView(r));
}
MGRUI_R.wk = function (b) {
  const m = mgruiM(), t = mgruiMe(), end = mgruiCall.bind(null);
  if (m.phase === 'offseason') {
    b.innerHTML = mgruiCard('🌅 ' + MZ('Zwischensaison ', 'Off-season ') + m.season, `<p>${MZ('Die Saison ist vorbei. Verträge laufen aus, Regeln ändern sich und der Fahrermarkt ist in Bewegung. Prüfe Fahrer, Personal, Entwicklung und Abstimmungen, bevor du die neue Saison startest.', 'The season is over. Contracts expire, rules change and the driver market is moving. Review drivers, staff, development and votes before starting the new season.')}</p>
      <div class="btns">${[['drv', '🧑‍✈️', MZ('Verträge', 'Contracts')], ['mkt', '🔁', MZ('Transfermarkt', 'Transfers')], ['rules', '⚖️', MZ('Abstimmungen', 'Votes')], ['dev', '🔧', MZ('Entwicklung', 'Development')]].map(x => `<button class="btn" data-go="${x[0]}" type="button">${x[1]} ${x[2]}</button>`).join('')}<button class="btn pri big" id="wkNext" type="button">🚀 ${MZ('Neue Saison starten', 'Start new season')}</button></div>`);
    b.querySelectorAll('[data-go]').forEach(x => x.onclick = () => { MGRUI_S.tab = x.dataset.go; mgruiRender(); });
    $('#wkNext').onclick = () => { MGRUI_S.wkStep = null; mgruiAct('mgrNextSeason', [], MZ('Neue Saison gestartet!', 'New season started!')); };
    return;
  }
  const cal = mgruiCall('mgrCalendar') || [], nx = cal.find(x => !x.done);
  if (!nx || m.round >= 24) {
    b.innerHTML = mgruiCard('🏆 ' + MZ('Saison beendet', 'Season complete'), `<p>${MZ('Alle Rennen sind gefahren. Schließe die Saison ab: Preisgelder, Vorstandsbewertung, Titelvergabe und Vertragsende.', 'All races are done. Close the season: prize money, board review, titles and contract expiry.')}</p><div class="btns"><button class="btn pri big" id="wkEnd" type="button">🏁 ${MZ('Saison abschließen', 'Close season')}</button></div>`) + mgruiReviewView(MGRUI_S.review);
    $('#wkEnd').onclick = () => { MGRUI_S.wkStep = null; mgruiAct('mgrEndSeason', [], MZ('Saison abgeschlossen.', 'Season closed.')); }; return;
  }
  const w = mgruiCall('mgrWeekend') || m.weekend || {}, ix = MGRUI_STEPS.findIndex(s => s[0] === (w.stage || 'brief')), step = MGRUI_S.wkStep || MGRUI_STEPS[Math.max(0, ix)][0], si = MGRUI_STEPS.findIndex(s => s[0] === step), tk = mgruiTrk(nx.trk), rt = mgruiCall('mgrRatings', m.me) || {};
  const head = `<div class="mg-wkhead"><canvas data-trk="${nx.trk}" width="200" height="130" class="mg-trkcv"></canvas><div><h3>${MZ('Lauf', 'Round')} ${nx.round + 1}: ${mgruiH(tk.circuit || tk.id)}</h3><p class="mg-mute">${mgruiH(tk.city || '')}, ${mgruiH(tk.country || '')} · ${tk.km} km · ${tk.turns} ${MZ('Kurven', 'turns')} ${nx.sprint ? '· <span class="mg-tag warn">Sprint</span>' : ''} · ${w.wx === 'rain' ? '🌧 ' + MZ('Regen', 'Rain') : '☀️ ' + MZ('trocken', 'dry')}${w.rainP != null ? ' <small class="mg-mute">(' + MZ('Regenrisiko ', 'rain chance ') + Math.round(w.rainP * 100) + '%)</small>' : ''}</p>
      <div class="mg-rw"><span>${MZ('Setup-Wissen', 'Setup knowledge')}</span>${mgruiBar(w.setupQ || 0, Math.round(w.setupQ || 0) + '%')}</div></div></div>
    <div class="mg-steps">${MGRUI_STEPS.map((s, i) => `<button type="button" class="mg-step${i === si ? ' on' : ''}${i < ix ? ' done' : ''}" data-s="${s[0]}"><i>${i < ix ? '✔' : s[1]}</i><b>${MZ(s[2], s[3])}</b></button>`).join('')}</div>`;
  let body = '', nextBtn = si < 5 ? `<button class="btn pri" data-s="${MGRUI_STEPS[si + 1][0]}" type="button">${MZ('Weiter: ', 'Next: ')}${MZ(MGRUI_STEPS[si + 1][2], MGRUI_STEPS[si + 1][3])} ➜</button>` : '';
  if (step === 'brief') {
    body = mgruiCard('📋 ' + MZ('Fahrerbriefing', 'Driver briefing'), (t.drivers || []).map(id => { const d = mgruiDrvOf(id), cur = (w.brief || {})[id] || 'bal'; return `<div class="mg-brief"><div><b>#${d.num} ${mgruiH(mgruiDName(d))}</b><small class="mg-mute">${MZ('Moral', 'Morale')} ${mgruiPct(d.morale)} · ${mgruiPersN((d.pers || {}).kind)}</small></div><div class="mg-opts">${Object.keys(MGRUI_BR).map(k => `<button type="button" class="btn${cur === k ? ' pri' : ''}" data-br="${id}:${k}"><b>${MGRUI_BR[k][0]} ${MZ(MGRUI_BR[k][1], MGRUI_BR[k][2])}</b><small>${MZ(MGRUI_BR[k][3], MGRUI_BR[k][4])}</small></button>`).join('')}</div></div>`; }).join('')) +
      mgruiCard('🏎 ' + MZ('Teamstärke', 'Team strength'), MGRUI_AREAS.map(a => `<div class="mg-rw"><span>${a[1]} ${MZ(a[2], a[3])}</span>${mgruiBar(t.car[a[0]], '')}<b>${mgruiNum(t.car[a[0]], 1)}</b></div>`).join(''));
  } else if (step === 'fp') {
    body = mgruiCard('🛠 ' + MZ('Freies Training', 'Free practice'), `<p>${w.fpDone ? '✅ ' + MZ('Training absolviert – Setup- und Reifenwissen aufgebaut.', 'Practice done – setup and tyre knowledge gained.') : MZ('Im Training sammelst du Setup- und Reifenwissen. Selbst fahren bringt mehr, simulieren geht schneller.', 'Practice builds setup and tyre knowledge. Driving yourself gives more, simulating is faster.')}</p>${mgruiBar(w.setupQ || 0, MZ('Setup-Wissen ', 'Setup knowledge ') + Math.round(w.setupQ || 0) + '%')}
      <div class="btns"><button class="btn pri" id="wkFpP" type="button">🎮 ${MZ('Training fahren (3D)', 'Drive practice (3D)')}</button><button class="btn" id="wkFpS" type="button">⚡ ${MZ('Training simulieren', 'Simulate practice')}</button></div>`);
  } else if (step === 'setup') {
    body = mgruiCard('⚙️ ' + MZ('Setup & Autowerte', 'Setup & car values'), `<p class="mg-mute">${MZ('Die Qualität deines Setups ergibt sich aus Training, Simulator und Personal.', 'Your setup quality comes from practice, simulator and staff.')}</p>${mgruiBar(w.setupQ || 0, MZ('Setup-Qualität ', 'Setup quality ') + Math.round(w.setupQ || 0) + '%', (w.setupQ || 0) > 70 ? 'ok' : '')}` + (rt.pace != null ? `<div class="mg-kpis">${mgruiKpi(MZ('Pace', 'Pace'), (rt.pace || 0) * 100, 'd', 'w.pace')}${['power', 'aero', 'chassis', 'susp', 'tyres', 'reliab'].filter(k => rt[k] != null).map(k => mgruiKpi(k, rt[k], 'd', 'w.' + k)).join('')}</div>` : '') + ((rt.drv || []).length ? mgruiTable([MZ('Fahrer', 'Driver'), 'Skill', MZ('Effektiv', 'Effective'), MZ('Moral', 'Morale')], rt.drv.map(d => [mgruiH(mgruiDName(mgruiDrvOf(d.did))), mgruiNum(d.skill, 3), mgruiNum(d.eff, 3), mgruiPct(d.morale)])) : ''));
  } else if (step === 'quali') {
    const qp = w.qualiPlan || {}; MGRUI_S.qp = MGRUI_S.qp || { tyre: 'S', runs: 2 };
    body = mgruiCard('⏱ ' + MZ('Qualifying-Plan', 'Qualifying plan'), `<p class="mg-mute">${MZ('Weichere Reifen sind schneller, aber der Gummi hält kürzer. Mehr Versuche = bessere Rundenzeit, aber höheres Verschleiß- und Fehlerrisiko.', 'Softer tyres are faster but wear quicker. More runs = better lap but more wear and risk.')}</p>
      <div class="mg-opts">${[['S', MZ('Weich', 'Soft'), '#ff3b3b'], ['M', MZ('Mittel', 'Medium'), '#ffd60a']].map(x => `<button type="button" class="btn${MGRUI_S.qp.tyre === x[0] ? ' pri' : ''}" data-qt="${x[0]}"><b><i class="mg-tyre" style="background:${x[2]}"></i> ${x[1]}</b></button>`).join('')}</div>
      <div class="mg-opts">${[1, 2, 3].map(n => `<button type="button" class="btn${MGRUI_S.qp.runs === n ? ' pri' : ''}" data-qr="${n}"><b>${n} ${MZ(n === 1 ? 'Versuch' : 'Versuche', n === 1 ? 'run' : 'runs')}</b></button>`).join('')}</div>
      <div class="btns"><button class="btn pri" id="wkQp" type="button">✔ ${MZ('Simulieren & Plan festlegen', 'Simulate & set plan')}</button>${mgruiHas('mgrStartQuali') ? `<button class="btn" id="wkQ3" type="button">🎮 ${MZ('Qualifying fahren (3D)', 'Drive qualifying (3D)')}</button>` : ''}</div>` + (MGRUI_S.qgrid && MGRUI_S.qgrid.round === m.round + '.' + m.season ? mgruiCard('🏁 ' + MZ('Startaufstellung', 'Starting grid'), mgruiTable(['P', MZ('Fahrer', 'Driver'), 'Team', MZ('Rückstand', 'Gap')], MGRUI_S.qgrid.grid.map(g => ({ cls: g.tid === m.me ? 'me' : '', c: [g.pos, mgruiH(g.name), mgruiH(mgruiTName(g.tid)), g.pos === 1 ? 'POLE' : '+' + mgruiNum(g.gap, 3) + ' s'] })))) : ''));
  } else if (step === 'race') {
    body = mgruiCard('🏁 ' + MZ('Rennen', 'Race'), `<p>${MZ('Starte das Rennen im 3D – du fährst selbst, dein Teamkollege wird von der KI gesteuert und über das Funk-Overlay dirigiert. Oder simuliere das Rennen auf Basis der gleichen Werte.', 'Start the race in 3D – you drive yourself, your team-mate is AI-controlled and directed via the live overlay. Or simulate the race using the same values.')}</p>
      <h4>${MZ('Stallorder', 'Team orders')}</h4><div class="mg-opts">${[['free', '🕊', 'Freies Rennen', 'Free race', 'Beide Fahrer dürfen kämpfen.', 'Both drivers may fight.'], ['fav0', '1️⃣', 'Fahrer 1 bevorzugen', 'Favour driver 1', mgruiDName(mgruiDrvOf((t.drivers || [])[0])), mgruiDName(mgruiDrvOf((t.drivers || [])[0]))], ['fav1', '2️⃣', 'Fahrer 2 bevorzugen', 'Favour driver 2', mgruiDName(mgruiDrvOf((t.drivers || [])[1])), mgruiDName(mgruiDrvOf((t.drivers || [])[1]))], ['hold', '🧊', 'Positionen halten', 'Hold positions', 'Kein Risiko im Teamduell.', 'No risk in the team duel.']].map(o => `<button type="button" class="btn${((w.orders && w.orders.kind) || 'free') === o[0] ? ' pri' : ''}" data-to2="${o[0]}"><b>${o[1]} ${MZ(o[2], o[3])}</b><small>${mgruiH(MZ(o[4], o[5]))}</small></button>`).join('')}</div>
      <h4>${MZ('Renndistanz & Fahrer', 'Race distance & driver')}</h4><div class="mg-opts">${[3, 5, 8, 12].map(n => `<button type="button" class="btn${(MGRUI_S.laps || (m.cfg && m.cfg.laps) || 5) === n ? ' pri' : ''}" data-lp="${n}"><b>${n} ${MZ('Runden', 'laps')}</b></button>`).join('')}</div><div class="mg-opts">${(t.drivers || []).map((id, i) => `<button type="button" class="btn${((m.cfg && m.cfg.drv) || 0) === i ? ' pri' : ''}" data-pd="${i}"><b>🎮 ${MZ('Du fährst: ', 'You drive: ')}${mgruiH(mgruiDName(mgruiDrvOf(id)))}</b></button>`).join('')}</div>
      <div class="btns"><button class="btn pri big" id="wkRace" type="button">🎮 ${MZ('Rennen im 3D starten', 'Start race in 3D')}</button><button class="btn big" id="wkSim" type="button">⚡ ${MZ('Rennen simulieren', 'Simulate race')}</button></div>`);
    nextBtn = '';
  } else {
    body = mgruiReviewView(MGRUI_S.review || (mgruiHas('mgrRaceReview') ? mgruiCall('mgrRaceReview') : null));
    nextBtn = `<button class="btn pri" id="wkAdv" type="button">⏭ ${MZ('Weiter zum nächsten Rennen', 'On to the next race')}</button>`;
  }
  b.innerHTML = head + body + `<div class="btns mg-wkf">${si > 0 ? `<button class="btn" data-s="${MGRUI_STEPS[si - 1][0]}" type="button">⬅ ${MZ('Zurück', 'Back')}</button>` : ''}${nextBtn}<button class="btn danger sm" id="wkRest" type="button">⏩ ${MZ('Rest der Saison simulieren', 'Simulate rest of season')}</button></div>`;
  b.querySelectorAll('[data-s]').forEach(x => x.onclick = () => mgruiGoStep(x.dataset.s));
  b.querySelectorAll('[data-br]').forEach(x => x.onclick = () => { const [id, k] = x.dataset.br.split(':'); mgruiAct('mgrBrief', [id, k], false); });
  const on = (id, fn) => { const e = $('#' + id); if (e) e.onclick = fn; };
  on('wkFpP', () => { const r = mgruiAct('mgrFP', ['play'], false, true); if (r && r.ok !== false && !mgruiAfterLaunch()) mgruiRender(); });
  on('wkFpS', () => { const r = mgruiAct('mgrFP', ['sim'], MZ('Training simuliert.', 'Practice simulated.')); });
  b.querySelectorAll('[data-qt]').forEach(x => x.onclick = () => { MGRUI_S.qp.tyre = x.dataset.qt; mgruiRender(); });
  b.querySelectorAll('[data-qr]').forEach(x => x.onclick = () => { MGRUI_S.qp.runs = +x.dataset.qr; mgruiRender(); });
  on('wkQ3', () => { const r = mgruiCall('mgrStartQuali'); if (r && r.ok === false) { mgruiToast(r.err, true); return; } mgruiAfterLaunch(); });
  on('wkQp', () => { const r = mgruiCall('mgrQualiPlan', MGRUI_S.qp); if (r && r.ok === false) mgruiToast(r.err, true); else if (r && r.grid) { MGRUI_S.qgrid = { round: m.round + '.' + m.season, grid: r.grid }; const mine = r.grid.filter(g => g.tid === m.me).map(g => mgruiDName(mgruiDrvOf(g.did)) + ' P' + g.pos).join(' · '); mgruiToast('⏱ ' + mine); } mgruiRender(); });
  b.querySelectorAll('[data-to2]').forEach(x => x.onclick = () => mgruiAct('mgrTeamOrder', [x.dataset.to2], false));
  b.querySelectorAll('[data-lp]').forEach(x => x.onclick = () => { MGRUI_S.laps = +x.dataset.lp; mgruiRender(); });
  b.querySelectorAll('[data-pd]').forEach(x => x.onclick = () => mgruiAct('mgrSetPlayerDriver', [+x.dataset.pd], false));
  on('wkRace', () => { const r = mgruiCall('mgrStartRace', { laps: MGRUI_S.laps || (m.cfg && m.cfg.laps) || 5 }); if (r === undefined) { mgruiToast(MZ('Noch nicht verfügbar.', 'Not available yet.'), true); return; } if (r && r.ok === false) { mgruiToast(r.err, true); return; } if (!mgruiAfterLaunch()) mgruiRender(); });
  on('wkSim', () => { const r = mgruiCall('mgrQuickSim'); if (r === undefined) { mgruiToast(MZ('Noch nicht verfügbar.', 'Not available yet.'), true); return; } if (r && r.ok === false) { mgruiToast(r.err, true); return; } MGRUI_S.review = mgruiHas('mgrRaceReview') ? mgruiCall('mgrRaceReview') : r; MGRUI_S.wkStep = 'review'; mgruiRender(); });
  on('wkAdv', () => { MGRUI_S.wkStep = null; MGRUI_S.review = null; mgruiRender(); });
  on('wkRest', () => mgruiConfirm(MZ('Alle verbleibenden Rennen der Saison automatisch simulieren? Du verpasst dabei alle Entscheidungen.', 'Automatically simulate all remaining races? You miss all decisions in between.'), () => { MGRUI_S.wkStep = null; mgruiAct('mgrSimSeasonRest', [], MZ('Saison simuliert.', 'Season simulated.')); }, MZ('Simulieren', 'Simulate')));
};
// ---------- Live-Overlay im 3D-Rennen ----------
const MGRUI_LIVE = [['swap', '🔁', 'Platztausch', 'Swap'], ['hold', '✋', 'Halten', 'Hold'], ['push', '🔥', 'Pushen', 'Push'], ['save', '🌿', 'Sparen', 'Save'], ['pit', '🛞', 'Boxenruf', 'Box']];
function mgruiLiveOrder(k) {
  if (performance.now() < MGRUI_S.liveCd) return; MGRUI_S.liveCd = performance.now() + 900;
  const r = mgruiCall('mgrLiveOrder', k); const e = $('#mgLive'); if (e) { e.classList.add('cd'); setTimeout(() => e.classList.remove('cd'), 900); }
  if (r && r.ok === false) mgruiToast(r.err || '⚠', true); else if (r && r.msg) mgruiToast(r.msg);
}
function mgruiLiveTick() {
  const f = mgruiFn('mgrLiveActive'); let on = false;
  try { on = !!f && f() && scr === 'race' && (flow === 'run' || flow === 'countdown') && $('#pauseOv').hidden; } catch (e) { on = false; }
  let e = $('#mgLive');
  if (!on) { if (e) e.remove(); } else if (!e) {
    e = el('div', 'mg-live'); e.id = 'mgLive'; e.innerHTML = `<small>${MZ('TEAMFUNK', 'TEAM RADIO')}</small>` + MGRUI_LIVE.map((x, i) => `<button type="button" data-k="${x[0]}" title="${MZ(x[2], x[3])}${i < 4 ? ' (F' + (i + 1) + ')' : ''}"><i>${x[1]}</i><span>${MZ(x[2], x[3])}</span>${i < 4 ? `<kbd>F${i + 1}</kbd>` : ''}</button>`).join(''); document.body.appendChild(e);
    e.querySelectorAll('button').forEach(x => { x.onmousedown = ev => ev.preventDefault(); x.onclick = () => { mgruiLiveOrder(x.dataset.k); x.blur(); }; });
  }
}
setInterval(mgruiLiveTick, 300);
window.addEventListener('keydown', e => {
  if (!$('#mgLive') || !/^F[1-4]$/.test(e.key) || e.ctrlKey || e.altKey || e.metaKey) return;
  const k = ['swap', 'push', 'save', 'pit'][+e.key[1] - 1]; e.preventDefault(); mgruiLiveOrder(k);
}, true);
