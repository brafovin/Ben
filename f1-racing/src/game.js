// ---- Spielkern: Sitzungen, Simulation, HUD, Funk, Eingabe, Ton -----------------
const $ = (s, r = document) => r.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const pad2 = n => String(n).padStart(2, '0');
function fmtLap(t) { if (!t) return '–:––.–––'; const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(3); }
function fmtTotal(t) { const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60; return (h ? h + ':' + pad2(m) : m) + ':' + (s < 10 ? '0' : '') + s.toFixed(3); }
const lum = hex => { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
const store = {
  get(k, d) { try { const v = localStorage.getItem('gp.' + k); return v == null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('gp.' + k, v); } catch (e) { /* ohne Speicher weiter */ } },
};

const state = { teamIdx: 0, drvIdx: 0, trackIdx: 0, laps: 3, diff: 1, tyre: 'M', mand: true, season: 6, voice: true, weather: 'dynamic', events: 1, comm: true };
const DIFF = [0.86, 0.93, 0.985];
const POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
const STEP = 1 / 120;
const PROFILE_G = 1350;
const NO_STOP_PENALTY = 20;

let trk = null, prof = null, cars = [], player = null, session = null, flow = 'none', scr = 'lang';
let raceT = 0, cdT = 0, goAt = 0, finishT = 0, acc = 0, lastTs = 0, camIdx = 0, demoT = 0, towerT = 0, miniBase = null;
const keys = {}, touch = {};
const cv = $('#cv');
let gl3d = true;
try { initScene(cv); } catch (e) { gl3d = false; }
let W = 0, H = 0;
function resize() {
  const dpr = window.devicePixelRatio || 1;
  W = cv.clientWidth; H = cv.clientHeight;
  if (gl3d && W && H) resize3D(W, H, dpr);
}
window.addEventListener('resize', resize);

// ---- Minimap -----------------------------------------------------------------------
function buildMini(t) {
  const c = document.createElement('canvas'); c.width = 190; c.height = 150;
  const g = c.getContext('2d');
  const sc = Math.min(170 / t.width, 130 / t.height);
  const ox = (190 - t.width * sc) / 2, oy = (150 - t.height * sc) / 2;
  g.lineJoin = 'round'; g.lineCap = 'round';
  g.beginPath(); for (let i = 0; i <= t.N; i += 6) { const k = i % t.N; const X = ox + t.x[k] * sc, Y = oy + t.y[k] * sc; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.closePath();
  g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 7; g.stroke();
  g.strokeStyle = '#6b7384'; g.lineWidth = 3.4; g.stroke();
  g.fillStyle = '#fff'; g.fillRect(ox + t.x[0] * sc - 1.5, oy + t.y[0] * sc - 5, 3, 10);
  g.strokeStyle = '#ffd60a'; g.lineWidth = 2; g.beginPath();
  for (let s = PIT.sIn; s <= PIT.sOut; s += 40) { const i = (((Math.round(s / t.ds)) % t.N) + t.N) % t.N, lat = pitLatAt(t, s) * 0.5; const X = ox + (t.x[i] + t.nx[i] * lat) * sc, Y = oy + (t.y[i] + t.ny[i] * lat) * sc; s === PIT.sIn ? g.moveTo(X, Y) : g.lineTo(X, Y); }
  g.stroke();
  miniBase = { c, sc, ox, oy };
}

// ---- Sitzung starten -----------------------------------------------------------------
function tyreLifeFor(c) { return trk.L * clamp(session.laps * 0.62, 1.6, 9) * COMP[c.tyre].life * (c.tyreMul || 1); }
// Welche Reifenart passt zum aktuellen Wetter?
function wxIdeal(cur) {
  if (WX.wet > 0.74 || (cur === 'W' && WX.wet > 0.45)) return 'W';
  if (WX.wet > 0.34 || (cur === 'I' && WX.wet > 0.17) || WX.rain > 0.3) return 'I';
  return 'dry';
}
function idealTyre(c) {
  const w = wxIdeal(c.tyre); if (w === 'W') return 'W'; if (w === 'I') return 'I';
  return session.laps * trk.L - c.prog < trk.L * 1.4 ? 'S' : ['M', 'H'][Math.floor(Math.random() * 2)];
}

function startSession(o) {
  const team = TEAMS[state.teamIdx], drv = team.drivers[state.drvIdx];
  Aud.init();
  const tdef = TRACKS[o.trackIdx];
  trk = buildTrack(tdef); buildMini(trk);
  trk.best = +store.get('best.' + trk.id, 0);
  prof = buildSpeedProfile(trk, PROFILE_G, 700, 640);
  session = { type: o.type, laps: o.laps, tdef, trackIdx: o.trackIdx, mand: o.type === 'race' && state.mand && o.laps >= 2, fastest: { t: 0, car: null }, grid: o.grid || null, career: !!o.career, replays: 0 };
  rcReset();
  wxInit(o.type === 'race' ? (o.weather || state.weather) : 'dry', tdef, o.laps, trk);
  if (gl3d) buildWorld(trk, tdef);
  cars = []; player = null;
  const solo = o.type === 'quali' || o.type === 'practice';
  const wetStart = WX.wet > 0.6 ? 'W' : WX.wet > 0.3 ? 'I' : null;
  const mine = typeof ecoLook === 'function' ? ecoLook() : null;
  for (const t of TEAMS) for (const d of t.drivers) {
    const isP = t === team && d === drv && o.type !== 'demo';
    if (solo && !isP) continue;
    const perf = t.pace * 0.55 + d.skill * 0.45;
    const c = makeCar({ id: d.id, slot: d.slot, team: t, drv: d, perf, isPlayer: isP });
    c.ai.skill = DIFF[state.diff] * (0.965 + 0.035 * c.k) + (Math.random() - 0.5) * 0.012;
    c.ai.lane = Math.random() * 2 - 1; c.ai.react = Math.random() * 0.3;
    c.ai.wxBias = (Math.random() - 0.5) * 0.14 - (c.k - 0.5) * 0.06; c.ai.wxDelay = 3 + Math.random() * 16; c.ai.wxT = 0;
    c.tyre = isP ? state.tyre : (wetStart || ['S', 'M', 'M', 'H'][Math.floor(Math.random() * 4)]);
    c.nextTyre = isP ? (state.tyre === 'H' ? 'M' : 'H') : 'M';
    c.tyreLife = tyreLifeFor(c);
    c.ai.pitAt = session.laps >= 2 ? clamp((0.28 + Math.random() * 0.22) * session.laps * trk.L, trk.L * 0.6, (session.laps - 1) * trk.L - 1700) : 1e12;
    if (isP) { player = c; if (mine) { c.livery = mine.livery; c.helmet = mine.helmet; } if (o.career && typeof applyUpgrades === 'function') applyUpgrades(c); }
    cars.push(c);
  }
  if (!player) player = cars[0];
  // Aufstellung
  if (solo) placeCar(player, trk, 240, 0);
  else {
    let order;
    if (o.grid) order = o.grid.map(id => cars.find(c => c.id === id)).filter(Boolean);
    if (!order || order.length !== cars.length) order = cars.slice().sort((a, b) => (b.perf + Math.random() * 0.04) - (a.perf + Math.random() * 0.04));
    order.forEach((c, i) => { const row = Math.floor(i / 2), side = i % 2 ? 1 : -1; c.grid = i + 1; placeCar(c, trk, 70 + row * 56 + (side > 0 ? 28 : 0), side * trk.w * 0.2); });
  }
  cars.forEach(c => { c.tyreLife = tyreLifeFor(c); c.startPos = c.grid; c.stint0 = 0; c.tt = 0.5 + (WX.temp - 30) / 80; if (gl3d) makeCarModel(c); });
  raceT = 0; cdT = 0; acc = 0; finishT = 0; demoT = 0;
  goAt = 5.6 + Math.random() * 1.2;
  radioQ.length = 0; radioCur = null; radioLast = 0; sayFlags = {};
  tut.reset(); bcReset();
  if (o.type === 'demo') { flow = 'run'; session.laps = 99; }
  else if (o.type === 'practice') { flow = 'run'; session.laps = 99; }
  else flow = 'countdown';
  buildHud();
  showScreen(o.type === 'demo' ? 'intro' : 'race');
  $('#lights').hidden = flow !== 'countdown'; $('#grid').hidden = flow !== 'countdown';
  document.querySelectorAll('#lights i').forEach(i => i.classList.remove('on'));
  $('#grid').textContent = o.type === 'quali' ? tr('grid_quali') : tr('grid_pos', { p: player.grid, n: cars.length });
  $('#pauseOv').hidden = true; $('#replayOv').hidden = true;
  $('#race').classList.toggle('demo', o.type === 'demo'); $('#race').classList.toggle('solo', solo);
  $('#tutBox').hidden = o.type !== 'practice';
  $('#endBtn').hidden = o.type !== 'quali';
  resize();
  toastClear();
  camIdx = 0; SC.camMode = -1;
  if (o.type === 'race' || o.type === 'quali') radioSay(o.type === 'quali' ? 'r_quali_start' : 'r_start', {}, 2);
  if (o.type === 'race' && WX.wet > 0.3) radioSay('r_wet_start', {}, 2);
  if (o.type === 'practice') tut.start();
  Aud.mood(o.type === 'demo' ? 'menu' : 'race');
  lastTs = performance.now();
}

// ---- Qualifikation: KI-Rundenzeiten ------------------------------------------------------
function computeAIQuali() {
  const times = {};
  for (const t of TEAMS) for (const d of t.drivers) {
    if (t === TEAMS[state.teamIdx] && d === TEAMS[state.teamIdx].drivers[state.drvIdx]) continue;
    const perf = t.pace * 0.55 + d.skill * 0.45;
    const c = makeCar({ id: d.id, slot: d.slot, team: t, drv: d, perf });
    c.ai.skill = clamp(DIFF[state.diff] * (0.965 + 0.035 * c.k) * (1 + (Math.random() - 0.5) * 0.008), 0.8, 1.0); c.ai.lane = 0;
    placeCar(c, trk, 240, 0);
    let tt = 0, start = -1, best = 0, maxLap = -1; const arr = [c];
    while (tt < 200 && !best) {
      stepCar(c, aiInput(c, trk, prof, arr), STEP, trk); tt += STEP;
      const li = Math.floor(c.prog / trk.L);
      if (li > maxLap) { maxLap = li; if (li === 0) start = tt; else if (li === 1) best = tt - start; }
    }
    times[d.id] = best || 999;
  }
  return times;
}

// ---- Funk ------------------------------------------------------------------------------------
let radioQ = [], radioCur = null, radioT = 0, radioLast = 0, sayFlags = {};
function radioSay(key, vars, prio) {
  if (!player || session.type === 'demo') return;
  const text = tr(key, vars);
  if (prio < 2 && radioCur && radioT < 3) return;
  if (prio < 2 && radioQ.length > 1) return;
  if (prio >= 2) radioQ.length = 0;
  radioQ.push({ text, prio: prio || 1 });
}
function sayOnce(flag, key, vars, prio) { if (sayFlags[flag]) return; sayFlags[flag] = 1; radioSay(key, vars, prio); }
function radioUpdate(dt) {
  if (radioCur) { radioT -= dt; if (radioT <= 0) { radioCur = null; $('#radio').classList.remove('show'); Aud.radio(false); } }
  if (!radioCur && radioQ.length && performance.now() - radioLast > 1200) {
    radioCur = radioQ.shift(); radioT = 4.2 + radioCur.text.length * 0.025; radioLast = performance.now();
    $('#radio').innerHTML = `<b>${player.team.short} · ${tr('radio')}</b><span>${radioCur.text}</span>`;
    $('#radio').classList.add('show');
    Aud.radio(true); speak(radioCur.text);
  }
}
function speak(text) {
  if (!state.voice || !window.speechSynthesis) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text); u.lang = LANG === 'de' ? 'de-DE' : 'en-GB'; u.rate = 1.12; u.pitch = 0.85; u.volume = clamp(0.85 * Aud.vol.radio * Aud.vol.master, 0, 1); if (Aud.muted) return;
    setTimeout(() => { try { speechSynthesis.speak(u); } catch (e) { /* keine Stimme */ } }, 250);
  } catch (e) { /* keine Stimme */ }
}

