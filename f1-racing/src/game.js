// ---- Spiel: Menü, Rennablauf, Darstellung, Eingabe, Ton ----------------------
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const pad2 = n => String(n).padStart(2, '0');
function fmtLap(t) { if (!t) return '–:––.–––'; const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(3); }
function fmtTotal(t) { const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60; return (h ? h + ':' + pad2(m) : m) + ':' + (s < 10 ? '0' : '') + s.toFixed(3); }
const lum = hex => { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };

const state = { teamIdx: 0, drvIdx: 0, trackIdx: 0, laps: 3, diff: 1 };
const DIFF = [0.86, 0.93, 0.985];
const POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
const STEP = 1 / 120;
const PROFILE_G = 1350;

// ---- Bestzeiten (nur Komfort) -------------------------------------------------
function getBest(id) { try { return parseFloat(localStorage.getItem('gp.best.' + id)) || 0; } catch (e) { return 0; } }
function setBest(id, t) { try { localStorage.setItem('gp.best.' + id, String(t)); } catch (e) { /* ohne Speicher weiter */ } }

// ---- Auto zeichnen --------------------------------------------------------------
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

// ---- Menü ------------------------------------------------------------------------
const menuEl = $('#menu');
function buildMenu() {
  const tl = $('#teamList');
  TEAMS.forEach((t, i) => {
    const b = el('button', 'item team', `<i class="bar"></i><span class="nm">${t.short}</span><span class="sub">${t.drivers.map(d => d.tla).join(' · ')}</span>`);
    b.type = 'button'; b.style.setProperty('--tc', t.ui); b.dataset.i = i;
    b.onclick = () => { state.teamIdx = i; state.drvIdx = 0; refreshMenu(); };
    tl.appendChild(b);
  });
  const kl = $('#trackList');
  TRACKS.forEach((t, i) => {
    const b = el('button', 'item trk-item', `<span class="no">${pad2(i + 1)}</span><span class="nm">${t.country}</span><span class="sub">${t.city}</span>`);
    b.type = 'button'; b.dataset.i = i;
    b.onclick = () => { state.trackIdx = i; refreshMenu(); };
    kl.appendChild(b);
  });
  $('#lapsSel').onchange = e => { state.laps = +e.target.value; };
  $('#diffSel').onchange = e => { state.diff = +e.target.value; };
  $('#startBtn').onclick = startRace;
}
const previewCache = {};
function previewTrack(i) {
  if (!previewCache[i]) previewCache[i] = buildTrack(TRACKS[i]);
  return previewCache[i];
}
function drawTrackPreview(team) {
  const cv = $('#trackPrev'), g = cv.getContext('2d');
  const trk = previewTrack(state.trackIdx);
  g.clearRect(0, 0, cv.width, cv.height);
  const pw = cv.width - 90, ph = cv.height - 70;
  const sc = Math.min(pw / trk.width, ph / trk.height);
  const ox = (cv.width - trk.width * sc) / 2, oy = (cv.height - trk.height * sc) / 2;
  const X = i => ox + trk.x[i] * sc, Y = i => oy + trk.y[i] * sc;
  g.lineJoin = 'round'; g.lineCap = 'round';
  const path = () => { g.beginPath(); for (let i = 0; i <= trk.N; i += 4) { const k = i % trk.N; i ? g.lineTo(X(k), Y(k)) : g.moveTo(X(k), Y(k)); } g.closePath(); };
  g.strokeStyle = 'rgba(255,255,255,.1)'; g.lineWidth = 15; path(); g.stroke();
  g.strokeStyle = '#2b303b'; g.lineWidth = 11; path(); g.stroke();
  g.strokeStyle = team.ui; g.lineWidth = 3; path(); g.stroke();
  // Start/Ziel
  const sx = X(0), sy = Y(0), a = trk.th[0];
  g.save(); g.translate(sx, sy); g.rotate(a);
  g.fillStyle = '#fff'; g.fillRect(-2, -10, 4, 20);
  g.restore();
  g.fillStyle = '#eef0f5'; g.font = '600 11px "IBM Plex Mono",monospace'; g.textAlign = 'left';
  g.fillText('START/ZIEL', Math.min(cv.width - 90, Math.max(8, sx + 10)), Math.max(14, sy - 14));
}
function refreshMenu() {
  const team = TEAMS[state.teamIdx], drv = team.drivers[state.drvIdx], trk = TRACKS[state.trackIdx];
  menuEl.style.setProperty('--team', team.color === '#0b0c10' ? '#8a93a6' : team.color);
  $('#bigNum').textContent = drv.num;
  document.querySelectorAll('#teamList .item').forEach(b => b.classList.toggle('on', +b.dataset.i === state.teamIdx));
  document.querySelectorAll('#trackList .item').forEach(b => {
    const on = +b.dataset.i === state.trackIdx; b.classList.toggle('on', on);
    if (on && b.dataset.seen !== '1') { b.dataset.seen = '1'; }
  });
  const cards = $('#driverCards'); cards.innerHTML = '';
  const pct = (v, lo) => Math.round(clamp((v - lo) / 0.14, 0, 1) * 100);
  team.drivers.forEach((d, i) => {
    const b = el('button', 'card' + (i === state.drvIdx ? ' on' : ''),
      `<span class="n">${d.num}</span>
       <span class="who"><small>${d.first}</small><b>${d.last}</b></span>
       <span class="meta">${d.nat}${d.champion ? ' <span class="champ">★ Weltmeister</span>' : ''}</span>
       <span class="bars">Auto<i><b style="width:${pct(team.pace, 0.84)}%"></b></i>Fahrer<i><b style="width:${pct(d.skill, 0.85)}%"></b></i></span>`);
    b.type = 'button'; b.onclick = () => { state.drvIdx = i; refreshMenu(); };
    cards.appendChild(b);
  });
  const best = getBest(trk.id);
  $('#trackInfo').innerHTML = `<h3>${trk.country}</h3><p>${trk.circuit}, ${trk.city}</p>
    <dl><dt>Länge</dt><dd>${trk.km.toFixed(3)} km</dd></dl><dl><dt>Kurven</dt><dd>${trk.turns}</dd></dl><dl><dt>Dein Rekord</dt><dd>${best ? fmtLap(best) : '–'}</dd></dl>`;
  $('#lapsSel').value = state.laps; $('#diffSel').value = state.diff;
  drawTrackPreview(team);
  const sel = $('#trackList .item.on'); if (sel) sel.scrollIntoView({ block: 'nearest' });
}
let menuT = 0;
function drawCarPreview(t) {
  const cv = $('#carPrev'), g = cv.getContext('2d');
  const team = TEAMS[state.teamIdx], drv = team.drivers[state.drvIdx];
  g.clearRect(0, 0, cv.width, cv.height);
  g.save(); g.translate(cv.width / 2, cv.height / 2 + 8); g.rotate(-0.13 + Math.sin(t * 0.8) * 0.025); g.scale(8.6, 8.6);
  carShape(g, team.color, team.accent, drv.num, Math.sin(t * 1.3) * 0.25);
  g.restore();
}

