// ---- Rennleitung: Wetter, Safety Car / VSC, Zwischenfälle, Boxenstopp-Plan, Replay-Puffer -----
const EVM = [0, 1, 1.8];
const SC_SPEED = 300;
let rcSorted = [];

// ---- Wetter ----------------------------------------------------------------------------------
function wxInit(mode, tdef, laps, trk) {
  WX.mode = mode; WX.rain = 0; WX.wet = 0; WX.puddleOn = false; WX.puddles = []; WX.plan = null; WX.announced = {};
  WX.temp = ({ day: 36, dusk: 29, night: 23 })[tdef.tod] + (tdef.env === 'desert' ? 6 : 0) + Math.round((Math.random() - 0.5) * 4);
  const dur = laps * trk.L / 420;
  WX.wind.spd = 1 + Math.random() * 7; WX.wind.dir = Math.random() * 6.283; WX.wind.tSpd = WX.wind.spd; WX.wind.tDir = WX.wind.dir;
  if (mode === 'drizzle') {
    WX.plan = { t0: dur * (0.1 + Math.random() * 0.25), peak: 0.22 + Math.random() * 0.18, t1: 1e9 };
  } else if (mode === 'rain') {
    const peak = 0.45 + Math.random() * 0.55;
    WX.plan = { t0: -1, peak, t1: 1e9, fluct: true }; WX.rain = peak * 0.8; WX.wet = 0.5 + 0.3 * peak;
  } else if (mode === 'dynamic') {
    const t0 = dur * (0.22 + Math.random() * 0.3), peak = 0.3 + Math.random() * 0.7, hold = dur * (0.3 + Math.random() * 0.5);
    WX.plan = { t0, peak, t1: t0 + 25 + hold };
  }
  for (let i = 0; i < 5; i++) { const s0 = Math.random() * trk.L; WX.puddles.push({ s0, s1: s0 + 220 + Math.random() * 200 }); }
  if (WX.mode !== 'dry') WX.temp -= 0;
}
function wxStep(dt, t) {
  const p = WX.plan, wd = WX.wind;
  if (Math.random() < dt * 0.12) { wd.tSpd = clamp(wd.tSpd + (Math.random() - 0.45) * 4, 0.5, 11 + 6 * WX.rain); wd.tDir += (Math.random() - 0.5) * 1.2; }
  wd.spd += (wd.tSpd - wd.spd) * Math.min(1, dt * 0.15); wd.dir += (wd.tDir - wd.dir) * Math.min(1, dt * 0.15);
  let target = 0;
  if (p && t >= p.t0 && t < p.t1) target = p.peak * (p.fluct ? 0.85 + 0.15 * Math.sin(t * 0.05) : 1);
  WX.rain += clamp(target - WX.rain, -0.05 * dt, 0.05 * dt);
  if (WX.rain > 0.03) WX.wet += (Math.min(1, 0.3 + WX.rain * 0.8) - WX.wet) * dt * (0.035 + 0.1 * WX.rain);
  else WX.wet = Math.max(0, WX.wet - dt * (0.004 + Math.max(0, WX.temp - 22) * 0.0003));
  if (!WX.puddleOn && WX.wet > 0.75 && WX.rain > 0.45) WX.puddleOn = true;
  else if (WX.puddleOn && WX.wet < 0.55) WX.puddleOn = false;
}
const wxLabel = () => WX.rain > 0.6 ? 'wx_heavy' : WX.rain > 0.08 ? 'wx_light' : WX.wet > 0.25 ? 'wx_damp' : 'wx_dry';
function wxRadio(t) {
  if (!player || session.type !== 'race') return;
  const p = WX.plan, A = WX.announced;
  if (p && p.t0 > 0 && t > p.t0 - 22 && t < p.t0 && !A.soon) { A.soon = 1; radioSay('r_rain_soon', {}, 2); commentSay('c_rain_soon', {}, 1); }
  if (WX.rain > 0.12 && !A.start) { A.start = 1; radioSay('r_rain_start', {}, 2); commentSay('c_rain', {}, 2); }
  if (!player.pit && !player.pitReq && !player.finished) {
    const k = COMP[player.tyre].k;
    if (k === 0 && WX.wet > 0.32 && !A.inter) { A.inter = 1; radioSay('r_inter', {}, 2); }
    if (k < 2 && WX.wet > 0.74 && !A.wet) { A.wet = 1; radioSay('r_wet', {}, 2); }
    if (k > 0 && WX.rain < 0.05 && WX.wet < 0.2 && !A.slick) { A.slick = 1; radioSay('r_slick', {}, 2); }
  }
  if (WX.puddleOn && !A.pud) { A.pud = 1; radioSay('r_puddle', {}, 1); }
}

