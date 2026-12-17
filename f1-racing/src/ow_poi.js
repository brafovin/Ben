// ---- OPEN WORLD · Teil 2: Orte (Team-Zentrale, Paddock, Flughafen, Hotel, Werkstatt, Tankstellen …) --------------------------------
function owNpc(g, x, z, o) {
  const M = owMats(), f = new THREE.Group(); const skin = M.col(o.skin || '#e0b090'), cloth = M.col(o.col || '#3a6ea5'), pants = M.col(o.pants || '#22262e');
  owMesh(new THREE.BoxGeometry(0.2, 0.8, 0.22), pants, -0.12, 0.4, 0, f); owMesh(new THREE.BoxGeometry(0.2, 0.8, 0.22), pants, 0.12, 0.4, 0, f);
  owMesh(new THREE.BoxGeometry(0.52, 0.66, 0.28), cloth, 0, 1.13, 0, f);
  owMesh(new THREE.BoxGeometry(0.14, 0.62, 0.16), cloth, -0.34, 1.12, 0, f); owMesh(new THREE.BoxGeometry(0.14, 0.62, 0.16), cloth, 0.34, 1.12, 0, f);
  const head = owMesh(new THREE.SphereGeometry(0.17, 10, 8), skin, 0, 1.64, 0, f);
  if (o.helmet) owMesh(new THREE.SphereGeometry(0.2, 10, 8), M.col(o.helmet), 0, 1.68, 0, f); else if (o.cap) owMesh(new THREE.CylinderGeometry(0.19, 0.19, 0.08, 10), M.col(o.cap), 0, 1.78, 0, f);
  f.position.set(x, owH(x + (g.userData.ox || 0), z + (g.userData.oz || 0)) - (g.position.y || 0) + (o.dy || 0), z); f.rotation.y = o.ry || 0; g.add(f);
  const npc = { grp: f, g, name: o.name || '', role: o.role || '', lines: o.lines || [], x: x + (g.userData.ox || 0), z: z + (g.userData.oz || 0), ph: Math.random() * 6, fl: o.fl || 0, base: f.position.y, ry0: o.ry || 0, still: !!o.still };
  OW.npcs.push(npc); if (OW.curOwner) OW.curOwner.npcs.push(npc);
  if (o.name) owInter({ x: npc.x, z: npc.z, r: 2.4, fl: npc.fl, label: owName('Sprechen: ' + o.name, 'Talk: ' + o.name), act: () => owTalk(npc) });
  return npc;
}
function owWallX(g, z, xa, xb, gaps, y0, h, mat, fl, th) { // Wand entlang x bei z
  const pts = [xa]; (gaps || []).forEach(q => { pts.push(q[0], q[1]); }); pts.push(xb); for (let i = 0; i < pts.length; i += 2) { const a = pts[i], b = pts[i + 1]; if (b - a > 0.05) owBox(g, b - a, h, th || 0.6, (a + b) / 2, y0 + h / 2, z, mat, true, fl); }
}
function owWallZ(g, x, za, zb, gaps, y0, h, mat, fl, th) {
  const pts = [za]; (gaps || []).forEach(q => { pts.push(q[0], q[1]); }); pts.push(zb); for (let i = 0; i < pts.length; i += 2) { const a = pts[i], b = pts[i + 1]; if (b - a > 0.05) owBox(g, th || 0.6, h, b - a, x, y0 + h / 2, (a + b) / 2, mat, true, fl); }
}
function owAddLight(ent, g, x, y, z, col, inten, dist) { const L = new THREE.PointLight(col || 0xfff0d8, inten || 0.9, dist || 34, 1.6); L.position.set(x, y, z); g.add(L); ent.lights.push(L); return L; }
function owRibbon(pts, hw, y, mat, closed, vs) { // Band entlang einer Punktfolge
  const pos = [], uv = [], idx = [], n = pts.length; let d = 0;
  for (let i = 0; i < n; i++) { const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], p = pts[i]; let dx = b[0] - a[0], dz = b[1] - a[1]; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L; const nx = -dz, nz = dx; if (i > 0) d += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); pos.push(p[0] + nx * hw, y, p[1] + nz * hw, p[0] - nx * hw, y, p[1] - nz * hw); uv.push(0, d / (vs || 8), 1, d / (vs || 8)); }
  const last = closed ? n : n - 1; for (let i = 0; i < last; i++) { const a = i * 2, b = ((i + 1) % n) * 2; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; return m;
}
function owBannerFor(T) { return T.name || T.short || ''; }

