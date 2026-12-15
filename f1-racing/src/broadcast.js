// ---- TV-Übertragung: Kommentar, Überholmeldungen, Duell-Anzeigen, Replays ------------------------
const bc = { t: 0, pos: {}, pc: {}, fl: null, lead: null, finalSaid: false, line: '', lineT: 0, cool: 0, queue: [], speaking: 0, ovCool: {} };
function bcReset() {
  bc.t = 0; bc.pos = {}; bc.pc = {}; bc.fl = null; bc.lead = null; bc.finalSaid = false; bc.lineT = 0; bc.cool = 3; bc.queue.length = 0; bc.ovCool = {};
  REP.frames.length = 0; REP.marks.length = 0; REP.lastMark = null; REP.playing = false;
  if (typeof $ === 'function' && $('#tvline')) { $('#tvline').className = 'hud'; $('#tvline').innerHTML = ''; }
  if (typeof Aud !== 'undefined') Aud.battle = 0;
}
// Kommentar anzeigen (und optional sprechen). Mehrere Varianten durch | getrennt.
function commentSay(key, vars, prio) {
  if (!session || session.type !== 'race' || !state.comm) return;
  let text = tr(key, vars); const v = text.split('|'); text = v[Math.floor(Math.random() * v.length)];
  prio = prio || 1;
  if (prio < 3 && bc.cool > 0) return;
  bc.cool = prio >= 3 ? 4 : 7;
  tvShow(text, 'comm', 5200);
  speakComment(text);
}
function toastHint(text) { tvShow(text, 'hint', 4500); }
function tvShow(text, cls, ms) {
  const e = $('#tvline'); if (!e) return;
  e.innerHTML = `<b>${cls === 'hint' ? 'V' : 'TV'}</b><span>${text}</span>`; e.className = 'hud show ' + cls; bc.lineT = ms / 1000;
}
function speakComment(text) {
  if (!state.voice || !window.speechSynthesis || !Aud.vol || Aud.vol.comm <= 0 || Aud.muted || radioCur) return;
  try {
    const u = new SpeechSynthesisUtterance(text); u.lang = langInfo().tts; u.rate = 1.08; u.pitch = 1.1; u.volume = clamp(Aud.vol.comm * Aud.vol.master, 0, 1);
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  } catch (e) { /* keine Stimme */ }
}
function commentUpdate(dt) {
  bc.cool -= dt;
  if (bc.lineT > 0) { bc.lineT -= dt; if (bc.lineT <= 0) $('#tvline').classList.remove('show'); }
}

// Überholungen, Führungswechsel, schnellste Runde erkennen
function bcStep(dt) {
  bc.t += dt; if (bc.t < 0.4) return; bc.t = 0;
  const rk = ranking(), np = {};
  rk.forEach((c, i) => { np[c.id] = i + 1; });
  const ovPass = (x, y, pos) => {
    if (x.dnf || y.dnf || x.pit || y.pit || x.finished || y.finished) return false;
    if (x.pitCount !== bc.pc[x.id] || y.pitCount !== bc.pc[y.id]) return false;
    if (Math.abs(x.prog - y.prog) > 90 || RC.mode !== 'green') return false;
    const key = x.id + '_' + y.id; if (raceT - (bc.ovCool[key] || -99) < 12) return false; bc.ovCool[key] = raceT;
    return true;
  };
  if (raceT > 6) for (const x of rk) {
    const po = bc.pos[x.id], pn = np[x.id]; if (po == null || pn >= po) continue;
    for (const y of rk) {
      if (y === x) continue;
      const yo = bc.pos[y.id], yn = np[y.id];
      if (yo != null && yo >= pn && yo < po && yn > pn && ovPass(x, y, pn)) {
        if (x === player) { x.overs++; toast(tr('t_overtake', { n: y.tla }), 'go', 'P' + pn); radioSay('r_overtake', { p: pn }, 1); replayMark(x, 'ot'); Aud.sfx('cheerS'); crowdCheer(0.7); }
        else if (y === player) { radioSay('r_passed', { n: x.drv.last }, 1); }
        if (pn <= 6 && x !== player) crowdCheer(0.45);
        if (pn <= 4 || x === player || y === player) commentSay('c_overtake', { a: x.drv.last, b: y.drv.last, p: pn }, x === player || y === player ? 2 : 1);
      }
    }
  }
  rk.forEach(c => { bc.pos[c.id] = np[c.id]; bc.pc[c.id] = c.pitCount; });
  const lead = rk[0];
  if (lead && bc.lead && lead !== bc.lead && raceT > 15 && !lead.dnf && !bc.lead.pit && !lead.pit) commentSay('c_lead', { n: lead.drv.last }, 1);
  bc.lead = lead;
  const f = session.fastest; if (f.car && f.car !== bc.fl && bc.fl !== null) commentSay('c_fastest', { n: f.car.drv.last, t: fmtLap(f.t) }, 1);
  bc.fl = f.car || bc.fl || (f.car === null ? 0 : null); if (bc.fl === 0) bc.fl = null;
  if (!bc.finalSaid && lead && lead.prog > (session.laps - 1) * trk.L && session.laps >= 2) { bc.finalSaid = true; commentSay('c_final', {}, 3); radioSay('r_final_lap', {}, 2); Aud.mood('final'); }
  // Musik-Spannung: Kampf um Position
  let battle = 0;
  const me = rk.indexOf(player);
  for (const k of [me - 1, me + 1]) { const o = rk[k]; if (o && !o.dnf && Math.abs(o.prog - player.prog) < 230 && !player.pit && RC.mode === 'green') battle = 1; }
  Aud.battle = battle;
}

