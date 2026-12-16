// ---- Spielmodi, Renneinstellungen, Grand-Prix-Wochenende ----------------------------------------------------
const MODE_HANDLERS = {};
const MODE_LIST = ['gp', 'quick', 'quali', 'qpro', 'career', 'champ', 'sprint', 'rain', 'tt', 'duel', 'free', 'tut'];
const MODE_ICON = { gp: '🏁', quick: '⚡', quali: '⏱', qpro: '🏎', career: '🏆', champ: '🌍', sprint: '💨', rain: '🌧', tt: '⏲', duel: '⚔', free: '🔧', tut: '🎓' };
const SEASON_MODES = ['career', 'champ'];
const NO_LAPS_MODES = ['quali', 'qpro', 'tt', 'free', 'gp-fp'];
const sprintLaps = tdef => Math.max(2, Math.round(100 / tdef.km));
const modeUsesLen = m => ['quick', 'gp', 'rain', 'duel', 'career', 'champ', 'rainchamp'].includes(m);

// Optionen, die Rennen und Saison gemeinsam betreffen
function raceBase() { return { weather: state.weather }; }

function launchMode(mode) {
  const ti = state.trackIdx, tdef = TRACKS[ti], laps = lapsFor(state.len, tdef);
  if (mode === 'quick') startSession({ type: 'race', trackIdx: ti, laps, mode });
  else if (mode === 'rain') startSession({ type: 'race', trackIdx: ti, laps, weather: 'rain', mode, rwMul: 1.15 });
  else if (mode === 'sprint') startSession({ type: 'race', trackIdx: ti, laps: sprintLaps(tdef), sprint: true, mode, rwMul: 0.6 });
  else if (mode === 'duel') startSession({ type: 'race', trackIdx: ti, laps, duel: state.duel, mode, rwMul: 0.35 });
  else if (mode === 'qpro') qsStart(ti, null, 'qpro');
  else if (mode === 'quali') startSession({ type: 'quali', trackIdx: ti, laps: 3, mode });
  else if (mode === 'tt') startSession({ type: 'quali', trackIdx: ti, laps: 99, tt: true, mode });
  else if (mode === 'free') startSession({ type: 'practice', trackIdx: ti, laps: 99, free: true, mode });
  else if (mode === 'endurance') startSession({ type: 'race', trackIdx: ti, laps: Math.max(20, lapsFor('p50', tdef)), mode, rwMul: 1.8 });
  else if (mode === 'gp') startSession({ type: 'practice', trackIdx: ti, laps: 99, free: true, gp: { stage: 'fp' }, mode });
}

function gpBack() { quitToMain(); }

// ---- Ergebnis-Varianten ---------------------------------------------------------------------------------------
function lapListHtml(c) {
  const best = Math.min(...c.lapTimes);
  return c.lapTimes.length ? `<div class="tblwrap"><table class="tbl"><thead><tr><th>${tr('res_pos')}</th><th>${tr('res_time')}</th><th>${tr('res_gap')}</th></tr></thead><tbody>${c.lapTimes.map((t, i) => `<tr class="${t === best ? 'me' : ''}"><td>${i + 1}</td><td>${fmtLap(t)}</td><td>${t === best ? '★' : '+' + (t - best).toFixed(3)}</td></tr>`).join('')}</tbody></table></div>` : `<p class="mute">${tr('tt_nolap')}</p>`;
}
function sessionRecord(c) { if (c.bestLap && (!trk.best || c.bestLap < trk.best)) { store.set('best.' + trk.id, c.bestLap); return true; } return false; }
function practiceResults() {
  const r = $('#results'); r.style.setProperty('--team', player.color === '#0b0c10' ? '#8a93a6' : player.color);
  const rec = sessionRecord(player), tt = session.tt, gp = session.gp, tIdx = session.trackIdx;
  const title = gp ? tr('gp_fp_done') : tt ? tr('tt_done') : tr('free_done');
  const delta = trk.best && player.bestLap ? `<p class="sub">${tr('tt_vs_rec')}: ${player.bestLap <= trk.best ? '' : '+'}${(player.bestLap - trk.best).toFixed(3)} s</p>` : '';
  r.innerHTML = `<div class="res"><h1>${title}</h1><p class="sub">${trk.def.country} · ${trk.def.circuit} · ${tr('q_best')} ${player.bestLap ? fmtLap(player.bestLap) : '–'}${rec ? ' · ' + tr('res_record') : ''}</p>${delta}
    ${lapListHtml(player)}
    <div class="btns">${gp ? `<button class="btn pri" id="rGo" type="button">${tr('gp_to_quali')}</button>` : `<button class="btn pri" id="rGo" type="button">${tr('res_again')}</button>`}<button class="btn" id="rMenu" type="button">${tr('btn_menu')}</button></div></div>`;
  showScreen('results'); r.scrollTop = 0; Aud.mood('menu');
  $('#rGo').onclick = () => gp ? qsStart(tIdx, { stage: 'quali' }, 'gp') : launchMode(tt ? 'tt' : 'free');
  $('#rMenu').onclick = renderMain;
}
function lessonResults() {
  const r = $('#results'); const id = session.lesson;
  r.innerHTML = `<div class="res"><h1>${tut.done ? tr('tut_done_t') : tr('ls_' + id)}</h1><p class="sub">${tr('ls_' + id + '_d')}</p>
    <div class="btns"><button class="btn pri" id="rGo" type="button">${tr('ls_repeat')}</button><button class="btn" id="rMenu" type="button">${tr('tut_back')}</button></div></div>`;
  showScreen('results'); Aud.mood('menu');
  $('#rGo').onclick = () => startLesson(id); $('#rMenu').onclick = renderTutIntro;
}