// ---- Eingabe -----------------------------------------------------------------------------------
const KEYMAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'brake', KeyS: 'brake', Space: 'brake' };
const inRace = () => scr === 'race' && session && session.type !== 'demo';
window.addEventListener('keydown', e => {
  if (scr === 'intro') { endIntro(); e.preventDefault(); return; }
  const k = KEYMAP[e.code];
  if (k && inRace()) { keys[k] = true; e.preventDefault(); }
  if (e.repeat) return;
  if (!inRace()) return;
  if (flow === 'replay') { if (['KeyV', 'Escape', 'Space', 'Enter', 'KeyP'].includes(e.code)) replayStop(); return; }
  if (e.code === 'KeyP' || e.code === 'Escape') { if (flow === 'paused') pause(false); else pause(true); }
  else if (e.code === 'KeyC') { camIdx = (camIdx + 1) % 4; toast(tr('cam_' + camIdx), 'warn'); tut.event('cam'); }
  else if (e.code === 'KeyR' && !player.finished && flow === 'run' && !player.pit) { respawn(player, trk); toast(tr('t_reset'), 'warn'); }
  else if (e.code === 'KeyM') Aud.toggle();
  else if (e.code === 'KeyV') replayStart();
  else if (e.code === 'KeyB') callPit();
  else if (e.code === 'KeyQ' || e.code === 'KeyE') cycleTyre(e.code === 'KeyE' ? 1 : -1);
});
window.addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) keys[k] = false; });
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; if (inRace() && (flow === 'run' || flow === 'countdown')) pause(true); });
document.querySelectorAll('.tb').forEach(b => {
  const k = b.dataset.k;
  const on = e => { touch[k] = true; b.classList.add('on'); e.preventDefault(); };
  const off = () => { touch[k] = false; b.classList.remove('on'); };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off);
});
if (window.matchMedia && matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');

function cycleTyre(d) {
  if (!player || session.type === 'quali') return;
  player.nextTyre = TYRES[(TYRES.indexOf(player.nextTyre) + d + TYRES.length) % TYRES.length];
  toast(tr('t_next_tyre', { t: tr('tyre_' + player.nextTyre) }), 'warn'); tut.event('tyre');
}
function callPit() {
  if (!player || session.type === 'quali' || player.finished || player.pit) return;
  player.pitReq = !player.pitReq;
  if (player.pitReq) radioSay('r_box', { t: tr('tyre_' + player.nextTyre) }, 2); else radioSay('r_box_cancel', {}, 2);
  tut.event('pitreq');
}
function playerInput() {
  let steer = (keys.right || touch.right ? 1 : 0) - (keys.left || touch.left ? 1 : 0);
  let thr = keys.gas || touch.gas ? 1 : 0, brk = keys.brake || touch.brake ? 1 : 0;
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const p of pads) if (p) {
    const ax = p.axes[0] || 0; if (Math.abs(ax) > 0.12) steer = clamp(ax * 1.1, -1, 1);
    const rt = p.buttons[7] ? p.buttons[7].value : 0, lt = p.buttons[6] ? p.buttons[6].value : 0;
    if (rt > 0.05 || (p.buttons[0] && p.buttons[0].pressed)) thr = Math.max(thr, rt || 1);
    if (lt > 0.05 || (p.buttons[1] && p.buttons[1].pressed)) brk = Math.max(brk, lt || 1);
    break;
  }
  return { steer, throttle: thr, brake: brk };
}
function pause(on) {
  if (on) { if (flow === 'paused' || flow === 'none') return; pause.prev = flow; flow = 'paused'; $('#pauseOv').hidden = false; Aud.suspend(); if (window.speechSynthesis) speechSynthesis.cancel(); }
  else { if (flow !== 'paused') return; flow = pause.prev || 'run'; $('#pauseOv').hidden = true; lastTs = performance.now(); Aud.resume(); }
}