// ---- Rennzustand ------------------------------------------------------------------
let trk = null, prof = null, cars = [], player = null, mode = 'menu';
let raceT = 0, cdT = 0, goAt = 0, finishT = 0, acc = 0, lastTs = 0, fastest = { t: 0, car: null };
let particles = [];
const cam = { x: 0, y: 0, z: 0.7 };
const keys = {}, touch = {};
const cv = $('#cv'), ctx = cv.getContext('2d');
let W = 0, H = 0, DPR = 1;

function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  W = cv.clientWidth; H = cv.clientHeight;
  if (!W || !H) return;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
}
window.addEventListener('resize', resize);

function buildChunks(t) {
  const CH = 18, N = t.N, out = [];
  for (let s = 0; s < N; s += CH) {
    const p = new Path2D(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let k = 0; k <= CH; k++) {
      const i = (s + k) % N, x = t.x[i], y = t.y[i];
      k ? p.lineTo(x, y) : p.moveTo(x, y);
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    out.push({ p, x0, y0, x1, y1, off: s * t.ds });
  }
  t.chunks = out;
}
let miniBase = null;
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
  miniBase = { c, sc, ox, oy };
}

function startRace() {
  const team = TEAMS[state.teamIdx], drv = team.drivers[state.drvIdx];
  Aud.init();
  trk = buildTrack(TRACKS[state.trackIdx]); buildChunks(trk); buildMini(trk);
  trk.best = getBest(trk.id);
  prof = buildSpeedProfile(trk, PROFILE_G, 700, 640);
  cars = []; player = null;
  let id = 0;
  for (const t of TEAMS) for (const d of t.drivers) {
    const perf = t.pace * 0.55 + d.skill * 0.45;
    const c = makeCar({ id: id++, team: t, drv: d, perf, isPlayer: t === team && d === drv });
    c.ai.skill = DIFF[state.diff] * (0.965 + 0.035 * c.k) + (Math.random() - 0.5) * 0.012;
    c.ai.lane = (Math.random() * 2 - 1);
    c.ai.react = Math.random() * 0.3;
    c.maxLap = -1;
    if (c.isPlayer) player = c;
    cars.push(c);
  }
  const order = cars.slice().sort((a, b) => (b.perf + Math.random() * 0.04) - (a.perf + Math.random() * 0.04));
  order.forEach((c, i) => {
    const row = Math.floor(i / 2), side = i % 2 ? 1 : -1;
    c.grid = i + 1;
    placeCar(c, trk, 70 + row * 56 + (side > 0 ? 28 : 0), side * trk.w * 0.2);
  });
  raceT = 0; cdT = 0; acc = 0; particles = []; fastest = { t: 0, car: null };
  goAt = 5.6 + Math.random() * 1.2;
  cam.x = player.x; cam.y = player.y; cam.z = 0.8;
  buildTower(); buildRev();
  $('#menu').hidden = true; $('#results').hidden = true; $('#race').hidden = false; $('#pauseOv').hidden = true;
  $('#lights').hidden = false; $('#grid').hidden = false;
  document.querySelectorAll('#lights i').forEach(i => i.classList.remove('on'));
  $('#grid').textContent = 'Startplatz ' + player.grid + ' von ' + cars.length;
  mode = 'countdown';
  resize();
  toastClear();
}

