// ---- Oberfläche: Sprache, Intro, Hauptmenü, Auswahl, Karriere, Ergebnisse -------
let LANG = 'de';
function tr(k, v) {
  let s = (I18N[LANG] && I18N[LANG][k]); if (s == null) s = I18N.de[k]; if (s == null) s = k;
  if (v) for (const x in v) s = s.split('{' + x + '}').join(v[x]);
  return s;
}
const SCREENS = ['lang', 'main', 'setup', 'hub', 'tut', 'race', 'results'];
function showScreen(name) {
  scr = name;
  const id = name === 'intro' ? 'race' : name;
  SCREENS.forEach(s => { $('#' + s).hidden = s !== id; });
  $('#introOv').hidden = name !== 'intro';
  document.body.dataset.scr = name;
  if (name === 'race' || name === 'intro') resize();
}
let setupMode = 'quick', career = null, menuT = 0, introTimer = 0;
try { career = JSON.parse(store.get('career', 'null')); } catch (e) { career = null; }
const saveCareer = () => store.set('career', JSON.stringify(career));

// ---- Sprache -------------------------------------------------------------------------
function setLang(l) { LANG = l; store.set('lang', l); document.documentElement.lang = l; }
function renderLang() {
  showScreen('lang');
  const r = $('#lang');
  r.innerHTML = `<div class="langbox"><div class="brand big">Grand<i>·</i>Prix</div><p>Sprache wählen · Choose language</p>
    <div class="langbtns"><button class="lb" data-l="de" type="button"><b>Deutsch</b><span>Spielen auf Deutsch</span></button><button class="lb" data-l="en" type="button"><b>English</b><span>Play in English</span></button></div>
    ${gl3d ? '' : '<p class="err">WebGL wird von diesem Browser nicht unterstützt. / WebGL is not supported by this browser.</p>'}</div>`;
  r.querySelectorAll('.lb').forEach(b => { b.onclick = () => { setLang(b.dataset.l); Aud.init(); gl3d ? startIntro() : renderMain(); }; });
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

// ---- Tutorial-Startseite ------------------------------------------------------------------
function renderTutIntro() {
  showScreen('tut');
  const r = $('#tut');
  const kb = (arr) => arr.map(k => `<kbd>${k}</kbd>`).join('');
  r.innerHTML = `<div class="tutwrap"><h1>${tr('tut_h')}</h1><p class="lead">${tr('tut_lead')}</p>
    <div class="keysgrid">
      <div class="kcard"><div class="kk">${kb(['W', '↑'])}</div><b>${tr('k_gas')}</b></div>
      <div class="kcard"><div class="kk">${kb(['S', '↓'])}</div><b>${tr('k_brake')}</b></div>
      <div class="kcard"><div class="kk">${kb(['A', '←'])}</div><b>${tr('k_left')}</b></div>
      <div class="kcard"><div class="kk">${kb(['D', '→'])}</div><b>${tr('k_right')}</b></div>
      <div class="kcard"><div class="kk">${kb(['C'])}</div><b>${tr('k_cam')}</b><small>${tr('k_cam_d')}</small></div>
      <div class="kcard"><div class="kk">${kb(['B'])}</div><b>${tr('k_box')}</b><small>${tr('k_box_d')}</small></div>
      <div class="kcard"><div class="kk">${kb(['Q', 'E'])}</div><b>${tr('k_tyre')}</b><small>${tr('k_tyre_d')}</small></div>
      <div class="kcard"><div class="kk">${kb(['R'])}</div><b>${tr('k_reset')}</b></div>
      <div class="kcard"><div class="kk">${kb(['P', 'Esc'])}</div><b>${tr('k_pause')}</b></div>
      <div class="kcard"><div class="kk">${kb(['M'])}</div><b>${tr('k_sound')}</b></div>
    </div>
    <p class="note">${tr('tut_note')}</p>
    <div class="btns"><button class="btn pri" id="tutGo" type="button">${tr('tut_go')}</button><button class="btn" id="tutSkip" type="button">${tr('tut_skip')}</button></div></div>`;
  $('#tutGo').onclick = startPractice;
  $('#tutSkip').onclick = () => { store.set('tutdone', '1'); renderMain(); };
}
function startPractice() { startSession({ type: 'practice', trackIdx: 0, laps: 99 }); }
function quitToMain() { flow = 'none'; Aud.stop(); if (window.speechSynthesis) speechSynthesis.cancel(); $('#pauseOv').hidden = true; renderMain(); }

// ---- Hauptmenü ---------------------------------------------------------------------------------
function renderMain() {
  showScreen('main'); flow = 'none';
  const r = $('#main');
  const cc = career && career.round < career.season ? `<button class="mode cont" data-m="continue" type="button"><b>${tr('m_continue')}</b><span>${tr('m_continue_d', { r: career.round + 1, n: career.season, team: TEAMS[career.team].short, pts: career.pts[TEAMS[career.team].drivers[career.drv].id] || 0 })}</span></button>` : '';
  r.innerHTML = `<div class="mainwrap"><header><div class="brand big">Grand<i>·</i>Prix</div><p>${tr('main_sub')}</p></header>
    <div class="modes">${cc}
      <button class="mode" data-m="quick" type="button"><i>01</i><b>${tr('m_quick')}</b><span>${tr('m_quick_d')}</span></button>
      <button class="mode" data-m="quali" type="button"><i>02</i><b>${tr('m_quali')}</b><span>${tr('m_quali_d')}</span></button>
      <button class="mode" data-m="career" type="button"><i>03</i><b>${tr('m_career')}</b><span>${tr('m_career_d')}</span></button>
      <button class="mode" data-m="tut" type="button"><i>04</i><b>${tr('m_tut')}</b><span>${tr('m_tut_d')}</span></button>
    </div>
    <div class="opts"><span>${tr('opt_lang')}</span><button class="pill${LANG === 'de' ? ' on' : ''}" data-l="de" type="button">Deutsch</button><button class="pill${LANG === 'en' ? ' on' : ''}" data-l="en" type="button">English</button>
      <label class="chk" for="voiceChk"><input type="checkbox" id="voiceChk"${state.voice ? ' checked' : ''}> ${tr('opt_voice')}</label>
      <button class="pill" data-m="intro" type="button">${tr('opt_intro')}</button></div></div>`;
  r.querySelectorAll('.mode').forEach(b => b.onclick = () => {
    const m = b.dataset.m;
    if (m === 'continue') showHub();
    else if (m === 'tut') renderTutIntro();
    else openSetup(m);
  });
  r.querySelectorAll('.pill[data-l]').forEach(b => b.onclick = () => { setLang(b.dataset.l); renderMain(); });
  r.querySelector('.pill[data-m="intro"]').onclick = startIntro;
  $('#voiceChk').onchange = e => { state.voice = e.target.checked; store.set('voice', state.voice ? '1' : '0'); };
  const f = r.querySelector('.mode'); if (f) f.focus();
}

// ---- Auswahl (Team / Fahrer / Strecke) ----------------------------------------------------------------
function openSetup(mode) {
  setupMode = mode;
  showScreen('setup');
  renderSetup();
}
function renderSetup() {
  const root = $('#setup');
  const career_ = setupMode === 'career';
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
      ${setupMode === 'quali' ? '' : `<label for="lapsSel">${tr('lbl_laps')}<select id="lapsSel"><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="5">5</option><option value="10">10</option></select></label>`}
      <label for="diffSel">${tr('lbl_diff')}<select id="diffSel"><option value="0">${tr('diff_0')}</option><option value="1">${tr('diff_1')}</option><option value="2">${tr('diff_2')}</option></select></label>
      <label for="tyreSel">${tr('lbl_tyre')}<select id="tyreSel"><option value="S">${tr('tyre_S')}</option><option value="M">${tr('tyre_M')}</option><option value="H">${tr('tyre_H')}</option></select></label>
      ${setupMode === 'quali' ? '' : `<label class="chk" for="mandChk"><input type="checkbox" id="mandChk"> ${tr('lbl_mand')}</label>`}
      <div class="spacer"></div>
      <button id="startBtn" class="go" type="button">${tr('go_' + setupMode)}</button>
    </footer>`;
  const tl = $('#teamList');
  TEAMS.forEach((t, i) => {
    const b = el('button', 'item team', `<i class="bar"></i><span class="nm">${t.short}</span><span class="sub">${t.drivers.map(d => d.tla).join(' · ')}</span>`);
    b.type = 'button'; b.style.setProperty('--tc', t.ui); b.dataset.i = i;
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
  bind('#lapsSel', e => { state.laps = +e.target.value; });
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
  if (setupMode !== 'career') {
    const best = +store.get('best.' + tdef.id, 0);
    $('#trackInfo').innerHTML = `<h3>${tdef.country}</h3><p>${tdef.circuit}, ${tdef.city}</p>
      <dl><dt>${tr('lbl_length')}</dt><dd>${tdef.km.toFixed(3)} km</dd></dl><dl><dt>${tr('lbl_turns')}</dt><dd>${tdef.turns}</dd></dl><dl><dt>${tr('lbl_record')}</dt><dd>${best ? fmtLap(best) : '–'}</dd></dl>`;
    drawTrackPreview(team);
    const sel = $('#trackList .item.on'); if (sel) sel.scrollIntoView({ block: 'nearest' });
  }
  const set = (id, v) => { const e = $(id); if (e) e.value = v; };
  set('#lapsSel', state.laps); set('#diffSel', state.diff); set('#tyreSel', state.tyre); set('#seasonSel', state.season);
  const mc = $('#mandChk'); if (mc) mc.checked = state.mand;
}
function startFromSetup() {
  if (setupMode === 'quick') startSession({ type: 'race', trackIdx: state.trackIdx, laps: state.laps });
  else if (setupMode === 'quali') startSession({ type: 'quali', trackIdx: state.trackIdx, laps: 3 });
  else {
    career = { team: state.teamIdx, drv: state.drvIdx, laps: state.laps, diff: state.diff, mand: state.mand, tyre: state.tyre, season: state.season, round: 0, pts: {}, grid: null, wins: 0 };
    saveCareer(); showHub();
  }
}

// ---- 2D-Vorschauen (Menü) ----------------------------------------------------------------------------------
function carShape(g, color, accent, num, steer) {
  g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(1.5, 2.5, 24, 10.5, 0, 0, 6.283); g.fill();
  g.fillStyle = '#0c0c0f';
  g.fillRect(-21, -12.2, 10, 5.6); g.fillRect(-21, 6.6, 10, 5.6);
  for (let s = -1; s <= 1; s += 2) { g.save(); g.translate(13.5, s * 9.4); g.rotate(steer * 0.5); g.fillRect(-4.5, -2.7, 9, 5.4); g.restore(); }
  g.fillStyle = '#141519'; g.fillRect(-25, -10.5, 5, 21); g.fillStyle = accent; g.fillRect(-25, -10.5, 2, 21);
  g.fillStyle = '#141519'; g.fillRect(19.5, -11, 4.5, 22); g.fillStyle = accent; g.fillRect(22.2, -11, 1.8, 22);
  g.fillStyle = color; g.beginPath();
  g.moveTo(21, 0); g.lineTo(13, -2.4); g.lineTo(6, -3.8); g.lineTo(1, -7.6); g.lineTo(-9, -7.4); g.lineTo(-15, -4.2); g.lineTo(-21, -2.6);
  g.lineTo(-21, 2.6); g.lineTo(-15, 4.2); g.lineTo(-9, 7.4); g.lineTo(1, 7.6); g.lineTo(6, 3.8); g.lineTo(13, 2.4); g.closePath();
  g.fill(); g.lineWidth = 0.8; g.strokeStyle = lum(color) < 0.2 ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.5)'; g.stroke();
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
  carShape(g, team.color, team.accent, drv.num, Math.sin(t * 1.3) * 0.25);
  g.restore();
}

// ---- Karriere-Zentrale ----------------------------------------------------------------------------------
function standingsRows(limit) {
  const all = []; TEAMS.forEach(t => t.drivers.forEach(d => all.push({ t, d, pts: career.pts[d.id] || 0 })));
  all.sort((a, b) => b.pts - a.pts || b.d.skill - a.d.skill);
  const me = TEAMS[career.team].drivers[career.drv];
  let rows = all.slice(0, limit); const mi = all.findIndex(x => x.d === me);
  const html = (x, i) => `<tr class="${x.d === me ? 'me' : ''}" style="--tc:${x.t.ui}"><td class="tc"><i></i></td><td>${i + 1}</td><td>${x.d.first} ${x.d.last}</td><td>${x.t.short}</td><td>${x.pts}</td></tr>`;
  let h = rows.map(html).join('');
  if (mi >= limit) h += `<tr><td colspan="5" class="dots">…</td></tr>` + html(all[mi], mi);
  return `<div class="tblwrap"><table class="tbl"><thead><tr><th></th><th>${tr('res_pos')}</th><th>${tr('res_driver')}</th><th>${tr('res_team')}</th><th>${tr('res_pts')}</th></tr></thead><tbody>${h}</tbody></table></div>`;
}
function applyCareerState() { state.teamIdx = career.team; state.drvIdx = career.drv; state.laps = career.laps; state.diff = career.diff; state.mand = career.mand; state.tyre = career.tyre; }
function showHub() {
  showScreen('hub'); flow = 'none';
  const r = $('#hub'); const team = TEAMS[career.team], drv = team.drivers[career.drv];
  r.style.setProperty('--team', team.color === '#0b0c10' ? '#8a93a6' : team.color);
  const done = career.round >= career.season;
  if (done) {
    const all = []; TEAMS.forEach(t => t.drivers.forEach(d => all.push({ d, pts: career.pts[d.id] || 0 }))); all.sort((a, b) => b.pts - a.pts);
    const pos = all.findIndex(x => x.d === drv) + 1;
    r.innerHTML = `<div class="res"><h1>${pos === 1 ? tr('hub_champion') : tr('hub_season_end')}</h1><p class="sub">${drv.first} ${drv.last} · ${team.name} · ${tr('hub_final', { p: pos })}</p>${standingsRows(22)}
      <div class="btns"><button class="btn pri" id="hNew" type="button">${tr('hub_new')}</button><button class="btn" id="hMenu" type="button">${tr('btn_menu')}</button></div></div>`;
    $('#hNew').onclick = () => { career = null; store.set('career', 'null'); openSetup('career'); };
    $('#hMenu').onclick = renderMain; return;
  }
  const tdef = TRACKS[career.round];
  const q = career.grid && career.grid.track === tdef.id;
  r.innerHTML = `<div class="res"><h1>${tr('hub_round', { r: career.round + 1, n: career.season })}</h1>
    <p class="sub">${drv.first} ${drv.last} #${drv.num} · ${team.name}</p>
    <div class="hubgrid"><div class="hubtrack"><h3>${tdef.country}</h3><p>${tdef.circuit}, ${tdef.city}</p><canvas id="hubPrev" width="520" height="260"></canvas>
      <p class="mute">${tdef.km.toFixed(3)} km · ${tdef.turns} ${tr('lbl_turns')} · ${career.laps} ${tr('lbl_laps')} · ${tr('tod_' + tdef.tod)}</p>
      ${q ? `<p class="okline">${tr('hub_grid', { p: career.grid.pos })}</p>` : ''}
      <div class="btns"><button class="btn${q ? '' : ' pri'}" id="hQ" type="button">${tr('hub_quali')}</button><button class="btn${q ? ' pri' : ''}" id="hR" type="button">${tr('hub_race')}</button><button class="btn" id="hMenu" type="button">${tr('btn_menu')}</button></div></div>
      <div><h3>${tr('hub_standings')}</h3>${standingsRows(10)}</div></div></div>`;
  state.trackIdx = tdef.idx; applyCareerState();
  const cvp = $('#hubPrev'), g = cvp.getContext('2d'), t = buildTrack(tdef);
  const sc = Math.min((cvp.width - 40) / t.width, (cvp.height - 30) / t.height), ox = (cvp.width - t.width * sc) / 2, oy = (cvp.height - t.height * sc) / 2;
  g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= t.N; i += 4) { const k = i % t.N; i ? g.lineTo(ox + t.x[k] * sc, oy + t.y[k] * sc) : g.moveTo(ox + t.x[k] * sc, oy + t.y[k] * sc); } g.closePath();
  g.strokeStyle = '#2b303b'; g.lineWidth = 11; g.stroke(); g.strokeStyle = team.ui; g.lineWidth = 3; g.stroke();
  $('#hQ').onclick = () => { applyCareerState(); startSession({ type: 'quali', trackIdx: tdef.idx, laps: 3, career: true }); };
  $('#hR').onclick = () => { applyCareerState(); startSession({ type: 'race', trackIdx: tdef.idx, laps: career.laps, grid: q ? career.grid.order : null, career: true }); };
  $('#hMenu').onclick = renderMain;
}

// ---- Ergebnisse ----------------------------------------------------------------------------------------------------
function showSessionResults() {
  flow = 'none'; Aud.stop(); if (window.speechSynthesis) speechSynthesis.cancel();
  $('#radio').classList.remove('show');
  if (session.type === 'quali') qualiResults(); else raceResults();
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
  const r = $('#results'); r.style.setProperty('--team', player.color === '#0b0c10' ? '#8a93a6' : player.color);
  r.innerHTML = `<div class="res"><h1>${pos === 1 ? tr('q_pole') : tr('q_pos', { p: pos })}</h1>
    <p class="sub">${trk.def.country} · ${trk.def.circuit} · ${tr('q_best')} ${fmtLap(player.bestLap)}</p>
    <div class="tblwrap"><table class="tbl"><thead><tr><th></th><th>${tr('res_pos')}</th><th>${tr('res_nr')}</th><th>${tr('res_driver')}</th><th>${tr('res_team')}</th><th>${tr('res_best')}</th><th>${tr('res_gap')}</th></tr></thead><tbody>${rows}</tbody></table></div>
    <div class="btns"><button class="btn pri" id="rRace" type="button">${tr('q_to_race')}</button><button class="btn" id="rAgain" type="button">${tr('q_again')}</button><button class="btn" id="rMenu" type="button">${tr(session.career ? 'btn_hub' : 'btn_menu')}</button></div></div>`;
  showScreen('results'); r.scrollTop = 0;
  const laps = session.career ? career.laps : state.laps, tIdx = session.trackIdx, isC = session.career;
  $('#rRace').onclick = () => startSession({ type: 'race', trackIdx: tIdx, laps, grid: ids, career: isC });
  $('#rAgain').onclick = () => startSession({ type: 'quali', trackIdx: tIdx, laps: 3, career: isC });
  $('#rMenu').onclick = () => (isC ? showHub() : renderMain());
}
function raceResults() {
  fastForward();
  const rk = ranking(), lead = rk[0], myPos = rk.indexOf(player) + 1;
  if (player.bestLap && (!trk.best || player.bestLap < trk.best)) store.set('best.' + trk.id, player.bestLap);
  const fl = cars.filter(c => c.bestLap).sort((a, b) => a.bestLap - b.bestLap)[0];
  if (session.career) { rk.forEach((c, i) => { career.pts[c.id] = (career.pts[c.id] || 0) + (POINTS[i] || 0); }); if (myPos === 1) career.wins++; career.round++; career.grid = null; saveCareer(); }
  const r = $('#results'); r.style.setProperty('--team', player.color === '#0b0c10' ? '#8a93a6' : player.color);
  const cls = ['p2', 'p1', 'p3'];
  const podHtml = [1, 0, 2].map((i, k) => { const c = rk[i]; return `<div class="pod ${cls[k]}" style="--tc:${c.ui}"><span class="pp">P${i + 1}</span><b>${c.drv.last}</b><small>#${c.num} · ${c.team.short}</small><small>${fmtTotal(c.finishT)}</small></div>`; }).join('');
  const rows = rk.map((c, i) => {
    const gap = i === 0 ? fmtTotal(c.finishT) : (c.finished ? '+' + (c.finishT - lead.finishT).toFixed(3) : tr('res_dnf'));
    return `<tr class="${c === player ? 'me' : ''}" style="--tc:${c.ui}"><td class="tc"><i></i></td><td>${i + 1}</td><td>#${c.num}</td><td>${c.drv.first} ${c.drv.last}</td><td>${c.team.short}</td><td>${gap}${c.penalty ? ` <small>(+${c.penalty} s)</small>` : ''}</td><td>${c.pitCount}</td><td class="${c === fl ? 'fl' : ''}">${fmtLap(c.bestLap)}</td><td>${POINTS[i] || '–'}</td></tr>`;
  }).join('');
  const title = myPos === 1 ? tr('res_win') : myPos === 2 ? tr('res_second') : myPos === 3 ? tr('res_podium') : tr('res_place', { p: myPos });
  const rec = player.bestLap && (!trk.best || player.bestLap < trk.best) ? ' · ' + tr('res_record') : '';
  const isC = session.career;
  r.innerHTML = `<div class="res"><h1>${title}</h1>
    <p class="sub">${trk.def.country} · ${trk.def.circuit} · ${session.laps} ${tr('lbl_laps')} · ${player.drv.first} ${player.drv.last}, ${player.team.name} · ${tr('res_best_lap')} ${fmtLap(player.bestLap)}${rec}${player.penalty ? ' · ' + tr('res_penalty', { s: player.penalty }) : ''}</p>
    <div class="podium">${podHtml}</div>
    <div class="tblwrap"><table class="tbl"><thead><tr><th></th><th>${tr('res_pos')}</th><th>${tr('res_nr')}</th><th>${tr('res_driver')}</th><th>${tr('res_team')}</th><th>${tr('res_time')}</th><th>${tr('res_stops')}</th><th>${tr('res_best')}</th><th>${tr('res_pts')}</th></tr></thead><tbody>${rows}</tbody></table></div>
    <div class="btns">${isC ? `<button class="btn pri" id="rHub" type="button">${tr('res_continue')}</button>` : `<button class="btn pri" id="rAgain" type="button">${tr('res_again')}</button><button class="btn" id="rNext" type="button">${tr('res_next')}</button><button class="btn" id="rMenu" type="button">${tr('btn_menu')}</button>`}</div></div>`;
  showScreen('results'); r.scrollTop = 0;
  const tIdx = session.trackIdx, laps = session.laps;
  if (isC) $('#rHub').onclick = showHub;
  else {
    $('#rAgain').onclick = () => startSession({ type: 'race', trackIdx: tIdx, laps });
    $('#rNext').onclick = () => { state.trackIdx = (tIdx + 1) % TRACKS.length; startSession({ type: 'race', trackIdx: state.trackIdx, laps }); };
    $('#rMenu').onclick = renderMain;
  }
}

// ---- Pause-Menü --------------------------------------------------------------------------------------------------------
$('#resumeBtn').onclick = () => pause(false);
$('#pauseBtn').onclick = () => pause(flow !== 'paused');
$('#restartBtn').onclick = () => { $('#pauseOv').hidden = true; const s = session; startSession({ type: s.type, trackIdx: s.trackIdx, laps: s.type === 'practice' ? 99 : s.laps, grid: s.grid, career: s.career }); };
$('#quitBtn').onclick = () => { $('#pauseOv').hidden = true; if (session.career) showHub(); else quitToMain(); };
$('#endBtn').onclick = () => { $('#pauseOv').hidden = true; flow = 'run'; player.finished = true; player.finishT = raceT; lastTs = performance.now(); Aud.resume(); };

// ---- Start ----------------------------------------------------------------------------------------------------------------
function boot(data) {
  if (data && data.sel) Object.assign(state, data.sel);
  state.teamIdx = clamp(state.teamIdx | 0, 0, TEAMS.length - 1); state.trackIdx = clamp(state.trackIdx | 0, 0, TRACKS.length - 1); state.drvIdx = clamp(state.drvIdx | 0, 0, 1);
  state.voice = store.get('voice', '1') === '1';
  LANG = store.get('lang', (navigator.language || 'de').startsWith('de') ? 'de' : 'en');
  setLang(LANG);
  renderLang();
  lastTs = performance.now(); requestAnimationFrame(frame);
}
if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => ({ sel: state }));
if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(boot);
else boot((window.claude && window.claude.hot && window.claude.hot.data) || {});
