// ---- Oberfläche: Sprache, Intro, Hauptmenü, Auswahl, Karriere, Ergebnisse -------
let LANG = 'de';
function tr(k, v) {
  let s = (I18N[LANG] && I18N[LANG][k]); if (s == null) s = I18N.en[k]; if (s == null) s = I18N.de[k]; if (s == null) s = k;
  if (v) for (const x in v) s = s.split('{' + x + '}').join(v[x]);
  return s;
}
const SCREENS = ['lang', 'main', 'setup', 'hub', 'tut', 'race', 'results', 'eco'];
const MENU_SCR = ['lang', 'main', 'setup', 'hub', 'tut', 'eco'];
function showScreen(name) {
  scr = name;
  const id = name === 'intro' ? 'race' : name;
  SCREENS.forEach(s => { $('#' + s).hidden = s !== id; });
  if (name !== 'eco' && typeof killShow === 'function') killShow();
  if (name !== 'main' && typeof killMenuShow === 'function') killMenuShow();
  $('#introOv').hidden = name !== 'intro';
  document.body.dataset.scr = name;
  if (name === 'race' || name === 'intro') resize();
  if (MENU_SCR.includes(name)) Aud.mood('menu');
  if (showScreen.last && showScreen.last !== name && name !== 'race' && name !== 'intro') Aud.ui('whoosh');
  showScreen.last = name;
}
let setupMode = 'quick', career = null, menuT = 0, introTimer = 0;
try { career = JSON.parse(store.get('career', 'null')); } catch (e) { career = null; }
const saveCareer = () => store.set('career', JSON.stringify(career));

// ---- Sprache -------------------------------------------------------------------------
function setLang(l) { LANG = l; store.set('lang', l); document.documentElement.lang = l; }
const LANG_HINT = { de: 'Spielen auf Deutsch', en: 'Play in English', fr: 'Jouer en français', es: 'Jugar en español', it: 'Gioca in italiano', nl: 'Speel in het Nederlands', pt: 'Jogar em português', br: 'Jogar em português do Brasil' };
function renderLang() {
  showScreen('lang');
  const r = $('#lang');
  r.innerHTML = `<div class="langbox"><div class="brand big">Grand<i>·</i>Prix</div><p>Sprache wählen · Choose language</p>
    <div class="langbtns">${LANGS.map(l => `<button class="lb" data-l="${l.c}" type="button"><b>${l.n}</b><span>${LANG_HINT[l.c]}</span></button>`).join('')}</div>
    ${gl3d ? '' : '<p class="err">WebGL wird von diesem Browser nicht unterstützt. / WebGL is not supported by this browser.</p>'}</div>`;
  r.querySelectorAll('.lb').forEach(b => { b.onclick = () => { setLang(b.dataset.l); Aud.init(); const nxt = () => { gl3d ? startIntro() : renderMain(); }; if (typeof showLanding === 'function') showLanding(nxt); else nxt(); }; });
  const pre = r.querySelector(`.lb[data-l="${LANG}"]`); if (pre) pre.focus();
}

// ---- Intro ------------------------------------------------------------------------------
function startIntro() {
  const tdef = TRACKS[[13, 7, 21, 3, 9][Math.floor(Math.random() * 5)]];
  state.teamIdx = state.teamIdx | 0;
  startSession({ type: 'demo', trackIdx: tdef.idx, laps: 99 });
  $('#introOv').innerHTML = `<div class="it"><small>${tr('intro_pre')}</small><h1>${tr('intro_t')}</h1><p>${tr('intro_s')}</p></div><div class="skip">${tr('intro_skip')}</div>`;
  const ov = $('#introOv'); ov.onclick = endIntro;
  clearTimeout(introTimer); introTimer = setTimeout(endIntro, 11000);
}
function endIntro() {
  if (scr !== 'intro') return;
  clearTimeout(introTimer); flow = 'none'; Aud.stop();
  if (store.get('tutdone', '0') !== '1') renderTutIntro(); else renderMain();
}

function quitToMain() { flow = 'none'; Aud.stop(); if (window.speechSynthesis) speechSynthesis.cancel(); $('#pauseOv').hidden = true; renderMain(); }

