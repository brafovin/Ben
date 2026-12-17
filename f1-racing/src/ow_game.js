// ---- OPEN WORLD · Teil 4: Spielschleife, Steuerung, Kameras, Interaktion, Aktivitäten, Menüs, Speichern ------------------------------------
OW.Q = {
  low: { ring: 2, detailRing: 1, view: 380, tree: 0.5, traffic: 5, peds: 14, shadow: false, smap: 1024, pr: 0.75, poiLoad: 300 },
  med: { ring: 3, detailRing: 2, view: 560, tree: 0.8, traffic: 9, peds: 24, shadow: true, smap: 1024, pr: 1, poiLoad: 380 },
  high: { ring: 4, detailRing: 3, view: 760, tree: 1, traffic: 14, peds: 36, shadow: true, smap: 2048, pr: 1.5, poiLoad: 480 },
  ultra: { ring: 5, detailRing: 4, view: 950, tree: 1.2, traffic: 20, peds: 48, shadow: true, smap: 2048, pr: 2, poiLoad: 560 }
};
const OW_ORDER = ['low', 'med', 'high', 'ultra'];
function owDefSave() { return { v: 1, x: 60, z: 96, yaw: 0, fl: 0, time: 14, day: 0, cur: 'sport', owned: { f1: 1, sport: 1 }, veh: { f1: { col: null, tune: [0, 0, 0, 0], dmg: 0 }, sport: { col: '#e8002d', tune: [0, 0, 0, 0], dmg: 0 } }, carPos: null, col: {}, visited: {}, nv: 0, st: { km: 0, top: 0, coins: 0, races: 0, wins: 0, drift: 0, photos: 0, tests: 0, summit: 0 }, rec: {}, ph: { done: {}, shots: [] }, cfg: { q: 'auto', shadow: true, viewK: 1, traffic: 1, wx: 'auto', lock: false, season: 'auto', tspeed: 1, snd: true, hud: true } }; }
function owLoadSave() { let s = null; try { s = JSON.parse(store.get('ow', 'null')); } catch (e) { s = null; } const d = owDefSave(); if (!s || typeof s !== 'object') return d; for (const k in d) if (s[k] === undefined) s[k] = d[k]; ['st', 'cfg'].forEach(k => { for (const j in d[k]) if (s[k][j] === undefined) s[k][j] = d[k][j]; }); for (const k of OW.VKEYS) if (s.owned[k] && !s.veh[k]) s.veh[k] = { col: null, tune: [0, 0, 0, 0], dmg: 0 }; return s; }
function owSaveNow() { if (!OW.save) return; const p = OW.pl; OW.save.x = p.x; OW.save.z = p.z; OW.save.yaw = p.yaw; OW.save.fl = p.fl; if (OW.veh) OW.save.carPos = { x: OW.veh.x, z: OW.veh.z, h: OW.veh.h }; try { store.set('ow', JSON.stringify(OW.save)); } catch (e) { /* voll */ } }
function owApplyCfg() {
  const sv = OW.save, qk = sv.cfg.q === 'auto' ? (OW.autoQ || 'med') : sv.cfg.q, q = OW.Q[qk] || OW.Q.med; OW.qk = qk;
  OW.cfg = { ring: q.ring, detailRing: q.detailRing, view: q.view * sv.cfg.viewK, tree: q.tree, traffic: Math.round(q.traffic * sv.cfg.traffic), peds: Math.round(q.peds * Math.min(1, sv.cfg.traffic + 0.2)), shadow: q.shadow && sv.cfg.shadow, smap: q.smap, pr: q.pr, poiLoad: q.poiLoad };
  if (OW.R) { OW.R.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.pr)); OW.R.shadowMap.enabled = OW.cfg.shadow; if (OW.sun) { OW.sun.castShadow = OW.cfg.shadow; if (OW.sun.shadow.mapSize.x !== q.smap) { OW.sun.shadow.mapSize.set(q.smap, q.smap); if (OW.sun.shadow.map) { OW.sun.shadow.map.dispose(); OW.sun.shadow.map = null; } } const c = OW.sun.shadow.camera, e = qk === 'low' ? 50 : 70; c.left = -e; c.right = e; c.top = e; c.bottom = -e; c.near = 1; c.far = 320; c.updateProjectionMatrix(); OW.sun.shadow.bias = -0.0006; OW.sun.shadow.normalBias = 0.4; } OW.S.traverse(o => { if (o.material) o.material.needsUpdate = true; }); OW.camFar = Math.max(400, OW.cfg.view * 1.25); if (OW.cam) { OW.cam.far = OW.camFar; OW.cam.updateProjectionMatrix(); } }
  if (OW.S && OW.traffic) { owTrafficInit(OW.cfg.traffic); owPedsInit(OW.cfg.peds); }
}
const owBal = () => eco().bal;
function owPay(n, label) { if (owBal() < n) { owToast(MZ('Nicht genug Münzen', 'Not enough coins'), true); return false; } ecoAdd(-n, 'eco_ow', label || ''); owHudCoins(); return true; }
function owGain(n, label, xp) { if (n) { ecoAdd(n, 'eco_ow', label || ''); OW.save.st.coins += n; } if (xp) { try { metaXP(xp, 'ow'); } catch (e) { /* */ } } owHudCoins(); }
function owToast(t, bad) { const h = $('#owToasts'); if (!h) return; const d = el('div', 'ow-toast' + (bad ? ' bad' : ''), t); h.appendChild(d); setTimeout(() => d.classList.add('out'), 2600); setTimeout(() => d.remove(), 3200); while (h.children.length > 4) h.firstChild.remove(); }
function owHudCoins() { const e = $('#owCoins'); if (e) e.textContent = '🪙 ' + fmtN(owBal()); }

