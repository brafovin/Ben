// ---- Update 5.0 · Immobilien, Einrichtung, Simracing-Zimmer, Garage (Open World) – Teil 1: Daten & Gebäude -----------------------------
// Zwei Wohnblöcke (estA/estB) mit je drei Häusern. Alle Häuser sind innen begehbar; Zugang erst nach Kauf (oder kostenloser Besichtigung).
OW_RESERVED.add('-3,-3'); OW_RESERVED.add('-5,-3'); // Stadtblöcke freihalten
const OWH = { list: [], ed: null, sit: null, vis: {}, lt: null, tab: 'ov', cat: 'sofa', ret: false, ready: false, ins: null };
const owhPR = [
  { id: 'apt', est: 'estA', row: -28, w: 18, d: 14, price: 150000, wall: '#d9d2c5', roof: '#5d6068', ic: '🏢', gar: 0, gmax: 0,
    n: ['Kleine Wohnung', 'Small apartment'], ds: ['Gemütliche Einraum-Wohnung mit Sim-Ecke – der perfekte Einstieg.', 'A cosy studio with a sim corner – the perfect start.'],
    rooms: [['Wohnen', 'Living', 'living', 8], ['Sim-Ecke', 'Sim corner', 'sim', 6], ['Bad', 'Bath', 'bath', 4]] },
  { id: 'flat', est: 'estA', row: 0, w: 24, d: 16, price: 420000, wall: '#c8d0da', roof: '#4a505c', ic: '🏙️', gar: 0, gmax: 0,
    n: ['Moderne Stadtwohnung', 'Modern city flat'], ds: ['Helle Stadtwohnung mit eigenem Schlafzimmer und Simracing-Raum.', 'Bright city flat with a bedroom and its own simracing room.'],
    rooms: [['Wohnen', 'Living', 'living', 9], ['Schlafen', 'Bedroom', 'bed', 6], ['Sim-Raum', 'Sim room', 'sim', 6], ['Bad', 'Bath', 'bath', 3]] },
  { id: 'house', est: 'estA', row: 28, w: 30, d: 18, price: 950000, wall: '#e3d8c6', roof: '#7a3b2e', ic: '🏡', gar: 0, gmax: 0,
    n: ['Mittelgroßes Haus', 'Mid-size house'], ds: ['Familienhaus mit Küche, Schlafzimmer und eigenem Simracing-Zimmer.', 'Family house with kitchen, bedroom and its own simracing room.'],
    rooms: [['Wohnen', 'Living', 'living', 9], ['Küche', 'Kitchen', 'kitchen', 6], ['Schlafen', 'Bedroom', 'bed', 6], ['Sim-Raum', 'Sim room', 'sim', 6], ['Bad', 'Bath', 'bath', 3]] },
  { id: 'villa', est: 'estB', row: -28, w: 40, d: 20, price: 2600000, wall: '#efefea', roof: '#2c3038', ic: '🏘️', gar: 2, gmax: 4,
    n: ['Luxusvilla', 'Luxury villa'], ds: ['Moderne Villa mit Doppelgarage und großem Simracing-Raum.', 'Modern villa with a double garage and a large simracing room.'],
    rooms: [['Wohnen', 'Living', 'living', 10], ['Küche', 'Kitchen', 'kitchen', 6], ['Schlafen', 'Bedroom', 'bed', 6], ['Sim-Raum', 'Sim room', 'sim', 7], ['Bad', 'Bath', 'bath', 3], ['Garage', 'Garage', 'garage', 8]] },
  { id: 'mansion', est: 'estB', row: 0, w: 50, d: 22, price: 6500000, wall: '#f3efe6', roof: '#1f2329', ic: '🏰', gar: 3, gmax: 7,
    n: ['Große Villa mit Garage', 'Large villa with garage'], ds: ['Weitläufige Villa mit Dreifach-Garage, Wohnbereich und Profi-Simulatorraum.', 'Sprawling villa with a triple garage, lounge and a pro simulator room.'],
    rooms: [['Wohnen', 'Living', 'living', 11], ['Küche', 'Kitchen', 'kitchen', 7], ['Schlafen', 'Bedroom', 'bed', 7], ['Sim-Raum', 'Sim room', 'sim', 9], ['Bad', 'Bath', 'bath', 4], ['Garage', 'Garage', 'garage', 12]] },
  { id: 'motor', est: 'estB', row: 28, w: 60, d: 22, price: 16000000, wall: '#e8e8e6', roof: '#101216', ic: '🏁', gar: 6, gmax: 10,
    n: ['Exklusive Motorsport-Villa', 'Exclusive motorsport villa'], ds: ['Das Flaggschiff: Sechs-Wagen-Garage, riesiger Simulator-Saal und Pokalhalle.', 'The flagship: six-car garage, a huge simulator hall and trophy room.'],
    rooms: [['Wohnen', 'Living', 'living', 11], ['Küche', 'Kitchen', 'kitchen', 7], ['Schlafen', 'Bedroom', 'bed', 7], ['Sim-Halle', 'Sim hall', 'sim', 12], ['Bad', 'Bath', 'bath', 4], ['Garage', 'Garage', 'garage', 19]] }
];
const owhP = id => owhPR.find(p => p.id === id);
const owhWALL = ['#d9d2c5', '#f2efe8', '#b9c6d6', '#c9d6c0', '#e5c9c0', '#2f3640', '#1c1f26', '#8e2b2b', '#2d4a6b', '#e8d9a8'];
const owhFLOOR = [['Parkett', 'Parquet', '#a67c52', 0.35], ['Eiche dunkel', 'Dark oak', '#5b3d27', 0.4], ['Fliesen', 'Tiles', '#d8d8d4', 0.25], ['Beton', 'Concrete', '#8b8d90', 0.8], ['Marmor', 'Marble', '#ece9e2', 0.12], ['Teppich', 'Carpet', '#4a4f5a', 1]];
const owhLIGHT = [['Warmweiß', 'Warm white', '#ffd9a0'], ['Neutral', 'Neutral', '#fff4e5'], ['Kühl', 'Cool', '#cfe3ff'], ['Race-Rot', 'Race red', '#ff3a2a'], ['Eisblau', 'Ice blue', '#4aa8ff'], ['Party (RGB)', 'Party (RGB)', null]];
const owhTIERS = [
  { id: 1, n: ['Basic Setup', 'Basic Setup'], p: 60000, ds: ['Rennsitz, Lenkrad-Klemme, Pedale, 1 Monitor, Holzschreibtisch', 'Bucket seat, clamp wheel, pedals, 1 monitor, wooden desk'] },
  { id: 2, n: ['Advanced Setup', 'Advanced Setup'], p: 240000, ds: ['+ Triple-Monitor, Gaming-PC, Headset, RGB-Leisten', '+ triple monitors, gaming PC, headset, RGB strips'] },
  { id: 3, n: ['Professional Setup', 'Professional Setup'], p: 900000, ds: ['+ Alu-Cockpit, Direct-Drive-Lenkrad, Load-Cell-Pedale, Schalthebel, Lautsprecher', '+ alu cockpit, direct-drive wheel, load-cell pedals, shifter, speakers'] },
  { id: 4, n: ['Ultimate Racing Setup', 'Ultimate Racing Setup'], p: 3200000, ds: ['+ Ultrawide-Panorama, Bewegungsplattform, Subwoofer, Carbon-Gold-Finish, Pokalregal', '+ ultrawide panorama, motion platform, subwoofer, carbon-gold finish, trophy shelf'] }
];