function toMenu() {
  mode = 'menu';
  Aud.stop();
  $('#race').hidden = true; $('#results').hidden = true; $('#menu').hidden = false;
  refreshMenu();
}

// ---- Eingabe --------------------------------------------------------------------------
const KEYMAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'brake', KeyS: 'brake', Space: 'brake' };
window.addEventListener('keydown', e => {
  const k = KEYMAP[e.code];
  if (k && mode !== 'menu' && mode !== 'results') { keys[k] = true; e.preventDefault(); }
  if (e.repeat) return;
  if (e.code === 'KeyP' || e.code === 'Escape') { if (mode === 'race' || mode === 'countdown' || mode === 'finish') pause(true); else if (mode === 'paused') pause(false); }
  else if (e.code === 'KeyR' && (mode === 'race') && player && !player.finished) { respawn(player, trk); toast('Zurück auf der Strecke', 'warn'); }
  else if (e.code === 'KeyM') { Aud.toggle(); }
  else if (e.code === 'Enter' && mode === 'menu' && document.activeElement && document.activeElement.tagName !== 'BUTTON' && document.activeElement.tagName !== 'SELECT') startRace();
});
window.addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) keys[k] = false; });
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; if (mode === 'race' || mode === 'countdown') pause(true); });
document.querySelectorAll('.tb').forEach(b => {
  const k = b.dataset.k;
  const on = e => { touch[k] = true; b.classList.add('on'); e.preventDefault(); };
  const off = () => { touch[k] = false; b.classList.remove('on'); };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off);
});
if (window.matchMedia && matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');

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
  if (on) { if (mode === 'paused') return; pause.prev = mode; mode = 'paused'; $('#pauseOv').hidden = false; Aud.suspend(); }
  else { mode = pause.prev || 'race'; $('#pauseOv').hidden = true; lastTs = performance.now(); Aud.resume(); }
}
$('#pauseBtn').onclick = () => pause(mode !== 'paused');
$('#resumeBtn').onclick = () => pause(false);
$('#restartBtn').onclick = () => { $('#pauseOv').hidden = true; startRace(); };
$('#quitBtn').onclick = () => { $('#pauseOv').hidden = true; toMenu(); };

