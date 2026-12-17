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

const state = { teamIdx: 0, drvIdx: 0, trackIdx: 0, len: '3', laps: 3, diff: 2, tyre: 'M', mand: true, season: 6, voice: true, weather: 'dynamic', events: 1, comm: true, duel: 0 };
const POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], SPRINT_POINTS = [8, 7, 6, 5, 4, 3, 2, 1];
const SETUP = { bias: 0, diff: 0, wing: 0 };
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
  if (typeof drsMini === 'function') drsMini(g, t, sc, ox, oy);
  g.fillStyle = '#fff'; g.fillRect(ox + t.x[0] * sc - 1.5, oy + t.y[0] * sc - 5, 3, 10);
  g.strokeStyle = '#ffd60a'; g.lineWidth = 2; g.beginPath();
  for (let s = PIT.sIn; s <= PIT.sOut; s += 40) { const i = (((Math.round(s / t.ds)) % t.N) + t.N) % t.N, lat = pitLatAt(t, s) * 0.5; const X = ox + (t.x[i] + t.nx[i] * lat) * sc, Y = oy + (t.y[i] + t.ny[i] * lat) * sc; s === PIT.sIn ? g.moveTo(X, Y) : g.lineTo(X, Y); }
  g.stroke();
  miniBase = { c, sc, ox, oy };
}