// ---------------------------------------------------------------------------------------------------------------------------
function owBuildHQ(P, ent) {
  const g = new THREE.Group(), M = owMats(), T = TEAMS[state.teamIdx] || TEAMS[0], tc = T.color || '#e8002d', Y = OW.FLAT; g.position.set(P.x, Y, P.z); g.userData.ox = P.x; g.userData.oz = P.z;
  const matE = M.bld[5], wall = M.col('#d9dde4'), accent = M.col(tc, { roughness: 0.4, metalness: 0.3 }), H0 = 5.6;
  ent.lights = ent.lights || [];
  // Boden, Decken
  owBox(g, 64, 0.2, 36, 0, 0.0, 0, M.floor, false); owBox(g, 28, 0.04, 0.5, -18, 0.12, 0, accent, false); owBox(g, 28, 0.04, 0.5, -18, 0.12, -9, accent, false);
  owBox(g, 28, 0.2, 36, -18, 5.8, 0, M.floor2, false); // wird unten durch Aufzugsloch ersetzt (siehe Teile)
  g.children.pop(); // nur Aufzugsloch-sichere Teile verwenden
  [[-18, 0, 28, 36], [-6, -10, 4, 16], [-6, 10, 4, 16], [18, 0, 28, 36]].forEach(q => owMesh(new THREE.BoxGeometry(q[2], 0.4, q[3]), M.floor2, q[0], 5.8, q[1], g));
  owBox(g, 66, 0.5, 38, 0, 11.6, 0, M.col('#2a2f38'), false);
  OW.levels.push({ x0: P.x - 32, x1: P.x + 32, z0: P.z - 18, z1: P.z + 18, y: Y + 6.05, owner: ent }); ent.hasLevel = true;
  // Außenwände Erdgeschoss + Obergeschoss
  const exG = [[-20, -14], [-30, -22]]; // Eingangstür, Rolltor
  owWallX(g, 18, -32, 32, exG, 0, H0, matE, 0); owWallX(g, -18, -32, 32, [], 0, H0, matE, 0); owWallZ(g, -32, -18, 18, [], 0, H0, matE, 0); owWallZ(g, 32, -18, 18, [], 0, H0, matE, 0);
  owWallX(g, 18, -32, 32, [], 6, 5.4, matE, 1); owWallX(g, -18, -32, 32, [], 6, 5.4, matE, 1); owWallZ(g, -32, -18, 18, [], 6, 5.4, matE, 1); owWallZ(g, 32, -18, 18, [], 6, 5.4, matE, 1);
  owBox(g, 64.4, 0.6, 0.7, 0, 5.8, 18.1, accent, false); owBox(g, 64.4, 0.6, 0.7, 0, 5.8, -18.1, accent, false);
  owBox(g, 30, 0.6, 0.7, -17, 5.0, 18.15, M.dark, false); owBox(g, 8, 0.7, 0.7, -17, 5.2, 18.2, M.dark, false);
  owSign(g, owBannerFor(T).toUpperCase(), 14, 2.2, -17, 8.6, 18.4, 0, '#0c0e12', tc);
  // Innenwände
  owWallZ(g, 4, -18, 18, [[-12, -6], [6, 12]], 0, H0, wall, 0); owWallX(g, 0, 4, 32, [], 0, H0, wall, 0);
  owWallX(g, -2, -32, 32, [[-22, -17], [-4, 2], [14, 20]], 6, 5.4, wall, 1); owWallX(g, 2, -32, 32, [[-22, -17], [-4, 2], [14, 20]], 6, 5.4, wall, 1);
  [-8, 4].forEach(x => { owWallZ(g, x, -18, -2, [], 6, 5.4, wall, 1); owWallZ(g, x, 2, 18, [], 6, 5.4, wall, 1); });
  // Automatische Tür + Rolltor
  const dl = owBox(g, 3, 4.4, 0.25, -18.5, 2.2, 18, M.glass, true, 0), dr = owBox(g, 3, 4.4, 0.25, -15.5, 2.2, 18, M.glass, true, 0), roller = owBox(g, 8, 5.2, 0.3, -26, 2.7, 18, M.col('#b8bcc4', { metalness: 0.6, roughness: 0.4 }), true, 0);
  ent.auto = { l: dl, r: dr, ox: P.x - 17, oz: P.z + 18, o: 0, rol: roller, rolOpen: false, ry: 0 };
  owInter({ x: P.x - 26, z: P.z + 15.5, r: 3.2, fl: 0, label: owName('Garagentor öffnen / schließen', 'Open / close garage door'), act: () => { ent.auto.rolOpen = !ent.auto.rolOpen; } });
  // --- Garagenhalle
  const car = owF1Model(1.0, true); car.position.set(-20, 0.7, -3); car.rotation.y = 0.6; g.add(car); owBox(g, 1.4, 0.7, 5.5, -20, 0.35, -3, M.dark, false); ent.f1 = car; ent.f1ry = 0.6;
  owInter({ x: P.x - 20, z: P.z - 3, r: 4.2, fl: 0, label: owName('Dein Formel-1-Auto – Lackierung & Garage', 'Your Formula 1 car – livery & garage'), act: () => owOpenGarageUI() });
  owNpc(g, -24, 2, { col: tc, name: 'Marco', role: 'Mechaniker', cap: tc, lines: [owName('Das Auto ist startklar. Willst du eine neue Lackierung?', 'The car is ready. Fancy a new livery?'), owName('Komm später mal in die Boxengasse – da ist viel los!', 'Visit the pit lane later – lots going on there!')] });
  owNpc(g, -15, -9, { col: tc, name: 'Jana', role: 'Mechanikerin', cap: '#ffffff', lines: [owName('Reifen sind frisch. Wenn du fährst, achte auf den Grip bei Regen.', 'Tyres are fresh. Watch the grip when it rains.')] });
  for (let i = 0; i < 3; i++) { owCyl(g, 0.8, 0.8, 0.5, -29, 0.3 + i * 0.5, -9, M.col('#101114'), 14); } owBox(g, 5, 1.4, 1, -26, 0.7, -16.4, M.col('#c0392b'), true, 0); owBox(g, 5, 1.4, 1, -21, 0.7, -16.4, M.col('#a53125'), true, 0);
  // Fahrzeugausstellung
  const SH = [['sport', '#e8002d'], ['suv', '#2a6df4'], ['classic', '#2f6f3f'], ['hyper', '#ffb300']]; ent.turn = [];
  SH.forEach((s, i) => { const x = -29 + i * 6.2; owCyl(g, 3, 3, 0.3, x, 0.2, 11.5, M.col('#1d2027', { metalness: 0.5 }), 24); owCyl(g, 3.1, 3.1, 0.05, x, 0.37, 11.5, M.col(tc, { emissive: new THREE.Color(tc), emissiveIntensity: 0.5 }), 24); const cm = owRoadModel(s[0], s[1], 0.9); cm.position.set(x, 0.4, 11.5); g.add(cm); ent.turn.push(cm); });
  owSign(g, MZ('FAHRZEUGAUSSTELLUNG', 'VEHICLE SHOWROOM'), 12, 1.2, -19, 4.4, 17.55, Math.PI, '#101318', '#ffd60a');
  owInter({ x: P.x - 19, z: P.z + 11, r: 9, fl: 0, label: owName('Fahrzeugausstellung – Fahrzeug wählen', 'Vehicle showroom – choose a car'), act: () => owOpenVehMenu() });
  // Aufzug
  owBox(g, 3.6, 0.15, 3.6, -6, 0.1, 0, M.col('#9aa0a8', { metalness: 0.7 }), false); [[-6, -1.8, 3.6, 0.1], [-7.8, 0, 0.1, 3.6]].forEach(q => owMesh(new THREE.BoxGeometry(q[2], 11.2, q[3]), M.glass, q[0], 5.6, q[1], g));
  owInter({ x: P.x - 6, z: P.z, r: 2.3, fl: -1, label: owName('Aufzug benutzen', 'Use elevator'), act: () => owElevator(ent) });
  // Simulator
  owBox(g, 6, 0.2, 5, 18, 0.15, -9, M.col('#20242c'), false); owBox(g, 1.6, 0.5, 2.4, 18, 0.6, -8, M.col('#15171c'), false); owBox(g, 1.6, 0.9, 0.2, 18, 1.1, -6.9, M.col('#15171c'), false);
  [[-1.6, 0.3], [0, 0], [1.6, -0.3]].forEach(s => { const m = owBox(g, 1.5, 0.9, 0.08, 18 + s[0], 1.5, -11.4 + Math.abs(s[0]) * 0.25, M.screen, false); m.rotation.y = s[1]; });
  owSign(g, 'SIMULATOR', 8, 1, 18, 4.4, -17.55, 0, '#0d1118', '#2aa7ff');
  owInter({ x: P.x + 18, z: P.z - 8, r: 3.6, fl: 0, label: owName('Rennsimulator – Freies Training starten', 'Race simulator – start free practice'), act: () => owExitTo(() => openSetup('free')) });
  // Windkanal
  const tun = owMesh(new THREE.CylinderGeometry(3, 3, 22, 20, 1, true), M.col('#8a929e', { metalness: 0.7, roughness: 0.35, side: THREE.DoubleSide }), 18, 3.2, 10, g); tun.rotation.z = Math.PI / 2;
  const fan = new THREE.Group(); fan.position.set(7.5, 3.2, 10); for (let i = 0; i < 4; i++) { const bl = owMesh(new THREE.BoxGeometry(0.12, 5, 0.5), M.dark, 0, 0, 0, fan); bl.rotation.x = i * Math.PI / 2; bl.position.set(0, 0, 0); } g.add(fan); ent.fan = fan; owBox(g, 0.4, 5.6, 5.6, 7.3, 3.2, 10, M.col('#30343c'), false);
  const wc = owF1Model(0.85, true); wc.position.set(18, 1.2, 10); wc.rotation.y = Math.PI / 2; g.add(wc); owBox(g, 12, 0.3, 3.2, 18, 0.7, 10, M.col('#16181d'), false); ent.wt = wc;
  owSign(g, MZ('WINDKANAL', 'WIND TUNNEL'), 8, 1, 18, 4.9, 17.55, Math.PI, '#0d1118', '#9ad0ff');
  owInter({ x: P.x + 18, z: P.z + 10, r: 5, fl: 0, label: owName('Windkanal – Aero-Messung & Upgrade', 'Wind tunnel – aero test & upgrade'), act: () => owOpenAero(ent) });
  // --- Obergeschoss
  const Z1 = 6.2;
  for (let i = 0; i < 6; i++) { const x = -30 + (i % 3) * 7, z = -14 + Math.floor(i / 3) * 7; owBox(g, 4.2, 0.9, 1.6, x + 3, Z1 + 0.45, z, M.wood, true, 1); const s = owBox(g, 1.6, 0.9, 0.08, x + 3, Z1 + 1.5, z - 0.4, M.screen, false); }
  owNpc(g, -22, -11, { col: '#2c4a6e', name: 'Lena', role: 'Renningenieurin', fl: 1, dy: 6, lines: [owName('Die Telemetrie zeigt: dein Fahrstil wird besser. Gute Bremspunkte!', 'Telemetry shows your driving is improving. Good braking points!')] });
  owInter({ x: P.x - 24, z: P.z - 12, r: 6, fl: 1, label: owName('Ingenieursbüro – Telemetrie ansehen', 'Engineering office – view telemetry'), act: () => owOpenTelemetry() });
  owBox(g, 5, 0.9, 2.4, -24, Z1 + 0.45, 9, M.wood, true, 1); owBox(g, 1.2, 1.1, 1.2, -24, Z1 + 0.6, 11.4, M.col('#1b1d22'), false); owBox(g, 4.5, 0.08, 1.6, -24, Z1 + 0.95, 8.6, M.col('#e8e8ea'), false);
  owSign(g, MZ('TEAMCHEF', 'TEAM PRINCIPAL'), 6, 0.8, -20, Z1 + 3.8, 17.55, Math.PI, '#111', '#ffd60a');
  owNpc(g, -27, 13, { col: '#1b2230', name: 'Der Teamchef', role: 'Teamchef', fl: 1, dy: 6, lines: [owName('Wir sind ein Team. Öffne den Manager-Modus – dort steuerst du Budget, Fahrer und Entwicklung.', 'We are one team. Open Manager mode – budget, drivers and development are yours to steer.')] });
  owInter({ x: P.x - 24, z: P.z + 9, r: 3.6, fl: 1, label: owName('Teamchef-Büro – Manager-Modus öffnen', 'Principal’s office – open Manager mode'), act: () => owExitTo(() => { if (typeof MODE_HANDLERS.mgr === 'function') MODE_HANDLERS.mgr(); }) });
  owBox(g, 14, 0.12, 3.6, 18, Z1 + 0.75, -10, M.wood, true, 1); for (let i = 0; i < 8; i++) { owBox(g, 0.7, 0.8, 0.7, 12 + i * 1.6, Z1 + 0.4, -12.4 + (i % 2) * 4.6, M.col('#222730'), false); }
  owSign(g, MZ('KONFERENZRAUM', 'CONFERENCE ROOM'), 8, 0.9, 18, Z1 + 3.8, -17.55, 0, '#111', '#9ad0ff');
  owInter({ x: P.x + 18, z: P.z - 10, r: 5.5, fl: 1, label: owName('Konferenzraum – Teamübersicht & Ziele', 'Conference room – team overview & goals'), act: () => owOpenBriefing() });
  [[10, 9], [26, 9], [18, 14]].forEach(s => owBox(g, 4.5, 0.7, 1.6, s[0], Z1 + 0.35, s[1], M.col('#7b2d3a'), true, 1)); owBox(g, 3, 0.4, 1.6, 18, Z1 + 0.2, 9, M.wood, false);
  T.drivers.forEach((d, i) => owNpc(g, 13 + i * 9, 6.5, { col: tc, name: d.first + ' ' + d.last, role: MZ('Fahrer', 'Driver'), fl: 1, dy: 6, ry: 0, helmet: null, lines: [owName('Startnummer ' + d.num + '. Heute Abend ist die Rennstrecke dran – kommst du mit ins Paddock?', 'Number ' + d.num + '. The track is next – coming to the paddock?'), owName('Ich spiele in der Pause gern Schach – schlag mich, wenn du kannst!', 'I like chess on my break – beat me if you can!')] }));
  owSign(g, MZ('FAHRERZIMMER', 'DRIVERS’ ROOM'), 8, 0.9, 18, Z1 + 3.8, 17.55, Math.PI, '#111', '#ffd60a');
  [-4, 2].forEach((z, i) => { owBox(g, 5, 0.9, 1.6, -2, Z1 + 0.45, i ? 14 : -14, M.wood, true, 1); }); owBox(g, 1.2, 1.3, 1.2, 0, Z1 + 0.65, -9, M.col('#c9ccd2', { metalness: 0.7 }), false);
  [0.6, 1.2, 1.8].forEach((o, i) => { const w = owF1Model(0.12 + i * 0.01, true); w.position.set(-6 + i * 3, Z1 + 1.1, -9); g.add(w); });
  owInter({ x: P.x - 2, z: P.z - 10, r: 5, fl: 1, label: owName('Entwicklungsabteilung (R&D) – Manager-Modus', 'R&D department – Manager mode'), act: () => owExitTo(() => { if (typeof MODE_HANDLERS.mgr === 'function') MODE_HANDLERS.mgr(); }) });
  owNpc(g, -2, 12, { col: '#3b3b4a', name: 'Petra', role: 'Personal', fl: 1, dy: 6, lines: [owName('Personal & Verträge laufen über den Manager-Modus. Wir haben 140 Mitarbeiter.', 'Staff and contracts run through Manager mode. We have 140 employees.')] });
  owAddLight(ent, g, -18, 4.6, 0, 0xfff1da, 0.8, 40); owAddLight(ent, g, 18, 4.6, 0, 0xe8f2ff, 0.7, 36); owAddLight(ent, g, -12, 10.4, 0, 0xfff1da, 0.7, 40); owAddLight(ent, g, 16, 10.4, 0, 0xfff1da, 0.6, 40);
  return g;
}

