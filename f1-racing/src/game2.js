// ---- Fahrzeug-Setup, Funk-Abfrage, Pausenmenü, Grafik-Einstellungen ------------------------------
function applySetupWing(c) {
  const fw = SETUP.fw || 0, rw = SETUP.rw || 0, w = SETUP.wing || 0;
  if (c._wg !== undefined) { c.G0 /= c._wg; c.vmax /= c._wv; }
  c._wg = 1 + 0.012 * w + 0.006 * fw + 0.009 * rw; c._wv = 1 - 0.006 * w - 0.0025 * fw - 0.0055 * rw;
  c.G0 *= c._wg; c.vmax *= c._wv; c.setFW = fw; c.setRW = rw;
}
function saveSetup() { store.set('setup', JSON.stringify(SETUP)); }
function loadSetup() { try { Object.assign(SETUP, JSON.parse(store.get('setup', '{}'))); } catch (e) { /* Standard */ } if (SETUP.wing) { SETUP.fw = SETUP.fw || SETUP.wing; SETUP.rw = SETUP.rw || SETUP.wing; SETUP.wing = 0; } }
function toggleOvt() {
  const p = player; if (!p || p.pit || p.finished) return;
  wheelPress('ovt');
  if (!p.ovt && p.ers < 0.05) { toast(tr('t_ers_empty'), 'warn'); return; }
  p.ovt = !p.ovt; toast(tr(p.ovt ? 't_ovt_on' : 't_ovt_off'), p.ovt ? 'go' : 'warn'); tut.event('ovt');
}
function adjSetup(k, d) {
  const p = player; if (!p) return;
  p[k] = clamp(Math.round((p[k] + d * 0.1) * 10) / 10, -1, 1); SETUP[k] = p[k]; saveSetup();
  wheelPress(k === 'bias' ? (d > 0 ? 'bbp' : 'bbm') : (d > 0 ? 'difp' : 'difm'));
  toast(k === 'bias' ? tr('t_bb', { v: (56 + p.bias * 4).toFixed(1) }) : tr('t_diff', { v: Math.round(50 + p.diff * 30) }), 'warn');
  tut.event(k);
}
// Renningenieur: aktueller Stand per Knopfdruck (TALK)
function radioTalk() {
  const p = player; if (!p || session.type === 'demo') return;
  wheelPress('talk');
  if (session.type !== 'race') { radioSay('r_talk_free', { w: Math.round(p.wear * 100), t: tr('tyre_' + p.tyre) }, 2); return; }
  const rk = ranking(), i = rk.indexOf(p), a = i > 0 ? rk[i - 1] : null, b = i < rk.length - 1 ? rk[i + 1] : null;
  radioSay('r_talk', { p: i + 1, a: a ? ((a.prog - p.prog) / 420).toFixed(1) : '–', b: b ? ((p.prog - b.prog) / 420).toFixed(1) : '–', w: Math.round(p.wear * 100), f: p.fuel.toFixed(0) }, 2);
}