// ---- Simulation -----------------------------------------------------------------------
function lapLogic(c, final) {
  const li = Math.floor(c.prog / trk.L);
  if (li > c.maxLap) {
    c.maxLap = li;
    if (li >= 1 && !c.finished) {
      const t = raceT - (c.prog - li * trk.L) / Math.max(60, c.speed);
      const lt = t - c.lapStart; c.lapStart = t; c.lastLap = lt; c.lapTimes.push(lt);
      if (!c.bestLap || lt < c.bestLap) c.bestLap = lt;
      if (!fastest.t || lt < fastest.t) {
        fastest = { t: lt, car: c };
        if (!final && li >= 1) toast('Schnellste Runde', 'purple', c.tla + ' · ' + fmtLap(lt));
      } else if (!final && c === player && lt <= c.bestLap) toast('Persönliche Bestzeit', 'go', fmtLap(lt));
      if (li >= state.laps) { c.finished = true; c.finishT = t; c.lap = state.laps; }
    }
    c.lap = Math.min(state.laps, Math.max(1, li + 1));
  }
}

function simStep(dt, final) {
  for (let i = 0; i < cars.length; i++) {
    const c = cars[i];
    let inp;
    if (c.isPlayer && !c.finished) inp = playerInput();
    else if (raceT < (c.ai.react || 0)) inp = { steer: 0, throttle: 0, brake: 0 };
    else inp = aiInput(c, trk, prof, cars);
    if (c.finished && c.isPlayer) { inp = aiInput(c, trk, prof, cars); inp.throttle *= 0.5; }
    stepCar(c, inp, dt, trk);
    if (!c.isPlayer && c.speed < 14 && raceT > 3) { c.stuck += dt; if (c.stuck > 2.2) respawn(c, trk); } else if (!c.isPlayer) c.stuck = 0;
    lapLogic(c, final);
  }
  collide(cars);
  raceT += dt;
}

function ranking() {
  return cars.slice().sort((a, b) => {
    if (a.finished && b.finished) return a.finishT - b.finishT;
    if (a.finished) return -1; if (b.finished) return 1;
    return b.prog - a.prog;
  });
}

function fastForward() {
  let guard = 0;
  while (cars.some(c => !c.finished) && guard++ < 120 * 420) simStep(STEP, true);
}

// ---- Turm / HUD -----------------------------------------------------------------------
let towerRows = [], revLeds = [];
function buildTower() {
  const t = $('#tower'); t.innerHTML = '<div class="hd"><span>Rennen</span><span>Abstand</span></div>';
  towerRows = [];
  for (let i = 0; i < cars.length; i++) {
    const r = el('div', 'tr', '<span class="p"></span><i class="tc"></i><span class="t"></span><span class="nm"></span><span class="g"></span>');
    t.appendChild(r); towerRows.push(r);
  }
  const inf = $('#info');
  inf.innerHTML = `<div class="trkname">${trk.def.country} · ${trk.def.city}</div><div class="lap" id="iLap"></div><div class="cur" id="iCur"></div>
    <div class="row"><span>Letzte</span><b id="iLast"></b></div><div class="row"><span>Beste</span><b id="iBest"></b></div><div class="row"><span>Rekord</span><b id="iRec"></b></div>`;
}
function buildRev() {
  const r = $('#rev'); r.innerHTML = '';
  revLeds = [];
  for (let i = 0; i < 14; i++) { const d = document.createElement('i'); d.className = i < 7 ? 'g' : i < 11 ? 'r' : 'b'; r.appendChild(d); revLeds.push(d); }
}
function updateTower() {
  const rk = ranking(), leader = rk[0];
  const rows = Math.max(5, Math.min(22, Math.floor((H - 120) / 21)));
  const idx = rk.indexOf(player);
  let show = rk.slice(0, rows);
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
    let g = '';
    if (pos === 1) g = c.finished ? 'Ziel' : '';
    else if (c.finished && leader.finished) g = '+' + (c.finishT - leader.finishT).toFixed(1);
    else { const d = leader.prog - c.prog; g = d > trk.L * 0.98 ? '+' + Math.floor(d / trk.L) + ' Rd' : '+' + (d / 420).toFixed(1); }
    r.children[4].textContent = g;
  });
}
function updateHud() {
  const p = player;
  const sp = Math.max(0, Math.round(Math.abs(p.vf) * U2KMH));
  $('#spd').textContent = sp;
  const fr = clamp(p.speed / p.vmax, 0, 1), g = Math.min(8, Math.floor(fr * 8) + 1);
  const within = clamp((fr * 8) % 1, 0, 1);
  $('#gear').firstChild.nodeValue = p.vf < -5 ? 'R' : (p.speed < 8 ? 'N' : g);
  const rpm = p.speed < 8 ? 0.15 + 0.5 * p.throttle : 0.5 + 0.5 * within;
  revLeds.forEach((d, i) => d.classList.toggle('on', i / revLeds.length < rpm));
  $('#pTh').style.width = Math.round(p.throttle * 100) + '%'; $('#pBr').style.width = Math.round(p.brake * 100) + '%';
  const cur = mode === 'race' || mode === 'finish' ? raceT - p.lapStart : 0;
  $('#iLap').innerHTML = `Runde ${Math.min(state.laps, Math.max(1, Math.floor(Math.max(0, p.prog) / trk.L) + 1))}<small> / ${state.laps}</small>`;
  $('#iCur').textContent = fmtLap(p.finished ? p.lastLap : cur);
  $('#iLast').textContent = fmtLap(p.lastLap); $('#iBest').textContent = fmtLap(p.bestLap); $('#iRec').textContent = fmtLap(trk.best);
  $('#wrong').hidden = !(p.wrong && mode === 'race');
}
let toastTimer = 0;
function toast(text, cls, sub) {
  const t = $('#toast'); t.className = 'hud show ' + (cls || ''); t.innerHTML = text + (sub ? `<small>${sub}</small>` : '');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
}
function toastClear() { $('#toast').className = 'hud'; }

