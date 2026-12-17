// ---- Grafik-Update: Qualitätsstufen, Wolken, Sonne/Mond, Sterne, Auto-Reflexionen -----
// Wird nach scene.js geladen und umhüllt buildWorld / updateWeather / applyGfx / finishMat / gfxHtml / bindGfx.
const GFXQ = [
  { id: 0, de: 'Niedrig', en: 'Low',    scale: 70,  shadow: 0, crowd: 0, clouds: 0,  refl: 0, smap: 1024, stars: 0   },
  { id: 1, de: 'Mittel',  en: 'Medium', scale: 85,  shadow: 1, crowd: 1, clouds: 8,  refl: 0, smap: 1024, stars: 300 },
  { id: 2, de: 'Hoch',    en: 'High',   scale: 100, shadow: 1, crowd: 2, clouds: 16, refl: 1, smap: 2048, stars: 700 },
  { id: 3, de: 'Ultra',   en: 'Ultra',  scale: 100, shadow: 1, crowd: 2, clouds: 28, refl: 1, smap: 4096, stars: 1400 },
];
if (OPT.gfxq == null) OPT.gfxq = 2;
function gfxQ() { return GFXQ[Math.max(0, Math.min(3, OPT.gfxq | 0))]; }

// Weiche Wolken-Textur (einmal erzeugt, geteilt)
let _gfxCloudTex = null, _gfxGlowTex = null;
function gfxCloudTex() {
  if (_gfxCloudTex) return _gfxCloudTex;
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  const r = rng(4242);
  for (let i = 0; i < 16; i++) {
    const x = 40 + r() * 176, y = 50 + r() * 34 - (i % 3) * 6, rad = 22 + r() * 30;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
  }
  _gfxCloudTex = new THREE.CanvasTexture(c); return _gfxCloudTex;
}
function gfxGlowTex() {
  if (_gfxGlowTex) return _gfxGlowTex;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.12, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.22, 'rgba(255,255,255,0.35)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  _gfxGlowTex = new THREE.CanvasTexture(c); return _gfxGlowTex;
}
const GFX_TINT = { day: [1, 1, 1], dusk: [1, 0.66, 0.5], night: [0.16, 0.2, 0.34] };
const GFX_SUN = { day: { dir: [-0.37, 0.87, 0.31], col: 0xfff3d2, size: 520, op: 0.95 }, dusk: { dir: [-0.82, 0.16, 0.55], col: 0xff8a45, size: 1150, op: 1 }, night: { dir: [0.45, 0.62, -0.64], col: 0xcfdcff, size: 300, op: 0.9 } };