// ---- Öffnen / Schließen --------------------------------------------------------------------------------------------------------------------
function openOW() {
  if (typeof has3D === 'function' && !has3D()) { alert(MZ('Open World braucht WebGL (3D).', 'Open World needs WebGL (3D).')); return; }
  if (OW.on) return; OW.on = true; OW.save = owLoadSave(); OW.clock = 0; OW.paused = false; OW.wx = OW.save.cfg.wx !== 'auto' ? OW.save.cfg.wx : 'clear'; OW.wxT = 120; OW.cover = 0.15; OW.rainAmt = 0; OW.fogW = 1; OW.wet = 0; OW.windDir = 1; OW.windSpd = 3; OW.flash = 0; OW.stormT = 6; OW.thunderT = 0; OW.F1_FLIP = OW.F1_FLIP || 0; OW.interior = false; OW.camMode = 0; OW.photo = false; OW.filt = 0; OW.act = null; OW.wp = null; OW.lift = null; OW.keys = {}; OW.fps = 60; OW.ema = 16; OW.lowT = 0; OW.hiT = 0; OW.autoQ = 'med';
  const ov = document.createElement('div'); ov.id = 'owOv'; ov.className = 'owov'; ov.innerHTML = `<canvas id="owCv"></canvas><div id="owHud" class="ow-hud"></div><div id="owToasts" class="ow-toasts"></div>`; document.body.appendChild(ov);
  try { owInitGL(); } catch (e) { console.warn('OW GL', e); ov.remove(); OW.on = false; alert(MZ('3D konnte nicht gestartet werden.', '3D could not start.')); return; }
  owBuildHud(); owBindInput(); owStart(); OW.raf = requestAnimationFrame(owFrame);
}
function owClose() {
  if (!OW.on) return; OW.on = false; cancelAnimationFrame(OW.raf); owSaveNow(); clearInterval(OW.saveT); window.removeEventListener('keydown', OW.kd, true); window.removeEventListener('keyup', OW.ku, true); window.removeEventListener('resize', OW.rs); OWAud.stop();
  for (const ch of [...OW.chunks.values()]) owFreeChunk(ch); for (const P of OW.POIS) owPoiFree(P);
  OW.colliders.length = 0; OW.circles.length = 0; OW.inter.length = 0; OW.npcs.length = 0; OW.levels.length = 0; OW.chunks.clear(); OW.geoPool = [[], []]; OW.poiLive.clear();
  try { OW.S.traverse(o => { if (o.geometry) o.geometry.dispose(); }); OW.R.dispose(); OW.R.forceContextLoss(); } catch (e) { /* */ }
  OW.S = null; OW.R = null; OW.mats = null; OW.trunkGeo = OW.crownGeo = OW.rockGeo = OW.poleGeo = OW.lampGeo = OW.coinGeo = null; OW.traffic = []; OW.veh = null; OW.envDay = OW.envNight = null;
  const ov = $('#owOv'); if (ov) ov.remove(); if (typeof renderMain === 'function') renderMain();
}
function owExitTo(fn) { owClose(); setTimeout(() => { try { fn(); } catch (e) { console.warn(e); } }, 30); }
function owInitGL() {
  const cv = $('#owCv'); OW.R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); OW.R.outputEncoding = THREE.sRGBEncoding; OW.R.toneMapping = THREE.ACESFilmicToneMapping; OW.R.shadowMap.type = THREE.PCFSoftShadowMap;
  OW.S = new THREE.Scene(); OW.cam = new THREE.PerspectiveCamera(65, 1, 0.3, 1200); OW.S.add(OW.cam); OW.cam.position.set(0, 10, 0);
  owMats(); owApplyCfg(); owSkyInit(); owApplyCfg(); OW.R.setClearColor(0xaec6dc, 1);
  OW.rs = () => { const w = innerWidth, h = innerHeight; OW.R.setSize(w, h, false); cv.style.width = w + 'px'; cv.style.height = h + 'px'; OW.cam.aspect = w / h; OW.cam.updateProjectionMatrix(); const mm = $('#owMini'); if (mm) { const s = Math.min(200, Math.max(120, Math.round(w * 0.22))); mm.width = mm.height = s * 1; mm.style.width = mm.style.height = s + 'px'; } }; window.addEventListener('resize', OW.rs); OW.rs();
}
function owStart() {
  const sv = OW.save; OW.pl = { x: sv.x, z: sv.z, y: 0, yaw: sv.yaw, pitch: 0.12, fl: sv.fl || 0, mode: 'foot', speed: 0, walk: 0, fig: null }; OW.pl.y = owGround(OW.pl.x, OW.pl.z, 0);
  owSetSeason(sv.cfg.season === 'auto' ? Math.floor(sv.day / 3) % 4 : +sv.cfg.season);
  OW.pcx = Math.floor(OW.pl.x / OW.CH); OW.pcz = Math.floor(OW.pl.z / OW.CH); owStream(OW.pl.x, OW.pl.z, true); for (const P of OW.POIS) if (Math.hypot(P.x - OW.pl.x, P.z - OW.pl.z) < P.r + OW.cfg.poiLoad) owPoiLoad(P);
  OW.pl.y = owGround(OW.pl.x, OW.pl.z, OW.pl.fl); if (OW.pl.fl === 1 && !owLevelAt(OW.pl.x, OW.pl.z)) OW.pl.fl = 0;
  // Spielerfigur
  const fig = new THREE.Group(), M = owMats(); const T = TEAMS[state.teamIdx] || TEAMS[0], col = M.col(T.color || '#e8002d');
  owMesh(new THREE.BoxGeometry(0.22, 0.85, 0.24), M.col('#1b1d22'), -0.13, 0.43, 0, fig); owMesh(new THREE.BoxGeometry(0.22, 0.85, 0.24), M.col('#1b1d22'), 0.13, 0.43, 0, fig); owMesh(new THREE.BoxGeometry(0.56, 0.7, 0.3), col, 0, 1.2, 0, fig); owMesh(new THREE.BoxGeometry(0.15, 0.66, 0.17), col, -0.37, 1.18, 0, fig); owMesh(new THREE.BoxGeometry(0.15, 0.66, 0.17), col, 0.37, 1.18, 0, fig); owMesh(new THREE.SphereGeometry(0.19, 10, 8), M.col('#e0b090'), 0, 1.74, 0, fig); owMesh(new THREE.SphereGeometry(0.22, 10, 8), M.col(T.accent || '#f2f2f2'), 0, 1.78, 0, fig);
  OW.S.add(fig); OW.pl.fig = fig; fig.userData.legs = [fig.children[0], fig.children[1]];
  // Fahrzeug parken
  owSpawnVeh(sv.cur, sv.carPos ? sv.carPos.x : sv.x + 4, sv.carPos ? sv.carPos.z : sv.z + 2, sv.carPos ? sv.carPos.h : sv.yaw);
  OW.pl.mode = 'foot'; owTrafficInit(OW.cfg.traffic); owPedsInit(OW.cfg.peds); owHudCoins(); OW.saveT = setInterval(owSaveNow, 6000); OW.poiT = 0; OW.lastStreamC = ''; owSkyUpdate(0.01, OW.pl.x, 5, OW.pl.z, OW.cam);
  setTimeout(() => owToast(MZ('Willkommen in der Open World! [H] zeigt die Steuerung.', 'Welcome to the Open World! [H] shows the controls.')), 600);
}
function owSpawnVeh(type, x, z, h) {
  if (OW.veh) { OW.S.remove(OW.veh.mesh); OW.veh = null; } const sv = OW.save, d = sv.veh[type] || (sv.veh[type] = { col: null, tune: [0, 0, 0, 0], dmg: 0 }), col = d.col || OW.PAL[(OW.VKEYS.indexOf(type) * 3 + 1) % OW.PAL.length]; const mesh = owVehMesh(type, col); OW.S.add(mesh); mesh.traverse(o => { if (o.isMesh) o.castShadow = true; });
  OW.veh = { type, mesh, x, z, h: h || 0, vx: 0, vz: 0, y: owH(x, z), stats: owVStats(type), speed: 0, slip: 0, steerVis: 0, pitch: 0, roll: 0, brake: 0, dist: 0 }; sv.cur = type; mesh.position.set(x, OW.veh.y, z); mesh.rotation.y = h || 0;
}
// ---- Eingabe ------------------------------------------------------------------------------------------------------------------------------------
function owBindInput() {
  const K = OW.keys, cv = $('#owCv');
  OW.kd = e => {
    if (!OW.on) return; const c = e.code;
    if (document.activeElement && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) && c !== 'Escape') return;
    e.stopImmediatePropagation(); if (/^(Arrow|Space|Tab)/.test(c) || c === 'KeyE') e.preventDefault();
    if (e.repeat && c !== 'ArrowLeft' && c !== 'ArrowRight') { return; } K[c] = true; OWAud.start();
    if (typeof owHomeKey === 'function' && owHomeKey(c)) return;
    if (c === 'Escape') { if (OW.modals.length) owModalClose(); else if (OW.photo) owPhotoToggle(false); else owPause(); return; }
    if (OW.modals.length) { if (c === 'KeyE' && OW.dlg) owTalkNext(); return; }
    if (c === 'KeyE') owInteract(); else if (c === 'KeyV') { OW.camMode = (OW.camMode + 1) % 3; owToast([MZ('Kamera: Verfolger', 'Camera: chase'), MZ('Kamera: Cockpit', 'Camera: cockpit'), MZ('Kamera: weit', 'Camera: far')][OW.camMode]); }
    else if (c === 'KeyP') { if (typeof owPhone === 'function') owPhone(); } else if (c === 'KeyM') owOpenMap(); else if (c === 'KeyJ') owOpenActs(); else if (c === 'KeyF') owPhotoToggle(); else if (c === 'KeyH') owToggleHelp(); else if (c === 'KeyG' && OW.photo) { OW.filt = (OW.filt + 1) % 5; owApplyFilter(); } else if ((c === 'KeyP' || c === 'Enter') && OW.photo) OW.snap = true; else if (c === 'KeyC') owCallCar(); else if (c === 'KeyT') { OW.save.cfg.lock = !OW.save.cfg.lock; owToast(OW.save.cfg.lock ? MZ('Uhrzeit angehalten', 'Time frozen') : MZ('Uhrzeit läuft', 'Time running')); }
  };
  OW.ku = e => { if (!OW.on) return; K[e.code] = false; };
  window.addEventListener('keydown', OW.kd, true); window.addEventListener('keyup', OW.ku, true);
  let drag = null; cv.onpointerdown = e => { drag = { x: e.clientX, y: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch (_) { /* */ } }; cv.onpointermove = e => { if (!drag || OW.modals.length) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; OW.pl.yaw -= dx * 0.005; OW.pl.pitch = Math.max(-0.5, Math.min(1.2, OW.pl.pitch + dy * 0.004)); OW.look = OW.clock; }; cv.onpointerup = () => { drag = null; };
  cv.onwheel = e => { e.preventDefault(); if (OW.photo) OW.fov = Math.max(18, Math.min(85, (OW.fov || 65) + e.deltaY * 0.03)); else OW.camDist = Math.max(3, Math.min(16, (OW.camDist || 7) + e.deltaY * 0.01)); };
  OW.modals = []; OW.camDist = 7; OW.fov = 65;
  // Touch: einfache Bildschirmtasten
  if (matchMedia('(pointer:coarse)').matches) owTouchPad();
}
function owTouchPad() {
  const h = $('#owOv'), pad = el('div', 'ow-pad', `<div class="ow-dpad"><button data-k="KeyW">▲</button><button data-k="KeyA">◀</button><button data-k="KeyS">▼</button><button data-k="KeyD">▶</button></div><div class="ow-abtn"><button data-k="KeyE">E</button><button data-k="Space">⏹</button><button data-k="ShiftLeft">⇧</button><button data-k="KeyV">V</button></div>`); h.appendChild(pad);
  pad.querySelectorAll('button').forEach(b => { const k = b.dataset.k; const dn = e => { e.preventDefault(); if (k === 'KeyE' || k === 'KeyV') { OW.kd({ code: k, preventDefault() { }, stopImmediatePropagation() { } }); } OW.keys[k] = true; }; const up = e => { e.preventDefault(); OW.keys[k] = false; }; b.addEventListener('pointerdown', dn); b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up); });
}
const owK = (...c) => c.some(k => OW.keys[k]);

