// ---- Showroom / Garage 3D + 2D-Painter (Update 4.0) -------------------------------------------------------
// Alles prozedural.  Abhängigkeiten (globale Skript-Scope): design.js (*Norm, FIN, H_AREAS ...), scene.js (makeCarModel, canvasTex, envCube, paintFinishOver, ...), TEAMS (data.js).
//
// HELM-UV-KARTE (Helmtextur 1024x512, u = x/1024 läuft um den Helm, v = y/512 von oben nach unten):
//   u = 0 / 1 : Hinterseite (Naht)   u = 0.25 : rechte Seite   u = 0.5 : Vorderseite/Kinn   u = 0.75 : linke Seite
//   v = 0 : Scheitelpol (Oberseite)  v = 0.5 : Äquator          v = 1 : Nackenöffnung
//   Bereiche:  top   = u 0..1       , v 0..0.28   (Kalotte)
//              right = u 0.125..0.375, v 0.28..1
//              front = u 0.375..0.625, v 0.28..1   (Visier sitzt bei v 0.33..0.56, darunter Kinnbügel)
//              left  = u 0.625..0.875, v 0.28..1
//              back  = u 0.875..1.125 (läuft über die Naht), v 0.28..1
//   Der 3D-Helm blickt nach +x; Seiten-Vorderansicht (helmetThumb2D) blickt nach rechts und zeigt die rechte Seite.
const SR_VER = 1;
const srClamp = (v, a, b) => Math.max(a, Math.min(b, v));
function srLum(hex) { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; }
function srMix(a, b, k) { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16); const m = (s) => Math.round(((A >> s) & 255) * (1 - k) + ((B >> s) & 255) * k); return '#' + ((1 << 24) | (m(16) << 16) | (m(8) << 8) | m(0)).toString(16).slice(1); }
const srShade = (hex, k) => k >= 0 ? srMix(hex, '#ffffff', k) : srMix(hex, '#000000', -k);
function srHash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function srHashCol(str, l) { const h = srHash(str) % 360; const c = new THREE.Color().setHSL(h / 360, 0.6, l || 0.45); return '#' + c.getHexString(); }
function srCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
function srRR(g, x, y, w, h, r, keep) { if (!keep) g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r); g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath(); }
function srStar(g, x, y, r, rot) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = rot + i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); }
function srTeamOf(t) { if (!t) return (typeof TEAMS !== 'undefined' && TEAMS[0]) || { id: 'x', name: 'Team', short: 'Team', color: '#e8002d', accent: '#ffffff', drivers: [{ num: 1, first: 'A', last: 'Driver', tla: 'DRV' }] }; if (typeof t === 'string') return TEAMS.find(x => x.id === t) || TEAMS[0]; return t; }