// ---- Speicher & Hilfen --------------------------------------------------------------------------------------------------------------------
function owhS() { const s = OW.save, h = s.home || (s.home = {}); h.own = h.own || {}; h.inv = h.inv || {}; h.pl = h.pl || {}; h.cfg = h.cfg || {}; h.sim = h.sim || {}; h.gar = h.gar || {}; h.log = h.log || []; h.ren = h.ren || {}; h.gx = h.gx || {}; return h; }
function owhCfg(id) { const h = owhS(); return h.cfg[id] || (h.cfg[id] = { wall: null, floor: 0, lc: 0, lb: 1 }); }
const owhName = p => owT({ de: p.n[0], en: p.n[1] }), owhD = p => owT({ de: p.ds[0], en: p.ds[1] });
const owhFmt = n => (typeof fmtN === 'function' ? fmtN(Math.round(n)) : String(Math.round(n)));
function owhLog(txt, amt) { const h = owhS(); h.log.unshift({ t: Date.now(), x: txt, a: amt || 0 }); if (h.log.length > 80) h.log.length = 80; }
function owhPay(n, label) { if (!(n > 0)) return true; if (!owPay(n, label)) return false; owhLog(label, -n); owSaveNow(); return true; }
function owhGain(n, label) { owGain(n, label); owhLog(label, n); owSaveNow(); }
function owhValue(id) { const h = owhS(), pr = owhP(id); if (!h.own[id]) return 0; let v = pr.price * (1 + 0.15 * (h.ren[id] || 0)); v += (h.gx[id] || 0) * 250000; (h.sim[id] || 0) && (v += owhTIERS.slice(0, h.sim[id]).reduce((s, t) => s + t.p, 0)); return v; }
const owhRoomOf = (hh, lx) => hh.rooms.find(r => lx >= r.x0 && lx < r.x1) || hh.rooms[hh.rooms.length - 1];
function owhHouseAt(p, pad) { for (const hh of OWH.list) { if (Math.abs(p.x - hh.wx) < hh.pr.w / 2 + (pad || 0) && Math.abs(p.z - hh.wz) < hh.pr.d / 2 + (pad || 0)) return hh; } return null; }
const owhInsideAny = p => !!(p.fl === 0 && owhHouseAt(p, -0.3));
const owhCan = hh => !!(owhS().own[hh.pr.id] || OWH.vis[hh.pr.id]);