// ---- Hauptmenü ---------------------------------------------------------------------------------
function shopNote(r) { if (!r) return ''; return `<div class="shopnote">🛒 ${tr('rw_shop_new')}${r.notice.length ? ` <b>★ ${tr('shop_wishhit', { n: r.notice.map(id => itName(CAT[id])).join(', ') })}</b>` : ''}${r.coll.length ? ` <b class="gold">👑 ${tr('rw_coll_new')}</b>` : ''}</div>`; }
function renderMain() {
  showScreen('main'); flow = 'none';
  const r = $('#main');
  const cc = career && career.round < career.season ? `<button class="mode cont" data-m="continue" type="button"><b>${tr('m_continue')}</b><span>${tr('m_continue_d', { r: career.round + 1, n: career.season, team: TEAMS[career.team].short, pts: playerPts() })}</span></button>` : '';
  r.innerHTML = `<canvas id="menuCv" class="menucv" width="640" height="360"></canvas><div class="mainwrap"><header><div class="brand big">Grand<i>·</i>Prix</div><div class="bal" id="balChip"><small>${tr('eco_coins')}</small><b>${fmtCoins(eco().bal)}</b></div><p>${tr('main_sub')}</p></header>
    <div class="modes m11">${cc}${MODE_LIST.map((m, i) => `<button class="mode" data-m="${m}" type="button" style="--i:${i}"><i>${MODE_ICON[m]}</i><b>${tr('m_' + m)}</b><span>${tr('m_' + m + '_d')}</span></button>`).join('')}
    </div>
    <div class="opts sec">${[['driver', '🧑', 'm_driver'], ['garage', '🏎', 'm_garage'], ['shop', '🛒', 'm_shop'], ['collection', '💎', 'm_collection'], ['profile', '👤', 'm_profile'], ['stats', '📊', 'm_stats'], ['sponsors', '🏷', 'm_sponsors'], ['account', '💶', 'm_account'], ['settings', '🎚', 'm_settings'], ['design', '🎨', 'pm_s_design'], ['world', '🌍', 'm_world'], ['admin', '🛡', 'm_admin']].map(([k, ic, tk]) => `<button class="pill" data-m="${k}" type="button">${ic} ${tr(tk)}${k === 'shop' && ecoX().shop.pending ? ' <i class="dot"></i>' : ''}</button>`).join('')}</div>
    <div class="opts"><span>${tr('opt_lang')}</span>${LANGS.map(l => `<button class="pill${LANG === l.c ? ' on' : ''}" data-l="${l.c}" type="button">${l.n}</button>`).join('')}
      <label class="chk" for="voiceChk"><input type="checkbox" id="voiceChk"${state.voice ? ' checked' : ''}> ${tr('opt_voice')}</label>
      <label class="chk" for="commChk"><input type="checkbox" id="commChk"${state.comm ? ' checked' : ''}> ${tr('lbl_comm')}</label>
      <button class="pill" data-m="intro" type="button">${tr('opt_intro')}</button></div></div>`;
  r.querySelectorAll('.mode').forEach(b => b.onclick = () => {
    const m = b.dataset.m;
    if (m === 'continue') showHub();
    else if (m === 'tut') renderTutIntro();
    else if (m === 'legends') openLegends();
    else if (m === 'challenge') openChallenges();
    else if (MODE_HANDLERS[m]) MODE_HANDLERS[m]();
    else openSetup(m);
  });
  r.querySelectorAll('.pill[data-l]').forEach(b => b.onclick = () => { setLang(b.dataset.l); renderMain(); });
  r.querySelector('.pill[data-m="intro"]').onclick = startIntro;
  ['driver', 'garage', 'shop', 'collection', 'profile', 'stats', 'sponsors', 'account'].forEach(k => r.querySelector('.pill[data-m="' + k + '"]').onclick = () => openEco(k));
  r.querySelector('.pill[data-m="settings"]').onclick = () => openSettingsMenu();
  r.querySelector('.pill[data-m="admin"]').onclick = () => openAdminGate();
  r.querySelector('.pill[data-m="world"]').onclick = () => openWorld('teams');
  r.querySelector('.pill[data-m="design"]').onclick = () => openSettingsMenu('design');
  $('#voiceChk').onchange = e => { state.voice = e.target.checked; store.set('voice', state.voice ? '1' : '0'); };
  $('#commChk').onchange = e => { state.comm = e.target.checked; store.set('comm', state.comm ? '1' : '0'); };
  const f = r.querySelector('.mode'); if (f) f.focus();
  if (OPT.menu3d) startMenuShow();
}

// ---- Audio-Einstellungen --------------------------------------------------------------------------------
function openAudio() {
  const ov = $('#audSet'); ov.hidden = false;
  const rows = ['master', 'menu', 'race', 'engine', 'radio', 'amb', 'sfx', 'comm'];
  ov.innerHTML = `<div class="audbox" role="dialog" aria-label="${tr('aud_title')}"><h2>${tr('aud_title')}</h2>
    <label class="chk big" for="audMute"><input type="checkbox" id="audMute"${Aud.muted ? ' checked' : ''}> ${tr('aud_mute')}</label>
    ${rows.map(k => `<div class="arow"><label for="a_${k}">${tr('aud_' + k)}</label><input type="range" id="a_${k}" min="0" max="100" value="${Math.round(Aud.vol[k] * 100)}"><output id="o_${k}">${Math.round(Aud.vol[k] * 100)}</output></div>`).join('')}
    <div class="btns"><button class="btn" id="audTest" type="button">${tr('aud_test')}</button><button class="btn pri" id="audClose" type="button">${tr('aud_close')}</button></div></div>`;
  rows.forEach(k => { $('#a_' + k).oninput = e => { Aud.init(); Aud.setVol(k, e.target.value / 100); $('#o_' + k).textContent = e.target.value; }; });
  $('#audMute').onchange = e => { Aud.init(); Aud.setMuted(e.target.checked); };
  $('#audTest').onclick = () => { Aud.init(); Aud.radio(true); setTimeout(() => Aud.radio(false), 700); speak(tr('r_box', { t: tr('tyre_M') })); };
  $('#audClose').onclick = () => { ov.hidden = true; };
  $('#audClose').focus();
}