// ---- Safety Car / VSC --------------------------------------------------------------------------
function rcReset() {
  RC.mode = 'green'; RC.t = 0; RC.dur = 0; RC.sc = null; RC.cause = ''; RC.endAnn = false; RC.last = -999; RC.count = 0; RC.live = false; RC.ev = EVM[state.events == null ? 1 : state.events];
  RC.vscSpeed = 250; rcSorted = [];
}
function rcLeader() { for (const c of rcSorted) if (!c.dnf && !c.out) return c; return null; }
function rcDeploy(kind, cause) {
  if (!session || session.type !== 'race' || RC.mode !== 'green' || !RC.ev || flow !== 'run') return false;
  if (kind === 'sc' && (!OPT.sc || (OPT.sc === 1 && Math.random() < 0.5))) kind = 'vsc';
  if (kind === 'vsc' && !OPT.vsc) return false;
  const lead = rcLeader(); if (!lead) return false;
  if (raceT < 10 || raceT - RC.last < 30) return false;
  if (lead.prog > (session.laps - 1) * trk.L - 250 || lead.finished) return false;
  RC.mode = kind; RC.t = 0; RC.cause = cause; RC.endAnn = false; RC.last = raceT; RC.count++;
  RC.dur = kind === 'vsc' ? 12 + Math.random() * 6 : 26 + Math.random() * 14;
  if (kind === 'sc') {
    const i = Math.floor(((lead.prog + 240) % trk.L) / trk.ds) % trk.N;
    RC.sc = { prog: lead.prog + 240, speed: SC_SPEED, idx: i, x: trk.x[i], y: trk.y[i], a: trk.th[i], in: false };
    // KI: einige holen sich beim SC frische Reifen
    for (const c of cars) if (!c.isPlayer && !c.pit && !c.pitReq && !c.dnf && c.pitCount === 0 && c.prog < (session.laps - 1) * trk.L - 800 && Math.random() < 0.4 + c.wear) c.pitReq = true;
  }
  radioSay(kind === 'sc' ? 'r_sc' : 'r_vsc', {}, 3);
  commentSay(kind === 'sc' ? 'c_sc' : 'c_vsc', { c: cause }, 3);
  toast(tr(kind === 'sc' ? 't_sc' : 't_vsc'), 'warn', tr('cause_' + cause));
  if (typeof Aud !== 'undefined') Aud.sfx('alert');
  replayMark(null, kind);
  return true;
}
function rcEnd() {
  RC.mode = 'green'; RC.sc = null; RC.t = 0;
  radioSay('r_green', {}, 3); commentSay('c_green', {}, 2);
  toast(tr('t_green'), 'go');
  if (typeof Aud !== 'undefined') Aud.sfx('alert');
}
// Geschwindigkeitsgrenze für ein Auto während SC/VSC
function rcCap(c, cars, tv) {
  if (c.pit || c.dnf) return 1e9;
  let cap = 1e9;
  const ahead = c.rcAhead;
  if (RC.mode === 'vsc') cap = RC.vscSpeed * (0.97 + (c.id % 7) * 0.006);
  else if (RC.sc) {
    if (!ahead) { const d = RC.sc.prog - c.prog; cap = RC.sc.speed + (d - 90) * 0.9; if (d < 40) cap = Math.min(cap, 120); }
    else cap = tv * 0.9;
  }
  if (ahead) {
    const gap = c.rcGap;
    if (gap < 85) cap = Math.min(cap, ahead.speed + (gap - 50) * 0.9);
  }
  return Math.max(30, cap);
}
function rcStep(dt) {
  // Rangfolge mit Vorgänger je Auto
  rcSorted = cars.filter(c => !c.out).sort((a, b) => b.prog - a.prog);
  let prev = null;
  for (const c of rcSorted) { if (c.dnf) { c.rcAhead = null; continue; } c.rcAhead = prev && !prev.pit ? prev : (prev ? prev.rcAhead : null); c.rcGap = c.rcAhead ? c.rcAhead.prog - c.prog : 1e9; prev = c; }
  // Windschatten / schmutzige Luft
  for (const c of cars) {
    c.aero = 1; c.slipS = 1;
    const o = c.rcAhead; if (!o || c.pit) continue;
    const g = c.rcGap, lat = Math.abs(o.off - c.off);
    if (g < 130 && lat < 22) { c.aero = 1 - 0.28 * (1 - g / 130); if (g > 25) c.slipS = 1 + 0.045 * (1 - g / 130) * (c.speed > 300 ? 1 : 0.4); }
  }
  if (RC.mode === 'green') return;
  RC.t += dt;
  const lead = rcLeader(); if (!lead) return;
  if (RC.mode === 'vsc') {
    if (RC.t > RC.dur - 5 && !RC.endAnn) { RC.endAnn = true; radioSay('r_vsc_end', {}, 2); }
    if (RC.t > RC.dur) rcEnd();
    // Spieler: Tempolimit
    if (player && !player.pit && !player.dnf && !player.finished) {
      const over = player.speed - RC.vscSpeed;
      if (over > 30 && OPT.pen) { player.rcViol = (player.rcViol || 0) + dt; if (player.rcViol > 1.6) { player.rcViol = 0; player.penalty += 3; player.sanction += 3; radioSay('r_pen_vsc', {}, 2); toast(tr('t_penalty_add', { s: 3 }), 'warn'); } }
      else player.rcViol = Math.max(0, (player.rcViol || 0) - dt);
    }
  } else if (RC.sc) {
    const sc = RC.sc, d = sc.prog - lead.prog;
    if (RC.mode === 'scEnd') sc.speed = 340;
    else sc.speed = d > 230 ? 140 : d < 70 ? SC_SPEED * 1.08 : SC_SPEED * (WX.wet > 0.5 ? 0.85 : 1);
    sc.prog += sc.speed * dt;
    const i = Math.floor((((sc.prog % trk.L) + trk.L) % trk.L) / trk.ds) % trk.N;
    sc.idx = i; sc.x = trk.x[i]; sc.y = trk.y[i]; sc.a = trk.th[i];
    if (RC.mode === 'sc' && RC.t > RC.dur) { RC.mode = 'scEnd'; radioSay('r_sc_in', {}, 2); toast(tr('t_sc_in'), 'warn'); }
    else if (RC.mode === 'scEnd') { const s = relS(trk, i); if (s > PIT.sIn - 40 && s < PIT.sIn + 160 && RC.t > RC.dur + 3) rcEnd(); }
    if (lead.prog > (session.laps - 0.6) * trk.L && RC.mode !== 'green') rcEnd();
    if (player && !player.pit && !player.dnf && !player.finished && player.speed > 140) {
      const ahead = player.rcAhead, gap = ahead ? player.rcGap : sc.prog - player.prog;
      if (gap < 18) { /* Kollision wird von der Physik behandelt */ }
      const over = player.speed - (ahead ? ahead.speed : sc.speed) - 70;
      if (OPT.pen && over > 0 && gap < 130 && (!ahead || gap < 70)) { player.rcViol = (player.rcViol || 0) + dt; if (player.rcViol > 2.2) { player.rcViol = 0; player.penalty += 3; player.sanction += 3; radioSay('r_pen_sc', {}, 2); toast(tr('t_penalty_add', { s: 3 }), 'warn'); } }
      else player.rcViol = Math.max(0, (player.rcViol || 0) - dt);
    }
  }
}