// ---- Materialien -----------------------------------------------------------------------------------------------------------------------------
const owhMC = new Map();
function owhMat(k, col) {
  const key = k + (k === 'c' || k === 'cl' || k === 'cd' ? col : ''); if (owhMC.has(key)) return owhMC.get(key);
  const C = c => new THREE.Color(c); let m;
  if (k === 'c') m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.8 });
  else if (k === 'cl') m = new THREE.MeshStandardMaterial({ color: C(col).lerp(C('#ffffff'), 0.22), roughness: 0.8 });
  else if (k === 'cd') m = new THREE.MeshStandardMaterial({ color: C(col).multiplyScalar(0.55), roughness: 0.8 });
  else if (k === 'd') m = new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.55, metalness: 0.3 });
  else if (k === 'k') m = new THREE.MeshStandardMaterial({ color: '#0c0d10', roughness: 0.9 });
  else if (k === 'm') m = new THREE.MeshStandardMaterial({ color: '#aab2bd', roughness: 0.3, metalness: 0.85 });
  else if (k === 'w') m = new THREE.MeshStandardMaterial({ color: '#8a6a45', roughness: 0.6 });
  else if (k === 'f') m = new THREE.MeshStandardMaterial({ color: '#e9e4d8', roughness: 0.9 });
  else if (k === 't') m = new THREE.MeshStandardMaterial({ color: '#2f7a3d', roughness: 0.85 });
  else if (k === 'y') m = new THREE.MeshStandardMaterial({ color: '#e0b422', roughness: 0.25, metalness: 0.9 });
  else if (k === 'g') m = new THREE.MeshStandardMaterial({ color: '#9fd0ff', roughness: 0.05, metalness: 0.6, transparent: true, opacity: 0.45 });
  else if (k === 'cf') m = new THREE.MeshStandardMaterial({ color: '#15171b', roughness: 0.4, metalness: 0.5 }); // Carbon
  else if (k === 'l') m = new THREE.MeshBasicMaterial({ color: 0xffe2a8 });
  else if (k === 'r') m = OWH.rgb || (OWH.rgb = new THREE.MeshBasicMaterial({ color: 0xff2a2a }));
  else if (k === 's') m = OWH.scr || (OWH.scr = new THREE.MeshBasicMaterial({ map: owhScreenTex() }));
  else m = new THREE.MeshStandardMaterial({ color: '#888' });
  owhMC.set(key, m); return m;
}
function owhScreenTex() { // kleines Rennbild für Monitore
  const c = document.createElement('canvas'); c.width = 256; c.height = 144; const g = c.getContext('2d'), sk = g.createLinearGradient(0, 0, 0, 80); sk.addColorStop(0, '#2a6df4'); sk.addColorStop(1, '#bfe0ff'); g.fillStyle = sk; g.fillRect(0, 0, 256, 80);
  g.fillStyle = '#2e6b2e'; g.fillRect(0, 80, 256, 64); g.fillStyle = '#34363c'; g.beginPath(); g.moveTo(104, 80); g.lineTo(152, 80); g.lineTo(236, 144); g.lineTo(20, 144); g.fill(); g.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { const y = 84 + i * i * 2.6 + i * 6; g.fillRect(126, y, 4 + i * 1.5, 3 + i); }
  g.fillStyle = '#e8002d'; g.fillRect(116, 118, 24, 12); g.fillStyle = '#111'; g.fillRect(8, 8, 62, 22); g.fillStyle = '#ffd60a'; g.font = 'bold 15px monospace'; g.fillText('P1  312', 12, 24); g.fillStyle = '#fff'; g.font = 'bold 12px monospace'; g.fillText('FORMEL FRITTEN SIM', 150, 16);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
}
// Teile-DSL: [w,h,d,x,y,z,k,ry?] = Box, ['y',rt,rb,h,x,y,z,k] = Zylinder
function owhParts(parts, col, parent) {
  const g = parent || new THREE.Group();
  for (const p of parts) {
    let m;
    if (p[0] === 'y') { m = new THREE.Mesh(new THREE.CylinderGeometry(p[1], p[2], p[3], 16), owhMat(p[7], col)); m.position.set(p[4], p[5], p[6]); }
    else { m = new THREE.Mesh(new THREE.BoxGeometry(p[0], p[1], p[2]), owhMat(p[6], col)); m.position.set(p[3], p[4], p[5]); if (p[7]) m.rotation.y = p[7]; }
    m.castShadow = true; m.receiveShadow = true; g.add(m);
  }
  return g;
}