// ---- Sitzung starten -----------------------------------------------------------------
function tyreLifeFor(c) { return trk.L * clamp(session.laps * 0.62, 1.6, 9 + Math.max(0, session.laps - 14) * 0.45) * COMP[c.tyre].life * (c.tyreMul || 1); }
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
  if (typeof applyDriverKit === 'function') applyDriverKit();
  if (typeof needCarSetup === 'function' && needCarSetup(o)) { openCarSetup(o); return; }
  const team = TEAMS[state.teamIdx], drv = team.drivers[state.drvIdx];
  Aud.init();
  const tdef = TRACKS[o.trackIdx];
  trk = buildTrack(tdef); trk.drs = drsBuildZones(trk); buildMini(trk);
  trk.best = +store.get('best.' + trk.id, 0);
  prof = buildSpeedProfile(trk, PROFILE_G, 700, 640);
  session = { type: o.type, laps: o.laps, tdef, trackIdx: o.trackIdx, mand: o.type === 'race' && state.mand && o.laps >= 2 && !o.sprint, fastest: { t: 0, car: null }, grid: o.grid || null, career: !!o.career, replays: 0,
    mode: o.mode || o.type, duel: o.duel == null ? null : o.duel, lesson: o.lesson || null, rwMul: o.rwMul == null ? 1 : o.rwMul, tt: !!o.tt, sprint: !!o.sprint, champ: !!o.champ, gp: o.gp || null, opts: o };
  rcReset(); penReset();
  session.wxMode = o.type === 'race' ? (o.wxFixed || wxResolve(o.weather || state.weather, tdef)) : 'dry';
  wxInit(session.wxMode, tdef, o.laps, trk);
  if (gl3d) { buildWorld(trk, tdef); drsBuildWorld(trk); }
  cars = []; player = null;
  const solo = o.type === 'quali' || o.type === 'practice';
  const extra = o.extra || [];
  const wetStart = WX.wet > 0.6 ? 'W' : WX.wet > 0.3 ? 'I' : null;
  const mine = typeof ecoLook === 'function' ? ecoLook() : null;
  for (const t of TEAMS) for (const d of t.drivers) {
    const isP = t === team && d === drv && o.type !== 'demo';
    if (solo && !isP && !extra.includes(d.id)) continue;
    if (o.duel != null && !isP && d.id !== o.duel) continue;
    const perf = t.pace * 0.55 + d.skill * 0.45;
    const c = makeCar({ id: d.id, slot: d.slot, team: t, drv: d, perf, isPlayer: isP });
    c.ai.skill = (DIFF[state.diff] * (0.965 + 0.035 * c.k) + (Math.random() - 0.5) * 0.012) * OPT.aiPace / 100; c.ai.agg = OPT.aiAgg / 4;
    if (!isP) applyPersona(c, OPT.aiAgg / 4);
    if (o.lessonSkill && !isP) c.ai.skill = o.lessonSkill[d.id] || 0.8;
    c.ai.lane = Math.random() * 2 - 1; c.ai.react = Math.random() * 0.3;
    c.ai.wxBias = (Math.random() - 0.5) * 0.14 - (c.k - 0.5) * 0.06; c.ai.wxDelay = 3 + Math.random() * 16; c.ai.wxT = 0;
    c.tyre = isP ? state.tyre : (wetStart || ['S', 'M', 'M', 'H'][Math.floor(Math.random() * 4)]);
    c.nextTyre = isP ? (state.tyre === 'H' ? 'M' : 'H') : 'M';
    c.wearK = WEAR_K[OPT.wear]; c.fuel = FUEL_K[OPT.fuel] * (o.laps > 40 ? 25 : 1.75 * o.laps + 2); c.fuelBurn = o.laps > 40 ? 0 : FUEL_K[OPT.fuel] * 1.75 / trk.L;
    c.tyreLife = tyreLifeFor(c);
    c.ai.pitAt = session.laps >= 2 ? clamp((0.28 + Math.random() * 0.22) * session.laps * trk.L, trk.L * 0.6, (session.laps - 1) * trk.L - 1700) : 1e12;
    if (isP) { player = c; c.bias = SETUP.bias; c.diff = SETUP.diff; applySetupWing(c); if (mine) { c.livery = mine.livery; c.helmet = mine.helmet; c.rim = mine.rim; } if (typeof crApplyCar === 'function') crApplyCar(c); if (o.career && !(career && career.champ) && typeof applyUpgrades === 'function') applyUpgrades(c); }
    cars.push(c);
  }
  if (!player) player = cars[0];
  // Aufstellung
  if (solo) { placeCar(player, trk, 240, 0); cars.filter(c => c !== player).forEach((c, i) => placeCar(c, trk, o.extraAt ? o.extraAt[c.id] : 200 - i * 50, (i % 2 ? 1 : -1) * trk.w * 0.1)); }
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
  tut.reset(); bcReset(); clearPodium(); CHEER = CHEER_T = 0; $('#podOv').hidden = true;
  if (o.type === 'demo') { flow = 'run'; session.laps = 99; }
  else if (o.type === 'practice') { flow = 'run'; session.laps = o.laps || 99; }
  else flow = 'countdown';
  buildHud();
  showScreen(o.type === 'demo' ? 'intro' : 'race');
  $('#lights').hidden = flow !== 'countdown'; $('#grid').hidden = flow !== 'countdown';
  document.querySelectorAll('#lights i').forEach(i => i.classList.remove('on'));
  $('#grid').textContent = o.type === 'quali' ? tr('grid_quali') : tr('grid_pos', { p: player.grid, n: cars.length });
  $('#pauseOv').hidden = true; $('#replayOv').hidden = true;
  $('#race').classList.toggle('demo', o.type === 'demo'); $('#race').classList.toggle('solo', solo);
  $('#tutBox').hidden = !o.lesson;
  resize(); if (gl3d) applyGfx();
  toastClear();
  camIdx = 0; SC.camMode = -1;
  if (o.type === 'race' || o.type === 'quali') radioSay(o.type === 'quali' ? 'r_quali_start' : 'r_start', {}, 2);
  if (o.type === 'race' && WX.wet > 0.3) radioSay('r_wet_start', {}, 2);
  if (o.lesson) tut.start();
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
    const u = new SpeechSynthesisUtterance(text); u.lang = langInfo().tts; u.rate = 1.12; u.pitch = 0.85; u.volume = clamp(0.85 * Aud.vol.radio * Aud.vol.master, 0, 1); if (Aud.muted) return;
    setTimeout(() => { try { speechSynthesis.speak(u); } catch (e) { /* keine Stimme */ } }, 250);
  } catch (e) { /* keine Stimme */ }
}