// ---- Rundenlogik ---------------------------------------------------------------------------------
function lapLogic(c, final) {
  const li = Math.floor(c.prog / trk.L);
  if (li <= c.maxLap) return;
  c.maxLap = li;
  const t = raceT - (c.prog - li * trk.L) / Math.max(60, c.speed);
  if (li === 0 && session.type === 'quali') c.lapStart = t;
  if (li >= 1 && !c.finished) {
    const lt = t - c.lapStart; c.lapStart = t; c.lastLap = lt; c.lapTimes.push(lt);
    const pb = !c.bestLap || lt < c.bestLap; if (pb) c.bestLap = lt;
    const f = session.fastest;
    if (!final && session.type !== 'demo') {
      if (session.type === 'practice' || session.type === 'quali') { if (c === player && pb) { toast(tr('t_pb'), 'go', fmtLap(lt)); radioSay('r_pb', { t: fmtLap(lt) }, 2); } }
      else if (!f.t || lt < f.t) { toast(tr('t_fastest'), 'purple', c.tla + ' · ' + fmtLap(lt)); if (c === player) radioSay('r_fastest', {}, 2); }
      else if (c === player && pb) toast(tr('t_pb'), 'go', fmtLap(lt));
    }
    if (!f.t || lt < f.t) session.fastest = { t: lt, car: c };
    if (li >= session.laps) {
      c.finished = true; c.finishT = t;
      if (session.mand && c.pitCount === 0) c.penalty += NO_STOP_PENALTY;
      c.finishT += c.penalty;
    }
    if (c === player && !final && !c.finished && session.type === 'race') {
      const rk = ranking(), p = rk.indexOf(c), nxt = p > 0 ? rk[p - 1] : null, beh = p < rk.length - 1 ? rk[p + 1] : null;
      if (li === session.laps - 1) radioSay('r_final', { p: p + 1 }, 2);
      else radioSay('r_lap', { n: li + 1, p: p + 1, a: nxt ? ((nxt.prog - c.prog) / 420).toFixed(1) : '–', b: beh ? ((c.prog - beh.prog) / 420).toFixed(1) : '–' }, 1);
    }
  }
  c.lap = Math.min(session.laps, Math.max(1, li + 1));
}

