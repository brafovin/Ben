// ---- OPEN WORLD · Teil 1: Gelände, Straßen, Chunk-Streaming, Stadt, Wälder, Berge, Küste ------------------------------------
// Eigenständiges Modul (eigener Renderer/Szene) – ersetzt keine bestehenden Systeme. Alle Maße in Metern. Alle Namen mit Präfix ow/OW.
const OW = { CH: 160, FLAT: 4, SEA: 0, geoPool: [[], []], chunks: new Map(), queue: [], poiLive: new Map(), colliders: [], circles: [], inter: [], npcs: [], levels: [], tick: [], R: null, S: null, cfg: null, mats: null, season: 0, wet: 0 };
function owHash(ix, iz, s) { let h = (Math.imul(ix, 374761393) + Math.imul(iz, 668265263) + Math.imul(s | 0, 1442695041)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function owSn(x, z, s) { const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz); const a = owHash(ix, iz, s), b = owHash(ix + 1, iz, s), c = owHash(ix, iz + 1, s), d = owHash(ix + 1, iz + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function owRng(seed) { let a = seed | 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const owSm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const owLerp = (a, b, t) => a + (b - a) * t;
const owName = (de, en) => ({ de, en });
const owT = n => (n && (n[LANG] || (LANG === 'de' ? n.de : n.en) || n.en || n.de)) || '';

// ---- Orte (POIs) ---------------------------------------------------------------------------------------------------------
// area:true -> flaches Gelände (y = 4), Straßen enden an der Kante
OW.POIS = [
  { id: 'plaza', x: 50, z: 50, r: 55, ic: '🏙️', n: owName('Stadtplatz', 'City Square'), kind: 'city' },
  { id: 'hotel', x: -250, z: 250, r: 60, ic: '🏨', n: owName('Grand Hotel', 'Grand Hotel'), kind: 'city' },
  { id: 'parking', x: 250, z: 250, r: 55, ic: '🅿️', n: owName('Parkhaus-Platz', 'Parking Lot'), kind: 'city' },
  { id: 'shop', x: 350, z: -250, r: 55, ic: '🔧', n: owName('Werkstatt & Tuning', 'Workshop & Tuning'), kind: 'city' },
  { id: 'estA', x: -250, z: -250, r: 58, ic: '🏡', n: owName('Wohnviertel Süd', 'Residential South'), kind: 'city' },
  { id: 'estB', x: -450, z: -250, r: 58, ic: '🏰', n: owName('Villenviertel', 'Villa Quarter'), kind: 'city' },
  { id: 'hq', x: -1000, z: 600, r: 130, ic: '🏢', n: owName('Team-Zentrale', 'Team HQ'), area: true },
  { id: 'fact', x: -1000, z: -600, r: 130, ic: '🏭', n: owName('Teamfabriken', 'Team Factories'), area: true },
  { id: 'paddock', x: 1800, z: 0, r: 440, ic: '🏁', n: owName('F1-Paddock & Rennstrecke', 'F1 Paddock & Circuit'), area: true },
  { id: 'airport', x: 0, z: 2700, r: 420, ic: '✈️', n: owName('Flughafen', 'Airport'), area: true },
  { id: 'gas1', x: 440, z: 1180, r: 40, ic: '⛽', n: owName('Tankstelle Süd', 'Gas Station South'), kind: 'gas' },
  { id: 'gas2', x: 1190, z: 440, r: 40, ic: '⛽', n: owName('Tankstelle Ost', 'Gas Station East'), kind: 'gas' },
  { id: 'gas3', x: -440, z: -1190, r: 40, ic: '⛽', n: owName('Tankstelle Berg', 'Gas Station Mountain'), kind: 'gas' },
  { id: 'light', x: -1830, z: 120, r: 40, ic: '🗼', n: owName('Leuchtturm', 'Lighthouse'), kind: 'light' },
  { id: 'peak', x: 120, z: -1850, r: 30, ic: '🏔️', n: owName('Aussichtspunkt Gipfel', 'Summit Viewpoint'), kind: 'peak' }
];
OW.POIS.forEach(p => { p.r2 = p.r * p.r; });
const owPoi = id => OW.POIS.find(p => p.id === id);
function owAreaAt(x, z, pad) { for (const p of OW.POIS) { if (!p.area) continue; const dx = x - p.x, dz = z - p.z, rr = p.r + (pad || 0); if (dx * dx + dz * dz < rr * rr) return p; } return null; }

// ---- Höhenfunktion ---------------------------------------------------------------------------------------------------------
function owFlat(x, z) { let f = 1 - owSm(560, 760, Math.hypot(x, z)); for (const p of OW.POIS) { if (!p.area) continue; const d = Math.hypot(x - p.x, z - p.z); f = Math.max(f, 1 - owSm(p.r, p.r + 150, d)); } return f; }
function owBase(x, z, F) { if (F === undefined) F = owFlat(x, z); let b = (owSn(x / 900, z / 900, 1) - 0.5) * 40 + (owSn(x / 260, z / 260, 2) - 0.5) * 10; b -= owSm(-1500, -1900, -x) * 44; return owLerp(b, OW.FLAT, F); }
function owMtn(x, z) { return Math.max(owSm(-1300, -2100, -z), owSm(0.62, 0.82, owSn(x / 1500 + 30, z / 1500, 5)) * 0.9); }
function owRoadEdge(x, z) { // <0 = auf der Straße
  const m = 400, rx = ((x % m) + m) % m, rz = ((z % m) + m) % m; let e = Math.min(Math.min(rx, m - rx), Math.min(rz, m - rz)) - 7;
  if (Math.abs(x) < 500 && Math.abs(z) < 500) { const q = 100, qx = ((x % q) + q) % q, qz = ((z % q) + q) % q; e = Math.min(e, Math.min(Math.min(qx, q - qx), Math.min(qz, q - qz)) - 4.5); }
  return owAreaAt(x, z, 4) ? 99 : e;
}
function owH(x, z) {
  const F = owFlat(x, z), b = owBase(x, z, F), m = owMtn(x, z); let t = b;
  if (m > 0.01 && F < 0.99) { const r = 1 - Math.abs(2 * owSn(x / 330, z / 330, 6) - 1); t += (r * r * 150 + owSn(x / 70, z / 70, 7) * 14 + owSn(x / 25, z / 25, 8) * 3) * m * (1 - F); }
  else if (F < 0.99) t += (owSn(x / 40, z / 40, 9) - 0.5) * 3 * (1 - F);
  const e = owRoadEdge(x, z); if (e < 9) { const roadH = Math.max(b, 1.6), w = 1 - owSm(0, 9, e); t = owLerp(t, roadH, w); }
  return t;
}
// Boden unter dem Spieler: Etagen (fl 1) berücksichtigen
function owGround(x, z, fl) { if (fl === 1) { for (const L of OW.levels) if (x > L.x0 && x < L.x1 && z > L.z0 && z < L.z1) return L.y; } return owH(x, z); }
function owLevelAt(x, z) { for (const L of OW.levels) if (x > L.x0 && x < L.x1 && z > L.z0 && z < L.z1) return L; return null; }

// ---- Materialien (prozedural, bei Bedarf erzeugt = „Texture Streaming light“) ---------------------------------------------------
function owCanvas(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }
function owMats() {
  if (OW.mats) return OW.mats; const M = {};
  M.terrain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0 });
  const asph = owCanvas(128, 256, (g, w, h) => { g.fillStyle = '#34363b'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = 40 + Math.random() * 40 | 0; g.fillStyle = `rgba(${v},${v},${v + 4},.5)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.fillStyle = '#e8e8e8'; g.fillRect(4, 0, 3, h); g.fillRect(w - 7, 0, 3, h); g.fillStyle = '#f2c230'; g.fillRect(w / 2 - 2, 0, 4, h * 0.5); });
  M.road = new THREE.MeshStandardMaterial({ map: asph, roughness: 0.88, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  M.trackAsph = new THREE.MeshStandardMaterial({ map: owCanvas(64, 64, (g, w, h) => { g.fillStyle = '#2c2d31'; g.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { const v = 34 + Math.random() * 30 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }), roughness: 0.82, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  M.kerb = new THREE.MeshStandardMaterial({ map: owCanvas(16, 64, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f4f4f4' : '#d6221a'; g.fillRect(0, i * 8, w, 8); } }), roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  M.road.map.repeat.set(1, 1); M.trackAsph.map.repeat.set(1, 1);
  // Gebäude: 6 Wandfarben, Fenster tagsüber dunkel-spiegelnd, nachts leuchtend
  const wallCols = ['#9aa3ad', '#b9aa94', '#7e8794', '#c9ccd2', '#8c6f5f', '#6d7d8c'];
  M.bld = wallCols.map((col, k) => {
    const rnd = owRng(900 + k), lit = [];
    for (let i = 0; i < 4; i++) lit.push(rnd() > 0.35);
    const map = owCanvas(128, 128, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { g.fillStyle = '#1c2733'; g.fillRect(a * 64 + 12, b * 64 + 12, 40, 36); g.fillStyle = 'rgba(160,200,235,.35)'; g.fillRect(a * 64 + 12, b * 64 + 12, 40, 12); } });
    const em = owCanvas(128, 128, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) if (lit[a * 2 + b]) { g.fillStyle = '#ffe2a8'; g.fillRect(a * 64 + 12, b * 64 + 12, 40, 36); } });
    return new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0, roughness: 0.55, metalness: 0.15 });
  });
  M.glass = new THREE.MeshStandardMaterial({ color: 0x223a52, roughness: 0.08, metalness: 0.7, transparent: true, opacity: 0.78 });
  M.trunk = new THREE.MeshStandardMaterial({ color: 0x4a3322, roughness: 1 });
  M.crown = new THREE.MeshStandardMaterial({ color: 0x2f6b34, roughness: 0.95 });
  M.crown2 = new THREE.MeshStandardMaterial({ color: 0x3f7f3a, roughness: 0.95 });
  M.rock = new THREE.MeshStandardMaterial({ color: 0x777a80, roughness: 1, flatShading: true });
  M.pole = new THREE.MeshStandardMaterial({ color: 0x40444c, roughness: 0.5, metalness: 0.6 });
  M.lamp = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: new THREE.Color(0xffe6b0), emissiveIntensity: 0, roughness: 0.3 });
  M.water = new THREE.MeshStandardMaterial({ color: 0x1d5f86, roughness: 0.12, metalness: 0.55, transparent: true, opacity: 0.86 });
  M.coin = new THREE.MeshStandardMaterial({ color: 0xffc928, emissive: new THREE.Color(0xaa7a00), emissiveIntensity: 0.7, roughness: 0.25, metalness: 0.8 });
  M.concrete = new THREE.MeshStandardMaterial({ color: 0xb8bcc4, roughness: 0.85 });
  M.dark = new THREE.MeshStandardMaterial({ color: 0x1a1c21, roughness: 0.5, metalness: 0.3 });
  M.white = new THREE.MeshStandardMaterial({ color: 0xf1f3f6, roughness: 0.5 });
  M.floor = new THREE.MeshStandardMaterial({ color: 0x2b2e35, roughness: 0.28, metalness: 0.25 });
  M.floor2 = new THREE.MeshStandardMaterial({ color: 0x8c9099, roughness: 0.6 });
  M.carpet = new THREE.MeshStandardMaterial({ color: 0x3a4658, roughness: 0.95 });
  M.wood = new THREE.MeshStandardMaterial({ color: 0x7a5232, roughness: 0.7 });
  M.screen = new THREE.MeshStandardMaterial({ color: 0x0b1620, emissive: new THREE.Color(0x2aa7ff), emissiveIntensity: 0.9, roughness: 0.2 });
  M.colors = new Map();
  M.col = (hex, o) => { const k = hex + (o ? JSON.stringify(o) : ''); let m = M.colors.get(k); if (!m) { m = new THREE.MeshStandardMaterial(Object.assign({ color: new THREE.Color(hex), roughness: 0.6, metalness: 0.1 }, o || {})); M.colors.set(k, m); } return m; };
  return (OW.mats = M);
}
// ---- Hilfs-Bauteile -------------------------------------------------------------------------------------------------------
function owUV(geo, w, h, d) { const uv = geo.attributes.uv, nr = geo.attributes.normal; for (let i = 0; i < uv.count; i++) { const nx = Math.abs(nr.getX(i)), ny = Math.abs(nr.getY(i)); let su, sv; if (ny > 0.5) { su = sv = 0; } else if (nx > 0.5) { su = d / 8; sv = h / 7; } else { su = w / 8; sv = h / 7; } uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); } uv.needsUpdate = true; return geo; }
function owMesh(geo, mat, x, y, z, parent, shadow) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (shadow !== false) { m.castShadow = true; m.receiveShadow = true; } if (parent) parent.add(m); return m; }
function owBox(g, w, h, d, x, y, z, mat, solid, fl, tag) { const m = owMesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, g); if (solid) { const ox = g.userData.ox || 0, oz = g.userData.oz || 0, c = { x0: x - w / 2 + ox, x1: x + w / 2 + ox, z0: z - d / 2 + oz, z1: z + d / 2 + oz, y0: y - h / 2, y1: y + h / 2, f: fl === undefined ? 0 : fl, off: false, tag }; OW.colliders.push(c); (g.userData.cols = g.userData.cols || []).push(c); m.userData.col = c; } return m; }
function owCyl(g, rt, rb, h, x, y, z, mat, seg) { return owMesh(new THREE.CylinderGeometry(rt, rb, h, seg || 12), mat, x, y, z, g); }
function owBuildingBox(g, w, h, d, x, y0, z, mi, fl) { const M = owMats(), m = owMesh(owUV(new THREE.BoxGeometry(w, h, d), w, h, d), M.bld[mi % 6], x, y0 + h / 2, z, g); const ox = g.userData.ox || 0, oz = g.userData.oz || 0, c = { x0: x - w / 2 + ox, x1: x + w / 2 + ox, z0: z - d / 2 + oz, z1: z + d / 2 + oz, y0, y1: y0 + h, f: fl || 0, off: false }; OW.colliders.push(c); (g.userData.cols = g.userData.cols || []).push(c); return m; }
function owLabelTex(txt, w, h, bg, fg, font) { return owCanvas(w, h, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = fg; g.font = font || ('800 ' + (H * 0.62 | 0) + 'px sans-serif'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, W / 2, H / 2 + 2); }); }
function owSign(g, txt, w, h, x, y, z, ry, bg, fg) { const t = owLabelTex(txt, 256, Math.round(256 * h / w), bg || '#111', fg || '#fff'); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t })); m.position.set(x, y, z); m.rotation.y = ry || 0; g.add(m); return m; }
function owInter(o) { OW.inter.push(o); if (OW.curOwner) OW.curOwner.list.push(o); return o; }
function owFreeGroup(g) { g.traverse(o => { if (o.isMesh && o.userData && !o.userData.shared) { if (o.geometry && !o.userData.keepGeo) o.geometry.dispose(); } }); }

// ---- Chunks ---------------------------------------------------------------------------------------------------------------
function owGeoGet(lod) { const pool = OW.geoPool[lod]; if (pool.length) return pool.pop(); const segs = lod === 0 ? 24 : 12, n = segs + 1, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * n * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * n * 3), 3)); const idx = []; for (let j = 0; j < segs; j++) for (let i = 0; i < segs; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; idx.push(a, c, b, b, c, d); } g.setIndex(idx); g.userData.segs = segs; return g; }
function owTerrainColor(x, z, h, F, out) {
  const nz = owSn(x / 18, z / 18, 11), nn = 0.9 + nz * 0.2, m = owMtn(x, z); let r, g, b;
  if (F > 0.55 && !owAreaAt(x, z, 0) || F > 0.9) { const c = 0.17 + nz * 0.05; r = c; g = c; b = c + 0.015; }
  else if (h < 0.5) { r = 0.78; g = 0.72; b = 0.52; if (h < -1) { r *= 0.6; g *= 0.7; b *= 0.75; } }
  else if (h > 95 && m > 0.3) { r = g = b = 0.93; }
  else if (h > 55 && m > 0.2) { const t = owSm(55, 95, h); r = owLerp(0.42, 0.9, t); g = owLerp(0.42, 0.9, t); b = owLerp(0.44, 0.92, t); }
  else if (m > 0.25 && owSn(x / 60, z / 60, 12) > 0.55) { r = 0.4; g = 0.38; b = 0.36; }
  else { const t = owSn(x / 120, z / 120, 13); r = owLerp(0.3, 0.5, t); g = owLerp(0.5, 0.66, t); b = owLerp(0.22, 0.3, t); }
  out[0] = r * nn; out[1] = g * nn; out[2] = b * nn;
}
function owFillTerrain(ch, lod) {
  const geo = ch.mesh.geometry, segs = geo.userData.segs, n = segs + 1, step = OW.CH / segs, P = geo.attributes.position.array, C = geo.attributes.color.array, col = [0, 0, 0], x0 = ch.cx * OW.CH, z0 = ch.cz * OW.CH;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const wx = x0 + i * step, wz = z0 + j * step, h = owH(wx, wz), k = (j * n + i) * 3; P[k] = i * step; P[k + 1] = h; P[k + 2] = j * step; owTerrainColor(wx, wz, h, owFlat(wx, wz), col); C[k] = col[0]; C[k + 1] = col[1]; C[k + 2] = col[2]; }
  geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere(); geo.computeBoundingBox();
}
function owRoadStrips(ch, M) {
  const x0 = ch.cx * OW.CH, z0 = ch.cz * OW.CH, lines = []; const x1 = x0 + OW.CH, z1 = z0 + OW.CH;
  const add = (step, hw, xs, ys) => { for (let a = Math.ceil((x0 - hw) / step); a <= Math.floor((x1 + hw) / step); a++) lines.push({ ax: 0, c: a * step, hw, off: ys }); for (let a = Math.ceil((z0 - hw) / step); a <= Math.floor((z1 + hw) / step); a++) lines.push({ ax: 1, c: a * step, hw, off: xs }); };
  add(400, 7, 0.085, 0.07);
  if (Math.abs(x0 + 80) < 520 && Math.abs(z0 + 80) < 520) { const minor = []; for (let a = Math.ceil((x0 - 5) / 100); a <= Math.floor((x1 + 5) / 100); a++) if (a % 4 !== 0 && Math.abs(a * 100) < 500) lines.push({ ax: 0, c: a * 100, hw: 4.5, off: 0.075 }); for (let a = Math.ceil((z0 - 5) / 100); a <= Math.floor((z1 + 5) / 100); a++) if (a % 4 !== 0 && Math.abs(a * 100) < 500) lines.push({ ax: 1, c: a * 100, hw: 4.5, off: 0.08 }); }
  if (!lines.length) return null;
  const pos = [], uv = [], idx = []; let vi = 0;
  for (const L of lines) {
    const a0 = L.ax === 0 ? z0 : x0, a1 = a0 + OW.CH, seg = 10; let prev = false;
    for (let a = a0; a <= a1 + 0.01; a += seg) {
      const cx = L.ax === 0 ? L.c : a, cz = L.ax === 0 ? a : L.c; if (owAreaAt(cx, cz, 2)) { prev = false; continue; }
      const nx = L.ax === 0 ? 1 : 0, nz = L.ax === 0 ? 0 : 1, ax = cx - nx * L.hw, az = cz - nz * L.hw, bx = cx + nx * L.hw, bz = cz + nz * L.hw, y = Math.max(owBase(cx, cz), 1.6) + L.off;
      pos.push(ax - x0, y, az - z0, bx - x0, y, bz - z0); uv.push(0, a / 8, 1, a / 8); if (prev) { idx.push(vi - 2, vi - 1, vi, vi - 1, vi + 1, vi); } vi += 2; prev = true;
    }
  }
  if (!idx.length) return null;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, M.road); m.position.set(x0, 0, z0); m.receiveShadow = true; return m;
}
function owMergeBuildings(list, mat) { // list of BoxGeometry in Welt-Chunk-Koordinaten
  if (!list.length) return null; return new THREE.Mesh(mergeGeoms(list), mat);
}
const OW_RESERVED = new Set(['0,0', '-3,2', '2,2', '2,-3']);
function owBuildCity(ch, g, rnd, M, lodNear) {
  const x0 = ch.cx * OW.CH, z0 = ch.cz * OW.CH, byMat = [[], [], [], [], [], []], cols = [];
  for (let bx = Math.floor((x0 - 50) / 100); bx <= Math.floor((x0 + OW.CH) / 100); bx++) for (let bz = Math.floor((z0 - 50) / 100); bz <= Math.floor((z0 + OW.CH) / 100); bz++) {
    const cx = bx * 100 + 50, cz = bz * 100 + 50; if (cx < x0 || cx >= x0 + OW.CH || cz < z0 || cz >= z0 + OW.CH) continue; if (Math.abs(cx) > 450 || Math.abs(cz) > 450 || OW_RESERVED.has(bx + ',' + bz)) continue;
    const r = Math.hypot(cx, cz), br = owRng(bx * 7919 + bz * 104729 + 3), lots = 1 + (br() * 3 | 0), cells = lots === 1 ? [[0, 0, 76, 76]] : lots === 2 ? [[-19, 0, 36, 76], [19, 0, 36, 76]] : [[-19, -19, 36, 36], [19, -19, 36, 36], [0, 19, 76, 36]];
    for (const c of cells) {
      const w = c[2] - 4, d = c[3] - 4, hmax = 14 + 95 * Math.pow(Math.max(0, 1 - r / 560), 1.8) * (0.4 + br() * 0.8), h = Math.round(Math.max(10, hmax / 3.5) * 3.5), mi = br() * 6 | 0, X = cx + c[0], Z = cz + c[1], y0 = owH(X, Z);
      const geo = owUV(new THREE.BoxGeometry(w, h, d), w, h, d); geo.translate(X - x0, y0 + h / 2 - 0.3, Z - z0); byMat[mi].push(geo);
      cols.push({ x0: X - w / 2, x1: X + w / 2, z0: Z - d / 2, z1: Z + d / 2, y0: y0, y1: y0 + h, f: 0, off: false });
      if (h > 40 && br() > 0.5) { const ant = new THREE.BoxGeometry(1, 12, 1); ant.translate(X - x0, y0 + h + 6, Z - z0); byMat[4].push(ant); }
    }
  }
  byMat.forEach((list, i) => { if (list.length) { const m = owMergeBuildings(list, M.bld[i]); m.position.set(x0, 0, z0); m.castShadow = true; m.receiveShadow = true; g.add(m); } });
  ch.cols = cols; cols.forEach(c => OW.colliders.push(c));
  // Straßenlaternen (instanziert)
  const poles = [], step = 50; for (let a = Math.ceil((x0) / 100); a <= Math.floor((x0 + OW.CH) / 100); a++) for (let t = z0; t < z0 + OW.CH; t += step) if (Math.abs(a * 100) <= 500 && Math.abs(t) <= 500 && !owAreaAt(a * 100, t, 0)) poles.push([a * 100 + 6.5, t + 12]);
  for (let a = Math.ceil((z0) / 100); a <= Math.floor((z0 + OW.CH) / 100); a++) for (let t = x0; t < x0 + OW.CH; t += step) if (Math.abs(a * 100) <= 500 && Math.abs(t) <= 500 && !owAreaAt(t, a * 100, 0)) poles.push([t + 12, a * 100 - 6.5]);
  if (poles.length) { const pm = new THREE.InstancedMesh(OW.poleGeo || (OW.poleGeo = new THREE.CylinderGeometry(0.12, 0.16, 8, 6)), M.pole, poles.length), lm = new THREE.InstancedMesh(OW.lampGeo || (OW.lampGeo = new THREE.SphereGeometry(0.5, 8, 6)), M.lamp, poles.length), mt = new THREE.Matrix4(); poles.forEach((p, i) => { const y = Math.max(owBase(p[0], p[1]), 1.6); mt.makeTranslation(p[0], y + 4, p[1]); pm.setMatrixAt(i, mt); mt.makeTranslation(p[0], y + 8.2, p[1]); lm.setMatrixAt(i, mt); }); pm.frustumCulled = lm.frustumCulled = false; g.add(pm); g.add(lm); }
}
function owBuildNature(ch, g, rnd, M, quality) {
  const x0 = ch.cx * OW.CH, z0 = ch.cz * OW.CH, cx = x0 + OW.CH / 2, cz = z0 + OW.CH / 2, F = owFlat(cx, cz), m = owMtn(cx, cz), forest = owSn(cx / 420 + 11, cz / 420, 3);
  if (F > 0.5) return;
  const want = Math.round((forest > 0.5 ? 70 : forest > 0.4 ? 22 : 5) * (m > 0.5 ? 0.6 : 1) * quality), tr = [];
  for (let i = 0; i < want; i++) { const x = x0 + rnd() * OW.CH, z = z0 + rnd() * OW.CH, h = owH(x, z); if (h < 2 || h > 70 || owRoadEdge(x, z) < 9 || owFlat(x, z) > 0.4 || owAreaAt(x, z, 30)) continue; tr.push([x, z, h, 0.8 + rnd() * 0.9, rnd() * 6.28]); }
  if (tr.length) {
    OW.trunkGeo = OW.trunkGeo || new THREE.CylinderGeometry(0.25, 0.4, 3, 6).translate(0, 1.5, 0); OW.crownGeo = OW.crownGeo || mergeGeoms([new THREE.ConeGeometry(2.6, 5, 7).translate(0, 5, 0), new THREE.ConeGeometry(1.9, 4, 7).translate(0, 8, 0)]);
    const tm = new THREE.InstancedMesh(OW.trunkGeo, M.trunk, tr.length), cm = new THREE.InstancedMesh(OW.crownGeo, m > 0.4 ? M.crown : M.crown2, tr.length), mt = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    tr.forEach((t, i) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), t[4]); s.set(t[3], t[3], t[3]); p.set(t[0], t[2], t[1]); mt.compose(p, q, s); tm.setMatrixAt(i, mt); cm.setMatrixAt(i, mt); (ch.circ = ch.circ || []).push({ x: t[0], z: t[1], r: 0.5 * t[3] }); });
    tm.castShadow = cm.castShadow = true; g.add(tm); g.add(cm); ch.trees = [tm, cm]; (ch.circ || []).forEach(c => OW.circles.push(c));
  }
  if (m > 0.3) { const nr = Math.round(10 * quality), rk = []; for (let i = 0; i < nr; i++) { const x = x0 + rnd() * OW.CH, z = z0 + rnd() * OW.CH; if (owRoadEdge(x, z) < 12) continue; rk.push([x, owH(x, z), z, 1 + rnd() * 3.5]); } if (rk.length) { OW.rockGeo = OW.rockGeo || new THREE.IcosahedronGeometry(1, 0); const im = new THREE.InstancedMesh(OW.rockGeo, M.rock, rk.length), mt = new THREE.Matrix4(); rk.forEach((r, i) => { mt.makeScale(r[3], r[3] * 0.7, r[3]); mt.setPosition(r[0], r[1] + r[3] * 0.2, r[2]); im.setMatrixAt(i, mt); }); im.castShadow = true; g.add(im); } }
  // vereinzelte Häuser im Umland
  if (F < 0.2 && m < 0.3 && forest < 0.5 && rnd() < 0.35) { const x = x0 + 30 + rnd() * 100, z = z0 + 30 + rnd() * 100, h = owH(x, z); if (h > 2 && owRoadEdge(x, z) > 25 && !owAreaAt(x, z, 20)) { const w = 9 + rnd() * 6, d = 8 + rnd() * 5, hh = 6, hg = new THREE.Group(); hg.position.set(x, h, z); owMesh(new THREE.BoxGeometry(w, hh, d), M.col('#d8cfc0'), 0, hh / 2, 0, hg); const roof = owMesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 3.2, 4), M.col('#8a3b2b'), 0, hh + 1.6, 0, hg); roof.rotation.y = Math.PI / 4; g.add(hg); const c = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0: h, y1: h + hh, f: 0, off: false }; OW.colliders.push(c); (ch.cols = ch.cols || []).push(c); } }
}
function owBuildCoins(ch, g, M) {
  const x0 = ch.cx * OW.CH, z0 = ch.cz * OW.CH, r = owRng(ch.cx * 31337 + ch.cz * 7777 + 5); if (r() > 0.55) return;
  let x, z; if (r() < 0.5) { const xl = Math.round((x0 + 80) / 400) * 400; x = xl + (r() < 0.5 ? -3 : 3); z = z0 + 10 + r() * 140; if (xl < x0 - 7 || xl > x0 + OW.CH + 7) return; } else { const zl = Math.round((z0 + 80) / 400) * 400; z = zl + (r() < 0.5 ? -3 : 3); x = x0 + 10 + r() * 140; if (zl < z0 - 7 || zl > z0 + OW.CH + 7) return; }
  if (owAreaAt(x, z, 10)) return; const id = ch.cx + ',' + ch.cz; if (OW.save && OW.save.col && OW.save.col[id]) return;
  const m = new THREE.Mesh(OW.coinGeo || (OW.coinGeo = new THREE.TorusGeometry(1.2, 0.35, 8, 18)), M.coin); m.position.set(x, owH(x, z) + 1.6, z); g.add(m); ch.coin = { id, mesh: m, x, z };
}
function owChunkLod(ring) { return ring <= 1 ? 0 : 1; }
function owMakeChunk(cx, cz) {
  const M = owMats(), key = cx + ',' + cz, g = new THREE.Group(), ch = { cx, cz, key, g, lod: -1, ring: 99 }; g.position.set(0, 0, 0);
  const lod = owChunkLod(ch.ring = Math.max(Math.abs(cx - OW.pcx), Math.abs(cz - OW.pcz))); ch.lod = lod;
  ch.mesh = new THREE.Mesh(owGeoGet(lod), M.terrain); ch.mesh.position.set(cx * OW.CH, 0, cz * OW.CH); ch.mesh.receiveShadow = true; g.add(ch.mesh); owFillTerrain(ch, lod);
  const rd = owRoadStrips(ch, M); if (rd) { g.add(rd); ch.road = rd; }
  const rnd = owRng(cx * 92821 + cz * 68917 + 17), cmx = cx * OW.CH + 80, cmz = cz * OW.CH + 80;
  ch.detail = new THREE.Group(); g.add(ch.detail);
  if (Math.abs(cmx) < 560 && Math.abs(cmz) < 560) owBuildCity(ch, ch.detail, rnd, M, true); else owBuildNature(ch, ch.detail, rnd, M, OW.cfg.tree);
  owBuildCoins(ch, ch.detail, M);
  ch.detail.visible = ch.ring <= OW.cfg.detailRing; OW.S.add(g); OW.chunks.set(key, ch); return ch;
}
function owFreeChunk(ch) {
  OW.S.remove(ch.g); OW.geoPool[ch.lod].push(ch.mesh.geometry); ch.mesh.geometry = null;
  ch.g.traverse(o => { if (o.isMesh || o.isInstancedMesh) { if (o !== ch.mesh && o.geometry && o.geometry !== OW.trunkGeo && o.geometry !== OW.crownGeo && o.geometry !== OW.rockGeo && o.geometry !== OW.poleGeo && o.geometry !== OW.lampGeo && o.geometry !== OW.coinGeo) o.geometry.dispose(); if (o.dispose && o.isInstancedMesh) o.dispose(); } });
  if (ch.cols) ch.cols.forEach(c => { const i = OW.colliders.indexOf(c); if (i >= 0) OW.colliders.splice(i, 1); });
  if (ch.circ) ch.circ.forEach(c => { const i = OW.circles.indexOf(c); if (i >= 0) OW.circles.splice(i, 1); });
  OW.chunks.delete(ch.key);
}
// Streaming: lädt/entlädt Chunks rund um den Spieler (max. 1 neuer Chunk pro Frame)
function owStream(px, pz, force) {
  const cx = Math.floor(px / OW.CH), cz = Math.floor(pz / OW.CH), R = OW.cfg.ring; OW.pcx = cx; OW.pcz = cz;
  const need = []; for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) { if (dx * dx + dz * dz > (R + 0.5) * (R + 0.5)) continue; need.push([cx + dx, cz + dz, Math.max(Math.abs(dx), Math.abs(dz))]); }
  need.sort((a, b) => a[2] - b[2] || ((a[0] - cx) ** 2 + (a[1] - cz) ** 2) - ((b[0] - cx) ** 2 + (b[1] - cz) ** 2));
  OW.queue = need.filter(n => !OW.chunks.has(n[0] + ',' + n[1]));
  if (force) { OW.queue.forEach(n => owMakeChunk(n[0], n[1])); OW.queue = []; }
  for (const ch of [...OW.chunks.values()]) { const ring = Math.max(Math.abs(ch.cx - cx), Math.abs(ch.cz - cz)); if (ring > R + 1) { owFreeChunk(ch); continue; } ch.ring = ring; const lod = owChunkLod(ring); if (lod !== ch.lod) { OW.geoPool[ch.lod].push(ch.mesh.geometry); ch.mesh.geometry = owGeoGet(lod); ch.lod = lod; owFillTerrain(ch, lod); } ch.detail.visible = ring <= OW.cfg.detailRing; }
}
function owStreamStep() { const n = OW.queue.shift(); if (n && !OW.chunks.has(n[0] + ',' + n[1])) owMakeChunk(n[0], n[1]); }