// ---- Auswahl (Team / Fahrer / Strecke) ----------------------------------------------------------------
const CAREER_TEAMS = TEAMS.map((t, i) => i).sort((a, b) => TEAMS[a].pace - TEAMS[b].pace).slice(0, 5);
function openSetup(mode) {
  setupMode = mode;
  if (mode === 'career' && !CAREER_TEAMS.includes(state.teamIdx)) { state.teamIdx = CAREER_TEAMS[0]; state.drvIdx = 0; }
  const me = state.teamIdx * 2 + state.drvIdx; if (state.duel == null || state.duel === me) state.duel = me === 0 ? 2 : 0;
  showScreen('setup');
  renderSetup();
}
function renderSetup() {
  const root = $('#setup');
  const career_ = SEASON_MODES.includes(setupMode), restrict_ = setupMode === 'career';
  root.className = 'screen' + (career_ ? ' nocol3' : '');
  root.innerHTML = `<header class="top"><div class="brand">Grand<i>·</i>Prix</div><p>${tr('mode_' + setupMode)}</p></header>
    <main class="sel">
      <section class="col teams" aria-label="${tr('h_team')}"><h2><span>01</span> ${tr('h_team')}</h2><div id="teamList" class="list"></div></section>
      <section class="col mid" aria-label="${tr('h_driver')}"><div id="bigNum" aria-hidden="true">44</div><h2><span>02</span> ${tr('h_driver')}</h2>
        <canvas id="carPrev" width="880" height="330" aria-hidden="true"></canvas><div id="driverCards" class="cards"></div></section>
      <section class="col trk" aria-label="${tr('h_track')}"${career_ ? ' hidden' : ''}><h2><span>03</span> ${tr('h_track')}</h2>
        <canvas id="trackPrev" width="680" height="330" aria-hidden="true"></canvas><div id="trackInfo"></div><div id="trackList" class="list"></div></section>
    </main>
    <footer class="foot">
      <button class="btn" id="backBtn" type="button">${tr('btn_back')}</button>
      ${career_ ? `<label for="seasonSel">${tr('lbl_season')}<select id="seasonSel"><option value="3">3</option><option value="6">6</option><option value="12">12</option><option value="24">24</option></select></label>` : ''}
      ${modeUsesLen(setupMode) ? `<label for="lenSel">${tr('ro_len')}<select id="lenSel">${LEN_OPTS.map(v => `<option value="${v}">${v[0] === 'p' ? v.slice(1) + ' %' : v + ' ' + tr('lbl_laps')}</option>`).join('')}</select></label>` : ''}
      ${['tt', 'free', 'quali'].includes(setupMode) ? '' : `<label for="diffSel">${tr('lbl_diff')}<select id="diffSel">${[0, 1, 2, 3, 4].map(i => `<option value="${i}">${tr('diff_' + i)}</option>`).join('')}</select></label>`}
      <label for="tyreSel">${tr('lbl_tyre')}<select id="tyreSel">${TYRES.map(t => `<option value="${t}">${tr('tyre_' + t)}</option>`).join('')}</select></label>
      ${setupMode === 'duel' ? `<label for="duelSel">${tr('lbl_opp')}<select id="duelSel">${TEAMS.map((t, ti) => `<optgroup label="${t.short}">${t.drivers.map((d, di) => `<option value="${ti * 2 + di}">${d.first} ${d.last}</option>`).join('')}</optgroup>`).join('')}</select></label>` : ''}
      ${['quick', 'gp', 'career', 'champ'].includes(setupMode) ? `<label class="chk" for="mandChk"><input type="checkbox" id="mandChk"> ${tr('lbl_mand')}</label>` : ''}
      ${['tt', 'free', 'quali'].includes(setupMode) ? '' : `<button class="btn" id="optBtn" type="button">⚙ ${tr('ro_title')}</button>`}
      <div class="spacer"></div>
      <button id="startBtn" class="go" type="button">${tr('go_' + setupMode)}</button>
    </footer>`;
  const tl = $('#teamList');
  TEAMS.forEach((t, i) => {
    const b = el('button', 'item team', `<i class="bar"></i><span class="nm">${t.short}</span><span class="sub">${t.drivers.map(d => d.tla).join(' · ')}</span>`);
    b.type = 'button'; b.style.setProperty('--tc', t.ui); b.dataset.i = i;
    if (restrict_ && !CAREER_TEAMS.includes(i)) { b.disabled = true; b.classList.add('locked'); b.querySelector('.sub').textContent = tr('car_locked'); }
    b.onclick = () => { state.teamIdx = i; state.drvIdx = 0; refreshSetup(); };
    tl.appendChild(b);
  });
  if (!career_) {
    const kl = $('#trackList');
    TRACKS.forEach((t, i) => {
      const b = el('button', 'item trk-item', `<span class="no">${pad2(i + 1)}</span><span class="nm">${t.country}</span><span class="sub">${t.city}${t.tod !== 'day' ? ' · ' + tr('tod_' + t.tod) : ''}</span>`);
      b.type = 'button'; b.dataset.i = i;
      b.onclick = () => { state.trackIdx = i; refreshSetup(); };
      kl.appendChild(b);
    });
  }
  const bind = (id, fn) => { const e = $(id); if (e) e.onchange = fn; };
  bind('#lenSel', e => { state.len = e.target.value; });
  bind('#duelSel', e => { state.duel = +e.target.value; });
  const ob = $('#optBtn'); if (ob) ob.onclick = () => openRaceOptions(() => refreshSetup());
  bind('#diffSel', e => { state.diff = +e.target.value; });
  bind('#tyreSel', e => { state.tyre = e.target.value; });
  bind('#mandChk', e => { state.mand = e.target.checked; });
  bind('#seasonSel', e => { state.season = +e.target.value; });
    $('#backBtn').onclick = renderMain;
  $('#startBtn').onclick = startFromSetup;
  refreshSetup();
}
function refreshSetup() {
  const team = TEAMS[state.teamIdx], drv = team.drivers[state.drvIdx], tdef = TRACKS[state.trackIdx];
  const menuEl = $('#setup');
  menuEl.style.setProperty('--team', team.color === '#0b0c10' ? '#8a93a6' : team.color);
  $('#bigNum').textContent = drv.num;
  document.querySelectorAll('#teamList .item').forEach(b => b.classList.toggle('on', +b.dataset.i === state.teamIdx));
  document.querySelectorAll('#trackList .item').forEach(b => b.classList.toggle('on', +b.dataset.i === state.trackIdx));
  const cards = $('#driverCards'); cards.innerHTML = '';
  const pct = (v, lo) => Math.round(clamp((v - lo) / 0.14, 0, 1) * 100);
  team.drivers.forEach((d, i) => {
    const b = el('button', 'card' + (i === state.drvIdx ? ' on' : ''),
      `<span class="n">${d.num}</span>
       <span class="who"><small>${d.first}</small><b>${d.last}</b></span>
       <span class="meta">${d.nat}${d.champion ? ` <span class="champ">★ ${tr('champion')}</span>` : ''}</span>
       <span class="bars">${tr('stat_car')}<i><b style="width:${pct(team.pace, 0.84)}%"></b></i>${tr('stat_driver')}<i><b style="width:${pct(d.skill, 0.85)}%"></b></i></span>`);
    b.type = 'button'; b.onclick = () => { state.drvIdx = i; refreshSetup(); };
    cards.appendChild(b);
  });
  if (!SEASON_MODES.includes(setupMode)) {
    const best = +store.get('best.' + tdef.id, 0);
    $('#trackInfo').innerHTML = `<h3>${tdef.country}</h3><p>${tdef.circuit}, ${tdef.city}</p>
      <dl><dt>${tr('lbl_length')}</dt><dd>${tdef.km.toFixed(3)} km</dd></dl><dl><dt>${tr('lbl_turns')}</dt><dd>${tdef.turns}</dd></dl><dl><dt>${tr('lbl_record')}</dt><dd>${best ? fmtLap(best) : '–'}</dd></dl>`;
    drawTrackPreview(team);
    const sel = $('#trackList .item.on'); if (sel) sel.scrollIntoView({ block: 'nearest' });
  }
  const set = (id, v) => { const e = $(id); if (e) e.value = v; };
  set('#lenSel', state.len); set('#diffSel', state.diff); set('#tyreSel', state.tyre); set('#seasonSel', state.season); set('#duelSel', state.duel);
  const mc = $('#mandChk'); if (mc) mc.checked = state.mand;
}
function startFromSetup() {
  if (!SEASON_MODES.includes(setupMode)) return launchMode(setupMode);
  career = { team: state.teamIdx, drv: state.drvIdx, laps: 3, len: state.len, champ: setupMode === 'champ' || setupMode === 'sprintchamp' || setupMode === 'rainchamp', kind: setupMode === 'sprintchamp' ? 'sprint' : setupMode === 'rainchamp' ? 'rain' : '', diff: state.diff, mand: state.mand, tyre: state.tyre, season: state.season, round: 0, pts: {}, tpts: {}, grid: null, wins: 0,
    up: { eng: 0, aero: 0, chas: 0, crew: 0 }, carry: 0, seatBase: 0, offers: [], seasonNo: 1, paid: false, weather: state.weather, events: state.events };
  saveCareer(); showHub();
}

