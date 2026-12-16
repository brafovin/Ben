// ---- OPEN WORLD · Teil 5: HUD, Minikarte, Weltkarte, Menüs, Einstellungen, Registrierung ----------------------------------------------------
function owBuildHud() {
  const h = $('#owHud'); h.innerHTML = `
  <div class="ow-tl"><div id="owClock" class="ow-pill"></div><div id="owCoins" class="ow-pill gold"></div><div id="owWx" class="ow-pill"></div></div>
  <canvas id="owMini" class="ow-mini" width="180" height="180"></canvas>
  <div id="owWp" class="ow-wp" hidden></div>
  <div id="owAct" class="ow-act" hidden></div>
  <div id="owPrompt" class="ow-prompt" hidden></div>
  <div id="owSpd" class="ow-spd" hidden><b id="owKmh">0</b><small>km/h</small><div class="bar"><i id="owRpm"></i></div><div class="dmg"><i id="owDmg"></i></div><span id="owVn"></span></div>
  <div class="ow-keys"><button class="btn" id="owBM" type="button">🗺 M</button><button class="btn" id="owBJ" type="button">📋 J</button><button class="btn" id="owBP" type="button">⏸ Esc</button></div>`;
  $('#owOv').insertAdjacentHTML('beforeend', '<div id="owFlash" class="ow-flash"></div>');
  $('#owBM').onclick = owOpenMap; $('#owBJ').onclick = owOpenActs; $('#owBP').onclick = owPause; OW.rs();
}
const owWeatherName = () => { const W = OW.WX[OW.wx]; return W ? W.ic + ' ' + owT(W.n) : ''; };
function owHud(dt) {
  OW.hT = (OW.hT || 0) - dt; const h = $('#owHud'); if (!h) return; h.style.display = OW.save.cfg.hud ? '' : 'none';
  if (OW.hT > 0) { owMini(); return; } OW.hT = 0.1;
  const sv = OW.save, p = OW.pl, v = OW.veh, t = sv.time, hh = Math.floor(t), mm = Math.floor((t - hh) * 60), S = owSeasonCol[OW.season];
  $('#owClock').textContent = '🕒 ' + String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0') + ' · ' + MZ(S[4], S[5]); $('#owWx').textContent = owWeatherName() + ' · ' + Math.round(OW.windSpd * 3.6) + ' km/h ' + MZ('Wind', 'wind');
  const pr = $('#owPrompt'), tg = OW.target; if (tg && !OW.modals.length && !OW.lift) { pr.hidden = false; pr.innerHTML = `<kbd>E</kbd> ${owT(tg.label)}`; } else pr.hidden = true;
  const sp = $('#owSpd'); if (p.mode === 'car' && v) { sp.hidden = false; $('#owKmh').textContent = Math.round(Math.abs(v.speed) * 3.6); $('#owRpm').style.width = Math.min(100, Math.abs(v.speed) / v.stats.top * 100) + '%'; $('#owDmg').style.width = sv.veh[v.type].dmg + '%'; $('#owVn').textContent = owT(OW.VEH[v.type].n) + ' · ' + MZ('Schaden', 'Dmg') + ' ' + Math.round(sv.veh[v.type].dmg) + '%'; } else sp.hidden = true;
  // Wegpunkt
  const wp = $('#owWp'); if (OW.wp) { const d = Math.hypot(OW.wp.x - p.x, OW.wp.z - p.z); let a = Math.atan2(OW.wp.x - p.x, OW.wp.z - p.z) - (p.mode === 'car' && v ? v.h : p.yaw); wp.hidden = false; wp.innerHTML = `<i style="transform:rotate(${(-a * 180 / Math.PI).toFixed(0)}deg)">➤</i><span>${OW.wp.label || ''} · ${d > 1000 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m'}</span>`; wp.firstChild.style.transform = `rotate(${(-a * 180 / Math.PI - 90).toFixed(0)}deg)`; } else wp.hidden = true;
  // Aktivität
  const ac = $('#owAct'), a = OW.act; if (a) {
    ac.hidden = false; let s = ''; const A = OW.ACTS.find(x => x.id === a.id);
    if (a.id === 'race') s = a.cd > 0 ? `<b>${Math.ceil(a.cd)}</b>` : `${MZ('Checkpoint', 'Checkpoint')} ${a.i + 1}/${a.cps.length} · ${owFmtT(OW.clock - a.t0)}<br>${a.rivals.map((r, i) => `<span>${['🔵', '🟡', '🟢'][i]} ${r.done ? '✓' : Math.round(r.s / r.spd * 0 + (1 - Math.max(0, r.s) / 5000) * 100) + '%'}</span>`).join(' ')}`;
    else if (a.id === 'drift') s = `${MZ('Zeit', 'Time')} ${Math.ceil(a.t)} s · <b>${Math.round(a.score)}</b> ${a.on ? '🔥 ×' + a.combo.toFixed(1) : ''}`;
    else if (a.id === 'lap') s = `${MZ('Runde', 'Lap')} ${Math.min(3, a.laps.length + 1)}/3 · ${a.t0 >= 0 ? owFmtT(OW.clock - a.t0) : MZ('Start-Linie queren', 'Cross the line')} ${a.laps.length ? '· ' + MZ('Beste', 'Best') + ' ' + owFmtT(Math.min(...a.laps)) : ''}`;
    else if (a.id === 'scout') s = `${MZ('Kurve', 'Corner')} ${a.i + 1}/${a.cps.length}`;
    else if (a.id === 'test') s = a.phase === 0 ? `${a.started ? owFmtT(OW.clock - a.t0) : MZ('Gas geben!', 'Floor it!')} · ${a.t100 ? '0–100: ' + a.t100.toFixed(2) + ' s' : ''}` : MZ('Bremsen!', 'Brake!');
    else if (a.id === 'photo') s = MZ('Ziel: ', 'Target: ') + OW.PH[a.i][1] + ' (' + (OW.save.st.photos) + ' 📷)';
    ac.innerHTML = `<small>${A ? A.ic + ' ' + owT(A.n) : ''}</small><div>${s}</div><button class="btn" id="owAbort" type="button">✕</button>`; const ab = $('#owAbort'); if (ab) ab.onclick = () => { const x = OW.act; if (x && x.rivals) x.rivals.forEach(r => OW.S.remove(r.m)); OW.act = null; OW.wp = null; owToast(MZ('Aktivität abgebrochen', 'Activity cancelled')); };
  } else ac.hidden = true;
  owMini();
}
function owMini() {
  const c = $('#owMini'); if (!c) return; OW.mT = (OW.mT || 0) - 0.016; const g = c.getContext('2d'), W = c.width, p = OW.pl, v = OW.veh, S = 520, k = W / S, hd = p.mode === 'car' && v ? v.h : p.yaw;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, W); g.fillStyle = 'rgba(10,13,18,.78)'; g.beginPath(); g.arc(W / 2, W / 2, W / 2, 0, 6.3); g.fill(); g.save(); g.beginPath(); g.arc(W / 2, W / 2, W / 2 - 2, 0, 6.3); g.clip(); g.translate(W / 2, W / 2); g.rotate(hd); g.scale(1, -1); // Karte dreht mit Blickrichtung (vorne = oben)
  const sx = x => (x - p.x) * k, sz = z => (z - p.z) * k; // x → rechts? (Spiegelung durch Rotation)
  g.strokeStyle = '#4a5160'; g.lineWidth = 3; const x0 = p.x - S, x1 = p.x + S, z0 = p.z - S, z1 = p.z + S;
  for (let a = Math.ceil(x0 / 400) * 400; a <= x1; a += 400) { g.beginPath(); g.moveTo(-sx(a), sz(z0)); g.lineTo(-sx(a), sz(z1)); g.stroke(); } for (let a = Math.ceil(z0 / 400) * 400; a <= z1; a += 400) { g.beginPath(); g.moveTo(-sx(x0), sz(a)); g.lineTo(-sx(x1), sz(a)); g.stroke(); }
  g.lineWidth = 1.5; if (Math.abs(p.x) < 800 && Math.abs(p.z) < 800) { for (let a = -500; a <= 500; a += 100) { g.beginPath(); g.moveTo(-sx(a), sz(-500)); g.lineTo(-sx(a), sz(500)); g.stroke(); g.beginPath(); g.moveTo(-sx(-500), sz(a)); g.lineTo(-sx(500), sz(a)); g.stroke(); } }
  if (OW.track) { g.strokeStyle = '#8a93a0'; g.lineWidth = 3; g.beginPath(); OW.track.pts.forEach((q, i) => { const X = -sx(q[0]), Z = sz(q[1]); i ? g.lineTo(X, Z) : g.moveTo(X, Z); }); g.closePath(); g.stroke(); }
  g.font = '15px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const P of OW.POIS) { const X = -sx(P.x), Z = sz(P.z); if (Math.abs(X) < W && Math.abs(Z) < W) g.fillText(P.ic, X, Z); }
  if (OW.wp) { g.fillStyle = '#ffd60a'; g.beginPath(); g.arc(-sx(OW.wp.x), sz(OW.wp.z), 5, 0, 6.3); g.fill(); }
  g.fillStyle = '#e8002d'; OW.traffic.forEach(t => { if (t.on) g.fillRect(-sx(t.x) - 1.5, sz(t.z) - 1.5, 3, 3); });
  g.restore(); g.fillStyle = '#ffd60a'; g.beginPath(); g.moveTo(W / 2, W / 2 - 9); g.lineTo(W / 2 + 6, W / 2 + 7); g.lineTo(W / 2, W / 2 + 3); g.lineTo(W / 2 - 6, W / 2 + 7); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.beginPath(); g.arc(W / 2, W / 2, W / 2 - 1, 0, 6.3); g.stroke();
}
// ---- Weltkarte / Schnellreise ---------------------------------------------------------------------------------------------------------------
function owSpawnAt(P) { const o = { plaza: [60, 96], hotel: [0, 32], parking: [0, 40], shop: [0, 20], hq: [-17, 30], fact: [0, 44], paddock: [0, 170], airport: [0, -68], gas1: [0, 18], gas2: [0, 18], gas3: [0, 18], light: [12, 12], peak: [0, 8] }[P.id] || [0, 20]; return P.id === 'plaza' ? [o[0], o[1]] : [P.x + o[0], P.z + o[1]]; }
function owTeleport(x, z, fx, fz) { const p = OW.pl, v = OW.veh; if (fx !== undefined) p.yaw = Math.atan2(fx - x, fz - z); p.fl = 0; p.x = x; p.z = z; p.y = owH(x, z); OW.cx = undefined; if (p.mode === 'car' && v) { v.x = x; v.z = z; v.vx = v.vz = 0; v.speed = 0; v.y = p.y; } else if (v) { v.x = x + 3; v.z = z + 2; v.vx = v.vz = 0; v.y = owH(v.x, v.z); } OW.lastStreamC = ''; owStream(x, z, true); for (const P of OW.POIS) if (Math.hypot(P.x - x, P.z - z) < P.r + OW.cfg.poiLoad && !OW.poiLive.has(P.id) && owPoiBuilder(P.id)) owPoiLoad(P); owCollide(p, 0.45, 0, null); }
function owOpenMap() {
  if (OW.modals.length) return; const sel = { id: null }; const m = owModal(`<h3>${MZ('Weltkarte', 'World map')}</h3><canvas id="owMap" width="560" height="560" class="ow-map"></canvas><div id="owMapInfo" class="ow-mapinfo mute">${MZ('Tippe auf einen Ort.', 'Tap a place.')}</div><div class="ow-btns" id="owMapBtns"></div>`, 'wide'), cv = m.querySelector('#owMap'), g = cv.getContext('2d'), R = 3100, W = 560, k = W / (2 * R);
  const X = x => (x + R) * k, Z = z => (z + R) * k;
  const draw = () => {
    g.clearRect(0, 0, W, W); g.fillStyle = '#516a3d'; g.fillRect(0, 0, W, W); g.fillStyle = '#1d5f86'; g.fillRect(0, 0, X(-1700), W); g.fillStyle = '#6d6f76'; g.fillRect(0, 0, W, Z(-1500)); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, 0, W, Z(-2300)); g.fillStyle = '#505359'; g.fillRect(X(-560), Z(-560), 1120 * k, 1120 * k);
    g.strokeStyle = '#9aa0ab'; g.lineWidth = 1; for (let a = -3200; a <= 3200; a += 400) { g.beginPath(); g.moveTo(X(a), 0); g.lineTo(X(a), W); g.stroke(); g.beginPath(); g.moveTo(0, Z(a)); g.lineTo(W, Z(a)); g.stroke(); }
    g.font = '18px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const P of OW.POIS) { if (sel.id === P.id) { g.fillStyle = '#ffd60a'; g.beginPath(); g.arc(X(P.x), Z(P.z), 15, 0, 6.3); g.fill(); } g.fillStyle = '#fff'; g.fillText(P.ic, X(OW.POIS.length ? P.x : 0), Z(P.z)); }
    for (const a of OW.ACTS) if (a.at) { g.font = '11px sans-serif'; g.fillText(a.ic, X(a.at[0]) + 12, Z(a.at[1]) - 12); g.font = '18px sans-serif'; }
    if (OW.wp) { g.fillStyle = '#ffd60a'; g.beginPath(); g.arc(X(OW.wp.x), Z(OW.wp.z), 6, 0, 6.3); g.fill(); } g.fillStyle = '#e8002d'; g.beginPath(); g.arc(X(OW.pl.x), Z(OW.pl.z), 6, 0, 6.3); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '12px sans-serif'; g.fillText(MZ('Küste', 'Coast'), X(-2400), Z(2000)); g.fillText(MZ('Berge', 'Mountains'), X(0), Z(-2600)); g.fillText(MZ('Stadt', 'City'), X(0), Z(-470));
  };
  draw(); const info = m.querySelector('#owMapInfo'), bt = m.querySelector('#owMapBtns');
  const pick = P => { sel.id = P.id; draw(); const d = Math.hypot(P.x - OW.pl.x, P.z - OW.pl.z); info.innerHTML = `<b>${P.ic} ${owT(P.n)}</b> · ${d > 1000 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m'}`; bt.innerHTML = ''; const b1 = el('button', 'btn', MZ('Wegpunkt', 'Waypoint')), b2 = el('button', 'btn pri', MZ('Schnellreise', 'Fast travel')), b3 = el('button', 'btn', MZ('Schließen', 'Close')); b1.type = b2.type = b3.type = 'button'; b1.onclick = () => { OW.wp = { x: P.x, z: P.z, label: owT(P.n) }; owModalClose(); owToast(MZ('Wegpunkt gesetzt', 'Waypoint set')); }; b2.onclick = () => { const s = owSpawnAt(P); owModalClose(); owTeleport(s[0], s[1], P.x, P.z); owToast(MZ('Angekommen: ', 'Arrived: ') + owT(P.n)); }; b3.onclick = owModalClose; bt.append(b1, b2, b3); };
  cv.onclick = e => { const r = cv.getBoundingClientRect(), mx = (e.clientX - r.left) * W / r.width, mz = (e.clientY - r.top) * W / r.height; let best = null, bd = 28; for (const P of OW.POIS) { const d = Math.hypot(X(P.x) - mx, Z(P.z) - mz); if (d < bd) { bd = d; best = P; } } if (best) pick(best); else { OW.wp = { x: mx / k - R, z: mz / k - R, label: MZ('Eigener Wegpunkt', 'Custom waypoint') }; draw(); info.textContent = MZ('Eigener Wegpunkt gesetzt.', 'Custom waypoint set.'); } };
  const b3 = el('button', 'btn pri', MZ('Schließen', 'Close')); b3.type = 'button'; b3.onclick = owModalClose; bt.appendChild(b3);
}
function owOpenActs() {
  if (OW.modals.length) return; const sv = OW.save, rec = sv.rec;
  const rows = OW.ACTS.map(a => { const best = a.id === 'lap' && rec.lap ? MZ('Bestzeit ', 'Best ') + owFmtT(rec.lap) : a.id === 'drift' && sv.st.drift ? MZ('Rekord ', 'Record ') + Math.round(sv.st.drift) : a.id === 'race' && rec.race ? MZ('Bestzeit ', 'Best ') + owFmtT(rec.race) : a.id === 'photo' ? Object.keys(sv.ph.done).length + '/5' : a.id === 'test' && rec.accel && rec.accel[sv.cur] ? '0–100: ' + rec.accel[sv.cur].toFixed(2) + ' s' : ''; return `<div class="ow-row${a.off ? ' off' : ''}"><i>${a.ic}</i><div><b>${owT(a.n)}</b><small>${owT(a.d)} ${best ? '· <em>' + best + '</em>' : ''}</small></div>${a.off ? '<span class="mute">—</span>' : `<button class="btn" data-w="${a.id}" type="button">📍</button><button class="btn pri" data-s="${a.id}" type="button">▶</button>`}</div>`; }).join('');
  const m = owModal(`<h3>${MZ('Aktivitäten', 'Activities')}</h3><div class="ow-list">${rows}</div><p class="mute small">📍 = ${MZ('Wegpunkt zum Startort', 'waypoint to the start')} · ▶ = ${MZ('jetzt starten (Auto nötig bei Rennen/Zeitfahren/Test)', 'start now (car needed for race/time trial/test)')}</p><div class="ow-btns"><button class="btn pri" id="aC" type="button">${MZ('Schließen', 'Close')}</button></div>`);
  m.querySelector('#aC').onclick = owModalClose; m.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { const a = OW.ACTS.find(x => x.id === b.dataset.w); if (a.at) { OW.wp = { x: a.at[0], z: a.at[1], label: owT(a.n) }; owModalClose(); owToast(MZ('Wegpunkt gesetzt', 'Waypoint set')); } });
  m.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { const id = b.dataset.s; owModalClose(); owStartAct(id); });
}
function owToggleHelp() { if (OW.modals.length) { owModalClose(); return; } owInfo(MZ('Steuerung', 'Controls'), `<table class="ow-keys2"><tr><td><kbd>W A S D</kbd> / <kbd>↑ ↓ ← →</kbd></td><td>${MZ('Gehen / Fahren (Pfeile ←→ drehen zu Fuß die Kamera)', 'Walk / drive (←→ rotate the camera on foot)')}</td></tr><tr><td><kbd>Shift</kbd></td><td>${MZ('Sprinten', 'Sprint')}</td></tr><tr><td><kbd>Leertaste</kbd></td><td>${MZ('Handbremse (Drift)', 'Handbrake (drift)')}</td></tr><tr><td><kbd>E</kbd></td><td>${MZ('Interagieren, Ein-/Aussteigen, Türen, Aufzüge', 'Interact, enter/exit, doors, lifts')}</td></tr><tr><td><kbd>C</kbd></td><td>${MZ('Fahrzeug herrufen', 'Call vehicle')}</td></tr><tr><td><kbd>V</kbd></td><td>${MZ('Kamera wechseln (Verfolger / Cockpit / weit)', 'Switch camera (chase / cockpit / far)')}</td></tr><tr><td>${MZ('Maus ziehen / Rad', 'Drag mouse / wheel')}</td><td>${MZ('Kamera drehen / Abstand', 'Look / distance')}</td></tr><tr><td><kbd>M</kbd> <kbd>J</kbd></td><td>${MZ('Weltkarte (Schnellreise) / Aktivitäten', 'World map (fast travel) / activities')}</td></tr><tr><td><kbd>F</kbd></td><td>${MZ('Fotomodus (G Filter, P Foto)', 'Photo mode (G filter, P shoot)')}</td></tr><tr><td><kbd>T</kbd></td><td>${MZ('Uhrzeit anhalten', 'Freeze time')}</td></tr><tr><td><kbd>Esc</kbd></td><td>${MZ('Pause & Einstellungen', 'Pause & settings')}</td></tr></table><p class="mute small">${MZ('Tipp: Sammle goldene Münzen entlang der Straßen, tanke an Tankstellen und besuche Team-Zentrale, Paddock, Flughafen und Hotel.', 'Tip: collect gold coins along the roads, visit gas stations and the team HQ, paddock, airport and hotel.')}</p>`); }
function owPause() {
  if (OW.modals.length) return; const m = owModal(`<h3>${MZ('Pause', 'Paused')}</h3><div class="ow-menu"><button class="btn pri" id="pR" type="button">▶ ${MZ('Weiter', 'Resume')}</button><button class="btn" id="pV" type="button">🚗 ${MZ('Fahrzeugauswahl', 'Vehicle selection')}</button><button class="btn" id="pM" type="button">🗺 ${MZ('Karte & Schnellreise', 'Map & fast travel')}</button><button class="btn" id="pA" type="button">📋 ${MZ('Aktivitäten', 'Activities')}</button><button class="btn" id="pS" type="button">⚙ ${MZ('Einstellungen & Grafik', 'Settings & graphics')}</button><button class="btn" id="pH" type="button">🎮 ${MZ('Steuerung', 'Controls')}</button><button class="btn" id="pG" type="button">🎽 ${MZ('Garage (Lackierung, Helm)', 'Garage (livery, helmet)')}</button><button class="btn danger" id="pQ" type="button">⏏ ${MZ('Speichern & zum Hauptmenü', 'Save & main menu')}</button></div>`);
  m.querySelector('#pR').onclick = owModalClose; m.querySelector('#pV').onclick = () => { owModalClose(); owOpenVehMenu(); }; m.querySelector('#pM').onclick = () => { owModalClose(); owOpenMap(); }; m.querySelector('#pA').onclick = () => { owModalClose(); owOpenActs(); }; m.querySelector('#pS').onclick = () => { owModalClose(); owOpenSettings(); }; m.querySelector('#pH').onclick = () => { owModalClose(); owToggleHelp(); }; m.querySelector('#pG').onclick = () => { owModalClose(); owOpenGarageUI(); }; m.querySelector('#pQ').onclick = () => owClose();
}
function owOpenSettings() {
  const sv = OW.save, c = sv.cfg, opt = (v, t, cur) => `<option value="${v}"${String(cur) === String(v) ? ' selected' : ''}>${t}</option>`;
  const m = owModal(`<h3>${MZ('Einstellungen & Grafik', 'Settings & graphics')}</h3><div class="ow-set">
    <label>${MZ('Grafikqualität', 'Graphics quality')}<select id="sQ">${opt('auto', MZ('Automatisch (passt sich an)', 'Auto (adapts)'), c.q)}${opt('low', MZ('Niedrig', 'Low'), c.q)}${opt('med', MZ('Mittel', 'Medium'), c.q)}${opt('high', MZ('Hoch', 'High'), c.q)}${opt('ultra', MZ('Ultra', 'Ultra'), c.q)}</select></label>
    <label>${MZ('Schatten', 'Shadows')}<input type="checkbox" id="sSh" ${c.shadow ? 'checked' : ''}></label>
    <label>${MZ('Sichtweite', 'View distance')} <em id="sVv">${Math.round(c.viewK * 100)}%</em><input type="range" id="sV" min="50" max="130" value="${Math.round(c.viewK * 100)}"></label>
    <label>${MZ('Verkehr & Passanten', 'Traffic & pedestrians')} <em id="sTv">${Math.round(c.traffic * 100)}%</em><input type="range" id="sT" min="0" max="200" value="${Math.round(c.traffic * 100)}"></label>
    <label>${MZ('Wetter', 'Weather')}<select id="sW">${opt('auto', MZ('Dynamisch', 'Dynamic'), c.wx)}${OW.WEATHERS.map(w => opt(w, owWeatherLabel(w), c.wx)).join('')}</select></label>
    <label>${MZ('Jahreszeit', 'Season')}<select id="sS">${opt('auto', MZ('Automatisch', 'Automatic'), c.season)}${owSeasonCol.map((s, i) => opt(i, MZ(s[4], s[5]), c.season)).join('')}</select></label>
    <label>${MZ('Tageszeit', 'Time of day')} <em id="sHv">${OW.save.time.toFixed(1)} h</em><input type="range" id="sH" min="0" max="24" step="0.5" value="${OW.save.time.toFixed(1)}"></label>
    <label>${MZ('Zeit läuft (Tag/Nacht)', 'Time passes (day/night)')}<input type="checkbox" id="sL" ${c.lock ? '' : 'checked'}></label>
    <label>${MZ('Zeitgeschwindigkeit', 'Time speed')}<select id="sTS">${[0.5, 1, 2, 4].map(x => opt(x, '×' + x, c.tspeed)).join('')}</select></label>
    <label>${MZ('Ton', 'Sound')}<input type="checkbox" id="sSn" ${c.snd ? 'checked' : ''}></label>
    <label>${MZ('HUD anzeigen', 'Show HUD')}<input type="checkbox" id="sHd" ${c.hud ? 'checked' : ''}></label></div>
    <p class="mute small" id="sInfo">${MZ('Aktuell', 'Current')}: ${OW.qk} · ${MZ('Chunks geladen', 'chunks loaded')} ${OW.chunks.size} · ${OW.R.info.render.calls} draw calls · ${Math.round(1000 / OW.ema)} FPS</p><div class="ow-btns"><button class="btn pri" id="sC" type="button">${MZ('Fertig', 'Done')}</button></div>`);
  const q = id => m.querySelector(id), ap = () => { owApplyCfg(); owStream(OW.pl.x, OW.pl.z, false); };
  q('#sC').onclick = owModalClose; q('#sQ').onchange = e => { c.q = e.target.value; ap(); }; q('#sSh').onchange = e => { c.shadow = e.target.checked; ap(); }; q('#sV').oninput = e => { c.viewK = e.target.value / 100; q('#sVv').textContent = e.target.value + '%'; ap(); }; q('#sT').oninput = e => { c.traffic = e.target.value / 100; q('#sTv').textContent = e.target.value + '%'; };
  q('#sT').onchange = () => ap(); q('#sW').onchange = e => { c.wx = e.target.value; if (c.wx !== 'auto') OW.wx = c.wx; }; q('#sS').onchange = e => { c.season = e.target.value; if (c.season !== 'auto') owSetSeason(+c.season); }; q('#sH').oninput = e => { OW.save.time = +e.target.value % 24; q('#sHv').textContent = (+e.target.value).toFixed(1) + ' h'; }; q('#sL').onchange = e => { c.lock = !e.target.checked; }; q('#sTS').onchange = e => { c.tspeed = +e.target.value; }; q('#sSn').onchange = e => { c.snd = e.target.checked; if (OWAud.master) OWAud.master.gain.value = c.snd ? 0.5 : 0; }; q('#sHd').onchange = e => { c.hud = e.target.checked; };
}
const owWeatherLabel = w => { const W = OW.WX[w]; return W.ic + ' ' + owT(W.n); };
// ---- Registrierung im Hauptmenü --------------------------------------------------------------------------------------------------------------------
(function () {
  try {
    I18N.de.m_ow = 'Open World'; I18N.de.m_ow_d = 'Frei erkundbare 3D-Welt: Stadt, Landstraßen, Berge, Küste, Paddock, Team-Zentrale, Flughafen. Zu Fuß oder im Auto, mit Tag/Nacht und Wetter.'; I18N.en.m_ow = 'Open World'; I18N.en.m_ow_d = 'Freely explorable 3D world: city, country roads, mountains, coast, paddock, team HQ, airport. On foot or by car, with day/night and weather.';
    I18N.de.eco_ow = 'Open World'; I18N.en.eco_ow = 'Open World';
    if (typeof MODE_LIST !== 'undefined' && MODE_LIST.indexOf('ow') < 0) { MODE_LIST.splice(Math.max(0, MODE_LIST.indexOf('tut')), 0, 'ow'); MODE_ICON.ow = '🌍'; MODE_HANDLERS.ow = () => openOW(); }
  } catch (e) { /* später */ }
})();