// ---------------------------------------------------------------------------------------------------------------------------
function owBuildPaddock(P, ent) {
  const g = new THREE.Group(), M = owMats(), Y = OW.FLAT; g.position.set(P.x, Y, P.z); g.userData.ox = P.x; g.userData.oz = P.z;
  const N = 220, pts = []; for (let i = 0; i < N; i++) { const t = Math.PI / 2 + 6.2831853 * i / N, c = Math.cos(t), s = Math.sin(t); pts.push([330 * Math.sign(c) * Math.pow(Math.abs(c), 0.5), 190 * Math.sign(s) * Math.pow(Math.abs(s), 0.5) + (Math.sin(t * 3) * 14)]); }
  OW.track = { pts: pts.map(p => [p[0] + P.x, p[1] + P.z]), N, ox: P.x, oz: P.z }; ent.track = OW.track;
  g.add(owRibbon(pts, 8, 0.06, M.trackAsph, true, 8));
  // Randsteine in Kurven
  const kp = [], kidx = []; let kv = 0; for (let i = 0; i < N; i++) { const a = pts[i], b = pts[(i + 1) % N], c = pts[(i + N - 1) % N]; const a1 = Math.atan2(b[1] - a[1], b[0] - a[0]), a0 = Math.atan2(a[1] - c[1], a[0] - c[0]); let da = a1 - a0; while (da > Math.PI) da -= 6.2831853; while (da < -Math.PI) da += 6.2831853; if (Math.abs(da) > 0.03) { const side = da > 0 ? -1 : 1, nx = -(b[1] - a[1]), nz = b[0] - a[0], L = Math.hypot(nx, nz) || 1, ux = nx / L * side, uz = nz / L * side; const mk = (p) => { const ex = p[0] + ux * 8, ez = p[1] + uz * 8; return [[ex, ez], [ex + ux * 1.6, ez + uz * 1.6]]; }; const A = mk(a), B = mk(b); kp.push(A[0][0], 0.1, A[0][1], A[1][0], 0.1, A[1][1], B[0][0], 0.1, B[0][1], B[1][0], 0.1, B[1][1]); kidx.push(kv, kv + 2, kv + 1, kv + 1, kv + 2, kv + 3); kv += 4; } }
  if (kv) { const kg = new THREE.BufferGeometry(); kg.setAttribute('position', new THREE.Float32BufferAttribute(kp, 3)); const kuv = []; for (let i = 0; i < kv; i += 4) kuv.push(0, 0, 1, 0, 0, 1, 1, 1); kg.setAttribute('uv', new THREE.Float32BufferAttribute(kuv, 2)); kg.setIndex(kidx); kg.computeVertexNormals(); g.add(new THREE.Mesh(kg, M.kerb)); }
  // Start/Ziel
  owBox(g, 16, 0.05, 2, 0, 0.1, 190, M.col('#f4f4f4'), false); for (let i = 0; i < 8; i++) owBox(g, 2, 0.06, 1, -7 + i * 2, 0.12, 190 + (i % 2 ? 0.5 : -0.5), M.col('#111'), false);
  owBox(g, 20, 1, 1, 0, 8.5, 190, M.dark, false); owBox(g, 0.8, 8, 0.8, -10, 4, 190, M.dark, false); owBox(g, 0.8, 8, 0.8, 10, 4, 190, M.dark, false); owSign(g, 'START / ZIEL', 18, 1.4, 0, 9.6, 190, 0, '#111', '#fff');
  // Boxengasse
  g.add(owRibbon([[-210, 166], [210, 166]], 5, 0.07, M.trackAsph, false, 8)); owBox(g, 420, 0.04, 0.3, 0, 0.11, 160.5, M.col('#ffd60a'), false);
  owBox(g, 4, 0.05, 28, -214, 0.07, 180, M.trackAsph, false); owBox(g, 4, 0.05, 28, 214, 0.07, 180, M.trackAsph, false);
  // 11 Teamgaragen
  const gar = new THREE.Group(); g.add(gar); ent.cars = [];
  TEAMS.forEach((T, i) => {
    const x = -170 + i * 34, col = T.color || '#e8002d';
    owBox(g, 22, 6.4, 12, x, 3.2, 148, M.col('#cfd3da', { roughness: 0.5 }), true, 0); owBox(g, 22.2, 1.2, 0.5, x, 6.6, 142, M.col(col, { roughness: 0.35 }), false); owBox(g, 18, 4.3, 0.2, x, 2.4, 142.2, M.col('#14161a'), false);
    owSign(g, T.short ? T.short.toUpperCase() : T.name, 11, 1.2, x, 5.4, 141.9, Math.PI, col, '#ffffff');
    owBox(g, 22, 0.4, 5, x, 6.9, 160, M.col('#e9ebef'), false); // Vordach
    owBox(g, 22, 7, 14, x, 3.5, 118, M.col('#e7e9ee'), true, 0); owBox(g, 22.2, 1.5, 14.2, x, 7.7, 118, M.col(col), false); owBox(g, 22.2, 3, 14.2, x, 8.9, 118, M.glass, false); // Hospitality
    owBox(g, 12, 3.3, 2.8, x, 1.65, 92, M.col(col, { roughness: 0.5 }), true, 0); owBox(g, 3.4, 2.6, 2.7, x + 7.5, 1.4, 92, M.col('#eceff3'), true, 0);
    try { const lv = null, c = makeCarModel({ team: T, color: T.color, accent: T.accent, tyre: 'M', livery: null, helmet: null, num: T.drivers[0].num, id: 0 }, false, true), cm = owFitCar(c, 5.6, false); cm.position.set(x, 0.1, 150.5 - 0); cm.position.z = 152; cm.rotation.y = Math.PI; gar.add(cm); } catch (e) { /* ohne Auto */ }
    T.drivers.forEach((d, k) => {
      owNpc(g, x - 5 + k * 10, 163, { col: col, name: d.first + ' ' + d.last, role: MZ('Fahrer · ' + T.name, 'Driver · ' + T.name), helmet: k ? T.accent || '#ffffff' : '#f2f2f2', ry: Math.PI, lines: [owName('Hallo! Ich bin die #' + d.num + ' – ' + T.name + '. Die Strecke ist heute schnell.', 'Hi! I am #' + d.num + ' – ' + T.name + '. The track is fast today.'), owName('Elo? Im Schach habe ich ' + (typeof chEloOf === 'function' ? chEloOf(d) : '1500') + '. Fordere mich im Schach-Modus heraus!', 'Elo? In chess I am ' + (typeof chEloOf === 'function' ? chEloOf(d) : '1500') + '. Challenge me in Chess mode!'), owName('Wetter wird später unbeständig – Reifenwahl wird knifflig.', 'Weather turns changeable later – tyre choice will be tricky.')] });
    });
    owNpc(g, x + 3, 156, { col: col, name: '', cap: col, ry: Math.PI }); owNpc(g, x - 8, 156, { col: col, name: '', cap: '#ffffff', ry: Math.PI + 0.4 });
    owNpc(g, x, 108, { col: '#e8e8ee', name: MZ('Ingenieur ', 'Engineer ') + T.short, role: MZ('Ingenieur', 'Engineer'), lines: [owName('Daten sehen gut aus. Ohne Setup-Feinschliff wird’s aber knapp.', 'Data looks good. Without setup fine-tuning it gets tight.')] });
  });
  // Pressezentrum
  owBox(g, 56, 10, 22, 0, 5, 44, M.col('#cfd4dc'), true, 0); owBox(g, 56.2, 4.4, 22.2, 0, 7.6, 44, M.glass, false); owSign(g, MZ('PRESSEZENTRUM', 'PRESS CENTRE'), 24, 2.2, 0, 11.6, 32.8, Math.PI, '#101318', '#ffd60a');
  for (let i = 0; i < 4; i++) owNpc(g, -18 + i * 12, 58 + (i % 2) * 3, { col: ['#b5651d', '#4a6fa5', '#6b8e23', '#8e44ad'][i], name: MZ('Reporter ' + (i + 1), 'Reporter ' + (i + 1)), role: MZ('Journalist', 'Journalist'), ry: Math.PI, lines: [owName('Wie ist die Stimmung im Team? Gibt es Neuigkeiten zum Fahrermarkt?', 'How is the mood in the team? Any news on the driver market?'), owName('Meine Quellen sagen: der Titelkampf wird eng!', 'My sources say the title fight will be tight!')] });
  owInter({ x: P.x, z: P.z + 62, r: 6, fl: 0, label: owName('Pressezentrum – F1-Welt & Nachrichten', 'Press centre – F1 world & news'), act: () => owExitTo(() => openWorld('teams')) });
  // Tribüne + Publikum
  const spec = []; for (let r = 0; r < 7; r++) { owBox(g, 400, 0.9, 3.2, 0, 0.5 + r * 1.2, 205 + r * 3.2, M.col(r % 2 ? '#9aa3ae' : '#8a93a0'), false); for (let x = -195; x <= 195; x += 3.2) if (Math.random() < 0.8) spec.push([x + Math.random(), 1.4 + r * 1.2, 205 + r * 3.2 + Math.random() * 0.4]); }
  owBox(g, 400, 11, 1, 0, 8, 227, M.col('#7a828f'), true, 0); owBox(g, 404, 0.6, 14, 0, 14.2, 218, M.col('#d8dce2'), false);
  const sg = new THREE.InstancedMesh(new THREE.BoxGeometry(0.6, 0.9, 0.5), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), spec.length), mt = new THREE.Matrix4(), cc = new THREE.Color(); const flagCols = TEAMS.map(t => t.color || '#ffffff');
  spec.forEach((s, i) => { mt.makeTranslation(s[0], s[1], s[2]); sg.setMatrixAt(i, mt); cc.set(flagCols[(Math.random() * flagCols.length) | 0]); sg.setColorAt(i, cc.offsetHSL(0, 0, (Math.random() - 0.5) * 0.15)); }); sg.instanceColor.needsUpdate = true; g.add(sg); ent.crowd = sg; ent.crowdPos = spec;
  owInter({ x: P.x, z: P.z + 190, r: 14, fl: 0, label: owName('Start/Ziel – Grand Prix starten', 'Start/finish – start a Grand Prix'), act: () => owExitTo(() => openSetup('gp')) });
  // Zaun/Atmosphäre: Fahnen
  for (let i = 0; i < 10; i++) { const x = -180 + i * 40, pole = owCyl(g, 0.08, 0.08, 9, x, 4.5, 235, M.pole, 5), fl = owBox(g, 3, 1.6, 0.05, x + 1.6, 8, 235, M.col(TEAMS[i % TEAMS.length].color || '#fff'), false); }
  // Streckenaktivitäten: Rundenzeit-Marker
  owInter({ x: P.x - 6, z: P.z + 174, r: 6, fl: 0, label: owName('Rundenzeit-Challenge (Zeitfahren) starten', 'Start lap time challenge'), act: () => owStartAct('lap') });
  return g;
}