// ---- Hauptschleife -----------------------------------------------------------------------------------------------------------------------------
function owFrame(now) {
  if (!OW.on) return; OW.raf = requestAnimationFrame(owFrame); const dt = Math.min(0.05, (now - (OW.last || now)) / 1000); OW.last = now; if (dt <= 0) return;
  OW.ema = OW.ema * 0.95 + dt * 1000 * 0.05;
  if (!OW.paused) { try { owUpdate(dt); } catch (e) { if (!OW.errShown) { console.error('OW update', e); OW.errShown = 1; } } }
  const p = OW.pl; owCamera(dt); owSkyUpdate(OW.paused ? 0 : dt, OW.cam.position.x, OW.cam.position.y, OW.cam.position.z, OW.cam);
  if (OW.rain) OW.rain.visible = OW.rain.visible && !OW.interior;
  OW.R.render(OW.S, OW.cam);
  if (OW.snap) { OW.snap = false; owTakePhoto(); }
  owHud(dt); owAutoQuality(dt);
}
function owAutoQuality(dt) {
  if (OW.save.cfg.q !== 'auto' || OW.paused) return; if (OW.ema > 27) { OW.lowT += dt; OW.hiT = 0; } else if (OW.ema < 13) { OW.hiT += dt; OW.lowT = 0; } else { OW.lowT = OW.hiT = 0; }
  const i = OW_ORDER.indexOf(OW.autoQ); if (OW.lowT > 3.5 && i > 0) { OW.autoQ = OW_ORDER[i - 1]; OW.lowT = 0; owApplyCfg(); owStream(OW.pl.x, OW.pl.z, false); owToast(MZ('Grafik angepasst: ', 'Graphics adjusted: ') + OW.autoQ); } else if (OW.hiT > 18 && i < 2) { OW.autoQ = OW_ORDER[i + 1]; OW.hiT = 0; owApplyCfg(); owStream(OW.pl.x, OW.pl.z, false); }
}
function owUpdate(dt) {
  OW.clock += dt; const sv = OW.save, p = OW.pl;
  if (!sv.cfg.lock) { sv.time += dt * 24 / 480 * sv.cfg.tspeed; if (sv.time >= 24) { sv.time -= 24; sv.day++; if (sv.cfg.season === 'auto') owSetSeason(Math.floor(sv.day / 3) % 4); } } else if (sv.cfg.season !== 'auto') owSetSeason(+sv.cfg.season);
  if (sv.cfg.season !== 'auto' && OW.season !== +sv.cfg.season) owSetSeason(+sv.cfg.season);
  // Streaming
  const cx = Math.floor(p.x / OW.CH), cz = Math.floor(p.z / OW.CH), cs = cx + ',' + cz; if (cs !== OW.lastStreamC) { OW.lastStreamC = cs; owStream(p.x, p.z, false); if (!sv.visited[cs]) { sv.visited[cs] = 1; sv.nv++; } } owStreamStep();
  OW.poiT -= dt; if (OW.poiT <= 0) { OW.poiT = 0.5; let did = 0; for (const P of OW.POIS) { const d = Math.hypot(P.x - p.x, P.z - p.z), live = OW.poiLive.has(P.id); if (!live && d < P.r + OW.cfg.poiLoad && did < 1 && owPoiBuilder(P.id)) { owPoiLoad(P); did++; } else if (live && d > P.r + OW.cfg.poiLoad + 350) owPoiFree(P); } }
  // Eingabe → Spieler/Fahrzeug
  const inCar = p.mode === 'car', v = OW.veh;
  if (OW.lift) owLiftUpdate(dt);
  else if (inCar) owUpdateCar(dt); else owUpdateFoot(dt);
  if (v && !inCar) { v.vx *= Math.exp(-3 * dt); v.vz *= Math.exp(-3 * dt); v.x += v.vx * dt; v.z += v.vz * dt; }
  owVehVisual(dt);
  OW.interior = !!(p.fl === 1 || (typeof owhInsideAny === 'function' && owhInsideAny(p)) || OW.poiLive.has('hq') && (() => { const P = OW.poiLive.get('hq').P; return Math.abs(p.x - P.x) < 32 && Math.abs(p.z - P.z) < 18; })() || (OW.poiLive.has('airport') && (() => { const P = OW.poiLive.get('airport').P; return p.x > P.x - 65 && p.x < P.x + 45 && p.z > P.z - 120 && p.z < P.z - 90; })()));
  // Verkehr, Passanten, Welt-Objekte
  owTrafficUpdate(dt, p.x, p.z, inCar && v ? v.h : p.yaw, inCar ? v : null); owPedsUpdate(dt, p.x, p.z, sv.time); owSmokeUpdate(dt); owWorldAnim(dt); owCoins(dt); owActUpdate(dt); owInteractScan();
  const sp = inCar && v ? Math.abs(v.speed) : 0; OWAud.set(sp, v ? v.stats.top : 80, inCar ? (owK('KeyW', 'ArrowUp') ? 1 : 0) : 0, inCar, OW.rainAmt);
}
function owUpdateFoot(dt) {
  const p = OW.pl, sp = owK('ShiftLeft', 'ShiftRight') ? 8.4 : 4.2; let mx = 0, mz = 0;
  if (owK('KeyW', 'ArrowUp')) mz += 1; if (owK('KeyS', 'ArrowDown')) mz -= 1; if (owK('KeyA')) mx -= 1; if (owK('KeyD')) mx += 1;
  if (owK('ArrowLeft')) p.yaw += 1.9 * dt; if (owK('ArrowRight')) p.yaw -= 1.9 * dt;
  const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), rx = -fz, rz = fx; let vx = fx * mz + rx * -mx * -1, vz = fz * mz + rz * -mx * -1; vx = fx * mz + (-fz) * (-mx); vz = fz * mz + fx * (-mx);
  const L = Math.hypot(vx, vz); let moving = false; const ox = p.x, oz = p.z;
  if (L > 0.01) { vx /= L; vz /= L; moving = true; p.x += vx * sp * dt; p.z += vz * sp * dt; p.face = Math.atan2(vx, vz); }
  owCollide(p, 0.42, p.fl, null); const h = owH(p.x, p.z); if (p.fl === 0 && h < -0.8) { p.x = ox; p.z = oz; }
  if (p.fl === 1 && !owLevelAt(p.x, p.z)) { p.x = ox; p.z = oz; }
  const g = owGround(p.x, p.z, p.fl); p.y += (g - p.y) * Math.min(1, dt * 16); p.speed = moving ? sp : 0; p.walk += (moving ? sp : 0) * dt * 1.7;
  if (p.fig) { p.fig.position.set(p.x, p.y, p.z); const fa = p.face === undefined ? p.yaw : p.face; let da = fa - p.fig.rotation.y; while (da > Math.PI) da -= 6.2832; while (da < -Math.PI) da += 6.2832; p.fig.rotation.y += da * Math.min(1, dt * 12); const l = p.fig.userData.legs; l[0].rotation.x = Math.sin(p.walk) * 0.7 * (moving ? 1 : 0); l[1].rotation.x = -Math.sin(p.walk) * 0.7 * (moving ? 1 : 0); p.fig.visible = true; }
}
function owUpdateCar(dt) {
  const p = OW.pl, v = OW.veh; if (!v) return; const sv = OW.save, d = sv.veh[v.type]; v.stats = owVStats(v.type);
  const inp = { t: owK('KeyW', 'ArrowUp') ? 1 : 0, b: owK('KeyS', 'ArrowDown') ? 1 : 0, s: (owK('KeyA', 'ArrowLeft') ? 1 : 0) - (owK('KeyD', 'ArrowRight') ? 1 : 0), hb: owK('Space') };
  if (OW.act && OW.act.id === 'test' && OW.act.lock) { inp.t = 0; inp.b = 1; }
  v.dmgPull = d.dmg > 45 ? (d.dmg - 45) * 0.0025 * Math.sin(OW.clock * 0.7) : 0; v.brake = inp.b > 0 && v.speed > 1 || inp.hb ? 1 : 0;
  owDrive(v, inp, dt); const hit = owCollide(v, v.stats.wid * 0.62, 0, v);
  if (hit > 4) { d.dmg = Math.min(100, d.dmg + hit * 0.9); if (hit > 9) owToast(MZ('Aufprall! Schaden ', 'Crash! Damage ') + Math.round(d.dmg) + '%', true); }
  const hh = owH(v.x, v.z); v.y += (hh - v.y) * Math.min(1, dt * 18);
  // Verkehr-Kollision
  for (const t of OW.traffic) { if (!t.on) continue; const dx = v.x - t.x, dz = v.z - t.z; if (Math.abs(dx) > 4 || Math.abs(dz) > 4) continue; const dd = Math.hypot(dx, dz); if (dd < 2.6 && dd > 0.01) { const rel = Math.abs(v.speed - t.spd); v.x += dx / dd * (2.6 - dd); v.z += dz / dd * (2.6 - dd); v.vx *= 0.7; v.vz *= 0.7; t.spd *= 0.4; if (rel > 4) { d.dmg = Math.min(100, d.dmg + rel * 0.5); OWAud.blip(160); } } }
  p.x = v.x; p.z = v.z; p.y = v.y; v.dist = (v.dist || 0) + Math.abs(v.speed) * dt; sv.st.km += Math.abs(v.speed) * dt / 1000; sv.st.top = Math.max(sv.st.top, Math.abs(v.speed) * 3.6);
  // Reifenspuren + Rauch
  if ((v.slip > 3.2 || (inp.hb && Math.abs(v.speed) > 10) || (inp.b && v.speed > 25)) && v.surf !== 'water') { v.markT = (v.markT || 0) - dt; if (v.markT <= 0) { v.markT = 0.03; const fx = Math.sin(v.h), fz = Math.cos(v.h), rx = -fz, rz = fx, bk = -v.stats.len * 0.3, hw = v.stats.wid * 0.38; [-1, 1].forEach(s => { const mx = v.x + fx * bk + rx * hw * s, mz = v.z + fz * bk + rz * hw * s; if (v.surf === 'road') owMark(mx, mz, v.h, owH(mx, mz)); if (Math.random() < 0.55) owSmoke(mx, owH(mx, mz), mz, v.surf === 'road' ? 1 : 0.6); }); } }
  if (d.dmg > 60 && Math.random() < dt * 8) owSmoke(v.x + Math.sin(v.h) * 1.6, v.y + 0.9, v.z + Math.cos(v.h) * 1.6, 0.8);
  if (OW.wet > 0.3 && Math.abs(v.speed) > 18 && Math.random() < dt * 14 * OW.wet) { const fx = Math.sin(v.h), fz = Math.cos(v.h); owSmoke(v.x - fx * 2, v.y, v.z - fz * 2, 0.5); }
  if (p.fig) p.fig.visible = false;
}
function owVehVisual(dt) {
  const v = OW.veh; if (!v) return; const m = v.mesh, fx = Math.sin(v.h), fz = Math.cos(v.h), hw = v.stats.wid * 0.5, L = v.stats.len * 0.4;
  const hf = owH(v.x + fx * L, v.z + fz * L), hb = owH(v.x - fx * L, v.z - fz * L), hl = owH(v.x - fz * hw, v.z + fx * hw), hr = owH(v.x + fz * hw, v.z - fx * hw), y = (hf + hb) / 2;
  v.pitch += (Math.atan2(hf - hb, L * 2) - v.pitch) * Math.min(1, dt * 12); v.roll += (Math.atan2(hl - hr, hw * 2) - v.roll) * Math.min(1, dt * 12);
  m.position.set(v.x, Math.max(v.y, y) + 0.02, v.z); m.rotation.set(-v.pitch * 0.9, v.h, v.roll * 0.9, 'YXZ'); m.visible = !(OW.pl.mode === 'car' && OW.camMode === 1 && v.type !== 'f1'); if (OW.pl.mode === 'car' && OW.camMode === 1) m.visible = false;
  const wh = m.userData.wheels; if (wh) wh.forEach(w => { w.rotation.x += v.speed * dt / 0.34; }); // Räder drehen
  const tl = m.userData.tail; if (tl) tl.forEach(t => { t.material.emissiveIntensity = v.brake ? 2.2 : 0.5; }); const hd = m.userData.head; if (hd) hd.forEach(t => { t.material.emissiveIntensity = OW.night > 0.4 ? 2.2 : 0.3; });
  if (OW.night > 0.4 && OW.pl.mode === 'car') { if (!OW.hl) { OW.hl = new THREE.SpotLight(0xfff0cc, 2.2, 90, 0.5, 0.6, 1.2); OW.S.add(OW.hl); OW.S.add(OW.hl.target); } OW.hl.visible = true; OW.hl.position.set(v.x + fx * 2, v.y + 1, v.z + fz * 2); OW.hl.target.position.set(v.x + fx * 30, v.y, v.z + fz * 30); } else if (OW.hl) OW.hl.visible = false;
}
// ---- Kamera -------------------------------------------------------------------------------------------------------------------------------------
function owCamera(dt) {
  const p = OW.pl, cam = OW.cam, v = OW.veh; let tx, ty, tz, lx, ly, lz, fov = OW.fov;
  if (OW.photo) { fov = OW.fov; } else fov = 65 + (p.mode === 'car' && v ? Math.min(14, Math.abs(v.speed) * 0.1) : 0);
  if (p.mode === 'car' && v) {
    const f = OW.camMode, vel = Math.hypot(v.vx, v.vz), dir = vel > 4 ? Math.atan2(v.vx, v.vz) : v.h; let da = dir - v.h; while (da > Math.PI) da -= 6.2832; while (da < -Math.PI) da += 6.2832; if (Math.abs(v.speed) < 0) da = 0; const target = v.h + da * 0.45 + (OW.clock - (OW.look || -9) < 1.5 ? 0 : 0);
    OW.camH = OW.camH === undefined ? target : OW.camH; let dd = target - OW.camH; while (dd > Math.PI) dd -= 6.2832; while (dd < -Math.PI) dd += 6.2832; OW.camH += dd * Math.min(1, dt * 4);
    const ch = OW.look && OW.clock - OW.look < 2 ? p.yaw : OW.camH; if (!(OW.look && OW.clock - OW.look < 2)) p.yaw = OW.camH;
    if (f === 1) { const hf = v.type === 'f1' ? 1.0 : 1.25, fwd = v.type === 'f1' ? 0.2 : 0.1; tx = v.x + Math.sin(v.h) * fwd; ty = v.y + hf; tz = v.z + Math.cos(v.h) * fwd; lx = tx + Math.sin(v.h + OW.steerLook * 0) * 20; ly = ty - 0.1; lz = tz + Math.cos(v.h) * 20; }
    else { const dist = (f === 2 ? 12 : OW.camDist) + Math.min(4, Math.abs(v.speed) * 0.03), hgt = 2.4 + (OW.camDist - 7) * 0.2 + p.pitch * 3; tx = v.x - Math.sin(ch) * dist; tz = v.z - Math.cos(ch) * dist; ty = v.y + hgt; lx = v.x + Math.sin(ch) * 4; ly = v.y + 1.0; lz = v.z + Math.cos(ch) * 4; }
  } else {
    const dist = OW.photo ? OW.camDist * 0.8 : Math.min(OW.camDist, 8), cp = Math.cos(p.pitch), sy = Math.sin(p.yaw), cy = Math.cos(p.yaw); const ex = p.x - sy * dist * cp, ez = p.z - cy * dist * cp, ey = p.y + 1.7 + Math.sin(p.pitch) * dist; tx = ex; ty = ey; tz = ez; lx = p.x; ly = p.y + 1.4; lz = p.z;
  }
  // Kamera nicht unter dem Gelände / in Gebäuden: einfache Bodenprüfung
  const g = owGround(tx, tz, p.fl) + 0.6; if (p.mode !== 'car' || OW.camMode !== 1) ty = Math.max(ty, g);
  if (OW.cx === undefined) { OW.cx = tx; OW.cy = ty; OW.cz = tz; } const k = p.mode === 'car' && OW.camMode === 1 ? 1 : Math.min(1, dt * 14); OW.cx += (tx - OW.cx) * k; OW.cy += (ty - OW.cy) * k; OW.cz += (tz - OW.cz) * k;
  cam.position.set(OW.cx, OW.cy, OW.cz); cam.lookAt(lx, ly, lz); if (OW.shake > 0) { OW.shake -= dt; cam.position.y += (Math.random() - 0.5) * 0.1; }
  if (Math.abs(cam.fov - fov) > 0.05) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 6); cam.updateProjectionMatrix(); }
}
OW.steerLook = 0;