// ---- 2D-Vorschauen (Menü) ----------------------------------------------------------------------------------
function carShape(g, color, accent, num, steer, lv) {
  g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(1.5, 2.5, 24, 10.5, 0, 0, 6.283); g.fill();
  g.fillStyle = '#0c0c0f';
  g.fillRect(-21, -12.2, 10, 5.6); g.fillRect(-21, 6.6, 10, 5.6);
  for (let s = -1; s <= 1; s += 2) { g.save(); g.translate(13.5, s * 9.4); g.rotate(steer * 0.5); g.fillRect(-4.5, -2.7, 9, 5.4); g.restore(); }
  g.fillStyle = '#141519'; g.fillRect(-25, -10.5, 5, 21); g.fillStyle = accent; g.fillRect(-25, -10.5, 2, 21);
  g.fillStyle = '#141519'; g.fillRect(19.5, -11, 4.5, 22); g.fillStyle = accent; g.fillRect(22.2, -11, 1.8, 22);
  g.fillStyle = color; g.beginPath();
  g.moveTo(21, 0); g.lineTo(13, -2.4); g.lineTo(6, -3.8); g.lineTo(1, -7.6); g.lineTo(-9, -7.4); g.lineTo(-15, -4.2); g.lineTo(-21, -2.6);
  g.lineTo(-21, 2.6); g.lineTo(-15, 4.2); g.lineTo(-9, 7.4); g.lineTo(1, 7.6); g.lineTo(6, 3.8); g.lineTo(13, 2.4); g.closePath();
  g.fill(); if (lv && lv.pat && lv.pat !== 'none') drawPattern2D(g, lv); g.lineWidth = 0.8; g.strokeStyle = lum(color) < 0.2 ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.5)'; g.stroke();
  g.fillStyle = accent; g.fillRect(7, -0.9, 13, 1.8); g.fillRect(-21, -0.9, 5, 1.8);
  g.fillStyle = '#0b0c0f'; g.beginPath(); g.ellipse(0.5, 0, 4.6, 3.1, 0, 0, 6.283); g.fill();
  g.fillStyle = accent; g.beginPath(); g.arc(0, 0, 2.2, 0, 6.283); g.fill();
  g.fillStyle = lum(color) > 0.55 ? '#111' : '#fff'; g.font = '700 6.4px "IBM Plex Mono",monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(num, -10, 0.4);
}
const previewCache = {};
function drawTrackPreview(team) {
  const cvp = $('#trackPrev'); if (!cvp) return;
  const g = cvp.getContext('2d');
  if (!previewCache[state.trackIdx]) previewCache[state.trackIdx] = buildTrack(TRACKS[state.trackIdx]);
  const t = previewCache[state.trackIdx];
  g.clearRect(0, 0, cvp.width, cvp.height);
  const pw = cvp.width - 90, ph = cvp.height - 70;
  const sc = Math.min(pw / t.width, ph / t.height);
  const ox = (cvp.width - t.width * sc) / 2, oy = (cvp.height - t.height * sc) / 2;
  const X = i => ox + t.x[i] * sc, Y = i => oy + t.y[i] * sc;
  g.lineJoin = 'round'; g.lineCap = 'round';
  const path = () => { g.beginPath(); for (let i = 0; i <= t.N; i += 4) { const k = i % t.N; i ? g.lineTo(X(k), Y(k)) : g.moveTo(X(k), Y(k)); } g.closePath(); };
  g.strokeStyle = 'rgba(255,255,255,.1)'; g.lineWidth = 15; path(); g.stroke();
  g.strokeStyle = '#2b303b'; g.lineWidth = 11; path(); g.stroke();
  g.strokeStyle = team.ui; g.lineWidth = 3; path(); g.stroke();
  const sx = X(0), sy = Y(0), a = t.th[0];
  g.save(); g.translate(sx, sy); g.rotate(a); g.fillStyle = '#fff'; g.fillRect(-2, -10, 4, 20); g.restore();
  g.fillStyle = '#eef0f5'; g.font = '600 11px "IBM Plex Mono",monospace'; g.textAlign = 'left';
  g.fillText(tr('lbl_start'), Math.min(cvp.width - 90, Math.max(8, sx + 10)), Math.max(14, sy - 14));
}
function drawCarPreview(t) {
  const c = $('#carPrev'); if (!c) return;
  const g = c.getContext('2d');
  const team = TEAMS[state.teamIdx], drv = team.drivers[state.drvIdx];
  g.clearRect(0, 0, c.width, c.height);
  g.save(); g.translate(c.width / 2, c.height / 2 + 8); g.rotate(-0.13 + Math.sin(t * 0.8) * 0.025); g.scale(8.6, 8.6);
  const lk = ecoLook().livery;
  if (lk) carShape(g, lk.main, lk.acc, drv.num, Math.sin(t * 1.3) * 0.25, lk); else carShape(g, team.color, team.accent, drv.num, Math.sin(t * 1.3) * 0.25);
  g.restore();
}