// ---------------------------------------------------------------------------------------------------------------------------
function owBuildAirport(P, ent) {
  const g = new THREE.Group(), M = owMats(); g.position.set(P.x, OW.FLAT, P.z); g.userData.ox = P.x; g.userData.oz = P.z;
  owBox(g, 640, 0.1, 46, 0, 0.1, 0, M.col('#303236', { roughness: 0.85 }), false); for (let i = -30; i < 30; i++) owBox(g, 14, 0.04, 0.9, i * 10.4, 0.18, 0, M.col('#f0f0f0'), false); for (let i = 0; i < 8; i++) { owBox(g, 9, 0.04, 1.2, -300 + 0, 0.18, -15 + i * 4, M.col('#f0f0f0'), false); owBox(g, 9, 0.04, 1.2, 300, 0.18, -15 + i * 4, M.col('#f0f0f0'), false); }
  owBox(g, 640, 0.08, 60, 0, 0.05, -60, M.col('#44474c'), false); // Vorfeld
  const TW = M.col('#dfe4ea');
  owWallX(g, -90, -65, 45, [[-14, -6]], 0, 12, TW, 0); owWallX(g, -120, -65, 45, [], 0, 12, TW, 0); owWallZ(g, -65, -120, -90, [], 0, 12, TW, 0); owWallZ(g, 45, -120, -90, [], 0, 12, TW, 0); owBox(g, 111, 0.6, 31, -10, 12.3, -105, M.col('#c3c9d1'), false); owBox(g, 111, 0.15, 31, -10, 0.12, -105, M.col('#9aa0a8'), false);
  owBox(g, 110.4, 3.6, 0.3, -10, 8.4, -90.2, M.glass, false); owSign(g, MZ('FLUGHAFEN', 'AIRPORT'), 26, 2.6, -10, 15.4, -89.6, 0, '#0d1118', '#7fd0ff');
  for (let i = 0; i < 5; i++) owBox(g, 5, 1.1, 1.4, -48 + i * 12, 0.65, -110, M.col('#2a6df4'), true, 0);
  owNpc(g, -30, -100, { col: '#d4ac0d', name: MZ('Check-in Tom', 'Check-in Tom'), role: 'Check-in', ry: Math.PI, lines: [owName('Alle Flüge sind heute gestrichen – wir haben nur Rennautos!', 'All flights cancelled today – we only have race cars!')] }); owNpc(g, 15, -100, { col: '#6c3483', name: MZ('Reisender', 'Traveller'), role: MZ('Reisender', 'Traveller'), lines: [owName('Auf der Piste draußen darfst du Gas geben – ohne Strafe!', 'You can floor it on the runway outside – no penalty!')] });
  owBox(g, 12, 38, 12, 60, 19, -118, M.col('#c9ced6'), true, 0); owBox(g, 18, 5, 18, 60, 40.5, -118, M.glass, false); owBox(g, 20, 1, 20, 60, 43.5, -118, M.dark, false);
  [[-200, -110], [-250, -110], [180, -110]].forEach((h, i) => { owBox(g, 42, 14, 34, h[0], 7, h[1], M.col(i % 2 ? '#aab1bb' : '#9aa3ae'), true, 0); owBox(g, 28, 10, 0.4, h[0], 5, h[1] + 17.1, M.dark, false); });
  const plane = (x, z, ry, c) => { const p = new THREE.Group(); owMesh(new THREE.CylinderGeometry(2.1, 2.1, 22, 12), M.col('#f4f6f8'), 0, 3, 0, p).rotation.z = Math.PI / 2; owMesh(new THREE.ConeGeometry(2.1, 5, 12), M.col('#f4f6f8'), 13.5, 3, 0, p).rotation.z = -Math.PI / 2; owMesh(new THREE.BoxGeometry(5, 0.4, 30), M.col('#e3e7ec'), 0, 2.6, 0, p); owMesh(new THREE.BoxGeometry(3, 5, 0.4), M.col(c), -9.5, 6, 0, p); owMesh(new THREE.BoxGeometry(2, 0.3, 9), M.col('#e3e7ec'), -10, 3.5, 0, p); p.position.set(x, 0.1, z); p.rotation.y = ry; g.add(p); const cl = { x0: x - 14 + P.x, x1: x + 14 + P.x, z0: z - 5 + P.z, z1: z + 5 + P.z, y0: 0, y1: 8, f: 0, off: false }; OW.colliders.push(cl); (g.userData.cols = g.userData.cols || []).push(cl); };
  plane(-80, -55, 0.4, '#e8002d'); plane(20, -60, -0.3, '#1f6feb'); plane(120, -56, 0.1, '#ffb300');
  owCyl(g, 0.15, 0.15, 8, 250, 4, 28, M.pole, 6); owBox(g, 3, 1.2, 0.05, 251.5, 7.2, 28, M.col('#ff6a00'), false);
  ent.auto = { l: owBox(g, 3.5, 4.4, 0.2, -11.8, 2.2, -90, M.glass, true, 0), r: owBox(g, 3.5, 4.4, 0.2, -8.2, 2.2, -90, M.glass, true, 0), ox: P.x - 10, oz: P.z - 90, o: 0, ry: 0 };
  owNpc(g, 6, -80, { col: '#223a5e', name: MZ('Pilotin Eva', 'Pilot Eva'), role: MZ('Pilotin', 'Pilot'), cap: '#223a5e', ry: Math.PI, lines: [owName('Die Piste ist 600 Meter frei – perfekt für einen Beschleunigungstest.', 'The runway is clear – perfect for an acceleration test.')] });
  owInter({ x: P.x - 285, z: P.z, r: 14, fl: 0, label: owName('Fahrzeugtest: 0–100 km/h, Topspeed, Bremsen', 'Vehicle test: 0–100 km/h, top speed, braking'), act: () => owStartAct('test') });
  return g;
}