// ---- Zwischenfälle ------------------------------------------------------------------------------------
function incWing(c, v) {
  if (!OPT.fw || !OPT.dmg) return;
  v *= DMG_K[OPT.dmg];
  if (c.dmgFW > 0.05 && v < c.dmgFW) return;
  c.dmgFW = Math.max(c.dmgFW, v); c.hitFlag = 'wing';
  if (c.isPlayer) { radioSay('r_wing', {}, 3); toast(tr('t_wing'), 'warn'); replayMark(c, 'wing'); }
  else if (c.dmgFW > 0.3 && !c.pitReq && c.pitCount < 3) c.pitReq = Math.random() < 0.85;
  if (c.obj) updateDamageVisual(c);
  commentSay('c_wing', { n: c.drv.last }, 1);
}
function incPunct(c) {
  if (c.punct || !OPT.tdmg || !OPT.dmg) return;
  c.punct = 1; c.punctSide = Math.random() < 0.5 ? -1 : 1;
  if (c.isPlayer) { radioSay('r_punct', {}, 3); toast(tr('t_punct'), 'warn'); replayMark(c, 'punct'); } else c.pitReq = true;
  commentSay('c_punct', { n: c.drv.last }, 1);
}
function incCrash(c, v) {
  if (c.dnf || !OPT.dmg) return;
  c.dnf = true; c.dnfT = 0; c.vx *= 0.15; c.vy *= 0.15; c.crashed = true; c.pit = null; c.pitReq = false;
  if (c.isPlayer) { radioSay('r_crash', {}, 3); toast(tr('t_crash'), 'warn', tr('t_retired')); replayMark(c, 'crash'); }
  commentSay('c_crash', { n: c.drv.last }, 3);
  if (typeof Aud !== 'undefined') Aud.crash(c, 1.4); crowdCheer(1);
  if (!rcDeploy(Math.random() < 0.8 ? 'sc' : 'vsc', 'crash')) { /* zu früh/spät im Rennen */ }
}
function incSpin(c) {
  c.spins = (c.spins || 0) + 1;
  if (c.isPlayer) { radioSay('r_spin', {}, 1); replayMark(c, 'spin'); }
  else commentSay('c_spin', { n: c.drv.last }, 1);
}
function rcIncidents(c, dt) {
  if (c.dnf) {
    c.dnfT += dt; c.vx *= 0.9; c.vy *= 0.9; c.speed *= 0.9;
    if (c.dnfT > 9 && !c.out) { c.out = true; if (c.obj) c.obj.visible = false; }
    return;
  }
  const live = RC.live && RC.ev > 0 && raceT > 7;
  if (c.isPlayer && (c.imp > 90 || c.hitF > 45 || c.hitR > 45)) c.dirty = true;
  if (c.imp > 60) Aud.crash(c, c.imp / 200);
  if (c.hitF > 40 || c.hitR > 40) Aud.crash(c, Math.max(c.hitF, c.hitR) / 160);
  if (c.imp > 0) {
    if (live) {
      if (c.imp > 175 * (c.isPlayer ? 1.1 : 1)) incCrash(c, c.imp);
      else if (c.imp > 110) { const r = Math.random(); if (r < 0.5) incWing(c, clamp(c.imp / 220, 0.3, 0.9)); else if (r < 0.75) incPunct(c); }
    }
    c.imp = 0;
  }
  if (c.hitF > 0 || c.hitR > 0) {
    if (live) {
      if (c.hitF > 65 && Math.random() < 0.4) incWing(c, clamp(0.2 + c.hitF / 230, 0.25, 1));
      if (c.hitR > 100 && Math.random() < 0.3) incPunct(c);
      if (c.hitF > 190 && c.lastHitBy && Math.random() < 0.12) incCrash(c, c.hitF);
    }
    c.hitF = c.hitR = 0;
  }
  if (live && c.wear > 0.97 && !c.punct && Math.random() < 0.4 * dt) incPunct(c);
  // Dreher: Fahrzeug steht quer / rückwärts
  const dth = Math.abs(wrapAngle(c.a - trk.th[c.idx]));
  if (dth > 1.35 && c.speed > 35 || (dth > 1.35 && c.speed > 8 && c.spunT > 0)) c.spunT += dt; else c.spunT = Math.max(0, c.spunT - dt * 2);
  if (c.spunT > 0.35 && !c.spunFlag) { c.spunFlag = true; incSpin(c); }
  if (c.spunT === 0) c.spunFlag = false;
}
// Kleiner Zwischenfall: Auto bleibt liegen -> VSC
function rcStranded(c) { if (RC.live && RC.ev && !c.isPlayer && Math.random() < 0.55) rcDeploy('vsc', 'stranded'); }
// zufällige Fahrfehler im Feld (zusätzlich zu den Fehlern unter Druck)
function rcRandomEvent(dt) {
  if (!RC.live || !RC.ev || RC.mode !== 'green' || raceT < 12) return;
  if (Math.random() < dt * RC.ev * (1 + 2 * WX.wet) / 110) {
    const c = cars[Math.floor(Math.random() * cars.length)];
    if (c && !c.isPlayer && !c.pit && !c.dnf && c.speed > 220 && !c.ai.mist && Math.abs(trk.k[(c.idx + 40) % trk.N]) > 0.0007) {
      const r = Math.random(), type = r < 0.5 ? 'spin' : r < 0.88 ? 'wide' : 'crash';
      c.ai.mist = { type, t: type === 'crash' ? 1.5 : type === 'spin' ? 0.3 : 1.2, side: trk.k[(c.idx + 40) % trk.N] > 0 ? 1 : -1, first: true };
    }
  }
}