function ranking() {
  return cars.slice().sort((a, b) => {
    if (a.dnf !== b.dnf) return a.dnf ? 1 : -1;
    if (a.dnf) return b.prog - a.prog;
    if (a.finished && b.finished) return a.finishT - b.finishT;
    if (a.finished) return -1; if (b.finished) return 1;
    return b.prog - a.prog;
  });
}

function aiPitLogic(c, dt) {
  if (c.pit || c.finished || c.dnf) return;
  const left = session.laps * trk.L - c.prog;
  // Wetter: passende Reifen holen (mit individueller Reaktionszeit)
  if (!c.pitReq && left > trk.L * 0.7) {
    const k = COMP[c.tyre].k, w = wxIdeal(c.tyre), b = c.ai.wxBias;
    let need = false;
    if (w === 'W' && k < 2 && WX.wet > 0.74 + b) need = true;
    else if (w === 'I' && k === 0 && WX.wet > 0.34 + b) need = true;
    else if (w === 'dry' && k > 0 && WX.wet < 0.17 + b && WX.rain < 0.05) need = true;
    else if (k === 2 && w === 'I' && WX.wet < 0.4 + b) need = true;
    c.ai.wxT = need ? c.ai.wxT + dt : 0;
    if (c.ai.wxT > c.ai.wxDelay) { c.pitReq = true; c.ai.wxT = 0; return; }
  }
  if (c.pitReq || c.pitCount > 0) return;
  if (c.prog > c.ai.pitAt || (c.wear > 0.8 && left > trk.L * 0.9)) c.pitReq = true;
}
function pitFinish(c) {
  const p = c.pit;
  c.pitCount++;
  c.tyre = c.isPlayer ? c.nextTyre : idealTyre(c);
  c.wear = 0; c.tt = 0.38; c.flat = 0; c.tyreLife = tyreLifeFor(c); c.stint0 = c.prog; if (gl3d) setTyreColor(c);
  const hadDmg = c.dmgFW > 0.05 || c.punct;
  c.dmgFW = 0; c.punct = 0; if (gl3d && c.obj) updateDamageVisual(c);
  c.lastStop = p.dur;
  p.stage = 'out';
  if (c === player) {
    radioSay('r_pit_done', { t: tr('tyre_' + c.tyre), s: p.dur.toFixed(1) }, 2); tut.event('pitdone');
    toast(tr('t_stop_time', { s: p.dur.toFixed(2) }), p.plan.err ? 'warn' : 'go', p.plan.err ? tr('t_slow_stop') : (hadDmg ? tr('t_wing_fixed') : ''));
    if (p.plan.err) commentSay('c_slow_stop', { n: c.drv.last }, 2);
  } else if (p.plan.err) commentSay('c_slow_stop', { n: c.drv.last }, 1); else if (p.dur < 2.15) commentSay('c_fast_stop', { n: c.drv.last, s: p.dur.toFixed(1) }, 1);
}