// ---- Karriere-Zentrale ----------------------------------------------------------------------------------
const mySeat = () => career.team * 2 + career.drv;
const playerPts = () => career ? (career.carry || 0) + ((career.pts[mySeat()] || 0) - (career.seatBase || 0)) : 0;
function driverTable() {
  const all = []; TEAMS.forEach(t => t.drivers.forEach(d => all.push({ t, d, id: d.id, pts: d.id === mySeat() ? playerPts() : (career.pts[d.id] || 0), me: d.id === mySeat() })));
  all.sort((a, b) => b.pts - a.pts || b.d.skill - a.d.skill); return all;
}
function teamTable() { return TEAMS.map((t, i) => ({ t, pts: (career.tpts || {})[t.id] || 0, me: i === career.team })).sort((a, b) => b.pts - a.pts || b.t.pace - a.t.pace); }
function standingsRows(limit, kind) {
  const hdr = c => `<div class="tblwrap"><table class="tbl"><thead><tr><th></th><th>${tr('res_pos')}</th>${kind === 'team' ? '' : `<th>${tr('res_driver')}</th>`}<th>${tr('res_team')}</th><th>${tr('res_pts')}</th></tr></thead><tbody>${c}</tbody></table></div>`;
  if (kind === 'team') {
    const all = teamTable();
    return hdr(all.slice(0, limit).map((x, i) => `<tr class="${x.me ? 'me' : ''}" style="--tc:${x.t.ui}"><td class="tc"><i></i></td><td>${i + 1}</td><td>${x.t.name}</td><td>${x.pts}</td></tr>`).join(''));
  }
  const all = driverTable(), mi = all.findIndex(x => x.me);
  const html = (x, i) => `<tr class="${x.me ? 'me' : ''}" style="--tc:${x.t.ui}"><td class="tc"><i></i></td><td>${i + 1}</td><td>${x.d.first} ${x.d.last}</td><td>${x.t.short}</td><td>${x.pts}</td></tr>`;
  let h = all.slice(0, limit).map(html).join('');
  if (mi >= limit) h += `<tr><td colspan="5" class="dots">…</td></tr>` + html(all[mi], mi);
  return hdr(h);
}
const cLaps = tdef => career.len ? lapsFor(career.len, tdef) : career.laps;
function applyCareerState() { state.teamIdx = career.team; state.drvIdx = career.drv; state.len = career.len || String(career.laps || 3); state.diff = career.diff; state.mand = career.mand; state.tyre = career.tyre; state.weather = career.weather || 'random'; state.events = career.events == null ? 1 : career.events; }