// ---- Boxenstopp-Plan --------------------------------------------------------------------------------------
function pitPlan(c) {
  const k = clamp((c.team.pace - 0.86) / 0.13, 0, 1);
  const base = Math.max(0.8, 1.02 + 0.34 * (1 - k) - (c.crewBonus || 0));
  const w = [0, 1, 2, 3].map(() => base * (0.88 + Math.random() * 0.3));
  let err = null;
  if (RC.live && RC.ev && Math.random() < (0.05 + 0.12 * (1 - k)) * Math.min(1.6, RC.ev)) {
    const i = Math.floor(Math.random() * 4);
    err = { i, extra: 1.2 + Math.random() * 3.6 }; w[i] += err.extra;
  }
  const jack = 0.35, down = 0.3, wing = c.dmgFW > 0.05 || c.punct ? 0.9 : 0;
  return { w, jack, down, wing, err, dur: jack + Math.max(...w) + wing + down, done: [false, false, false, false], jackUp: false };
}

// ---- Replay-Puffer ---------------------------------------------------------------------------------------
const REP = { frames: [], t: 0, marks: [], playing: false, i: 0, stash: null, focus: null, kind: '' };
function repRecord(dt) {
  REP.t += dt;
  if (REP.t < 0.1) return; REP.t = 0;
  const f = { rt: raceT, c: cars.map(c => [c.x, c.y, c.a, c.steer, c.vf, c.out ? 1 : 0]) };
  REP.frames.push(f); if (REP.frames.length > 110) REP.frames.shift();
}
function replayMark(c, kind) { REP.marks.push({ rt: raceT, car: c ? cars.indexOf(c) : -1, kind }); REP.lastMark = REP.marks[REP.marks.length - 1]; if (session && session.type === 'race' && flow === 'run') toastHint(tr('t_replay_hint')); }