function simStep(dt, final) {
  const race = session.type === 'race';
  if (race) { wxStep(dt, raceT); rcStep(dt); rcRandomEvent(dt); if (RC.live) { wxRadio(raceT); if (WX.wet > 0.45) session.rainSeen = true; } }
  for (let i = 0; i < cars.length; i++) {
    const c = cars[i];
    if (c.dnf) { rcIncidents(c, dt); continue; }
    if (session.type === 'race' || session.type === 'demo') { if (!c.isPlayer) aiPitLogic(c, dt); }
    pitEntryCheck(c, trk);
    let inp;
    if (c.pit) {
      inp = pitInput(c, trk, dt);
      if (c.pit.stage === 'service') {
        if (!c.pit.plan) { c.pit.plan = pitPlan(c); c.pit.dur = c.pit.plan.dur; }
        const pl = c.pit.plan, t = c.pit.t;
        if (!pl.jackUp && t > 0.1) { pl.jackUp = true; if (c.isPlayer) Aud.sfx('jack'); }
        for (let w = 0; w < 4; w++) if (!pl.done[w] && t >= pl.jack + pl.w[w]) { pl.done[w] = true; if (c.isPlayer) Aud.sfx('gun'); }
        if (pl.err && c.isPlayer && !pl.said && t > 1.7) { pl.said = true; radioSay('r_slowstop', {}, 2); }
        if (t >= pl.dur) pitFinish(c);
      } else if (c.pit.stage === 'out' && relS(trk, c.idx) > PIT.sOut - 5) { c.pit = null; c.pitReq = false; }
    } else if (c.isPlayer && !c.finished) inp = playerInput();
    else if (raceT < (c.ai.react || 0)) inp = { steer: 0, throttle: 0, brake: 0 };
    else { inp = aiInput(c, trk, prof, cars); if (c.finished) inp.throttle *= 0.6; }
    stepCar(c, inp, dt, trk);
    if (race) rcIncidents(c, dt);
    if (!c.isPlayer && !c.pit && !c.dnf && c.speed < 14 && raceT > 3) { c.stuck += dt; if (c.stuck > 2.2) { if (!c.stuckFlag) { c.stuckFlag = true; rcStranded(c); } respawn(c, trk); } } else if (!c.isPlayer) { c.stuck = 0; if (c.speed > 60) c.stuckFlag = false; }
    lapLogic(c, final);
  }
  collide(cars);
  raceT += dt;
  if (race && !final) { repRecord(dt); bcStep(dt); }
}

function fastForward() {
  let guard = 0;
  while (cars.some(c => !c.finished && !c.dnf) && guard++ < 120 * 600) simStep(STEP, true);
}

// ---- Spielerbezogene Funk-Auslöser ---------------------------------------------------------------
let offT = 0;
function playerRadio(dt) {
  const p = player;
  if (session.type !== 'race') { if (p.hit > 60) { Aud.crash(p, p.hit / 160); p.hit = 0; } if (p.imp > 60) { Aud.crash(p, p.imp / 200); p.imp = 0; } }
  if (session.type !== 'race' || flow !== 'run') return;
  if (p.wear > 0.6) sayOnce('wear' + p.pitCount, 'r_wear', { w: Math.round(p.wear * 100) }, 1);
  if (session.mand && p.pitCount === 0 && !p.pitReq && p.prog > session.laps * trk.L * 0.4) sayOnce('mand', 'r_mand', {}, 1);
  if (p.hit > 90 && !p.finished) { radioSay('r_contact', {}, 1); }
  p.hit = 0;
  if (p.surf === 'gravel' || p.surf === 'grass') { offT += dt; if (offT > 2.2) { sayOnce('off' + Math.floor(raceT / 25), 'r_off', {}, 1); offT = 0; } } else offT = Math.max(0, offT - dt);
  const rk = ranking(), idx = rk.indexOf(p);
  if (idx < rk.length - 1) { const b = rk[idx + 1], gap = (p.prog - b.prog) / 420; if (gap < 0.5 && gap > 0 && raceT > 20) sayOnce('behind' + Math.floor(raceT / 40), 'r_behind', { n: b.drv.last, g: gap.toFixed(1) }, 1); }
}