// ---- Helm-Muster in einer Box (x,y,w,h); Clip setzt der Aufrufer ----------------------------------------------
function srPat(g, pat, x, y, w, h, acc, c) {
  const s = Math.min(w, h), cx = x + w / 2, cy = y + h / 2;
  g.fillStyle = acc;
  if (pat === 'stripe') g.fillRect(x, y + h * 0.42, w, h * 0.16);
  else if (pat === 'dual') { g.fillRect(x, y + h * 0.3, w, h * 0.07); g.fillRect(x, y + h * 0.63, w, h * 0.07); }
  else if (pat === 'bolt') { const P = [[0.2, 0.08], [0.62, 0.08], [0.44, 0.44], [0.78, 0.44], [0.26, 0.95], [0.42, 0.56], [0.14, 0.56]]; g.beginPath(); P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](cx + (p[0] - 0.5) * s * 0.95, cy + (p[1] - 0.5) * s * 0.95)); g.closePath(); g.fill(); }
  else if (pat === 'flames') { const n = Math.max(3, Math.round(w / h * 3.2)), tw = w / n; for (let i = 0; i < n; i++) { const x0 = x + i * tw, hh = h * (0.5 + 0.18 * ((i * 7) % 3)); g.beginPath(); g.moveTo(x0, y + h); g.bezierCurveTo(x0 + tw * 0.1, y + h - hh * 0.5, x0 + tw * 0.7, y + h - hh * 0.55, x0 + tw * 0.45, y + h - hh); g.bezierCurveTo(x0 + tw * 0.9, y + h - hh * 0.5, x0 + tw * 0.95, y + h - hh * 0.2, x0 + tw, y + h); g.closePath(); g.fill(); } g.fillStyle = srShade(acc, 0.5); g.globalAlpha = 0.55; for (let i = 0; i < n; i++) { const x0 = x + i * tw; g.beginPath(); g.moveTo(x0 + tw * 0.15, y + h); g.quadraticCurveTo(x0 + tw * 0.3, y + h - h * 0.3, x0 + tw * 0.45, y + h - h * 0.5); g.quadraticCurveTo(x0 + tw * 0.7, y + h - h * 0.25, x0 + tw * 0.85, y + h); g.fill(); } g.globalAlpha = 1; }
  else if (pat === 'stars') { const P = [[0.2, 0.25, 0.1], [0.55, 0.2, 0.07], [0.8, 0.4, 0.11], [0.35, 0.55, 0.08], [0.65, 0.72, 0.1], [0.18, 0.82, 0.07], [0.9, 0.85, 0.06]]; P.forEach((p, i) => { srStar(g, x + p[0] * w, y + p[1] * h, p[2] * s * 1.3, i); g.fill(); }); }
  else if (pat === 'diag') { const st = Math.max(10, s * 0.22); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); for (let k = -h; k < w + h; k += st * 2) { g.beginPath(); g.moveTo(x + k, y + h); g.lineTo(x + k + st, y + h); g.lineTo(x + k + st + h, y); g.lineTo(x + k + h, y); g.fill(); } g.restore(); }
  else if (pat === 'checker') { const q = Math.max(6, h * 0.1), rows = 3; for (let j = 0; j < rows; j++) for (let i = 0; i < Math.ceil(w / q); i++) { if ((i + j) % 2) continue; g.fillRect(x + i * q, y + h * 0.4 + j * q, q, q); } }
  else if (pat === 'wave') { g.beginPath(); const th = h * 0.1, amp = h * 0.1, k = Math.max(2, w / (h * 1.2)) * Math.PI * 2; for (let i = 0; i <= 24; i++) { const px = x + w * i / 24; g[i ? 'lineTo' : 'moveTo'](px, cy - th + Math.sin(i / 24 * k) * amp); } for (let i = 24; i >= 0; i--) { const px = x + w * i / 24; g.lineTo(px, cy + th + Math.sin(i / 24 * k) * amp); } g.closePath(); g.fill(); }
  else if (pat === 'chevron') { const n = Math.max(2, Math.round(w / h * 2)), tw = w / n, th = h * 0.14; for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const x0 = x + i * tw, y0 = y + h * (0.22 + k * 0.28); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + tw / 2, y0 + h * 0.2); g.lineTo(x0 + tw, y0); g.lineTo(x0 + tw, y0 + th); g.lineTo(x0 + tw / 2, y0 + h * 0.2 + th); g.lineTo(x0, y0 + th); g.closePath(); g.fill(); } }
}
const SR_WRAP_BACK = true;
// Helm-Bemalung auf (0,0,W,H) bzw. in übergebenen Boxen.  boxes: {area:[x,y,w,h, wrapW?]}; wrapW = Texturbreite, dann wird die Box zusätzlich um -wrapW versetzt gemalt.
function srPaintHelmet(g, H, boxes, W, Hh, withDecals) {
  if (H.grad) { const gr = g.createLinearGradient(0, 0, 0, Hh); gr.addColorStop(0, H.base); gr.addColorStop(1, H.grad); g.fillStyle = gr; } else g.fillStyle = H.base;
  g.fillRect(0, 0, W, Hh);
  for (const a of H_AREAS) {
    const b = boxes[a]; if (!b) continue; const ov = H.areas[a];
    const offs = b[4] ? [0, -b[4]] : [0];
    for (const o of offs) {
      g.save(); g.translate(o, 0); g.beginPath(); g.rect(b[0], b[1], b[2], b[3]); g.clip();
      if (ov && (ov.c || ov.c2)) { const c1 = ov.c || H.base; if (ov.c2) { const gr = g.createLinearGradient(0, b[1], 0, b[1] + b[3]); gr.addColorStop(0, c1); gr.addColorStop(1, ov.c2); g.fillStyle = gr; } else g.fillStyle = c1; g.fillRect(b[0] - 1, b[1] - 1, b[2] + 2, b[3] + 2); }
      const pat = ov && ov.pat ? ov.pat : H.pat; if (pat !== 'none') srPat(g, pat, b[0], b[1], b[2], b[3], ov && ov.acc ? ov.acc : H.acc, ov && ov.c ? ov.c : H.base);
      g.restore();
    }
  }
}
function srDecal(g, txt, x, y, size, col, font) { g.save(); g.font = (font || 'italic 900 ') + size + 'px Impact, "Arial Black", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = Math.max(2, size * 0.14); g.strokeStyle = srLum(col) > 0.5 ? 'rgba(0,0,0,.55)' : 'rgba(255,255,255,.45)'; g.strokeText(txt, x, y); g.fillStyle = col; g.fillText(txt, x, y); g.restore(); }
function srSticker(g, id, x, y, sc) {
  const txt = String(id).split(/[\s_\-.:]+/).filter(Boolean).pop() || String(id); const T = txt.toUpperCase().slice(0, 9);
  g.save(); g.translate(x, y); g.scale(sc, sc); g.font = '800 22px "Arial Black", Arial, sans-serif'; const w = Math.max(60, g.measureText(T).width + 22), col = srHashCol(id, 0.42);
  srRR(g, -w / 2, -17, w, 34, 8); g.fillStyle = col; g.fill(); g.lineWidth = 3; g.strokeStyle = '#ffffffcc'; g.stroke();
  g.fillStyle = srLum(col) > 0.6 ? '#101010' : '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(T, 0, 1.5); g.restore();
}
function helmetAreaRegions() {
  return [
    { id: 'top', u0: 0, u1: 1, v0: 0, v1: 0.28, normal: [0, 1, 0] },
    { id: 'right', u0: 0.125, u1: 0.375, v0: 0.28, v1: 1, normal: [0, 0, 1] },
    { id: 'front', u0: 0.375, u1: 0.625, v0: 0.28, v1: 1, normal: [1, 0, 0] },
    { id: 'left', u0: 0.625, u1: 0.875, v0: 0.28, v1: 1, normal: [0, 0, -1] },
    { id: 'back', u0: 0.875, u1: 1.125, v0: 0.28, v1: 1, normal: [-1, 0, 0] },
  ];
}
function srAreaAt(u, v) { u = ((u % 1) + 1) % 1; if (v < 0.28) return 'top'; if (u >= 0.125 && u < 0.375) return 'right'; if (u >= 0.375 && u < 0.625) return 'front'; if (u >= 0.625 && u < 0.875) return 'left'; return 'back'; }
// ---- Helmtextur (gecacht) ----------------------------------------------------------------------------------
const _helmTex = new Map();
function helmetTexture(spec, size) {
  const H = helmNorm(spec); size = size || 1024; const key = size + JSON.stringify(H);
  let t = _helmTex.get(key); if (t) { _helmTex.delete(key); _helmTex.set(key, t); return t; }
  const k = size / 1024, c = srCanvas(size, size / 2), g = c.getContext('2d'); g.scale(k, k);
  const W = 1024, Hh = 512, top = 0.28 * Hh, sw = W / 4;
  srPaintHelmet(g, H, { top: [0, 0, W, top], right: [sw / 2, top, sw, Hh - top], front: [sw * 1.5, top, sw, Hh - top], left: [sw * 2.5, top, sw, Hh - top], back: [sw * 3.5, top, sw, Hh - top, W] }, W, Hh);
  // Nackenverlauf / Kantenschatten für Tiefe
  const sh = g.createLinearGradient(0, Hh * 0.8, 0, Hh); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = sh; g.fillRect(0, Hh * 0.8, W, Hh * 0.2);
  // Dekor: Nummer (Seiten), Name (Rückseite), Sponsoren
  if (H.num) { srDecal(g, H.num, W * 0.25, Hh * 0.66, 78, H.numCol); srDecal(g, H.num, W * 0.75, Hh * 0.66, 78, H.numCol); }
  if (H.name) { for (const ox of [0, W]) srDecal(g, H.name, ox, Hh * 0.6, H.name.length > 6 ? 40 : 52, H.nameCol, '800 '); }
  const slots = [[[0.185, 0.78], [0.815, 0.78]], [[0.5, 0.84]], [[0.25, 0.14], [0.75, 0.14]], [[0.0, 0.8], [1.0, 0.8]]];
  H.spon.forEach((id, i) => { (slots[i] || []).forEach(p => srSticker(g, id, p[0] * W, p[1] * Hh, 0.95)); });
  paintFinishOver(g, H.fin === 'carbon' || H.fin === 'holo' || H.fin === 'gold' || H.fin === 'pearl' ? H.fin : 'none', 0, 0, W, Hh);
  t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.wrapS = THREE.RepeatWrapping; t.userData = { shared: true };
  _helmTex.set(key, t); if (_helmTex.size > 24) { const k0 = _helmTex.keys().next().value; _helmTex.get(k0).dispose(); _helmTex.delete(k0); }
  return t;
}
// ---- 2D-Helm-Thumbnail (Seitenansicht nach rechts) ---------------------------------------------------------
function helmetThumb2D(spec, size) {
  const H = helmNorm(spec), s = size || 96, c = srCanvas(s, s), g = c.getContext('2d');
  const sh = () => { g.beginPath(); g.moveTo(0.13 * s, 0.6 * s); g.bezierCurveTo(0.09 * s, 0.28 * s, 0.3 * s, 0.08 * s, 0.53 * s, 0.08 * s); g.bezierCurveTo(0.76 * s, 0.08 * s, 0.92 * s, 0.28 * s, 0.93 * s, 0.52 * s); g.lineTo(0.95 * s, 0.7 * s); g.bezierCurveTo(0.95 * s, 0.82 * s, 0.9 * s, 0.88 * s, 0.8 * s, 0.88 * s); g.lineTo(0.3 * s, 0.88 * s); g.bezierCurveTo(0.2 * s, 0.86 * s, 0.14 * s, 0.76 * s, 0.13 * s, 0.6 * s); g.closePath(); };
  g.save(); sh(); g.clip();
  srPaintHelmet(g, H, { top: [0, 0, s, 0.3 * s], back: [0, 0.3 * s, 0.24 * s, 0.7 * s], right: [0.24 * s, 0.3 * s, 0.4 * s, 0.7 * s], front: [0.64 * s, 0.3 * s, 0.4 * s, 0.7 * s] }, s, s);
  if (H.num) srDecal(g, H.num, 0.42 * s, 0.72 * s, s * 0.17, H.numCol);
  H.spon.slice(0, 2).forEach((id, i) => srSticker(g, id, (i ? 0.77 : 0.24) * s, (i ? 0.8 : 0.78) * s, s / 230));
  paintFinishOver(g, H.fin, 0, 0, s, s);
  const vg = g.createRadialGradient(0.45 * s, 0.3 * s, s * 0.1, 0.5 * s, 0.5 * s, s * 0.62); vg.addColorStop(0, 'rgba(255,255,255,.22)'); vg.addColorStop(0.55, 'rgba(255,255,255,0)'); vg.addColorStop(1, 'rgba(0,0,0,.4)'); g.fillStyle = vg; g.fillRect(0, 0, s, s);
  if (H.vents) { g.fillStyle = H.ventCol; g.fillRect(0.42 * s, 0.05 * s, 0.14 * s, 0.06 * s); g.fillRect(0.86 * s, 0.7 * s, 0.07 * s, 0.05 * s); }
  g.restore();
  g.beginPath(); g.moveTo(0.56 * s, 0.36 * s); g.lineTo(0.9 * s, 0.35 * s); g.bezierCurveTo(0.94 * s, 0.43 * s, 0.94 * s, 0.53 * s, 0.9 * s, 0.6 * s); g.lineTo(0.6 * s, 0.6 * s); g.bezierCurveTo(0.53 * s, 0.53 * s, 0.53 * s, 0.43 * s, 0.56 * s, 0.36 * s); g.closePath();
  const vgr = g.createLinearGradient(0.55 * s, 0.35 * s, 0.9 * s, 0.6 * s);
  if (H.visorFin === 'iri') { ['#7a5cff', '#2fd0ff', '#5cff9a', '#ff9a5c'].forEach((q, i) => vgr.addColorStop(i / 3, q)); } else if (H.visorFin === 'mirror') { vgr.addColorStop(0, srShade(H.visor, 0.55)); vgr.addColorStop(0.5, H.visor); vgr.addColorStop(1, srShade(H.visor, 0.35)); } else { vgr.addColorStop(0, srShade(H.visor, 0.25)); vgr.addColorStop(1, H.visor); }
  g.fillStyle = vgr; g.fill(); g.lineWidth = Math.max(1, s * 0.02); g.strokeStyle = '#9aa0ab'; g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = Math.max(1, s * 0.015); g.beginPath(); g.moveTo(0.6 * s, 0.4 * s); g.lineTo(0.78 * s, 0.39 * s); g.stroke();
  sh(); g.lineWidth = Math.max(1, s * 0.022); g.strokeStyle = 'rgba(0,0,0,.65)'; g.stroke();
  return c;
}
// ---- 3D-Helm ---------------------------------------------------------------------------------------------
const SR_HFIN = {
  gloss: { r: 0.18, m: 0.08, cc: 1, ccr: 0.04, ei: 0.9 }, matte: { r: 0.85, m: 0, cc: 0, ccr: 0.5, ei: 0.25 }, metal: { r: 0.3, m: 0.85, cc: 0.3, ccr: 0.2, ei: 1 },
  chrome: { r: 0.05, m: 1, cc: 0, ccr: 0, ei: 1.4 }, carbon: { r: 0.3, m: 0.25, cc: 1, ccr: 0.08, ei: 0.8 }, holo: { r: 0.18, m: 0.55, cc: 1, ccr: 0.05, ei: 1.1 },
  pearl: { r: 0.3, m: 0.3, cc: 1, ccr: 0.06, ei: 1 }, gold: { r: 0.2, m: 1, cc: 0, ccr: 0, ei: 1.2 },
};
function srHelmPoint(x, y, z, ears) {
  let px = x * 1.14, py = y, pz = z * 0.9;
  const f = Math.max(0, x) * Math.max(0, -y * 1.35 - 0.12); px += 0.17 * f; py -= 0.05 * f; pz *= 1 + 0.04 * f;           // Kinnbügel
  const b = Math.max(0, -x - 0.5) / 0.5 * Math.max(0, 1 - Math.abs(y - 0.1) / 0.5); px -= 0.05 * b; py += 0.02 * b;       // Heck-Lippe
  if (y > 0.35) { const k = Math.max(0, (y - 0.35)) * Math.max(0, x + 0.2); py += 0.05 * k; }                              // leichter Kamm
  if (ears) { const e = Math.exp(-((x + 0.04) * (x + 0.04) / 0.05 + (y + 0.1) * (y + 0.1) / 0.03)); pz -= Math.sign(z) * 0.075 * e * (Math.abs(z) > 0.5 ? 1 : 0); }
  if (py < -0.8) py = -0.8 + (py + 0.8) * 0.05;
  return [px, py, pz];
}
function srHelmGeo(rad, ws, hs, phiS, phiL, thS, thL, ears) {
  const geo = new THREE.SphereGeometry(1, ws, hs, phiS, phiL, thS, thL), P = geo.attributes.position;
  for (let i = 0; i < P.count; i++) { const q = srHelmPoint(P.getX(i) * rad, P.getY(i) * rad, P.getZ(i) * rad, ears); P.setXYZ(i, q[0], q[1], q[2]); }
  geo.computeVertexNormals();
  if (phiL > 6) { const N = geo.attributes.normal, row = ws + 1; for (let j = 0; j <= hs; j++) { const a = j * row, b = a + ws; const nx = (N.getX(a) + N.getX(b)) / 2, ny = (N.getY(a) + N.getY(b)) / 2, nz = (N.getZ(a) + N.getZ(b)) / 2; N.setXYZ(a, nx, ny, nz); N.setXYZ(b, nx, ny, nz); } }
  return geo;
}
function srVisorGeo(rad, phiHalf, th0, th1, ws, hs) {
  const P = [], I = [];
  for (let j = 0; j <= hs; j++) {
    const tt = j / hs, e = Math.abs(2 * tt - 1), hp = phiHalf * (0.58 + 0.42 * Math.pow(1 - Math.pow(e, 3), 1 / 3)), th = th0 + tt * (th1 - th0) + 0.05 * Math.sin(tt * Math.PI) * 0;
    for (let i = 0; i <= ws; i++) { const phi = Math.PI + (i / ws * 2 - 1) * hp, q = srHelmPoint(-Math.cos(phi) * Math.sin(th) * rad, Math.cos(th) * rad, Math.sin(phi) * Math.sin(th) * rad, false); P.push(q[0], q[1], q[2]); }
  }
  for (let j = 0; j < hs; j++) for (let i = 0; i < ws; i++) { const a = (j + 1) * (ws + 1) + i, b = j * (ws + 1) + i, c = b + 1, d = a + 1; I.push(a, d, b, b, d, c); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I); geo.computeVertexNormals(); return geo;
}
function buildHelmet3D(spec, opt) {
  const H = helmNorm(spec), F = SR_HFIN[H.fin] || SR_HFIN.gloss, env = envCube(), grp = new THREE.Group();
  const shM = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: helmetTexture(H), metalness: F.m, roughness: F.r, clearcoat: F.cc, clearcoatRoughness: F.ccr, envMap: env, envMapIntensity: F.ei });
  const shell = new THREE.Mesh(srHelmGeo(1, 48, 32, 0, Math.PI * 2, 0, Math.PI, true), shM); grp.add(shell);
  const pm = (a) => Math.PI - a;   // Visier mittig vorn (phi = PI)
  const frameM = new THREE.MeshStandardMaterial({ color: 0x2b2e35, metalness: 1, roughness: 0.18, envMap: env, envMapIntensity: 1.2 });
  const frame = new THREE.Mesh(srVisorGeo(1.02, 1.1, 1.0, 1.8, 36, 12), frameM); grp.add(frame);
  const vc = new THREE.Color(H.visor);
  const vM = new THREE.MeshPhysicalMaterial({ color: vc, transparent: true, opacity: 0.74, metalness: 0.15, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02, envMap: env, envMapIntensity: 1.1, depthWrite: false });
  if (H.visorFin === 'mirror') { vM.color.lerp(new THREE.Color(0xffffff), 0.35); vM.metalness = 1; vM.roughness = 0.03; vM.opacity = 0.96; vM.envMapIntensity = 1.6; }
  if (H.visorFin === 'iri') { vM.metalness = 0.85; vM.roughness = 0.04; vM.opacity = 0.9; vM.envMapIntensity = 1.5; }
  const visor = new THREE.Mesh(srVisorGeo(1.045, 0.98, 1.08, 1.7, 36, 12), vM); visor.renderOrder = 2; grp.add(visor);
  const neck = new THREE.Mesh(new THREE.CircleGeometry(0.62, 20), new THREE.MeshBasicMaterial({ color: 0x050506 })); neck.rotation.x = Math.PI / 2; neck.position.y = -0.79; grp.add(neck);
  if (H.vents) {
    const vm = new THREE.MeshStandardMaterial({ color: H.ventCol, metalness: 0.2, roughness: 0.4 }), bg = new THREE.BoxGeometry(0.15, 0.04, 0.12);
    const place = (nx, ny, nz, sx) => { const n = new THREE.Vector3(nx, ny, nz).normalize(), p = srHelmPoint(n.x * 1.02, n.y * 1.02, n.z * 1.02, false), m = new THREE.Mesh(bg, vm); m.position.set(p[0], p[1], p[2]); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n); m.scale.set(sx || 1, 1, 1); grp.add(m); };
    place(0.25, 0.96, 0.16); place(0.25, 0.96, -0.16); place(-0.12, 0.98, 0); place(0.9, -0.42, 0.14, 0.7); place(0.9, -0.42, -0.14, 0.7);
  }
  grp.hm = { shell, visor, frame, shM, vM, H, update(t) { if (H.fin === 'holo') shM.color.setHSL((t * 0.06) % 1, 0.3, 0.88); if (H.visorFin === 'iri') vM.color.setHSL((t * 0.12) % 1, 0.8, 0.55); } };
  return grp;
}
// ---- Rennanzug: Muster (Front in der Mitte der Fläche; Außenviertel = Ärmel) -----------------------------------
function srPaintSuit(g, S, W, H) {
  g.fillStyle = S.main; g.fillRect(0, 0, W, H); const cx = W / 2;
  if (S.pat === 'stripe') { g.fillStyle = S.acc; g.fillRect(cx - 0.085 * W, 0, 0.03 * W, H); g.fillRect(cx + 0.055 * W, 0, 0.03 * W, H); g.fillStyle = S.sec; g.fillRect(0.11 * W, 0, 0.03 * W, H); g.fillRect(0.86 * W, 0, 0.03 * W, H); }
  else if (S.pat === 'chev') { for (let k = 0; k < 3; k++) { const y0 = H * (0.12 + k * 0.085); g.fillStyle = k % 2 ? S.acc : S.sec; g.beginPath(); g.moveTo(cx - 0.2 * W, y0); g.lineTo(cx, y0 + 0.1 * H); g.lineTo(cx + 0.2 * W, y0); g.lineTo(cx + 0.2 * W, y0 + 0.045 * H); g.lineTo(cx, y0 + 0.145 * H); g.lineTo(cx - 0.2 * W, y0 + 0.045 * H); g.fill(); } }
  else if (S.pat === 'panels') { g.fillStyle = S.sec; g.fillRect(cx - 0.23 * W, 0.1 * H, 0.17 * W, 0.34 * H); g.fillRect(cx + 0.06 * W, 0.1 * H, 0.17 * W, 0.34 * H); g.fillStyle = S.acc; g.fillRect(cx - 0.23 * W, 0.46 * H, 0.46 * W, 0.03 * H); g.fillStyle = S.sec; g.fillRect(0, 0.3 * H, 0.25 * W, 0.08 * H); g.fillRect(0.75 * W, 0.3 * H, 0.25 * W, 0.08 * H); }
  else if (S.pat === 'split') { g.fillStyle = S.sec; g.fillRect(0, 0, cx, H); g.fillStyle = S.acc; g.fillRect(cx - 0.012 * W, 0, 0.024 * W, H); }
  else if (S.pat === 'fade') { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0.15, S.main); gr.addColorStop(1, S.sec); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.fillStyle = S.acc; g.fillRect(0, 0.62 * H, W, 0.02 * H); }
  else if (S.pat === 'shoulder') { g.fillStyle = S.sec; g.fillRect(0, 0, W, 0.2 * H); g.fillStyle = S.acc; g.fillRect(0, 0.2 * H, W, 0.025 * H); g.fillStyle = S.sec; g.fillRect(0, 0.55 * H, 0.25 * W, 0.45 * H); g.fillRect(0.75 * W, 0.55 * H, 0.25 * W, 0.45 * H); }
  paintFinishOver(g, S.fin, 0, 0, W, H);
}
function suitTexture(spec) {
  const S = suitNorm(spec), key = 'suit' + JSON.stringify(S);
  return cachedTex(key, () => { const c = srCanvas(512, 512); srPaintSuit(c.getContext('2d'), S, 512, 512); const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; return t; });
}
function suitThumb2D(spec, w, h) {
  const S = suitNorm(spec); w = w || 64; h = h || w; const c = srCanvas(w, h), g = c.getContext('2d');
  const shapes = [
    () => { g.beginPath(); g.rect(0.32 * w, 0.58 * h, 0.17 * w, 0.4 * h); g.rect(0.51 * w, 0.58 * h, 0.17 * w, 0.4 * h); },
    () => srRR(g, 0.26 * w, 0.15 * h, 0.48 * w, 0.48 * h, 0.06 * w),
    () => { g.beginPath(); g.moveTo(0.28 * w, 0.17 * h); g.lineTo(0.14 * w, 0.22 * h); g.lineTo(0.08 * w, 0.6 * h); g.lineTo(0.18 * w, 0.62 * h); g.lineTo(0.27 * w, 0.36 * h); g.closePath(); g.moveTo(0.72 * w, 0.17 * h); g.lineTo(0.86 * w, 0.22 * h); g.lineTo(0.92 * w, 0.6 * h); g.lineTo(0.82 * w, 0.62 * h); g.lineTo(0.73 * w, 0.36 * h); g.closePath(); },
  ];
  shapes.forEach(sp => { g.save(); sp(); g.clip(); g.translate(0.02 * w, 0.14 * h); g.scale(0.96 * w / 512, 0.86 * h / 512); srPaintSuit(g, S, 512, 512); g.restore(); g.save(); sp(); g.lineWidth = Math.max(1, w * 0.018); g.strokeStyle = 'rgba(0,0,0,.6)'; g.stroke(); g.restore(); });
  g.fillStyle = S.acc; g.beginPath(); g.moveTo(0.4 * w, 0.14 * h); g.lineTo(0.6 * w, 0.14 * h); g.lineTo(0.56 * w, 0.2 * h); g.lineTo(0.44 * w, 0.2 * h); g.fill();
  g.fillStyle = '#e8c9a4'; g.beginPath(); g.arc(0.5 * w, 0.09 * h, 0.065 * w, 0, 7); g.fill(); g.fillStyle = S.sec; g.fillRect(0.43 * w, 0.055 * h, 0.14 * w, 0.03 * h);
  const sh = g.createLinearGradient(0, 0, w, 0); sh.addColorStop(0, 'rgba(255,255,255,.12)'); sh.addColorStop(1, 'rgba(0,0,0,.28)'); g.globalCompositeOperation = 'source-atop'; g.fillStyle = sh; g.fillRect(0, 0, w, h);
  return c;
}
// ---- Handschuhe --------------------------------------------------------------------------------------------
function gloveThumb2D(spec, w, h) {
  const G = gloveNorm(spec); w = w || 64; h = h || w; const c = srCanvas(w, h), g = c.getContext('2d');
  const pair = w >= h * 1.4, N = pair ? 2 : 1;
  for (let k = 0; k < N; k++) {
    const sz = pair ? Math.min(w / 2, h) : Math.min(w, h), ox = pair ? (k ? w * 0.5 + (w / 2 - sz) / 2 : (w / 2 - sz) / 2) : (w - sz) / 2, oy = (h - sz) / 2;
    g.save(); g.translate(ox, oy); if (pair && k) { g.translate(sz, 0); g.scale(-1, 1); } g.scale(sz, sz);
    const sp = [
      () => srRR(g, 0.27, 0.42, 0.46, 0.36, 0.08),
      () => { g.beginPath(); [[0.27, 0.16, 0.1, 0.34], [0.385, 0.1, 0.1, 0.4], [0.5, 0.12, 0.1, 0.38], [0.615, 0.2, 0.1, 0.3]].forEach(f => { srRR(g, f[0], f[1], f[2], f[3], 0.05, true); }); },
      () => { g.save(); g.translate(0.25, 0.58); g.rotate(-0.7); srRR(g, -0.05, -0.18, 0.11, 0.26, 0.05); g.restore(); },
      () => srRR(g, 0.25, 0.76, 0.5, 0.2, 0.04),
    ];
    sp.forEach((f, i) => {
      g.save(); f(); g.fillStyle = i === 3 ? (G.pat === 'cuff' ? G.acc : srShade(G.main, 0.12)) : G.main; g.fill(); g.clip();
      if (i < 3) paintFinishOver(g, G.fin, 0.1, 0.1, 0.7, 0.7);
      if (i === 0 && G.pat === 'stripe') { g.fillStyle = G.acc; g.fillRect(0.2, 0.5, 0.6, 0.07); g.fillRect(0.2, 0.62, 0.6, 0.03); }
      if (i === 0 && G.pat === 'dots') { g.fillStyle = G.acc; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { g.beginPath(); g.arc(0.35 + a * 0.15, 0.5 + b * 0.1, 0.025, 0, 7); g.fill(); } }
      if (i === 3) { g.fillStyle = G.acc; g.fillRect(0.2, G.pat === 'cuff' ? 0.86 : 0.8, 0.6, G.pat === 'cuff' ? 0.05 : 0.04); if (G.pat !== 'cuff') g.fillRect(0.2, 0.9, 0.6, 0.02); paintFinishOver(g, G.fin, 0.2, 0.74, 0.6, 0.24); }
      g.restore(); g.save(); f(); g.lineWidth = 0.018; g.strokeStyle = 'rgba(0,0,0,.6)'; g.stroke(); g.restore();
    });
    g.restore();
  }
  return c;
}
// ---- Felgen ------------------------------------------------------------------------------------------------
function rimThumb2D(spec, s) {
  const R = rimNorm(spec); s = s || 64; const c = srCanvas(s, s), g = c.getContext('2d'), m = s / 2, r1 = s * 0.46, r2 = s * 0.33;
  g.fillStyle = '#0e0e10'; g.beginPath(); g.arc(m, m, r1, 0, 7); g.fill(); g.strokeStyle = '#2a2b30'; g.lineWidth = s * 0.02; g.beginPath(); g.arc(m, m, r1 * 0.94, 0, 7); g.stroke();
  g.fillStyle = '#08080a'; g.beginPath(); g.arc(m, m, r2, 0, 7); g.fill();
  g.save(); g.translate(m, m); g.fillStyle = R.col; g.strokeStyle = R.col;
  const sp = (n, len, wd, off) => { for (let i = 0; i < n; i++) { g.save(); g.rotate(i / n * Math.PI * 2 + off); srRR(g, r2 * 0.12, -wd / 2, len, wd, wd * 0.3); g.fill(); g.restore(); } };
  g.lineWidth = s * 0.035; g.beginPath(); g.arc(0, 0, r2 * 0.96, 0, 7); g.stroke();
  if (R.style === 'spoke5') { sp(5, r2 * 0.85, r2 * 0.28, 0.3); }
  else if (R.style === 'aero') { g.beginPath(); g.arc(0, 0, r2 * 0.92, 0, 7); g.fill(); g.fillStyle = '#0b0c0f'; for (let i = 0; i < 10; i++) { g.save(); g.rotate(i / 10 * Math.PI * 2); srRR(g, r2 * 0.5, -r2 * 0.05, r2 * 0.35, r2 * 0.1, 2); g.fill(); g.restore(); } g.beginPath(); g.arc(0, 0, r2 * 0.3, 0, 7); g.fill(); }
  else if (R.style === 'mesh') { g.lineWidth = s * 0.018; g.beginPath(); g.arc(0, 0, r2 * 0.62, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, r2 * 0.3, 0, 7); g.stroke(); g.lineWidth = s * 0.012; for (let i = 0; i < 14; i++) { g.save(); g.rotate(i / 14 * Math.PI * 2); g.beginPath(); g.moveTo(r2 * 0.1, 0); g.lineTo(r2 * 0.95, 0); g.stroke(); g.restore(); } }
  else { for (let i = 0; i < 5; i++) for (const d of [-1, 1]) { g.save(); g.rotate(i / 5 * Math.PI * 2 + d * 0.14); srRR(g, r2 * 0.12, -r2 * 0.04, r2 * 0.85, r2 * 0.08, 2); g.fill(); g.restore(); } }
  g.fillStyle = R.col; g.beginPath(); g.arc(0, 0, r2 * 0.2, 0, 7); g.fill(); g.fillStyle = '#0b0c0f'; g.beginPath(); g.arc(0, 0, r2 * 0.07, 0, 7); g.fill();
  if (R.glow) { g.strokeStyle = R.glow; g.shadowColor = R.glow; g.shadowBlur = s * 0.06; g.lineWidth = s * 0.025; g.beginPath(); g.arc(0, 0, r2 * 0.82, 0, 7); g.stroke(); }
  g.restore(); return c;
}
// ---- Lenkrad ------------------------------------------------------------------------------------------------
function wheelThumb2D(spec, w, h) {
  const W = wheelNorm(spec); w = w || 80; h = h || Math.round(w * 0.7); const c = srCanvas(w, h), g = c.getContext('2d');
  g.save(); g.beginPath(); g.moveTo(0.2 * w, 0.2 * h); g.lineTo(0.8 * w, 0.2 * h); g.quadraticCurveTo(0.98 * w, 0.24 * h, 0.95 * w, 0.62 * h); g.quadraticCurveTo(0.92 * w, 0.92 * h, 0.78 * w, 0.88 * h); g.lineTo(0.6 * w, 0.78 * h); g.lineTo(0.4 * w, 0.78 * h); g.lineTo(0.22 * w, 0.88 * h); g.quadraticCurveTo(0.08 * w, 0.92 * h, 0.05 * w, 0.62 * h); g.quadraticCurveTo(0.02 * w, 0.24 * h, 0.2 * w, 0.2 * h); g.closePath();
  g.fillStyle = W.body; g.fill(); g.clip(); paintFinishOver(g, W.fin, 0, 0, w, h);
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, 0.16 * w, h); g.fillRect(0.84 * w, 0, 0.16 * w, h);
  g.fillStyle = W.acc; g.fillRect(0, 0.74 * h, w, 0.035 * h); g.fillRect(0.16 * w, 0, 0.012 * w, h); g.fillRect(0.828 * w, 0, 0.012 * w, h); g.restore();
  g.beginPath(); g.moveTo(0.2 * w, 0.2 * h); g.lineTo(0.8 * w, 0.2 * h); g.quadraticCurveTo(0.98 * w, 0.24 * h, 0.95 * w, 0.62 * h); g.quadraticCurveTo(0.92 * w, 0.92 * h, 0.78 * w, 0.88 * h); g.lineTo(0.6 * w, 0.78 * h); g.lineTo(0.4 * w, 0.78 * h); g.lineTo(0.22 * w, 0.88 * h); g.quadraticCurveTo(0.08 * w, 0.92 * h, 0.05 * w, 0.62 * h); g.quadraticCurveTo(0.02 * w, 0.24 * h, 0.2 * w, 0.2 * h); g.closePath(); g.lineWidth = Math.max(1, w * 0.015); g.strokeStyle = 'rgba(0,0,0,.7)'; g.stroke();
  srRR(g, 0.32 * w, 0.3 * h, 0.36 * w, 0.24 * h, 3); g.fillStyle = '#04120a'; g.fill(); g.fillStyle = '#35ff8a'; g.font = '700 ' + Math.round(h * 0.2) + 'px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('7', 0.5 * w, 0.43 * h);
  ['#35ff8a', '#35ff8a', '#ff3030', '#3a7bff'].forEach((q, i) => { g.fillStyle = q; g.fillRect((0.3 + i * 0.1) * w, 0.24 * h, 0.06 * w, 0.03 * h); });
  g.fillStyle = W.btn; [[0.22, 0.4], [0.22, 0.56], [0.78, 0.4], [0.78, 0.56], [0.32, 0.66], [0.68, 0.66]].forEach(p => { g.beginPath(); g.arc(p[0] * w, p[1] * h, Math.max(1.5, w * 0.028), 0, 7); g.fill(); });
  g.fillStyle = W.acc; [[0.43, 0.68], [0.57, 0.68]].forEach(p => { g.beginPath(); g.arc(p[0] * w, p[1] * h, Math.max(1.5, w * 0.022), 0, 7); g.fill(); });
  return c;
}
// ---- Visier -------------------------------------------------------------------------------------------------
function visorThumb2D(spec, w, h) {
  const H = helmNorm(spec); w = w || 80; h = h || Math.round(w * 0.45); const c = srCanvas(w, h), g = c.getContext('2d');
  g.beginPath(); g.moveTo(0.04 * w, 0.3 * h); g.quadraticCurveTo(0.5 * w, -0.1 * h, 0.96 * w, 0.3 * h); g.quadraticCurveTo(1 * w, 0.75 * h, 0.9 * w, 0.92 * h); g.quadraticCurveTo(0.7 * w, 0.78 * h, 0.58 * w, 0.88 * h); g.lineTo(0.42 * w, 0.88 * h); g.quadraticCurveTo(0.3 * w, 0.78 * h, 0.1 * w, 0.92 * h); g.quadraticCurveTo(0, 0.75 * h, 0.04 * w, 0.3 * h); g.closePath();
  const gr = g.createLinearGradient(0, 0, w, h);
  if (H.visorFin === 'iri') ['#ff5ca8', '#ffb35c', '#5cff9a', '#5cc8ff', '#a05cff'].forEach((q, i) => gr.addColorStop(i / 4, q));
  else if (H.visorFin === 'mirror') { gr.addColorStop(0, srShade(H.visor, 0.7)); gr.addColorStop(0.45, H.visor); gr.addColorStop(0.55, srShade(H.visor, 0.55)); gr.addColorStop(1, srShade(H.visor, -0.2)); }
  else { gr.addColorStop(0, srShade(H.visor, 0.2)); gr.addColorStop(1, srShade(H.visor, -0.1)); }
  g.fillStyle = gr; g.fill(); g.save(); g.clip(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(0.12 * w, 0.2 * h); g.lineTo(0.3 * w, 0.2 * h); g.lineTo(0.16 * w, 0.8 * h); g.lineTo(0.06 * w, 0.8 * h); g.fill(); g.restore();
  g.lineWidth = Math.max(1, w * 0.02); g.strokeStyle = '#2b2e35'; g.stroke(); return c;
}
// ---- Garagen-Deko ----------------------------------------------------------------------------------------------
function decoThumb2D(spec, s) {
  const D = decoNorm(spec); s = s || 64; const c = srCanvas(s, s), g = c.getContext('2d'); g.scale(s / 64, s / 64);
  const k = D.kind;
  if (k === 'flag') { g.fillStyle = '#9aa0ab'; g.fillRect(14, 6, 3, 54); g.fillStyle = D.c1; g.beginPath(); g.moveTo(17, 8); g.bezierCurveTo(30, 4, 40, 14, 56, 9); g.lineTo(56, 30); g.bezierCurveTo(40, 35, 30, 25, 17, 30); g.fill(); g.fillStyle = D.c2; g.beginPath(); g.moveTo(17, 19); g.bezierCurveTo(30, 15, 40, 25, 56, 20); g.lineTo(56, 30); g.bezierCurveTo(40, 35, 30, 25, 17, 30); g.fill(); }
  else if (k === 'neon') { g.fillStyle = '#0a0b10'; srRR(g, 6, 14, 52, 36, 5); g.fill(); g.shadowColor = D.c1; g.shadowBlur = 8; g.strokeStyle = D.c1; g.lineWidth = 3.2; srRR(g, 11, 19, 42, 26, 4); g.stroke(); g.fillStyle = D.c2; g.shadowColor = D.c2; g.font = '900 17px Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('F1', 32, 33); }
  else if (k === 'trophy') { g.fillStyle = D.c2; g.fillRect(20, 52, 24, 7); g.fillRect(26, 46, 12, 7); g.fillStyle = D.c1; g.beginPath(); g.moveTo(16, 8); g.lineTo(48, 8); g.bezierCurveTo(48, 30, 40, 38, 32, 40); g.bezierCurveTo(24, 38, 16, 30, 16, 8); g.fill(); g.fillRect(29, 38, 6, 10); g.strokeStyle = D.c1; g.lineWidth = 3; g.beginPath(); g.arc(14, 18, 6, 1.6, 4.7); g.stroke(); g.beginPath(); g.arc(50, 18, 6, -1.6, 1.5); g.stroke(); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(22, 11, 4, 16); }
  else if (k === 'banner') { g.fillStyle = '#9aa0ab'; g.fillRect(10, 5, 44, 3); g.fillStyle = D.c1; g.beginPath(); g.moveTo(14, 8); g.lineTo(50, 8); g.lineTo(50, 54); g.lineTo(32, 46); g.lineTo(14, 54); g.fill(); g.fillStyle = D.c2; g.beginPath(); g.moveTo(32, 16); g.lineTo(42, 28); g.lineTo(32, 26); g.lineTo(22, 28); g.fill(); g.fillRect(14, 8, 36, 4); }
  else if (k === 'plant') { g.fillStyle = D.c2; g.beginPath(); g.moveTo(20, 40); g.lineTo(44, 40); g.lineTo(40, 60); g.lineTo(24, 60); g.fill(); g.fillStyle = '#2f9e4f'; [[-0.9, 30], [-0.4, 34], [0, 36], [0.4, 34], [0.9, 30]].forEach(l => { g.save(); g.translate(32, 40); g.rotate(l[0]); g.beginPath(); g.ellipse(0, -l[1] / 2, 6, l[1] / 2, 0, 0, 7); g.fill(); g.restore(); }); g.fillStyle = D.c1; g.beginPath(); g.arc(32, 8, 4, 0, 7); g.fill(); }
  else if (k === 'poster') { g.fillStyle = '#d8dbe2'; g.fillRect(10, 6, 44, 52); g.fillStyle = D.c1; g.fillRect(13, 9, 38, 46); g.fillStyle = D.c2; g.beginPath(); g.moveTo(16, 40); g.lineTo(48, 40); g.lineTo(46, 34); g.lineTo(36, 32); g.lineTo(30, 28); g.lineTo(24, 33); g.lineTo(17, 35); g.fill(); g.fillStyle = '#0a0b10'; g.beginPath(); g.arc(23, 42, 4, 0, 7); g.arc(42, 42, 4, 0, 7); g.fill(); g.fillStyle = D.c2; g.fillRect(16, 12, 22, 4); }
  else if (k === 'beacon') { g.fillStyle = '#3a3d45'; g.fillRect(28, 30, 8, 28); g.fillRect(20, 54, 24, 6); const gr = g.createRadialGradient(32, 24, 2, 32, 24, 28); gr.addColorStop(0, D.c1); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = 0.6; g.fillStyle = gr; g.fillRect(0, 0, 64, 52); g.globalAlpha = 1; g.fillStyle = D.c1; g.beginPath(); g.arc(32, 24, 11, Math.PI, 0); g.lineTo(43, 30); g.lineTo(21, 30); g.fill(); g.fillStyle = D.c2; g.fillRect(24, 22, 16, 3); }
  else { g.fillStyle = '#1a1b20'; g.fillRect(12, 52, 40, 6); g.fillStyle = D.c1; g.beginPath(); g.moveTo(32, 6); g.lineTo(46, 52); g.lineTo(18, 52); g.fill(); g.fillStyle = D.c2; g.beginPath(); g.moveTo(26.5, 24); g.lineTo(37.5, 24); g.lineTo(40, 33); g.lineTo(24, 33); g.fill(); }
  return c;
}
// ---- Auto von oben -------------------------------------------------------------------------------------------------
function carThumb2D(liv, team, w, h) {
  w = w || 120; h = h || Math.round(w * 0.5); const T = srTeamOf(team), lv = livNorm(liv ? liv : { main: T.color, sec: '#15161a', acc: T.accent, pat: 'none' });
  const c = srCanvas(w, h), g = c.getContext('2d');
  const X = v => v * w, Y = v => v * h, P = (pts) => { g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](X(p[0]), Y(p[1]))); g.closePath(); };
  const dark = '#14151a', carb = '#23252b';
  const wheel = (x, y, ww, hh) => { srRR(g, X(x), Y(y), X(ww), Y(hh), Math.min(X(ww), Y(hh)) * 0.25); g.fillStyle = '#0c0c0e'; g.fill(); g.strokeStyle = '#2c2d33'; g.lineWidth = 1; g.stroke(); };
  g.fillStyle = carb; g.fillRect(X(0.02), Y(0.2), X(0.075), Y(0.6)); g.fillStyle = lv.acc; g.fillRect(X(0.02), Y(0.2), X(0.075), Y(0.05)); g.fillRect(X(0.02), Y(0.75), X(0.075), Y(0.05));
  g.fillStyle = carb; g.fillRect(X(0.9), Y(0.17), X(0.07), Y(0.66)); g.fillStyle = lv.acc; g.fillRect(X(0.9), Y(0.17), X(0.07), Y(0.04)); g.fillRect(X(0.9), Y(0.79), X(0.07), Y(0.04));
  g.fillStyle = dark; g.fillRect(X(0.1), Y(0.46), X(0.8), Y(0.08));
  wheel(0.14, 0.04, 0.17, 0.22); wheel(0.14, 0.74, 0.17, 0.22); wheel(0.68, 0.08, 0.12, 0.18); wheel(0.68, 0.74, 0.12, 0.18);
  const body = () => { P([[0.1, 0.42], [0.26, 0.36], [0.46, 0.38], [0.6, 0.42], [0.92, 0.46], [0.92, 0.54], [0.6, 0.58], [0.46, 0.62], [0.26, 0.64], [0.1, 0.58]]); };
  const side = (y0) => { srRR(g, X(0.28), Y(y0), X(0.3), Y(0.17), 4); };
  [0.2, 0.63].forEach(y0 => { side(y0); g.fillStyle = lv.sec; g.fill(); g.save(); side(y0); g.clip(); paintFinishOver(g, lv.fin, X(0.28), Y(y0), X(0.3), Y(0.17)); g.restore(); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 1; side(y0); g.stroke(); });
  g.save(); body(); g.clip(); g.save();
  const len = 0.82 * w, wid = 0.3 * h; g.setTransform(1, 0, 0, 1, 0, 0); g.transform(0, wid / 128, -len / 128, 0, X(0.92), Y(0.35)); paintLivery(g, lv, 128, 128); g.restore();
  const hl = g.createLinearGradient(0, Y(0.38), 0, Y(0.62)); hl.addColorStop(0, 'rgba(255,255,255,.28)'); hl.addColorStop(0.5, 'rgba(255,255,255,0)'); hl.addColorStop(1, 'rgba(0,0,0,.3)'); g.fillStyle = hl; g.fillRect(0, 0, w, h); g.restore();
  g.lineWidth = 1; g.strokeStyle = 'rgba(0,0,0,.6)'; body(); g.stroke();
  srRR(g, X(0.4), Y(0.44), X(0.17), Y(0.12), 3); g.fillStyle = dark; g.fill(); g.fillStyle = lv.acc; g.beginPath(); g.arc(X(0.5), Y(0.5), Y(0.045), 0, 7); g.fill();
  g.fillStyle = dark; g.fillRect(X(0.3), Y(0.47), X(0.08), Y(0.06));
  return c;
}
// ---- 3D-Bauteile: Anzug, Handschuhe, Lenkrad, Felge, Deko, Mechaniker ----------------------------------------------
function srTex(w, h, fn) { const c = srCanvas(w, h); fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; }
function srSurf(fin, col, map) {
  const F = SR_HFIN[fin] || SR_HFIN.matte, env = envCube();
  return new THREE.MeshStandardMaterial({ color: map ? 0xffffff : col, map: map || null, metalness: F.m * 0.9, roughness: Math.max(0.12, F.r), envMap: env, envMapIntensity: F.ei });
}
function srMesh(geo, mat, x, y, z) { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); return m; }
function buildSuit3D(spec) {
  const S = suitNorm(spec), g = new THREE.Group(), tex = suitTexture(S), mat = srSurf(S.fin, S.main, tex);
  const mDark = new THREE.MeshStandardMaterial({ color: 0x23262d, roughness: 0.5, metalness: 0.2 }), mAcc = srSurf('gloss', S.acc), mSec = srSurf(S.fin === 'matte' ? 'matte' : 'gloss', S.sec);
  const torso = srMesh(new THREE.CylinderGeometry(2.15, 1.75, 5.6, 28), mat, 0, 6.6, 0); torso.scale.z = 0.62; torso.rotation.y = Math.PI; g.add(torso);
  const hip = srMesh(new THREE.CylinderGeometry(1.8, 1.9, 1.4, 28), mat, 0, 3.1, 0); hip.scale.z = 0.62; hip.rotation.y = Math.PI; g.add(hip);
  for (const sg of [-1, 1]) {
    const sh = srMesh(new THREE.SphereGeometry(0.95, 14, 10), mat, sg * 2.35, 8.9, 0); g.add(sh);
    const arm = new THREE.Group(); arm.position.set(sg * 2.45, 8.7, 0); arm.rotation.z = sg * 0.2;
    arm.add(srMesh(new THREE.CylinderGeometry(0.85, 0.7, 4.2, 14), mat, 0, -2.1, 0)); arm.add(srMesh(new THREE.CylinderGeometry(0.72, 0.72, 0.5, 14), mAcc, 0, -4.35, 0)); arm.add(srMesh(new THREE.SphereGeometry(0.62, 10, 8), mDark, 0, -4.9, 0)); g.add(arm);
  }
  const col = srMesh(new THREE.TorusGeometry(0.95, 0.3, 8, 18), mAcc, 0, 9.5, 0); col.rotation.x = Math.PI / 2; col.scale.set(1, 1.4, 1); g.add(col);
  g.add(srMesh(new THREE.CylinderGeometry(0.62, 0.7, 1.2, 12), srSurf('matte', '#cfa883'), 0, 9.9, 0));
  const pole = srMesh(new THREE.CylinderGeometry(0.25, 0.25, 3, 8), mDark, 0, 1.5, 0); g.add(pole); g.add(srMesh(new THREE.CylinderGeometry(2.4, 2.6, 0.4, 20), mSec, 0, 0.2, 0));
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}
function buildGlove3D(spec, noPair) {
  const G = gloveNorm(spec), g = new THREE.Group(), mat = srSurf(G.fin, G.main), mAcc = srSurf('gloss', G.acc);
  const one = (sg) => {
    const o = new THREE.Group();
    o.add(srMesh(new THREE.BoxGeometry(1.7, 0.7, 1.9), mat, 0, 0, 0));
    [[-0.62, 1.15], [-0.21, 1.4], [0.21, 1.3], [0.62, 1.0]].forEach((f, i) => { const fg = new THREE.Group(); fg.position.set(f[0], 0, 0.95); fg.rotation.x = 0.35; fg.add(srMesh(new THREE.CylinderGeometry(0.2, 0.22, f[1], 8), mat, 0, 0, f[1] / 2 - 0.0).rotateX(0) ); fg.children[0].rotation.x = Math.PI / 2; fg.children[0].position.set(0, 0, f[1] / 2); fg.add(srMesh(new THREE.SphereGeometry(0.2, 8, 6), mat, 0, 0, f[1])); o.add(fg); });
    const th = new THREE.Group(); th.position.set(sg * 0.9, 0, 0.25); th.rotation.y = sg * 0.75; th.add(srMesh(new THREE.CylinderGeometry(0.23, 0.26, 1.1, 8), mat, 0, 0, 0.55).rotateX(0)); th.children[0].rotation.x = Math.PI / 2; o.add(th);
    const cuff = srMesh(new THREE.CylinderGeometry(1.0, 1.1, 1.4, 14), G.pat === 'cuff' ? mAcc : srSurf(G.fin, srShade(G.main, 0.1)), 0, 0, -1.6); cuff.rotation.x = Math.PI / 2; cuff.scale.set(1, 1, 0.55); o.add(cuff);
    const ring = srMesh(new THREE.CylinderGeometry(1.03, 1.12, 0.22, 14), mAcc, 0, 0, -1.95); ring.rotation.x = Math.PI / 2; ring.scale.set(1, 1, 0.55); o.add(ring);
    if (G.pat === 'stripe') o.add(srMesh(new THREE.BoxGeometry(1.74, 0.74, 0.26), mAcc, 0, 0, 0.4));
    if (G.pat === 'dots') for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) o.add(srMesh(new THREE.SphereGeometry(0.14, 6, 5), mAcc, -0.5 + a * 0.5, 0.36, -0.2 + b * 0.55));
    return o;
  };
  const a = one(1); a.position.x = -1.5; g.add(a); if (!noPair) { const b = one(-1); b.position.x = 1.5; b.rotation.y = 0.15; a.rotation.y = -0.15; g.add(b); } else a.position.x = 0;
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}
function buildWheel3D(spec) {
  const W = wheelNorm(spec), g = new THREE.Group();
  const sh = new THREE.Shape(); sh.moveTo(-2.1, 1.2); sh.lineTo(2.1, 1.2); sh.quadraticCurveTo(3.1, 1.1, 2.95, -0.4); sh.quadraticCurveTo(2.8, -1.45, 2.1, -1.2); sh.lineTo(1.0, -0.75); sh.lineTo(-1.0, -0.75); sh.lineTo(-2.1, -1.2); sh.quadraticCurveTo(-2.8, -1.45, -2.95, -0.4); sh.quadraticCurveTo(-3.1, 1.1, -2.1, 1.2);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.1, bevelSegments: 2, curveSegments: 10 });
  const pm = W.fin === 'carbon' ? new THREE.MeshStandardMaterial({ color: 0xffffff, map: carbonTexture(W.body), metalness: 0.3, roughness: 0.3, envMap: envCube() }) : srSurf(W.fin, W.body);
  if (W.fin === 'carbon') { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.4, uv.getY(i) * 0.4); }
  const plate = new THREE.Mesh(geo, pm); g.add(plate);
  const mAcc = srSurf('gloss', W.acc), mDark = new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.6 });
  for (const sg of [-1, 1]) { g.add(srMesh(new THREE.BoxGeometry(0.4, 2.4, 0.2), mAcc, sg * 2.2, 0, 0.72)); g.add(srMesh(new THREE.BoxGeometry(1.0, 2.6, 0.9), mDark, sg * 3.0, -0.2, 0.25)); }
  g.add(srMesh(new THREE.BoxGeometry(5.6, 0.12, 0.1), mAcc, 0, -0.9, 0.68));
  const st = srTex(160, 96, (c, w, h) => { c.fillStyle = '#04120a'; c.fillRect(0, 0, w, h); c.fillStyle = '#35ff8a'; c.font = '700 60px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('7', w / 2, h * 0.48); c.font = '600 14px monospace'; c.textAlign = 'left'; c.fillText('248 km/h', 6, 12); c.fillStyle = '#9fe9ff'; c.fillText('ERS 82', 6, h - 10); });
  g.add(srMesh(new THREE.PlaneGeometry(2.7, 1.62), new THREE.MeshBasicMaterial({ map: st }), 0, 0.15, 0.72));
  [0x35ff8a, 0x35ff8a, 0x35ff8a, 0xff3030, 0xff3030, 0x3a7bff, 0x3a7bff].forEach((cc, i) => g.add(srMesh(new THREE.BoxGeometry(0.28, 0.22, 0.2), new THREE.MeshBasicMaterial({ color: cc }), -1.2 + i * 0.4, 1.0, 0.72)));
  const bm = new THREE.MeshStandardMaterial({ color: W.btn, roughness: 0.4, emissive: new THREE.Color(W.btn).multiplyScalar(0.25) });
  [[-2.1, 0.55], [-2.1, -0.15], [-1.6, 0.55], [-1.6, -0.15], [2.1, 0.55], [2.1, -0.15], [1.6, 0.55], [1.6, -0.15]].forEach((p, i) => { const b = srMesh(new THREE.CylinderGeometry(0.14, 0.14, 0.22, 10), i % 2 ? bm : mAcc, p[0], p[1], 0.72); b.rotation.x = Math.PI / 2; g.add(b); });
  [-1.3, 0, 1.3].forEach((x, i) => { const b = srMesh(new THREE.CylinderGeometry(0.24, 0.24, 0.3, 12), [mAcc, bm, mAcc][i], x, -0.55, 0.75); b.rotation.x = Math.PI / 2; g.add(b); });
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.scale.setScalar(1.15); return g;
}
function buildRim3D(spec) {
  const R = rimNorm(spec), g = new THREE.Group(), r = 3.4, wd = 3;
  const tyre = srMesh(new THREE.CylinderGeometry(r, r, wd, 32), new THREE.MeshStandardMaterial({ color: 0x0d0d0f, roughness: 0.85 }), 0, 0, 0); tyre.rotation.x = Math.PI / 2; g.add(tyre);
  const ring = srMesh(new THREE.CylinderGeometry(r * 0.985, r * 0.985, 0.3, 32, 1, true), new THREE.MeshBasicMaterial({ color: COMP.M.col, side: THREE.DoubleSide }), 0, 0, wd / 2 + 0.02); ring.rotation.x = Math.PI / 2; g.add(ring);
  const base = srMesh(new THREE.CylinderGeometry(r * 0.7, r * 0.7, 0.6, 28), rimBaseMat(R), 0, 0, wd / 2 + 0.05); base.rotation.x = Math.PI / 2; g.add(base);
  const rg = rimGroup(R, r * 0.7); rg.position.z = wd / 2 + 0.35; g.add(rg);
  const hub = srMesh(new THREE.CylinderGeometry(r * 0.2, r * 0.2, 0.5, 12), srSurf('metal', '#9aa0ab'), 0, 0, wd / 2 + 0.55); hub.rotation.x = Math.PI / 2; g.add(hub);
  g.rotation.y = 0.55; const w = new THREE.Group(); w.add(g); return w;
}
const SR_WALL_DECO = ['flag', 'neon', 'banner', 'poster'];
function buildDeco3D(spec) {
  const D = decoNorm(spec), g = new THREE.Group(), k = D.kind, mC1 = srSurf('gloss', D.c1), mC2 = srSurf('gloss', D.c2), mDark = new THREE.MeshStandardMaterial({ color: 0x1a1b20, roughness: 0.5, metalness: 0.4 }), env = envCube();
  if (k === 'flag') {
    const pole = srMesh(new THREE.CylinderGeometry(0.3, 0.3, 22, 8), mDark, 0, 0, 0); pole.rotation.z = -1.0; pole.position.set(5, 8.5, 2.5); g.add(pole);
    const tex = srTex(128, 80, (c, w, h) => { c.fillStyle = D.c1; c.fillRect(0, 0, w, h); c.fillStyle = D.c2; c.fillRect(0, h / 2, w, h / 2); c.fillStyle = D.c2; srStar(c, w * 0.3, h * 0.28, 16, 0); c.fill(); });
    const f = new THREE.Group(); f.position.set(8.5, 17, 2.5); f.userData.aid = 'flag'; const pl = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })); pl.position.set(0, -1.5, 0); f.add(pl); f.rotation.z = -0.5; g.add(f);
    g.add(srMesh(new THREE.BoxGeometry(3, 3, 1.4), mDark, 0, 0, 0.7)); g.add(srMesh(new THREE.SphereGeometry(0.6, 8, 6), srSurf('gold', '#e2b24a'), 10.5, 19.3, 2.5));
  } else if (k === 'neon') {
    g.add(srMesh(new THREE.BoxGeometry(30, 15, 0.8), mDark, 0, 0, 0.4));
    const tex = srTex(256, 128, (c, w, h) => { c.fillStyle = 'rgba(0,0,0,0)'; c.clearRect(0, 0, w, h); c.shadowColor = D.c1; c.shadowBlur = 18; c.strokeStyle = D.c1; c.lineWidth = 7; srRR(c, 18, 18, w - 36, h - 36, 20); c.stroke(); c.stroke(); c.shadowColor = D.c2; c.fillStyle = D.c2; c.font = '900 64px Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('F1', w / 2, h / 2 + 4); c.fillText('F1', w / 2, h / 2 + 4); });
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(29, 14.5), new THREE.MeshBasicMaterial({ map: tex, transparent: true })); pl.position.z = 0.85; pl.userData.aid = 'neon'; g.add(pl);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(40, 26), new THREE.MeshBasicMaterial({ map: glowTex(), color: D.c1, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })); gl.position.z = 0.9; g.add(gl);
  } else if (k === 'trophy') {
    const pts = [[0, 0], [2.2, 0], [2.2, 0.4], [0.5, 1.2], [0.5, 4], [1.8, 5.2], [3.4, 8.5], [3.8, 12], [3.2, 12.3], [2.8, 10.5], [0, 10.2]].map(p => new THREE.Vector2(p[0], p[1]));
    const cup = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), srSurf('gold', D.c1)); cup.position.y = 3.2; g.add(cup);
    g.add(srMesh(new THREE.BoxGeometry(6.4, 3.2, 6.4), mC2, 0, 1.6, 0)); g.add(srMesh(new THREE.BoxGeometry(6.6, 0.5, 6.6), mDark, 0, 3.2, 0));
    for (const sg of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.28, 8, 14, Math.PI), srSurf('gold', D.c1)); h.position.set(sg * 3.7, 11.5, 0); h.rotation.z = sg > 0 ? -Math.PI / 2 : Math.PI / 2; g.add(h); }
  } else if (k === 'banner') {
    const tex = srTex(128, 320, (c, w, h) => { c.fillStyle = D.c1; c.fillRect(0, 0, w, h); c.fillStyle = D.c2; c.fillRect(0, 0, w, 22); c.beginPath(); for (let i = 0; i < 4; i++) { c.moveTo(0, 60 + i * 50); c.lineTo(w / 2, 100 + i * 50); c.lineTo(w, 60 + i * 50); c.lineTo(w, 80 + i * 50); c.lineTo(w / 2, 120 + i * 50); c.lineTo(0, 80 + i * 50); } c.fill(); });
    const sh = new THREE.Shape(); sh.moveTo(-5, 13); sh.lineTo(5, 13); sh.lineTo(5, -13); sh.lineTo(0, -10); sh.lineTo(-5, -13); sh.closePath();
    const geo = new THREE.ShapeGeometry(sh); const uv = geo.attributes.uv, P = geo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (P.getX(i) + 5) / 10, (P.getY(i) + 13) / 26);
    const b = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })); b.position.set(0, 0, 0.5); g.add(b); const bar = srMesh(new THREE.CylinderGeometry(0.4, 0.4, 12, 8), mDark, 0, 13.2, 0.5); bar.rotation.z = Math.PI / 2; g.add(bar);
  } else if (k === 'plant') {
    g.add(srMesh(new THREE.CylinderGeometry(3, 2.2, 5, 14), mC2, 0, 2.5, 0)); g.add(srMesh(new THREE.CylinderGeometry(2.8, 2.8, 0.3, 14), new THREE.MeshStandardMaterial({ color: 0x3a2a1c }), 0, 4.9, 0));
    const lm = new THREE.MeshStandardMaterial({ color: 0x2f9e4f, roughness: 0.6 });
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, l = srMesh(new THREE.SphereGeometry(1, 8, 6), lm, 0, 0, 0); l.scale.set(0.8, 4.2 + (i % 3), 0.35); const gp = new THREE.Group(); gp.position.set(0, 5, 0); gp.rotation.y = a; gp.rotation.z = 0.35 + (i % 3) * 0.2; l.position.y = 4; gp.add(l); g.add(gp); }
    g.add(srMesh(new THREE.SphereGeometry(1.1, 10, 8), mC1, 0.3, 11, 0.2));
  } else if (k === 'poster') {
    g.add(srMesh(new THREE.BoxGeometry(20, 28, 0.6), srSurf('gloss', '#d8dbe2'), 0, 0, 0.3));
    const tex = srTex(160, 220, (c, w, h) => { c.fillStyle = D.c1; c.fillRect(0, 0, w, h); const gr = c.createLinearGradient(0, h * 0.5, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.5)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = D.c2; c.beginPath(); c.moveTo(14, 150); c.lineTo(146, 150); c.lineTo(138, 126); c.lineTo(104, 118); c.lineTo(84, 100); c.lineTo(62, 118); c.lineTo(26, 126); c.fill(); c.fillStyle = '#0a0b10'; c.beginPath(); c.arc(44, 156, 14, 0, 7); c.arc(122, 156, 14, 0, 7); c.fill(); c.fillStyle = D.c2; c.font = '900 34px Impact, sans-serif'; c.textAlign = 'center'; c.fillText('F1', w / 2, 52); c.fillRect(20, 62, 120, 4); });
    g.add(srMesh(new THREE.PlaneGeometry(18, 26), new THREE.MeshBasicMaterial({ map: tex }), 0, 0, 0.65));
  } else if (k === 'beacon') {
    g.add(srMesh(new THREE.CylinderGeometry(3, 3.4, 0.8, 14), mDark, 0, 0.4, 0)); g.add(srMesh(new THREE.CylinderGeometry(0.5, 0.5, 9, 8), mDark, 0, 5, 0));
    const dm = new THREE.MeshBasicMaterial({ color: D.c1 }); const dome = new THREE.Mesh(new THREE.SphereGeometry(2.4, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), dm); dome.position.y = 9.5; g.add(dome); g.add(srMesh(new THREE.CylinderGeometry(2.4, 2.4, 0.5, 14), mC2, 0, 9.3, 0));
    const bm = new THREE.MeshBasicMaterial({ color: D.c1, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const beam = new THREE.Mesh(new THREE.ConeGeometry(4.5, 22, 12, 1, true), bm); beam.rotation.z = Math.PI / 2; beam.position.set(11, 0, 0); const bg = new THREE.Group(); bg.position.y = 10.6; bg.userData.aid = 'beacon'; bg.add(beam); g.add(bg);
  } else {
    g.add(srMesh(new THREE.BoxGeometry(7, 0.6, 7), mDark, 0, 0.3, 0)); g.add(srMesh(new THREE.ConeGeometry(2.7, 9.5, 18), mC1, 0, 5.3, 0));
    g.add(srMesh(new THREE.CylinderGeometry(1.5, 1.95, 1.6, 18), mC2, 0, 5.4, 0)); g.add(srMesh(new THREE.CylinderGeometry(1.1, 1.3, 1.1, 18), mC2, 0, 7.1, 0));
  }
  g.traverse(o => { if (o.isMesh && !(o.material && o.material.isMeshBasicMaterial)) o.castShadow = true; });
  return g;
}
function buildMech(col, col2, skin, hat) {
  const g = new THREE.Group(), mO = new THREE.MeshLambertMaterial({ color: col }), mO2 = new THREE.MeshLambertMaterial({ color: col2 }), mS = new THREE.MeshLambertMaterial({ color: skin }), mB = new THREE.MeshLambertMaterial({ color: 0x15161a }), mG = new THREE.MeshLambertMaterial({ color: 0x23252b });
  const limb = (name, mat, w, h, d, x, y, z, endMat) => { const p = new THREE.Group(); p.name = name; p.position.set(x, y, z); const m = srMesh(new THREE.BoxGeometry(w, h, d), mat, 0, -h / 2, 0); p.add(m); if (endMat) p.add(srMesh(new THREE.BoxGeometry(w * 1.05, h * 0.22, d * 1.25), endMat, 0, -h * 0.9, d * 0.1)); g.add(p); return p; };
  const body = new THREE.Group(); body.name = 'body'; g.add(body);
  limb('legL', mO, 1.5, 7, 1.7, -0.85, 7.2, 0, mB); limb('legR', mO, 1.5, 7, 1.7, 0.85, 7.2, 0, mB);
  body.add(srMesh(new THREE.BoxGeometry(3.7, 4.8, 2.2), mO, 0, 9.8, 0)); body.add(srMesh(new THREE.BoxGeometry(3.8, 0.7, 2.3), mO2, 0, 8.0, 0)); body.add(srMesh(new THREE.BoxGeometry(1.6, 1.0, 0.1), mO2, 0, 10.6, 1.16));
  const head = new THREE.Group(); head.name = 'head'; head.position.set(0, 12.9, 0); body.add(head); head.add(srMesh(new THREE.SphereGeometry(1.2, 10, 8), mS, 0, 0, 0));
  const cap = srMesh(new THREE.SphereGeometry(1.3, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), hat === 'white' ? new THREE.MeshLambertMaterial({ color: 0xf2f2f2 }) : mO2, 0, 0.12, 0); head.add(cap); head.add(srMesh(new THREE.BoxGeometry(1.7, 0.18, 1.0), mO2, 0, 0.3, 1.1));
  for (const [n, sx] of [['armL', -1], ['armR', 1]]) { const p = new THREE.Group(); p.name = n; p.position.set(sx * 2.35, 11.9, 0); p.add(srMesh(new THREE.BoxGeometry(1.2, 4.6, 1.3), mO, 0, -2.3, 0)); p.add(srMesh(new THREE.BoxGeometry(1.25, 1.2, 1.4), mG, 0, -5.0, 0)); body.add(p); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}
// ---- Texturen für Raum und Böden -------------------------------------------------------------------------------------
function srWallTex(gar, acc) {
  return srTex(1024, 512, (g, w, h) => {
    const col = gar.col; g.fillStyle = col; g.fillRect(0, 0, w, h);
    const base = h * 0.8;
    if (gar.bg === 'plain') { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, srShade(col, -0.3)); gr.addColorStop(0.55, srShade(col, 0.05)); gr.addColorStop(1, srShade(col, -0.35)); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.2)'; for (let i = 0; i < 8; i++) g.fillRect(i * 128, 0, 2, base); }
    else if (gar.bg === 'stripes') { g.fillStyle = srShade(col, -0.35); g.fillRect(0, 0, w, h); for (let i = -4; i < 14; i++) { g.fillStyle = i % 2 ? srShade(col, 0.1) : srShade(col, -0.2); g.beginPath(); g.moveTo(i * 96, h); g.lineTo(i * 96 + 70, h); g.lineTo(i * 96 + 70 + h * 0.5, 0); g.lineTo(i * 96 + h * 0.5, 0); g.fill(); } }
    else if (gar.bg === 'brick') { g.fillStyle = srShade(col, -0.55); g.fillRect(0, 0, w, h); const bh = 32, bw = 96; for (let j = 0; j < h / bh; j++) for (let i = -1; i < w / bw + 1; i++) { const x = i * bw + (j % 2) * bw / 2, k = srHash(i + ',' + j) % 100 / 100; g.fillStyle = srShade(col, -0.15 + k * 0.25); g.fillRect(x + 2, j * bh + 2, bw - 4, bh - 4); } }
    else if (gar.bg === 'tech') { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, srShade(col, -0.35)); gr.addColorStop(1, srShade(col, 0.02)); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 2; for (let x = 0; x <= w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, base); g.stroke(); } for (let y = 0; y <= base; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.strokeStyle = srShade(col, 0.6); g.shadowColor = srShade(col, 0.6); g.shadowBlur = 8; g.lineWidth = 3; g.globalAlpha = 0.7; g.beginPath(); g.moveTo(0, 128); g.lineTo(300, 128); g.lineTo(340, 170); g.lineTo(700, 170); g.moveTo(1024, 260); g.lineTo(780, 260); g.lineTo(740, 300); g.lineTo(520, 300); g.stroke(); g.globalAlpha = 1; g.shadowBlur = 0; }
    else { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#04060e'); gr.addColorStop(0.7, srMix(col, '#1b2a52', 0.5)); gr.addColorStop(1, '#0a0f1e'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.3 + (i % 5) * 0.12) + ')'; g.fillRect((i * 97) % w, (i * 53) % (h * 0.5), 2, 2); } for (let i = 0; i < 26; i++) { const bw2 = 24 + (i * 37) % 40, bh2 = 60 + (i * 71) % 180, x = i * 42; g.fillStyle = '#090c16'; g.fillRect(x, base - bh2, bw2, bh2); for (let k = 0; k < 14; k++) { if ((i * 7 + k * 13) % 5 < 2) { g.fillStyle = (i + k) % 3 ? '#ffd27a' : '#7ad2ff'; g.fillRect(x + 4 + (k % 3) * 8, base - bh2 + 8 + Math.floor(k / 3) * 14, 4, 6); } } } }
    // Sockel + Team-Streifen
    g.fillStyle = 'rgba(8,9,12,.82)'; g.fillRect(0, base, w, h - base); g.fillStyle = acc; g.fillRect(0, base - 6, w, 6); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, base + 6, w, 2);
    for (let x = 0; x < w; x += 256) { g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x, base + 8, 2, h - base); }
  });
}
function srFloorTex(col) {
  const t = srTex(256, 256, (g, w, h) => { g.fillStyle = srShade(col, -0.78); g.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { g.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.05) + ')'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(13, 11); return t;
}
function srDoorTex() { return srTex(512, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5b6270'); gr.addColorStop(1, '#2d313a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, y, w, 3); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(0, y + 3, w, 2); } }); }
// ---- Showroom ----------------------------------------------------------------------------------------------------------
const SR_ROOM = { hx: 150, hz: 130, h: 78 };
const SR_PRESETS = {
  orbit: { auto: true, el: 0.2, rad: 100, t: [0, 8, 0], fov: 45 },
  front: { az: 0.18, el: 0.1, rad: 92, t: [0, 7, 0], fov: 45 }, side: { az: Math.PI / 2, el: 0.1, rad: 98, t: [0, 7, 0], fov: 45 },
  rear: { az: Math.PI + 0.2, el: 0.16, rad: 90, t: [0, 8, 0], fov: 45 }, top: { az: Math.PI / 2, el: 1.5, rad: 120, t: [0, 0, 0], fov: 45 },
  cockpit: { fp: true, az: 0, el: -0.1, rad: 1, t: [3.1, 7.8, 0], fov: 86 },
  helmet: { az: 2.0, el: 0.1, rad: 36, t: [104, 20, -84], fov: 42 }, suit: { az: Math.PI + 0.1, el: 0.1, rad: 34, t: [124, 10, -22], fov: 42 },
  wheel: { az: 0.2, el: 0.12, rad: 30, t: [-120, 18, -50], fov: 42 }, car: { az: 0.7, el: 0.18, rad: 66, t: [0, 6, 0], fov: 42 },
};
class Showroom {
  constructor(canvas, opt) {
    this.canvas = canvas; this.mode = (opt && opt.mode) || 'garage'; this.alive = true; this.running = false; this.t = 0; this.onFrame = null; this.failed = false;
    this._frame = 0; this._w = 0; this._h = 0; this.keys = {}; this.userT = -99; this.pres = null; this._skip = false;
    const menu = this.mode === 'menu', studio = this.mode === 'studio';
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !menu, powerPreference: menu ? 'low-power' : 'high-performance' });
    } catch (e) { this.failed = true; this.alive = false; console.warn('Showroom: WebGL nicht verfügbar', e); return; }
    const dpr = window.devicePixelRatio || 1;
    this.renderer.setPixelRatio(menu ? Math.min(0.7, dpr) : studio ? Math.min(dpr, 2) : Math.min(dpr, 1.5));
    this.renderer.setClearColor(0x07080c, 1);
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(45, 1, 0.5, 900);
    this.ray = new THREE.Raycaster(); this.ld = null; this.owned = [];
    this.cs = { az: 0.7, el: 0.2, rad: 100, tx: 0, ty: 8, tz: 0, fov: 45, fp: 0 }; this.cg = { az: 0.7, el: 0.2, rad: 100, tx: 0, ty: 8, tz: 0, fov: 45, fp: 0, auto: true };
    this._tick = this._tick.bind(this);
    if (studio) this._buildStudio(); else this._buildGarage();
    this._bindInput();
    this.setLoadout({});
    this.resize();
  }
  // ---- Eingabe -----------------------------------------------------------------------------------------------------
  _bindInput() {
    if (this.mode === 'menu') { this.canvas.style.pointerEvents = 'none'; return; }
    const cv = this.canvas, P = new Map(); cv.style.touchAction = 'none'; let pd = 0;
    const down = e => { P.set(e.pointerId, [e.clientX, e.clientY]); try { cv.setPointerCapture(e.pointerId); } catch (_) {} pd = 0; this.userT = this.t; };
    const move = e => {
      const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pd += Math.abs(dx) + Math.abs(dy);
      if (P.size === 2) { const o = [...P.entries()].find(q => q[0] !== e.pointerId)[1], d0 = Math.hypot(p[0] - o[0], p[1] - o[1]), d1 = Math.hypot(e.clientX - o[0], e.clientY - o[1]); this._zoom(d0 / Math.max(1, d1)); }
      else this._drag(dx, dy);
      p[0] = e.clientX; p[1] = e.clientY; this.userT = this.t;
    };
    const up = e => { P.delete(e.pointerId); try { cv.releasePointerCapture(e.pointerId); } catch (_) {} };
    const wheel = e => { e.preventDefault(); this._zoom(1 + e.deltaY * 0.001); this.userT = this.t; };
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('wheel', wheel, { passive: false });
    this._unbind = () => { cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up); cv.removeEventListener('wheel', wheel); };
  }
  _drag(dx, dy) {
    if (this.mode === 'studio') { if (!this.hero) return; const qa = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), dx * 0.011), qb = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), dy * 0.008); this.hero.pivot.quaternion.premultiply(qa).premultiply(qb); this.focusQ = null; this.spinPause = 3; return; }
    const g = this.cg; g.auto = false; g.az -= dx * (g.fp ? -0.004 : 0.006); g.el = srClamp(g.el + dy * (g.fp ? -0.004 : 0.004), g.fp ? -0.9 : -0.04, g.fp ? 0.9 : 1.52);
  }
  _zoom(k) { if (this.mode === 'studio') { this.studioZoom = srClamp((this.studioZoom || 1) * k, 0.45, 1.6); return; } const g = this.cg; if (g.fp) return; g.rad = srClamp(g.rad * k, 16, 175); }
  // ---- Lebenszyklus ------------------------------------------------------------------------------------------------
  start() { if (!this.alive || this.running) return; this.running = true; this._last = performance.now(); this._schedule(); }
  stop() { this.running = false; if (this._raf) cancelAnimationFrame(this._raf); if (this._to) clearTimeout(this._to); this._raf = this._to = 0; }
  _schedule() {
    if (!this.running || !this.alive) return;
    if (document.hidden || !this.canvas.isConnected) this._to = setTimeout(this._tick, 400); else this._raf = requestAnimationFrame(this._tick);
  }
  resize() {
    if (!this.alive) return; const cv = this.canvas, w = Math.max(2, cv.clientWidth || cv.width || 640), h = Math.max(2, cv.clientHeight || cv.height || 360);
    this._w = w; this._h = h; this.renderer.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
  }
  _tick() {
    this._raf = this._to = 0; if (!this.running || !this.alive) return;
    if (document.hidden || !this.canvas.isConnected) { this._last = performance.now(); this._schedule(); return; }
    const now = performance.now();
    if (this.mode === 'menu') { this._skip = !this._skip; if (this._skip) { this._schedule(); return; } }
    const dt = Math.min(0.05, (now - this._last) / 1000); this._last = now;
    if ((this._frame++ % 20) === 0 && (this.canvas.clientWidth !== this._w || this.canvas.clientHeight !== this._h) && this.canvas.clientWidth > 0) this.resize();
    try { this.update(dt); this.renderer.render(this.scene, this.cam); if (this.onFrame) this.onFrame(dt, this.t); } catch (e) { console.error('Showroom', e); this.stop(); return; }
    this._schedule();
  }
  // Einzelbild (für Tests / statische Darstellung)
  renderOnce(dt) { if (!this.alive) return; this.update(dt || 0.016); this.renderer.render(this.scene, this.cam); }
  dispose() {
    if (!this.alive && !this.renderer) return; this.stop(); this.alive = false; if (this._unbind) this._unbind();
    if (this.pres && this.pres.resolve) { this.pres.resolve(); this.pres = null; }
    if (this.scene) { this.scene.traverse(o => this._disposeNode(o)); }
    this.owned.forEach(t => t.dispose()); this.owned.length = 0;
    if (this.renderer) { this.renderer.dispose(); try { this.renderer.forceContextLoss(); } catch (_) {} this.renderer.domElement = null; this.renderer = null; }
    this.scene = null; this.world = null; this.mirror = null; this.hero = null;
  }
  _disposeNode(o) {
    if (o.geometry && !(o.geometry.userData && o.geometry.userData.shared)) o.geometry.dispose();
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    ms.forEach(m => { if (m.userData && m.userData.shared) return; ['map', 'emissiveMap', 'bumpMap', 'alphaMap'].forEach(k => { const t = m[k]; if (t && !(t.userData && t.userData.shared)) t.dispose(); }); m.dispose(); });
  }
  _clear(grp) { for (let i = grp.children.length - 1; i >= 0; i--) { const c = grp.children[i]; grp.remove(c); c.traverse(o => this._disposeNode(o)); } }
  // ---- Loadout -----------------------------------------------------------------------------------------------------
  setLoadout(l) {
    if (!this.alive || this.failed) return; l = l || {}; const old = this.ld || {}, n = Object.assign({}, old);
    if ('team' in l || !n.team) n.team = srTeamOf('team' in l ? l.team : n.team);
    if ('drv' in l || !n.drv) { const d = 'drv' in l ? l.drv : null; n.drv = typeof d === 'number' ? n.team.drivers[d % n.team.drivers.length] : (d && d.num != null ? d : n.team.drivers[0]); }
    if ('liv' in l) n.liv = l.liv ? livNorm(l.liv) : null; else if (!('liv' in n)) n.liv = null;
    if ('helm' in l) n.helm = l.helm ? helmNorm(l.helm) : null; else if (!('helm' in n)) n.helm = null;
    if ('rim' in l) n.rim = l.rim ? rimNorm(l.rim) : null; else if (!('rim' in n)) n.rim = null;
    if ('suit' in l || !n.suit) n.suit = suitNorm('suit' in l ? l.suit : null);
    if ('glove' in l || !n.glove) n.glove = gloveNorm('glove' in l ? l.glove : null);
    if ('wheel' in l || !n.wheel) n.wheel = wheelNorm('wheel' in l ? l.wheel : null);
    if ('deco' in l || !n.deco) n.deco = (Array.isArray(l.deco) ? l.deco : []).slice(0, 6).map(decoNorm);
    if ('gar' in l || !n.gar) n.gar = garNorm('gar' in l ? l.gar : null);
    const K = {
      car: JSON.stringify([n.team.id, n.drv.num, n.liv, n.rim, n.helm]), room: JSON.stringify([n.team.id, n.gar]), mech: n.team.id, helm: JSON.stringify(n.helm), suit: JSON.stringify(n.suit),
      glove: JSON.stringify(n.glove), wheel: JSON.stringify(n.wheel), deco: JSON.stringify(n.deco), scr: n.team.id + n.drv.num,
    };
    const ok = this.keys; this.ld = n; this.keys = K;
    if (this.mode === 'studio') { if (K.car !== ok.car && this.hero && this.hero.kind === 'car') this.setHero('car', null); return; }
    let ch = false;
    if (K.room !== ok.room) { this._buildRoom(); ch = true; }
    if (K.car !== ok.car) { this._buildCar(); ch = true; }
    if (K.mech !== ok.mech) { this._buildMechs(); ch = true; }
    if (K.helm !== ok.helm || !ok.room) { this._buildHelmStand(); ch = true; }
    if (K.suit !== ok.suit || K.glove !== ok.glove) { this._buildSuitStand(); ch = true; }
    if (K.wheel !== ok.wheel) { this._buildWheelStand(); ch = true; }
    if (K.deco !== ok.deco) { this._buildDeco(); ch = true; }
    if (K.scr !== ok.scr) this._screenT = -9;
    if (ch) this._syncMirror();
  }
  // ---- Garage ------------------------------------------------------------------------------------------------------
  _buildGarage() {
    const menu = this.mode === 'menu', R = this.renderer, S = this.scene;
    if (!menu) { R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; }
    S.background = new THREE.Color(0x07080c); S.environment = envCube();
    this.world = new THREE.Group(); S.add(this.world);
    this.gRoom = new THREE.Group(); this.gCar = new THREE.Group(); this.gMech = new THREE.Group(); this.gHelm = new THREE.Group(); this.gSuit = new THREE.Group(); this.gWheel = new THREE.Group(); this.gDeco = new THREE.Group(); this.gProps = new THREE.Group();
    [this.gRoom, this.gCar, this.gMech, this.gHelm, this.gSuit, this.gWheel, this.gDeco, this.gProps].forEach(g => this.world.add(g));
    S.add(new THREE.AmbientLight(0x5a6580, 0.9)); S.add(new THREE.HemisphereLight(0xaec4e8, 0x2a2d38, 0.75));
    const key = new THREE.SpotLight(0xfff2de, 1.9, 520, 0.8, 0.55, 1); key.position.set(-45, 74, 78); key.target.position.set(0, 4, 0); S.add(key); S.add(key.target); this.key = key;
    if (!menu) { key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0004; key.shadow.camera.near = 20; key.shadow.camera.far = 260; }
    const rim = new THREE.DirectionalLight(0xffffff, 0.55); rim.position.set(-30, 40, -100); S.add(rim); this.rimL = rim;
    const fill = new THREE.PointLight(0x9bb4ff, 0.45, 300, 1.5); fill.position.set(80, 40, 60); S.add(fill);
    this.teamL = new THREE.PointLight(0xffffff, 0.8, 260, 1.6); this.teamL.position.set(0, 66, 0); S.add(this.teamL);
    // Boden (halbtransparent über gespiegelter Welt)
    this.floorMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42, metalness: 0.15, transparent: true, opacity: 0.74, envMap: envCube(), envMapIntensity: 0.6 });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(SR_ROOM.hx * 2, SR_ROOM.hz * 2), this.floorMat); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = !menu; S.add(floor); this.floor = floor;
    this.anim = []; this.screens = []; this._screenT = -9;
    this._buildProps();
    this.camPreset('orbit', true);
  }
  _buildRoom() {
    const G = this.gRoom, n = this.ld, T = n.team, acc = (T.color), menu = this.mode === 'menu'; this._clear(G);
    const wt = srWallTex(n.gar, acc); wt.wrapS = wt.wrapT = THREE.RepeatWrapping;
    const wallMat = new THREE.MeshStandardMaterial({ map: wt, roughness: 0.85, metalness: 0.05 });
    const wall = (w, h, x, y, z, ry) => { const geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * w / 150); const m = new THREE.Mesh(geo, wallMat); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = !menu; G.add(m); return m; };
    const { hx, hz, h } = SR_ROOM; wall(hx * 2, h, 0, h / 2, -hz, 0); wall(hz * 2, h, -hx, h / 2, 0, Math.PI / 2); wall(hz * 2, h, hx, h / 2, 0, -Math.PI / 2);
    const doorM = new THREE.MeshStandardMaterial({ map: srDoorTex(), roughness: 0.6, metalness: 0.4 }); const door = new THREE.Mesh(new THREE.PlaneGeometry(hx * 2, h), doorM); door.position.set(0, h / 2, hz); door.rotation.y = Math.PI; G.add(door);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(hx * 2, hz * 2), new THREE.MeshStandardMaterial({ color: 0x15171d, roughness: 0.9 })); ceil.rotation.x = Math.PI / 2; ceil.position.y = h; G.add(ceil);
    // Deckenleuchten
    const tc = new THREE.Color(T.color), lightM = new THREE.MeshBasicMaterial({ color: tc }), whiteM = new THREE.MeshBasicMaterial({ color: 0xb9c2d6 });
    const strip = new THREE.Mesh(new THREE.BoxGeometry(220, 1, 12), lightM); strip.position.set(0, h - 0.6, -6); G.add(strip);
    [-60, 70].forEach(z => { const s = new THREE.Mesh(new THREE.BoxGeometry(200, 0.8, 3), whiteM); s.position.set(0, h - 0.5, z); G.add(s); });
    const s2 = new THREE.Mesh(new THREE.BoxGeometry(3, 0.8, 200), whiteM); s2.position.set(-100, h - 0.5, 0); G.add(s2); const s3 = s2.clone(); s3.position.x = 100; G.add(s3);
    this.teamL.color.copy(tc); this.rimL.color.copy(tc).lerp(new THREE.Color(0xffffff), 0.4);
    // Boden-Markierung + Logo
    const fl = srFloorTex(n.gar.col); this.owned.push(fl); this.floorMat.map = fl; this.floorMat.needsUpdate = true;
    const mk = srTex(512, 256, (g, w, h) => { g.strokeStyle = T.color; g.lineWidth = 8; g.shadowColor = T.color; g.shadowBlur = 14; srRR(g, 14, 14, w - 28, h - 28, 40); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; g.shadowBlur = 0; srRR(g, 26, 26, w - 52, h - 52, 30); g.stroke(); });
    const mkp = new THREE.Mesh(new THREE.PlaneGeometry(132, 66), new THREE.MeshBasicMaterial({ map: mk, transparent: true, depthWrite: false })); mkp.rotation.x = -Math.PI / 2; mkp.position.y = 0.08; G.add(mkp);
    // Teamschild
    const sign = srTex(1024, 128, (g, w, h) => { g.fillStyle = 'rgba(0,0,0,0)'; g.clearRect(0, 0, w, h); g.fillStyle = T.color; g.shadowColor = T.color; g.shadowBlur = 24; g.font = '900 96px Impact, "Arial Black", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(T.name.toUpperCase(), w / 2, h / 2 + 4); });
    const sp = new THREE.Mesh(new THREE.PlaneGeometry(120, 15), new THREE.MeshBasicMaterial({ map: sign, transparent: true })); sp.position.set(0, 66, -hz + 0.4); G.add(sp);
    // Bildschirme
    this.screens = [];
    [-62, 62].forEach((x, i) => {
      const cv = srCanvas(512, 288), tex = new THREE.CanvasTexture(cv); this.owned.push(tex); const bez = new THREE.Mesh(new THREE.BoxGeometry(60, 35, 1.4), new THREE.MeshStandardMaterial({ color: 0x0b0c10, roughness: 0.4, metalness: 0.6 })); bez.position.set(x, 44, -hz + 0.8); G.add(bez);
      const sc = new THREE.Mesh(new THREE.PlaneGeometry(56, 31.5), new THREE.MeshBasicMaterial({ map: tex })); sc.position.set(x, 44, -hz + 1.55); G.add(sc); this.screens.push({ cv, tex, g: cv.getContext('2d'), i });
    });
    this._screenT = -9;
  }
  _buildProps() {
    const G = this.gProps, menu = this.mode === 'menu';
    // Reifenstapel
    const tyreG = new THREE.CylinderGeometry(3, 3, 3.4, 16), tyreM = new THREE.MeshLambertMaterial({ color: 0x0e0e10 });
    const stack = (x, z, col, n) => { for (let i = 0; i < n; i++) { const t = new THREE.Mesh(tyreG, tyreM); t.position.set(x, 1.7 + i * 3.45, z); t.castShadow = !menu; G.add(t); const r = new THREE.Mesh(new THREE.CylinderGeometry(2.97, 2.97, 0.5, 16, 1, true), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })); r.position.set(x, 1.7 + i * 3.45, z); G.add(r); } };
    stack(-132, -112, COMP.S.col, 5); stack(-132, -104, COMP.M.col, 4); stack(-125, -108, COMP.H.col, 5); stack(-128, -92, COMP.M.col, 3); stack(128, 104, COMP.H.col, 4); stack(122, 108, COMP.S.col, 3); stack(-130, 100, COMP.M.col, 4);
    // Werkzeugwagen
    const cart = new THREE.Group(), cm = new THREE.MeshStandardMaterial({ color: 0xb8141c, roughness: 0.45, metalness: 0.4 }), dm = new THREE.MeshStandardMaterial({ color: 0x1b1d23, roughness: 0.5, metalness: 0.5 }), sm = new THREE.MeshStandardMaterial({ color: 0xc9ced6, roughness: 0.3, metalness: 0.9 });
    const B = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = !menu; cart.add(o); return o; };
    B(12, 13, 8, 0, 8, 0, cm); B(12.6, 1, 8.6, 0, 14.8, 0, dm);
    for (let i = 0; i < 4; i++) { B(10.6, 2.4, 0.4, 0, 3.2 + i * 2.9, 4.1, dm); B(4, 0.5, 0.5, 0, 3.2 + i * 2.9, 4.4, sm); }
    for (const x of [-5, 5]) for (const z of [-3, 3]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.8, 8), dm); w.rotation.z = Math.PI / 2; w.position.set(x, 1, z); cart.add(w); }
    for (let i = 0; i < 4; i++) B(0.8, 0.8, 4 + i, -4 + i * 2.5, 15.7 + (i % 2) * 0.1, 0, i % 2 ? sm : new THREE.MeshStandardMaterial({ color: 0xffb400 }));
    B(5, 1.4, 3, 3.5, 15.5, -1.5, new THREE.MeshStandardMaterial({ color: 0x20242c })); cart.position.set(-98, 0, -114); G.add(cart);
    const cart2 = cart.clone(); cart2.position.set(98, 0, 112); cart2.rotation.y = Math.PI; G.add(cart2);
    // Werkbank / Regal an der Rückwand
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(40, 1, 7), dm); shelf.position.set(-112, 22, -126); G.add(shelf); for (let i = 0; i < 6; i++) { const bx = new THREE.Mesh(new THREE.BoxGeometry(4.5, 4, 4.5), new THREE.MeshStandardMaterial({ color: srHashCol('b' + i, 0.35) })); bx.position.set(-126 + i * 5.5, 24.5, -126); G.add(bx); }
    // Sitz-Sockel für Helm / Anzug / Lenkrad
    const ped = (x, z, w, hgt, d) => { const p = new THREE.Mesh(new THREE.BoxGeometry(w, hgt, d), new THREE.MeshStandardMaterial({ color: 0x14161b, roughness: 0.3, metalness: 0.6 })); p.position.set(x, hgt / 2, z); p.castShadow = !menu; G.add(p); const t = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.5, d + 0.6), new THREE.MeshBasicMaterial({ color: 0x3a404e })); t.position.set(x, hgt + 0.1, z); G.add(t); return p; };
    ped(104, -84, 13, 16, 13); ped(124, -34, 12, 0.6, 12); ped(124, -8, 14, 12, 12); ped(-120, -50, 11, 14, 10);
  }
  _buildCar() {
    const n = this.ld; this._clear(this.gCar);
    const c = { team: n.team, color: n.team.color, accent: n.team.accent, tyre: 'M', livery: n.liv, helmet: n.helm, rim: n.rim, num: n.drv.num, id: 0 };
    const car = makeCarModel(c, true, true); car.traverse(o => { if (o.isMesh) { o.castShadow = this.mode !== 'menu'; o.receiveShadow = false; } });
    car.userData.sr = 1; this.car = car; this.gCar.add(car); this._cockpit = false;
    if (this.cg && this.cg.fp) this._setCockpit(true);
  }
  _setCockpit(on) {
    const car = this.car; if (!car) return; this._cockpit = on; const u = car.userData;
    if (on) { buildCockpit(car); u.helmet.visible = false; updateArms(car, true, 0.016, null); } else { u.helmet.visible = true; if (u.wheelG) updateArms(car, false); }
    this._mirrorDirty = true;
  }
  _buildMechs() {
    const G = this.gMech, T = this.ld.team; this._clear(G);
    const col = T.color, col2 = srLum(col) > 0.7 ? '#1b1c22' : srMix(col, '#ffffff', 0.5), skins = ['#d9a982', '#8d5a3a', '#e6c1a0'];
    const mk = (i, hat) => { const m = buildMech(new THREE.Color(col).multiplyScalar(0.85), col2, skins[i], hat); m.userData.aid = 'mech' + i; G.add(m); return m; };
    mk(0); mk(1, 'white'); const m2 = mk(2);
    const tb = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.25, 2.4), new THREE.MeshBasicMaterial({ color: 0x7ad2ff })); tb.position.set(0, 9.6, 2.9); tb.rotation.x = 0.35; m2.add(tb);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.2, 2.6), new THREE.MeshLambertMaterial({ color: 0x15161a })); fr.position.set(0, 9.48, 2.9); fr.rotation.x = 0.35; m2.add(fr);
  }
  _buildHelmStand() {
    const G = this.gHelm; this._clear(G); const H = this.ld.helm || helmNorm({ base: this.ld.team.color, acc: this.ld.team.accent, num: this.ld.drv.num, name: this.ld.drv.tla });
    const h = buildHelmet3D(H); h.scale.setScalar(4.6); h.position.set(104, 16 + 4.4, -84); h.userData.aid = 'helm'; G.add(h); this.helmObj = h;
    h.traverse(o => { if (o.isMesh) o.castShadow = this.mode !== 'menu'; });
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 8.4, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0x9fd0ff, transparent: true, opacity: 0.06, depthWrite: false, side: THREE.DoubleSide })); gl.position.set(104, 16 + 4.2, -84); G.add(gl);
    const sp = new THREE.SpotLight(0xffffff, 0.9, 80, 0.5, 0.6, 1); sp.position.set(96, 40, -70); sp.target.position.set(104, 20, -84); G.add(sp); G.add(sp.target);
  }
  _buildSuitStand() {
    const G = this.gSuit; this._clear(G); const n = this.ld;
    const m = buildSuit3D(n.suit); m.scale.setScalar(1.15); m.position.set(124, 0.6, -34); m.rotation.y = -Math.PI / 2; m.userData.aid = 'suit'; G.add(m);
    const gl = buildGlove3D(n.glove); gl.scale.setScalar(2.4); gl.position.set(124, 12.8 + 0.6, -8); gl.rotation.y = -Math.PI / 2 - 0.3; gl.userData.aid = 'glove'; G.add(gl);
    const sp = new THREE.SpotLight(0xffffff, 0.8, 90, 0.5, 0.6, 1); sp.position.set(100, 50, -20); sp.target.position.set(124, 10, -24); G.add(sp); G.add(sp.target);
  }
  _buildWheelStand() {
    const G = this.gWheel; this._clear(G); const w = buildWheel3D(this.ld.wheel); w.scale.setScalar(1.6); w.position.set(-120, 17.5, -50); w.rotation.set(-0.35, Math.PI / 2 - 0.2, 0); w.userData.aid = 'wheel'; G.add(w);
  }
  _buildDeco() {
    const G = this.gDeco, D = this.ld.deco; this._clear(G);
    const wallS = [[-134, 32, -SR_ROOM.hz + 0.2, 0], [134, 32, -SR_ROOM.hz + 0.2, 0], [-SR_ROOM.hx + 0.2, 32, -50, Math.PI / 2], [-SR_ROOM.hx + 0.2, 32, 60, Math.PI / 2], [SR_ROOM.hx - 0.2, 32, -60, -Math.PI / 2], [SR_ROOM.hx - 0.2, 32, 60, -Math.PI / 2]];
    const floorS = [[-76, 0, -112, 0.3], [76, 0, -112, -0.3], [-138, 0, 40, 1.2], [138, 0, 30, -1.2], [-100, 0, 100, 0.6], [100, 0, -112, 0]];
    let wi = 0, fi = 0;
    D.forEach((d, i) => { const o = buildDeco3D(d); const isW = SR_WALL_DECO.includes(d.kind), s = isW ? wallS[wi++ % wallS.length] : floorS[fi++ % floorS.length]; o.position.set(s[0], s[1], s[2]); o.rotation.y = s[3]; o.userData.aid = 'deco' + i; G.add(o); });
  }
  _syncMirror() {
    if (!this.world) return; if (this.mirror) this.scene.remove(this.mirror);
    const car = this.car, ud = car && car.userData; if (car) car.userData = {};
    const st = []; this.world.traverse(o => { if (o.userData && typeof o.userData === 'object' && Object.keys(o.userData).some(k => typeof o.userData[k] === 'object' && o.userData[k] !== null)) { st.push([o, o.userData]); o.userData = {}; } });
    const m = this.world.clone(true); st.forEach(s => { s[0].userData = s[1]; }); if (car) car.userData = ud;
    m.scale.y = -1; m.traverse(o => { o.castShadow = false; o.receiveShadow = false; }); this.mirror = m; this.scene.add(m); this._collectAnim();
  }
  _collectAnim() {
    this.anim = []; const walk = (root, mir) => { root.traverse(o => { const a = o.userData && o.userData.aid; if (a) this.anim.push({ id: a, o, mir, base: o.position.clone(), br: o.rotation.clone(), names: null }); }); };
    walk(this.world, false); if (this.mirror) walk(this.mirror, true);
    this.anim.forEach(a => { if (a.id.startsWith('mech')) { a.parts = {}; a.o.traverse(p => { if (p.name) a.parts[p.name] = p; }); } });
  }
  // ---- Kamera ------------------------------------------------------------------------------------------------------
  camPreset(name, instant) {
    if (this.mode === 'studio') return; const p = SR_PRESETS[name] || SR_PRESETS.orbit, g = this.cg, s = this.cs;
    this.camName = name; const wasFp = g.fp; g.fp = p.fp ? 1 : 0; g.auto = !!p.auto; g.el = p.el; g.rad = p.rad; g.tx = p.t[0]; g.ty = p.t[1]; g.tz = p.t[2]; g.fov = p.fov;
    if (p.az != null) { let az = p.az; while (az - s.az > Math.PI) az -= Math.PI * 2; while (az - s.az < -Math.PI) az += Math.PI * 2; g.az = az; }
    if (instant) Object.assign(s, { az: g.az, el: g.el, rad: g.rad, tx: g.tx, ty: g.ty, tz: g.tz, fov: g.fov });
    if (this.car && g.fp !== (this._cockpit ? 1 : 0)) { this._setCockpit(!!g.fp); if (this.mirror) this._syncMirror(); }
    if (g.fp && p.fp) { s.fp = 1; }
  }
  _camUpdate(dt) {
    const g = this.cg, s = this.cs, k = 1 - Math.exp(-4.5 * dt);
    if (g.auto && this.t - this.userT > 3 && !this.pres) g.az += dt * (this.mode === 'menu' ? 0.07 : 0.13);
    s.az += (g.az - s.az) * k; s.el += (g.el - s.el) * k; s.rad += (g.rad - s.rad) * k; s.tx += (g.tx - s.tx) * k; s.ty += (g.ty - s.ty) * k; s.tz += (g.tz - s.tz) * k; s.fov += (g.fov - s.fov) * k; s.fp = g.fp;
    const cam = this.cam;
    if (s.fov !== cam.fov) { cam.fov = s.fov; cam.updateProjectionMatrix(); }
    if (g.fp && s.rad < 5) {
      cam.position.set(s.tx, s.ty, s.tz); const ce = Math.cos(s.el); cam.lookAt(s.tx + Math.cos(s.az) * ce * 50, s.ty + Math.sin(s.el) * 50, s.tz + Math.sin(s.az) * ce * 50);
    } else {
      const ce = Math.cos(s.el); let ex = s.tx + Math.cos(s.az) * ce * s.rad, ey = s.ty + Math.sin(s.el) * s.rad, ez = s.tz + Math.sin(s.az) * ce * s.rad;
      if (this.mode === 'menu') { ey += Math.sin(this.t * 0.31) * 3; }
      ey = Math.max(2.5, Math.min(SR_ROOM.h - 6, ey)); ex = srClamp(ex, -SR_ROOM.hx + 6, SR_ROOM.hx - 6); ez = srClamp(ez, -SR_ROOM.hz + 6, SR_ROOM.hz - 6);
      cam.position.set(ex, ey, ez); cam.lookAt(s.tx, s.ty, s.tz);
    }
  }
  // ---- Update ------------------------------------------------------------------------------------------------------
  update(dt) {
    this.t += dt; const t = this.t;
    if (this.mode === 'studio') return this._updateStudio(dt);
    this._camUpdate(dt); if (this.car) { if (this.car.userData.fx) updateCarFx(this.car, t); if (this._cockpit) updateArms(this.car, true, dt, null); }
    if (this.helmObj && this.helmObj.hm) this.helmObj.hm.update(t);
    for (const a of this.anim) this._animOne(a, t);
    if (t - this._screenT > (this.mode === 'menu' ? 1.0 : 0.5)) { this._screenT = t; this._drawScreens(t); }
    if (this.pres) this._updatePres(dt);
    if (this._mirrorDirty) { this._mirrorDirty = false; this._syncMirror(); }
    // Boden-Deckkraft leicht an Sichthöhe koppeln (flacher Blick = mehr Spiegelung)
    if (this.floorMat) this.floorMat.opacity = srClamp(0.8 - 0.2 * Math.max(0, 1 - this.cam.position.y / 40), 0.6, 0.82);
  }
  _animOne(a, t) {
    const o = a.o, id = a.id, my = a.mir ? -1 : 1;
    if (id === 'helm') { o.rotation.y = t * 0.6; }
    else if (id === 'suit') { o.rotation.y = -Math.PI / 2 + Math.sin(t * 0.4) * 0.25; }
    else if (id === 'glove') { o.rotation.y = -Math.PI / 2 - 0.3 + Math.sin(t * 0.5) * 0.2; }
    else if (id === 'wheel') { o.rotation.z = Math.sin(t * 0.7) * 0.12; }
    else if (id === 'flag') { o.rotation.z = -0.5 + Math.sin(t * 2.2 + o.position.x) * 0.12; o.rotation.y = Math.sin(t * 1.7) * 0.15; }
    else if (id === 'beacon') { o.rotation.y = t * 2.4; }
    else if (id === 'neon') { }
    else if (id === 'pedtop') { }
    else if (id.startsWith('mech')) this._animMech(a, parseInt(id.slice(4), 10), t);
  }
  _animMech(a, i, t) {
    const o = a.o, P = a.parts; if (!P) return; const sw = (v) => Math.sin(v);
    if (i === 0) {   // läuft um das Auto
      const th = t * 0.3 + 1.0, x = 56 * Math.cos(th), z = 33 * Math.sin(th), vx = -56 * Math.sin(th), vz = 33 * Math.cos(th), ph = t * 5.2;
      o.position.set(x, Math.abs(sw(ph)) * 0.25, z); o.rotation.y = Math.atan2(vx, vz);
      P.legL.rotation.x = sw(ph) * 0.7; P.legR.rotation.x = -sw(ph) * 0.7; P.armL.rotation.x = -sw(ph) * 0.55; P.armR.rotation.x = sw(ph) * 0.55; P.head.rotation.y = sw(t * 0.7) * 0.4;
    } else if (i === 1) {   // kniet am Vorderrad (Radmutter)
      o.position.set(15, -3.4, 21.5); o.rotation.y = Math.PI; P.legL.rotation.x = -1.35; P.legR.rotation.x = -0.45; P.body.rotation.x = 0.35; P.body.position.set(0, 0, 0);
      P.armR.rotation.x = -1.35 + sw(t * 7) * 0.12; P.armL.rotation.x = -1.2 + sw(t * 3.1) * 0.08; P.armR.rotation.z = -0.1; P.head.rotation.x = 0.25;
    } else {   // Tablet
      o.position.set(-38, 0, -27); o.rotation.y = Math.atan2(0 - (-38), 0 - (-27)) + sw(t * 0.35) * 0.25; P.legL.rotation.x = 0; P.legR.rotation.x = 0;
      P.armL.rotation.x = -1.25; P.armR.rotation.x = -1.1 + sw(t * 1.8) * 0.12; P.armL.rotation.z = 0.35; P.armR.rotation.z = -0.35; P.head.rotation.x = 0.3 + sw(t * 0.5) * 0.08; P.head.rotation.y = sw(t * 0.6) * 0.5;
    }
  }
  _drawScreens(t) {
    if (!this.screens) return; const n = this.ld, T = n.team, d = n.drv;
    this.screens.forEach(S => {
      const g = S.g, w = 512, h = 288; g.fillStyle = '#05070b'; g.fillRect(0, 0, w, h); g.fillStyle = T.color; g.fillRect(0, 0, w, 40); g.fillStyle = srLum(T.color) > 0.55 ? '#111' : '#fff'; g.font = '800 26px "Big Shoulders Display", Impact, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'left';
      g.fillText((S.i ? tr('sr_timing') : tr('sr_telemetry')) + '  |  ' + T.short.toUpperCase(), 14, 21); g.textAlign = 'right'; g.fillText('#' + d.num + ' ' + (d.tla || ''), w - 14, 21);
      if (S.i === 0) {
        const bars = [[tr('sr_tyres') + ' S', 0.82 + 0.05 * Math.sin(t * 0.3), COMP.S.col], [tr('sr_tyres') + ' M', 0.64, COMP.M.col], [tr('sr_tyres') + ' H', 0.9, COMP.H.col], [tr('sr_fuel'), 0.7 - ((t * 0.01) % 0.4), '#ff9f1a'], [tr('sr_ers'), 0.5 + 0.45 * Math.sin(t * 0.8), '#35d6ff']];
        g.font = '600 15px "IBM Plex Mono", monospace'; bars.forEach((b, i) => { const y = 58 + i * 30; g.fillStyle = '#9aa3b2'; g.textAlign = 'left'; g.fillText(b[0], 14, y + 9); g.fillStyle = '#1b1f27'; g.fillRect(150, y, 340, 18); g.fillStyle = b[2]; g.fillRect(150, y, 340 * srClamp(b[1], 0.03, 1), 18); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(150, y, 340 * srClamp(b[1], 0.03, 1), 6); });
        g.strokeStyle = '#1b1f27'; g.lineWidth = 1; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(14, 218 + i * 15); g.lineTo(w - 14, 218 + i * 15); g.stroke(); }
        g.strokeStyle = T.color; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= 484; x += 4) { const v = 0.5 + 0.28 * Math.sin((x + t * 60) / 22) + 0.12 * Math.sin((x + t * 60) / 7); g[x ? 'lineTo' : 'moveTo'](14 + x, 278 - v * 56); } g.stroke(); g.fillStyle = '#9aa3b2'; g.textAlign = 'left'; g.fillText(tr('sr_speed'), 14, 212);
      } else {
        const lap = 82.4 + 0.9 * Math.sin(t * 0.9), mm = Math.floor(lap / 60), ss = (lap % 60).toFixed(3).padStart(6, '0');
        g.textAlign = 'left'; g.fillStyle = '#9aa3b2'; g.font = '600 15px "IBM Plex Mono", monospace'; g.fillText(tr('sr_laptime'), 14, 62); g.fillStyle = '#35ff8a'; g.font = '700 52px "IBM Plex Mono", monospace'; g.fillText(mm + ':' + ss, 14, 98);
        g.fillStyle = '#9aa3b2'; g.font = '600 15px "IBM Plex Mono", monospace'; g.fillText(tr('sr_best') + '  1:21.' + (537 + Math.floor(t) % 3), 14, 132);
        const rows = []; (typeof TEAMS !== 'undefined' ? TEAMS : [T]).forEach(tm => tm.drivers.forEach(dr => rows.push([dr.tla || 'DRV', tm.color, tm.id === T.id && dr.num === d.num])));
        rows.sort((a, b) => (b[2] ? 1 : 0) - (a[2] ? 1 : 0)); const y0 = 150;
        for (let i = 0; i < 5; i++) { const r = rows[(i === 0 ? 0 : i + ((Math.floor(t / 4) + i) % 6)) % rows.length] || rows[0]; const y = y0 + i * 26; g.fillStyle = i === 0 ? '#1d2230' : '#10131a'; g.fillRect(14, y, 484, 22); g.fillStyle = r[1]; g.fillRect(14, y, 6, 22); g.fillStyle = '#fff'; g.font = '700 16px "IBM Plex Mono", monospace'; g.textAlign = 'left'; g.fillText((i + 1) + '  ' + r[0], 30, y + 12); g.textAlign = 'right'; g.fillStyle = i === 0 ? '#ffd60a' : '#9aa3b2'; g.fillText(i === 0 ? tr('sr_ready') : '+' + (i * 0.4 + 0.1 * Math.sin(t + i)).toFixed(3), 488, y + 12); }
      }
      S.tex.needsUpdate = true;
    });
  }
  // ---- Studio ------------------------------------------------------------------------------------------------------
  _buildStudio() {
    const S = this.scene; this.cam.fov = 34; this.cam.updateProjectionMatrix();
    const bg = srTex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h * 0.45, 10, w / 2, h * 0.5, w * 0.75); gr.addColorStop(0, '#2b3040'); gr.addColorStop(0.6, '#11141b'); gr.addColorStop(1, '#050608'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    this.owned.push(bg); S.background = bg; S.environment = envCube();
    S.add(new THREE.AmbientLight(0x56607a, 0.6)); S.add(new THREE.HemisphereLight(0xb9ccf0, 0x15171d, 0.5));
    this.key = new THREE.SpotLight(0xfff3e0, 1.5, 0, 0.6, 0.6, 1); S.add(this.key); S.add(this.key.target);
    this.rimA = new THREE.DirectionalLight(0x6ea8ff, 0.9); this.rimB = new THREE.DirectionalLight(0xff9a5c, 0.8); S.add(this.rimA); S.add(this.rimB);
    this.floorMat = new THREE.MeshStandardMaterial({ color: 0x14161c, roughness: 0.3, metalness: 0.2, transparent: true, opacity: 0.72, envMap: envCube(), envMapIntensity: 0.5 });
    this.floor = new THREE.Mesh(new THREE.CircleGeometry(1, 56), this.floorMat); this.floor.rotation.x = -Math.PI / 2; S.add(this.floor);
    this.heroRoot = new THREE.Group(); S.add(this.heroRoot); this.mirrorRoot = new THREE.Group(); this.mirrorRoot.scale.y = -1; S.add(this.mirrorRoot);
    this.studioZoom = 1; this.spinPause = 0; this.autoSpin = true; this.hero = null;
  }
  setHero(kind, design) {
    if (!this.alive || this.mode !== 'studio') return;
    this._clear(this.heroRoot); this._clear(this.mirrorRoot); this.focusQ = null;
    const dsg = design || {}, n = this.ld || {}; let obj, cl = 0, bottom = 0, R = 4, q0 = null, osc = 0, spin = 0.5;
    if (kind === 'helmet') { obj = buildHelmet3D(dsg); cl = 0; bottom = -0.8; R = 1.5; }
    else if (kind === 'visor') { obj = buildHelmet3D(Object.assign({ base: '#f2f2f2', acc: '#e8002d' }, dsg)); bottom = -0.8; R = 1.5; q0 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2 + 0.35); osc = 0.5; spin = 0; }
    else if (kind === 'car') {
      const T = srTeamOf(dsg.team || n.team), c = { team: T, color: T.color, accent: T.accent, tyre: 'M', livery: 'liv' in dsg ? dsg.liv : n.liv, helmet: 'helm' in dsg ? dsg.helm : n.helm, rim: 'rim' in dsg ? dsg.rim : n.rim, num: dsg.num || (n.drv && n.drv.num) || T.drivers[0].num };
      obj = makeCarModel(c, true, true); cl = 6; bottom = 0; R = 26; q0 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -0.5); obj.userData.sr = 1;
    }
    else if (kind === 'suit') { obj = buildSuit3D(dsg); cl = 6; bottom = 0; R = 8.5; }
    else if (kind === 'glove') { obj = buildGlove3D(dsg); bottom = -0.8; R = 4.2; q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.9, 0.3, 0)); spin = 0.4; }
    else if (kind === 'wheel') { obj = buildWheel3D(dsg); bottom = -1.9; R = 4.8; q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.15, 0.4, 0)); osc = 0.55; spin = 0; }
    else if (kind === 'rim') { obj = buildRim3D(dsg); bottom = -3.5; R = 4.9; spin = 0.5; }
    else return;
    obj.traverse(o => { if (o.isMesh) o.castShadow = false; });
    const pivot = new THREE.Group(); obj.position.y = -cl; pivot.add(obj); pivot.position.y = cl - bottom; if (q0) pivot.quaternion.copy(q0); this.heroRoot.add(pivot);
    const ud = obj.userData; if (kind === 'car') obj.userData = {};
    const mp = pivot.clone(true); if (kind === 'car') obj.userData = ud; this.mirrorRoot.add(mp);
    this.hero = { kind, obj, pivot, mp, R, cl, bottom, spin, osc, q0: q0 ? q0.clone() : new THREE.Quaternion(), dist: R / Math.tan(this.cam.fov * Math.PI / 360) * 1.15, cy: cl - bottom };
    this.floor.scale.setScalar(R * 3.4); const k = this.key; k.position.set(-R * 1.8, R * 3, R * 2.4); k.target.position.set(0, this.hero.cy, 0); this.rimA.position.set(R * 3, R * 1.5, -R * 2); this.rimB.position.set(-R * 3, R * 1.2, -R * 2);
    this.studioZoom = 1; this.presZoom = 1; this.autoSpin = spin > 0; this._lastKind = kind;
  }
  _updateStudio(dt) {
    const H = this.hero, t = this.t; if (!H) return;
    if (this.spinPause > 0) this.spinPause -= dt;
    if (this.focusQ) { H.pivot.quaternion.slerp(this.focusQ, 1 - Math.exp(-6 * dt)); }
    else if (H.osc) { const qy = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.sin(t * 0.7) * H.osc); if (this.spinPause <= 0) H.pivot.quaternion.copy(qy.multiply(H.q0)); }
    else if (this.autoSpin && this.spinPause <= 0) { const sp = this.pres ? this.pres.spin : H.spin; H.pivot.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), dt * sp)); }
    else if (this.pres) H.pivot.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), dt * this.pres.spin));
    if (H.obj.hm) H.obj.hm.update(t); if (H.obj.userData.fx) updateCarFx(H.obj, t);
    H.mp.quaternion.copy(H.pivot.quaternion); H.mp.position.copy(H.pivot.position);
    if (this.pres) this._updatePres(dt);
    const d = H.dist * this.studioZoom * (this.presZoom || 1); this.cam.position.set(0, H.cy + H.R * 0.28, d); this.cam.lookAt(0, H.cy * 0.95, 0);
  }
  setAutoSpin(b) { this.autoSpin = !!b; if (b) this.focusQ = null; }
  // ---- Helm-Interaktion --------------------------------------------------------------------------------------------
  pickHelmetArea(cx, cy) {
    const H = this.hero; if (!this.alive || !H || !H.obj.hm) return null;
    const r = this.canvas.getBoundingClientRect(), nx = ((cx - r.left) / r.width) * 2 - 1, ny = -((cy - r.top) / r.height) * 2 + 1;
    this.scene.updateMatrixWorld(true); this.ray.setFromCamera({ x: nx, y: ny }, this.cam);
    const hm = H.obj.hm, hit = this.ray.intersectObjects([hm.visor, hm.frame, hm.shell], false)[0]; if (!hit) return null;
    if (hit.object === hm.visor || hit.object === hm.frame) return 'visor';
    return hit.uv ? srAreaAt(hit.uv.x, 1 - hit.uv.y) : null;
  }
  focusHelmetArea(area) {
    const H = this.hero; if (!H || H.kind === 'car') return; const R = helmetAreaRegions().find(a => a.id === area); let nrm;
    if (area === 'visor') nrm = [1, 0, 0]; else if (R) nrm = R.normal; else return;
    const qy = new THREE.Quaternion(), qx = new THREE.Quaternion();
    if (area === 'top') qx.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2 - 0.3); else { qy.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(-nrm[0], nrm[2]) + (area === 'visor' ? 0.25 : 0)); qx.setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.12); }
    this.focusQ = qx.multiply(qy); this.spinPause = 999; this.autoSpin = false;
  }
  // ---- Präsentation ------------------------------------------------------------------------------------------------
  present(kind, color) {
    if (!this.alive || this.failed) return Promise.resolve();
    return new Promise(res => {
      if (this.pres && this.pres.resolve) this.pres.resolve();
      const col = new THREE.Color(color || '#ffd60a'), studio = this.mode === 'studio', S = this.scene;
      const sl = new THREE.SpotLight(col, 0, 600, 0.38, 0.7, 1); S.add(sl); S.add(sl.target);
      const N = 160, pos = new Float32Array(N * 3), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const R = studio && this.hero ? this.hero.R : 10;
      const pm = new THREE.PointsMaterial({ map: glowTex(), color: col, size: R * 0.28, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
      const pts = new THREE.Points(geo, pm); pts.frustumCulled = false; S.add(pts);
      const p = { t: 0, dur: 4.6, kind, col, resolve: res, sl, pts, pos, vel: new Float32Array(N * 3), N, burst: false, spin: 8, R, saved: this.camName || 'orbit' };
      if (studio) { this.presZoom = 1.9; this.focusQ = null; this.spinPause = 0; if (this.hero && !this.hero.spin && !this.hero.osc) this.autoSpin = true; }
      else { const map = { helmet: 'helmet', suit: 'suit', glove: 'suit', wheel: 'wheel', visor: 'helmet', rim: 'car', car: 'car', liv: 'car' }; this.camPreset(map[kind] || 'car'); this.cg.auto = false; p.base = this.cg.rad; }
      this.pres = p;
    });
  }
  _updatePres(dt) {
    const p = this.pres, S = this.scene; p.t += dt; const u = p.t / p.dur, studio = this.mode === 'studio';
    const ease = x => x * x * (3 - 2 * x), tgt = studio && this.hero ? new THREE.Vector3(0, this.hero.cy, 0) : new THREE.Vector3(this.cg.tx, this.cg.ty, this.cg.tz);
    p.sl.position.set(tgt.x - p.R * 0.5, tgt.y + p.R * 4.5, tgt.z + p.R * 1.5); p.sl.target.position.copy(tgt);
    p.sl.intensity = 2.6 * ease(Math.min(1, p.t / 0.7)) * (1 - ease(srClamp((p.t - p.dur + 0.8) / 0.8, 0, 1)));
    p.spin = 0.7 + 8 * Math.pow(Math.max(0, 1 - p.t / 2.6), 2);
    if (studio) this.presZoom = 1.9 - 1.0 * ease(Math.min(1, p.t / 1.6)) - 0.12 * ease(srClamp((p.t - 1.6) / 3, 0, 1));
    else { this.cg.rad = p.base * (1.4 - 0.4 * ease(Math.min(1, p.t / 1.6)) - 0.1 * ease(srClamp((p.t - 1.6) / 3, 0, 1))); this.cg.az += dt * 0.55 * (1 - 0.5 * u); }
    if (!p.burst && p.t > 1.1) { p.burst = true; for (let i = 0; i < p.N; i++) { const a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), s = (0.8 + Math.random() * 1.6) * p.R * 1.2; p.vel[i * 3] = Math.sin(b) * Math.cos(a) * s; p.vel[i * 3 + 1] = Math.cos(b) * s * 0.8 + p.R * 0.4; p.vel[i * 3 + 2] = Math.sin(b) * Math.sin(a) * s; p.pos[i * 3] = tgt.x; p.pos[i * 3 + 1] = tgt.y; p.pos[i * 3 + 2] = tgt.z; } }
    if (p.burst) { for (let i = 0; i < p.N; i++) { p.vel[i * 3 + 1] -= p.R * 0.9 * dt; for (let k = 0; k < 3; k++) { p.vel[i * 3 + k] *= 0.985; p.pos[i * 3 + k] += p.vel[i * 3 + k] * dt; } } p.pts.geometry.attributes.position.needsUpdate = true; p.pts.material.opacity = Math.max(0, 1 - (p.t - 1.1) / 2.8); }
    if (p.t >= p.dur) { S.remove(p.sl); S.remove(p.sl.target); S.remove(p.pts); p.pts.geometry.dispose(); p.pts.material.dispose(); this.pres = null; if (studio) this.presZoom = 1; else this.camPreset(p.saved); p.resolve(); }
  }
}