// ---- Ablaufsteuerung --------------------------------------------------------------------
function updateMode(dt) {
  if (mode === 'countdown') {
    cdT += dt;
    const lights = document.querySelectorAll('#lights i');
    const n = clamp(Math.floor((cdT - 1.0) / 0.9) + 1, 0, 5);
    lights.forEach((l, i) => l.classList.toggle('on', i < n && cdT < goAt));
    if (n !== updateMode.n) { if (n > 0 && n <= 5 && cdT < goAt) Aud.beep(440, 0.12); updateMode.n = n; }
    if (cdT >= goAt) {
      mode = 'race'; raceT = 0; Aud.beep(880, 0.35);
      $('#lights').hidden = true; $('#grid').hidden = true; toast('Los!', 'go');
    }
  }
}
updateMode.n = 0;

function checkFinish() {
  if (mode === 'race' && player.finished) {
    mode = 'finish'; finishT = 0;
    toast('Zielflagge', 'warn', 'Platz ' + (ranking().indexOf(player) + 1));
  }
}

function showResults() {
  mode = 'results'; Aud.stop();
  fastForward();
  const rk = ranking(), lead = rk[0];
  const myPos = rk.indexOf(player) + 1;
  if (player.bestLap && (!trk.best || player.bestLap < trk.best)) { setBest(trk.id, player.bestLap); }
  const fl = cars.filter(c => c.bestLap).sort((a, b) => a.bestLap - b.bestLap)[0];
  const r = $('#results'); r.style.setProperty('--team', player.color === '#0b0c10' ? '#8a93a6' : player.color);
  const pod = [1, 0, 2].map(i => rk[i]);
  const cls = ['p2', 'p1', 'p3'];
  const podHtml = pod.map((c, k) => `<div class="pod ${cls[k]}" style="--tc:${c.ui}"><span class="pp">P${rk.indexOf(c) + 1}</span><b>${c.drv.last}</b><small>#${c.num} · ${c.team.short}</small><small>${fmtTotal(c.finishT)}</small></div>`).join('');
  const rows = rk.map((c, i) => {
    const gap = i === 0 ? fmtTotal(c.finishT) : (c.finished ? '+' + (c.finishT - lead.finishT).toFixed(3) : 'Ausgefallen');
    return `<tr class="${c === player ? 'me' : ''}" style="--tc:${c.ui}"><td class="tc"><i></i></td><td>${i + 1}</td><td>#${c.num}</td><td>${c.drv.first} ${c.drv.last}</td><td>${c.team.short}</td><td>${gap}</td><td class="${c === fl ? 'fl' : ''}">${fmtLap(c.bestLap)}</td><td>${POINTS[i] || '–'}</td></tr>`;
  }).join('');
  const nice = ['', 'Sieg!', 'Zweiter Platz', 'Podium'][myPos] || ('Platz ' + myPos);
  const rec = player.bestLap && (!trk.best || player.bestLap < trk.best) ? ' · neuer Streckenrekord' : '';
  r.innerHTML = `<div class="res"><h1>${nice}</h1>
    <p class="sub">${trk.def.country} · ${trk.def.circuit} · ${state.laps} Runden · ${player.drv.first} ${player.drv.last}, ${player.team.name} · beste Runde ${fmtLap(player.bestLap)}${rec}</p>
    <div class="podium">${podHtml}</div>
    <div class="tblwrap"><table class="tbl"><thead><tr><th></th><th>Pos</th><th>Nr</th><th>Fahrer</th><th>Team</th><th>Zeit</th><th>Beste</th><th>Pkt</th></tr></thead><tbody>${rows}</tbody></table></div>
    <div class="btns"><button class="btn pri" id="rAgain" type="button">Nochmal fahren</button><button class="btn" id="rNext" type="button">Nächste Strecke</button><button class="btn" id="rMenu" type="button">Zur Auswahl</button></div></div>`;
  $('#race').hidden = true; r.hidden = false; r.scrollTop = 0;
  $('#rAgain').onclick = startRace;
  $('#rNext').onclick = () => { state.trackIdx = (state.trackIdx + 1) % TRACKS.length; startRace(); };
  $('#rMenu').onclick = toMenu;
}