// ---------------------------------------------------------------------------------------------------------------------------
function owBuildFactories(P, ent) {
  const g = new THREE.Group(), M = owMats(); g.position.set(P.x, OW.FLAT, P.z); g.userData.ox = P.x; g.userData.oz = P.z; ent.lights = [];
  const picks = [TEAMS[0], TEAMS[1], TEAMS[3]].filter(Boolean);
  picks.forEach((T, i) => { const x = -70 + i * 70, z = i === 1 ? 20 : -20, col = T.color || '#e8002d'; owBox(g, 56, 14, 40, x, 7, z, M.col('#c9ced6'), true, 0); owBox(g, 56.4, 2, 40.4, x, 13.2, z, M.col(col), false); owBox(g, 40, 1, 0.3, x, 9, z + 20.1, M.glass, false); owCyl(g, 2.4, 2.4, 26, x + 20, 13, z - 12, M.col('#8a8f98'), 12); owSign(g, T.name.toUpperCase(), 32, 2.4, x, 11, z + 20.3, 0, col, '#fff'); owBox(g, 8, 6, 0.4, x, 3, z + 20.2, M.dark, false); owInter({ x: P.x + x, z: P.z + z + 24, r: 6, fl: 0, label: owName(T.name + ' – Fabrik & Entwicklung', T.name + ' – factory & development'), act: () => owExitTo(() => { if (typeof MODE_HANDLERS.mgr === 'function') MODE_HANDLERS.mgr(); }) }); owNpc(g, x - 4, z + 25, { col: col, name: T.short + MZ(' Pförtner', ' Gatekeeper'), role: MZ('Pförtner', 'Gatekeeper'), cap: col, ry: Math.PI * 0, lines: [owName('Hier entstehen die Autos. Entwicklung, Fertigung, Qualitätskontrolle – alles im Manager-Modus.', 'This is where the cars are made. Development, production, quality – all in Manager mode.')] }); });
  return g;
}
function owBuildCityPoi(P, ent) {
  const g = new THREE.Group(), M = owMats(), Y = owH(P.x, P.z); g.position.set(P.x, 0, P.z); g.userData.ox = P.x; g.userData.oz = P.z; ent.lights = [];
  if (P.id === 'plaza') {
    owCyl(g, 7, 7.4, 0.8, 0, Y + 0.4, 0, M.concrete, 24); const w = owCyl(g, 5.4, 5.4, 0.9, 0, Y + 0.7, 0, M.water, 24); owCyl(g, 0.5, 0.7, 4, 0, Y + 2.4, 0, M.concrete, 10);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, b = owBox(g, 3, 0.5, 1, Math.cos(a) * 12, Y + 0.5, Math.sin(a) * 12, M.wood, true, 0); b.rotation.y = a; }
    owBox(g, 90, 0.08, 90, 0, Y + 0.04, 0, M.col('#5a5d64', { roughness: 0.9 }), false);
    owSign(g, 'F1 · FORMEL FRITTEN', 16, 1.6, 0, Y + 6, -28, 0, '#c4281c', '#fff'); owCyl(g, 0.15, 0.15, 6, -7, Y + 3, -28, M.pole, 6); owCyl(g, 0.15, 0.15, 6, 7, Y + 3, -28, M.pole, 6);
    owInter({ x: P.x - 14, z: P.z - 14, r: 3.5, fl: 0, label: owName('Straßenrennen starten (Checkpoint-Rennen)', 'Start street race (checkpoints)'), act: () => owStartAct('race') });
    owInter({ x: P.x + 14, z: P.z - 14, r: 3.5, fl: 0, label: owName('Drift-Event starten', 'Start drift event'), act: () => owStartAct('drift') });
    owInter({ x: P.x, z: P.z + 14, r: 3.5, fl: 0, label: owName('Foto-Challenge starten', 'Start photo challenge'), act: () => owStartAct('photo') });
    [[-14, -14, 0x2a6df4], [14, -14, 0xffb300], [0, 14, 0x7f5af0]].forEach(m => { const b = owMesh(new THREE.CylinderGeometry(0.9, 0.9, 7, 10, 1, true), new THREE.MeshBasicMaterial({ color: m[2], transparent: true, opacity: 0.4, side: THREE.DoubleSide }), m[0], Y + 3.5, m[1], g, false); b.userData.beacon = 1; });
    owNpc(g, 3, 6, { col: '#d35400', name: MZ('Passantin Mia', 'Passer-by Mia'), role: MZ('Passantin', 'Passer-by'), lines: [owName('Hast du die Münzen entlang der Straßen gesehen? Sie liegen überall!', 'Seen the coins along the roads? They are everywhere!'), owName('In der Stadt gibt es Straßenrennen und ein Drift-Event.', 'The city has street races and a drift event.')] });
    owNpc(g, -6, 9, { col: '#2c3e50', name: MZ('Händler Ali', 'Vendor Ali'), role: MZ('Händler', 'Vendor'), lines: [owName('Tipp: Bei Regen wird’s rutschig – früher bremsen!', 'Tip: it gets slippery in the rain – brake earlier!')] });
  } else if (P.id === 'hotel') {
    const GW = M.col('#cfd5dd', { roughness: 0.3 });
    owWallX(g, 19, -19, 19, [[-4, 4]], Y, 8, M.glass, 0); owWallX(g, -19, -19, 19, [], Y, 8, GW, 0); owWallZ(g, -19, -19, 19, [], Y, 8, GW, 0); owWallZ(g, 19, -19, 19, [], Y, 8, GW, 0);
    owMesh(owUV(new THREE.BoxGeometry(38, 88, 38), 38, 88, 38), M.bld[2], 0, Y + 8 + 44, 0, g); owBox(g, 38.4, 0.6, 38.4, 0, Y + 8, 0, M.col('#2c3340'), false); owBox(g, 38, 0.15, 38, 0, Y + 0.1, 0, M.col('#b8a98a', { roughness: 0.3 }), false);
    owBox(g, 36, 0.3, 36, 0, Y + 96.3, 0, M.floor2, false); owSign(g, 'GRAND HOTEL', 22, 3, 0, Y + 12, 19.8, 0, '#10131a', '#ffd60a');
    ent.auto = { l: owBox(g, 3.5, 4, 0.2, -2, Y + 2, 19, M.glass, true, 0), r: owBox(g, 3.5, 4, 0.2, 2, Y + 2, 19, M.glass, true, 0), ox: P.x, oz: P.z + 19, o: 0, ry: 0 };
    owBox(g, 7, 1.1, 1.6, -8, Y + 0.65, -6, M.wood, true, 0); owNpc(g, -8, -8, { col: '#7b241c', name: MZ('Rezeption', 'Reception'), role: MZ('Rezeption', 'Reception'), cap: '#7b241c', lines: [owName('Willkommen im Grand Hotel! Der Aufzug zur Dachterrasse ist hinten rechts – tolle Aussicht!', 'Welcome to the Grand Hotel! The rooftop lift is back right – great view!')] });
    [[8, 6], [12, 6]].forEach(s2 => owBox(g, 3.6, 1.0, 1.6, s2[0] - 8, Y + 0.5, s2[1] + 2, M.col('#7b2d3a'), true, 0));
    OW.levels.push({ x0: P.x - 18, x1: P.x + 18, z0: P.z - 18, z1: P.z + 18, y: Y + 96.6, owner: ent }); ent.hasLevel = true;
    owBox(g, 36, 1.2, 0.3, 0, Y + 97.3, 18, M.glass, true, 1); owBox(g, 36, 1.2, 0.3, 0, Y + 97.3, -18, M.glass, true, 1); owBox(g, 0.3, 1.2, 36, 18, Y + 97.3, 0, M.glass, true, 1); owBox(g, 0.3, 1.2, 36, -18, Y + 97.3, 0, M.glass, true, 1);
    owBox(g, 3.6, 0.1, 3.6, 12, Y + 0.12, -12, M.col('#9aa0a8', { metalness: 0.7 }), false); owBox(g, 3.6, 0.1, 3.6, 12, Y + 96.4, -12, M.col('#9aa0a8', { metalness: 0.7 }), false);
    owInter({ x: P.x + 12, z: P.z - 12, r: 2.6, fl: 0, label: owName('Aufzug zur Dachterrasse (Aussichtspunkt)', 'Lift to rooftop terrace (viewpoint)'), act: () => owElevatorTo(ent, Y + 96.6, 1, P.x + 12, P.z - 12) });
    owInter({ x: P.x + 12, z: P.z - 12, r: 2.6, fl: 1, label: owName('Aufzug nach unten', 'Lift down'), act: () => owElevatorTo(ent, Y, 0, P.x + 12, P.z - 12) });
  } else if (P.id === 'parking') {
    owBox(g, 80, 0.08, 70, 0, Y + 0.05, 0, M.col('#3a3c42'), false); const rnd = owRng(55); const sp = [];
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { if (rnd() < 0.3) continue; const c = ['#c0392b', '#2c3e50', '#d4ac0d', '#7f8c8d', '#1f6feb', '#ecf0f1'][rnd() * 6 | 0], x = -34 + i * 8.4, z = -24 + r * 22, m = owRoadModel(rnd() < 0.3 ? 'suv' : 'sport', c, 1); m.position.set(x, Y + 0.1, z); m.rotation.y = r % 2 ? 0 : Math.PI; g.add(m); const cl = { x0: x - 1.2 + P.x, x1: x + 1.2 + P.x, z0: z - 2.4 + P.z, z1: z + 2.4 + P.z, y0: 0, y1: 2, f: 0, off: false }; OW.colliders.push(cl); (g.userData.cols = g.userData.cols || []).push(cl); }
    owSign(g, 'P', 5, 5, 0, Y + 7, -34, 0, '#1f4fb4', '#fff'); owCyl(g, 0.15, 0.15, 5.2, 0, Y + 2.6, -34.1, M.pole, 6);
  } else if (P.id === 'shop') {
    owBox(g, 40, 9, 26, 0, Y + 4.5, -6, M.col('#d6dbe2'), true, 0); owBox(g, 40.2, 1.6, 26.2, 0, Y + 8.4, -6, M.col('#c4281c'), false); owBox(g, 30, 6, 0.3, 0, Y + 3.2, 7.1, M.col('#1a1c22'), false);
    owSign(g, MZ('WERKSTATT & TUNING', 'WORKSHOP & TUNING'), 24, 2.4, 0, Y + 8.3, 7.3, 0, '#c4281c', '#fff');
    owInter({ x: P.x, z: P.z + 14, r: 8, fl: 0, label: owName('Werkstatt: Reparatur, Tuning, Lackierung', 'Workshop: repair, tuning, paint'), act: () => owOpenShop() });
    owNpc(g, 6, 12, { col: '#c4281c', name: MZ('Meister Jörg', 'Master Jörg'), role: MZ('Werkstattmeister', 'Workshop master'), cap: '#c4281c', ry: Math.PI, lines: [owName('Motor, Reifen, Bremsen, Aero – ich baue alles. Kostet nur Münzen!', 'Engine, tyres, brakes, aero – I tune it all. Only costs coins!')] });
  }
  return g;
}
function owBuildGas(P, ent) {
  const g = new THREE.Group(), M = owMats(), Y = owH(P.x, P.z); g.position.set(P.x, Y, P.z); g.userData.ox = P.x; g.userData.oz = P.z;
  owBox(g, 34, 0.1, 26, 0, 0.05, 0, M.col('#4a4d54'), false); owBox(g, 22, 0.5, 12, 0, 5.2, 0, M.col('#e8e8ec'), false); owBox(g, 22.2, 0.6, 12.2, 0, 4.7, 0, M.col('#d6221a'), false);
  [-8, 8].forEach(x => [-3.5, 3.5].forEach(z => owCyl(g, 0.3, 0.3, 5, x, 2.5, z, M.pole, 8)));
  for (let i = 0; i < 4; i++) owBox(g, 0.9, 1.7, 0.7, -6 + i * 4, 0.9, 0, M.col('#d6221a'), true, 0);
  owBox(g, 12, 4.4, 8, 0, 2.2, -16, M.col('#ecedf0'), true, 0); owSign(g, MZ('TANKSTELLE', 'GAS STATION'), 11, 1.3, 0, 5.2, -11.9, 0, '#d6221a', '#fff');
  owInter({ x: P.x, z: P.z + 6, r: 9, fl: 0, label: owName('Tankstelle: Schnellreparatur (−30 % Schaden)', 'Gas station: quick repair (−30 % damage)'), act: () => owQuickRepair() });
  return g;
}
function owBuildLight(P, ent) {
  const g = new THREE.Group(), M = owMats(), Y = Math.max(owH(P.x, P.z), 0.5); g.position.set(P.x, Y, P.z); g.userData.ox = P.x; g.userData.oz = P.z;
  owCyl(g, 3.2, 4.6, 34, 0, 17, 0, M.col('#f2f2f4'), 16); for (let i = 0; i < 4; i++) owCyl(g, 3.3, 3.3, 3, 0, 6 + i * 8, 0, M.col('#d6221a'), 16); owCyl(g, 4.6, 4.6, 1, 0, 34.5, 0, M.dark, 16); owCyl(g, 2, 2, 3, 0, 36.5, 0, M.lamp, 12); owCyl(g, 2.6, 0.2, 2.2, 0, 39.1, 0, M.dark, 12);
  const cl = { x0: P.x - 4.6, x1: P.x + 4.6, z0: P.z - 4.6, z1: P.z + 4.6, y0: 0, y1: 34, f: 0, off: false }; OW.colliders.push(cl); g.userData.cols = [cl]; ent.beacon = g;
  const L = new THREE.PointLight(0xfff0c0, 0, 120, 1.5); L.position.set(0, 36.5, 0); g.add(L); ent.lights = [L]; ent.lamp = L;
  return g;
}
function owBuildPeak(P, ent) {
  const g = new THREE.Group(), M = owMats(), Y = owH(P.x, P.z); g.position.set(P.x, Y, P.z); g.userData.ox = P.x; g.userData.oz = P.z; owCyl(g, 0.2, 0.2, 7, 0, 3.5, 0, M.pole, 6); owBox(g, 2.2, 1.4, 0.1, 1.1, 6, 0, M.col('#d6221a'), false);
  owInter({ x: P.x, z: P.z, r: 6, fl: 0, label: owName('Gipfelbuch – Aussicht genießen (+Münzen, einmalig)', 'Summit log – enjoy the view (+coins, once)'), act: () => owSummit() });
  return g;
}
function owPoiBuilder(id) { return { estA: owhBuildEstate, estB: owhBuildEstate, hq: owBuildHQ, paddock: owBuildPaddock, airport: owBuildAirport, fact: owBuildFactories, plaza: owBuildCityPoi, hotel: owBuildCityPoi, parking: owBuildCityPoi, shop: owBuildCityPoi, gas1: owBuildGas, gas2: owBuildGas, gas3: owBuildGas, light: owBuildLight, peak: owBuildPeak }[id]; }
function owPoiLoad(P) { const f = owPoiBuilder(P.id); if (!f) return; const ent = { P, list: [], npcs: [], lights: [], g: null }; OW.curOwner = ent; try { ent.g = f(P, ent); } catch (e) { console.warn('POI', P.id, e); ent.g = ent.g || new THREE.Group(); } OW.curOwner = null; OW.S.add(ent.g); OW.poiLive.set(P.id, ent); }
function owPoiFree(P) {
  const ent = OW.poiLive.get(P.id); if (!ent) return; OW.S.remove(ent.g);
  (ent.g.userData.cols || []).forEach(c => { const i = OW.colliders.indexOf(c); if (i >= 0) OW.colliders.splice(i, 1); });
  ent.list.forEach(o => { const i = OW.inter.indexOf(o); if (i >= 0) OW.inter.splice(i, 1); }); ent.npcs.forEach(n => { const i = OW.npcs.indexOf(n); if (i >= 0) OW.npcs.splice(i, 1); });
  OW.levels = OW.levels.filter(L => L.owner !== ent); if (OW.track && ent.track === OW.track) OW.track = null;
  ent.g.traverse(o => { if (o.isMesh && o.geometry) o.geometry.dispose(); }); OW.poiLive.delete(P.id);
}