// ---- Pausenmenü ---------------------------------------------------------------------------------------------
let pmTab = 'info', pmSub = 'audio', pmTimer = 0, pmBind = null;
function pmGap(c, lead) { if (c.dnf) return 'DNF'; if (c === lead) return '–'; const d = lead.prog - c.prog; return d > trk.L * 0.98 ? '+' + Math.floor(d / trk.L) + ' ' + tr('hud_lap') : '+' + (d / 420).toFixed(1); }
function pmInfoHtml() {
  const rk = ranking(), lead = rk[0], p = player, pos = rk.indexOf(p) + 1;
  const card = (k, v, sub) => `<div class="pmc"><small>${tr(k)}</small><b>${v}</b>${sub ? `<em>${sub}</em>` : ''}</div>`;
  const dmg = p.punct ? tr('w_punct') : p.dmgFW > 0.05 ? tr('w_wing') + ' ' + Math.round(p.dmgFW * 100) + '%' : tr('pm_ok');
  const lapNo = Math.min(session.laps, Math.max(1, Math.floor(Math.max(0, p.prog) / trk.L) + 1));
  const cards = card('pm_pos', session.type === 'race' ? 'P' + pos + ' / ' + cars.length : '–') + card('lbl_laps', session.laps > 50 ? lapNo : lapNo + ' / ' + session.laps) +
    card('hud_best', fmtLap(p.bestLap), tr('hud_last') + ' ' + fmtLap(p.lastLap)) +
    card('pm_tyres', `<i class="dot" style="background:${COMP[p.tyre].col}"></i> ${tr('tyre_' + p.tyre)}`, tr('pm_wear') + ' ' + Math.round(p.wear * 100) + '%') +
    card('pm_dmg', dmg) + card('hud_fuel', OPT.fuel ? p.fuel.toFixed(1) + ' kg' : '–') +
    card('hud_pen', p.penalty ? '+' + p.penalty + ' s' : '0', PEN.log.length ? PEN.log[PEN.log.length - 1].txt : '') +
    card('pm_weather', session.type === 'race' ? tr(wxLabel()) + ' · ' + Math.round(WX.temp - 8 * WX.wet) + '°C' : '–', tr('pm_wind') + ' ' + Math.round(WX.wind.spd) + ' m/s');
  let rows = '';
  if (session.type === 'race' || session.duel != null) rows = rk.map((c, i) => {
    const dm = c.punct ? '⚠' : c.dmgFW > 0.05 ? Math.round(c.dmgFW * 100) + '%' : '';
    const iv = i === 0 ? '' : c.dnf ? '' : '+' + ((rk[i - 1].prog - c.prog) / 420).toFixed(1);
    return `<tr class="${c === p ? 'me' : ''}" style="--tc:${c.ui}"><td class="tc"><i></i></td><td>${i + 1}</td><td>${c.tla}</td><td>${c.team.short}</td><td>${pmGap(c, lead)}</td><td>${iv}</td><td><i class="dot" style="background:${COMP[c.tyre].col}"></i>${Math.round(c.wear * 100)}%</td><td>${dm}</td><td>${fmtLap(c.lastLap)}</td><td>${fmtLap(c.bestLap)}</td></tr>`;
  }).join('');
  else rows = (p.lapTimes || []).map((t, i) => `<tr><td></td><td>${i + 1}</td><td colspan="2"></td><td></td><td></td><td></td><td></td><td>${fmtLap(t)}</td><td>${t === p.bestLap ? '★' : ''}</td></tr>`).join('');
  return `<h3>${tr('pm_info')}</h3><div class="pmcards">${cards}</div>
    <div class="tblwrap pmtbl"><table class="tbl"><thead><tr><th></th><th>${tr('res_pos')}</th><th>${tr('res_driver')}</th><th>${tr('res_team')}</th><th>${tr('hud_gap')}</th><th>${tr('pm_int')}</th><th>${tr('pm_tyres')}</th><th>${tr('pm_dmg')}</th><th>${tr('hud_last')}</th><th>${tr('hud_best')}</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
function pmCarHtml() {
  const p = player, row = (id, k, min, max, v, fmt) => `<div class="arow"><label for="${id}">${tr(k)}</label><input type="range" id="${id}" min="${min}" max="${max}" value="${v}"><output id="o_${id}">${fmt(v)}</output></div>`;
  return `<h3>${tr('pm_car')}</h3><p class="mute">${tr('pm_car_d')}</p>
    ${row('sBias', 'set_bias', -10, 10, Math.round(p.bias * 10), v => (56 + v * 0.4).toFixed(1) + ' %')}
    ${row('sDiff', 'set_diff', -10, 10, Math.round(p.diff * 10), v => Math.round(50 + v * 3) + ' %')}
    ${row('sFW', 'cs_fw', -5, 5, SETUP.fw || 0, v => (v > 0 ? '+' : '') + v)}
    ${row('sRW', 'cs_rw', -5, 5, SETUP.rw || 0, v => (v > 0 ? '+' : '') + v)}
    <p class="mute">${tr('set_wing_d')}</p>`;
}
function pmSettingsHtml() {
  const tabs = ['audio', 'gfx', 'keys', 'design'].map(k => `<button class="pill${pmSub === k ? ' on' : ''}" data-s="${k}" type="button">${tr('pm_s_' + k)}</button>`).join('');
  let body = '';
  if (pmSub === 'audio') body = audioRowsHtml() + `<label class="chk" for="pmVoice"><input type="checkbox" id="pmVoice"${state.voice ? ' checked' : ''}> ${tr('opt_voice')}</label> <label class="chk" for="pmComm"><input type="checkbox" id="pmComm"${state.comm ? ' checked' : ''}> ${tr('lbl_comm')}</label>`;
  else if (pmSub === 'gfx') body = gfxHtml();
  else if (pmSub === 'design') body = designHtml();
  else body = keysHtml();
  return `<h3>${tr('pm_settings')}</h3><div class="shoptabs">${tabs}</div><div class="pmset">${body}</div>`;
}
function renderPause(tab) {
  if (tab) pmTab = tab; pmBind = null; rebindHook = null;
  const ov = $('#pauseOv'), s = session;
  const canReplay = s.type === 'race' && REP.frames.length > 25;
  const nav = (t, k) => `<button class="pmb${pmTab === t ? ' on' : ''}" data-t="${t}" type="button">${tr(k)}</button>`;
  ov.innerHTML = `<div class="pmbox"><aside class="pmnav"><h2>${tr('pause')}</h2><small>${trk.def.country} · ${session.type === 'race' ? tr('hud_race') : tr('hud_' + (s.type === 'quali' ? 'quali' : 'practice'))}</small>
    <button class="pmb pri" data-a="resume" type="button">${tr('btn_resume')}</button>
    ${nav('info', 'pm_info')}${nav('car', 'pm_car')}
    <button class="pmb" data-a="replay" type="button"${canReplay ? '' : ' disabled'}>${tr('pm_replay')}</button>
    ${nav('settings', 'pm_settings')}
    ${s.type === 'quali' || (s.type === 'practice' && !s.lesson) ? `<button class="pmb" data-a="end" type="button">${tr('btn_end_session')}</button>` : ''}
    <button class="pmb" data-a="restart" type="button">${tr('btn_restart')}</button>
    <button class="pmb" data-a="admin" type="button">🛡 Admin</button>
    <button class="pmb" data-a="quit" type="button">${tr('btn_menu')}</button></aside>
    <section class="pmmain" id="pmMain"></section></div>`;
  pmContent();
  ov.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { pmTab = b.dataset.t; renderPause(); });
  ov.querySelectorAll('[data-a]').forEach(b => b.onclick = () => pmAction(b.dataset.a));
}
function pmContent() {
  const m = $('#pmMain'); if (!m) return;
  if (pmTab === 'info') m.innerHTML = pmInfoHtml();
  else if (pmTab === 'car') {
    m.innerHTML = pmCarHtml();
    const bind = (id, k, f) => { $('#' + id).oninput = e => { const v = +e.target.value; $('#o_' + id).textContent = id === 'sBias' ? (56 + v * 0.4).toFixed(1) + ' %' : id === 'sDiff' ? Math.round(50 + v * 3) + ' %' : (v > 0 ? '+' : '') + v; f(v); saveSetup(); }; };
    bind('sBias', 'bias', v => { player.bias = SETUP.bias = v / 10; }); bind('sDiff', 'diff', v => { player.diff = SETUP.diff = v / 10; }); bind('sFW', 'fw', v => { SETUP.fw = v; applySetupWing(player); }); bind('sRW', 'rw', v => { SETUP.rw = v; applySetupWing(player); });
  } else {
    m.innerHTML = pmSettingsHtml();
    m.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { pmSub = b.dataset.s; pmContent(); });
    if (pmSub === 'audio') bindAudioRows(m);
    else if (pmSub === 'gfx') bindGfx(m);
    else if (pmSub === 'design') bindDesign(m, pmContent);
    else bindKeys(m);
    const v = $('#pmVoice'); if (v) { v.onchange = e => { state.voice = e.target.checked; store.set('voice', state.voice ? '1' : '0'); }; $('#pmComm').onchange = e => { state.comm = e.target.checked; store.set('comm', state.comm ? '1' : '0'); }; }
  }
}
function pmAction(a) {
  const s = session;
  if (a === 'resume') pause(false);
  else if (a === 'admin') { openAdminGate(); }
  else if (a === 'replay') { pause(false); replayStart(); }
  else if (a === 'restart') { $('#pauseOv').hidden = true; if (s.lesson) startLesson(s.lesson); else startSession(Object.assign({}, s.opts, { wxFixed: s.wxMode })); }
  else if (a === 'end') { pause(false); player.finished = true; player.finishT = raceT; }
  else if (a === 'quit') { $('#pauseOv').hidden = true; leaveSession(); }
}
function leaveSession() { if (session.lesson) renderTutIntro(); else if (session.career) showHub(); else if (session.gp) gpBack(); else quitToMain(); }

// Audio-Regler (auch im Hauptmenü genutzt)
const AUD_ROWS = ['master', 'menu', 'race', 'engine', 'radio', 'amb', 'sfx', 'comm'];
function audioRowsHtml() {
  return `<label class="chk big" for="audMute"><input type="checkbox" id="audMute"${Aud.muted ? ' checked' : ''}> ${tr('aud_mute')}</label>` +
    AUD_ROWS.map(k => `<div class="arow"><label for="a_${k}">${tr('aud_' + k)}</label><input type="range" id="a_${k}" min="0" max="100" value="${Math.round(Aud.vol[k] * 100)}"><output id="o_${k}">${Math.round(Aud.vol[k] * 100)}</output></div>`).join('');
}
function bindAudioRows(root) {
  AUD_ROWS.forEach(k => { const e = root.querySelector('#a_' + k); e.oninput = ev => { Aud.init(); Aud.setVol(k, ev.target.value / 100); root.querySelector('#o_' + k).textContent = ev.target.value; }; });
  root.querySelector('#audMute').onchange = e => { Aud.init(); Aud.setMuted(e.target.checked); };
}
// Grafik
function gfxHtml() {
  return `<div class="arow"><label for="gScale">${tr('gfx_scale')}</label><input type="range" id="gScale" min="50" max="100" step="5" value="${OPT.scale}"><output id="o_gScale">${OPT.scale}%</output></div>
    <label class="chk" for="gShadow"><input type="checkbox" id="gShadow"${OPT.shadow ? ' checked' : ''}> ${tr('gfx_shadow')}</label>
    <label class="chk" for="gFps"><input type="checkbox" id="gFps"${OPT.fps ? ' checked' : ''}> ${tr('gfx_fps')}</label>
    <div class="arow"><label for="gMenu3d">${tr('gfx_menu3d')}</label><select id="gMenu3d"><option value="0">${tr('gar_off')}</option><option value="1">${tr('gar_on')}</option></select><output></output></div>
    <div class="arow"><label for="gCrowd">${tr('gfx_crowd')}</label><select id="gCrowd"><option value="0">${tr('lvl_low')}</option><option value="1">${tr('lvl_mid')}</option><option value="2">${tr('lvl_high')}</option></select><output></output></div>
    <p class="mute">${tr('gfx_note')}</p>`;
}
function bindGfx(root) {
  $('#gScale', root).oninput = e => { OPT.scale = +e.target.value; $('#o_gScale', root).textContent = OPT.scale + '%'; saveOpts(); resize(); };
  $('#gShadow', root).onchange = e => { OPT.shadow = e.target.checked ? 1 : 0; saveOpts(); applyGfx(); };
  $('#gFps', root).onchange = e => { OPT.fps = e.target.checked ? 1 : 0; saveOpts(); };
  const m3 = $('#gMenu3d', root); m3.value = OPT.menu3d; m3.onchange = e => { OPT.menu3d = +e.target.value; saveOpts(); };
  const c = $('#gCrowd', root); c.value = OPT.crowd; c.onchange = e => { OPT.crowd = +e.target.value; saveOpts(); };
}
// Steuerung
function keysHtml() {
  return `<div class="keytbl">${KB_ORDER.map(a => `<div class="kt"><span>${tr('act_' + a)}</span><button class="pill kslot" data-a="${a}" data-i="0" type="button">${keyName(KB[a][0])}</button><button class="pill kslot" data-a="${a}" data-i="1" type="button">${keyName(KB[a][1])}</button></div>`).join('')}</div>
    <div class="btns"><button class="btn" id="kReset" type="button">${tr('keys_reset')}</button></div><p class="mute">${tr('keys_note')}</p>`;
}
function bindKeys(root) {
  root.querySelectorAll('.kslot').forEach(b => b.onclick = () => {
    root.querySelectorAll('.kslot').forEach(x => x.classList.remove('wait')); b.classList.add('wait'); b.textContent = tr('keys_press');
    rebindHook = e => { if (e.code === 'Escape' && KB[b.dataset.a][+b.dataset.i] !== 'Escape') { rebindHook = null; pmContent(); return true; } setKey(b.dataset.a, +b.dataset.i, e.code); rebindHook = null; pmContent(); return true; };
  });
  $('#kReset', root).onclick = () => { resetKB(); pmContent(); };
}
// Hauptmenü-Variante der Steuerungs- und Grafik-Einstellungen
function openSettingsMenu(sub) {
  pmSub = sub || 'audio';
  const ov = $('#audSet'); ov.hidden = false;
  const draw = () => {
    const tabs = ['audio', 'gfx', 'keys', 'design'].map(k => `<button class="pill${pmSub === k ? ' on' : ''}" data-s="${k}" type="button">${tr('pm_s_' + k)}</button>`).join('');
    ov.innerHTML = `<div class="audbox wide" role="dialog"><h2>${tr('m_settings')}</h2><div class="shoptabs">${tabs}</div><div class="pmset">${pmSub === 'audio' ? audioRowsHtml() + `<div class="btns"><button class="btn" id="audTest" type="button">${tr('aud_test')}</button></div>` : pmSub === 'gfx' ? gfxHtml() : pmSub === 'design' ? designHtml() : keysHtml()}</div>
      <div class="btns"><button class="btn pri" id="audClose" type="button">${tr('aud_close')}</button></div></div>`;
    ov.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { pmSub = b.dataset.s; rebindHook = null; draw(); });
    if (pmSub === 'audio') { bindAudioRows(ov); $('#audTest').onclick = () => { Aud.init(); Aud.radio(true); setTimeout(() => Aud.radio(false), 700); speak(tr('r_box', { t: tr('tyre_M') })); }; }
    else if (pmSub === 'gfx') bindGfx(ov); else if (pmSub === 'design') bindDesign(ov, draw); else bindKeysMenu(ov, draw);
    $('#audClose').onclick = () => { ov.hidden = true; rebindHook = null; };
  };
  draw();
}
function bindKeysMenu(root, redraw) {
  root.querySelectorAll('.kslot').forEach(b => b.onclick = () => {
    b.classList.add('wait'); b.textContent = tr('keys_press');
    rebindHook = e => { if (e.code !== 'Escape') setKey(b.dataset.a, +b.dataset.i, e.code); rebindHook = null; redraw(); return true; };
  });
  $('#kReset', root).onclick = () => { resetKB(); redraw(); };
}
// Pause: periodische Aktualisierung der Übersicht
function pmTick(dt) { if (flow !== 'paused' || pmTab !== 'info') return; pmTimer += dt; if (pmTimer > 1) { pmTimer = 0; const m = $('#pmMain'); if (m) { const sc = m.scrollTop; m.innerHTML = pmInfoHtml(); m.scrollTop = sc; } } }