// ---- Zeichnen ------------------------------------------------------------------------------
const GRASS = '#2f6a3e', SAND = '#c7b48c', WALLC = '#e8eaee';
function drawTrack(g, vx0, vy0, vx1, vy1) {
  const W2 = trk.w, vis = [];
  const m = W2 / 2 + 150;
  for (const c of trk.chunks) if (c.x1 + m > vx0 && c.x0 - m < vx1 && c.y1 + m > vy0 && c.y0 - m < vy1) vis.push(c);
  g.lineJoin = 'round'; g.lineCap = 'round'; g.setLineDash([]);
  const layer = (w, col) => { g.lineWidth = w; g.strokeStyle = col; for (const c of vis) g.stroke(c.p); };
  layer(W2 + 2 * (WALL + 10), WALLC);
  g.lineCap = 'butt'; g.setLineDash([34, 34]); g.lineWidth = W2 + 2 * (WALL + 10); g.strokeStyle = '#d4242b';
  for (const c of vis) { g.lineDashOffset = -c.off; g.stroke(c.p); }
  g.setLineDash([]); g.lineCap = 'round';
  layer(W2 + 2 * WALL, SAND);
  layer(W2 + 2 * GRASS_END, GRASS);
  layer(W2 + 2 * KERB, '#f1f1f1');
  g.lineCap = 'butt'; g.setLineDash([22, 22]); g.lineWidth = W2 + 2 * KERB; g.strokeStyle = '#d4242b';
  for (const c of vis) { g.lineDashOffset = -c.off; g.stroke(c.p); }
  g.setLineDash([]); g.lineCap = 'round';
  layer(W2, '#3a3d45');
}
function drawStart(g) {
  const i0 = 0, x = trk.x[i0], y = trk.y[i0], a = trk.th[i0];
  g.save(); g.translate(x, y); g.rotate(a);
  const sq = 10, cols = Math.floor(trk.w / sq);
  for (let r = 0; r < 2; r++) for (let c = 0; c < cols; c++) {
    g.fillStyle = (r + c) % 2 ? '#111' : '#f5f5f5';
    g.fillRect(-sq + r * sq, -trk.w / 2 + c * sq, sq, sq);
  }
  g.restore();
  g.lineWidth = 1.6; g.strokeStyle = 'rgba(255,255,255,.7)';
  for (let i = 0; i < 22; i++) {
    const row = Math.floor(i / 2), side = i % 2 ? 1 : -1;
    const s = 70 + row * 56 + (side > 0 ? 28 : 0), li = (((trk.N - Math.round(s / trk.ds)) % trk.N) + trk.N) % trk.N;
    const lat = side * trk.w * 0.2;
    g.save(); g.translate(trk.x[li] + trk.nx[li] * lat, trk.y[li] + trk.ny[li] * lat); g.rotate(trk.th[li]);
    g.beginPath(); g.moveTo(-26, -13); g.lineTo(-26, 13); g.moveTo(-26, -13); g.lineTo(-18, -13); g.moveTo(-26, 13); g.lineTo(-18, 13); g.stroke();
    g.restore();
  }
}
function spawnFx(c, dt) {
  if (particles.length > 260) return;
  if ((c.surf === 'grass' || c.surf === 'gravel') && c.speed > 70 && Math.random() < dt * 60 * 0.6) {
    const col = c.surf === 'grass' ? '#6d9a4c' : '#d9c79a';
    particles.push({ x: c.x - Math.cos(c.a) * 18, y: c.y - Math.sin(c.a) * 18, vx: (Math.random() - .5) * 60 - c.vx * 0.1, vy: (Math.random() - .5) * 60 - c.vy * 0.1, life: 0.6, max: 0.6, r: 3 + Math.random() * 3, col });
  }
  if (c.wall > 0 && Math.random() < 0.8) {
    particles.push({ x: c.x, y: c.y, vx: (Math.random() - .5) * 260, vy: (Math.random() - .5) * 260, life: 0.35, max: 0.35, r: 1.6, col: '#ffb43a' });
  }
}
function render(dt) {
  if (!W || !H) return;
  const p = player;
  const base = clamp(Math.min(W, H) / 820, 0.55, 1.35);
  const tz = base * (0.95 - 0.42 * Math.min(1, p.speed / 640));
  cam.z += (tz - cam.z) * Math.min(1, dt * 2.5);
  const tx = p.x + p.vx * 0.32, ty = p.y + p.vy * 0.32;
  const k = Math.min(1, dt * 7);
  cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = '#245233'; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2, H / 2); ctx.scale(cam.z, cam.z); ctx.translate(-cam.x, -cam.y);
  const hw = W / 2 / cam.z + 40, hh = H / 2 / cam.z + 40;
  drawTrack(ctx, cam.x - hw, cam.y - hh, cam.x + hw, cam.y + hh);
  drawStart(ctx);
  // Partikel
  for (let i = particles.length - 1; i >= 0; i--) {
    const q = particles[i]; q.life -= dt; if (q.life <= 0) { particles.splice(i, 1); continue; }
    q.x += q.vx * dt; q.y += q.vy * dt;
    ctx.globalAlpha = Math.max(0, q.life / q.max) * 0.8; ctx.fillStyle = q.col;
    ctx.beginPath(); ctx.arc(q.x, q.y, q.r * (q.col === '#ffb43a' ? 1 : 2 - q.life / q.max), 0, 6.283); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const c of cars) {
    if (c === p) continue;
    if (c.x < cam.x - hw - 60 || c.x > cam.x + hw + 60 || c.y < cam.y - hh - 60 || c.y > cam.y + hh + 60) continue;
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.a); carShape(ctx, c.color, c.accent, c.num, c.steer); ctx.restore();
  }
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); carShape(ctx, p.color, p.accent, p.num, p.steer);
  ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 1.6; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.ellipse(0, 0, 29, 14.5, 0, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
  ctx.restore();
  ctx.restore();
  // Minimap
  const m = $('#miniCv').getContext('2d');
  m.clearRect(0, 0, 190, 150); m.drawImage(miniBase.c, 0, 0);
  for (const c of cars) {
    if (c === p) continue;
    m.fillStyle = c.ui; m.beginPath(); m.arc(miniBase.ox + c.x * miniBase.sc, miniBase.oy + c.y * miniBase.sc, 2.4, 0, 6.283); m.fill();
  }
  m.fillStyle = '#ffd60a'; m.strokeStyle = '#000'; m.lineWidth = 1.2; m.beginPath(); m.arc(miniBase.ox + p.x * miniBase.sc, miniBase.oy + p.y * miniBase.sc, 4, 0, 6.283); m.fill(); m.stroke();
}