// ---- HUD ----------------------------------------------------------------------------------------------
let towerRows = [], revLeds = [];
function buildHud() {
  const t = $('#tower'); t.innerHTML = `<div class="hd"><span>${tr(session.type === 'race' ? 'hud_race' : session.type === 'quali' ? 'hud_quali' : 'hud_practice')}</span><span>${tr('hud_gap')}</span></div>`;
  towerRows = [];
  if (session.type === 'race' || session.type === 'demo') for (let i = 0; i < cars.length; i++) {
    const r = el('div', 'tr', '<span class="p"></span><i class="tc"></i><span class="t"></span><span class="nm"></span><i class="ty"></i><span class="g"></span>');
    t.appendChild(r); towerRows.push(r);
  }
  $('#tower').hidden = !(session.type === 'race');
  const inf = $('#info');
  inf.innerHTML = `<div class="trkname">${trk.def.country} · ${trk.def.city}</div><div class="lap" id="iLap"></div><div class="cur" id="iCur"></div>
    <div class="row"><span>${tr('hud_last')}</span><b id="iLast"></b></div><div class="row"><span>${tr('hud_best')}</span><b id="iBest"></b></div><div class="row"><span>${tr('hud_record')}</span><b id="iRec"></b></div>`;
  const r = $('#rev'); r.innerHTML = ''; revLeds = [];
  for (let i = 0; i < 14; i++) { const d = document.createElement('i'); d.className = i < 7 ? 'g' : i < 11 ? 'r' : 'b'; r.appendChild(d); revLeds.push(d); }
  $('#gearLbl').textContent = tr('hud_gear'); $('#spdUnit').textContent = 'km/h';
  $('#pauseBtn').textContent = tr('btn_pause'); $('#camLbl').textContent = '';
  $('#pauseTitle').textContent = tr('pause');
  $('#resumeBtn').textContent = tr('btn_resume'); $('#restartBtn').textContent = tr('btn_restart'); $('#quitBtn').textContent = tr('btn_menu'); $('#endBtn').textContent = tr('btn_end_session');
  document.querySelectorAll('.tb').forEach(b => b.textContent = tr('tb_' + b.dataset.k));
  $('#tyreRow').hidden = session.type === 'quali';
}
function updateTower() {
  if (session.type !== 'race') return;
  const rk = ranking(), leader = rk[0];
  const rows = Math.max(5, Math.min(22, Math.floor((H - 120) / 21)));
  const idx = rk.indexOf(player);
  const show = rk.slice(0, rows);
  if (idx >= rows) show[rows - 1] = player;
  towerRows.forEach((r, i) => {
    const c = show[i];
    r.hidden = !c;
    if (!c) return;
    const pos = rk.indexOf(c) + 1;
    r.className = 'tr' + (c === player ? ' me' : '');
    r.children[0].textContent = pos;
    r.children[1].style.background = c.ui;
    r.children[2].textContent = c.tla;
    r.children[3].textContent = c.team.short;
    r.children[4].style.background = COMP[c.tyre].col;
    let g = '';
    if (c.pit && !c.dnf) g = 'PIT';
    else if (c.dnf) g = 'DNF';
    else if (pos === 1) g = c.finished ? tr('hud_finish') : '';
    else if (c.finished && leader.finished) g = '+' + (c.finishT - leader.finishT).toFixed(1);
    else { const d = leader.prog - c.prog; g = d > trk.L * 0.98 ? '+' + Math.floor(d / trk.L) + ' ' + tr('hud_lap') : '+' + (d / 420).toFixed(1); }
    r.children[5].textContent = g;
  });
}
function updateHud() {
  const p = player;
  const sp = Math.max(0, Math.round(Math.abs(p.vf) * U2KMH));
  $('#spd').textContent = p.pit ? sp : sp;
  const fr = clamp(p.speed / p.vmax, 0, 1), g = Math.min(8, Math.floor(fr * 8) + 1), within = clamp((fr * 8) % 1, 0, 1);
  $('#gear').firstChild.nodeValue = p.vf < -5 ? 'R' : (p.speed < 8 ? 'N' : g);
  const rpm = p.speed < 8 ? 0.15 + 0.5 * p.throttle : 0.5 + 0.5 * within;
  revLeds.forEach((d, i) => d.classList.toggle('on', i / revLeds.length < rpm));
  $('#pTh').style.width = Math.round(p.throttle * 100) + '%'; $('#pBr').style.width = Math.round(p.brake * 100) + '%';
  const running = flow === 'run' || flow === 'finish';
  const cur = running ? raceT - p.lapStart : 0;
  const lapNo = Math.min(session.laps, Math.max(1, Math.floor(Math.max(0, p.prog) / trk.L) + 1));
  $('#iLap').innerHTML = session.laps > 50 ? tr('hud_lap_n', { n: Math.max(1, Math.floor(Math.max(0, p.prog) / trk.L) + 1) }) : `${tr('hud_lap_n', { n: lapNo })}<small> / ${session.laps}</small>`;
  $('#iCur').textContent = fmtLap(p.finished ? p.lastLap : (session.type === 'quali' && p.maxLap < 0 ? 0 : cur));
  $('#iLast').textContent = fmtLap(p.lastLap); $('#iBest').textContent = fmtLap(p.bestLap); $('#iRec').textContent = fmtLap(trk.best);
  $('#wrong').hidden = !(p.wrong && flow === 'run');
  // Reifen
  const tyr = $('#tyreDot'); tyr.textContent = p.tyre; tyr.style.background = COMP[p.tyre].col; tyr.style.color = (p.tyre === 'H' || p.tyre === 'M') ? '#111' : '#fff';
  const wl = $('#warn'); const warnTxt = p.lock > 0.2 ? tr('w_lock') : p.ws > 0.25 ? tr('w_spin') : p.punct ? tr('w_punct') : p.dmgFW > 0.1 ? tr('w_wing') + ' ' + Math.round(p.dmgFW * 100) + '%' : p.inPud ? tr('w_aqua') : (p.tt < 0.45 ? tr('w_cold') : p.tt > 0.9 ? tr('w_hot') : '');
  if (wl.textContent !== warnTxt) wl.textContent = warnTxt; wl.className = p.lock > 0.2 || p.ws > 0.25 || p.punct || p.inPud ? 'bad' : '';
  $('#wearFill').style.width = Math.round((1 - p.wear) * 100) + '%';
  $('#wearFill').style.background = p.wear > 0.75 ? '#ff4d3d' : p.wear > 0.5 ? '#ffd60a' : '#36d17a';
  $('#nextTyre').textContent = tr('hud_next') + ' ' + tr('tyre_' + p.nextTyre);
  // Boxen
  const pb = $('#pitBox');
  if (p.pit) {
    pb.hidden = false; pb.className = 'hud pit';
    if (p.pit.stage === 'service') {
      const d = p.pit.dur || 2.5, pl = p.pit.plan;
      const wh = pl ? pl.done.map((x, i) => `<em class="${x ? 'ok' : ''}${pl.err && pl.err.i === i ? ' slow' : ''}"></em>`).join('') : '';
      pb.innerHTML = `<b>${tr('pit_service')}</b><div class="wheels">${wh}</div><i><u style="width:${Math.min(100, p.pit.t / d * 100)}%"></u></i><span>${p.pit.t.toFixed(1)} s</span>`;
    }
    else pb.innerHTML = `<b>${tr('pit_limiter')}</b><span>${Math.round(PIT.speed * U2KMH)} km/h</span>`;
  } else if (p.pitReq) { pb.hidden = false; pb.className = 'hud pit req'; pb.innerHTML = `<b>${tr('pit_box')}</b><span>${tr('pit_next', { t: tr('tyre_' + p.nextTyre) })}</span>`; }
  else pb.hidden = true;
  $('#camLbl').textContent = tr('cam_label') + ': ' + tr('cam_' + camIdx);
  hudExtras();
}
function hudExtras() {
  // Wetter
  const wxEl = $('#wx');
  if (session.type === 'race') {
    wxEl.hidden = false;
    const ic = WX.rain > 0.6 ? '⛈' : WX.rain > 0.08 ? '🌧' : WX.wet > 0.25 ? '☁' : '☀';
    const html = `<b>${ic}</b> ${tr(wxLabel())} · ${Math.round(WX.temp - 8 * WX.wet)}°C<i><u style="width:${Math.round(WX.wet * 100)}%"></u></i>`;
    if (wxEl._h !== html) { wxEl.innerHTML = html; wxEl._h = html; }
  } else wxEl.hidden = true;
  // Safety Car / VSC
  const rb = $('#rcBanner');
  if (RC.mode === 'green') rb.hidden = true;
  else {
    rb.hidden = false; rb.className = 'hud ' + (RC.mode === 'vsc' ? 'vsc' : 'sc');
    const kmh = Math.round(player.speed * U2KMH);
    if (RC.mode === 'vsc') { const lim = Math.round(RC.vscSpeed * U2KMH), ok = kmh <= lim + 10; rb.innerHTML = `<b>VSC</b><span class="${ok ? 'ok' : 'bad'}">${kmh} / ${lim} km/h</span>`; }
    else rb.innerHTML = `<b>${RC.mode === 'scEnd' ? tr('sc_in') : 'SAFETY CAR'}</b><span>${tr('sc_keep')}</span>`;
  }
  // TV: Duelle (Abstand, Reifen)
  const bt = $('#battle');
  if (session.type === 'race' && !player.dnf) {
    const rk = ranking(), i = rk.indexOf(player), a = i > 0 ? rk[i - 1] : null, b = i < rk.length - 1 && !rk[i + 1].dnf ? rk[i + 1] : null;
    const row = (c, up) => !c ? '' : `<div class="br"><s>${up ? '▲' : '▼'}</s><b style="color:${c.ui}">${c.tla}</b><em>${((up ? c.prog - player.prog : player.prog - c.prog) / 420).toFixed(1)}</em><i style="background:${COMP[c.tyre].col}"></i><small>${Math.max(0, Math.floor((c.prog - (c.stint0 || 0)) / trk.L))}</small></div>`;
    const html = row(a, true) + row(b, false);
    if (bt._h !== html) { bt.innerHTML = html; bt._h = html; }
  } else bt.innerHTML = '';
}
function updateMini() {
  const m = $('#miniCv').getContext('2d');
  m.clearRect(0, 0, 190, 150); m.drawImage(miniBase.c, 0, 0);
  for (const c of cars) {
    if (c === player) continue;
    m.fillStyle = c.ui; m.beginPath(); m.arc(miniBase.ox + c.x * miniBase.sc, miniBase.oy + c.y * miniBase.sc, 2.4, 0, 6.283); m.fill();
  }
  m.fillStyle = '#ffd60a'; m.strokeStyle = '#000'; m.lineWidth = 1.2; m.beginPath(); m.arc(miniBase.ox + player.x * miniBase.sc, miniBase.oy + player.y * miniBase.sc, 4, 0, 6.283); m.fill(); m.stroke();
}
let toastTimer = 0;
function toast(text, cls, sub) {
  const t = $('#toast'); t.className = 'hud show ' + (cls || ''); t.innerHTML = text + (sub ? `<small>${sub}</small>` : '');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
}
function toastClear() { $('#toast').className = 'hud'; }

