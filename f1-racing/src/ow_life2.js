// ===================================================================================================================
// OPEN WORLD · PADDOCK-LEBEN, Teil 2: offene Teamgaragen, Crew, Boxenstopps, fahrende Autos, Parc Fermé, Podium, Monitore
// ===================================================================================================================
// ---- einfache animierbare Person (Beine/Arme als Pivots) -------------------------------------------------------------
const OWL_SKIN = ['#e8b794', '#d39b73', '#b97a52', '#8a5636', '#6b4029'];
function owLifePerson(parent, x, z, o) {
  o = o || {}; const M = owMats(), f = new THREE.Group(), cloth = M.col(o.col || '#3a6ea5'), pants = M.col(o.pants || '#22262e'), skin = M.col(o.skin || OWL_SKIN[(Math.random() * 5) | 0]);
  const mk = (w, h, d, mat, px, py, pz, par) => owMesh(new THREE.BoxGeometry(w, h, d), mat, px, py, pz, par || f);
  const legs = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 0.12, 0.82, 0); f.add(p); mk(0.2, 0.82, 0.22, pants, 0, -0.41, 0, p); return p; });
  const body = mk(0.52, 0.66, 0.28, cloth, 0, 1.15, 0);
  const arms = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 0.34, 1.42, 0); f.add(p); mk(0.14, 0.62, 0.16, cloth, 0, -0.3, 0, p); mk(0.13, 0.13, 0.15, skin, 0, -0.66, 0, p); return p; });
  const head = owMesh(new THREE.SphereGeometry(0.17, 10, 8), skin, 0, 1.66, 0, f);
  if (o.helmet) owMesh(new THREE.SphereGeometry(0.2, 10, 8), M.col(o.helmet), 0, 1.7, 0, f); else owMesh(new THREE.CylinderGeometry(0.19, 0.19, 0.08, 10), M.col(o.cap || o.col || '#fff'), 0, 1.8, 0, f);
  f.position.set(x, o.y || 0, z); f.rotation.y = o.ry || 0; parent.add(f);
  return { g: f, legs, arms, body, ph: Math.random() * 6, hold: null };
}
function owLifeWalk(p, t, amt) { p.legs[0].rotation.x = Math.sin(t) * 0.7 * amt; p.legs[1].rotation.x = -Math.sin(t) * 0.7 * amt; p.arms[0].rotation.x = -Math.sin(t) * 0.55 * amt; p.arms[1].rotation.x = Math.sin(t) * 0.55 * amt; }
function owLifeWork(p, t) { p.arms[0].rotation.x = -1.25 + Math.sin(t * 22) * 0.08; p.arms[1].rotation.x = -1.2 + Math.cos(t * 19) * 0.08; p.legs[0].rotation.x = p.legs[1].rotation.x = 0; }