// ---- Ton ------------------------------------------------------------------------------------
const Aud = {
  ctx: null, on: true, o1: null, o2: null, f: null, g: null, master: null,
  init() {
    if (this.ctx) { this.resume(); return; }
    try {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      const c = this.ctx = new A();
      this.master = c.createGain(); this.master.gain.value = this.on ? 0.5 : 0; this.master.connect(c.destination);
      this.f = c.createBiquadFilter(); this.f.type = 'lowpass'; this.f.frequency.value = 900; this.f.Q.value = 2;
      this.g = c.createGain(); this.g.gain.value = 0.0;
      this.o1 = c.createOscillator(); this.o1.type = 'sawtooth'; this.o2 = c.createOscillator(); this.o2.type = 'square';
      const g2 = c.createGain(); g2.gain.value = 0.35;
      this.o1.connect(this.f); this.o2.connect(g2); g2.connect(this.f);
      this.f.connect(this.g); this.g.connect(this.master);
      this.o1.start(); this.o2.start();
    } catch (e) { this.ctx = null; }
  },
  update(p) {
    if (!this.ctx || !p) return;
    const t = this.ctx.currentTime;
    const fr = clamp(p.speed / p.vmax, 0, 1), within = clamp((fr * 8) % 1, 0, 1);
    const rpm = p.speed < 8 ? 0.15 + 0.5 * p.throttle : 0.45 + 0.55 * within;
    const f = 70 + rpm * 330;
    this.o1.frequency.setTargetAtTime(f, t, 0.04); this.o2.frequency.setTargetAtTime(f * 0.5, t, 0.04);
    this.f.frequency.setTargetAtTime(500 + rpm * 1400 + p.throttle * 700, t, 0.05);
    this.g.gain.setTargetAtTime(mode === 'race' || mode === 'countdown' || mode === 'finish' ? 0.07 + p.throttle * 0.08 : 0, t, 0.06);
  },
  beep(freq, dur) {
    if (!this.ctx || !this.on) return;
    try {
      const c = this.ctx, o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.value = freq; g.gain.value = 0.0001;
      o.connect(g); g.connect(c.destination);
      const t = c.currentTime; g.gain.exponentialRampToValueAtTime(0.18, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.start(t); o.stop(t + dur + 0.05);
    } catch (e) { /* kein Ton */ }
  },
  toggle() { this.on = !this.on; if (this.master) this.master.gain.value = this.on ? 0.5 : 0; if (mode !== 'menu') toast(this.on ? 'Ton an' : 'Ton aus', 'warn'); },
  suspend() { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {}); },
  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); },
  stop() { if (this.g && this.ctx) this.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05); },
};