// ---- Weltanimation (Türen, Aufzug, Ventilator, NPCs, Publikum) ---------------------------------------------------------------------------------------
function owWorldAnim(dt) {
  const p = OW.pl, hour = OW.save.time;
  OW.poiLive.forEach(ent => {
    const a = ent.auto; if (a) {
      const d = Math.hypot(p.x - a.ox, p.z - a.oz), want = d < 5.2 && p.fl === 0 ? 1 : 0; a.o += (want - a.o) * Math.min(1, dt * 4); [a.l, a.r].forEach((m, i) => { if (m.userData.bx === undefined) m.userData.bx = m.position.x; m.position.x = m.userData.bx + (i ? 1 : -1) * a.o * 1.7; if (m.userData.col) m.userData.col.off = a.o > 0.55; });
      if (a.rol) { const r = a.rol; if (r.userData.by === undefined) r.userData.by = r.position.y; r.userData.o = (r.userData.o || 0) + ((a.rolOpen ? 1 : 0) - (r.userData.o || 0)) * Math.min(1, dt * 2); r.position.y = r.userData.by + r.userData.o * 5.1; if (r.userData.col) r.userData.col.off = r.userData.o > 0.8; }
    }
    if (ent.turn) ent.turn.forEach((m, i) => { m.rotation.y += dt * 0.4; }); if (ent.fan) ent.fan.rotation.x += dt * (ent.fanOn ? 22 : 1.2); if (ent.wt && ent.fanOn) ent.wt.position.y = 1.2 + Math.sin(OW.clock * 40) * 0.01;
    if (ent.crowd) { ent.cT = (ent.cT || 0) - dt; if (ent.cT <= 0) { ent.cT = 0.07; const mt = new THREE.Matrix4(), s = ent.crowdPos, hype = 0.6 + (OW.act && OW.act.id === 'lap' ? 0.8 : 0) + (OW.wx === 'rain' ? -0.3 : 0); for (let i = 0; i < s.length; i += 1) { mt.makeTranslation(s[i][0], s[i][1] + Math.max(0, Math.sin(OW.clock * 5 + s[i][0] * 0.35 + (i % 7))) * 0.28 * hype, s[i][2]); ent.crowd.setMatrixAt(i, mt); } ent.crowd.instanceMatrix.needsUpdate = true; } }
    if (ent.lamp) ent.lamp.intensity = OW.night > 0.35 ? 2.4 : 0; if (ent.beacon && ent.lamp) { ent.g.rotation.y = 0; }
    if (ent.lights) ent.lights.forEach(L => { if (L !== ent.lamp) L.visible = OW.interior; });
  });
  OW.npcs.forEach(n => { const away = hour < 5.5 || hour > 23.5; if (n.sched !== 0) n.grp.visible = !away || n.still; if (!n.grp.visible) return; const d = Math.hypot(p.x - n.x, p.z - n.z); if (d < 9) { let da = Math.atan2(p.x - n.x, p.z - n.z) - n.grp.rotation.y; while (da > Math.PI) da -= 6.2832; while (da < -Math.PI) da += 6.2832; n.grp.rotation.y += da * Math.min(1, dt * 5); } else { let da = n.ry0 - n.grp.rotation.y; while (da > Math.PI) da -= 6.2832; while (da < -Math.PI) da += 6.2832; n.grp.rotation.y += da * Math.min(1, dt * 2); } n.grp.rotation.z = Math.sin(OW.clock * 1.5 + n.ph) * 0.015; });
  // Wegpunkt-Beacon
  if (OW.wp) { if (!OW.wpM) { OW.wpM = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 120, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd60a, transparent: true, opacity: 0.35, side: THREE.DoubleSide, fog: false, depthWrite: false })); OW.S.add(OW.wpM); } OW.wpM.visible = true; OW.wpM.position.set(OW.wp.x, owH(OW.wp.x, OW.wp.z) + 60, OW.wp.z); } else if (OW.wpM) OW.wpM.visible = false;
}
function owCoins(dt) {
  const p = OW.pl, rng = 4.2; OW.chunks.forEach(ch => { const c = ch.coin; if (!c || !c.mesh.parent) return; c.mesh.rotation.y += dt * 2.5; c.mesh.position.y = owH(c.x, c.z) + 1.7 + Math.sin(OW.clock * 3 + c.x) * 0.2; if (Math.abs(p.x - c.x) < rng && Math.abs(p.z - c.z) < rng && Math.hypot(p.x - c.x, p.z - c.z) < rng) { c.mesh.parent.remove(c.mesh); OW.save.col[c.id] = 1; ch.coin = null; owGain(300, MZ('Münze gesammelt', 'Coin collected'), 4); owToast('🪙 +300'); OWAud.blip(880); } });
}
// ---- Interaktion --------------------------------------------------------------------------------------------------------------------------------
function owInteractScan() {
  const p = OW.pl; let best = null, bd = 1e9; if (p.mode === 'foot' && !OW.lift) { for (const o of OW.inter) { if (o.fl !== undefined && o.fl !== -1 && o.fl !== p.fl) continue; if (o.label === null || o.label === '') continue; const d = Math.hypot(p.x - o.x, p.z - o.z); if (d < o.r && d < bd) { bd = d; best = o; } } const v = OW.veh; if (v && Math.hypot(p.x - v.x, p.z - v.z) < 6.5 && (!best || Math.hypot(p.x - v.x, p.z - v.z) < bd)) best = { car: true, label: owName('Einsteigen (' + owT(OW.VEH[v.type].n) + ')', 'Enter (' + owT(OW.VEH[v.type].n) + ')') }; }
  else if (p.mode === 'car' && OW.veh && Math.abs(OW.veh.speed) < 6) best = { exit: true, label: owName('Aussteigen', 'Get out') };
  OW.target = best;
}
function owInteract() {
  const p = OW.pl, t = OW.target; if (!t || OW.lift) return;
  if (t.car) { owEnterCar(); return; } if (t.exit) { owExitCar(); return; } try { t.act(); } catch (e) { console.warn(e); }
}
function owEnterCar() { const p = OW.pl, v = OW.veh; if (!v) return; p.mode = 'car'; p.fl = 0; OW.camH = v.h; OW.look = null; owToast(MZ('Los geht’s! V = Kamera, Leertaste = Handbremse', 'Let’s go! V = camera, Space = handbrake')); }
function owExitCar() { const p = OW.pl, v = OW.veh; p.mode = 'foot'; v.vx = v.vz = 0; v.speed = 0; const fx = Math.sin(v.h), fz = Math.cos(v.h), rx = -fz, rz = fx; p.x = v.x + rx * (v.stats.wid * 0.5 + 1.1); p.z = v.z + rz * (v.stats.wid * 0.5 + 1.1); p.yaw = v.h; p.face = undefined; p.y = owH(p.x, p.z); owCollide(p, 0.42, 0, null); }
function owCallCar() { const p = OW.pl, v = OW.veh; if (!v || p.mode === 'car') return; if (Math.hypot(p.x - v.x, p.z - v.z) < 4) { owEnterCar(); return; } v.x = p.x + Math.sin(p.yaw) * 6; v.z = p.z + Math.cos(p.yaw) * 6; v.h = p.yaw + Math.PI / 2; v.vx = v.vz = 0; owToast(MZ('Fahrzeug gerufen', 'Vehicle called')); }
function owElevator(ent) { const p = OW.pl, P = ent.P, L = OW.levels.find(l => l.owner === ent); if (!L) return; const to = p.fl ? 0 : 1; owElevatorTo(ent, to ? L.y : owH(P.x - 6, P.z), to, P.x - 6, P.z); }
function owElevatorTo(ent, y, fl, tx, tz) { const p = OW.pl; OW.lift = { t: 0, d: 2.4, y0: p.y, y1: y, fl, tx, tz, sw: false }; OWAud.blip(520); }
function owLiftUpdate(dt) { const l = OW.lift, p = OW.pl; l.t += dt; const k = Math.min(1, l.t / l.d), e = k * k * (3 - 2 * k); p.y = owLerp(l.y0, l.y1, e); if (!l.sw && k > 0.1) { l.sw = true; p.x = l.tx; p.z = l.tz; } if (p.fig) { p.fig.position.set(p.x, p.y, p.z); } if (k >= 1) { p.fl = l.fl; OW.lift = null; OWAud.blip(740); } }
// ---- Dialoge, Panels ---------------------------------------------------------------------------------------------------------------------------
function owModal(html, cls) { const o = $('#owOv'), m = el('div', 'ow-modal ' + (cls || ''), `<div class="ow-mbox">${html}</div>`); o.appendChild(m); OW.modals.push(m); OW.paused = true; return m; }
function owModalClose() { const m = OW.modals.pop(); if (m) m.remove(); if (!OW.modals.length) { OW.paused = false; OW.dlg = null; } }
function owTalk(npc) { if (!npc.lines.length) return; OW.dlg = npc; owTalkNext(true); }
function owTalkNext(first) { const n = OW.dlg; if (!n) return; if (!first) owModalClose(); n.li = n.li === undefined ? 0 : n.li; const line = owT(n.lines[n.li % n.lines.length]); n.li++; OW.dlg = n; const m = owModal(`<div class="ow-dlg"><b>${n.name}</b><small>${n.role}</small><p>“${line}”</p><div class="ow-btns"><button class="btn" id="dN" type="button">${MZ('Weiter [E]', 'Next [E]')}</button><button class="btn pri" id="dC" type="button">${MZ('Schließen [Esc]', 'Close [Esc]')}</button></div></div>`, 'dlg'); m.querySelector('#dN').onclick = () => owTalkNext(); m.querySelector('#dC').onclick = () => { OW.dlg = null; owModalClose(); }; OW.dlg = n; }
function owInfo(title, body, btns) { const m = owModal(`<h3>${title}</h3><div class="ow-body">${body}</div><div class="ow-btns" id="ibtns"></div>`); const bh = m.querySelector('#ibtns'); (btns || []).concat([[MZ('Schließen', 'Close'), null, 1]]).forEach(b => { const x = el('button', 'btn' + (b[2] ? ' pri' : ''), b[0]); x.type = 'button'; x.onclick = () => { if (b[1]) b[1](); else owModalClose(); }; bh.appendChild(x); }); return m; }
function owOpenGarageUI() { owExitTo(() => { try { openEco('garage'); } catch (e) { renderMain(); } }); }
function owOpenVehMenu() {
  const sv = OW.save, rows = OW.VKEYS.map(k => { const V = OW.VEH[k], own = !!sv.owned[k], cur = sv.cur === k, S = owVStats(k); return `<div class="ow-row${cur ? ' on' : ''}"><i>${V.ic}</i><div><b>${owT(V.n)}</b><small>${Math.round(S.top * 3.6)} km/h · ${S.acc.toFixed(0)} acc · ${S.grip.toFixed(1)} grip${S.dmg ? ' · ' + MZ('Schaden', 'dmg') + ' ' + Math.round(S.dmg) + '%' : ''}</small></div><button class="btn ${own ? (cur ? '' : 'pri') : 'gold'}" data-k="${k}" type="button">${cur ? MZ('Aktiv', 'Active') : own ? MZ('Wählen', 'Select') : '🪙 ' + fmtN(V.price)}</button></div>`; }).join('');
  const m = owModal(`<h3>${MZ('Fahrzeugauswahl', 'Vehicle selection')}</h3><p class="mute">${MZ('Dein Guthaben', 'Your balance')}: 🪙 ${fmtN(owBal())}</p><div class="ow-list">${rows}</div><div class="ow-btns"><button class="btn pri" id="vC" type="button">${MZ('Schließen', 'Close')}</button></div>`);
  m.querySelector('#vC').onclick = owModalClose; m.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k; if (!sv.owned[k]) { if (!owPay(OW.VEH[k].price, owT(OW.VEH[k].n))) return; sv.owned[k] = 1; sv.veh[k] = sv.veh[k] || { col: null, tune: [0, 0, 0, 0], dmg: 0 }; owToast(MZ('Gekauft: ', 'Bought: ') + owT(OW.VEH[k].n)); } if (sv.cur !== k || true) { const p = OW.pl; const wasCar = p.mode === 'car'; const x = wasCar ? OW.veh.x : p.x + Math.sin(p.yaw) * 5, z = wasCar ? OW.veh.z : p.z + Math.cos(p.yaw) * 5, h = wasCar ? OW.veh.h : p.yaw + Math.PI / 2; owSpawnVeh(k, x, z, h); if (wasCar) { OW.pl.mode = 'car'; } else if (owLevelAt(p.x, p.z) || p.fl) { OW.veh.x = p.x; } } owModalClose(); owOpenVehMenu(); });
}
function owOpenShop() {
  const sv = OW.save, k = sv.cur, d = sv.veh[k], V = OW.VEH[k], S = owVStats(k), names = [MZ('Motor', 'Engine'), MZ('Reifen', 'Tyres'), MZ('Bremsen', 'Brakes'), MZ('Aero', 'Aero')];
  const tune = d.tune.map((l, i) => `<div class="ow-row"><div><b>${names[i]}</b><small>${MZ('Stufe', 'Level')} ${l}/3</small></div>${l >= 3 ? `<span class="mute">MAX</span>` : `<button class="btn pri" data-t="${i}" type="button">🪙 ${fmtN(15000 * (l + 1) * (l + 1))}</button>`}</div>`).join('');
  const rep = d.dmg > 0 ? `<button class="btn pri" id="rp" type="button">${MZ('Komplett reparieren', 'Full repair')} · 🪙 ${fmtN(Math.round(d.dmg * 400))}</button>` : `<span class="mute">${MZ('Kein Schaden', 'No damage')}</span>`;
  const sw = k === 'f1' ? `<p class="mute">${MZ('Die F1-Lackierung wählst du in der Garage.', 'Pick the F1 livery in the garage.')} <button class="btn" id="gl" type="button">${MZ('Garage öffnen', 'Open garage')}</button></p>` : `<div class="ow-sw">${OW.PAL.map(c => `<button class="sw" data-c="${c}" style="background:${c}" type="button"></button>`).join('')}</div>`;
  const m = owModal(`<h3>${MZ('Werkstatt', 'Workshop')} – ${owT(V.n)}</h3><p class="mute">🪙 ${fmtN(owBal())} · ${Math.round(S.top * 3.6)} km/h · ${MZ('Schaden', 'Damage')} ${Math.round(d.dmg)}%</p><div class="ow-list">${tune}</div><div class="ow-btns">${rep}</div><h4>${MZ('Lackierung', 'Paint')}</h4>${sw}<div class="ow-btns"><button class="btn pri" id="sC" type="button">${MZ('Schließen', 'Close')}</button></div>`);
  m.querySelector('#sC').onclick = owModalClose; m.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const i = +b.dataset.t, l = d.tune[i]; if (!owPay(15000 * (l + 1) * (l + 1), names[i] + ' ' + (l + 1))) return; d.tune[i]++; owToast(MZ('Tuning eingebaut: ', 'Upgrade fitted: ') + names[i]); owModalClose(); owOpenShop(); });
  const rpb = m.querySelector('#rp'); if (rpb) rpb.onclick = () => { if (!owPay(Math.round(d.dmg * 400), MZ('Reparatur', 'Repair'))) return; d.dmg = 0; owToast(MZ('Repariert', 'Repaired')); owModalClose(); owOpenShop(); };
  m.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { d.col = b.dataset.c; const v = OW.veh; owSpawnVeh(k, v.x, v.z, v.h); if (OW.pl.mode === 'car') OW.pl.mode = 'car'; owModalClose(); owOpenShop(); }); const gl = m.querySelector('#gl'); if (gl) gl.onclick = () => { owModalClose(); owOpenGarageUI(); };
}
function owQuickRepair() { const sv = OW.save, d = sv.veh[sv.cur]; if (d.dmg < 1) { owToast(MZ('Dein Fahrzeug hat keinen Schaden.', 'Your vehicle has no damage.')); return; } if (!owPay(2000, MZ('Schnellreparatur', 'Quick repair'))) return; d.dmg = Math.max(0, d.dmg - 30); owToast(MZ('Schaden −30 %', 'Damage −30 %')); }
function owOpenAero(ent) {
  const sv = OW.save, k = sv.cur, S = owVStats(k), d = sv.veh[k], on = ent.fanOn; const v250 = 250 / 3.6, df = Math.round((0.35 + S.df * 1.4) * 0.5 * 1.2 * v250 * v250 * 0.9 / 9.81), cd = (0.62 - S.df * 0.12).toFixed(2);
  const m = owModal(`<h3>${MZ('Windkanal', 'Wind tunnel')}</h3><p class="mute">${owT(OW.VEH[k].n)} · ${MZ('Messung bei 250 km/h', 'Measured at 250 km/h')}</p><div class="ow-stats"><div><small>${MZ('Abtrieb', 'Downforce')}</small><b>${df} kg</b></div><div><small>Cd</small><b>${cd}</b></div><div><small>${MZ('Aero-Stufe', 'Aero level')}</small><b>${d.tune[3]}/3</b></div></div><div class="ow-btns"><button class="btn" id="fn" type="button">${on ? MZ('Ventilator aus', 'Fan off') : MZ('Ventilator an', 'Fan on')}</button>${d.tune[3] < 3 ? `<button class="btn pri" id="ua" type="button">${MZ('Aero-Upgrade', 'Aero upgrade')} · 🪙 ${fmtN(15000 * (d.tune[3] + 1) * (d.tune[3] + 1))}</button>` : ''}<button class="btn" id="aC" type="button">${MZ('Schließen', 'Close')}</button></div><p class="mute small">${MZ('Mehr Abtrieb = mehr Grip in schnellen Kurven. Gilt für die Open-World-Fahrphysik.', 'More downforce = more grip in fast corners. Applies to the open-world driving model.')}</p>`);
  m.querySelector('#aC').onclick = owModalClose; m.querySelector('#fn').onclick = () => { ent.fanOn = !ent.fanOn; owModalClose(); owOpenAero(ent); }; const ua = m.querySelector('#ua'); if (ua) ua.onclick = () => { const l = d.tune[3]; if (!owPay(15000 * (l + 1) * (l + 1), 'Aero ' + (l + 1))) return; d.tune[3]++; owModalClose(); owOpenAero(ent); };
}
function owOpenTelemetry() { const s = OW.save.st, r = OW.save.rec; owInfo(MZ('Telemetrie', 'Telemetry'), `<div class="ow-stats"><div><small>${MZ('Strecke gesamt', 'Total distance')}</small><b>${s.km.toFixed(1)} km</b></div><div><small>${MZ('Topspeed', 'Top speed')}</small><b>${Math.round(s.top)} km/h</b></div><div><small>${MZ('Beste Runde', 'Best lap')}</small><b>${r.lap ? owFmtT(r.lap) : '–'}</b></div><div><small>${MZ('Drift-Rekord', 'Drift record')}</small><b>${Math.round(s.drift)}</b></div><div><small>${MZ('Münzen gesammelt', 'Coins collected')}</small><b>${Object.keys(OW.save.col).length}</b></div><div><small>${MZ('Entdeckte Gebiete', 'Areas discovered')}</small><b>${OW.save.nv}</b></div></div>`); }
function owOpenBriefing() {
  const sv = OW.save, s = sv.st, T = TEAMS[state.teamIdx] || TEAMS[0], g = [[MZ('20 km fahren', 'Drive 20 km'), s.km, 20], [MZ('10 Münzen sammeln', 'Collect 10 coins'), Object.keys(sv.col).length, 10], [MZ('1 Straßenrennen gewinnen', 'Win 1 street race'), s.wins, 1], [MZ('Drift-Score 2000', 'Drift score 2000'), s.drift, 2000], [MZ('3 Fotos schießen', 'Take 3 photos'), s.photos, 3], [MZ('Bestzeit auf der Rennstrecke', 'Set a lap time on the circuit'), sv.rec.lap ? 1 : 0, 1]];
  owInfo(MZ('Teamübersicht & Ziele', 'Team overview & goals'), `<p><b>${T.name}</b> · ${T.drivers.map(d => '#' + d.num + ' ' + d.last).join(' · ')}</p>` + g.map(x => `<div class="ow-goal"><span>${x[0]}</span><div class="bar"><i style="width:${Math.min(100, x[1] / x[2] * 100)}%"></i></div><em>${Math.min(x[2], Math.round(x[1] * 10) / 10)}/${x[2]}</em></div>`).join(''), [[MZ('Manager-Modus öffnen', 'Open Manager mode'), () => owExitTo(() => { if (typeof MODE_HANDLERS.mgr === 'function') MODE_HANDLERS.mgr(); }), 0]]);
}
function owSummit() { const s = OW.save.st; if (s.summit) { owToast(MZ('Du warst schon hier – tolle Aussicht!', 'You have been here – great view!')); return; } s.summit = 1; owGain(5000, MZ('Gipfel erreicht', 'Summit reached'), 60); owToast(MZ('Gipfel erreicht! +5.000 Münzen', 'Summit reached! +5,000 coins')); }
const owFmtT = t => { const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2); };