// ---- Aufbau auf das bestehende Paddock -----------------------------------------------------------------------------------------
const owLifeBuildPadOrig = owBuildPaddock;
owBuildPaddock = function (P, ent) {
  const g = owLifeBuildPadOrig(P, ent);
  try { owLifeBuildPad(P, ent, g); } catch (e) { console.warn('OWL build', e); }
  return g;
};
function owLifeBuildPad(P, ent, g) {
  const M = owMats(), L = owLifeS(); OWL.pad = { P, ent, g, cars: [], gar: [], runs: [], mon: [], crowdT: 0, tl: null, persons: [], umb: new Map(), photog: [], flashes: [] };
  const pad = OWL.pad;
  // Garagenfahrzeuge finden (Gruppe mit Autos bei z=152)
  const garG = g.children.find(c => c.isGroup && c.children.length >= 2 && c.children[0].position && Math.abs(c.children[0].position.z - 152) < 0.3 && Math.abs(c.children[0].rotation.y - Math.PI) < 0.01);
  TEAMS.forEach((T, i) => {
    const gx = owlGx(i), col = T.color || '#e8002d'; const G = { i, gx, T, mech: [], mon: null, lights: [], active: false, car: null };
    pad.gar.push(G);
    // altes massives Garagenhaus entfernen → offene Box mit Innenleben
    for (let k = g.children.length - 1; k >= 0; k--) { const m = g.children[k]; if (m.userData && m.userData.col && m.geometry && m.geometry.parameters && m.geometry.parameters.width === 22 && m.geometry.parameters.height === 6.4 && Math.abs(m.position.x - gx) < 0.1) { const c = m.userData.col, ix = OW.colliders.indexOf(c); if (ix >= 0) OW.colliders.splice(ix, 1); if (g.userData.cols) { const j = g.userData.cols.indexOf(c); if (j >= 0) g.userData.cols.splice(j, 1); } g.remove(m); } }
    const wall = M.col('#d4d8df', { roughness: 0.55 }), dark = M.col('#1a1c21'), floorM = M.col('#4a4e56', { roughness: 0.35 });
    owBox(g, 22, 6.4, 0.5, gx, 3.2, 142.2, wall, true, 0);                         // Rückwand
    owBox(g, 0.5, 6.4, 12, gx - 11, 3.2, 148, wall, true, 0); owBox(g, 0.5, 6.4, 12, gx + 11, 3.2, 148, wall, true, 0); // Seitenwände
    owBox(g, 22, 0.5, 12.4, gx, 6.65, 148, M.col('#eceef2'), false);                // Dach
    owBox(g, 21, 0.06, 11, gx, 0.13, 148.2, floorM, false); owBox(g, 21, 0.07, 0.6, gx, 0.15, 153.2, M.col(col), false);  // Boden + Teamstreifen
    const mLamp = new THREE.MeshBasicMaterial({ color: 0xfff6dc }); [-6, 0, 6].forEach(dx => { const lamp = owBox(g, 0.7, 0.15, 9, gx + dx, 6.3, 148, mLamp, false); }); G.lampMat = mLamp;
    // Reifenstapel
    for (let s = 0; s < 3; s++) for (let h = 0; h < 4; h++) { const t = owCyl(g, 0.36, 0.36, 0.38, gx - 9.6, 0.32 + h * 0.4, 144.2 + s * 1.1, M.col('#17181b'), 12); if (h === 3) owCyl(g, 0.365, 0.365, 0.05, gx - 9.6, 0.32 + h * 0.4 + 0.2, 144.2 + s * 1.1, M.col(['#e8002d', '#ffd60a', '#f4f4f4'][s]), 12); }
    // Werkzeugwagen
    owBox(g, 1.6, 1.1, 0.8, gx + 9.2, 0.58, 144.4, M.col('#c4262c'), false); owBox(g, 1.6, 0.08, 0.9, gx + 9.2, 1.15, 144.4, M.col('#333'), false); for (let d = 0; d < 3; d++) owBox(g, 1.4, 0.22, 0.04, gx + 9.2, 0.3 + d * 0.3, 144.78, M.col('#e8e8e8'), false);
    owBox(g, 1.6, 1.1, 0.8, gx + 9.2, 0.58, 146.1, M.col('#2a2d33'), false);
    // Telemetrie-Wand
    G.mon = owLifeMonitor(g, gx, col, T); owBox(g, 12, 0.9, 1.2, gx, 0.45, 143.4, M.col('#262a31'), false);
    // Garagenauto: nach innen, Nase zur Rückwand (wie vorher) – leicht nach vorne
    const car = garG ? garG.children.find(c => Math.abs(c.position.x - gx) < 0.5) : null; if (car) { car.position.z = 148.6; G.car = car; pad.cars[i] = car; }
    // 3 Mechaniker + 1 Ingenieur am Pult
    [[-3.4, 148.6, 0], [3.4, 148.4, 1], [0, 145.4, 2]].forEach((a, k) => { const m = owLifePerson(g, gx + a[0], a[1], { col: col, cap: k % 2 ? '#ffffff' : col, ry: k === 2 ? 0 : (k ? -Math.PI / 2 : Math.PI / 2) }); m.home = [gx + a[0], a[1]]; m.k = k; m.t = Math.random() * 4; m.st = 'work'; G.mech.push(m); });
    const eng = owLifePerson(g, gx - 3.2, 144.2, { col: '#e8e8ee', cap: col, ry: 0 }); eng.k = 9; G.mech.push(eng);
    // Interaktion: Fahrzeug ansehen
    owInter({ x: P.x + gx, z: P.z + 148.6, r: 8, fl: 0, label: owName(`Auto ansehen – ${T.short}`, `Inspect car – ${T.short}`), act: () => owLifeInspect(i) });
  });
  // ---- Pressebühne ----
  owBox(g, 14, 0.5, 6, 20, 0.25, 68, M.col('#2b2f38'), true, 0); owBox(g, 14, 4, 0.3, 20, 2.6, 65.2, M.col('#0e1118'), false); owSign(g, MZ('PRESSEKONFERENZ', 'PRESS CONFERENCE'), 11, 1.4, 20, 3.7, 65.0, 0, '#0e1118', '#ffd60a');
  owBox(g, 9, 0.9, 1.4, 20, 1.1, 67, M.col('#d9dde4'), false); [-3, 0, 3].forEach(dx => { owCyl(g, 0.03, 0.03, 0.4, 20 + dx, 1.75, 66.8, M.dark, 6); owLifePerson(g, 20 + dx * 1.3, 66.3, { col: ['#1b2230', '#2b3a55', '#3a2b2b'][dx / 3 + 1], skin: OWL_SKIN[(dx + 3) % 5], ry: Math.PI, y: 0.5, cap: '#fff' }); });
  owInter({ x: P.x + 20, z: P.z + 73, r: 6, fl: 0, label: owName('Pressekonferenz – Fragen beantworten', 'Press conference – answer questions'), act: () => owLifeInterview() });
  // ---- Briefing-Raum ----
  owBox(g, 22, 8, 14, -64, 4, 50, M.col('#c9ced6', { roughness: 0.5 }), true, 0); owBox(g, 22.2, 1.2, 14.2, -64, 8.2, 50, M.col('#2a6fdb'), false); owBox(g, 12, 3.2, 0.2, -64, 3.3, 57.1, M.glass, false); owSign(g, MZ('FAHRERBRIEFING', 'DRIVER BRIEFING'), 15, 1.6, -64, 6.2, 57.15, 0, '#0e1118', '#7fd0ff');
  owInter({ x: P.x - 64, z: P.z + 62, r: 5.5, fl: 0, label: owName('Fahrerbriefing besuchen', 'Attend driver briefing'), act: () => owLifeBriefing() });
  owLifePerson(g, -58, 60, { col: '#2a6fdb', cap: '#fff', ry: Math.PI });
  // ---- Fan-Shop ----
  owBox(g, 22, 8, 14, 64, 4, 50, M.col('#f0e9dc', { roughness: 0.6 }), true, 0); owBox(g, 22.2, 1.2, 14.2, 64, 8.2, 50, M.col(owlMyTeam().color || '#e8002d'), false); owBox(g, 22, 0.4, 4, 64, 5.2, 59.2, M.col(owlMyTeam().color || '#e8002d'), false); owBox(g, 12, 3.2, 0.2, 64, 2.6, 57.1, M.glass, false); owSign(g, MZ('FAN-SHOP', 'FAN SHOP'), 12, 1.8, 64, 6.9, 57.15, 0, '#0e1118', '#ffd60a');
  owInter({ x: P.x + 64, z: P.z + 62, r: 5.5, fl: 0, label: owName('Fan-Shop – Merchandise kaufen', 'Fan shop – buy merchandise'), act: () => owLifeMerch() });
  owLifePerson(g, 70, 60, { col: '#e8002d', cap: '#fff', ry: Math.PI });
  // ---- Parc Fermé ----
  const FZ = 76, FX = 125; [[-25, 0, 50, 0.12], [25, 0, 50, 0.12]].forEach(() => 0);
  owBox(g, 50, 1.1, 0.12, FX, 0.55, FZ - 14, M.col('#aab0bb'), true, 0); owBox(g, 50, 1.1, 0.12, FX, 0.55, FZ + 14, M.col('#aab0bb'), true, 0); owBox(g, 0.12, 1.1, 28, FX - 25, 0.55, FZ, M.col('#aab0bb'), true, 0); owBox(g, 0.12, 1.1, 28, FX + 25, 0.55, FZ, M.col('#aab0bb'), true, 0);
  owBox(g, 50, 0.05, 28, FX, 0.1, FZ, M.col('#2c3038'), false); owSign(g, 'PARC FERMÉ', 12, 1.6, FX, 4.2, FZ - 14, 0, '#c4262c', '#fff'); owCyl(g, 0.1, 0.1, 4, FX - 5, 2, FZ - 14, M.pole, 6); owCyl(g, 0.1, 0.1, 4, FX + 5, 2, FZ - 14, M.pole, 6);
  pad.parc = [];
  [0, 1, 2, 3, 4, 5].forEach(k => { const T = TEAMS[(k * 2 + 1) % TEAMS.length]; try { const c = makeCarModel({ team: T, color: T.color, accent: T.accent, tyre: 'M', livery: null, helmet: null, num: T.drivers[0].num, id: 0 }, false, true), cm = owFitCar(c, 5.6, false); cm.position.set(FX - 15 + (k % 3) * 15, 0.1, FZ - 6 + Math.floor(k / 3) * 12); cm.rotation.y = Math.PI * (k % 2 ? 0.5 : 1.5); g.add(cm); pad.parc.push({ cm, T, x: cm.position.x, z: cm.position.z }); owLifePerson(g, cm.position.x + 3.4, cm.position.z, { col: T.color, cap: T.accent || '#fff', ry: -Math.PI / 2 }); } catch (e) { /* */ } });
  owInter({ x: P.x + FX, z: P.z + FZ + 18, r: 12, fl: 0, label: owName('Parc Fermé – Fahrzeug untersuchen', 'Parc fermé – inspect a car'), act: () => { let best = null, bd = 1e9; (pad.parc || []).forEach(p => { const d = Math.hypot(OW.pl.x - (P.x + p.x), OW.pl.z - (P.z + p.z)); if (d < bd) { bd = d; best = p; } }); if (best) owLifeInspect(TEAMS.indexOf(best.T)); } });
  // ---- Podium ----
  const PX = -110, PZ = 74; pad.pod = { x: PX, z: PZ };
  owBox(g, 28, 0.2, 18, PX, 0.12, PZ + 2, M.col('#1b3a78'), false); owBox(g, 28, 8, 0.4, PX, 4.1, PZ - 8, M.col('#0d1424'), false); owSign(g, MZ('SIEGEREHRUNG', 'PODIUM CEREMONY'), 22, 3.2, PX, 5.6, PZ - 7.7, 0, '#0d1424', '#ffd60a');
  [[0, 1.0, 'P1'], [-3.4, 0.68, 'P2'], [3.4, 0.4, 'P3']].forEach(a => { owBox(g, 3.2, a[1], 2.6, PX + a[0], a[1] / 2 + 0.2, PZ - 3, M.col(a[2] === 'P1' ? '#ffd24a' : a[2] === 'P2' ? '#d6dae0' : '#cd7f32'), true, 0); owSign(g, a[2].replace('P', ''), 1.6, 1.6, PX + a[0], a[1] / 2 + 0.2, PZ - 1.65, 0, '#101318', '#ffffff'); });
  for (let s = 0; s < 8; s++) { owCyl(g, 0.08, 0.08, 5.5, PX - 15 + (s % 2 ? 0 : 30), 2.75, PZ - 7 + Math.floor(s / 2) * 4.5, M.pole, 6); }
  owInter({ x: P.x + PX, z: P.z + PZ + 10, r: 9, fl: 0, label: owName('Podium – Siegerehrung ansehen', 'Podium – watch the ceremony'), act: () => { if (OWL.cine) owLifeCineNext(); else owLifeCineStart(); } });
  // ---- Fotografen & Kamerateams (Blitz) ----
  [[-20, 70, 0.6], [-5, 66, 0.3], [34, 78, -0.4], [PX - 6, PZ + 14, 0.5], [PX + 6, PZ + 16, 0.3], [PX + 1, PZ + 20, 0.2]].forEach((a, k) => { const pp = owLifePerson(g, a[0], a[1], { col: '#202228', cap: '#202228', ry: Math.PI + a[2] }); const cam = owBox(g, 0.28, 0.2, 0.34, 0, 0, 0, M.col('#101010'), false); pp.g.add(cam); cam.position.set(0, 1.62, 0.3); pp.arms[0].rotation.x = pp.arms[1].rotation.x = -1.35; const fm = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); fm.position.set(0, 1.62, 0.6); pp.g.add(fm); pad.photog.push({ pp, fm, t: Math.random() * 6, k }); });
  // ---- Fahrzeug-NPC „Streckenposten, Sicherheitskräfte, VIP“ ----
  [[-51, 150, '#ff8a1f', 'Marshall'], [45, 173, '#ff8a1f', 'Marshall'], [160, 172, '#ff8a1f', 'Marshall'], [-160, 172, '#ff8a1f', 'Marshall']].forEach((a, k) => owNpc(g, a[0], a[1], { col: a[2], name: MZ('Streckenposten', 'Marshal') + ' ' + (k + 1), role: MZ('Streckenposten', 'Marshal'), cap: '#ffffff', ry: Math.PI, lines: [owName('Achtung Boxengasse! Fahrzeuge haben immer Vorrang.', 'Watch the pit lane! Cars always have priority.'), owName('Gleich kommt ein Boxenstopp – bleib hinter der gelben Linie.', 'A pit stop is coming up – stay behind the yellow line.')] }));
  [[-40, 100, '#111111', 'Security'], [40, 100, '#111111', 'Security'], [0, 70, '#111111', 'Security']].forEach((a, k) => owNpc(g, a[0], a[1], { col: a[2], name: 'Security ' + (k + 1), role: MZ('Sicherheitskraft', 'Security'), helmet: '#111', ry: Math.PI, lines: [owName('Zutritt nur mit Pass. Für dich ist das okay.', 'Access with pass only. You’re fine.')] }));
  [[10, 104, '#8e44ad', 'VIP'], [-10, 104, '#c0392b', 'VIP']].forEach((a, k) => owNpc(g, a[0], a[1], { col: a[2], name: 'VIP ' + (k + 1), role: MZ('VIP-Gast', 'VIP guest'), cap: '#ffffff', ry: 0, lines: [owName('Ich bin Sponsor-Gast! Das Paddock ist atemberaubend.', 'I’m a sponsor guest! The paddock is breathtaking.')] }));
  [[88, 98, '#e8002d'], [93, 100, '#1e5bc6'], [-30, 98, '#ffd60a'], [-70, 98, '#2fd06a']].forEach((a, k) => owNpc(g, a[0], a[1], { col: a[2], name: MZ('Fan ', 'Fan ') + (k + 1), role: 'Fan', cap: a[2], ry: Math.PI * 0.5, lines: [owName('Kann ich ein Selfie mit dir? Ich bin riesiger Fan!', 'Can I get a selfie with you? I’m a huge fan!'), owName('Heute gewinnt unser Team – ich spür’s!', 'Our team wins today – I can feel it!')] }));
  // ---- Fahrzeug-Läufe vorbereiten: Streckenpunkte lokal ----
  if (ent.track) pad.tl = ent.track.pts.map(p => [p[0] - P.x, p[1] - P.z]);
}