// ---- Hauptschleife ------------------------------------------------------------------------
let towerT = 0;
function frame(ts) {
  const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000)); lastTs = ts;
  if (mode === 'menu') { menuT += dt; drawCarPreview(menuT); }
  else if (mode === 'countdown' || mode === 'race' || mode === 'finish') {
    acc += dt;
    let n = 0;
    while (acc >= STEP && n++ < 12) {
      if (mode === 'race' || mode === 'finish') simStep(STEP, false);
      acc -= STEP;
    }
    updateMode(dt);
    if (mode === 'finish') { finishT += dt; if (finishT > 3.2) showResults(); }
    checkFinish();
    if (mode !== 'results') {
      for (const c of cars) spawnFx(c, dt);
      render(dt);
      updateHud(); Aud.update(player);
      towerT += dt; if (towerT > 0.12) { towerT = 0; updateTower(); }
    }
  } else if (mode === 'paused' && trk) { render(0.0001); }
  requestAnimationFrame(frame);
}

function boot(data) {
  if (data && data.sel) Object.assign(state, data.sel);
  state.teamIdx = clamp(state.teamIdx | 0, 0, TEAMS.length - 1); state.trackIdx = clamp(state.trackIdx | 0, 0, TRACKS.length - 1);
  state.drvIdx = clamp(state.drvIdx | 0, 0, 1);
  buildMenu(); refreshMenu();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (mode === 'menu') refreshMenu(); });
  lastTs = performance.now(); requestAnimationFrame(frame);
}
if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => ({ sel: state }));
if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(boot);
else boot((window.claude && window.claude.hot && window.claude.hot.data) || {});