// ---- Gebäude --------------------------------------------------------------------------------------------------------------------------------
function owhBuildEstate(P, ent) {
  OWH.ready = true; const g = new THREE.Group(), M = owMats(), Y = owH(P.x, P.z); g.position.set(P.x, 0, P.z); g.userData.ox = P.x; g.userData.oz = P.z; ent.lights = [];
  owBox(g, 84, 0.08, 84, 0, Y + 0.04, 0, M.col('#4c7a3a', { roughness: 0.95 }), false);
  [[0, 43.2, 84, 2.4], [0, -43.2, 84, 2.4], [43.2, 0, 2.4, 84], [-43.2, 0, 2.4, 84]].forEach(s => owBox(g, s[2], 0.12, s[3], s[0], Y + 0.06, s[1], M.col('#b9b7b0', { roughness: 0.9 }), false));
  const rnd = owRng(P.x * 3 + 7);
  for (let i = 0; i < 14; i++) { const x = (i < 7 ? -39 : 39) + (rnd() - 0.5) * 3, z = -36 + (i % 7) * 12, h = 4 + rnd() * 2.5; owCyl(g, 0.22, 0.3, h, x, Y + h / 2, z, M.wood, 6); const cr = owMesh(new THREE.IcosahedronGeometry(2 + rnd(), 1), M.col(['#2f7a3d', '#3a8a45', '#2a6b36'][i % 3], { roughness: 0.9 }), x, Y + h + 1, z, g); cr.scale.y = 0.85; }
  for (let i = -3; i <= 3; i++) { const lp = owCyl(g, 0.08, 0.1, 5, i * 12, Y + 2.5, 41, M.pole, 6); owMesh(new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe9b0 }), i * 12, Y + 5.1, 41, g, false); }
  owSign(g, P.id === 'estA' ? MZ('WOHNVIERTEL · SÜD', 'RESIDENTIAL · SOUTH') : MZ('VILLENVIERTEL', 'VILLA QUARTER'), 14, 1.8, 0, Y + 6.6, 42.4, 0, '#10131a', '#ffd60a'); owCyl(g, 0.12, 0.12, 6.6, -6.8, Y + 3.3, 42.4, M.pole, 6); owCyl(g, 0.12, 0.12, 6.6, 6.8, Y + 3.3, 42.4, M.pole, 6);
  owhPR.filter(pr => pr.est === P.id).forEach(pr => { try { owhBuildHouse(g, P, pr, ent, Y); } catch (e) { console.warn('house', pr.id, e); } });
  if (P.id === 'estA') { // Makler-Kiosk
    owBox(g, 5, 3.2, 3.4, 36, Y + 1.6, 36, M.col('#e8e6e0'), true, 0); owBox(g, 5.4, 0.4, 3.8, 36, Y + 3.4, 36, M.col('#c4281c'), false); owSign(g, MZ('IMMOBILIEN', 'REAL ESTATE'), 4.4, 0.9, 36, Y + 2.8, 37.75, 0, '#c4281c', '#fff');
    owNpc(g, 36, 40, { col: '#1f3a5f', name: MZ('Makler Klaus', 'Agent Klaus'), role: MZ('Immobilienmakler', 'Estate agent'), cap: '#1f3a5f', ry: Math.PI, lines: [owName('Willkommen im Wohnviertel! Sechs Immobilien warten – von der Wohnung bis zur Motorsport-Villa. Drück E für den Katalog, oder B an jedem Ort.', 'Welcome! Six properties await – from a flat to a motorsport villa. Press E for the catalogue, or B anywhere.')] });
    owInter({ x: P.x + 36, z: P.z + 40, r: 4, fl: 0, label: owName('Immobilienkatalog ansehen & kaufen', 'Browse & buy properties'), act: () => owhCatalog() });
  }
  return g;
}