// ---- Telemetrie-Monitor pro Garage ---------------------------------------------------------------------------------------------
function owLifeMonitor(g, gx, col, T) {
  const c = document.createElement('canvas'); c.width = 384; c.height = 96; const t = new THREE.CanvasTexture(c); t.anisotropy = 2;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(12, 3), new THREE.MeshBasicMaterial({ map: t })); m.position.set(gx, 3.6, 142.5); g.add(m);
  const fr = owMesh(new THREE.BoxGeometry(12.3, 3.3, 0.1), new THREE.MeshStandardMaterial({ color: 0x0b0c10, roughness: 0.6 }), gx, 3.6, 142.42, g, false);
  return { c, t, g: c.getContext('2d'), col, T, seed: Math.random() * 100, m };
}
function owLifeMonDraw(M, now, hype) {
  const g = M.g, w = M.c.width, h = M.c.height; g.fillStyle = '#05080e'; g.fillRect(0, 0, w, h);
  for (let p = 0; p < 3; p++) {
    const x0 = p * 128 + 4; g.strokeStyle = '#18222f'; g.lineWidth = 1; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(x0, 14 + k * 16); g.lineTo(x0 + 120, 14 + k * 16); g.stroke(); }
    g.strokeStyle = [M.col, '#35ff8a', '#4cd3ff'][p]; g.lineWidth = 2; g.beginPath();
    for (let x = 0; x <= 120; x += 3) { const tt = now * (1.2 + p * 0.3) + x * 0.07 + M.seed + p * 2, v = 0.5 + 0.28 * Math.sin(tt) + 0.14 * Math.sin(tt * 2.7 + 1) + 0.05 * Math.sin(tt * 7); const y = 16 + (1 - v) * 62; if (x) g.lineTo(x0 + x, y); else g.moveTo(x0 + x, y); }
    g.stroke(); g.fillStyle = '#b6c6d8'; g.font = '700 10px monospace'; g.textAlign = 'left'; g.fillText([`SPEED ${Math.round(220 + 90 * Math.sin(now + M.seed))}`, `ERS ${Math.round(55 + 40 * Math.sin(now * 0.7 + M.seed))}%`, `TYRE ${Math.round(98 - ((now * 0.4 + M.seed) % 60))}%`][p], x0 + 2, 10);
  }
  g.fillStyle = M.col; g.fillRect(0, h - 14, w, 14); g.fillStyle = '#fff'; g.font = '700 11px monospace'; g.fillText('LIVE · ' + (M.T.short || '').toUpperCase() + ' · LAP ' + (1 + Math.floor((now * 0.04 + M.seed) % 56)), 6, h - 3); g.textAlign = 'right'; g.fillText(Math.round(hype * 100) + '%', w - 6, h - 3);
  M.t.needsUpdate = true;
}

