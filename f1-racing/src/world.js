// ---- F1-Welt: Fahrerkarten, Streckenführer, Kalender, Tabellen, Rekorde, Regelwerk, Trophäen, News, Rennberichte ----
// Alle Ansichten lesen echte Spieldaten (Karriere, Rennhistorie, Rekorde, Profilstatistik).
const DSTAT_X = { // erfundene Spielwerte: Reifenschonung / Regen / Erfahrung / Alter (konfigurierbar)
  HAM: [88, 92, 99, 41], LEC: [70, 84, 80, 28], NOR: [78, 80, 72, 26], PIA: [80, 82, 62, 25], VER: [76, 97, 92, 29], HAD: [62, 66, 40, 22],
  RUS: [82, 86, 78, 28], ANT: [74, 78, 48, 19], LAW: [66, 70, 52, 24], LIN: [58, 62, 30, 19], GAS: [72, 76, 74, 30], COL: [64, 68, 44, 23],
  ALO: [90, 94, 99, 44], STR: [66, 74, 78, 27], ALB: [84, 80, 70, 29], SAI: [86, 82, 84, 31], BEA: [68, 72, 50, 21], CAM: [60, 62, 28, 20],
  HUL: [78, 88, 90, 38], BOR: [66, 68, 46, 22], BOT: [80, 76, 92, 36], PER: [86, 78, 90, 36] };