function owhBuildHouse(g, P, pr, ent, Y) {
  const M = owMats(), hg = new THREE.Group(); hg.position.set(0, Y, pr.row); hg.userData.ox = P.x; hg.userData.oz = P.z + pr.row; g.add(hg);
  const w = pr.w, d = pr.d, H = 3.4, hw = w / 2, hd = d / 2, T = 0.4, cfg = owhCfg(pr.id), ren = owhS().ren[pr.id] || 0;
  const hh = { pr, g: hg, ent, wx: P.x, wz: P.z + pr.row, Y, rooms: [], mats: {}, door: null, gdoor: null, furn: new THREE.Group(), rig: null, slots: [], tt: [] }; hg.add(hh.furn);
  const extC = new THREE.Color(pr.wall).lerp(new THREE.Color(['#ffffff', '#f4ead0', '#dfe9f2', '#e8d5b0'][ren]), ren ? 0.25 : 0);
  hh.mats.ext = new THREE.MeshStandardMaterial({ color: extC, roughness: 0.82 }); hh.mats.int = new THREE.MeshStandardMaterial({ color: cfg.wall || owhWALL[0], roughness: 0.9 });
  const fl = owhFLOOR[cfg.floor] || owhFLOOR[0]; hh.mats.floor = new THREE.MeshStandardMaterial({ color: fl[2], roughness: fl[3], metalness: fl[3] < 0.2 ? 0.2 : 0.03 });
  hh.mats.roof = new THREE.MeshStandardMaterial({ color: pr.roof, roughness: 0.7 }); hh.mats.win = new THREE.MeshStandardMaterial({ color: 0xaad4ff, roughness: 0.05, metalness: 0.65, transparent: true, opacity: 0.62, emissive: 0xffc878, emissiveIntensity: 0 });
  hh.mats.frame = M.col('#1d2026');
  let x0 = -hw; pr.rooms.forEach(r => { hh.rooms.push({ k: r[2], n: [r[0], r[1]], x0, x1: x0 + r[3], cx: x0 + r[3] / 2 }); x0 += r[3]; });
  const dr = hh.rooms[0], doorX = dr.cx, gr = hh.rooms.find(r => r.k === 'garage'), sr = hh.rooms.find(r => r.k === 'sim');
  // Boden
  const fm = owMesh(new THREE.BoxGeometry(w, 0.12, d), hh.mats.floor, 0, 0.07, 0, hg, false); fm.receiveShadow = true; if (gr) owMesh(new THREE.BoxGeometry(gr.x1 - gr.x0, 0.14, d), M.col('#3a3d44', { roughness: 0.25, metalness: 0.2 }), (gr.x0 + gr.x1) / 2, 0.075, 0, hg, false);
  // Wände mit Innenverkleidung
  const wallX = (z, xa, xb, gaps, sgn) => { const pts = [xa]; gaps.forEach(q => pts.push(q[0], q[1])); pts.push(xb); for (let i = 0; i < pts.length; i += 2) { const a = pts[i], b = pts[i + 1]; if (b - a > 0.05) { owBox(hg, b - a, H, T, (a + b) / 2, H / 2, z, hh.mats.ext, true, 0); owBox(hg, b - a, H - 0.05, 0.04, (a + b) / 2, H / 2, z + sgn * (T / 2 + 0.02), hh.mats.int, false); } } };
  const wallZ = (x, za, zb, gaps, sgn) => { const pts = [za]; gaps.forEach(q => pts.push(q[0], q[1])); pts.push(zb); for (let i = 0; i < pts.length; i += 2) { const a = pts[i], b = pts[i + 1]; if (b - a > 0.05) { owBox(hg, T, H, b - a, x, H / 2, (a + b) / 2, hh.mats.ext, true, 0); owBox(hg, 0.04, H - 0.05, b - a, x + sgn * (T / 2 + 0.02), H / 2, (a + b) / 2, hh.mats.int, false); } } };
  const fg = [[doorX - 1.1, doorX + 1.1]]; if (gr) fg.push([gr.x0 + 1.2, gr.x1 - 1.2]); fg.sort((a, b) => a[0] - b[0]);
  wallX(hd, -hw, hw, fg, -1); wallX(-hd, -hw, hw, [], 1); wallZ(-hw, -hd, hd, [], 1); wallZ(hw, -hd, hd, [], -1);
  for (let i = 0; i < hh.rooms.length - 1; i++) wallZ(hh.rooms[i].x1, -hd + T / 2, hd - T / 2, [[-1.3, 1.3]], 0);
  // Decke/Dach
  const roof = owMesh(new THREE.BoxGeometry(w + 1.4, 0.5, d + 1.4), hh.mats.roof, 0, H + 0.25, 0, hg); roof.castShadow = true;
  owMesh(new THREE.BoxGeometry(w + 1.6, 0.18, d + 1.6), M.col('#e9e9e6'), 0, H + 0.55, 0, hg);
  if (pr.w >= 30) { const ux = pr.w * 0.5, uz = d * 0.62; owBox(hg, ux, 3.0, uz, -w * 0.12, H + 0.64 + 1.5, -d * 0.1, hh.mats.ext, false); owMesh(new THREE.BoxGeometry(ux + 1.0, 0.4, uz + 1.0), hh.mats.roof, -w * 0.12, H + 0.64 + 3.2, -d * 0.1, hg); owBox(hg, ux * 0.6, 1.4, 0.06, -w * 0.12, H + 0.64 + 1.6, -d * 0.1 + uz / 2 + 0.04, hh.mats.win, false); }
  // Fenster (außen) – je Raum eins, Haustür-Raum seitlich versetzt
  hh.rooms.forEach(r => { if (r.k === 'garage') return; const wx = r === dr ? r.cx + (r.x1 - r.x0) * 0.32 : r.cx, ww = Math.min(2.4, (r.x1 - r.x0) - 1.4); if (ww < 0.9) return; owBox(hg, ww + 0.2, 1.5, 0.08, wx, 1.9, hd + T / 2 + 0.02, hh.mats.frame, false); owBox(hg, ww, 1.3, 0.1, wx, 1.9, hd + T / 2 + 0.04, hh.mats.win, false); owBox(hg, ww + 0.2, 1.5, 0.08, wx, 1.9, hd - T / 2 - 0.02 - 0.04, hh.mats.frame, false); owBox(hg, ww, 1.3, 0.06, wx, 1.9, hd - T / 2 - 0.05, hh.mats.win, false); });
  [[-hw - T / 2 - 0.04, 1], [hw + T / 2 + 0.04, 1]].forEach(s => owBox(hg, 0.1, 1.3, 2.6, s[0], 1.9, 0, hh.mats.win, false));
  hh.winMeshes = hg.children.filter(c => c.material === hh.mats.win);
  // Haustür (Scharnier)
  const pivot = new THREE.Group(); pivot.position.set(doorX - 1.0, 0, hd); hg.add(pivot); const dm = owMesh(new THREE.BoxGeometry(2.0, 2.7, 0.16), M.col('#3a2a20', { roughness: 0.5 }), 1.0, 1.35, 0, pivot); owMesh(new THREE.BoxGeometry(0.08, 0.6, 0.22), M.col('#c9a24a', { metalness: 0.9, roughness: 0.3 }), 1.8, 1.3, 0, pivot);
  const dc = { x0: hh.wx + doorX - 1.1, x1: hh.wx + doorX + 1.1, z0: hh.wz + hd - 0.14, z1: hh.wz + hd + 0.14, y0: 0, y1: 3, f: 0, off: false }; OW.colliders.push(dc); (hg.userData.cols = hg.userData.cols || []).push(dc); hh.door = { pivot, col: dc, o: 0, x: hh.wx + doorX, z: hh.wz + hd };
  owBox(hg, 2.4, 0.2, 0.3, doorX, 2.85, hd + 0.08, hh.mats.frame, false); owSign(hg, pr.ic + ' ' + (pr.id === 'motor' ? 'MOTORSPORT' : pr.id === 'mansion' ? 'ESTATE' : pr.id.toUpperCase()), 2.4, 0.5, doorX, 3.2, hd + 0.3, 0, '#14161c', '#ffd60a');
  // Weg, Beete, Hecken, Briefkasten
  owMesh(new THREE.BoxGeometry(2.4, 0.1, 6), M.col('#a9a7a0', { roughness: 0.9 }), doorX, 0.03, hd + 3, hg, false); [[-1, 1], [1, 1]].forEach(s => { owMesh(new THREE.BoxGeometry(0.9, 0.7, 4), M.col('#2f7a3d', { roughness: 0.9 }), doorX + s[0] * 2.2, 0.35, hd + 2.5, hg); });
  owBox(hg, 0.5, 1.1, 0.4, doorX + 3.4, 0.55, hd + 4.4, M.col('#c4281c'), false);
  // Garage: Tor, Drehteller
  if (gr) {
    const gw = gr.x1 - gr.x0 - 2.4, gp = new THREE.Group(); gp.position.set((gr.x0 + gr.x1) / 2, 0, hd); hg.add(gp); const gm = owMesh(new THREE.BoxGeometry(gw, 3.0, 0.14), M.col('#cfd3d9', { roughness: 0.4, metalness: 0.4 }), 0, 1.5, 0, gp);
    for (let i = 1; i < 6; i++) owMesh(new THREE.BoxGeometry(gw, 0.04, 0.16), M.col('#8e949c'), 0, i * 0.5, 0, gp, false);
    const gc = { x0: hh.wx + (gr.x0 + gr.x1) / 2 - gw / 2, x1: hh.wx + (gr.x0 + gr.x1) / 2 + gw / 2, z0: hh.wz + hd - 0.12, z1: hh.wz + hd + 0.12, y0: 0, y1: 3, f: 0, off: false }; OW.colliders.push(gc); hg.userData.cols.push(gc); hh.gdoor = { gp, col: gc, o: 0, x: hh.wx + (gr.x0 + gr.x1) / 2, z: hh.wz + hd };
    const gwid = gr.x1 - gr.x0, cols = Math.max(1, Math.floor(gwid / 3.8)), rows = Math.max(1, Math.floor((d - 2) / 7)); hh.gcap = cols * rows; hh.gcols = cols; hh.grows = rows; hh.gr = gr;
    for (let i = 0; i < Math.min(hh.gcap, pr.gmax); i++) { const c = i % cols, r = Math.floor(i / cols), sx = gr.x0 + gwid * (c + 0.5) / cols, sz = hd - 3.8 - r * 7 + (rows === 1 ? -hd * 0 : 0); hh.slots.push({ i, x: sx, z: rows === 1 ? 0 : sz - 0.5 }); }
  }
  // Raumdekor (fest): Küche, Bad
  hh.rooms.forEach(r => {
    if (r.k === 'kitchen') { const t = owhParts([[r.x1 - r.x0 - 0.6, 0.9, 0.6, 0, 0.45, -hd + 0.5, 'w'], [r.x1 - r.x0 - 0.6, 0.06, 0.64, 0, 0.93, -hd + 0.5, 'm'], [1.0, 1.9, 0.7, -(r.x1 - r.x0) / 2 + 1.0, 0.95, -hd + 0.55, 'm']], '#fff'); t.position.x = r.cx; hh.furn.add(t); }
    if (r.k === 'bath') { const bw = r.x1 - r.x0; const t = owhParts([[0.5, 0.4, 0.7, 0, 0.2, -hd + 0.6, 'f'], [0.7, 0.9, 0.5, bw / 2 - 0.6, 0.45, -hd + 0.45, 'f'], [0.9, 0.06, 0.5, -bw / 2 + 0.7, 0.95, -hd + 0.4, 'm'], [1.6, 0.5, 0.8, 0, 0.25, hd - 1.6, 'f']], '#fff'); t.position.x = r.cx; hh.furn.add(t); }
    // Raumschild über dem Durchgang
  });
  hh.rooms.slice(1).forEach(r => owSign(hg, owT({ de: r.n[0], en: r.n[1] }), 2.2, 0.38, r.x0 + 0.0, H - 0.5, 0, Math.PI / 2, '#10131a', '#ffd60a'));
  // Sim-Platz
  if (sr) { hh.simX = sr.cx; hh.simZ = -hd + 3.1; hh.rigG = new THREE.Group(); hh.rigG.position.set(hh.simX, 0, hh.simZ); hg.add(hh.rigG); }
  // Interaktionen
  const W = (lx, lz) => [hh.wx + lx, hh.wz + lz];
  owInter({ x: hh.door.x, z: hh.door.z + 2.4, r: 3.3, fl: 0, get label() { return owhS().own[pr.id] ? owName('🔑 ' + owhName(pr) + ' – Haus-Menü', '🔑 ' + owhName(pr) + ' – house menu') : owName('🏡 ' + owhName(pr) + ' ansehen · ' + owhFmt(pr.price) + ' 🪙', '🏡 View ' + owhName(pr) + ' · ' + owhFmt(pr.price) + ' 🪙'); }, act: () => owhS().own[pr.id] ? owhHouseMenu(hh) : owhPropMenu(hh) });
  { const q = W(dr.cx + 1.5, hd - 3.2); owInter({ x: q[0], z: q[1], r: 3.2, fl: 0, get label() { return owhCan(hh) ? owName('🛋 Haus-Menü: Einrichten, Sim, Garage, Finanzen', '🛋 House menu: furnish, sim, garage, finances') : null; }, act: () => { if (owhCan(hh)) owhHouseMenu(hh); } }); }
  if (sr) { const q = W(hh.simX, hh.simZ + 0.7); owInter({ x: q[0], z: q[1], r: 2.6, fl: 0, get label() { return owhCan(hh) ? ((owhS().sim[pr.id] || 0) > 0 ? owName('🏎 Am Simulator Platz nehmen', '🏎 Sit at the simulator') : owName('🏎 Sim-Setup kaufen (Haus-Menü)', '🏎 Buy a sim setup (house menu)')) : null; }, act: () => { if (!owhCan(hh)) return; if ((owhS().sim[pr.id] || 0) > 0) owhSit(hh); else { OWH.tab = 'sim'; owhHouseMenu(hh); } } }); }
  hh.slots.forEach(s => { const q = W(s.x, s.z + 2.9 * 0); owInter({ x: q[0], z: q[1], r: 3.3, fl: 0, get label() { if (!owhCan(hh) || s.i >= owhSlots(hh)) return null; const e = (owhS().gar[pr.id] || [])[s.i]; return e ? owName('🚗 Garagenplatz ' + (s.i + 1) + ': ' + owT(OW.VEH[e.t].n), '🚗 Garage bay ' + (s.i + 1) + ': ' + owT(OW.VEH[e.t].n)) : owName('🚗 Garagenplatz ' + (s.i + 1) + ' (leer)', '🚗 Garage bay ' + (s.i + 1) + ' (empty)'); }, act: () => { if (owhCan(hh) && s.i < owhSlots(hh)) owhGarageSlot(hh, s.i); } }); });
  (g.userData.cols = g.userData.cols || []).push(...(hg.userData.cols || []));
  OWH.list.push(hh); owhApply(hh, true);
}
const owhSlots = hh => Math.min(hh.slots.length, hh.pr.gar + (owhS().gx[hh.pr.id] || 0));