// ---- Tutorial (Probefahrt) ------------------------------------------------------------------------
const tut = {
  step: 0, left: 0, right: 0, brake: 0, cams: 0, done: false, t: 0,
  steps: ['gas', 'steer', 'brake', 'cam', 'tyre', 'pit', 'radio'],
  reset() { this.step = 0; this.left = this.right = this.brake = this.cams = 0; this.done = false; this.t = 0; },
  start() { this.render(); radioSay('r_tut', {}, 2); },
  event(k) {
    if (!session || session.type !== 'practice' || this.done) return;
    const s = this.steps[this.step];
    if (k === 'cam' && s === 'cam') { this.cams++; if (this.cams >= 3) this.next(); }
    else if (k === 'tyre' && s === 'tyre') this.next();
    else if (k === 'pitdone' && s === 'pit') this.next();
  },
  next() { this.step++; this.t = 0; if (this.step >= this.steps.length) { this.done = true; } this.render(); Aud.beep(660, 0.12); },
  update(dt) {
    if (!session || session.type !== 'practice' || this.done || flow !== 'run') return;
    const s = this.steps[this.step], p = player, kmh = p.speed * U2KMH;
    if (s === 'gas' && kmh > 110) this.next();
    else if (s === 'steer') { if ((keys.left || touch.left) && kmh > 25) this.left += dt; if ((keys.right || touch.right) && kmh > 25) this.right += dt; if (this.left > 0.5 && this.right > 0.5) this.next(); }
    else if (s === 'brake') { if ((keys.brake || touch.brake) && kmh > 70) this.brake += dt; if (this.brake > 0.7) this.next(); }
    else if (s === 'radio') { this.t += dt; if (this.t > 7) this.next(); }
    if (p.wrong && p.speed > 40) { /* Hinweis erscheint über das HUD */ }
  },
  render() {
    const box = $('#tutBox');
    if (this.done) {
      box.innerHTML = `<h3>${tr('tut_done_t')}</h3><p>${tr('tut_done')}</p><button class="btn pri" id="tutExit" type="button">${tr('tut_exit')}</button>`;
      store.set('tutdone', '1'); $('#tutExit').onclick = () => { quitToMain(); };
      radioSay('r_tut_done', {}, 2); return;
    }
    const s = this.steps[this.step];
    const dots = this.steps.map((x, i) => `<i class="${i < this.step ? 'ok' : i === this.step ? 'cur' : ''}"></i>`).join('');
    box.innerHTML = `<div class="dots">${dots}</div><h3>${tr('tut_' + s + '_t')}</h3><p>${tr('tut_' + s)}</p>`;
  },
};