function dAge(d) { const o = JSON.parse(store.get('dage', '{}') || '{}'); return o[d.tla] || (DSTAT_X[d.tla] || [0, 0, 0, 25])[3]; }
function driverStats(d) {
  const p = personaOf(d), x = DSTAT_X[d.tla] || [70, 70, 50, 25], sp = Math.round(60 + (d.skill - 0.85) * 260);
  const ov = { late: 6, dive: 10, patient: 2 }[p.style] || 0;
  return { speed: clamp(sp, 40, 100), tyre: x[0], over: clamp(Math.round(55 + p.agg * 30 + ov), 30, 100), def: clamp(Math.round(40 + p.defP * 55), 30, 100),
    cons: clamp(Math.round(100 - p.err * 28), 30, 100), rain: x[1], exp: x[2], agg: Math.round(p.agg * 100) };
}
// ---- Rennhistorie (wird nach jedem Rennen gefüllt) ----------------------------------------------------------------
function histGet() { try { return JSON.parse(store.get('hist', '[]')) || []; } catch (e) { return []; } }
function histAdd(rk, fl, myPos) {
  try {
    const h = histGet(), best = x => x ? x.drv.tla : '';
    const gain = rk.filter(c => !c.dnf && c.startPos).map(c => ({ t: c.drv.tla, n: c.startPos - (rk.indexOf(c) + 1) })).sort((a, b) => b.n - a.n);
    h.push({ t: Date.now(), tid: trk.id, sprint: !!session.sprint, laps: session.laps, wx: WX.mode || '', career: !!session.career, season: career ? career.seasonNo || 1 : 0,
      pod: rk.slice(0, 3).map(c => [c.drv.tla, c.team.id, c.drv.last]), fl: fl ? [fl.drv.tla, fl.bestLap] : null, me: myPos, st: player.startPos || 0, dnf: player.dnf ? 1 : 0,
      overs: player.overs || 0, ovTot: rk.reduce((a, c) => a + (c.overs || 0), 0), pits: rk.reduce((a, c) => a + (c.pitCount || 0), 0),
      outs: rk.filter(c => c.dnf).map(c => c.drv.tla), up: gain[0] && gain[0].n > 0 ? gain[0] : null, down: gain.length ? gain[gain.length - 1] : null,
      pole: rk.find(c => c.startPos === 1) ? best(rk.find(c => c.startPos === 1)) : '', pen: rk.filter(c => c.penalty > 0).length, drs: !!(typeof drsEnabled === 'function' && drsEnabled()) });
    while (h.length > 150) h.shift();
    store.set('hist', JSON.stringify(h));
    const r = JSON.parse(store.get('rrec', '{}')); // Streckenrekorde: schnellste Rennrunde und beste Platzierung
    const o = r[trk.id] || {};
    if (fl && (!o.fl || fl.bestLap < o.fl[1])) o.fl = [fl.drv.tla, fl.bestLap, !!fl.isPlayer];
    if (!player.dnf && (!o.pos || myPos < o.pos)) o.pos = myPos;
    if (!player.dnf && player.bestLap && (!o.my || player.bestLap < o.my)) o.my = player.bestLap;
    r[trk.id] = o; store.set('rrec', JSON.stringify(r));
  } catch (e) { /* Historie ist optional */ }
}
function qrecSet(id, t) { try { const r = JSON.parse(store.get('qrec', '{}')); if (t && (!r[id] || t < r[id])) { r[id] = t; store.set('qrec', JSON.stringify(r)); } } catch (e) { /* */ } }
// ---- Hilfen ------------------------------------------------------------------------------------------------------------
let wTab = 'teams', wSel = null;
const WTABS = ['teams', 'drivers', 'tracks', 'cal', 'champ', 'rec', 'trophy', 'news', 'hist', 'rules'];
const allDrivers = () => { const o = []; TEAMS.forEach((t, ti) => t.drivers.forEach((d, di) => o.push({ t, d, ti, di }))); return o; };
const wbar = (l, v) => `<div class="statrow"><span>${l}</span><div class="bar"><i style="width:${v}%"></i></div><b>${v}</b></div>`;
function teamPerf(t) { return Math.round(t.pace * 100); }
function wTrackById(id) { return TRACKS.find(x => x.id === id); }
function trackName(id) { const t = wTrackById(id); return t ? t.country : id; }
function seasonResults(tla) { // Platzierungen eines Fahrers in der gespeicherten Historie
  return histGet().filter(r => r.pod.some(p => p[0] === tla)).length;
}
// ---- Streckenführer (Karte, Kurvennummern, DRS, Bremszonen) --------------------------------------------------------
const GUIDE = {};
function guideFor(def) {
  if (GUIDE[def.id]) return GUIDE[def.id];
  const t = buildTrack(def), N = t.N, ds = t.ds, sm = new Float32Array(N);
  for (let i = 0; i < N; i++) { let m = 0; for (let j = -3; j <= 3; j++) m += Math.abs(t.k[(i + j + N) % N]); sm[i] = m / 7; }
  const peaks = [];
  for (let i = 0; i < N; i++) { let ok = sm[i] > 0.0016; for (let j = -10; j <= 10 && ok; j++) if (j && sm[(i + j + N) % N] > sm[i]) ok = false; if (ok && (!peaks.length || (i - peaks[peaks.length - 1]) * ds > 120)) peaks.push(i); }
  const corners = peaks.map((i, n) => { const r = 1 / sm[i], kind = r < 55 ? 'hair' : r < 130 ? 'med' : 'fast'; let dir = 0; for (let j = -3; j <= 3; j++) dir += t.k[(i + j + N) % N]; return { n: n + 1, i, r: Math.round(r), kind, dir: dir > 0 ? 'R' : 'L', brake: kind !== 'fast' }; });
  const drs = drsBuildZones(t);
  return GUIDE[def.id] = { t, corners, drs };
}
function drawGuide(cv, g, hi) {
  const t = g.t, c = cv.getContext('2d'), W = cv.width, H = cv.height, sc = Math.min((W - 40) / t.width, (H - 40) / t.height), ox = (W - t.width * sc) / 2, oy = (H - t.height * sc) / 2;
  c.clearRect(0, 0, W, H); c.lineJoin = c.lineCap = 'round';
  const P = i => [ox + t.x[(i + t.N) % t.N] * sc, oy + t.y[(i + t.N) % t.N] * sc];
  c.beginPath(); for (let i = 0; i <= t.N; i += 3) { const [X, Y] = P(i); i ? c.lineTo(X, Y) : c.moveTo(X, Y); } c.closePath();
  c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 11; c.stroke(); c.strokeStyle = '#6b7384'; c.lineWidth = 6; c.stroke();
  g.drs.forEach(z => { const a = Math.round(z.s0 / t.ds), b = Math.round(z.s1 / t.ds), n = (b - a + t.N) % t.N; c.beginPath(); for (let q = 0; q <= n; q += 2) { const [X, Y] = P(a + q); q ? c.lineTo(X, Y) : c.moveTo(X, Y); } c.strokeStyle = '#2ecc71'; c.lineWidth = 6; c.stroke(); });
  g.corners.forEach(k => { if (k.brake) { const [X, Y] = P(k.i - Math.round(110 / t.ds)); c.fillStyle = '#e8002d'; c.fillRect(X - 3, Y - 3, 6, 6); } });
  g.corners.forEach(k => { const [X, Y] = P(k.i), nx = t.nx[k.i], ny = t.ny[k.i], sgn = k.dir === 'R' ? -1 : 1, px = X + nx * 17 * sgn, py = Y + ny * 17 * sgn; c.beginPath(); c.arc(px, py, 9, 0, 7); c.fillStyle = hi === k.n ? '#ffd60a' : '#12141a'; c.fill(); c.strokeStyle = '#fff6'; c.lineWidth = 1; c.stroke(); c.fillStyle = hi === k.n ? '#000' : '#fff'; c.font = '600 10px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(k.n, px, py + 0.5); });
  const [sx, sy] = P(0); c.fillStyle = '#fff'; c.fillRect(sx - 2, sy - 9, 4, 18); c.fillStyle = '#ffd60a'; c.font = '700 11px sans-serif'; c.textAlign = 'left'; c.fillText('S/F', sx + 8, sy - 8);
}
const cornerTxt = k => tr('wg_c_' + k.kind) + ' · ' + tr(k.dir === 'R' ? 'wg_right' : 'wg_left') + ' · R≈' + k.r + ' m' + (k.brake ? ' · ' + tr('wg_brake') : ' · ' + tr('wg_flat'));
// ---- Rendern -----------------------------------------------------------------------------------------------------------
function openWorld(tab, sel) { wTab = WTABS.includes(tab) ? tab : 'teams'; wSel = sel || null; ecoTab = 'world'; ecoSub = ''; showScreen('eco'); renderEco(); }
function renderWorld() {
  const body = $('#ecoBody');
  const nav = `<div class="shoptabs wnav">${WTABS.map(t => `<button class="pill${wTab === t ? ' on' : ''}" data-w="${t}" type="button">${tr('w_' + t)}</button>`).join('')}</div>`;
  const fn = { teams: wTeams, drivers: wDrivers, tracks: wTracks, cal: wCal, champ: wChamp, rec: wRec, trophy: wTrophy, news: wNews, hist: wHist, rules: wRules }[wTab] || WEXT[wTab];
  body.innerHTML = nav + `<div id="wBody"></div>`;
  body.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { wTab = b.dataset.w; wSel = null; Aud.ui('tick'); renderWorld(); });
  fn($('#wBody'));
}
function wTeams(r) {
  const cur = wSel != null ? +wSel : state.teamIdx, t = TEAMS[cur];
  r.innerHTML = `<div class="wgrid"><div class="wlist">${TEAMS.map((x, i) => `<button class="wrow${i === cur ? ' on' : ''}" data-i="${i}" style="--tc:${x.ui}" type="button"><i></i><b>${x.name}</b><small>${teamPerf(x)}</small></button>`).join('')}</div>
    <div class="wdet" style="--tc:${t.ui}"><h3>${t.name}</h3><p class="mute">${tr('w_perf')}: <b>${teamPerf(t)}</b> / 100 · ${tr('w_rank')}: ${TEAMS.slice().sort((a, b) => b.pace - a.pace).indexOf(t) + 1} / ${TEAMS.length}</p>
    ${t.drivers.map(d => { const s = driverStats(d); return `<div class="wcard"><b>#${d.num} ${d.first} ${d.last}</b> <small>${flagOf(d.nat)} ${d.nat} · ${dAge(d)} ${tr('w_years')}</small>${wbar(tr('ds_speed'), s.speed)}${wbar(tr('ds_over'), s.over)}${wbar(tr('ds_cons'), s.cons)}<button class="pill sm" data-d="${d.tla}" type="button">${tr('w_card')}</button></div>`; }).join('')}
    <p class="mute">${tr('w_mates')}: ${(() => { const [a, b] = t.drivers.map(driverStats); const sa = a.speed + a.over + a.cons, sb = b.speed + b.over + b.cons; return (sa >= sb ? t.drivers[0] : t.drivers[1]).last + ' ' + tr('w_edge'); })()}</p>
    <button class="btn pri" id="wSwitch" type="button">${tr('w_switch', { t: t.short })}</button><p class="mute small">${tr('w_switch_d')}</p></div></div>`;
  r.querySelectorAll('.wrow').forEach(b => b.onclick = () => { wSel = b.dataset.i; wTeams(r); });
  r.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { wTab = 'drivers'; wSel = b.dataset.d; renderWorld(); });
  $('#wSwitch').onclick = () => { if (career && career.round > 0 && career.round < career.season) { toastShop(tr('w_switch_no'), true); return; } state.teamIdx = cur; state.drvIdx = 0; try { store.set('team', cur); } catch (e) { /* */ } toastShop(tr('w_switched', { t: t.name })); };
}
function wDrivers(r) {
  const L = allDrivers(), cur = L.find(x => x.d.tla === wSel) || L.find(x => x.ti === state.teamIdx && x.di === state.drvIdx) || L[0], { t, d } = cur, s = driverStats(d), h = histGet();
  const wins = h.filter(x => x.pod[0][0] === d.tla).length, pods = h.filter(x => x.pod.some(p => p[0] === d.tla)).length, fls = h.filter(x => x.fl && x.fl[0] === d.tla).length, poles = h.filter(x => x.pole === d.tla).length;
  const cp = career && career.pts ? (career.pts[d.id] || 0) : 0;
  r.innerHTML = `<div class="wgrid"><div class="wlist">${L.map(x => `<button class="wrow${x.d === d ? ' on' : ''}" data-t="${x.d.tla}" style="--tc:${x.t.ui}" type="button"><i></i><b>${x.d.last}</b><small>#${x.d.num}</small></button>`).join('')}</div>
    <div class="wdet" style="--tc:${t.ui}"><div class="dcard"><canvas id="dcv" width="150" height="170"></canvas><div><h3>${d.first} ${d.last}</h3><p class="mute">#${d.num} · ${d.tla} · ${flagOf(d.nat)} ${d.nat} · ${t.name}</p>
    <p>${tr('w_age')}: <input type="number" id="dAge" min="17" max="60" value="${dAge(d)}" style="width:64px"> <small class="mute">${tr('w_age_d')}</small></p>
    <p class="mute">${tr('w_styl')}: <b>${tr('persona_' + personaOf(d).tag)}</b></p></div></div>
    ${wbar(tr('ds_speed'), s.speed)}${wbar(tr('ds_tyre'), s.tyre)}${wbar(tr('ds_over'), s.over)}${wbar(tr('ds_def'), s.def)}${wbar(tr('ds_cons'), s.cons)}${wbar(tr('ds_rain'), s.rain)}${wbar(tr('ds_exp'), s.exp)}${wbar(tr('ds_agg'), s.agg)}
    <p class="mute small">${tr('ds_note')}</p>
    <h4>${tr('w_season')}</h4><p>${tr('w_wins')}: <b>${wins}</b> · ${tr('w_pods')}: <b>${pods}</b> · ${tr('w_fl')}: <b>${fls}</b> · ${tr('w_poles')}: <b>${poles}</b> · ${tr('res_pts')} (${tr('m_career')}): <b>${cp}</b></p></div></div>`;
  const cv = $('#dcv'); try { drawPortrait(cv, { num: d.num, skin: 1 + (d.num % 5), hair: ['short', 'curly', 'long', 'short', 'bald'][d.num % 5], hairc: d.num % 4, eyes: d.num % 3, beard: d.num % 4 === 0 ? 'stubble' : 'none', glasses: 0, helm: t.ui, helm2: '#ffffff', suit: t.ui, suit2: '#ffffff' }, null); } catch (e) { const g = cv.getContext('2d'); g.fillStyle = t.ui; g.fillRect(0, 0, 150, 170); }
  r.querySelectorAll('.wrow').forEach(b => b.onclick = () => { wSel = b.dataset.t; wDrivers(r); });
  $('#dAge').onchange = e => { const o = JSON.parse(store.get('dage', '{}') || '{}'); o[d.tla] = clamp(+e.target.value || 25, 17, 60); store.set('dage', JSON.stringify(o)); };
}
function wTracks(r) {
  const def = wSel ? TRACKS.find(x => x.id === wSel) || TRACKS[0] : TRACKS[0], g = guideFor(def), rec = (JSON.parse(store.get('rrec', '{}')) || {})[def.id] || {}, best = store.get('best.' + def.id, null);
  r.innerHTML = `<div class="wgrid"><div class="wlist">${TRACKS.map(x => `<button class="wrow${x === def ? ' on' : ''}" data-t="${x.id}" type="button"><b>${x.country}</b><small>${x.km.toFixed(1)}</small></button>`).join('')}</div>
    <div class="wdet"><h3>${def.country} · ${def.city}</h3><p class="mute">${def.circuit}</p>
    <p>${tr('tg_len')}: <b>${def.km.toFixed(3)} km</b> · ${tr('tg_turns')}: <b>${def.turns}</b> (${g.corners.length} ${tr('tg_found')}) · ${tr('tg_drs')}: <b>${g.drs.length}</b> · ${tr('tg_best')}: <b>${best ? fmtLap(+best) : '–'}</b></p>
    <canvas id="tgCv" width="560" height="360" class="tgcv"></canvas><p class="mute small">${tr('tg_legend')}</p><div class="tglist" id="tgList">${g.corners.map(k => `<button class="pill sm" data-k="${k.n}" type="button">${k.n}</button>`).join('')}</div><p id="tgTxt" class="mute">${tr('tg_pick')}</p>
    <div class="btns"><button class="btn pri" id="tgGo" type="button">${tr('tg_go')}</button></div></div></div>`;
  const cv = $('#tgCv'); drawGuide(cv, g, 0);
  r.querySelectorAll('.wrow').forEach(b => b.onclick = () => { wSel = b.dataset.t; wTracks(r); });
  r.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = g.corners[+b.dataset.k - 1]; drawGuide(cv, g, k.n); $('#tgTxt').innerHTML = `<b>${tr('tg_turn')} ${k.n}</b> – ${cornerTxt(k)}`; });
  $('#tgGo').onclick = () => { launchFree(def.id); };
}
function launchFree(id) { const i = TRACKS.findIndex(x => x.id === id); try { startSession({ type: 'practice', trackIdx: i, laps: 99, free: true }); } catch (e) { toastShop('!', true); } }
function wCal(r) {
  const done = career ? career.round : 0, hist = histGet();
  r.innerHTML = `<p class="mute">${career ? tr('cal_season', { n: career.seasonNo || 1, r: done, t: career.season }) : tr('cal_nocareer')}</p><div class="calgrid">${TRACKS.map((t, i) => {
    const h = hist.filter(x => x.tid === t.id && !x.sprint).pop(), st = career ? (i < done ? 'done' : i === done ? 'next' : 'up') : (h ? 'done' : 'up');
    return `<button class="calc ${st}" data-i="${i}" type="button"><small>${tr('cal_rd')} ${i + 1}</small><b>${t.country}</b><span>${t.city}</span><em>${st === 'done' ? (h ? 'P' + h.me + ' · ' + h.pod[0][0] : tr('cal_done')) : st === 'next' ? tr('cal_next') : tr('cal_up')}</em></button>`; }).join('')}</div>`;
  r.querySelectorAll('.calc').forEach(b => b.onclick = () => { const t = TRACKS[+b.dataset.i], h = hist.filter(x => x.tid === t.id).pop(); if (h) { wTab = 'hist'; wSel = hist.indexOf(h); renderWorld(); } else { wTab = 'tracks'; wSel = t.id; renderWorld(); } });
}
function wChamp(r) {
  if (!career) { r.innerHTML = `<p class="mute">${tr('ch_none')}</p><button class="btn pri" id="wGo" type="button">${tr('m_career')}</button>`; $('#wGo').onclick = () => renderMain(); return; }
  const dt = driverTable(), tt = teamTable(), h = histGet().filter(x => x.career && x.season === (career.seasonNo || 1));
  const wins = tla => h.filter(x => x.pod[0][0] === tla).length, pods = tla => h.filter(x => x.pod.some(p => p[0] === tla)).length, fls = tla => h.filter(x => x.fl && x.fl[0] === tla).length;
  const lead = dt[0].pts;
  r.innerHTML = `<div class="wcols"><div><h4>${tr('ch_drivers')}</h4><div class="tblwrap"><table class="tbl"><thead><tr><th></th><th>#</th><th>${tr('res_driver')}</th><th>${tr('res_team')}</th><th>${tr('res_pts')}</th><th>Δ</th><th>${tr('w_wins')}</th><th>${tr('w_pods')}</th><th>${tr('w_fl')}</th></tr></thead><tbody>${dt.map((x, i) => `<tr class="${x.me ? 'me' : ''}" style="--tc:${x.t.ui}"><td class="tc"><i></i></td><td>${i + 1}</td><td>${x.d.first} ${x.d.last}</td><td>${x.t.short}</td><td>${x.pts}</td><td>${i ? '−' + (lead - x.pts) : ''}</td><td>${wins(x.d.tla)}</td><td>${pods(x.d.tla)}</td><td>${fls(x.d.tla)}</td></tr>`).join('')}</tbody></table></div></div>
    <div><h4>${tr('ch_teams')}</h4><div class="tblwrap"><table class="tbl"><thead><tr><th></th><th>#</th><th>${tr('res_team')}</th><th>${tr('res_pts')}</th><th>Δ</th></tr></thead><tbody>${tt.map((x, i) => `<tr class="${x.me ? 'me' : ''}" style="--tc:${x.t.ui}"><td class="tc"><i></i></td><td>${i + 1}</td><td>${x.t.name}</td><td>${x.pts}</td><td>${i ? '−' + (tt[0].pts - x.pts) : ''}</td></tr>`).join('')}</tbody></table></div>
    <h4>${tr('ch_dev')}</h4><canvas id="chCv" width="440" height="190" class="tgcv"></canvas></div></div>`;
  // Entwicklung: kumulierte Podiumspunkte der Top 3 über die gespeicherten Saisonrennen
  const cv = $('#chCv'), c = cv.getContext('2d'), top = dt.slice(0, 3), P = session && false ? [] : POINTS;
  c.strokeStyle = '#2a2f3a'; c.strokeRect(30, 10, 400, 160);
  const n = Math.max(1, h.length), series = top.map(x => { let a = 0; return h.map(r => { const k = r.pod.findIndex(p => p[0] === x.d.tla); a += k >= 0 ? P[k] : 0; return a; }); });
  const mx = Math.max(1, ...series.map(s => s[s.length - 1] || 0));
  series.forEach((s, i) => { c.beginPath(); s.forEach((v, j) => { const X = 30 + (n > 1 ? j / (n - 1) : 0.5) * 400, Y = 170 - v / mx * 160; j ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.strokeStyle = top[i].t.ui; c.lineWidth = 2; c.stroke(); c.fillStyle = top[i].t.ui; c.font = '11px sans-serif'; c.fillText(top[i].d.tla, 36 + i * 44, 24); });
  c.fillStyle = '#8a93a6'; c.font = '10px sans-serif'; c.fillText(tr('ch_dev_d'), 34, 186);
}
function wRec(r) {
  const R = JSON.parse(store.get('rrec', '{}')) || {}, Q = JSON.parse(store.get('qrec', '{}')) || {};
  r.innerHTML = `<div class="tblwrap"><table class="tbl"><thead><tr><th>${tr('res_track')}</th><th>${tr('rec_pb')}</th><th>${tr('rec_race')}</th><th>${tr('rec_q')}</th><th>${tr('rec_pos')}</th></tr></thead><tbody>${TRACKS.map(t => { const o = R[t.id] || {}, b = store.get('best.' + t.id, null); return `<tr><td>${t.country}</td><td>${b ? fmtLap(+b) : '–'}</td><td>${o.fl ? fmtLap(o.fl[1]) + ' · ' + o.fl[0] : '–'}</td><td>${Q[t.id] ? fmtLap(Q[t.id]) : '–'}</td><td>${o.pos ? 'P' + o.pos : '–'}</td></tr>`; }).join('')}</tbody></table></div>`;
}
function wTrophy(r) {
  const s = eco().stats, h = histGet(), x = ecoX();
  const items = [['🏆', tr('tr_titles'), s.titles], ['🥇', tr('w_wins'), s.wins], ['🥈', tr('w_pods'), s.podiums], ['⏱', tr('w_poles'), s.poles], ['🌧', tr('tr_rain'), s.rainWins], ['🏁', tr('tr_races'), s.races], ['⭐', tr('tr_grand'), s.grand]];
  const aw = awards();
  r.innerHTML = `<div class="trophy">${items.map(([i, l, n]) => `<div class="tro${n ? ' on' : ''}"><i>${i}</i><b>${n || 0}</b><small>${l}</small></div>`).join('')}</div>
    <h4>${tr('aw_title')}</h4><div class="awl">${aw.map(a => `<div class="aw${a.ok ? ' on' : ''}"><b>${a.ok ? '★' : '☆'} ${tr('aw_' + a.k)}</b><small>${tr('aw_' + a.k + '_d')}</small></div>`).join('')}</div>
    <h4>${tr('tr_recent')}</h4>${h.filter(r => r.me <= 3 && !r.dnf).slice(-8).reverse().map(r => `<p>${r.me === 1 ? '🥇' : r.me === 2 ? '🥈' : '🥉'} ${trackName(r.tid)} ${r.sprint ? '(Sprint)' : ''} · ${new Date(r.t).toLocaleDateString(langInfo().loc)}</p>`).join('') || `<p class="mute">${tr('tr_none')}</p>`}`;
}
function awards() {
  const s = eco().stats, h = histGet();
  return [{ k: 'champ', ok: s.titles > 0 }, { k: 'pole', ok: s.poles > 0 }, { k: 'win', ok: s.wins > 0 }, { k: 'dotd', ok: h.some(r => r.me <= 3 && r.st - r.me >= 5) }, { k: 'over', ok: h.some(r => (r.overs || 0) >= 8) }, { k: 'rain', ok: s.rainWins > 0 }, { k: 'rec', ok: Object.keys(JSON.parse(store.get('rrec', '{}')) || {}).some(k => (JSON.parse(store.get('rrec', '{}'))[k].fl || [])[2]) }];
}
function newsList() {
  const n = [], h = histGet().slice().reverse(), me = TEAMS[state.teamIdx];
  h.slice(0, 6).forEach(r => n.push([r.t, 'res', tr('nw_res', { t: trackName(r.tid), w: r.pod[0][2], s: r.pod[1][2], th: r.pod[2][2] })]));
  h.slice(0, 4).forEach(r => { if (r.outs.length) n.push([r.t - 1, 'inc', tr('nw_out', { t: trackName(r.tid), n: r.outs.length })]); if (r.up) n.push([r.t - 2, 'inc', tr('nw_up', { d: r.up.t, n: r.up.n, t: trackName(r.tid) })]); if (r.wx && r.wx !== 'dry') n.push([r.t - 3, 'wx', tr('nw_wx', { t: trackName(r.tid) })]); });
  if (career) { const dt = driverTable(), tt = teamTable(); n.push([Date.now(), 'ch', tr('nw_lead', { d: dt[0].d.last, p: dt[0].pts, g: dt[0].pts - dt[1].pts })]); n.push([Date.now() - 5, 'ch', tr('nw_tlead', { t: tt[0].t.name, p: tt[0].pts })]); const nx = TRACKS[Math.min(career.round, TRACKS.length - 1)]; n.push([Date.now() - 6, 'rem', tr('nw_next', { t: nx.country, r: career.round + 1 })]); n.push([Date.now() - 7, 'team', tr('nw_team', { t: me.name, p: teamPerf(me) })]); }
  else n.push([Date.now(), 'rem', tr('nw_start')]);
  if (typeof mktNews === 'function') mktNews().forEach(x => n.push(x));
  return n.sort((a, b) => b[0] - a[0]);
}
function wNews(r) {
  const items = newsList(), ic = { res: '🏁', inc: '⚠', wx: '🌧', ch: '📊', rem: '📅', team: '🏎' };
  r.innerHTML = `<div class="ticker"><span>${items.slice(0, 5).map(x => x[2]).join('  ·  ')}</span></div><div class="inbox">${items.map(x => `<div class="msg ${x[1]}"><i>${ic[x[1]]}</i><div><small>${tr('nw_k_' + x[1])}</small><p>${x[2]}</p></div></div>`).join('')}</div>`;
}
function wHist(r) {
  const h = histGet(), sel = wSel != null && h[+wSel] ? +wSel : h.length - 1;
  if (!h.length) { r.innerHTML = `<p class="mute">${tr('hi_none')}</p>`; return; }
  const x = h[sel], rv = x.me && x.pod.some(p => p[0] === player_tla()) ? '' : '';
  r.innerHTML = `<div class="wgrid"><div class="wlist">${h.map((e, i) => `<button class="wrow${i === sel ? ' on' : ''}" data-i="${i}" type="button"><b>${trackName(e.tid)}${e.sprint ? ' S' : ''}</b><small>P${e.me}</small></button>`).reverse().join('')}</div>
    <div class="wdet"><h3>${tr('rp_title')}: ${trackName(x.tid)}${x.sprint ? ' (Sprint)' : ''}</h3><p class="mute">${new Date(x.t).toLocaleString(langInfo().loc)} · ${x.laps} ${tr('lbl_laps')}${x.wx ? ' · ' + x.wx : ''}</p>
    <p>🥇 <b>${x.pod[0][2]}</b> · 🥈 ${x.pod[1][2]} · 🥉 ${x.pod[2][2]}</p>
    <p>${tr('rp_fl')}: <b>${x.fl ? x.fl[0] + ' ' + fmtLap(x.fl[1]) : '–'}</b> · ${tr('rp_pole')}: <b>${x.pole || '–'}</b></p>
    <p>${tr('rp_up')}: <b>${x.up ? x.up.t + ' +' + x.up.n : '–'}</b> · ${tr('rp_down')}: <b>${x.down && x.down.n < 0 ? x.down.t + ' ' + x.down.n : '–'}</b></p>
    <p>${tr('rp_overs')}: <b>${x.ovTot}</b> (${tr('rp_you')} ${x.overs}) · ${tr('rp_pits')}: <b>${x.pits}</b> · ${tr('rp_dnf')}: <b>${x.outs.length ? x.outs.join(', ') : '–'}</b> · ${tr('rp_pen')}: <b>${x.pen}</b></p>
    <p>${tr('rp_you2')}: <b>${x.dnf ? tr('res_dnf') : 'P' + x.me}</b> (${tr('rp_start')} P${x.st || '–'})</p>
    <h4>${tr('rp_high')}</h4><ul>${highlights(x).map(s => `<li>${s}</li>`).join('')}</ul></div></div>`;
  r.querySelectorAll('.wrow').forEach(b => b.onclick = () => { wSel = b.dataset.i; wHist(r); });
}
const player_tla = () => (typeof player !== 'undefined' && player && player.drv ? player.drv.tla : '');
function highlights(x) {
  const o = [];
  if (x.up && x.up.n >= 4) o.push(tr('hl_up', { d: x.up.t, n: x.up.n }));
  if (x.outs.length) o.push(tr('hl_out', { n: x.outs.length, l: x.outs.join(', ') }));
  if (x.ovTot >= 25) o.push(tr('hl_fight', { n: x.ovTot }));
  if (x.wx && x.wx !== 'dry') o.push(tr('hl_wx'));
  if (x.me === 1 && !x.dnf) o.push(tr('hl_win')); else if (x.me <= 3 && !x.dnf) o.push(tr('hl_pod', { p: x.me }));
  if (x.st && x.me && x.st - x.me >= 5 && !x.dnf) o.push(tr('hl_gain', { n: x.st - x.me }));
  if (x.pen) o.push(tr('hl_pen', { n: x.pen }));
  const rv = x.pod[0][0] && x.fl && x.fl[0] !== x.pod[0][0] ? tr('hl_flother', { d: x.fl[0] }) : ''; if (rv) o.push(rv);
  return o.length ? o : [tr('hl_calm')];
}
function wRules(r) {
  const sec = (k, n) => `<details open><summary>${tr('ru_' + k)}</summary>${Array.from({ length: n }, (_, i) => `<p>${tr('ru_' + k + (i + 1))}</p>`).join('')}</details>`;
  r.innerHTML = `<div class="rules">${sec('quali', 3)}${sec('race', 3)}${sec('flags', 4)}${sec('drs', 3)}${sec('pen', 3)}${sec('sc', 3)}<details open><summary>${tr('ru_pts')}</summary><p>${POINTS.map((p, i) => `P${i + 1}: ${p}`).join(' · ')}</p><p>Sprint: ${SPRINT_POINTS.map((p, i) => `P${i + 1}: ${p}`).join(' · ')}</p></details>${sec('wk', 2)}</div>`;
}