// Entwicklung (Upgrades) und Verträge
const UPG = ['eng', 'aero', 'chas', 'crew'];
const upCost = n => Math.round(30000 * Math.pow(n + 1, 1.4) / 1000) * 1000;
function applyUpgrades(c) {
  const u = career && career.up; if (!u) return;
  c.vmax *= 1 + 0.006 * u.eng; c.A *= 1 + 0.012 * u.eng; c.G0 *= 1 + 0.014 * u.aero; c.B *= 1 + 0.012 * u.chas; c.crewBonus = 0.04 * u.crew; c.tyreMul = 1 + 0.05 * u.crew;
}
function genOffers() {
  const cur = TEAMS[career.team], tbl = driverTable(), rk = tbl.findIndex(x => x.me) + 1, out = [];
  TEAMS.map((t, i) => i).sort((a, b) => TEAMS[b].pace - TEAMS[a].pace).forEach((ti, k) => {
    const t = TEAMS[ti]; if (ti === career.team || t.pace <= cur.pace + 0.004) return;
    if (rk <= 3 + 2.2 * k) out.push({ team: ti, seat: t.drivers[0].skill <= t.drivers[1].skill ? 0 : 1, bonus: Math.round((20000 + (t.pace - cur.pace) * 900000) / 1000) * 1000 });
  });
  career.offers = out.slice(0, 3);
}
function signOffer(o) {
  career.carry = playerPts(); const old = mySeat(); career.pts[old] = Math.round(career.carry * 0.3);
  career.team = o.team; career.drv = o.seat; career.seatBase = career.pts[mySeat()] || 0; career.offers = [];
  ecoAdd(o.bonus, 'eco_sign', TEAMS[o.team].short); saveCareer(); Aud.ui('confirm'); showHub();
}
function showHub() {
  showScreen('hub'); flow = 'none';
  const r = $('#hub'); const team = TEAMS[career.team], drv = team.drivers[career.drv];
  r.style.setProperty('--team', team.color === '#0b0c10' ? '#8a93a6' : team.color);
  const done = career.round >= career.season;
  const balHtml = `<div class="bal" id="balChip"><small>${tr('eco_coins')}</small><b>${fmtCoins(eco().bal)}</b></div>`;
  const offersHtml = () => career.offers && career.offers.length ? career.offers.map((o, i) => `<div class="offer" style="--tc:${TEAMS[o.team].ui}"><div><b>${TEAMS[o.team].name}</b><small>${tr('hub_bonus')}: ${fmtCoins(o.bonus)}</small></div><button class="btn pri" data-o="${i}" type="button">${tr('hub_sign')}</button></div>`).join('') : `<p class="mute">${tr('hub_offer_none')}</p>`;
  const upHtml = () => UPG.map(k => { const n = career.up[k], max = n >= 5, cost = upCost(n); return `<div class="up"><div><b>${tr('up_' + k)}</b><small>${tr('up_' + k + '_d')}</small><span class="pips">${[0, 1, 2, 3, 4].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span></div><button class="btn" data-u="${k}" type="button"${max || eco().bal < cost ? ' disabled' : ''}>${max ? tr('up_max') : tr('up_buy') + ' · ' + fmtCoins(cost)}</button></div>`; }).join('');
  const bind = () => {
    r.querySelectorAll('[data-o]').forEach(b => b.onclick = () => signOffer(career.offers[+b.dataset.o]));
    r.querySelectorAll('[data-u]').forEach(b => b.onclick = () => { const k = b.dataset.u, n = career.up[k], c = upCost(n); if (eco().bal < c || n >= 5) return; career.up[k]++; ecoAdd(-c, 'eco_upg', tr('up_' + k)); saveCareer(); Aud.ui('confirm'); showHub(); });
    r.querySelectorAll('.stab').forEach(b => b.onclick = () => { hubTab = b.dataset.t; Aud.ui('tick'); showHub(); });
  };
  const tabsHtml = (lim) => `<div class="shoptabs"><button class="pill stab${hubTab === 'drv' ? ' on' : ''}" data-t="drv" type="button">${tr('hub_drivers')}</button><button class="pill stab${hubTab === 'team' ? ' on' : ''}" data-t="team" type="button">${tr('hub_teams')}</button></div>${standingsRows(lim, hubTab === 'team' ? 'team' : 'drv')}`;
  if (done) {
    const dt = driverTable(), tt = teamTable(), pos = dt.findIndex(x => x.me) + 1, tpos = tt.findIndex(x => x.me) + 1;
    if (!career.paid) {
      career.paid = true; const bonus = [];
      if (pos === 1) { ecoAdd(500000, 'eco_season', tr('hub_wdc')); eco().stats.titles++; ecoSave(); } else ecoAdd(Math.max(0, 23 - pos) * 5000, 'eco_season', 'P' + pos);
      if (tpos === 1) ecoAdd(250000, 'eco_season', tr('hub_wcc'));
      if (!career.champ) genOffers(); saveCareer();
    }
    r.innerHTML = `<div class="res"><h1>${pos === 1 ? tr('hub_champion') : tr('hub_season_end')}</h1>${balHtml}<p class="sub">${drv.first} ${drv.last} · ${team.name} · ${tr('hub_season_n', { n: career.seasonNo || 1 })} · ${tr('hub_final', { p: pos })}${tpos === 1 ? ' · ' + tr('hub_champion_team') : ''}</p>
      <div class="hubgrid"><div>${tabsHtml(22)}</div>${career.champ ? '<div></div>' : `<div><h3>${tr('hub_contracts')}</h3>${offersHtml()}<h3>${tr('hub_upgrades')}</h3>${upHtml()}</div>`}</div>
      <div class="btns"><button class="btn pri" id="hNext" type="button">${tr('hub_next_season')}</button><button class="btn" id="hNew" type="button">${tr('hub_new')}</button><button class="btn" id="hMenu" type="button">${tr('btn_menu')}</button></div></div>`;
    bind();
    $('#hNext').onclick = () => { try { mktRun(3); } catch (e) { /* */ } Object.assign(career, { round: 0, pts: {}, tpts: {}, grid: null, wins: 0, paid: false, carry: 0, seatBase: 0, offers: [], seasonNo: (career.seasonNo || 1) + 1 }); saveCareer(); showHub(); };
    $('#hNew').onclick = () => { const m = career.kind === 'sprint' ? 'sprintchamp' : career.kind === 'rain' ? 'rainchamp' : career.champ ? 'champ' : 'career'; career = null; store.set('career', 'null'); openSetup(m); };
    $('#hMenu').onclick = renderMain; return;
  }
  const tdef = TRACKS[career.round];
  const q = career.grid && career.grid.track === tdef.id;
  r.innerHTML = `<div class="res"><h1>${tr('hub_round', { r: career.round + 1, n: career.season })}</h1>${balHtml}
    <p class="sub">${drv.first} ${drv.last} #${drv.num} · ${team.name} · ${tr('hub_season_n', { n: career.seasonNo || 1 })}</p>
    <div class="hubgrid"><div class="hubtrack"><h3>${tdef.country}</h3><p>${tdef.circuit}, ${tdef.city}</p><canvas id="hubPrev" width="520" height="260"></canvas>
      <p class="mute">${tdef.km.toFixed(3)} km · ${tdef.turns} ${tr('lbl_turns')} · ${cLaps(tdef)} ${tr('lbl_laps')} · ${tr('tod_' + tdef.tod)}</p>
      ${q ? `<p class="okline">${tr('hub_grid', { p: career.grid.pos })}</p>` : ''}
      <div class="btns"><button class="btn${q ? '' : ' pri'}" id="hQ" type="button">${tr('hub_quali')}</button><button class="btn${q ? ' pri' : ''}" id="hR" type="button">${tr('hub_race')}</button><button class="btn" id="hMenu" type="button">${tr('btn_menu')}</button></div></div>
      <div>${tabsHtml(10)}</div></div>
    ${career.champ ? '' : `<div class="hubgrid"><div><h3>${tr('hub_upgrades')}</h3>${upHtml()}</div><div><h3>${tr('hub_contracts')}</h3>${offersHtml()}</div></div>`}</div>`;
  bind();
  state.trackIdx = tdef.idx; applyCareerState();
  const cvp = $('#hubPrev'), g = cvp.getContext('2d'), t = buildTrack(tdef);
  const sc = Math.min((cvp.width - 40) / t.width, (cvp.height - 30) / t.height), ox = (cvp.width - t.width * sc) / 2, oy = (cvp.height - t.height * sc) / 2;
  g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= t.N; i += 4) { const k = i % t.N; i ? g.lineTo(ox + t.x[k] * sc, oy + t.y[k] * sc) : g.moveTo(ox + t.x[k] * sc, oy + t.y[k] * sc); } g.closePath();
  g.strokeStyle = '#2b303b'; g.lineWidth = 11; g.stroke(); g.strokeStyle = team.ui; g.lineWidth = 3; g.stroke();
  $('#hQ').onclick = () => { applyCareerState(); startSession({ type: 'quali', trackIdx: tdef.idx, laps: 3, career: true, mode: career.champ ? 'champ' : 'career' }); };
  $('#hR').onclick = () => { applyCareerState(); startSession({ type: 'race', trackIdx: tdef.idx, laps: career.kind === 'sprint' ? sprintLaps(tdef) : cLaps(tdef), sprint: career.kind === 'sprint', weather: career.kind === 'rain' ? 'rain' : undefined, rwMul: career.kind === 'sprint' ? 0.6 : career.kind === 'rain' ? 1.15 : undefined, grid: q ? career.grid.order : null, career: true, mode: career.champ ? 'champ' : 'career' }); };
  $('#hMenu').onclick = renderMain;
}
let hubTab = 'drv';