// ---- Aktivitäten ----------------------------------------------------------------------------------------------------------------------------------
OW.ACTS = [
  { id: 'race', ic: '🏁', n: owName('Straßenrennen', 'Street race'), d: owName('8 Checkpoints durch die Stadt gegen 3 Rivalen.', '8 checkpoints through the city against 3 rivals.'), at: [50, 50] },
  { id: 'lap', ic: '⏱️', n: owName('Zeitfahren Rennstrecke', 'Circuit time trial'), d: owName('Fahre 3 Runden auf der Rennstrecke im Paddock.', 'Drive 3 laps on the paddock circuit.'), at: [1800, 174] },
  { id: 'drift', ic: '💨', n: owName('Drift-Event', 'Drift event'), d: owName('60 Sekunden: Sammle so viele Driftpunkte wie möglich (Leertaste).', '60 seconds: rack up drift points (Space).'), at: [50, 50] },
  { id: 'scout', ic: '🧭', n: owName('Streckenerkundung', 'Track recon'), d: owName('Besuche 6 Kurven der Rennstrecke zu Fuß oder im Auto.', 'Visit 6 corners of the circuit on foot or by car.'), at: [1800, 0] },
  { id: 'test', ic: '📈', n: owName('Fahrzeugtest', 'Vehicle test'), d: owName('0–100, 0–200, Topspeed und Bremsweg auf der Flughafen-Piste.', '0–100, 0–200, top speed and braking on the runway.'), at: [-285, 2700] },
  { id: 'photo', ic: '📷', n: owName('Foto-Challenge', 'Photo challenge'), d: owName('Fotografiere 5 Wahrzeichen (F = Fotomodus, P = Foto).', 'Photograph 5 landmarks (F = photo mode, P = shoot).'), at: [50, 50] },
  { id: 'event', ic: '🏆', n: owName('Grand Prix (Motorsportveranstaltung)', 'Grand Prix (motorsport event)'), d: owName('Starte am Start/Ziel-Tor einen echten Grand Prix mit voller Rennsimulation.', 'Start a full Grand Prix at the start/finish gate.'), at: [1800, 190] },
  { id: 'mp', ic: '🌐', n: owName('Multiplayer-Erkundung', 'Multiplayer exploration'), d: owName('Nicht verfügbar: dafür braucht das Spiel einen Server.', 'Unavailable: this needs a game server.'), at: null, off: true }
];
Object.defineProperty(OW, 'PH', { get() { return OW._ph || (OW._ph = [['hotel', MZ('Dachterrasse des Grand Hotels', 'Rooftop of the Grand Hotel'), 160, -250, 250], ['light', MZ('Leuchtturm', 'Lighthouse'), 200, -1830, 120], ['peak', MZ('Gipfelkreuz', 'Summit flag'), 140, 120, -1850], ['airport', MZ('Flughafen-Tower', 'Airport tower'), 260, 60, 2582], ['paddock', MZ('Tribüne am Start/Ziel', 'Main grandstand'), 260, 1800, 205]]); } });
function owStartAct(id) {
  const A = OW.ACTS.find(a => a.id === id), p = OW.pl, v = OW.veh; if (!A) return; if (OW.act) { owToast(MZ('Beende zuerst die laufende Aktivität.', 'Finish the current activity first.'), true); return; }
  if (id === 'event') { owExitTo(() => openSetup('gp')); return; }
  if (id === 'mp') { owInfo(MZ('Multiplayer', 'Multiplayer'), MZ('Multiplayer-Erkundung ist nicht eingebaut: Dafür wäre ein Server nötig, den dieses lokale Spiel nicht hat.', 'Multiplayer exploration is not built in: it would need a game server, which this local game does not have.')); return; }
  if (id === 'photo') { owPhotoStart(); return; }
  if (id === 'scout') { const T = OW.track; if (!T) { owToast(MZ('Fahre zuerst zur Rennstrecke im Paddock (Karte M).', 'Go to the paddock circuit first (map M).'), true); return; } const names = ['1', '3', '5', '7', '9', '11'], cps = names.map((n, i) => { const q = T.pts[Math.floor(T.N * (i + 0.5) / 6)]; return { x: q[0], z: q[1], r: 22, label: MZ('Kurve ', 'Turn ') + n }; }); OW.act = { id, cps, i: 0, t0: OW.clock, T: 0 }; owToast(MZ('Streckenerkundung gestartet!', 'Track recon started!')); owActWp(); return; }
  if (!v || p.mode !== 'car') { owToast(MZ('Steige in ein Fahrzeug, um zu starten.', 'Get into a vehicle to start.'), true); return; }
  if (id === 'race') { const pts = [[400, 400], [800, 400], [800, 0], [400, -400], [0, -400], [-400, -400], [-400, 0], [0, 0]], cps = pts.map((q, i) => ({ x: q[0], z: q[1], r: 24, label: (i + 1) + '/8' })); const rivals = [0, 1, 2].map(k => { const m = owRoadModel(['sport', 'hyper', 'classic'][k], ['#2a6df4', '#ffb300', '#2fbf4a'][k], 1); OW.S.add(m); return { m, s: -12 - k * 6, v: 0, spd: v.stats.top * (0.5 + k * 0.03 + Math.random() * 0.04), lane: (k - 1) * 3.2, path: [[50, 50]].concat(pts) }; }); OW.act = { id, cps, i: 0, t0: OW.clock, rivals, place: 4, started: false, cd: 3.4 }; v.x = 40; v.z = 70; v.h = 0; v.vx = v.vz = 0; owToast(MZ('Straßenrennen: Start in 3 …', 'Street race: starting in 3 …')); owActWp(); return; }
  if (id === 'drift') { OW.act = { id, t: 60, score: 0, combo: 1, best: 0 }; owToast(MZ('Drift-Event! 60 Sekunden.', 'Drift event! 60 seconds.')); return; }
  if (id === 'lap') { const T = OW.track; if (!T) { owToast(MZ('Fahre zur Rennstrecke im Paddock (Karte M).', 'Go to the paddock circuit (map M).'), true); return; } const cps = [0, 0.25, 0.5, 0.75].map((f, i) => { const q = T.pts[Math.floor(T.N * f) % T.N]; return { x: q[0], z: q[1], r: 20, label: i ? MZ('Sektor ', 'Sector ') + i : MZ('Start/Ziel', 'Start/finish') }; }); OW.act = { id, cps, i: 1, lap: 0, t0: -1, lt: OW.clock, laps: [], T: 0, armed: false, T0: T }; owToast(MZ('Fahre über die Start/Ziel-Linie und starte die erste Runde!', 'Cross the start/finish line to start your first lap!')); owActWp(true); return; }
  if (id === 'test') { OW.act = { id, t: 0, phase: 0, t100: 0, t200: 0, top: 0, brakeD: 0, lock: false, started: false, res: [] }; owToast(MZ('Fahrzeugtest: Gas geben! (Vollgas auf der Piste)', 'Vehicle test: floor it! (full throttle on the runway)')); return; }
}
function owActWp(first) { const a = OW.act; if (!a || !a.cps) return; const c = a.cps[a.i % a.cps.length]; OW.wp = { x: c.x, z: c.z, label: c.label }; }
function owActEnd(res) {
  const a = OW.act; if (a && a.rivals) a.rivals.forEach(r => OW.S.remove(r.m)); OW.act = null; OW.wp = null;
  if (res) owInfo(res.title, res.body);
}
function owActUpdate(dt) {
  const a = OW.act; if (!a) return; const p = OW.pl, v = OW.veh, sv = OW.save, inCar = p.mode === 'car' && v;
  if (a.id === 'race') {
    if (a.cd > 0) { a.cd -= dt; if (inCar) { v.vx = v.vz = 0; } if (a.cd <= 0) { a.started = true; a.t0 = OW.clock; owToast(MZ('LOS!', 'GO!')); } else if (Math.ceil(a.cd) !== a.lastC) { a.lastC = Math.ceil(a.cd); OWAud.blip(440 + a.lastC * 0); } return; }
    // Rivalen fahren den Pfad kinematisch
    a.rivals.forEach(r => { if (r.done) return; r.s += r.spd * dt; let rem = r.s, k = 0; const path = r.path; let segs = []; for (let i = 0; i < path.length - 1; i++) { const L = Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]); segs.push(L); } for (; k < segs.length && rem > segs[k]; k++) rem -= segs[k]; if (k >= segs.length) { r.done = true; r.m.visible = false; if (!r.fin) r.fin = OW.clock - a.t0; return; } const A = path[k], B = path[k + 1], f = rem / segs[k], dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz), x = A[0] + dx * f + (-dz / L) * r.lane * -1, z = A[1] + dz * f + (dx / L) * r.lane * -1; r.m.position.set(x, Math.max(owBase(x, z), 1.6) + 0.07, z); r.m.rotation.y = Math.atan2(dx, dz); });
    if (!inCar) return; const c = a.cps[a.i]; if (Math.hypot(v.x - c.x, v.z - c.z) < c.r) { a.i++; OWAud.blip(900); if (a.i >= a.cps.length) { const t = OW.clock - a.t0, ahead = a.rivals.filter(r => r.fin !== undefined && r.fin < t).length, place = 1 + ahead + a.rivals.filter(r => !r.done && r.s / r.spd < t).length * 0; const pos = 1 + a.rivals.filter(r => r.fin !== undefined || r.s > 1.0 * (t * r.spd * 0 + a.rivals.length ? 0 : 0)).length * 0 + ahead; const prize = [0, 12000, 6000, 3000, 1000][pos] || 1000; sv.st.races++; if (pos === 1) sv.st.wins++; owGain(prize, MZ('Straßenrennen P', 'Street race P') + pos, 40 + (5 - pos) * 20); sv.rec.race = Math.min(sv.rec.race || 1e9, t); owActEnd({ title: MZ('Straßenrennen beendet', 'Street race finished'), body: `<div class="ow-stats"><div><small>${MZ('Platz', 'Place')}</small><b>P${pos}</b></div><div><small>${MZ('Zeit', 'Time')}</small><b>${owFmtT(t)}</b></div><div><small>${MZ('Prämie', 'Reward')}</small><b>🪙 ${fmtN(prize)}</b></div></div>` }); return; } owActWp(); }
  } else if (a.id === 'drift') {
    a.t -= dt; if (inCar && v.slip > 3.5 && Math.abs(v.speed) > 12 && v.surf !== 'water') { a.combo = Math.min(8, a.combo + dt * 0.8); a.score += v.slip * Math.abs(v.speed) * dt * 0.06 * a.combo; a.on = true; } else { a.combo = Math.max(1, a.combo - dt * 2); a.on = false; }
    if (a.t <= 0) { const sc = Math.round(a.score), prize = Math.min(30000, sc * 3), nb = sc > (sv.st.drift || 0); if (nb) sv.st.drift = sc; owGain(prize, 'Drift ' + sc, Math.min(120, 20 + sc / 80)); owActEnd({ title: MZ('Drift-Event beendet', 'Drift event finished'), body: `<div class="ow-stats"><div><small>${MZ('Punkte', 'Score')}</small><b>${sc}</b></div><div><small>${MZ('Prämie', 'Reward')}</small><b>🪙 ${fmtN(prize)}</b></div>${nb ? `<div><small>${MZ('Neuer Rekord!', 'New record!')}</small><b>★</b></div>` : ''}</div>` }); }
  } else if (a.id === 'scout') {
    const c = a.cps[a.i], x = inCar ? v.x : p.x, z = inCar ? v.z : p.z; if (Math.hypot(x - c.x, z - c.z) < c.r) { a.i++; OWAud.blip(900); owToast('✓ ' + c.label); if (a.i >= a.cps.length) { owGain(7000, MZ('Streckenerkundung', 'Track recon'), 60); owActEnd({ title: MZ('Streckenerkundung abgeschlossen', 'Track recon complete'), body: `<p>🪙 +7.000</p>` }); return; } owActWp(); }
  } else if (a.id === 'lap') {
    if (!inCar) return; const c = a.cps[a.i % 4]; if (Math.hypot(v.x - c.x, v.z - c.z) < c.r) { if (a.i % 4 === 0) { const now = OW.clock; if (a.t0 >= 0) { const lt = now - a.t0; a.laps.push(lt); owToast(MZ('Runde ', 'Lap ') + a.laps.length + ': ' + owFmtT(lt)); if (!sv.rec.lap || lt < sv.rec.lap) { sv.rec.lap = lt; owToast('★ ' + MZ('Neue Bestzeit!', 'New best lap!')); } } a.t0 = now; if (a.laps.length >= 3) { const best = Math.min(...a.laps), tgt = 2 * Math.PI * 250 / (v.stats.top * 0.5), prize = best < tgt ? 9000 : 3500; owGain(prize, MZ('Zeitfahren', 'Time trial'), 70); owActEnd({ title: MZ('Zeitfahren beendet', 'Time trial finished'), body: `<div class="ow-stats">${a.laps.map((t, i) => `<div><small>${MZ('Runde', 'Lap')} ${i + 1}</small><b>${owFmtT(t)}</b></div>`).join('')}<div><small>${MZ('Prämie', 'Reward')}</small><b>🪙 ${fmtN(prize)}</b></div></div>` }); return; } } a.i++; OWAud.blip(900); owActWp(); }
  } else if (a.id === 'test') {
    if (!inCar) return; const kmh = Math.abs(v.speed) * 3.6; if (!a.started) { if (kmh < 2 && owK('KeyW', 'ArrowUp')) { a.started = true; a.t0 = OW.clock; } else if (kmh > 2) { a.started = true; a.t0 = OW.clock; } return; } const t = OW.clock - a.t0; a.top = Math.max(a.top, kmh);
    if (!a.t100 && kmh >= 100) { a.t100 = t; owToast('0–100: ' + t.toFixed(2) + ' s'); } if (!a.t200 && kmh >= 200) { a.t200 = t; owToast('0–200: ' + t.toFixed(2) + ' s'); }
    if (a.phase === 0 && (t > 22 || (kmh > 20 && kmh < a.top - 12 && t > 8))) { a.phase = 1; a.lock = true; a.bx = v.x; a.bz = v.z; a.bs = kmh; owToast(MZ('Bremstest! Voll abbremsen …', 'Braking test! Full brakes …')); }
    else if (a.phase === 1 && kmh < 1) { a.brakeD = Math.hypot(v.x - a.bx, v.z - a.bz); sv.st.tests++; owGain(2500, MZ('Fahrzeugtest', 'Vehicle test'), 30); owActEnd({ title: MZ('Fahrzeugtest', 'Vehicle test') + ' – ' + owT(OW.VEH[v.type].n), body: `<div class="ow-stats"><div><small>0–100 km/h</small><b>${a.t100 ? a.t100.toFixed(2) + ' s' : '–'}</b></div><div><small>0–200 km/h</small><b>${a.t200 ? a.t200.toFixed(2) + ' s' : '–'}</b></div><div><small>${MZ('Topspeed', 'Top speed')}</small><b>${Math.round(a.top)} km/h</b></div><div><small>${MZ('Bremsweg aus', 'Braking from')} ${Math.round(a.bs)}</small><b>${a.brakeD.toFixed(0)} m</b></div></div><p class="mute">${MZ('Teste nach einem Tuning erneut und vergleiche!', 'Test again after tuning and compare!')}</p>` }); sv.rec.accel = sv.rec.accel || {}; if (a.t100) sv.rec.accel[v.type] = Math.min(sv.rec.accel[v.type] || 99, a.t100); }
  }
}
// Foto-Challenge
function owPhotoStart() { OW.act = { id: 'photo', i: OW.PH.findIndex(t => !OW.save.ph.done[t[0]]) }; if (OW.act.i < 0) { OW.act = null; owInfo(MZ('Foto-Challenge', 'Photo challenge'), MZ('Alle Wahrzeichen sind fotografiert!', 'All landmarks photographed!')); return; } owPhotoWp(); owToast(MZ('Foto-Challenge: Drücke F (Fotomodus) und fotografiere das Ziel.', 'Photo challenge: press F (photo mode) and shoot the target.')); }
function owPhotoWp() { const a = OW.act; if (!a || a.id !== 'photo') return; const t = OW.PH[a.i]; OW.wp = { x: t[3], z: t[4], label: t[1] }; }
function owPhotoToggle(on) { OW.photo = on === undefined ? !OW.photo : on; const h = $('#owHud'); if (h) h.classList.toggle('hidden', OW.photo); if (OW.photo) { owToast(MZ('Fotomodus: Maus = drehen, Rad = Zoom, G = Filter, P = Foto, Esc = zurück', 'Photo mode: mouse = look, wheel = zoom, G = filter, P = shoot, Esc = back')); } else OW.fov = 65; if (!OW.photo) { const cv = $('#owCv'); cv.style.filter = ''; } else owApplyFilter(); }
function owApplyFilter() { const cv = $('#owCv'); cv.style.filter = ['', 'sepia(.55) contrast(1.1)', 'grayscale(1) contrast(1.15)', 'saturate(1.6) contrast(1.08)', 'hue-rotate(-12deg) saturate(1.2) brightness(1.05)'][OW.filt]; }
function owTakePhoto() {
  let thumb = ''; try { const src = OW.R.domElement, c = document.createElement('canvas'); c.width = 192; c.height = 108; c.getContext('2d').drawImage(src, 0, 0, 192, 108); thumb = c.toDataURL('image/jpeg', 0.6); } catch (e) { /* */ }
  const sv = OW.save; sv.st.photos++; sv.ph.shots.unshift({ t: Date.now(), img: thumb }); if (sv.ph.shots.length > 6) sv.ph.shots.length = 6; const f = $('#owFlash'); if (f) { f.classList.add('on'); setTimeout(() => f.classList.remove('on'), 160); } OWAud.blip(1200);
  const a = OW.act; if (a && a.id === 'photo') { const t = OW.PH[a.i], cam = OW.cam, dx = t[3] - cam.position.x, dz = t[4] - cam.position.z, d = Math.hypot(dx, dz), dir = new THREE.Vector3(); cam.getWorldDirection(dir); const cosA = (dx * dir.x + dz * dir.z) / (d * Math.hypot(dir.x, dir.z) || 1); if (d < t[2] && cosA > 0.9) { sv.ph.done[t[0]] = 1; owGain(4000, MZ('Foto: ', 'Photo: ') + t[1], 40); owToast('✓ ' + t[1] + ' +4.000 🪙'); const nx = OW.PH.findIndex(q => !sv.ph.done[q[0]]); if (nx < 0) { OW.act = null; OW.wp = null; owToast(MZ('Foto-Challenge geschafft!', 'Photo challenge complete!')); } else { a.i = nx; owPhotoWp(); } } else owToast(MZ('Ziel nicht im Bild oder zu weit weg: ', 'Target not in frame or too far: ') + t[1], true); } else owToast(MZ('Foto gespeichert', 'Photo saved'));
}