// ---- Auto-Läufe: Garage → Boxengasse → Runde → Boxenstopp → zurück ---------------------------------------------------------------
const OWL_PITV = 22;
function owLifeBuildPath(i) {
  const pad = OWL.pad; if (!pad.tl) return null; const gx = owlGx(i), tl = pad.tl, N = tl.length; const pts = []; const add = (x, z, v) => pts.push({ x, z, v });
  const near = (x, z) => { let b = 0, bd = 1e9; for (let k = 0; k < N; k++) { const d = Math.hypot(tl[k][0] - x, tl[k][1] - z); if (d < bd) { bd = d; b = k; } } return b; };
  const kA = near(-214, 177), kB = near(214, 177);
  add(gx, 148.6, 5); add(gx, 156, 7); add(gx - 4, 164, 12); add(gx - 12, 167, OWL_PITV); add(-205, 167, OWL_PITV); add(-214, 172, OWL_PITV);
  let k = kA, guard = 0; while (guard++ < N + 2) {
    const a = tl[(k + N - 1) % N], b = tl[k], c = tl[(k + 1) % N]; const a1 = Math.atan2(c[1] - b[1], c[0] - b[0]), a0 = Math.atan2(b[1] - a[1], b[0] - a[0]); let da = a1 - a0; while (da > Math.PI) da -= 6.2832; while (da < -Math.PI) da += 6.2832;
    const kap = Math.abs(da) / (Math.hypot(c[0] - b[0], c[1] - b[1]) || 1); add(b[0], b[1], owlClamp(Math.sqrt(26 / Math.max(kap, 0.0005)), 22, 66)); if (k === kB) break; k = (k + 1) % N;
  }
  add(214, 172, OWL_PITV); add(205, 167, OWL_PITV); add(gx + 14, 167, OWL_PITV); const stopIdx = pts.length; add(gx + 2.5, 164.8, 8); add(gx - 3, 164.8, 8); add(gx - 1, 158, 6); add(gx, 152, 5); add(gx, 148.6, 3);
  return { pts, stopIdx };
}
function owLifeStartRun(i) {
  const pad = OWL.pad; if (!pad || !pad.tl) return false; const G = pad.gar[i]; if (!G || !G.car || G.car.userData.run) return false; if (pad.runs.length >= 2) return false;
  const P = owLifeBuildPath(i); if (!P) return false; const car = G.car;
  const r = { i, car, G, path: P.pts, stopIdx: P.stopIdx, seg: 0, s: 0, v: 0, state: 'drive', t: 0, D: 0, crew: null, label: null, yaw: Math.PI, done: false, tOut: 0 };
  car.userData.run = r; car.userData.baseY = car.position.y; pad.runs.push(r); owLifePA(MZ(`Achtung Boxengasse: ${G.T.short} fährt aus der Garage.`, `Attention pit lane: ${G.T.short} is leaving the garage.`), 0.5);
  return true;
}
function owLifeSpawnCrew(r) {
  const pad = OWL.pad, G = r.G, col = G.T.color || '#e8002d', P = pad.path ? 0 : 0; const crew = { list: [], tyres: [], lolli: null };
  const mk = (role, x, z) => { const p = owLifePerson(pad.g, x, z, { col, cap: role === 'lol' ? '#ffffff' : col, ry: Math.PI }); p.role = role; p.tx = x; p.tz = z; p.x0 = x; p.z0 = z; crew.list.push(p); return p; };
  const gx = G.gx; ['FL', 'FR', 'RL', 'RR'].forEach((n, k) => mk(n, gx - 6 + k * 1.2, 160.5)); mk('JF', gx - 7.6, 160.8); mk('JR', gx - 2.5, 160.8); const lol = mk('lol', gx - 9, 160.8); crew.lolli = lol;
  const M = owMats(); const sign = owBox(lol.g, 0.8, 0.5, 0.05, 0, 1.9, 0.3, new THREE.MeshBasicMaterial({ color: 0xff2020 }), false); crew.sign = sign; lol.arms[0].rotation.x = -1.6;
  for (let k = 0; k < 4; k++) { const t = owCyl(pad.g, 0.36, 0.36, 0.38, 0, 0.3, 0, M.col('#17181b'), 12); t.visible = false; crew.tyres.push(t); }
  return crew;
}
function owLifeRunUpdate(r, dt, pad) {
  const car = r.car, P = pad.P; r.t += dt;
  if (r.state === 'stop') { owLifePitStop(r, dt, pad); return; }
  const p = r.path; let A = p[r.seg], B = p[r.seg + 1]; if (!B) { r.done = true; return; }
  let L = Math.hypot(B.x - A.x, B.z - A.z) || 0.01;
  // Zielgeschwindigkeit + Bremsen zum Stopppunkt
  let tv = Math.min(A.v, B.v); if (r.seg < r.stopIdx && !r.stopped) { let rem = L - r.s; for (let k = r.seg + 1; k < r.stopIdx; k++) rem += Math.hypot(p[k + 1].x - p[k].x, p[k + 1].z - p[k].z); if (r.stopIdx - r.seg < 4) tv = Math.min(tv, Math.max(3, Math.sqrt(2 * 9 * rem))); if (rem < 0.35 && r.seg >= r.stopIdx - 1) { r.state = 'stop'; r.tS = 0; r.v = 0; r.crew = owLifeSpawnCrew(r); r.D = 2.0 + Math.random() * 2.0 + (Math.random() < 0.15 ? 1.4 + Math.random() * 1.6 : 0); r.slow = r.D > 3.8; owLifeSound('arrive', car, r); return; } }
  else { const last = p.length - 1; let rem = L - r.s; for (let k = r.seg + 1; k < last; k++) rem += Math.hypot(p[k + 1].x - p[k].x, p[k + 1].z - p[k].z); tv = Math.min(tv, Math.max(1.5, Math.sqrt(2 * 7 * rem))); if (rem < 0.2) { r.done = true; return; } }
  if (r.t < 1.6) tv = Math.min(tv, 4);
  r.v += owlClamp(tv - r.v, -45 * dt, 24 * dt); r.s += r.v * dt;
  while (r.s >= L && p[r.seg + 2]) { r.s -= L; r.seg++; A = p[r.seg]; B = p[r.seg + 1]; L = Math.hypot(B.x - A.x, B.z - A.z) || 0.01; if (r.seg === r.stopIdx) { r.state = 'go'; } }
  const f = Math.min(1, r.s / L), x = A.x + (B.x - A.x) * f, z = A.z + (B.z - A.z) * f; car.position.x = x; car.position.z = z; car.position.y = car.userData.baseY + (r.jack || 0);
  const ty = Math.atan2(B.x - A.x, B.z - A.z); let dy = ty - r.yaw; while (dy > Math.PI) dy -= 6.2832; while (dy < -Math.PI) dy += 6.2832; if (r.t < 1.6) dy *= 0.3; r.yaw += dy * Math.min(1, dt * (r.v < 8 ? 3 : 6)); car.rotation.y = r.yaw; r.wx = P.x + x; r.wz = P.z + z;
  // Crew zieht sich zurück
  if (r.crew) owLifeCrewRetreat(r, dt);
}
function owLifeCrewRetreat(r, dt) { const c = r.crew; if (!c || r.state === 'stop') return; c.out = (c.out || 0) + dt; c.list.forEach(p => { const k = Math.min(1, c.out / 1.2); const gx = p.g.position.x, gz = p.g.position.z; p.g.position.x += (p.x0 - gx) * Math.min(1, dt * 3); p.g.position.z += (p.z0 - gz) * Math.min(1, dt * 3); owLifeWalk(p, c.out * 9, 0.5); }); if (c.out > 3) owLifeCrewRemove(r); }
function owLifeCrewRemove(r) { const c = r.crew; if (!c) return; const pad = OWL.pad; c.list.forEach(p => pad.g.remove(p.g)); c.tyres.forEach(t => pad.g.remove(t)); if (r.label) { pad.g.remove(r.label); r.label = null; } r.crew = null; }
function owLifePitStop(r, dt, pad) {
  r.tS += dt; const c = r.crew, car = r.car, T = r.tS, D = r.D, cx = car.position.x, cz = car.position.z, W = [[cx - 1.75, cz - 1.4], [cx - 1.75, cz + 1.4], [cx + 1.75, cz - 1.4], [cx + 1.75, cz + 1.4]];
  const arriveT = 0.7, workA = arriveT + 0.2, workB = Math.max(workA + 0.8, D - 0.5);
  // Aufbocken
  const up = T > arriveT && T < D - 0.3 ? 1 : 0; r.jack = (r.jack || 0) + (up * 0.2 - (r.jack || 0)) * Math.min(1, dt * 9); car.position.y = car.userData.baseY + r.jack;
  c.list.forEach(p => {
    let tx = p.x0, tz = p.z0, mode = 'walk';
    if (T < D) { if (p.role === 'FL') { tx = W[0][0] - 0.2; tz = W[0][1] - 0.2; } else if (p.role === 'FR') { tx = W[1][0] - 0.2; tz = W[1][1] + 0.2; } else if (p.role === 'RL') { tx = W[2][0] + 0.2; tz = W[2][1] - 0.2; } else if (p.role === 'RR') { tx = W[3][0] + 0.2; tz = W[3][1] + 0.2; } else if (p.role === 'JF') { tx = cx - 3.5; tz = cz; } else if (p.role === 'JR') { tx = cx + 3.5; tz = cz; } else { tx = cx - 5.8; tz = cz + 1.1; } }
    else { tx = p.x0; tz = p.z0; }
    const dx = tx - p.g.position.x, dz = tz - p.g.position.z, d = Math.hypot(dx, dz);
    if (d > 0.08) { const sp = Math.min(d, 8 * dt); p.g.position.x += dx / d * sp; p.g.position.z += dz / d * sp; p.g.rotation.y = Math.atan2(dx, dz); owLifeWalk(p, T * 11 + p.ph, 1); p.g.scale.y = 1; }
    else if (T >= workA && T <= workB && p.role.length === 2) { p.g.rotation.y = Math.atan2(cx - p.g.position.x, cz - p.g.position.z); owLifeWork(p, T); p.g.scale.y = 0.82; }
    else if (p.role === 'lol') { p.g.rotation.y = Math.PI / 2; p.arms[0].rotation.x = -1.6; p.arms[1].rotation.x = -1.4; p.legs[0].rotation.x = p.legs[1].rotation.x = 0; }
    else { p.legs[0].rotation.x = p.legs[1].rotation.x = 0; p.g.scale.y = 1; }
  });
  c.sign.material.color.setHex(T > D - 0.2 ? 0x2fd06a : 0xff2020); c.lolli.arms[0].rotation.x = T > D - 0.2 ? -2.6 : -1.6;
  // Reifenwechsel: alte Reifen fliegen weg, neue kommen
  c.tyres.forEach((t, k) => { const w = W[k], a = owlClamp((T - workA) / 0.9, 0, 1); t.visible = T > workA && T < D + 1.8; const ox = w[0] + (k < 2 ? -0.9 : 0.9) * 0.2, oz = w[1] + (k % 2 ? 1 : -1) * (0.3 + 1.6 * a); t.position.set(ox, 0.32 + 0.5 * Math.sin(Math.PI * a) * (a < 1 ? 1 : 0), oz); t.rotation.z = Math.PI / 2; });
  if (!r.sparkDone && T > workA) { r.sparkDone = true; owLifeSound('gun', car, r); }
  if (T > D - 0.55 && !r.gun2) { r.gun2 = true; owLifeSound('gun', car, r); }
  if (T >= D) {
    if (!r.label) { r.time = D; r.label = owLifeLabel(r, D); pad.g.add(r.label); const near = owlDist(pad.P.x + cx, pad.P.z + cz) < 150; if (near) { const L = owLifeS(); L.pits++; owToast(`⏱ ${r.G.T.short}: ${D.toFixed(2)} s${r.slow ? ' – ' + MZ('langsamer Stopp!', 'slow stop!') : ''}`, r.slow); } owLifePA(MZ(`Boxenstopp ${r.G.T.short}: ${D.toFixed(1)} Sekunden.`, `Pit stop ${r.G.T.short}: ${D.toFixed(1)} seconds.`), 0.45); }
    r.label.position.set(cx, 3.2, cz); if (T > D + 0.5) { r.state = 'go'; r.stopped = true; r.crew.out = 0; r.v = 0; r.s += 0.01; owLifeSound('launch', car, r); }
  }
}
function owLifeLabel(r, D) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 96; const g = c.getContext('2d'); g.fillStyle = r.slow ? '#7a1010' : '#0e1118'; g.fillRect(0, 0, 256, 96); g.strokeStyle = r.G.T.color || '#fff'; g.lineWidth = 6; g.strokeRect(3, 3, 250, 90); g.fillStyle = '#ffd60a'; g.font = '700 44px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(D.toFixed(2) + ' s', 128, 38); g.fillStyle = '#fff'; g.font = '700 22px sans-serif'; g.fillText((r.G.T.short || '').toUpperCase() + (r.slow ? ' · SLOW' : ' · PIT'), 128, 74);
  const t = new THREE.CanvasTexture(c), m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.userData.bill = true; return m;
}
function owLifeRunFinish(r, pad) {
  r.car.position.set(r.G.gx, r.car.userData.baseY, 148.6); r.car.rotation.y = Math.PI; r.car.userData.run = null; r.car.position.y = r.car.userData.baseY; owLifeCrewRemove(r);
}

