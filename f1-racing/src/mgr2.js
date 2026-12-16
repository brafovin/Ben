// ---- Manager-Modus: Anbindung an Simulation, 3D-Rennen, Teamfunk, sichtbare Teile, Registrierung ---------------------------------------------------
// Alles ueber Wrapper (Muster arena.js). Bestehende Dateien bleiben unveraendert.
const MGRX2 = { timers: [], live: null };
const mgrIn3D = () => !!(typeof session !== 'undefined' && session && session._mgr);
function mgrOvEl() { return typeof document !== 'undefined' ? document.getElementById('mgrOv') : null; }
function mgrHideUI() { const o = mgrOvEl(); if (o) o.hidden = true; }
// Zurueck zum Manager (ohne die Original-Daten zurueckzuschreiben)
function mgrBackToUI() {
  MGRX.flow = 0; MGRX.keep = 1; try { if (typeof flow !== 'undefined') flow = 'none'; if (typeof Aud !== 'undefined') Aud.stop(); renderMain(); } finally { MGRX.keep = 0; }
  try { mgrApplyToSim(); } catch (e) { /* */ } if (typeof mgrOpen === 'function') mgrOpen('wk');
}
// ---- Zugriff auf Auto/Fahrer-ID im Rennen ---------------------------------------------------------------------------------------------------------
const mgrLiveActive = () => !!(mgrIn3D() && session.type === 'race' && player && typeof flow !== 'undefined' && (flow === 'run' || flow === 'countdown' || flow === 'paused'));
const mgrCarDid = c => (MGRX.slotMap || {})[c.id];
function mgrGridIds(dids) { const inv = {}; const sm = MGRX.slotMap || {}; Object.keys(sm).forEach(k => { inv[sm[k]] = +k; }); return dids.map(d => inv[d]).filter(x => x != null); }
// ---- Rennstart -------------------------------------------------------------------------------------------------------------------------------------
function mgrStartRace(opts) {
  opts = opts || {}; const M = mgr(); if (!M) return mgrFail(mgrMZ('Keine Karriere', 'No career')); if (M.phase !== 'season' || M.round >= mgrN()) return mgrFail(mgrMZ('Keine weiteren Rennen in dieser Saison.', 'No more races this season.'));
  if (typeof startSession !== 'function') return mgrFail('no sim'); mgrEnter(); const W = mgrWeekendRaw();
  if (!W.quali || !W.quali.done) mgrDoQuali(W.quali && W.quali.plan); mgrApplyToSim(W.ti);
  const ids = mgrGridIds(W.quali.grid); if (ids.length !== 22) return mgrFail('grid'); if (typeof W.fpDone === 'boolean' && !W.fpDone && !opts.skipFP) { /* Setup bleibt Standard */ }
  W.stage = 'race'; MGRX.flow = 1; mgrHideUI(); mgrSave();
  startSession({ type: 'race', trackIdx: W.ti, laps: opts.laps || (M.cfg && M.cfg.laps) || 5, weather: opts.weather || (W.wx === 'rain' ? 'rain' : 'dry'), grid: ids, mode: 'mgr', _ps: true });
  return { ok: true };
}
function mgrStartPractice() {
  const M = mgr(); if (typeof startSession !== 'function') return mgrFail('no sim'); mgrEnter(); const W = mgrWeekendRaw(); mgrApplyToSim(W.ti); MGRX.flow = 1; mgrHideUI();
  startSession({ type: 'practice', trackIdx: W.ti, laps: 99, free: true, mode: 'free', weather: W.wx === 'rain' ? 'rain' : 'dry', _ps: true }); return { ok: true, started: true };
}
function mgrStartQuali() {
  const M = mgr(); if (typeof startSession !== 'function') return mgrFail('no sim'); mgrEnter(); const W = mgrWeekendRaw(); mgrApplyToSim(W.ti); MGRX.flow = 1; mgrHideUI(); W.stage = 'quali';
  startSession({ type: 'quali', trackIdx: W.ti, laps: 3, mode: 'mgr', _ps: true }); return { ok: true, started: true };
}
// ---- Wrapper: startSession ---------------------------------------------------------------------------------------------------------------------------
(function () {
  const ss = startSession;
  startSession = function (o) {
    if (!MGRX.flow || !MGRX.on || !mgr() || !o || o.type === 'demo') return ss(o);
    const M = mgr(), W = mgrWeekendRaw(); o = Object.assign({}, o, { _ps: true, career: false, mgr: true });
    mgrApplyToSim(o.trackIdx);
    if (o.type === 'race') { if (!o.laps) o.laps = (M.cfg && M.cfg.laps) || 5; if (!o.weather) o.weather = W.wx === 'rain' ? 'rain' : 'dry'; if (!o.grid && W.quali && W.quali.done) o.grid = mgrGridIds(W.quali.grid); }
    let kitWas = null; try { if (typeof kitGet === 'function') { const k = kitGet(); kitWas = k.on; k.on = 0; } } catch (e) { /* */ }
    try { ss(o); } finally { try { if (kitWas != null) kitGet().on = kitWas; } catch (e) { /* */ } }
    try { if (typeof session !== 'undefined' && session && session.opts === o) mgrAfterStart(o); } catch (e) { console.error('[mgr] start', e); }
  };
  if (typeof histAdd === 'function') {
    const ha = histAdd; histAdd = function (rk, fl, myPos) {
      ha(rk, fl, myPos);
      try {
        if (mgrIn3D() && session.type === 'race' && !session._mgrDone && mgr()) {
          session._mgrDone = 1; const M = mgr(), W = mgrWeekendRaw(); if (M.round >= mgrN()) return; const wet = session.rainSeen || (typeof WX !== 'undefined' && WX.mode && WX.mode !== 'dry'); W.wx = wet ? 'rain' : 'dry';
          MGRX.lastDid = fl ? mgrCarDid(fl) : null; const r = mgrRaceDone(rk, { source: '3d', fl: MGRX.lastDid, wx: W.wx }); MGRX.lastRes = r;
        }
      } catch (e) { console.error('[mgr] race done', e); }
    };
  }
  if (typeof showSessionResults === 'function') {
    const sr = showSessionResults; showSessionResults = function () {
      const mg = mgrIn3D(); if (mg && session.type === 'practice') mgrAfterSession();
      sr(); if (!mg) return;
      try { mgrPatchResults(); } catch (e) { console.error('[mgr] results', e); }
    };
  }
  const ls = leaveSession; leaveSession = function () { if (mgrIn3D()) { mgrAfterSession(); if (typeof flow !== 'undefined') flow = 'none'; try { if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); const p = document.getElementById('pauseOv'); if (p) p.hidden = true; } catch (e) { /* */ } return mgrBackToUI(); } return ls(); };
  const rm = renderMain; renderMain = function () { if (MGRX.on && !MGRX.keep && MGRX.snap && !MGRX.holdUI) { try { mgrExit(); } catch (e) { /* */ } } MGRX.flow = MGRX.keep ? MGRX.flow : 0; return rm(); };
})();
function mgrAfterSession() {
  const M = mgr(); if (!M || !session || session._mgrAfter) return; session._mgrAfter = 1;
  if (session.type === 'practice' && player && typeof trk !== 'undefined') { const laps = Math.max(0, Math.floor(player.prog / trk.L)), W = mgrWeekendRaw(); const g = Math.min(26, laps * 5); W.setupQ = mgrCl(W.setupQ + 12 + g + 3 * (mgrTeam().fac.sim - 1), 0, 100); W.fpDone = true; W.stage = 'setup'; W.tyreKnow = mgrCl(30 + laps * 8, 0, 100); mgrSave(); }
}
function mgrPatchResults() {
  const r = document.getElementById('results'); if (!r) return; const M = mgr(); const btns = r.querySelector('.btns'); if (!btns) return;
  if (session.type === 'race') {
    ['rAgain', 'rNext'].forEach(id => { const b = r.querySelector('#' + id); if (b) b.remove(); });
    const L = M.last, my = L ? L.rows.filter(x => x.tid === M.me) : [], T = M.teams[M.me], pts = my.reduce((a, x) => a + (x.pts || 0), 0);
    const box = el('div', 'reward', `<h3>📊 ${mgrMZ('Manager', 'Manager')} · ${T.short}</h3><div><span>${mgrMZ('Punkte für das Team', 'Team points')}</span><b>+${pts}</b></div><div><span>${mgrMZ('Preisgeld', 'Prize money')}</span><b>${mgrMoney(L ? L.prize : 0)}</b></div><div><span>${mgrMZ('Kasse', 'Cash')}</span><b>${mgrMoney(T.cash)}</b></div><div><span>${mgrMZ('Vertrauen des Vorstands', 'Board trust')}</span><b>${Math.round(M.board.trust)}</b></div>`);
    const wrap = r.querySelector('.res'); if (wrap) wrap.insertBefore(box, btns);
  }
  const mb = r.querySelector('#rMenu') || btns.appendChild(el('button', 'btn', '')); mb.id = 'rMenu'; mb.className = 'btn pri'; mb.type = 'button'; mb.textContent = '📊 ' + mgrMZ('Zurück zum Manager', 'Back to manager'); mb.onclick = () => mgrBackToUI();
}
// ---- Nach dem Start: Zuordnung, Teilemarker, Orders, Funk -----------------------------------------------------------------------------------
function mgrAfterStart(o) {
  const M = mgr(), W = mgrWeekendRaw(); session._mgr = 1; MGRX2.timers = []; MGRX2.live = { used: 0 };
  cars.forEach(c => { c.mgrDid = mgrCarDid(c); c._wf = 1; c._gf = 1; });
  // Teamkollege nach Stallorder
  const mate = cars.find(c => c !== player && c.team === player.team), ord = W.orders;
  if (mate && ord && mate.ai) { const meIdx = M.teams[M.me].drivers.indexOf(player.mgrDid), fav = ord.kind === 'fav0' ? 0 : ord.kind === 'fav1' ? 1 : -1; if (fav === meIdx) { mate.ai.skill *= 0.985; mate.ai.agg *= 0.5; } else if (fav >= 0) mate.ai.skill *= 1.008; else if (ord.kind === 'hold') mate.ai.agg *= 0.4; }
  // Briefing: aggressiv/konservativ wirkt auf die eigenen Fahrer (KI-Teamkollege)
  cars.forEach(c => { if (c.team === player.team && c !== player && c.ai) { const b = W.brief[c.mgrDid]; if (b === 'att') { c.ai.skill *= 1.006; c.ai.agg = Math.min(1, c.ai.agg * 1.3); } else if (b === 'con') { c.ai.skill *= 0.996; c.ai.agg *= 0.7; } } });
  // Neue Teile: Toast + Funk
  const T = M.teams[M.me], fresh = T.parts.filter(p => !p.shown && p.ok);
  if (fresh.length && typeof toast === 'function') { const p = fresh[fresh.length - 1]; try { toast('🔧 ' + mgrMZ('Update: ', 'Upgrade: ') + p.name, 'go', '+' + p.gain.toFixed(1) + ' ' + mgrAreaName(p.area)); } catch (e) { /* */ } }
  T.parts.forEach(p => { p.shown = 1; });
  if (typeof radioQ !== 'undefined' && session.type === 'race') mgrRadio(mgrMZ('Teamfunk: Setup-Qualität ' + Math.round(W.setupQ) + ' von 100. ' + (W.setupQ > 70 ? 'Das Auto fühlt sich gut an.' : W.setupQ > 45 ? 'Wir haben noch etwas Potenzial.' : 'Das Setup ist nicht ideal – fahr vorsichtig.'), 'Team radio: setup quality ' + Math.round(W.setupQ) + ' out of 100. ' + (W.setupQ > 70 ? 'The car feels good.' : W.setupQ > 45 ? 'There is still some potential.' : 'The setup is not ideal – careful out there.')), 1);
}
function mgrRadio(text, prio) {
  try { if (typeof radioQ === 'undefined') return; if ((prio || 1) >= 2) radioQ.length = 0; radioQ.push({ text, prio: prio || 1 }); const W = mgr().weekend; if (W) { W.radioLog = W.radioLog || []; W.radioLog.push({ t: Math.round(typeof raceT !== 'undefined' ? raceT : 0), txt: text }); if (W.radioLog.length > 30) W.radioLog.shift(); } } catch (e) { /* */ }
}
function mgrTemp(c, key, f, dur, obj) { const o = obj || c.ai; if (!o || o[key] == null) return; o[key] *= f; MGRX2.timers.push({ o, key, f, until: raceT + dur }); }
function mgrLiveOrder(kind) {
  if (!mgrIn3D() || !player || typeof cars === 'undefined') return mgrFail(mgrMZ('Nur im laufenden Manager-Rennen möglich.', 'Only possible during a running manager race.'));
  const M = mgr(), mate = cars.find(c => c !== player && c.team === player.team && !c.dnf); if (!mate) return mgrFail(mgrMZ('Kein Teamkollege im Rennen.', 'No team-mate in the race.'));
  const md = M.drivers[mate.mgrDid], sx = md ? md.pers.ego : 50; let msg = '';
  if (kind === 'swap') {
    if (mate.prog <= player.prog) return mgrFail(mgrMZ('Dein Teamkollege liegt schon hinter dir.', 'Your team-mate is already behind you.'));
    mgrTemp(mate, 'skill', 0.9, 30); msg = mgrMZ('Teamfunk an ' + mate.drv.last + ': „Lass ' + player.drv.last + ' bitte vorbei.“', 'Radio to ' + mate.drv.last + ': "Let ' + player.drv.last + ' through, please."'); if (md) md.morale = mgrCl(md.morale - 2 - sx / 50, 0, 100);
  } else if (kind === 'hold') { mgrTemp(mate, 'agg', 0.35, 90); mgrTemp(mate, 'skill', 0.985, 90); msg = mgrMZ(mate.drv.last + ', Position halten und keine Zweikämpfe riskieren.', mate.drv.last + ', hold position and avoid risky fights.'); }
  else if (kind === 'push') { mgrTemp(mate, 'skill', 1.012, 45); mgrTemp(mate, 'wearK', 1.25, 45, mate); msg = mgrMZ(mate.drv.last + ', Attacke! Gib alles, die Reifen sind egal.', mate.drv.last + ', attack! Give everything, forget the tyres.'); }
  else if (kind === 'save') { mgrTemp(mate, 'skill', 0.985, 60); mgrTemp(mate, 'wearK', 0.8, 60, mate); msg = mgrMZ(mate.drv.last + ', Reifen schonen und Tempo kontrollieren.', mate.drv.last + ', look after the tyres and control the pace.'); }
  else if (kind === 'pit') { if (mate.pit) return mgrFail(mgrMZ('Teamkollege ist bereits in der Box.', 'Team-mate is already pitting.')); mate.pitReq = true; mate.ai.pitAt = -1; msg = mgrMZ(mate.drv.last + ', Box, Box – Reifenwechsel.', mate.drv.last + ', box, box – tyre change.'); }
  else return mgrFail(mgrMZ('Unbekannter Befehl', 'Unknown order'));
  MGRX2.live.used++; mgrRadio(msg, 2); return { ok: true, msg };
}
// ---- Laufende Effekte (Regen-Fähigkeit, Timer) ----------------------------------------------------------------------------------------------------
setInterval(() => {
  try {
    if (!mgrIn3D() || !cars || typeof WX === 'undefined' || (typeof flow !== 'undefined' && flow === 'paused')) return; const M = mgr(); if (!M) return;
    const wet = WX.wet || 0;
    cars.forEach(c => {
      const d = c.mgrDid && M.drivers[c.mgrDid]; if (!d) return; const wf = 1 + (d.attr.wet - 60) / 40 * 0.014 * wet, gf = 1 + (d.attr.wet - 60) / 40 * 0.02 * wet;
      if (c.ai && c !== player && wf !== c._wf) { c.ai.skill *= wf / (c._wf || 1); c._wf = wf; } if (gf !== c._gf) { c.G0 *= gf / (c._gf || 1); c._gf = gf; }
    });
    if (session.type === 'race' && flow === 'run' && typeof trk !== 'undefined') {   // Zuverlässigkeit: technische Ausfälle
      const dur = Math.max(60, session.laps * 75);
      cars.forEach(c => { if (c.dnf || c.finished || c.prog < 300 || !c.team) return; const T = M.teams[c.team.id]; if (!T) return; const rel = T.reliab, ptot = (1 - rel / 100) * 0.2 * (c === player ? 0.7 : 1);
        if (Math.random() < ptot * 0.6 / dur) { c.dnf = true; c.dnfT = 0; c.vx *= 0.4; c.vy *= 0.4; c.pit = null; c.pitReq = false; c.mech = 1; if (c === player && typeof toast === 'function') { toast('🔧 ' + mgrMZ('Technischer Defekt!', 'Mechanical failure!'), 'warn', mgrMZ('Ausgefallen', 'Retired')); mgrRadio(mgrMZ('Wir haben ein Problem am Auto – bitte stoppen.', 'We have a problem with the car – please stop.'), 2); } } });
    }
    for (let i = MGRX2.timers.length - 1; i >= 0; i--) { const t = MGRX2.timers[i]; if (raceT >= t.until) { t.o[t.key] /= t.f; MGRX2.timers.splice(i, 1); } }
  } catch (e) { /* */ }
}, 600);
// ---- Sichtbare Update-Teile am Auto (Nachlauf-Wrapper um makeCarModel) -------------------------------------------------------------------------------
const MGR_VISD = {   // [w,h,d, x,y,z, mirror?, material(accent|team)]
  fw: [[4.2, 0.45, 0.5, 24.5, 5.6, 10.6, 1], [2.4, 1.8, 0.3, 22.5, 4.9, 10.6, 1]], rw: [[5.2, 0.5, 0.6, -21.9, 11.8, 8.6, 1]], side: [[6, 2.0, 0.25, 6.5, 4.4, 7.5, 1]], floor: [[26, 0.35, 0.5, -2, 1.95, 8.7, 1]],
  nose: [[8, 0.45, 1.5, 21, 5.4, 0, 0]], halo: [[2.6, 0.6, 0.5, 6.8, 10.3, 0, 0]], diff: [[5, 1.6, 0.25, -20.5, 3.2, 4.2, 1]],
};
(function () {
  if (typeof makeCarModel !== 'function') return; const mm = makeCarModel;
  makeCarModel = function (c, isPlayer, noAttach) {
    let M = null; try { M = MGRX.on && session && session._mgr ? mgr() : (MGRX.flow && MGRX.on ? mgr() : null); } catch (e) { M = null; }
    if (M && c && c.team) { try { const T = M.teams[c.team.id]; if (T && M.foundId === T.id && !c.livery && typeof livNorm === 'function') c.livery = livNorm({ main: T.color, sec: '#151515', acc: T.accent, pat: 'none' }); } catch (e) { /* */ } }
    const g = mm(c, isPlayer, noAttach);
    try {
      if (M && g && c.team) {
        const T = M.teams[c.team.id]; const parts = T ? T.parts.filter(p => p.ok).slice(-7) : []; if (parts.length) {
          const acc = new THREE.MeshPhongMaterial({ color: new THREE.Color(c.accent || '#ffffff'), emissive: new THREE.Color(c.color || '#888888'), emissiveIntensity: 0.28, shininess: 70 }), seen = {}; let n = 0;
          parts.forEach(p => { if (seen[p.visual]) return; seen[p.visual] = 1; (MGR_VISD[p.visual] || []).forEach(s => { [1, -1].slice(0, s[6] ? 2 : 1).forEach(sg => { const m = new THREE.Mesh(new THREE.BoxGeometry(s[0], s[1], s[2]), acc); m.position.set(s[3], s[4], s[5] * sg); m.userData.mgrPart = p.id; g.add(m); n++; }); }); });
          g.userData.mgrParts = n;
        }
      }
    } catch (e) { /* Marker sind optional */ }
    return g;
  };
})();
// ---- Registrierung (dünner Einstieg) --------------------------------------------------------------------------------------------------------------
function mgrRegister() {
  try {
    if (typeof MODE_LIST === 'undefined' || typeof MODE_HANDLERS === 'undefined') return;
    if (typeof I18N !== 'undefined') {
      Object.assign(I18N.de, { m_mgr: 'Manager', m_mgr_d: 'Führe ein F1-Team: Fahrer, Personal, Entwicklung, Fabrik, Finanzen, Sponsoren, Vorstand und Rennwochenende. 20+ Saisons.' });
      Object.assign(I18N.en, { m_mgr: 'Manager', m_mgr_d: 'Run an F1 team: drivers, staff, development, factory, finances, sponsors, board and race weekends. 20+ seasons.' });
    }
    if (MODE_LIST.indexOf('mgr') < 0) MODE_LIST.splice(Math.max(0, MODE_LIST.indexOf('tut')), 0, 'mgr'); MODE_ICON.mgr = '📊';
    MODE_HANDLERS.mgr = () => { try { if (mgrActive() && !MGRX.on) mgrEnter(); } catch (e) { /* */ } if (typeof mgrOpen === 'function') mgrOpen(); else if (typeof toastShop === 'function') toastShop(mgrMZ('Manager-Oberfläche nicht geladen', 'Manager UI not loaded'), true); };
    if (typeof scr !== 'undefined' && scr === 'main' && typeof renderMain === 'function') renderMain();
  } catch (e) { console.error('[mgr] Registrierung fehlgeschlagen', e); }
}
setTimeout(mgrRegister, 0);