// ---- Replay ----------------------------------------------------------------------------------------------------
function replayStart() {
  if (!inRace() || flow !== 'run' || session.type !== 'race' || REP.frames.length < 15) return;
  flow = 'replay'; REP.stash = cars.map(c => ({ x: c.x, y: c.y, a: c.a, steer: c.steer, vf: c.vf }));
  const m = REP.lastMark && raceT - REP.lastMark.rt < 14 ? REP.lastMark : null;
  REP.focus = m && m.car >= 0 ? cars[m.car] : player; REP.kind = m ? m.kind : 'ot';
  const back = m ? Math.min(REP.frames.length - 1, Math.max(50, Math.round((raceT - m.rt) * 10) + 35)) : 70;
  REP.pos = Math.max(0, REP.frames.length - Math.min(REP.frames.length, back)); REP.start0 = REP.pos; REP.speed = 0.85; REP.shot = -1; REP.shotT = 0;
  const ov = $('#replayOv'); ov.hidden = false; document.body.classList.add('replaying');
  ov.innerHTML = `<div class="rtag"><i></i>${tr('replay')} · ${tr('rk_' + REP.kind)}</div><div class="rbar"><u id="repBar"></u></div><div class="rhelp">${tr('replay_skip')}</div>`;
  Aud.replay(true); toastClear();
}
function replayFrame(dt) {
  REP.pos += dt * 10 * REP.speed;
  const n = REP.frames.length;
  if (REP.pos >= n - 1.01) { replayStop(); return; }
  const i = Math.floor(REP.pos), f = REP.pos - i, A = REP.frames[i], B = REP.frames[i + 1];
  cars.forEach((c, k) => {
    const a = A.c[k], b = B.c[k];
    c.x = a[0] + (b[0] - a[0]) * f; c.y = a[1] + (b[1] - a[1]) * f; c.a = a[2] + wrapAngle(b[2] - a[2]) * f; c.steer = a[3] + (b[3] - a[3]) * f; c.vf = a[4];
    if (c.obj) { updateCarObj(c, dt); c.obj.visible = !a[5]; }
  });
  const bar = $('#repBar'); if (bar) bar.style.width = (100 * (REP.pos - REP.start0) / Math.max(1, n - 1 - REP.start0)) + '%';
}
function replayCamera(dt) {
  const cam = SC.cam, c = REP.focus, f = [Math.cos(c.a), Math.sin(c.a)];
  REP.shotT += dt; if (REP.shot < 0 || REP.shotT > 2.8) { REP.shot = (REP.shot + 1) % 3; REP.shotT = 0; REP.anchor = (c.idx + Math.round(320 / trk.ds)) % trk.N; }
  SC.camMode = -3;
  if (REP.shot === 0) { const i = REP.anchor, s = 1; cam.position.set(trk.x[i] + trk.nx[i] * (trk.w / 2 + 46), 12, trk.y[i] + trk.ny[i] * (trk.w / 2 + 46)); cam.fov = 38; cam.lookAt(c.x, 6, c.y); }
  else if (REP.shot === 1) { cam.position.set(c.x - f[0] * 70 - f[1] * 28, 22, c.y - f[1] * 70 + f[0] * 28); cam.fov = 58; cam.lookAt(c.x + f[0] * 20, 6, c.y + f[1] * 20); }
  else { const a = REP.shotT * 0.5 + 1; cam.position.set(c.x + Math.cos(a) * 120, 44, c.y + Math.sin(a) * 120); cam.fov = 52; cam.lookAt(c.x, 6, c.y); }
  cam.updateProjectionMatrix();
}
function replayStop() {
  if (flow !== 'replay') return;
  cars.forEach((c, k) => { const s = REP.stash[k]; c.x = s.x; c.y = s.y; c.a = s.a; c.steer = s.steer; c.vf = s.vf; if (c.obj) { updateCarObj(c, 0.0001); c.obj.visible = !c.out; } });
  document.body.classList.remove('replaying'); flow = 'run'; $('#replayOv').hidden = true; lastTs = performance.now(); SC.camMode = -1; REP.lastMark = null; Aud.replay(false);
}