// ---- Tick ------------------------------------------------------------------------------------------------------------------------
function owLifeTick(dt) {
  OWL.t += dt; const L = owLifeS(), now = OWL.t;
  const live = OW.poiLive.get('paddock'); if (OWL.pad && (!live || live !== OWL.pad.ent)) owLifeReset();
  owLifeMsgTick();
  OWL.missT -= dt; if (OWL.missT <= 0) { OWL.missT = 0.4; owLifeMissCheck(); }
  OWL.hudT -= dt; if (OWL.hudT <= 0) { OWL.hudT = 0.5; owLifeHud(); if (!OWL.tipShown && OWL.t > 6) { OWL.tipShown = true; owToast('📱 ' + MZ('Tipp: P = Smartphone · Missionen findest du dort', 'Tip: P = smartphone · find missions there')); } }
  owLifeUmbrellas(dt);
  owLifePA_tick(dt);
  owLaTick(dt);
  const pad = OWL.pad; if (!pad) return;
  const px = OW.pl.x - pad.P.x, pz = OW.pl.z - pad.P.z, near = px > -240 && px < 240 && pz > 20 && pz < 240;
  // Garagen: Lampen (Nacht heller), Mechaniker animieren, Monitore
  const night = OW.night || 0; pad.gar.forEach(G => {
    const d = Math.hypot(px - G.gx, pz - 148); G.active = d < 90; if (G.lampMat) G.lampMat.color.setScalar(0.72 + 0.28 * night);
    if (!G.active) return;
    G.mech.forEach(m => {
      if (m.k === 9) return; m.t -= dt; const car = G.car; const busy = car && car.userData.run;
      if (busy) { owLifeWalk(m, 0, 0); return; }
      if (m.t <= 0) { m.st = m.st === 'work' ? 'walk' : 'work'; m.t = m.st === 'work' ? 3 + Math.random() * 3 : 1.5 + Math.random() * 1.5; m.tgt = m.st === 'walk' ? [G.gx + (Math.random() - 0.5) * 14, 144.5 + Math.random() * 6] : m.home; }
      if (m.st === 'walk' && m.tgt) { const dx = m.tgt[0] - m.g.position.x, dz = m.tgt[1] - m.g.position.z, dd = Math.hypot(dx, dz); if (dd > 0.1) { const s = Math.min(dd, 1.6 * dt); m.g.position.x += dx / dd * s; m.g.position.z += dz / dd * s; m.g.rotation.y = Math.atan2(dx, dz); owLifeWalk(m, now * 6 + m.ph, 1); m.g.scale.y = 1; } }
      else { const car = G.car; if (car) m.g.rotation.y = Math.atan2(car.position.x - m.g.position.x, car.position.z - m.g.position.z); owLifeWork(m, now + m.ph); m.g.scale.y = 0.88; }
    });
  });
  OWL.monT -= dt; if (OWL.monT <= 0) { OWL.monT = 0.12; pad.mon.k = ((pad.mon.k || 0) + 1) % pad.gar.length; const G = pad.gar[pad.mon.k]; if (G && G.mon && Math.hypot(px - G.gx, pz - 142) < 130) owLifeMonDraw(G.mon, now, 0.3 + 0.2 * Math.sin(now)); }
  // Fotografen blitzen
  pad.photog.forEach(f => { f.t -= dt; if (f.t <= 0) { f.t = 1.5 + Math.random() * 4; f.fl = 0.14; } if (f.fl > 0) { f.fl -= dt; f.fm.material.opacity = f.fl > 0 ? 0.9 : 0; f.fm.lookAt(OW.cam.position); } else f.fm.material.opacity = 0; });
  // Auto-Läufe
  OWL.runT -= dt; if (OWL.runT <= 0 && near) { OWL.runT = 16 + Math.random() * 20; const free = pad.gar.filter(G => G.car && !G.car.userData.run); if (free.length) owLifeStartRun(free[(Math.random() * free.length) | 0].i); }
  for (let k = pad.runs.length - 1; k >= 0; k--) { const r = pad.runs[k]; owLifeRunUpdate(r, dt, pad); if (r.label) { r.label.quaternion.copy(OW.cam.quaternion); } if (r.done) { owLifeRunFinish(r, pad); pad.runs.splice(k, 1); } }
}
function owLifeReset() { OWL.pad = null; if (OWL.cine) { OWL.cine = null; OW.paused = false; } for (const k in OWLA.src) owLifeKillSrc(OWLA.src[k]); OWLA.src = {}; }