// ---- Renneinstellungen (alle Regeln) ---------------------------------------------------------------------------
const OPT_ROWS = [
  ['diff', 'lbl_diff', () => [0, 1, 2, 3, 4].map(i => [i, tr('diff_' + i)]), v => state.diff = +v, () => state.diff],
  ['aiAgg', 'ro_agg', () => [0, 1, 2, 3, 4].map(i => [i, tr('agg_' + i)]), v => OPT.aiAgg = +v, () => OPT.aiAgg],
  ['aiPace', 'ro_pace', () => [90, 95, 100, 103, 106].map(v => [v, v + ' %']), v => OPT.aiPace = +v, () => OPT.aiPace],
  ['dmg', 'ro_dmg', () => [0, 1, 2].map(i => [i, tr('lvl_' + i)]), v => OPT.dmg = +v, () => OPT.dmg],
  ['fw', 'ro_fw', () => [[0, tr('lvl_off')], [1, tr('lvl_on')]], v => OPT.fw = +v, () => OPT.fw],
  ['tdmg', 'ro_tdmg', () => [[0, tr('lvl_off')], [1, tr('lvl_on')]], v => OPT.tdmg = +v, () => OPT.tdmg],
  ['pen', 'ro_pen', () => [0, 1, 2].map(i => [i, tr('lvl_' + i)]), v => OPT.pen = +v, () => OPT.pen],
  ['lim', 'ro_lim', () => [0, 1, 2].map(i => [i, tr('lim_' + i)]), v => OPT.lim = +v, () => OPT.lim],
  ['sc', 'ro_sc', () => [0, 1, 2].map(i => [i, tr('lvl_' + i)]), v => OPT.sc = +v, () => OPT.sc],
  ['vsc', 'ro_vsc', () => [[0, tr('lvl_off')], [1, tr('lvl_on')]], v => OPT.vsc = +v, () => OPT.vsc],
  ['len', 'ro_len', () => LEN_OPTS.map(v => [v, v[0] === 'p' ? v.slice(1) + ' %' : v + ' ' + tr('lbl_laps')]), v => state.len = v, () => String(state.len)],
  ['weather', 'lbl_weather', () => ['dry', 'dynamic', 'random'].map(v => [v, tr('wx_m_' + v)]), v => state.weather = v, () => state.weather],
  ['wear', 'ro_wear', () => [0, 1, 2].map(i => [i, tr('lvl_' + i)]), v => OPT.wear = +v, () => OPT.wear],
  ['fuel', 'ro_fuel', () => [0, 1, 2].map(i => [i, tr('lvl_' + i)]), v => OPT.fuel = +v, () => OPT.fuel],
  ['events', 'lbl_events', () => [0, 1, 2].map(i => [i, tr('ev_' + i)]), v => state.events = +v, () => state.events],
];
function openRaceOptions(onClose) {
  const ov = $('#audSet'); ov.hidden = false;
  ov.innerHTML = `<div class="audbox wide ro" role="dialog" aria-label="${tr('ro_title')}"><h2>${tr('ro_title')}</h2><div class="rogrid">
    ${OPT_ROWS.map(([k, lbl, opts, , get]) => `<label for="ro_${k}">${tr(lbl)}<select id="ro_${k}">${opts().map(([v, t]) => `<option value="${v}"${String(get()) === String(v) ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`).join('')}</div>
    <p class="mute">${tr('ro_hint')}</p>
    <div class="btns"><button class="btn" id="roReset" type="button">${tr('ro_reset')}</button><button class="btn pri" id="roClose" type="button">${tr('aud_close')}</button></div></div>`;
  OPT_ROWS.forEach(([k, , , set]) => { $('#ro_' + k).onchange = e => { set(e.target.value); saveOpts(); }; });
  $('#roReset').onclick = () => { Object.assign(OPT, OPT_DEF); state.len = '3'; state.diff = 2; state.weather = 'random'; state.events = 1; saveOpts(); openRaceOptions(onClose); };
  $('#roClose').onclick = () => { ov.hidden = true; if (onClose) onClose(); };
  $('#roClose').focus();
}