// ---- Ablaufsteuerung --------------------------------------------------------------------------------------------
let lastLightN = 0, fCheer = false;
function updateFlow(dt) {
  if (flow === 'countdown') {
    cdT += dt;
    const n = clamp(Math.floor((cdT - 1.0) / 0.9) + 1, 0, 5);
    const on = cdT < goAt;
    document.querySelectorAll('#lights i').forEach((l, i) => l.classList.toggle('on', i < n && on));
    if (gl3d) setStartLights(n, on);
    if (n !== lastLightN) { if (n > 0 && on) Aud.beep(440, 0.12); lastLightN = n; }
    if (cdT >= goAt) {
      flow = 'run'; raceT = 0; Aud.beep(880, 0.35); lastLightN = 0; Aud.sfx('lightsout'); RC.live = session.type === 'race';
      $('#lights').hidden = true; $('#grid').hidden = true; toast(tr('t_go'), 'go');
      if (gl3d) setStartLights(0, false);
      radioSay(session.type === 'quali' ? 'r_quali_go' : 'r_go', {}, 2);
    }
  } else if (flow === 'run' && session.type !== 'demo' && (player.finished || player.dnf)) {
    flow = 'finish'; finishT = player.dnf ? -1.2 : 0;
    const pos = ranking().indexOf(player) + 1;
    if (player.dnf) { /* Ausfall: Meldung kam bereits */ }
    else if (session.type === 'race') {
      Aud.sfx('flag'); if (pos <= 3) Aud.mood('victory'); else Aud.mood('podium'); toast(tr('t_flag'), 'warn', tr('t_place', { p: pos }) + (player.penalty ? ' · +' + player.penalty + ' s ' + tr('t_penalty') : '')); radioSay('r_finish', { p: pos }, 2); }
    else toast(tr('t_session_end'), 'warn');
  } else if (flow === 'finish') {
    finishT += dt;
    if (finishT > (session.type === 'race' ? 3.4 : 2.0)) showSessionResults();
    if (flow === 'finish' && session.type === 'race' && player.finished && !fCheer && finishT > 0.6) { fCheer = true; if (ranking().indexOf(player) < 3) Aud.sfx('cheer'); }
  }
}

// ---- Hauptschleife -------------------------------------------------------------------------------------------------
function frame(ts) {
  const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000)); lastTs = ts;
  if (scr === 'setup') { menuT += dt; drawCarPreview(menuT); }
  else if ((scr === 'race' || scr === 'intro') && session && trk) {
    if (flow === 'run' || flow === 'finish' || flow === 'countdown') {
      if (flow === 'countdown') fCheer = false;
      acc += dt; let n = 0;
      while (acc >= STEP && n++ < 12) { if (flow === 'run' || flow === 'finish') simStep(STEP, false); acc -= STEP; }
      updateFlow(dt);
      if (flow === 'run') tut.update(dt);
    }
    if (flow === 'replay') replayFrame(dt);
    if (flow !== 'none') {
      if (gl3d) {
        if (flow !== 'replay') for (const c of cars) updateCarObj(c, dt);
        updateSCObj(RC.sc, performance.now() / 1000); updateWeather(flow === 'paused' ? 0 : dt, player ? player.speed : 0);
        for (const c of cars) animateCrew(c.slot, !!(c.pit && c.pit.stage === 'service'), raceT);
        if (session.type === 'demo') {
          demoT += dt; const lead = ranking()[0]; cinematicCamera(demoT, lead, trk);
        } else if (flow === 'replay') replayCamera(dt);
        else updateCamera(camIdx, player, flow === 'paused' ? 0.0001 : dt);
        renderScene();
      }
      if (session.type !== 'demo' && flow !== 'paused') {
        updateHud(); updateMini(); Aud.update(player, cars, dt); radioUpdate(dt); playerRadio(dt); commentUpdate(dt);
        towerT += dt; if (towerT > 0.12) { towerT = 0; updateTower(); }
      }
    }
  }
  requestAnimationFrame(frame);
}