// Zustand (Möbel, Sim, Garage, Farben) auf das Haus anwenden
function owhApply(hh, first) {
  const id = hh.pr.id, h = owhS(), cfg = owhCfg(id);
  hh.mats.int.color.set(cfg.wall || owhWALL[0]); const fl = owhFLOOR[cfg.floor] || owhFLOOR[0]; hh.mats.floor.color.set(fl[2]); hh.mats.floor.roughness = fl[3];
  // Möbel
  while (hh.furn.children.length > (hh._fixed || (hh._fixed = hh.furn.children.length))) hh.furn.remove(hh.furn.children[hh.furn.children.length - 1]);
  (h.pl[id] || []).forEach((f, k) => { const it = OWHF[f.i]; if (!it) return; const m = owhFurnMesh(it, f.c); m.position.set(f.x, owhFY(it), f.z); m.rotation.y = f.r || 0; m.userData.k = k; hh.furn.add(m); });
  // Sim-Rig
  if (hh.rigG) { while (hh.rigG.children.length) hh.rigG.remove(hh.rigG.children[0]); const t = h.sim[id] || 0; if (t > 0) owhRig(hh.rigG, t); }
  // Garage-Fahrzeuge
  if (hh.slots.length) { (hh.tt || []).forEach(m => hh.g.remove(m)); hh.tt = []; const arr = h.gar[id] || [], n = owhSlots(hh);
    hh.slots.forEach(s => { if (s.i >= n) return; const e = arr[s.i], grp = new THREE.Group(); grp.position.set(s.x, 0.02, s.z); const disc = owMesh(new THREE.CylinderGeometry(2.0, 2.05, 0.12, 28), owhMat('d'), 0, 0.06, 0, grp, false); owMesh(new THREE.TorusGeometry(2.0, 0.04, 6, 36), owhMat('l'), 0, 0.13, 0, grp, false).rotation.x = Math.PI / 2;
      if (e) { try { const car = owVehMesh(e.t, e.c || OW.PAL[0]); car.position.y = 0.14; car.userData.car = 1; grp.add(car); car.traverse(o => { if (o.isMesh) o.castShadow = true; }); } catch (er) { /* */ } }
      hh.g.add(grp); hh.tt.push(grp); grp.userData.slot = s.i; }); }
}
const owhFY = it => (it.pl === 'w' ? (it.y || 1.7) : it.pl === 'c' ? (it.y || 3.3) : 0.02);