// ---- Eingabe -----------------------------------------------------------------------------------
const inRace = () => scr === 'race' && session && session.type !== 'demo';
let rebindHook = null;
const MOVE_ACT = ['left', 'right', 'gas', 'brake'];
window.addEventListener('keydown', e => {
  if (scr === 'intro') { endIntro(); e.preventDefault(); return; }
  if (rebindHook && rebindHook(e)) { e.preventDefault(); return; }
  const act = KBR[e.code];
  if (act && MOVE_ACT.includes(act) && inRace() && flow !== 'paused') { keys[act] = true; e.preventDefault(); }
  if (e.repeat) return;
  if (!inRace()) return;
  if (flow === 'replay') { if (['KeyV', 'Escape', 'Space', 'Enter', 'KeyP'].includes(e.code) || act === 'replay' || act === 'pause') replayStop(); return; }
  if (act === 'pause') { if (flow === 'paused') pause(false); else pause(true); return; }
  if (flow === 'paused') return;
  if (act === 'cam') { camIdx = (camIdx + 1) % 4; toast(tr('cam_' + camIdx), 'warn'); tut.event('cam'); }
  else if (act === 'reset' && !player.finished && flow === 'run' && !player.pit) { respawn(player, trk); toast(tr('t_reset'), 'warn'); }
  else if (act === 'mute') Aud.toggle();
  else if (act === 'replay') replayStart();
  else if (act === 'pit') { wheelPress('pit'); callPit(); }
  else if (act === 'tyreM' || act === 'tyreP') { wheelPress('tyre'); cycleTyre(act === 'tyreP' ? 1 : -1); }
  else if (act === 'ovt') toggleOvt();
  else if (act === 'drs') drsPress();
  else if (act === 'bbm' || act === 'bbp') adjSetup('bias', act === 'bbp' ? 1 : -1);
  else if (act === 'difm' || act === 'difp') adjSetup('diff', act === 'difp' ? 1 : -1);
  else if (act === 'talk') radioTalk();
});
window.addEventListener('keyup', e => { const k = KBR[e.code]; if (k && MOVE_ACT.includes(k)) keys[k] = false; });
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
  if (on) { if (flow === 'paused' || flow === 'none') return; pause.prev = flow; flow = 'paused'; renderPause('info'); $('#pauseOv').hidden = false; Aud.suspend(); if (window.speechSynthesis) speechSynthesis.cancel(); }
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
      if (c === player) { tut.event('lap'); if (pb && c.lapTimes.length > 1) tut.event('pb'); }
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
  if (race) { wxStep(dt, raceT); rcStep(dt); rcRandomEvent(dt); penStep(dt); if (RC.live) { wxRadio(raceT); if (WX.wet > 0.45) session.rainSeen = true; } }
  for (let i = 0; i < cars.length; i++) {
    const c = cars[i];
    if (c.dnf) { rcIncidents(c, dt); continue; }
    if (session.type === 'race' || session.type === 'demo') { if (!c.isPlayer) aiPitLogic(c, dt); }
    pitEntryCheck(c, trk);
    if (c.fuel > 0 && !c.finished && c.fuelBurn) c.fuel = Math.max(0, c.fuel - c.fuelBurn * c.speed * dt);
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
      } else if (c.pit.stage === 'out' && relS(trk, c.idx) > PIT.sOut - 5) { const dr = c.pit.drive; c.pit = null; c.pitReq = false; if (dr) { c.pitDrive = false; if (c === player) { PEN.dtT = 0; toast(tr('t_dt_served'), 'go'); radioSay('r_pen_served', {}, 2); penNote(tr('t_dt_served')); } } }
    } else if (c.isPlayer && !c.finished) inp = playerInput();
    else if (raceT < (c.ai.react || 0)) inp = { steer: 0, throttle: 0, brake: 0 };
    else { inp = aiInput(c, trk, prof, cars); if (c.finished) inp.throttle *= 0.6; }
    if (race) drsStep(c, dt);
    stepCar(c, inp, dt, trk);
    if (race) rcIncidents(c, dt);
    if (!c.isPlayer && !c.pit && !c.dnf && c.speed < 14 && raceT > 3) { c.stuck += dt; if (c.stuck > 2.2) { if (!c.stuckFlag) { c.stuckFlag = true; rcStranded(c); } respawn(c, trk); } } else if (!c.isPlayer) { c.stuck = 0; if (c.speed > 60) c.stuckFlag = false; }
    lapLogic(c, final);
  }
  collide(cars);
  if (race && player && !player.dnf && RC.live) penContact();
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
    <div class="row"><span>${tr('hud_last')}</span><b id="iLast"></b></div><div class="row"><span>${tr('hud_best')}</span><b id="iBest"></b></div><div class="row"><span>${tr('hud_record')}</span><b id="iRec"></b></div>
    <div class="row x"><span>ERS</span><i class="ers"><u id="iErs"></u></i></div>
    <div class="row x"><span>${tr('hud_bb')}</span><b id="iBB"></b></div><div class="row x"><span>${tr('hud_fuel')}</span><b id="iFuel"></b></div><div class="row x pn" id="iPenRow"><span>${tr('hud_pen')}</span><b id="iPen"></b></div>`;
  const r = $('#rev'); r.innerHTML = ''; revLeds = [];
  for (let i = 0; i < 14; i++) { const d = document.createElement('i'); d.className = i < 7 ? 'g' : i < 11 ? 'r' : 'b'; r.appendChild(d); revLeds.push(d); }
  $('#gearLbl').textContent = tr('hud_gear'); $('#spdUnit').textContent = 'km/h';
  $('#pauseBtn').textContent = tr('btn_pause'); $('#camLbl').textContent = '';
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
  $('#iErs').style.width = Math.round(p.ers * 100) + '%'; $('#iErs').className = p.ovt ? 'on' : '';
  $('#iBB').textContent = Math.round(56 + p.bias * 4) + '% · ' + tr('hud_diff') + ' ' + Math.round(50 + p.diff * 30) + '%';
  $('#iFuel').textContent = OPT.fuel && p.fuel ? p.fuel.toFixed(1) + ' kg' : '–';
  $('#iPenRow').hidden = session.type !== 'race' || !OPT.pen; $('#iPen').textContent = p.penalty ? '+' + p.penalty + ' s' : (PEN.strikes ? '⚠ ' + PEN.strikes : '0');
  wheelHud(p);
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
  $('#camLbl').textContent = tr('cam_label') + ': ' + tr('cam_' + camIdx); $('#race').classList.toggle('cockpit', camIdx === 1);
  hudExtras(); drsHud(); qsTick(); qsHud();
}
function hudExtras() {
  // Wetter
  const wxEl = $('#wx');
  if (session.type === 'race') {
    wxEl.hidden = false;
    const ic = WX.rain > 0.6 ? '⛈' : WX.rain > 0.08 ? '🌧' : WX.wet > 0.25 ? '☁' : '☀';
    const wr = Math.round((WX.wind.dir - player.a) * 57.3 / 15) * 15;
    const html = `<b>${ic}</b> ${tr(wxLabel())} · ${Math.round(WX.temp - 8 * WX.wet)}°C<i><u style="width:${Math.round(WX.wet * 100)}%"></u></i><span class="wnd"><s style="transform:rotate(${wr}deg)">↑</s>${Math.round(WX.wind.spd)} m/s</span>`;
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
  const fb = $('#flagBox'); const wantFlag = session.type === 'race' && PEN.blue && flow === 'run';
  if (fb.hidden === wantFlag) { fb.hidden = !wantFlag; if (wantFlag) fb.innerHTML = `<b>🔵 ${tr('flag_blue')}</b><span>${tr('flag_blue_d')}</span>`; }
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

// ---- Ablaufsteuerung --------------------------------------------------------------------------------------------
let lastLightN = 0, fCheer = false;
function beginPodium() {
  fastForward(); const rk = ranking(); flow = 'podium'; startPodium(rk); Aud.mood('victory'); Aud.sfx('cheer'); setTimeout(() => Aud.sfx('cheer'), 1800);
  $('#race').classList.add('podiumOn'); const o = $('#podOv'); o.hidden = false;
  o.innerHTML = `<h2>${tr('pod_title')}</h2><div class="podl">${rk.slice(0, 3).map((c, i) => `<div style="--tc:${c.ui}"><i>${i + 1}</i><b>${c.drv.first} ${c.drv.last}</b><small>${c.team.name}</small></div>`).join('')}</div><button class="btn pri" id="podGo" type="button">${tr('pod_go')}</button>`;
  $('#podGo').onclick = endPodium; podTimer = setTimeout(endPodium, 14000);
}
let podTimer = 0;
function endPodium() { if (flow !== 'podium') return; clearTimeout(podTimer); $('#race').classList.remove('podiumOn'); $('#podOv').hidden = true; clearPodium(); showSessionResults(); }
function updateFlow(dt) {
  if (flow === 'countdown') {
    cdT += dt;
    const n = clamp(Math.floor((cdT - 1.0) / 0.9) + 1, 0, 5);
    const on = cdT < goAt;
    document.querySelectorAll('#lights i').forEach((l, i) => l.classList.toggle('on', i < n && on));
    if (gl3d) setStartLights(n, on);
    if (n !== lastLightN) { if (n > 0 && on) Aud.beep(440, 0.12); lastLightN = n; }
    if (cdT >= goAt) {
      flow = 'run'; raceT = 0; Aud.beep(880, 0.35); lastLightN = 0; Aud.sfx('lightsout'); crowdCheer(0.8); RC.live = session.type === 'race';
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
    if (finishT > (session.type === 'race' ? 3.4 : 2.0)) { if (session.type === 'race' && !player.dnf && gl3d && session.mode !== 'duel' && !session.lesson) beginPodium(); else showSessionResults(); }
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
        { const tf = performance.now() / 1000; for (const c of cars) if (c.obj && c.obj.userData.fx) updateCarFx(c.obj, tf); }
        updateCrowd(flow === 'paused' ? 0 : dt); updateLandmarks(flow === 'paused' ? 0 : dt); if (player && flow !== 'podium') updateSun(player); if (flow === 'podium') updatePodium(dt);
        updateSCObj(RC.sc, performance.now() / 1000); updateWeather(flow === 'paused' ? 0 : dt, player ? player.speed : 0);
        startLightsTick(dt); for (const c of cars) animateCrew(c.slot, c.pit ? (c.pit.stage === 'service' ? 2 : c.pit.stage === 'in' ? 1 : 0) : c.pitReq ? 1 : 0, raceT, dt);
        if (session.type === 'demo') {
          demoT += dt; const lead = ranking()[0]; cinematicCamera(demoT, lead, trk);
        } else if (flow === 'replay') replayCamera(dt);
        else if (flow === 'podium') podiumCamera();
        else { updateCamera(camIdx, player, flow === 'paused' ? 0.0001 : dt); if (flow === 'run' && player.kerbV > 0.5) SC.cam.position.y += (Math.random() - 0.5) * (camIdx === 1 ? 1.2 : 0.6); }
        renderScene();
      }
      if (flow === 'paused') pmTick(dt);
      if (session.type !== 'demo' && flow !== 'paused') {
        updateHud(); updateMini(); Aud.update(player, cars, dt); radioUpdate(dt); playerRadio(dt); commentUpdate(dt);
        towerT += dt; if (towerT > 0.12) { towerT = 0; updateTower(); }
      }
    }
  }
  requestAnimationFrame(frame);
}