function gfxBuildSky() {
  const W = SC.W; if (!W) return; const q = gfxQ(), tod = window.__tod || 'day';
  const grp = new THREE.Group(); grp.name = 'gfxSky'; W.gfx = { grp, clouds: [], tint: new THREE.Color(), t: 0 };
  // Sonne bzw. Mond mit Glow
  const sd = GFX_SUN[tod] || GFX_SUN.day, d = new THREE.Vector3(sd.dir[0], sd.dir[1], sd.dir[2]).normalize();
  const mk = (size, col, op) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: gfxGlowTex(), color: col, transparent: true, opacity: op, depthWrite: false, depthTest: false, fog: false, blending: THREE.AdditiveBlending })); m.scale.set(size, size, 1); m.position.copy(d).multiplyScalar(4200); m.renderOrder = -9; return m; };
  W.gfx.sun = mk(sd.size, sd.col, sd.op); W.gfx.halo = mk(sd.size * 4.2, sd.col, sd.op * 0.28); grp.add(W.gfx.halo, W.gfx.sun); W.gfx.sunDir = d;
  // Sterne bei Nacht
  if (tod === 'night' && q.stars) {
    const p = []; const r = rng(777); for (let i = 0; i < q.stars; i++) { const a = r() * 6.283, e = Math.acos(r() * 0.92 + 0.08) * 0.5 * Math.PI / 1.1, R = 4400; p.push(Math.sin(e) * Math.cos(a) * R, Math.cos(e) * R, Math.sin(e) * Math.sin(a) * R); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    W.gfx.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0.85, fog: false, depthWrite: false })); W.gfx.stars.renderOrder = -10; grp.add(W.gfx.stars);
  }
  // Wolken
  const r = rng((window.__trkIdx || 3) * 313 + 9);
  for (let i = 0; i < q.clouds; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: gfxCloudTex(), transparent: true, opacity: 0.8, depthWrite: false, fog: false }));
    const a = r() * 6.2832, rad = 1800 + r() * 2600, h = 520 + r() * 640, w = 1100 + r() * 1500;
    sp.scale.set(w, w * (0.28 + r() * 0.12), 1); sp.position.set(Math.cos(a) * rad, h, Math.sin(a) * rad); sp.renderOrder = -8;
    sp.userData = { a, rad, h, sp: 0.4 + r() * 0.9 }; grp.add(sp); W.gfx.clouds.push(sp);
  }
  SC.scene.add(grp);
}
const _gfxBW = buildWorld;
buildWorld = function (trk, tdef) {
  window.__trkIdx = tdef.idx; _gfxBW(trk, tdef);
  try { gfxBuildSky(); } catch (e) { /* Grafik-Zusatz darf das Rennen nie stoppen */ }
};
const _gfxDW = disposeWorld;
disposeWorld = function () {
  const W = SC.W;
  if (W && W.gfx) { const g = W.gfx; SC.scene.remove(g.grp); g.grp.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); W.gfx = null; }
  _gfxDW();
};
const _gfxUW = updateWeather;
updateWeather = function (dt, spd) {
  _gfxUW(dt, spd);
  const W = SC.W; if (!W || !W.gfx) return; const G = W.gfx, tod = window.__tod || 'day', wk = W.wxK || 0;
  G.t += dt; G.grp.position.set(SC.cam.position.x, 0, SC.cam.position.z);   // Himmel folgt der Kamera
  const tn = GFX_TINT[tod] || GFX_TINT.day, grey = [0.5, 0.52, 0.56].map(v => v * (tod === 'night' ? 0.3 : tod === 'dusk' ? 0.7 : 1));
  const col = [tn[0] + (grey[0] - tn[0]) * wk, tn[1] + (grey[1] - tn[1]) * wk, tn[2] + (grey[2] - tn[2]) * wk];
  const op = Math.min(0.97, 0.7 + wk * 0.27);
  G.clouds.forEach(c => { const u = c.userData; u.a += dt * 0.0016 * u.sp * (1 + (typeof WX !== 'undefined' ? WX.rain : 0) * 2); c.position.set(Math.cos(u.a) * u.rad, u.h * (1 - 0.28 * wk), Math.sin(u.a) * u.rad); c.material.color.setRGB(col[0], col[1], col[2]); c.material.opacity = op; });
  const vis = 1 - clamp(wk * 1.3, 0, 1); G.sun.material.opacity = (GFX_SUN[tod] || GFX_SUN.day).op * vis; G.halo.material.opacity = (GFX_SUN[tod] || GFX_SUN.day).op * 0.28 * vis;
  if (G.stars) G.stars.material.opacity = 0.85 * vis;
};
const _gfxAG = applyGfx;
applyGfx = function () {
  _gfxAG(); const w = SC.W, q = gfxQ();
  if (w && w.sun && w.sun.shadow) { w.sun.shadow.mapSize.set(q.smap, q.smap); if (w.sun.shadow.map) { w.sun.shadow.map.dispose(); w.sun.shadow.map = null; } }
  if (w && w.group) gfxReflect(w.group);
  if (typeof cars !== 'undefined' && cars) cars.forEach(c => { if (c.obj) gfxReflect(c.obj); });
};
// Lackglanz: Standard-Lackierung bekommt eine Umgebungsspiegelung (ab Stufe Hoch)
function gfxReflect(root) {
  const on = gfxQ().refl, env = envCube();
  root.traverse(o => { if (!o.isMesh) return; (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m && m.isMeshPhongMaterial && m.userData && m.userData.gfxPaint) { m.envMap = on ? env : null; m.reflectivity = on ? m.userData.gfxPaint : 0; m.needsUpdate = true; } }); });
}
const _gfxFM = finishMat;
finishMat = function (fin, col, map, isSec) {
  const m = _gfxFM(fin, col, map, isSec);
  if (m && m.isMeshPhongMaterial && fin !== 'matte' && fin !== 'holo') { m.userData = m.userData || {}; m.userData.gfxPaint = 0.2; if (gfxQ().refl) { m.envMap = envCube(); m.reflectivity = 0.2; } }
  return m;
};

// ---- Einstellungen ----
function gfxApplyPreset(id) {
  const q = GFXQ[id]; OPT.gfxq = id; OPT.scale = q.scale; OPT.shadow = q.shadow; OPT.crowd = q.crowd; saveOpts(); applyGfx();
}
const _gfxHtml = gfxHtml;
gfxHtml = function () {
  const q = gfxQ();
  return `<div class="arow"><label for="gQual">${MZ('Grafikqualität', 'Graphics quality')}</label><select id="gQual">${GFXQ.map(x => `<option value="${x.id}"${x.id === q.id ? ' selected' : ''}>${MZ(x.de, x.en)}</option>`).join('')}</select><output></output></div>
    <p class="mute">${MZ('Wolken, Sonne/Mond, Sterne, Lackspiegelung und Schattenqualität folgen der Stufe. Auflösung, Schatten und Zuschauerdichte kannst du darunter einzeln anpassen.', 'Clouds, sun/moon, stars, paint reflections and shadow quality follow the level. Resolution, shadows and crowd density can be tuned individually below.')}</p>` + _gfxHtml();
};
const _gfxBind = bindGfx;
bindGfx = function (root) {
  _gfxBind(root);
  const s = $('#gQual', root); if (!s) return;
  s.onchange = e => {
    gfxApplyPreset(+e.target.value);
    const set = (id, v, chk) => { const el = $('#' + id, root); if (el) { if (chk) el.checked = !!v; else el.value = v; } };
    set('gScale', OPT.scale); const o = $('#o_gScale', root); if (o) o.textContent = OPT.scale + '%'; set('gShadow', OPT.shadow, true); set('gCrowd', OPT.crowd);
  };
};