// ---- Ergebnisse ----------------------------------------------------------------------------------------------------
function showSessionResults() {
  flow = 'none'; Aud.stop(); if (window.speechSynthesis) speechSynthesis.cancel();
  $('#radio').classList.remove('show'); Aud.radio(false);
  if (session.lesson && session.type !== 'race') lessonResults(); else if (session.type === 'practice' || session.tt) practiceResults(); else if (session.type === 'quali') { if (session.opts && session.opts.qs && QS) qsFinishStage(); else qualiResults(); } else raceResults();
}
function driverInfo(id) { const t = TEAMS[id >> 1]; return { t, d: t.drivers[id & 1] }; }
function qualiResults() {
  const times = computeAIQuali(); times[player.id] = player.bestLap || 999;
  const ids = Object.keys(times).map(Number).sort((a, b) => times[a] - times[b]);
  const pos = ids.indexOf(player.id) + 1;
  const pole = times[ids[0]];
  const rows = ids.map((id, i) => { const { t, d } = driverInfo(id); const tm = times[id];
    return `<tr class="${id === player.id ? 'me' : ''}" style="--tc:${t.ui}"><td class="tc"><i></i></td><td>${i + 1}</td><td>#${d.num}</td><td>${d.first} ${d.last}</td><td>${t.short}</td><td>${tm > 900 ? '–' : fmtLap(tm)}</td><td>${i === 0 ? '' : tm > 900 ? '' : '+' + (tm - pole).toFixed(3)}</td></tr>`; }).join('');
  const grid = { track: trk.id, order: ids, pos };
  if (session.career) { career.grid = grid; saveCareer(); }
  if (player.bestLap && (!trk.best || player.bestLap < trk.best)) store.set('best.' + trk.id, player.bestLap);
  if (typeof qrecSet === 'function') qrecSet(trk.id, player.bestLap);
  const r = $('#results'); r.style.setProperty('--team', player.color === '#0b0c10' ? '#8a93a6' : player.color);
  r.innerHTML = `<div class="res"><h1>${pos === 1 ? tr('q_pole') : tr('q_pos', { p: pos })}</h1>
    <p class="sub">${trk.def.country} · ${trk.def.circuit} · ${tr('q_best')} ${fmtLap(player.bestLap)}</p>
    <div class="tblwrap"><table class="tbl"><thead><tr><th></th><th>${tr('res_pos')}</th><th>${tr('res_nr')}</th><th>${tr('res_driver')}</th><th>${tr('res_team')}</th><th>${tr('res_best')}</th><th>${tr('res_gap')}</th></tr></thead><tbody>${rows}</tbody></table></div>
    <div class="btns"><button class="btn pri" id="rRace" type="button">${tr('q_to_race')}</button><button class="btn" id="rAgain" type="button">${tr('q_again')}</button><button class="btn" id="rMenu" type="button">${tr(session.career ? 'btn_hub' : 'btn_menu')}</button></div></div>`;
  showScreen('results'); r.scrollTop = 0; Aud.mood(pos <= 3 ? 'podium' : 'menu');
  const tIdx = session.trackIdx, isC = session.career, laps = isC ? cLaps(trk.def) : lapsFor(state.len, trk.def), gpo = session.gp ? { stage: 'race' } : null, md = session.mode;
  $('#rRace').onclick = () => startSession({ type: 'race', trackIdx: tIdx, laps, grid: ids, career: isC, gp: gpo, mode: md });
  $('#rAgain').onclick = () => startSession({ type: 'quali', trackIdx: tIdx, laps: 3, career: isC, gp: session.gp, mode: md });
  $('#rMenu').onclick = () => (isC ? showHub() : renderMain());
}
const PTS = () => session.sprint ? SPRINT_POINTS : POINTS;
function raceResults() {
  fastForward();
  const rk = ranking(), lead = rk[0], myPos = rk.indexOf(player) + 1;
  if (!player.dnf && player.bestLap && (!trk.best || player.bestLap < trk.best)) store.set('best.' + trk.id, player.bestLap);
  const fl = cars.filter(c => c.bestLap && !c.dnf).sort((a, b) => a.bestLap - b.bestLap)[0];
  if (typeof histAdd === 'function') histAdd(rk, fl, myPos);
  if (session.career) { rk.forEach((c, i) => { if (c.dnf) return; const p = PTS()[i] || 0; career.pts[c.id] = (career.pts[c.id] || 0) + p; career.tpts = career.tpts || {}; career.tpts[c.team.id] = (career.tpts[c.team.id] || 0) + p; }); if (myPos === 1 && !player.dnf) career.wins++; career.round++; career.grid = null; career.offers = []; saveCareer(); }
  // Prämien auf das Spielerkonto
  const ctx = { rw: session.rwMul, pos: myPos, laps: session.laps, diff: state.diff, pole: !!session.grid && player.startPos === 1, fl: fl === player, overs: player.overs || 0, clean: !player.dirty && !player.penalty && !player.dnf, start: player.startPos || myPos, track: trk.def.country, dnf: player.dnf, rain: !!session.rainSeen };
  const reward = ecoRaceReward(ctx); ecoStats(ctx); legendCheck(reward, myPos);
  if (session.career && !career.champ && career.round >= 2 && (career.round === Math.floor(career.season / 2) || career.round >= career.season)) { genOffers(); saveCareer(); }
  const total = reward.reduce((a, x) => a + x[1], 0);
  const r = $('#results'); r.style.setProperty('--team', player.color === '#0b0c10' ? '#8a93a6' : player.color);
  const cls = ['p2', 'p1', 'p3'];
  const podHtml = [1, 0, 2].map((i, k) => { const c = rk[i]; if (!c) return ''; return `<div class="pod ${cls[k]}" style="--tc:${c.ui}"><span class="pp">P${i + 1}</span><b>${c.drv.last}</b><small>#${c.num} · ${c.team.short}</small><small>${c.dnf ? tr('res_dnf') : fmtTotal(c.finishT)}</small></div>`; }).join('');
  const rows = rk.map((c, i) => {
    const gap = c.dnf ? tr('res_dnf') : i === 0 ? fmtTotal(c.finishT) : (c.finished ? '+' + (c.finishT - lead.finishT).toFixed(3) : tr('res_dnf'));
    return `<tr class="${c === player ? 'me' : ''}" style="--tc:${c.ui}"><td class="tc"><i></i></td><td>${i + 1}</td><td>#${c.num}</td><td>${flagOf(c.drv.nat)} ${c.drv.first} ${c.drv.last}</td><td>${c.team.short}</td><td>${gap}${c.penalty ? ` <small>(+${c.penalty} s)</small>` : ''}</td><td>${c.pitCount}</td><td class="${c === fl ? 'fl' : ''}">${fmtLap(c.bestLap)}</td><td>${c.dnf || !PTS()[i] ? '–' : PTS()[i]}</td></tr>`;
  }).join('');
  const title = player.dnf ? tr('res_retired') : myPos === 1 ? tr('res_win') : myPos === 2 ? tr('res_second') : myPos === 3 ? tr('res_podium') : tr('res_place', { p: myPos });
  const rec = !player.dnf && player.bestLap && (!trk.best || player.bestLap < trk.best) ? ' · ' + tr('res_record') : '';
  const isC = session.career;
  const rewHtml = `<div class="reward"><h3>${tr('rw_title')}</h3>${reward.map(x => `<div><span>${tr(x[0])} <small>${x[2] || ''}</small></span><b>+${fmtCoins(x[1])}</b></div>`).join('')}<div class="tot"><span>${tr('rw_total')}</span><b>+${fmtCoins(total)}</b></div>${shopNote(reward.shop)}</div>`;
  r.innerHTML = `<div class="res"><h1>${title}</h1>
    <p class="sub">${trk.def.country} · ${trk.def.circuit} · ${session.laps} ${tr('lbl_laps')} · ${player.drv.first} ${player.drv.last}, ${player.team.name} · ${tr('res_best_lap')} ${fmtLap(player.bestLap)}${rec}${player.penalty ? ' · ' + tr('res_penalty', { s: player.penalty }) : ''}</p>
    <div class="podium">${podHtml}</div>${rewHtml}
    <div class="tblwrap"><table class="tbl"><thead><tr><th></th><th>${tr('res_pos')}</th><th>${tr('res_nr')}</th><th>${tr('res_driver')}</th><th>${tr('res_team')}</th><th>${tr('res_time')}</th><th>${tr('res_stops')}</th><th>${tr('res_best')}</th><th>${tr('res_pts')}</th></tr></thead><tbody>${rows}</tbody></table></div>
    <div class="btns">${isC ? `<button class="btn pri" id="rHub" type="button">${tr('res_continue')}</button>` : `<button class="btn pri" id="rAgain" type="button">${tr('res_again')}</button><button class="btn" id="rNext" type="button">${tr('res_next')}</button><button class="btn" id="rMenu" type="button">${tr('btn_menu')}</button>`}</div></div>`;
  showScreen('results'); r.scrollTop = 0; Aud.mood(!player.dnf && myPos <= 3 ? 'victory' : 'podium');
  const tIdx = session.trackIdx, laps = session.laps;
  if (isC) $('#rHub').onclick = showHub;
  else {
    const so = Object.assign({}, session.opts, { grid: null, wxFixed: null });
    $('#rAgain').onclick = () => startSession(so);
    $('#rNext').onclick = () => { state.trackIdx = (tIdx + 1) % TRACKS.length; startSession(Object.assign({}, so, { trackIdx: state.trackIdx, laps: session.sprint ? sprintLaps(TRACKS[state.trackIdx]) : lapsFor(state.len, TRACKS[state.trackIdx]) })); };
    $('#rMenu').onclick = renderMain;
  }
}

// ---- Pause-Menü --------------------------------------------------------------------------------------------------------
$('#pauseBtn').onclick = () => pause(flow !== 'paused');

// ---- Start ----------------------------------------------------------------------------------------------------------------
function boot(data) {
  if (data && data.sel) Object.assign(state, data.sel);
  state.teamIdx = clamp(state.teamIdx | 0, 0, TEAMS.length - 1); state.trackIdx = clamp(state.trackIdx | 0, 0, TRACKS.length - 1); state.drvIdx = clamp(state.drvIdx | 0, 0, 1);
  try { themeApply(); } catch (e) { /* Standard */ } try { mktApplyAll(); } catch (e) { /* */ } try { admApplyAll(); } catch (e) { /* Standard */ } try { rulesApply(); } catch (e) { /* */ } loadOpts(); loadKB(); loadSetup(); try { applyDriverKit(); } catch (e) { /* Standard */ } state.voice = store.get('voice', '1') === '1'; state.comm = store.get('comm', '1') === '1'; Aud.load();
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b && !b.classList.contains('lb')) { Aud.init(); Aud.ui('tick'); } }, true);
  { const nl = (navigator.language || 'de').toLowerCase(); LANG = store.get('lang', nl === 'pt-br' ? 'br' : (LANGS.find(l => nl.startsWith(l.c)) || LANGS[1]).c); if (!LANGS.some(l => l.c === LANG)) LANG = 'en'; }
  setLang(LANG);
  renderLang();
  lastTs = performance.now(); requestAnimationFrame(frame);
}
if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => ({ sel: state }));
if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(boot);
else boot((window.claude && window.claude.hot && window.claude.hot.data) || {});
