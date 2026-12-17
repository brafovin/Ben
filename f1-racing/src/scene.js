// ---- 3D-Szene (three.js) -----------------------------------------------------
// Weltkoordinaten: Spiel (x, y) wird zu three (x, 0, z=y). 1 m = 8 Einheiten.
const SC = { r: null, scene: null, cam: null, W: null, camHead: 0, camMode: -1, shot: -1 };

const THEMES = {
  day:   { sky: ['#4f86c6', '#9fc2e6', '#dfe9f2'], fog: 0xc9d9e8, fn: 1100, ff: 5200, sun: 0xfff1d6, si: 0.95, hs: 0xe4efff, hg: 0x5b6c4b, hi: 0.9, lamp: false },
  dusk:  { sky: ['#27386c', '#c9716a', '#f1b77a'], fog: 0xc79278, fn: 900, ff: 4600, sun: 0xffb27a, si: 0.75, hs: 0xffcfa6, hg: 0x4a3c44, hi: 0.7, lamp: true },
  night: { sky: ['#03050d', '#0a1330', '#1b2a52'], fog: 0x0a1226, fn: 500, ff: 3200, sun: 0xaec6ff, si: 0.5, hs: 0x7e94d0, hg: 0x1d2438, hi: 0.7, lamp: true },
};
const GROUND = { green: 0x4f8a3e, mix: 0x6c8b47, desert: 0xc7b07f, city: 0x69776a };

function canvasTex(w, h, fn, rx, ry) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (rx) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry || rx); }
  t.anisotropy = 4;
  return t;
}
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function initScene(canvas) {
  SC.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  SC.scene = new THREE.Scene();
  SC.cam = new THREE.PerspectiveCamera(68, 1, 1, 9000);
  SC.scene.add(SC.cam);
}
function resize3D(w, h, dpr) {
  SC.r.setPixelRatio(Math.min(dpr, 1.75) * ((typeof OPT !== "undefined" ? OPT.scale : 100) / 100)); SC.r.setSize(w, h, false);
  SC.cam.aspect = w / h; SC.cam.updateProjectionMatrix();
}

function disposeWorld() {
  if (!SC.W) return;
  if (SC.W.rain) { SC.cam.remove(SC.W.rain.mesh); SC.W.rain.mesh.geometry.dispose(); SC.W.rain.mesh.material.dispose(); }
  SC.r.domElement.style.filter = '';
  SC.scene.remove(SC.W.group);
  SC.W.group.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.map) m.map.dispose(); if (m.emissiveMap) m.emissiveMap.dispose(); m.dispose(); });
  });
  if (SC.scene.background && SC.scene.background.dispose) SC.scene.background.dispose();
  SC.W = null;
}

// ---- Geometrie-Helfer --------------------------------------------------------
function flatRibbon(trk, o) {
  const N = trk.N, st = o.step || 2, pos = [], uv = [], col = [], idx = [];
  const n = Math.floor((o.i1 - o.i0) / st);
  for (let k = 0; k <= n; k++) {
    const i = o.i0 + k * st, ii = ((i % N) + N) % N;
    const a = o.fA(i), b = o.fB(i);
    pos.push(trk.x[ii] + trk.nx[ii] * a, o.y, trk.y[ii] + trk.ny[ii] * a, trk.x[ii] + trk.nx[ii] * b, o.y, trk.y[ii] + trk.ny[ii] * b);
    const v = i * trk.ds / (o.vs || 64);
    uv.push(0, v, 1, v);
    if (o.col) { const c = o.col(k); col.push(c[0], c[1], c[2], c[0], c[1], c[2]); }
    if (k < n && !(o.skip && o.skip(i))) { const a0 = 2 * k; idx.push(a0, a0 + 1, a0 + 2, a0 + 1, a0 + 3, a0 + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (o.col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, o.mat); m.frustumCulled = false;
  return m;
}
function wallRibbon(trk, o) { // senkrechte Wand bei Querabstand lat
  const N = trk.N, st = o.step || 3, pos = [], col = [], idx = [];
  const n = Math.floor(N / st);
  for (let k = 0; k <= n; k++) {
    const i = k * st, ii = i % N;
    const x = trk.x[ii] + trk.nx[ii] * o.lat, z = trk.y[ii] + trk.ny[ii] * o.lat;
    pos.push(x, 0.05, z, x, o.h, z);
    const c = k % 2 ? [0.83, 0.14, 0.17] : [0.93, 0.94, 0.96];
    col.push(c[0], c[1], c[2], c[0], c[1], c[2]);
    if (k < n && !(o.skip && o.skip(i))) { const a0 = 2 * k; idx.push(a0, a0 + 1, a0 + 2, a0 + 1, a0 + 3, a0 + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.frustumCulled = false;
  return m;
}

function makeHash(trk) {
  const cell = 500, map = new Map();
  for (let i = 0; i < trk.N; i += 3) {
    const k = Math.floor(trk.x[i] / cell) * 1000 + Math.floor(trk.y[i] / cell);
    let a = map.get(k); if (!a) { a = []; map.set(k, a); } a.push(i);
  }
  return {
    near(x, z, R, skipArc, fromI) { // kleinster Abstand zur Mittellinie (optional nur fremde Abschnitte)
      let best = 1e9; const cx = Math.floor(x / cell), cz = Math.floor(z / cell), r = Math.ceil(R / cell);
      for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) {
        const l = map.get((cx + a) * 1000 + cz + b); if (!l) continue;
        for (let q = 0; q < l.length; q++) {
          const i = l[q];
          if (skipArc) { let d = Math.abs(i - fromI); d = Math.min(d, trk.N - d); if (d * trk.ds < skipArc) continue; }
          const dx = x - trk.x[i], dz = z - trk.y[i], d2 = dx * dx + dz * dz;
          if (d2 < best) best = d2;
        }
      }
      return Math.sqrt(best);
    },
  };
}

// ---- Welt aufbauen -----------------------------------------------------------
function buildWorld(trk, tdef) {
  disposeWorld();
  window.__tod = tdef.tod;
  const th = THEMES[tdef.tod], N = trk.N, ds = trk.ds, w2 = trk.w / 2;
  const g = new THREE.Group(); SC.scene.add(g);
  const rand = rng(tdef.idx * 7919 + 13);
  const W = { group: g, lights: [], glows: [], ltT: [0, 0, 0, 0, 0], ltV: [0, 0, 0, 0, 0], crew: [], th };
  SC.W = W;

  // Himmel, Nebel, Licht
  SC.scene.background = canvasTex(4, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, th.sky[0]); gr.addColorStop(0.62, th.sky[1]); gr.addColorStop(1, th.sky[2]); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
  SC.scene.fog = new THREE.Fog(th.fog, th.fn, th.ff);
  const sun = new THREE.DirectionalLight(th.sun, th.si); sun.position.set(-300, 700, 250); g.add(sun);
  const hemi = new THREE.HemisphereLight(th.hs, th.hg, th.hi); g.add(hemi); W.sun = sun; W.hemi = hemi; W.wxK = 0; W.pudA = 0;

  // Boden
  const cx = trk.width / 2, cz = trk.height / 2, GS = Math.max(trk.width, trk.height) + 9000;
  const gt = canvasTex(128, 128, (c, w, h) => {
    const base = '#' + GROUND[tdef.env].toString(16).padStart(6, '0'); c.fillStyle = base; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${rand() < .5 ? '255,255,255' : '0,0,0'},${0.03 + rand() * 0.05})`; c.fillRect(rand() * w, rand() * h, 2 + rand() * 4, 2 + rand() * 4); }
  }, GS / 260);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(GS, GS), new THREE.MeshLambertMaterial({ map: gt }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(cx, 0, cz); g.add(ground);

  // Streckenfläche
  const asphaltTex = canvasTex(128, 256, (c, w, h) => {
    c.fillStyle = '#3a3d45'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1600; i++) { c.fillStyle = `rgba(${rand() < .5 ? '255,255,255' : '0,0,0'},${0.03 + rand() * 0.06})`; c.fillRect(rand() * w, rand() * h, 1 + rand() * 2, 1 + rand() * 2); }
    c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(w * 0.3, 0, w * 0.4, h);
    c.fillStyle = '#e8e8ec'; c.fillRect(w * 0.012, 0, w * 0.022, h); c.fillRect(w * 0.966, 0, w * 0.022, h);
  }, 1, 1);
  asphaltTex.wrapS = asphaltTex.wrapT = THREE.RepeatWrapping;
  const asphalt = flatRibbon(trk, { i0: 0, i1: N, step: 2, fA: () => -w2, fB: () => w2, y: 0.08, mat: W.asphaltMat = new THREE.MeshPhongMaterial({ map: asphaltTex, shininess: 70, specular: 0x000000 }), vs: 70 });
  g.add(asphalt);
  const kerbMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const kc = k => k % 2 ? [0.84, 0.14, 0.17] : [0.95, 0.95, 0.96];
  g.add(flatRibbon(trk, { i0: 0, i1: N, step: 2, fA: () => w2, fB: () => w2 + KERB, y: 0.1, mat: kerbMat, col: kc }));
  g.add(flatRibbon(trk, { i0: 0, i1: N, step: 2, fA: () => -w2 - KERB, fB: () => -w2, y: 0.1, mat: kerbMat, col: kc }));

  // Nähe zu fremden Streckenteilen (Kreuzungen) -> keine Wände/Kies dort
  const hash = makeHash(trk);
  const R0 = w2 + WALL + 40, nearOther = new Uint8Array(N);
  for (let i = 0; i < N; i += 2) { const d = hash.near(trk.x[i], trk.y[i], R0, 1600, i); if (d < R0) { nearOther[i] = 1; nearOther[(i + 1) % N] = 1; } }
  const skipNear = i => nearOther[((i % N) + N) % N] === 1;
  const inPit = i => { const s = relS(trk, ((i % N) + N) % N); return s > PIT.sIn - 40 && s < PIT.sOut + 40; };
  const sandMat = new THREE.MeshLambertMaterial({ color: tdef.env === 'desert' ? 0xd9c28f : 0xc9b68c });
  g.add(flatRibbon(trk, { i0: 0, i1: N, step: 3, fA: () => w2 + GRASS_END, fB: () => w2 + WALL, y: 0.04, mat: sandMat, skip: skipNear, vs: 200 }));
  g.add(flatRibbon(trk, { i0: 0, i1: N, step: 3, fA: () => -w2 - WALL, fB: () => -w2 - GRASS_END, y: 0.04, mat: sandMat, skip: skipNear, vs: 200 }));
  g.add(wallRibbon(trk, { lat: w2 + WALL, h: 8, skip: i => skipNear(i) }));
  g.add(wallRibbon(trk, { lat: -w2 - WALL, h: 8, skip: skipNear }));

  // Start/Ziel
  const i0 = 0, sx = trk.x[i0], sz = trk.y[i0];
  const sl = new THREE.Group(); sl.position.set(sx, 0.14, sz); sl.rotation.y = -trk.th[i0]; g.add(sl);
  const chk = canvasTex(64, 64, (c, w, h) => { for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) { c.fillStyle = (a + b) % 2 ? '#101010' : '#f6f6f6'; c.fillRect(a * 8, b * 8, 8, 8); } }, 1, 1);
  chk.repeat.set(2, Math.max(2, Math.round(trk.w / 8)));
  const sline = new THREE.Mesh(new THREE.PlaneGeometry(16, trk.w), new THREE.MeshBasicMaterial({ map: chk })); sline.rotation.x = -Math.PI / 2; sl.add(sline);
  // Ampelbrücke
  const metal = new THREE.MeshLambertMaterial({ color: 0x2b2e36 });
  for (const sgn of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(4, 52, 4), metal); p.position.set(-2, 26, sgn * (w2 + 14)); sl.add(p); }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(8, 9, trk.w + 36), metal); beam.position.set(-2, 52, 0); sl.add(beam);
  const banner = canvasTex(512, 64, (c, w, h) => { c.fillStyle = '#111'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd60a'; c.font = '700 40px Impact, "Arial Narrow", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('GRAND PRIX 2026', w / 2, h / 2 + 2); });
  const bn = new THREE.Mesh(new THREE.PlaneGeometry(trk.w * 0.9, 9), new THREE.MeshBasicMaterial({ map: banner })); bn.position.set(-6.1, 52, 0); bn.rotation.y = Math.PI / 2; sl.add(bn);
  const bn2 = bn.clone(); bn2.position.x = 2.1; bn2.rotation.y = -Math.PI / 2; sl.add(bn2);
  const hous = new THREE.Mesh(new THREE.BoxGeometry(3, 6, 5 * 11 + 6), new THREE.MeshLambertMaterial({ color: 0x0b0b0e })); hous.position.set(-6, 43, 0); sl.add(hous);
  for (let k = 0; k < 5; k++) {
    const m = new THREE.MeshBasicMaterial({ color: 0x330806 });
    const b = new THREE.Mesh(new THREE.SphereGeometry(3.4, 12, 8), m); b.position.set(-8, 43, (k - 2) * 11); sl.add(b); W.lights.push(m);
    const gm = new THREE.MeshBasicMaterial({ color: 0xff3a22, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }), gl = new THREE.Mesh(new THREE.SphereGeometry(8, 10, 8), gm); gl.position.copy(b.position); sl.add(gl); W.glows.push(gm); b.userData.glow = gl;
  }
  // Startaufstellung markieren
  const lp = [];
  for (let i = 0; i < 22; i++) {
    const row = Math.floor(i / 2), side = i % 2 ? 1 : -1, s = 70 + row * 56 + (side > 0 ? 28 : 0);
    const li = (((N - Math.round(s / ds)) % N) + N) % N, lat = side * trk.w * 0.2;
    const px = trk.x[li] + trk.nx[li] * lat, pz = trk.y[li] + trk.ny[li] * lat, a = trk.th[li], c = Math.cos(a), sn = Math.sin(a), nx = -sn, nz = c;
    const P = (f, r) => [px + c * f + nx * r, 0.16, pz + sn * f + nz * r];
    [[P(-26, -13), P(-26, 13)], [P(-26, -13), P(-18, -13)], [P(-26, 13), P(-18, 13)]].forEach(sg => lp.push(...sg[0], ...sg[1]));
  }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
  g.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xffffff })));

  buildPit(W, trk, tdef, g);
  buildScenery(W, trk, tdef, g, hash, nearOther, rand, th);
  // Wasserlachen (nur sichtbar bei Starkregen)
  W.pudMat = new THREE.MeshPhongMaterial({ color: 0x1a2a46, transparent: true, opacity: 0, shininess: 160, specular: 0xaabbdd, depthWrite: false });
  for (const p of (WX.puddles || [])) {
    const a = Math.floor(p.s0 / ds), b = Math.floor(p.s1 / ds);
    g.add(flatRibbon(trk, { i0: a, i1: b, step: 2, fA: () => -w2 * 0.92, fB: () => w2 * 0.92, y: 0.16, mat: W.pudMat, vs: 200 }));
  }
  makeRain(W);
  W.sc = makeSCModel(); g.add(W.sc); W.sc.visible = false;
  return W;
}

// ---- Boxengasse und Garagen --------------------------------------------------
function buildPit(W, trk, tdef, g) {
  const N = trk.N, ds = trk.ds, w2 = trk.w / 2, P = w2 + PIT.laneOff;
  const i0 = Math.round(PIT.sIn / ds), i1 = Math.round(PIT.sOut / ds);
  const padMat = new THREE.MeshLambertMaterial({ color: 0x70737c });
  // Vorfeld (befestigt) vom Kerb bis zur Wand
  g.add(flatRibbon(trk, { i0: i0 + 40, i1: i1 - 20, step: 2, fA: i => w2 + KERB + 2, fB: () => w2 + WALL - 14, y: 0.06, mat: padMat, vs: 200 }));
  const laneTex = canvasTex(64, 64, (c, w, h) => { c.fillStyle = '#4a4d56'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8e8ec'; c.fillRect(0, 0, 3, h); c.fillStyle = '#ffd60a'; c.fillRect(w / 2 - 1, 0, 2, 24); c.fillRect(w - 3, 0, 3, h); }, 1, 1);
  laneTex.wrapS = laneTex.wrapT = THREE.RepeatWrapping;
  const laneMat = new THREE.MeshLambertMaterial({ map: laneTex });
  g.add(flatRibbon(trk, { i0, i1, step: 2, fA: i => pitLatAt(trk, relS(trk, ((i % N) + N) % N)) - 22, fB: i => pitLatAt(trk, relS(trk, ((i % N) + N) % N)) + 22, y: 0.12, mat: laneMat, vs: 44,
    skip: i => { const s = relS(trk, ((i % N) + N) % N); return pitLatAt(trk, s) - 22 < w2 + KERB; } }));
  // Boxenmauer
  const wall = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xcfd2d8 }));
  const shared = {};
  TEAMS.forEach((team, ti) => {
    const sMid = PIT.spot0 + (2 * ti + 0.5) * PIT.spotGap, ii = (((Math.round(sMid / ds)) % N) + N) % N;
    const lat = w2 + PIT.laneOff + PIT.workOff + 44;
    const gr = new THREE.Group(); gr.position.set(trk.x[ii] + trk.nx[ii] * lat, 0, trk.y[ii] + trk.ny[ii] * lat); gr.rotation.y = -trk.th[ii]; g.add(gr);
    const body = new THREE.Mesh(new THREE.BoxGeometry(98, 40, 28), new THREE.MeshLambertMaterial({ color: 0x23262e })); body.position.y = 20; gr.add(body);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(100, 3, 30), new THREE.MeshLambertMaterial({ color: new THREE.Color(team.color) })); roof.position.y = 41.5; gr.add(roof);
    const sign = canvasTex(256, 40, (c, w, h) => { c.fillStyle = team.color; c.fillRect(0, 0, w, h); c.fillStyle = lum(team.color) > 0.55 ? '#111' : '#fff'; c.font = '800 28px Impact, "Arial Narrow", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(team.short.toUpperCase(), w / 2, h / 2 + 1); });
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(64, 10), new THREE.MeshBasicMaterial({ map: sign })); sg.position.set(0, 33, -14.2); sg.rotation.y = Math.PI; gr.add(sg);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(86, 22), new THREE.MeshBasicMaterial({ color: 0x07080b })); door.position.set(0, 12, -14.15); door.rotation.y = Math.PI; gr.add(door);
    // Crew je Fahrzeug
    for (let d = 0; d < 2; d++) {
      const slot = 2 * ti + d, s = PIT.spot0 + slot * PIT.spotGap, jj = (((Math.round(s / ds)) % N) + N) % N;
      const cg = new THREE.Group(); cg.position.set(trk.x[jj] + trk.nx[jj] * (w2 + PIT.laneOff + PIT.workOff + 22), 0, trk.y[jj] + trk.ny[jj] * (w2 + PIT.laneOff + PIT.workOff + 22)); cg.rotation.y = -trk.th[jj]; g.add(cg);
      const bm = new THREE.MeshLambertMaterial({ color: new THREE.Color(team.color) }), hm = new THREE.MeshLambertMaterial({ color: 0xf0f0f4 });
      const men = [];
      for (let k = 0; k < 4; k++) {
        const man = new THREE.Group();
        const b = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.8, 10, 6), bm); b.position.y = 5; man.add(b);
        const h = new THREE.Mesh(new THREE.SphereGeometry(2.1, 7, 5), hm); h.position.y = 11.6; man.add(h);
        man.position.set(k < 2 ? -13 : 13, 0, (k % 2 ? 1 : -1) * 4 - 6); man.userData.base = man.position.clone(); cg.add(man); men.push(man);
      }
      W.crew[slot] = men;
    }
  });
}

// ---- Umgebung: Bäume, Häuser, Tribünen, Zuschauer, Lampen -----------------------
function buildScenery(W, trk, tdef, g, hash, nearOther, rand, th) {
  const N = trk.N, w2 = trk.w / 2, env = tdef.env, tmp = new THREE.Object3D(), night = tdef.tod === 'night';
  const out = w2 + WALL;
  // zufälliger Punkt neben der Strecke; gap = Abstand hinter der Bande
  const spot = (gapMin, gapMax, needClear) => {
    for (let t = 0; t < 14; t++) {
      const i = Math.floor(rand() * N), sg = rand() < 0.5 ? -1 : 1, gap = gapMin + rand() * (gapMax - gapMin);
      const lat = sg * (out + gap), x = trk.x[i] + trk.nx[i] * lat, z = trk.y[i] + trk.ny[i] * lat;
      const s = relS(trk, i);
      if (sg > 0 && s > PIT.sIn - 80 && s < PIT.sOut + 80 && gap < 140) continue;
      const d = hash.near(x, z, out + gapMax + 200);
      if (d < out + gap - 10 || d < out + (needClear || 0)) continue;
      return { x, z, i, sg, th: trk.th[i] };
    }
    return null;
  };
  // Bäume
  const nTrees = { green: 2600, mix: 1600, desert: 260, city: 380 }[env];
  const trunkG = new THREE.CylinderGeometry(1.3, 1.9, 30, 5); trunkG.translate(0, 15, 0);
  const coneG = new THREE.ConeGeometry(15, 58, 7); coneG.translate(0, 29 + 22, 0);
  const ballG = new THREE.SphereGeometry(17, 7, 6); ballG.scale(1, 1.15, 1); ballG.translate(0, 30 + 14, 0);
  const trunk = new THREE.InstancedMesh(trunkG, new THREE.MeshLambertMaterial({ color: 0x5a3f2a }), nTrees);
  const cone = new THREE.InstancedMesh(coneG, new THREE.MeshLambertMaterial({ color: 0xffffff }), nTrees);
  const ball = new THREE.InstancedMesh(ballG, new THREE.MeshLambertMaterial({ color: 0xffffff }), nTrees);
  let nc = 0, nb = 0, nt = 0; const col = new THREE.Color();
  for (let k = 0; k < nTrees; k++) {
    const p = spot(26, 520 + rand() * 700, 40); if (!p) continue;
    const sc = 0.7 + rand() * 0.8; tmp.position.set(p.x, 0, p.z); tmp.rotation.set(0, rand() * 6, 0); tmp.scale.set(sc, sc * (0.9 + rand() * 0.3), sc); tmp.updateMatrix();
    trunk.setMatrixAt(nt++, tmp.matrix);
    const dry = env === 'desert';
    if (rand() < (dry ? 1 : 0.4) && nb < nTrees) { col.setHSL(dry ? 0.17 : 0.24 + rand() * 0.08, dry ? 0.35 : 0.5, 0.26 + rand() * 0.12); ball.setMatrixAt(nb, tmp.matrix); ball.setColorAt(nb++, col); }
    else { col.setHSL(0.30 + rand() * 0.06, 0.45, 0.17 + rand() * 0.1); cone.setMatrixAt(nc, tmp.matrix); cone.setColorAt(nc++, col); }
  }
  trunk.count = nt; cone.count = nc; ball.count = nb;
  [trunk, cone, ball].forEach(m => { m.frustumCulled = false; g.add(m); });

  // Häuser / Hochhäuser
  const nHouse = { green: 60, mix: 130, desert: 90, city: 260 }[env];
  const winTex = (lit, rows, cols, litProb) => canvasTex(64, 128, (c, w, h) => {
    c.fillStyle = lit ? '#000' : '#cfd3da'; c.fillRect(0, 0, w, h);
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
      const on = rand() < litProb; c.fillStyle = lit ? (on ? '#ffd88a' : '#000') : (on ? '#e9d49a' : '#4b5a70');
      c.fillRect(q * (w / cols) + 3, r * (h / rows) + 3, w / cols - 6, h / rows - 6);
    }
  }, 1, 1);
  const makeBuild = (rows, cols, count, withRoof) => {
    const body = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: 0xffffff, map: winTex(false, rows, cols, 0.35), emissive: night ? 0xffffff : 0x000000, emissiveMap: night ? winTex(true, rows, cols, 0.55) : null }), count);
    const roof = withRoof ? new THREE.InstancedMesh(new THREE.ConeGeometry(0.7071, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: 0xffffff }), count) : null;
    return { body, roof, nb: 0, nr: 0 };
  };
  const houses = makeBuild(3, 4, nHouse, true), towers = makeBuild(24, 6, nHouse, false);
  const placed = [];
  for (let k = 0; k < nHouse; k++) {
    const tall = env === 'city' && rand() < 0.62;
    const wd = tall ? 70 + rand() * 90 : 56 + rand() * 60, dp = tall ? 70 + rand() * 80 : 46 + rand() * 40, ht = tall ? 160 + rand() * 520 : 34 + rand() * 40;
    const p = spot(tall ? 120 : 90, 900, (tall ? 120 : 90) + wd * 0.7); if (!p) continue;
    if (placed.some(q => Math.hypot(q.x - p.x, q.z - p.z) < (q.r + wd) * 0.8)) continue;
    placed.push({ x: p.x, z: p.z, r: wd });
    const B = tall ? towers : houses;
    tmp.position.set(p.x, 0, p.z); tmp.rotation.set(0, -p.th + (rand() < .5 ? 0 : Math.PI / 2), 0); tmp.scale.set(wd, ht, dp); tmp.updateMatrix();
    B.body.setMatrixAt(B.nb, tmp.matrix);
    if (tall) { col.setHSL(0.58 + rand() * 0.1, 0.12, 0.45 + rand() * 0.3); } else { col.setHSL(0.08 + rand() * 0.08, 0.28, 0.62 + rand() * 0.2); }
    B.body.setColorAt(B.nb++, col);
    if (!tall) {
      tmp.position.y = ht; tmp.scale.set(wd * 1.06, 22 + rand() * 14, dp * 1.06); tmp.updateMatrix();
      houses.roof.setMatrixAt(houses.nr, tmp.matrix); col.setHSL(0.02 + rand() * 0.04, 0.5, 0.3 + rand() * 0.1); houses.roof.setColorAt(houses.nr++, col);
    }
  }
  houses.body.count = houses.nb; houses.roof.count = houses.nr; towers.body.count = towers.nb;
  [houses.body, houses.roof, towers.body].forEach(m => { m.frustumCulled = false; g.add(m); });

  // Tribünen
  const crowdTex = canvasTex(256, 64, (c, w, h) => { c.fillStyle = '#555a66'; c.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { c.fillStyle = `hsl(${rand() * 360},${40 + rand() * 40}%,${40 + rand() * 30}%)`; c.fillRect(rand() * w, rand() * h, 4, 5); } }, 1, 1);
  const standMat = new THREE.MeshLambertMaterial({ color: 0x8b909c }), crowdMat = new THREE.MeshLambertMaterial({ map: crowdTex }), roofMat = new THREE.MeshLambertMaterial({ color: 0xe9ebef });
  const standList = [];
  const stand = (x, z, ang, len) => {
    const gr = new THREE.Group(); standList.push({ gr, len }); gr.position.set(x, 0, z); gr.rotation.y = ang; g.add(gr);
    for (let t = 0; t < 6; t++) {
      const d = 12, h = 14 + t * 14;
      const m = new THREE.Mesh(new THREE.BoxGeometry(len, h, d), t === 5 ? standMat : crowdMat); m.position.set(0, h / 2, 6 + t * d); gr.add(m);
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(len + 6, 3, 90), roofMat); roof.position.set(0, 120, 42); gr.add(roof);
    for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(3, 118, 3), standMat); p.position.set(sx * (len / 2 - 3), 59, 82); gr.add(p); }
  };
  const standSpots = [];
  const tryStand = (i, sg) => {
    const lat = sg * (out + 14), x = trk.x[i] + trk.nx[i] * lat, z = trk.y[i] + trk.ny[i] * lat;
    const px = x + trk.nx[i] * sg * 50, pz = z + trk.ny[i] * sg * 50;
    if (hash.near(px, pz, out + 400) < out + 70) return;
    stand(x, z, -trk.th[i] + (sg < 0 ? Math.PI : 0), 180); standSpots.push({ i, sg });
  };
  for (const s of [-330, -130, 120, 330]) { const i = (((Math.round(s / trk.ds)) % N) + N) % N; tryStand(i, -1); if (s > 0 || s < -700) tryStand(i, 1); }
  for (let k = 0; k < 7; k++) { const i = Math.floor(rand() * N); if (nearOther[i]) continue; const s = relS(trk, i); if (s > -900 && s < 900) continue; tryStand(i, rand() < .5 ? -1 : 1); }

  W.crowd = buildCrowd(g, standList, rand); buildAds(g, trk, out, hash, nearOther, rand); buildLandmarks(g, W, trk, tdef, hash, nearOther, out, rand);
  // Zuschauer und Streckenposten
  const nP = 900;
  const pBody = new THREE.InstancedMesh(new THREE.CylinderGeometry(2.1, 2.5, 9, 6).translate(0, 4.5, 0), new THREE.MeshLambertMaterial({ color: 0xffffff }), nP);
  const pHead = new THREE.InstancedMesh(new THREE.SphereGeometry(1.9, 6, 5).translate(0, 10.8, 0), new THREE.MeshLambertMaterial({ color: 0xffffff }), nP);
  let np = 0;
  const addPerson = (x, z, a, marshal) => {
    if (np >= nP) return; const sc = 0.9 + rand() * 0.25;
    tmp.position.set(x, 0, z); tmp.rotation.set(0, a, 0); tmp.scale.set(sc, sc, sc); tmp.updateMatrix();
    pBody.setMatrixAt(np, tmp.matrix); pHead.setMatrixAt(np, tmp.matrix);
    if (marshal) col.set(0xff7a1a); else col.setHSL(rand(), 0.55 + rand() * 0.35, 0.4 + rand() * 0.3);
    pBody.setColorAt(np, col); col.setHSL(0.07 + rand() * 0.03, 0.4, 0.3 + rand() * 0.45); pHead.setColorAt(np, col); np++;
  };
  const crowdAt = (i, sg, cnt, spread) => {
    for (let k = 0; k < cnt; k++) {
      const ii = (i + Math.round((rand() - 0.5) * spread / trk.ds) + N) % N, lat = sg * (out + 7 + rand() * 20);
      const x = trk.x[ii] + trk.nx[ii] * lat, z = trk.y[ii] + trk.ny[ii] * lat;
      if (hash.near(x, z, out + 80) < out + 4) continue;
      addPerson(x, z, rand() * 6.28, false);
    }
  };
  for (const s of [-500, -250, 0, 250, 500]) crowdAt((((Math.round(s / trk.ds)) % N) + N) % N, -1, 55, 300);
  for (let k = 0; k < 16; k++) { const i = Math.floor(rand() * N); if (!nearOther[i]) crowdAt(i, rand() < .5 ? -1 : 1, 18, 160); }
  for (let k = 0; k < 90; k++) { const i = Math.floor(rand() * N); if (nearOther[i]) continue; const sg = rand() < .5 ? -1 : 1, lat = sg * (out + 3); addPerson(trk.x[i] + trk.nx[i] * lat, trk.y[i] + trk.ny[i] * lat, rand() * 6.28, true); }
  pBody.count = np; pHead.count = np;
  [pBody, pHead].forEach(m => { m.frustumCulled = false; g.add(m); });

  // Lampen bei Dämmerung/Nacht
  if (th.lamp) {
    const cnt = Math.floor(N / 26) * 2;
    const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.8, 1, 46, 5).translate(0, 23, 0), new THREE.MeshLambertMaterial({ color: 0x3a3d45 }), cnt);
    const head = new THREE.InstancedMesh(new THREE.SphereGeometry(4.5, 8, 6).translate(0, 48, 0), new THREE.MeshBasicMaterial({ color: night ? 0xfff0c8 : 0xffd9a0 }), cnt);
    let nl = 0;
    for (let i = 0; i < N; i += 26) for (const sg of [-1, 1]) {
      if (nearOther[i]) continue; const lat = sg * (out + 5);
      tmp.position.set(trk.x[i] + trk.nx[i] * lat, 0, trk.y[i] + trk.ny[i] * lat); tmp.rotation.set(0, 0, 0); tmp.scale.set(1, 1, 1); tmp.updateMatrix();
      pole.setMatrixAt(nl, tmp.matrix); head.setMatrixAt(nl++, tmp.matrix);
    }
    pole.count = nl; head.count = nl; [pole, head].forEach(m => { m.frustumCulled = false; g.add(m); });
  }
}

// ---- Fahrzeugmodelle ----------------------------------------------------------
// Jedes Team hat eine eigene Optik: Farben, Nasenform, Seitenkasten, Heckflügel.
// tier 3 = Topautos (viele Details), 2 = Mittelfeld, 1 = einfachere Autos.
const TEAM_LOOK = {
  mercedes: { tier: 3, main: '#c3c9d2', sec: '#14171b', acc: '#00d7c0', trim: '#00d7c0', nose: 'needle', side: 'wide', rw: 'split', suit: '#14171b' },
  mclaren: { tier: 3, main: '#ff8000', sec: '#ff8f1f', acc: '#1d8cff', trim: '#15171c', nose: 'needle', side: 'undercut', rw: 'plain', suit: '#ff8000' },
  ferrari: { tier: 3, main: '#e10600', sec: '#c40500', acc: '#fff200', trim: '#ffffff', nose: 'blunt', side: 'undercut', rw: 'tall', suit: '#e10600' },
  redbull: { tier: 3, main: '#15235a', sec: '#1d3180', acc: '#e10a2d', trim: '#ffcc00', nose: 'spoon', side: 'slab', rw: 'tall', suit: '#15235a' },
  williams: { tier: 2, main: '#0a2a72', sec: '#1e90ff', acc: '#ffffff', trim: '#1e90ff', nose: 'blunt', side: 'wide', rw: 'plain', suit: '#0a2a72' },
  rb: { tier: 2, main: '#f1f4fb', sec: '#2447c7', acc: '#e10a2d', trim: '#2447c7', nose: 'spoon', side: 'undercut', rw: 'split', suit: '#f1f4fb' },
  alpine: { tier: 2, main: '#0a66dc', sec: '#083f94', acc: '#ff6fb5', trim: '#ff6fb5', nose: 'needle', side: 'slab', rw: 'tall', suit: '#0a66dc' },
  aston: { tier: 1, main: '#0a6b4a', sec: '#07452f', acc: '#c8f000', trim: '#c8f000', nose: 'blunt', side: 'slab', rw: 'plain', suit: '#0a6b4a' },
  haas: { tier: 1, main: '#f2f3f5', sec: '#d0102a', acc: '#15161a', trim: '#d0102a', nose: 'needle', side: 'wide', rw: 'split', suit: '#f2f3f5' },
  audi: { tier: 1, main: '#3a3d44', sec: '#cdd2da', acc: '#ff1744', trim: '#ff1744', nose: 'spoon', side: 'undercut', rw: 'plain', suit: '#3a3d44' },
  cadillac: { tier: 1, main: '#101114', sec: '#c9ced6', acc: '#d9b24a', trim: '#d9b24a', nose: 'blunt', side: 'wide', rw: 'tall', suit: '#101114' },
};
const _Y = new THREE.Vector3(0, 1, 0);
function mergeGeoms(list) {
  const gs = list.map(x => x.index ? x.toNonIndexed() : x); let n = 0; gs.forEach(x => n += x.attributes.position.count);
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0;
  gs.forEach(x => { P.set(x.attributes.position.array, o * 3); N.set(x.attributes.normal.array, o * 3); U.set(x.attributes.uv.array, o * 2); o += x.attributes.position.count; });
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); r.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  return r;
}
function makeCarModel(c, isPlayer, noAttach) {
  const g = new THREE.Group();
  const lv = c.livery ? livNorm(c.livery) : null;
  const L0 = (c.cc && c.cc.look) || TEAM_LOOK[c.team && c.team.id] || { tier: 1, main: c.color || '#cccccc', sec: c.color || '#cccccc', acc: c.accent || '#ffffff', trim: '#ffffff', nose: 'needle', side: 'wide', rw: 'plain', suit: c.color || '#cccccc' };
  const L = Object.assign({}, L0); if (lv) { L.main = lv.main; L.sec = lv.sec; L.acc = lv.acc; L.trim = lv.acc; L.suit = lv.main; }
  const T = L.tier;
  const fin = lv ? lv.fin : 'gloss';
  const useTex = !!lv && (lv.pat !== 'none' || lv.grad || fin === 'carbon' || fin === 'holo' || !!lv.logo || (lv.stk && lv.stk.length > 0));
  const mBody = finishMat(fin, L.main, useTex ? liveryTexture(lv) : null);
  const mSec = finishMat(fin, L.sec, fin === 'carbon' ? carbonTexture() : null, true);
  const mAcc = new THREE.MeshPhongMaterial({ color: new THREE.Color(L.acc), shininess: 50 });
  const mTrim = new THREE.MeshPhongMaterial({ color: new THREE.Color(L.trim), shininess: 50 });
  const mDark = new THREE.MeshLambertMaterial({ color: 0x131418 });
  const mCarb = new THREE.MeshPhongMaterial({ color: 0x24262c, shininess: 40, specular: 0x333333 });
  const mTi = new THREE.MeshPhongMaterial({ color: 0x3a3d45, shininess: 90, specular: 0x888888 });
  const mTyre = new THREE.MeshLambertMaterial({ color: 0x0e0e10 });
  const mSuit = new THREE.MeshLambertMaterial({ color: new THREE.Color(L.suit) });
  const fxList = [];
  if (lv && lv.fx === 'pulse') fxList.push({ k: 'pulse', mats: [mAcc, mTrim], cols: [new THREE.Color(L.acc), new THREE.Color(L.trim)] });
  if (lv && lv.fx === 'rainbow') fxList.push({ k: 'rainbow', mats: [mAcc, mTrim] });
  if (fin === 'holo') fxList.push({ k: 'holo', mats: [mBody] });
  const mGlass = new THREE.MeshPhongMaterial({ color: 0x0b0c10, shininess: 140, specular: 0xffffff });
  const mRain = new THREE.MeshBasicMaterial({ color: 0xff2a1f });
  // statische Teile werden pro Material zu einem Mesh verschmolzen (schnell)
  const bk = new Map(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  const push = (geo, mat) => { let b = bk.get(mat); if (!b) { b = { mat, list: [] }; bk.set(mat, b); } b.list.push(geo); };
  const add = (geo, mat, x, y, z, rot, sc) => { _e.set(rot ? rot[0] : 0, rot ? rot[1] : 0, rot ? rot[2] : 0); _q.setFromEuler(_e); _p.set(x, y, z); _s.set(sc ? sc[0] : 1, sc ? sc[1] : 1, sc ? sc[2] : 1); _m.compose(_p, _q, _s); geo.applyMatrix4(_m); push(geo, mat); };
  const box = (w, h, d, x, y, z, m, rot) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z, rot);
  const cylX = (rt, rb, len, x, y, z, m, sc) => add(new THREE.CylinderGeometry(rt, rb, len, 10), m, x, y, z, [0, 0, -Math.PI / 2], sc); // Achse nach +x, sc = [hoehe, laenge, breite]
  const sph = (r, x, y, z, m, sc) => add(new THREE.SphereGeometry(r, 10, 8), m, x, y, z, null, sc);
  const tube = (p, q, r, m, seg) => { const a = new THREE.Vector3(p[0], p[1], p[2]), b = new THREE.Vector3(q[0], q[1], q[2]), d = b.clone().sub(a), len = d.length(); const geo = new THREE.CylinderGeometry(r, r, len, seg || 6); _q.setFromUnitVectors(_Y, d.normalize()); _p.copy(a).add(b).multiplyScalar(0.5); _m.compose(_p, _q, _s.set(1, 1, 1)); geo.applyMatrix4(_m); push(geo, m); };
  const dyn = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; };

  // Unterboden, Diffusor, Bodenkanten
  box(38, 0.8, 14.5, 0, 1.3, 0, mDark);
  if (T >= 2) { box(30, 0.25, 16.6, -2, 1.6, 0, mCarb); box(9, 0.5, 11, -20.5, 2.5, 0, mCarb, [0, 0, 0.3]); }
  if (T >= 3) { box(30, 0.2, 0.45, -2, 1.78, 8.3, mAcc); box(30, 0.2, 0.45, -2, 1.78, -8.3, mAcc); for (const z of [-3.6, -1.8, 1.8, 3.6]) box(8, 1.4, 0.22, -20.5, 2.6, z, mCarb, [0, 0, 0.3]); }
  // Monocoque + Nase
  cylX(1.5, 3.3, 24, 3, 4.2, 0, mBody, [0.78, 1, 0.92]);
  const nz = L.nose === 'spoon' ? 1.45 : 1, nr = L.nose === 'blunt' ? 1.25 : L.nose === 'spoon' ? 0.9 : 0.62, nl = L.nose === 'blunt' ? 18 : 20;
  cylX(nr, 2.3, nl, 14 + nl / 2 + 0.2, 3.3, 0, mBody, [L.nose === 'spoon' ? 0.55 : 0.8, 1, nz]);
  box(17, 0.22, 1.2, 23, 4.5, 0, mTrim, [0, 0, -0.065]);                       // Nasenstreifen
  box(1.6, 1.0, nz * 1.4, 14 + nl + 0.2, 3.1, 0, mAcc);                          // Nasenspitze
  // Seitenkästen
  for (const sg of [-1, 1]) {
    if (L.side === 'wide') { box(15, 3.8, 4.6, -3, 3.7, sg * 5.6, mSec); sph(1, 5, 3.7, sg * 5.6, mSec, [2.6, 1.9, 2.3]); box(0.4, 2.4, 3, 7.4, 3.7, sg * 5.6, mDark); }
    else if (L.side === 'undercut') { box(15, 2.8, 4.0, -3, 4.3, sg * 5.4, mSec); box(12, 1.1, 2.6, -2, 2.5, sg * 4.4, mDark); sph(1, 5, 4.2, sg * 5.4, mSec, [2.6, 1.5, 2.0]); box(0.4, 1.9, 2.8, 7.4, 4.1, sg * 5.4, mDark); }
    else { box(16, 3.2, 3.6, -3, 3.9, sg * 5.2, mSec); box(9, 2.4, 3.2, -12.5, 3.9, sg * 4.2, mSec, [0, 0, -0.22]); sph(1, 5.4, 3.9, sg * 5.2, mSec, [2.2, 1.6, 1.8]); box(0.4, 2.2, 2.4, 7.4, 3.9, sg * 5.2, mDark); }
    box(13, 0.25, 0.6, -3, 5.62, sg * 5.5, mAcc);                                // Seitenstreifen
    if (T >= 2) { box(5, 2.8, 0.25, 9.5, 3.0, sg * 6.9, mSec); box(1.3, 0.9, 2, 8.6, 6.9, sg * 3.9, mBody); }   // Bargeboard, Spiegel
    if (T >= 3) { box(4, 2.4, 0.22, 10.6, 2.7, sg * 6.0, mCarb, [0, sg * 0.3, 0]); box(3, 0.22, 2.2, 12, 1.9, sg * 7.8, mCarb); }
  }
  // Motorabdeckung, Airbox, Finne
  cylX(2.1, 1.2, 22, -10, 5.2, 0, mBody, [1.1, 1, 1.05]);
  box(4.4, 3.0, 3.2, -0.4, 7.3, 0, mBody); box(0.3, 2.2, 2.4, 1.9, 7.4, 0, mDark);
  box(13, 4.2, 0.5, -15.5, 8.0, 0, mSec);
  // Cockpit + Kopfstütze
  box(7, 0.6, 3.8, 4.8, 6.3, 0, mDark); box(1.2, 1.6, 3.2, -0.4, 7.2, 0, mDark);
  tube([9.8, 6.0, 0], [8.4, 6.3, 0], 0.6, mDark, 6);
  // Halo: Mittelstrebe und zwei Bügel
  tube([9.4, 5.9, 0], [6.8, 9.1, 0], 0.15, mTi, 6);
  for (const sg of [-1, 1]) {
    tube([6.8, 9.1, 0], [3.6, 9.0, sg * 3.0], 0.16, mTi, 6);
    tube([3.6, 9.0, sg * 3.0], [0.4, 7.7, sg * 3.4], 0.18, mTi, 6);
    tube([0.4, 7.7, sg * 3.4], [0.2, 5.6, sg * 3.1], 0.28, mTi, 6);
  }
  box(1.4, 0.7, 1.4, 9.8, 5.9, 0, mTi);
  // Aufhängung
  const susp = (x, sg, xc) => { tube([xc + 2, 3.6, sg * 2.8], [x, 3.4, sg * 7.7], 0.18, mCarb, 4); tube([xc - 3, 2.6, sg * 2.8], [x, 2.4, sg * 7.7], 0.18, mCarb, 4); if (T >= 2) tube([xc, 4.6, sg * 2.2], [x, 3.4, sg * 7.7], 0.2, mCarb, 4); };
  for (const sg of [-1, 1]) { susp(15, sg, 15); susp(-14.5, sg, -14.5); }
  // Heckflügel
  box(6, 0.6, 16.4, -22.2, 8.0, 0, mCarb); box(3.6, 0.6, 16.4, -21.4, 10.1, 0, mCarb); box(3.2, 0.22, 16.4, -20.9, 10.45, 0, mTrim);
  if (T >= 2) { box(2.4, 0.5, 16.2, -21.2, 11.3, 0, mCarb); box(4, 0.4, 13, -20.5, 5.8, 0, mCarb); }
  const eh = L.rw === 'tall' ? 6.4 : L.rw === 'split' ? 5.8 : 5.0, ey = 8.4 + eh / 2 - 2.5 + (L.rw === 'tall' ? 0.3 : 0);
  for (const sg of [-1, 1]) {
    box(8, eh, 0.5, -21.7, ey, sg * 8.6, mBody); box(8.4, 0.35, 0.7, -21.7, ey + eh / 2, sg * 8.6, mAcc);
    if (L.rw === 'split') box(3.2, 0.4, 0.7, -21.9, ey - 0.6, sg * 8.6, mTrim);
  }
  box(1.4, 6.4, 1.6, -19, 6, 0, mDark); box(4, 3, 3.4, -23, 3.4, 0, mDark);
  box(0.8, 1.0, 1.4, -24.4, 5.2, 0, mRain); cylX(0.7, 0.9, 3, -23.5, 5.6, 0, mTi);
  // Frontflügel (beweglich bei Schaden)
  const fw = [dyn(4.5, 0.5, 21, 25.5, 1.8, 0, mCarb), dyn(3.2, 0.5, 19, 22.4, 2.9, 0, mTrim), dyn(6, 3.4, 0.5, 24.5, 3, 10.6, mBody), dyn(6, 3.4, 0.5, 24.5, 3, -10.6, mBody)];
  if (T >= 2) fw.push(dyn(2.4, 0.4, 17.5, 20.3, 3.7, 0, mCarb));
  if (T >= 3) { fw.push(dyn(1.8, 0.35, 15, 18.6, 4.3, 0, mTrim), dyn(5, 0.3, 1.4, 25, 0.9, 10.9, mCarb), dyn(5, 0.3, 1.4, 25, 0.9, -10.9, mCarb)); }
  box(1, 1.4, 0.8, 24, 2.6, 1.6, mDark); box(1, 1.4, 0.8, 24, 2.6, -1.6, mDark);
  // statische Teile zusammenfassen
  bk.forEach(b => { const mesh = new THREE.Mesh(mergeGeoms(b.list), b.mat); g.add(mesh); b.list.forEach(x => x.dispose()); });
  // Fahrer: Helm, Visier, Oberkörper (in der Cockpit-Kamera ausgeblendet)
  const helmetG = new THREE.Group(); g.add(helmetG);
  const hs0 = c.helmet ? helmNorm(c.helmet) : null;
  const hm = hs0 ? new THREE.MeshPhongMaterial({ color: 0xffffff, map: helmetTexture(hs0, 512), shininess: hs0.fin === 'matte' ? 8 : 100, specular: hs0.fin === 'matte' ? 0x111111 : 0x888888 }) : new THREE.MeshPhongMaterial({ color: new THREE.Color(L.trim), shininess: 90 });
  const hel = new THREE.Mesh(new THREE.SphereGeometry(1.8, 16, 12), hm); hel.position.set(2.6, 7.8, 0); hel.scale.set(1.05, 1.05, 0.95); helmetG.add(hel);
  const vis = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.9, 2.5), hs0 ? new THREE.MeshPhongMaterial({ color: hs0.visor, shininess: 140, specular: hs0.visorFin === 'tint' ? 0x888888 : 0xffffff }) : mGlass); vis.position.set(4.1, 7.95, 0); helmetG.add(vis);
  const hs = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.3, 0.8), mAcc); hs.position.set(2.6, 9.55, 0); helmetG.add(hs);
  const tor = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 4.6), mSuit); tor.position.set(0.8, 6.5, 0); helmetG.add(tor);
  // Räder
  const rings = [], wheels = {}, rimN = c.rim ? rimNorm(c.rim) : null;
  const mkWheel = (x, z, r, wd, name, front) => {
    const steer = new THREE.Group(); steer.position.set(x, r, z); g.add(steer);
    const spin = new THREE.Group(); steer.add(spin);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, wd, 18), mTyre); t.rotation.x = Math.PI / 2; spin.add(t);
    const ringM = new THREE.MeshBasicMaterial({ color: (COMP[c.tyre] || COMP.M).col });
    const sg = z > 0 ? 1 : -1;
    const rg = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.985, r * 0.985, 0.5, 18, 1, true), ringM); rg.rotation.x = Math.PI / 2; rg.position.z = sg * (wd / 2 + 0.05); spin.add(rg);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.7, r * 0.7, 0.5, 14), rimN ? rimBaseMat(rimN) : mTi); rim.rotation.x = Math.PI / 2; rim.position.z = sg * (wd / 2 + 0.08); spin.add(rim);
    if (rimN) { const rgp = rimGroup(rimN, r * 0.7); rgp.position.z = sg * (wd / 2 + 0.08 + 0.27); if (sg < 0) rgp.rotation.y = Math.PI; spin.add(rgp); }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.3, r * 0.3, 0.6, 8), mAcc); hub.rotation.x = Math.PI / 2; hub.position.z = sg * (wd / 2 + 0.2 + (rimN ? 0.35 : 0)); spin.add(hub);
    rings.push(ringM); wheels[name] = { steer, spin, front };
  };
  mkWheel(15, 9.8, 3.0, 4.2, 'fr', true); mkWheel(15, -9.8, 3.0, 4.2, 'fl', true);
  mkWheel(-14.5, 10.2, 3.3, 5.8, 'rr', false); mkWheel(-14.5, -10.2, 3.3, 5.8, 'rl', false);
  // Startnummer
  const numTex = canvasTex(128, 64, (cx, w, h) => { cx.fillStyle = 'rgba(0,0,0,0)'; cx.clearRect(0, 0, w, h); cx.fillStyle = lum(L.main) > 0.5 ? '#101010' : '#ffffff'; cx.font = '800 54px Impact, "Arial Narrow", sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(String(c.num == null ? '' : c.num), w / 2, h / 2 + 2); }, 1, 1);
  const nm = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.5), new THREE.MeshBasicMaterial({ map: numTex, transparent: true })); nm.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); nm.position.set(-10, 7.1, 0); g.add(nm);
  // Schatten
  const shTex = canvasTex(64, 64, (cx, w, h) => { const gr = cx.createRadialGradient(32, 32, 4, 32, 32, 30); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, w, h); }, 1, 1);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(62, 32), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.set(0, 0.2, 0); g.add(sh);
  g.userData = { wheels, rings, helmet: helmetG, spin: 0, fw, mats: { mDark, mSuit, mAcc, mTrim, mCarb }, look: L };
  if (fxList.length) {
    g.userData.fx = fxList;
    if (lv.fx !== 'none') {   // Unterboden-Leuchten
      const gm = new THREE.MeshBasicMaterial({ map: glowTex(), color: new THREE.Color(L.acc), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
      const gp = new THREE.Mesh(new THREE.PlaneGeometry(70, 40), gm); gp.rotation.x = -Math.PI / 2; gp.position.y = 0.35; g.add(gp);
      fxList.push({ k: lv.fx === 'rainbow' ? 'rainbow-glow' : 'pulse-glow', mats: [gm], col: new THREE.Color(L.acc) });
    }
  }
  g.traverse(o => { o.matrixAutoUpdate = true; });
  if (SC.W && !noAttach) SC.W.group.add(g);
  c.obj = g;
  return g;
}
// Lenkrad, Handschuhe und Arme (nur bei Cockpit-Kamera, einmal aufgebaut)
const WBTN = [
  { id: 'difp', z: -2.1, y: 0.75, col: 0x2fd06a, side: -1 }, { id: 'difm', z: -2.1, y: 0.1, col: 0xffe14a, side: -1 },
  { id: 'talk', z: -1.62, y: 0.75, col: 0xff8a1f, side: -1 }, { id: 'bbm', z: -1.62, y: 0.1, col: 0x3a9bff, side: -1 },
  { id: 'pit', z: 2.1, y: 0.75, col: 0xff2a2a, side: 1 }, { id: 'ovt', z: 2.1, y: 0.1, col: 0x4cd3ff, side: 1 },
  { id: 'tyre', z: 1.62, y: 0.75, col: 0xf4f4f4, side: 1 }, { id: 'bbp', z: 1.62, y: 0.1, col: 0xff6fb5, side: 1 },
];
function buildCockpit(g) {
  const u = g.userData; if (u.wheelG) return;
  const M = u.mats, mBtn = col => new THREE.MeshBasicMaterial({ color: col });
  const mGlove = new THREE.MeshLambertMaterial({ color: 0x17181c });
  const wheelG = new THREE.Group(); wheelG.position.set(7.0, 7.6, 0); wheelG.rotation.z = -0.22; wheelG.scale.set(0.88, 0.88, 0.88); g.add(wheelG);
  const wInner = new THREE.Group(); wheelG.add(wInner);
  const bx = (w, h, d, x, y, z, m, par) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); (par || wInner).add(o); return o; };
  const WL = wheelNorm(window.WHEEL_LOOK);
  const mPlate = WL.fin === 'carbon' || !window.WHEEL_LOOK ? new THREE.MeshPhongMaterial({ color: window.WHEEL_LOOK ? 0xffffff : 0x24262c, map: window.WHEEL_LOOK ? carbonTexture(WL.body) : null, shininess: 40, specular: 0x333333 }) : finishMat(WL.fin, WL.body, null);
  const mWAcc = new THREE.MeshPhongMaterial({ color: new THREE.Color(WL.acc), shininess: 60 });
  bx(0.7, 2.4, 4.8, 0, 0, 0, mPlate);                                              // Platte
  // Griffe: abgerundet (ovaler Zylinder) mit Gummi-Optik
  const mGrip = window.WHEEL_LOOK ? mPlate : new THREE.MeshPhongMaterial({ color: 0x15161a, shininess: 18 });
  for (const sg of [-1, 1]) { const gr = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 3.3, 18), mGrip); gr.scale.set(0.78, 1, 1); gr.position.set(0, -0.2, sg * 3.0); wInner.add(gr); bx(0.5, 2.4, 1.05, 0, 0, sg * 2.45, mGrip); }
  if (window.WHEEL_LOOK) { bx(0.1, 0.16, 4.7, -0.38, -1.1, 0, mWAcc); bx(0.1, 0.16, 4.7, -0.38, 1.3, 0, mWAcc); for (const sg of [-1, 1]) bx(0.12, 2.6, 0.22, -0.52, -0.2, sg * 3.0, mWAcc); }
  else for (const sg of [-1, 1]) bx(0.08, 2.2, 0.16, -0.5, -0.2, sg * 3.0, new THREE.MeshPhongMaterial({ color: 0xd8d8de, shininess: 80 }));
  // Schaltpaddles (silber, hinter der Platte)
  const mPad = new THREE.MeshPhongMaterial({ color: 0xc8cbd2, shininess: 90, specular: 0x888888 });
  for (const sg of [-1, 1]) { bx(0.12, 2.0, 0.55, 0.75, 0.1, sg * 3.55, mPad); bx(0.12, 1.5, 0.45, 0.95, -0.1, sg * 3.35, mPad); }
  // Gedruckte Frontplatte (Rahmen, Beschriftungen, Regler-Skalen) – transparent über der Carbon-Platte
  const fC = document.createElement('canvas'); fC.width = 1024; fC.height = 512; const fg = fC.getContext('2d');
  const PX = z => (z + 2.4) / 4.8 * 1024, PY = y => (1.2 - y) / 2.4 * 512;
  fg.lineCap = 'round';
  // Display-Rahmen
  fg.fillStyle = '#0b0c10'; fg.strokeStyle = '#6c717c'; fg.lineWidth = 5; fg.beginPath(); fg.roundRect(PX(-1.36), PY(0.93), PX(1.36) - PX(-1.36), PY(-0.33) - PY(0.93), 18); fg.fill(); fg.stroke();
  // LED-Leiste Gehäuse
  fg.fillStyle = '#0b0c10'; fg.beginPath(); fg.roundRect(PX(-1.75), PY(1.18), PX(1.75) - PX(-1.75), PY(0.96) - PY(1.18), 12); fg.fill(); fg.stroke();
  // Knopfringe + Beschriftung
  fg.font = '700 17px sans-serif'; fg.textAlign = 'center'; fg.textBaseline = 'middle';
  const lab = { difp: 'DIFF+', difm: 'DIFF-', talk: 'RADIO', bbm: 'BB-', pit: 'PIT', ovt: 'OVT', tyre: 'TYRE', bbp: 'BB+' };
  WBTN.forEach(d => { const cx = PX(d.z), cy = PY(d.y); fg.fillStyle = '#101116'; fg.strokeStyle = '#' + d.col.toString(16).padStart(6, '0'); fg.lineWidth = 4; fg.beginPath(); fg.arc(cx, cy, 36, 0, 6.3); fg.fill(); fg.stroke(); fg.fillStyle = '#d9dce3'; fg.fillText(lab[d.id], cx, cy + (d.y > 0.4 ? -50 : 52)); });
  // Drehregler-Skalen (Segmente in Farben)
  const ringCols = ['#ff6fb5', '#ffe14a', '#3a9bff', '#2fd06a', '#ff8a1f'];
  const dialPos = [[-1.3, -0.85, 0], [0, -0.85, 1], [1.3, -0.85, 2], [-2.1, -0.52, 3], [2.1, -0.52, 4]];
  dialPos.forEach(([z, y, k]) => { const cx = PX(z), cy = PY(y); for (let i = 0; i < 12; i++) { const a = -2.4 + i * (4.8 / 11); fg.strokeStyle = i % 3 === 0 ? ringCols[k] : '#8a8f9b'; fg.lineWidth = i % 3 === 0 ? 6 : 3; fg.beginPath(); fg.moveTo(cx + Math.sin(a) * 44, cy - Math.cos(a) * 44); fg.lineTo(cx + Math.sin(a) * 54, cy - Math.cos(a) * 54); fg.stroke(); } });
  fg.fillStyle = '#c9ccd4'; fg.font = '700 15px sans-serif'; [['TYRE', -1.3], ['MODE', 0], ['BIAS', 1.3]].forEach(([t, z]) => fg.fillText(t, PX(z), PY(-1.1)));
  // Beschriftung
  fg.fillStyle = '#9a9ea8'; fg.font = '700 15px sans-serif'; fg.textAlign = 'left'; fg.fillText('FORMEL FRITTEN · F1', PX(-2.25), PY(1.1)); fg.textAlign = 'right'; fg.fillText('MCU-9', PX(2.25), PY(1.1));
  const fT = new THREE.CanvasTexture(fC); fT.anisotropy = 4;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 2.4), new THREE.MeshBasicMaterial({ map: fT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); face.rotation.y = -Math.PI / 2; face.position.set(-0.365, 0, 0); wInner.add(face);
  // Display mit Live-Anzeige (hochauflösend)
  const scrC = document.createElement('canvas'); scrC.width = 320; scrC.height = 148; const scrT = new THREE.CanvasTexture(scrC);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(2.64, 1.22), new THREE.MeshBasicMaterial({ map: scrT })); scr.rotation.y = -Math.PI / 2; scr.position.set(-0.4, 0.3, 0); wInner.add(scr);
  // Schaltleuchten: 15 LEDs, leuchten je nach Drehzahl
  const leds = [];
  for (let i = 0; i < 15; i++) { const col = i < 5 ? 0x35ff8a : i < 10 ? 0xff3030 : 0x3a7bff; const m = new THREE.MeshBasicMaterial({ color: col }); m.userData = { col }; bx(0.14, 0.14, 0.17, -0.4, 1.07, -1.58 + i * 0.226, m); leds.push(m); }
  // Knöpfe (rund) mit Leuchten
  const btns = {};
  WBTN.forEach(d => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.16, 20), mBtn(d.col)); m.rotation.z = Math.PI / 2; m.position.set(-0.4, d.y, d.z); wInner.add(m);
    const gm = new THREE.MeshBasicMaterial({ color: d.col, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const glow = bx(0.05, 0.8, 0.8, -0.5, d.y, d.z, gm);
    btns[d.id] = { d, m, glow, gm, x0: -0.4 };
  });
  // Drehregler: 3 funktionale (Reifen, Modus, Bremsbalance) + 2 dekorative
  const dials = [];
  [[-1.3, 0xff6fb5, -0.85], [0, 0xffe14a, -0.85], [1.3, 0x3a9bff, -0.85], [-2.1, 0x2fd06a, -0.52], [2.1, 0xff8a1f, -0.52]].forEach(([z, col, y], k) => {
    const dg = new THREE.Group(); dg.position.set(-0.43, y, z); wInner.add(dg);
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.34, 0.26, 20), new THREE.MeshPhongMaterial({ color: 0x1a1b20, shininess: 60 })); d.rotation.z = Math.PI / 2; dg.add(d);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 16), mBtn(col)); cap.rotation.z = Math.PI / 2; cap.position.x = -0.14; dg.add(cap);
    const pt = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.3, 0.07), mBtn(0xffffff)); pt.position.set(-0.18, 0.2, 0); dg.add(pt);
    if (k < 3) dials.push(dg);
  });
  const arms = [];
  for (const sg of [-1, 1]) {
    const hand = new THREE.Group(); hand.position.set(-0.5, 0.1, sg * 3.0); wInner.add(hand);
    const palm = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), mGlove); palm.scale.set(0.85, 1.2, 0.8); hand.add(palm);
    for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), mGlove); f.position.set(0.75, 0.95 - i * 0.62, -sg * 0.1); hand.add(f); }
    const th = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.3, 1, 8), mGlove); hand.add(th);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 6), mGlove); hand.add(tip);
    const patch = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.9, 1.0), M.mAcc); patch.position.set(-0.9, 0.1, 0); hand.add(patch);
    const mk = (r1, r2) => { r1 *= 0.48; r2 *= 0.48; const o = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, 1, 10), M.mSuit); g.add(o); return o; };
    arms.push({ sg, hand, th, tip, up: mk(0.95, 0.85), fo: mk(0.85, 0.65), cuff: (() => { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.9, 10), mGlove); g.add(o); return o; })() });
  }
  wheelG.visible = false; arms.forEach(a => { a.up.visible = a.fo.visible = a.cuff.visible = false; });
  u.wheelG = wheelG; u.wInner = wInner; u.arms = arms; u.btns = btns; u.dials = dials; u.leds = leds; u.scr = { c: scrC, t: scrT, g: scrC.getContext('2d'), n: 0 }; u.press = null;
}
// Fahrer betätigt einen Knopf am Lenkrad
function wheelPress(id) { const c = (typeof player !== 'undefined') ? player : null; if (c && c.obj && c.obj.userData.btns && c.obj.userData.btns[id]) c.obj.userData.press = { id, t: 0 }; }
const _la = new THREE.Vector3(), _lb = new THREE.Vector3(), _ld = new THREE.Vector3();
function setLimb(m, a, b) { _ld.subVectors(b, a); const len = _ld.length() || 1; m.position.addVectors(a, b).multiplyScalar(0.5); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(_Y, _ld.multiplyScalar(1 / len)); }
function updateArms(g, on, dt, c) {
  const u = g.userData; if (!u.arms) return;
  u.wheelG.visible = on; u.arms.forEach(a => { a.up.visible = a.fo.visible = a.cuff.visible = on; });
  if (!on) return;
  dt = dt || 0.016;
  // Knopf-Animation
  const pr = u.press; let env = 0, pushed = 0;
  if (pr) { pr.t += dt; if (pr.t > 0.5) u.press = null; else { env = Math.sin(Math.PI * Math.min(1, pr.t / 0.5)); pushed = pr.t > 0.14 && pr.t < 0.32 ? 1 : 0; } }
  const now = performance.now() / 1000;
  for (const id in u.btns) {
    const b = u.btns[id]; let lit = pr && pr.id === id && pr.t < 0.5 ? 0.9 : 0;
    if (c) { if (id === 'pit' && c.pitReq) lit = Math.max(lit, 0.55 + 0.35 * Math.sin(now * 8)); if (id === 'ovt' && c.ovt) lit = Math.max(lit, 0.8); }
    b.gm.opacity += (lit - b.gm.opacity) * 0.35; b.m.position.x = b.x0 + (pr && pr.id === id ? 0.14 * pushed : 0);
  }
  if (c && u.leds) { const rp = clamp(c.speed / c.vmax, 0, 1), on = c.speed < 8 ? 0 : Math.floor(Math.pow(rp, 1.6) * 15.5), fl = rp > 0.985 && Math.floor(now * 12) % 2; u.leds.forEach((m, i) => m.color.setHex(fl ? 0x3a7bff : i < on ? m.userData.col : 0x1a1d22)); }
  if (c) {
    u.dials[0].rotation.x = TYRES.indexOf(c.nextTyre || 'M') * 0.7 - 1.2; u.dials[2].rotation.x = c.bias * 1.6; u.dials[1].rotation.x = c.diff * 1.2;
  }
  u.wInner.updateMatrix(); u.wheelG.updateMatrix();
  for (const a of u.arms) {
    const sg = a.sg, hand = new THREE.Vector3(-1.1, 0.1, sg * 3.0).applyMatrix4(u.wInner.matrix).applyMatrix4(u.wheelG.matrix);
    const wr = new THREE.Vector3(-2.2, -0.2, sg * 2.9).applyMatrix4(u.wInner.matrix).applyMatrix4(u.wheelG.matrix);
    _la.set(0.6, 6.4, sg * 2.7); _lb.set(2.6, 4.9, sg * 4.6);
    setLimb(a.up, _la, _lb); setLimb(a.fo, _lb, wr);
    a.cuff.position.copy(wr).lerp(hand, 0.5); a.cuff.quaternion.setFromUnitVectors(_Y, _ld.subVectors(hand, wr).normalize());
    // Daumen: Ruheposition am Griff, beim Knopfdruck zum Knopf
    const rest = new THREE.Vector3(-0.2, 0.95, -sg * 0.85), base = new THREE.Vector3(-0.3, 0.45, -sg * 0.35), tgt = rest.clone();
    const own = u.press && u.btns[u.press.id] && u.btns[u.press.id].d.side === sg;
    if (own) { const d = u.btns[u.press.id].d; tgt.set(-0.28, d.y - 0.2 - 0.1 * pushed, d.z - sg * 3.0); }
    const tip = rest.clone().lerp(tgt, own ? env : 0);
    setLimb(a.th, base, tip); a.tip.position.copy(tip); a.hand.rotation.x = own ? env * 0.18 : 0;
  }
}
// Anzeige im Lenkrad-Display (ca. 10 Hz)
function wheelHud(p) {
  const u = p.obj && p.obj.userData; if (!u || !u.scr || !u.wheelG.visible) return;
  const S = u.scr; S.n++; if (S.n % 4) return;
  const g = S.g, w = S.c.width, h = S.c.height, now = performance.now() / 1000;
  const fr = clamp(p.speed / p.vmax, 0, 1), gear = p.vf < -5 ? 'R' : (p.speed < 8 ? 'N' : Math.min(8, Math.floor(fr * 8) + 1));
  const race = typeof session !== 'undefined' && session && session.type === 'race';
  const pos = race && typeof ranking === 'function' ? ranking().indexOf(p) + 1 : 0;
  const lapN = p.lap || 0, tot = (typeof session !== 'undefined' && session && session.laps) || 0;
  const cur = (typeof raceT !== 'undefined' && typeof running !== 'undefined' && running && p.lapStart != null) ? Math.max(0, raceT - p.lapStart) : 0;
  const fmt = t => (!t ? '-:--.---' : Math.floor(t / 60) + ':' + (t % 60 < 10 ? '0' : '') + (t % 60).toFixed(3));
  const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#0a1424'); bg.addColorStop(1, '#03060c'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.textBaseline = 'middle';
  // Kopfzeile
  g.fillStyle = '#16233a'; g.fillRect(0, 0, w, 24);
  g.font = '700 15px monospace'; g.textAlign = 'left'; g.fillStyle = '#ffd60a'; g.fillText(pos ? 'P' + pos : 'FREE', 8, 12);
  g.textAlign = 'center'; g.fillStyle = '#e8ecf5'; g.fillText('LAP ' + lapN + (tot ? '/' + tot : ''), w / 2, 12);
  const dOn = (p.drs || 0) > 0.5; g.textAlign = 'right'; g.fillStyle = dOn ? '#35ff8a' : '#3b4a5e'; g.fillRect(w - 62, 4, 54, 16); g.fillStyle = dOn ? '#031208' : '#8fa0b8'; g.textAlign = 'center'; g.font = '700 12px monospace'; g.fillText('DRS', w - 35, 12.5);
  // Gang (groß, Mitte)
  g.font = '700 84px monospace'; g.textAlign = 'center'; g.fillStyle = fr > 0.97 ? '#ff4d4d' : '#f4f6fb'; g.fillText(gear, w * 0.5, 70);
  // Links: Tempo / Reifen / BB
  g.textAlign = 'left'; g.font = '700 26px monospace'; g.fillStyle = '#9fe9ff'; g.fillText(String(Math.round(Math.abs(p.vf) * U2KMH)), 8, 52); g.font = '600 11px monospace'; g.fillStyle = '#7fa3bd'; g.fillText('KM/H', 8, 72);
  g.font = '700 14px monospace'; g.fillStyle = COMP[p.tyre].col; g.fillText(p.tyre + ' ' + Math.round((1 - p.wear) * 100) + '%', 8, 94);
  g.fillStyle = '#9fe9ff'; g.font = '600 12px monospace'; g.fillText('BB ' + (56 + p.bias * 4).toFixed(1), 8, 112);
  // Rechts: ERS-Balken + Diff
  g.textAlign = 'right'; g.font = '600 12px monospace'; g.fillStyle = p.ovt ? '#ffd60a' : '#9fe9ff'; g.fillText('ERS ' + Math.round(p.ers * 100) + '%', w - 8, 38);
  g.fillStyle = '#1b2840'; g.fillRect(w - 38, 46, 28, 52); g.fillStyle = p.ovt ? '#ffd60a' : '#35ff8a'; const eh = 52 * clamp(p.ers, 0, 1); g.fillRect(w - 38, 46 + 52 - eh, 28, eh);
  g.fillStyle = '#9fe9ff'; g.fillText('DIFF ' + Math.round(50 + p.diff * 30), w - 8, 112);
  // Delta-Balken (aktuelle Runde gegen Bestzeit, nur wenn vorhanden)
  g.fillStyle = '#16233a'; g.fillRect(0, h - 30, w, 30);
  g.fillStyle = '#2a3a55'; g.fillRect(w / 2 - 80, h - 24, 160, 6); g.fillStyle = '#e8ecf5'; g.fillRect(w / 2 - 1, h - 27, 2, 12);
  if (p.bestLap && p.lastLap) { const dl = p.lastLap - p.bestLap; const k = clamp(dl / 2, -1, 1); g.fillStyle = dl <= 0 ? '#35ff8a' : '#ff4d4d'; if (k >= 0) g.fillRect(w / 2, h - 24, 80 * k, 6); else g.fillRect(w / 2 + 80 * k, h - 24, -80 * k, 6); }
  g.font = '700 13px monospace'; g.textAlign = 'left'; g.fillStyle = '#e8ecf5'; g.fillText(fmt(cur), 8, h - 8);
  g.textAlign = 'right'; g.fillStyle = '#c58cff'; g.fillText('BEST ' + fmt(p.bestLap), w - 8, h - 8);
  S.t.needsUpdate = true;
}
function setTyreColor(c) { if (c.obj) c.obj.userData.rings.forEach(m => m.color.set(COMP[c.tyre].col)); }
function updateCarObj(c, dt, isPlayerCockpit) {
  const g = c.obj; if (!g) return;
  g.position.set(c.x, c.kerbV > 0.5 ? (Math.random() - 0.3) * 0.9 : 0, c.y); g.rotation.y = -c.a;
  g.rotation.z = c.dnf ? 0.22 : 0; if (c.out) { g.visible = false; return; }
  const u = g.userData, ang = c.vf * dt / 3.1;
  u.spin -= ang;
  for (const k in u.wheels) { const w = u.wheels[k]; w.spin.rotation.z = u.spin; if (w.front) w.steer.rotation.y = -c.steer * 0.5; }
  if (u.wInner) { u.wInner.rotation.x = c.steer * 1.4; if (u.wheelG.visible) updateArms(g, true, dt, c); }
  u.wheels.rl.steer.scale.y = c.punct ? 0.78 : 1;
}

// ---- Kameras ---------------------------------------------------------------------
const CAM_FOV = [68, 86, 92, 78];
function updateCamera(mode, c, dt) {
  const cam = SC.cam, f = [Math.cos(c.a), Math.sin(c.a)], sf = Math.min(1, c.speed / 600);
  if (SC.camMode !== mode) { SC.camMode = mode; SC.camHead = c.a; cam.fov = CAM_FOV[mode]; cam.updateProjectionMatrix(); }
  const u = c.obj.userData;
  u.helmet.visible = mode !== 1; if (mode === 1) buildCockpit(c.obj); if (u.wheelG) { if (mode === 1) { if (!u.wheelG.visible) updateArms(c.obj, true, dt, c); } else if (u.wheelG.visible) updateArms(c.obj, false); }
  if (mode === 0) {
    let d = wrapAngle(c.a - SC.camHead); SC.camHead += d * (1 - Math.exp(-5.5 * dt));
    const hx = Math.cos(SC.camHead), hz = Math.sin(SC.camHead);
    cam.position.set(c.x - hx * 62, 24 + sf * 6, c.y - hz * 62);
    cam.lookAt(c.x + f[0] * 36, 6, c.y + f[1] * 36);
    const fv = 68 + sf * 14; if (Math.abs(cam.fov - fv) > 0.2) { cam.fov += (fv - cam.fov) * Math.min(1, dt * 4); cam.updateProjectionMatrix(); }
  } else {
    const sh = (Math.random() - 0.5) * sf * 0.35;
    if (mode === 1) cam.position.set(c.x + f[0] * 3.1, 7.8 + sh * 0.2, c.y + f[1] * 3.1);
    else if (mode === 2) cam.position.set(c.x + f[0] * 27, 2.3 + sh * 0.3, c.y + f[1] * 27);
    else cam.position.set(c.x - f[0] * 23, 13.5 + sh * 0.3, c.y - f[1] * 23);
    cam.lookAt(c.x + f[0] * 120, mode === 3 ? 4 : mode === 1 ? 1.5 : 5.2, c.y + f[1] * 120);
    cam.rotateZ(-c.steer * 0.025 + sh * 0.02);
    const fv = CAM_FOV[mode] + sf * 8; if (Math.abs(cam.fov - fv) > 0.2) { cam.fov += (fv - cam.fov) * Math.min(1, dt * 4); cam.updateProjectionMatrix(); }
  }
}
// Kinoreife Kamera für Intro / Hintergrund
function cinematicCamera(t, lead, trk) {
  const cam = SC.cam, shot = Math.floor(t / 3.4) % 3, tt = t % 3.4;
  if (SC.shot !== shot) { SC.shot = shot; SC.camMode = -2; SC.shotI = (lead.idx + Math.round(500 / trk.ds)) % trk.N; }
  cam.fov = 62; cam.updateProjectionMatrix();
  const fx = Math.cos(lead.a), fz = Math.sin(lead.a);
  if (shot === 0) { const a = t * 0.5; cam.position.set(lead.x + Math.cos(a) * 130, 46, lead.y + Math.sin(a) * 130); cam.lookAt(lead.x, 6, lead.y); }
  else if (shot === 1) { const i = SC.shotI, side = 1; cam.position.set(trk.x[i] + trk.nx[i] * (trk.w / 2 + 40), 9, trk.y[i] + trk.ny[i] * (trk.w / 2 + 40)); cam.lookAt(lead.x, 6, lead.y); cam.fov = 42; cam.updateProjectionMatrix(); }
  else { cam.position.set(lead.x - fx * 52 + fz * 24, 12 + tt * 2, lead.y - fz * 52 - fx * 24); cam.lookAt(lead.x + fx * 30, 5, lead.y + fz * 30); }
}
function renderScene() { SC.r.render(SC.scene, SC.cam); }
function setStartLights(n, on) { if (!SC.W) return; SC.W.ltT = SC.W.ltT.map((_, i) => i < n && on ? 1 : 0); }
const LT_DIM = new THREE.Color(0x330806), LT_ON = new THREE.Color(0xff2a1f);
function startLightsTick(dt) {
  const W = SC.W; if (!W || !W.glows.length) return;
  W.lights.forEach((m, i) => { const t = W.ltT[i], v = W.ltV[i] += (t - W.ltV[i]) * Math.min(1, dt * (t > W.ltV[i] ? 14 : 30)); m.color.lerpColors(LT_DIM, LT_ON, v); W.glows[i].opacity = v * (0.5 + 0.12 * Math.sin(performance.now() / 70 + i)); });
}
function animateCrew(slot, st, t, dt) {
  if (!SC.W || !SC.W.crew[slot]) return; dt = dt || 0.016;
  SC.W.crew[slot].forEach((m, k) => {
    const b = m.userData.base, cu = m.userData.cur || (m.userData.cur = { z: b.z + 9 });
    const tz = st === 0 ? b.z + 9 : st === 1 ? b.z + 1 + (k % 2) * 2 : b.z - 9;
    cu.z += (tz - cu.z) * Math.min(1, dt * (st === 1 ? 1.5 : 4));
    m.position.z = cu.z; m.position.y = st === 2 ? Math.abs(Math.sin(t * 14 + k * 2)) * 1.1 : st === 1 ? Math.abs(Math.sin(t * 11 + k)) * 0.9 : 0;
    m.rotation.x = st === 2 ? -0.5 + Math.sin(t * 22 + k * 1.7) * 0.08 : 0;
    m.rotation.y = st === 1 ? Math.PI * (k % 2 ? 0.08 : -0.08) : 0;
  });
}
// ---- Lackierung ----------------------------------------------------------------------------
// Gemeinsame Textur-/Material-Helfer (auch vom Showroom genutzt). Gecachte Texturen tragen userData.shared = true und werden nie entsorgt.
const _texCache = new Map();
function cachedTex(key, make) { let t = _texCache.get(key); if (!t) { t = make(); t.userData = t.userData || {}; t.userData.shared = true; _texCache.set(key, t); } return t; }
let _weaveC = null;
function weaveCanvas() {   // 16x16 Karbon-Gewebe (nahtlos)
  if (_weaveC) return _weaveC;
  const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d');
  g.fillStyle = '#0d0e11'; g.fillRect(0, 0, 16, 16);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const lt = (i + j) % 2 === 0, x = i * 4, y = j * 4; const gr = lt ? g.createLinearGradient(x, y, x + 4, y) : g.createLinearGradient(x, y, x, y + 4);
    gr.addColorStop(0, lt ? '#3a3d45' : '#1b1c21'); gr.addColorStop(0.5, lt ? '#24262c' : '#33353d'); gr.addColorStop(1, lt ? '#16171b' : '#0f1013'); g.fillStyle = gr; g.fillRect(x, y, 4, 4);
  }
  return (_weaveC = c);
}
function carbonTexture(tint) {
  return cachedTex('carbon' + (tint || ''), () => {
    const t = canvasTex(64, 64, (g, w, h) => { g.imageSmoothingEnabled = false; g.drawImage(weaveCanvas(), 0, 0, 64, 64); if (tint) { g.globalAlpha = 0.18; g.fillStyle = tint; g.fillRect(0, 0, w, h); } }, 6, 6);
    t.magFilter = THREE.NearestFilter; return t;
  });
}
function glowTex() { return cachedTex('glow', () => canvasTex(64, 64, (g, w, h) => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, 1, 1)); }
// kleine prozedurale Studio-Umgebung (Cube) für metallische / verchromte Oberflächen
function envCube() {
  return cachedTex('env', () => {
    const S = 128, faces = [];
    const mk = fn => { const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); fn(g); faces.push(c); };
    const wall = (g, strips) => { const gr = g.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, '#c8d2e6'); gr.addColorStop(0.5, '#6a7488'); gr.addColorStop(0.52, '#2a2d36'); gr.addColorStop(1, '#14161b'); g.fillStyle = gr; g.fillRect(0, 0, S, S); g.fillStyle = '#ffffff'; strips.forEach(r => { g.globalAlpha = r[4] || 0.95; g.fillRect(r[0], r[1], r[2], r[3]); }); g.globalAlpha = 1; };
    mk(g => wall(g, [[20, 10, 26, 80], [82, 14, 18, 70, 0.7]]));      // +x
    mk(g => wall(g, [[50, 8, 30, 60, 0.8]]));                           // -x
    mk(g => { g.fillStyle = '#8a93a6'; g.fillRect(0, 0, S, S); g.fillStyle = '#fff'; g.fillRect(22, 36, 84, 18); g.fillRect(22, 74, 84, 18); });   // +y (Decke mit Softboxen)
    mk(g => { g.fillStyle = '#23262e'; g.fillRect(0, 0, S, S); });     // -y
    mk(g => wall(g, [[10, 12, 24, 76], [94, 12, 24, 76], [50, 30, 28, 14, 0.5]]));   // +z
    mk(g => wall(g, [[30, 10, 70, 22, 0.85]]));                         // -z
    const t = new THREE.CubeTexture(faces); t.needsUpdate = true; t.userData = {}; return t;
  });
}
// Material je nach Oberfläche
function finishMat(fin, col, map, isSec) {
  const c = new THREE.Color(col);
  if (map) c.set(0xffffff);
  const env = envCube();
  switch (fin) {
    case 'matte': return new THREE.MeshPhongMaterial({ color: c, map, shininess: 6, specular: 0x111111 });
    case 'metal': return new THREE.MeshStandardMaterial({ color: c, map, metalness: 0.6, roughness: 0.34, envMap: env, envMapIntensity: 1.5 });
    case 'chrome': { if (!map) c.lerp(new THREE.Color(0xffffff), 0.45); return new THREE.MeshStandardMaterial({ color: c, map, metalness: 0.92, roughness: 0.06, envMap: env, envMapIntensity: 1.7 }); }
    case 'carbon': { if (isSec) c.set(new THREE.Color(col).lerp(new THREE.Color(0xffffff), 0.55)); return new THREE.MeshStandardMaterial({ color: c, map, metalness: 0.3, roughness: 0.28, envMap: env, envMapIntensity: 0.7 }); }
    case 'holo': return new THREE.MeshPhongMaterial({ color: c, map, shininess: 130, specular: 0xffffff });
    case 'pearl': return new THREE.MeshPhysicalMaterial({ color: c, map, metalness: 0.25, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08, envMap: env, envMapIntensity: 0.9 });
    case 'gold': { if (!map) c.lerp(new THREE.Color(0xe2b24a), 0.75); return new THREE.MeshStandardMaterial({ color: c, map, metalness: 0.85, roughness: 0.22, envMap: env, envMapIntensity: 1.5 }); }
    default: return new THREE.MeshPhongMaterial({ color: c, map, shininess: 80, specular: isSec ? 0x555555 : 0x666666 });
  }
}
// Regenbogen-Verlauf (Holo)
function rainbowGrad(g, x0, y0, x1, y1) { const gr = g.createLinearGradient(x0, y0, x1, y1); ['#ff4d6d', '#ffb84d', '#e5ff4d', '#4dff9a', '#4dc9ff', '#9a4dff', '#ff4dd2', '#ff4d6d'].forEach((c, i) => gr.addColorStop(i / 7, c)); return gr; }
function paintFinishOver(g, fin, x, y, w, h) {   // Oberflächen-Overlay für Texturen und 2D-Thumbnails
  if (fin === 'carbon') { g.save(); g.globalAlpha = 0.5; g.fillStyle = g.createPattern(weaveCanvas(), 'repeat'); g.fillRect(x, y, w, h); g.restore(); }
  else if (fin === 'holo') { g.save(); g.globalAlpha = 0.55; g.globalCompositeOperation = 'overlay'; g.fillStyle = rainbowGrad(g, x, y, x + w, y + h); g.fillRect(x, y, w, h); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.22; g.fillRect(x, y, w, h); g.restore(); }
  else if (fin === 'gold') { g.save(); g.globalAlpha = 0.55; g.fillStyle = '#d9a93a'; g.fillRect(x, y, w, h); g.globalAlpha = 0.35; const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, '#fff3b0'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, '#8a6410'); g.fillStyle = gr; g.fillRect(x, y, w, h); g.restore(); }
  else if (fin === 'chrome' || fin === 'metal') { g.save(); g.globalAlpha = fin === 'chrome' ? 0.7 : 0.4; const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(0.28, 'rgba(255,255,255,.05)'); gr.addColorStop(0.55, 'rgba(0,0,0,.35)'); gr.addColorStop(0.75, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(0,0,0,.4)'); g.fillStyle = gr; g.fillRect(x, y, w, h); g.restore(); }
  else if (fin === 'pearl') { g.save(); const gr = g.createRadialGradient(x + w * 0.35, y + h * 0.3, 1, x + w * 0.35, y + h * 0.3, Math.max(w, h) * 0.8); gr.addColorStop(0, 'rgba(255,255,255,.6)'); gr.addColorStop(0.6, 'rgba(255,230,250,.15)'); gr.addColorStop(1, 'rgba(120,160,255,.2)'); g.fillStyle = gr; g.fillRect(x, y, w, h); g.restore(); }
}
// Lack-Muster auf 128x128-Raster (Textur-v läuft entlang des Autos, oben = Front)
function paintLivery(g, lv, W, H) {
  g.save(); g.scale(W / 128, H / 128); const w = 128, h = 128;
  if (lv.grad) { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, lv.main); gr.addColorStop(1, lv.sec); g.fillStyle = gr; } else g.fillStyle = lv.main;
  g.fillRect(0, 0, w, h);
  const band = (a, b, col) => { g.fillStyle = col; g.fillRect(0, a * h, w, (b - a) * h); };
  const P = lv.pat;
  if (P === 'stripe') band(0.41, 0.59, lv.acc);
  else if (P === 'dual') { band(0.28, 0.37, lv.acc); band(0.63, 0.72, lv.acc); }
  else if (P === 'split') band(0.5, 1, lv.sec);
  else if (P === 'checker') { const n = 8; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { g.fillStyle = (i + j) % 2 ? lv.acc : lv.sec; g.fillRect(i * w / n, h * (0.36 + j * 0.095), w / n, h * 0.095); } }
  else if (P === 'chevron') { g.fillStyle = lv.acc; for (let i = -1; i < 6; i++) { g.beginPath(); g.moveTo(i * 26, 0); g.lineTo(i * 26 + 13, h / 2); g.lineTo(i * 26, h); g.lineTo(i * 26 + 8, h); g.lineTo(i * 26 + 21, h / 2); g.lineTo(i * 26 + 8, 0); g.fill(); } }
  else if (P === 'diag') { g.fillStyle = lv.acc; for (let i = -6; i < 8; i++) { g.beginPath(); g.moveTo(i * 22, h); g.lineTo(i * 22 + 9, h); g.lineTo(i * 22 + 9 + h, 0); g.lineTo(i * 22 + h, 0); g.fill(); } }
  else if (P === 'hoops') { band(0.12, 0.2, lv.acc); band(0.34, 0.4, lv.sec); band(0.56, 0.64, lv.acc); band(0.78, 0.84, lv.sec); }
  else if (P === 'fade') { const gr = g.createLinearGradient(0, h * 0.25, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, lv.acc); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
  else if (P === 'dots') { g.fillStyle = lv.acc; for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(i * 20 + (j % 2) * 10 + 4, j * 19 + 8, 4.6, 0, 7); g.fill(); } }
  if (lv.sp) { g.fillStyle = lv.spc || '#fff'; g.font = '800 15px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const px of [24, 104]) { g.save(); g.translate(px, 64); g.rotate(-Math.PI / 2); g.fillText(lv.sp.toUpperCase(), 0, 0); g.restore(); } }
  if (lv.stk && lv.stk.length) lv.stk.forEach(s => { g.save(); g.fillStyle = s.c; g.font = '800 ' + s.s + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.translate(s.x * w, s.y * h); g.rotate(-Math.PI / 2); g.fillText(s.t, 0, 0); g.restore(); });
  if (lv.logo) { const im = (typeof crLogoImg === 'function') ? crLogoImg(lv.logo) : null; if (im) { const sz = (lv.ls || 0.3) * w; g.drawImage(im, (lv.lx || 0.5) * w - sz / 2, (lv.ly || 0.3) * h - sz / 2, sz, sz); } }
  g.restore();
  paintFinishOver(g, lv.fin, 0, 0, W, H);
}
function liveryTexture(lv) {
  lv = livNorm(lv);
  const big = lv.grad || lv.fin !== 'gloss', S = big ? 256 : 128;
  return cachedTex('liv' + [lv.main, lv.sec, lv.acc, lv.pat, lv.fin, lv.grad, lv.sp, lv.spc, S, lv.logo ? (lv.lx + ',' + lv.ly + ',' + lv.ls + ',' + lv.logo.length + (typeof crLogoReady === 'function' && crLogoReady(lv.logo) ? 'R' : 'W')) : '', (lv.stk || []).map(s => s.t + s.x + s.y + s.s + s.c).join(';')].join('|'), () => canvasTex(S, S, (g, w, h) => paintLivery(g, lv, w, h)));
}
// Animierte Lichteffekte (nur Autos mit userData.fx)
const _fxC = new THREE.Color();
function updateCarFx(g, t) {
  const fx = g.userData && g.userData.fx; if (!fx) return;
  for (const f of fx) {
    if (f.k === 'pulse') { const e = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * 3.4)); f.mats.forEach((m, i) => m.emissive.copy(f.cols[i]).multiplyScalar(e)); }
    else if (f.k === 'rainbow') { f.mats.forEach(m => { m.color.setHSL((t * 0.15) % 1, 0.95, 0.55); m.emissive.setHSL((t * 0.15) % 1, 0.95, 0.3); }); }
    else if (f.k === 'holo') f.mats.forEach(m => m.color.setHSL((t * 0.05) % 1, 0.3, 0.9));
    else if (f.k === 'pulse-glow') f.mats[0].opacity = 0.2 + 0.4 * (0.5 + 0.5 * Math.sin(t * 3.4));
    else if (f.k === 'rainbow-glow') { f.mats[0].color.setHSL((t * 0.15) % 1, 1, 0.55); f.mats[0].opacity = 0.5; }
  }
}
// Felgen
const _rimMats = new Map();
function rimMat(col, glow, basic) { const k = col + (glow ? 'g' : '') + (basic ? 'b' : ''); let m = _rimMats.get(k); if (!m) { m = basic ? new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }) : new THREE.MeshPhongMaterial({ color: col, shininess: 90, specular: 0x777777 }); m.userData = m.userData || {}; m.userData.shared = true; _rimMats.set(k, m); } return m; }
function rimBaseMat(rim) { return rimMat('#0c0d10'); }
// Felgen-Design (zeigt zu +z); R = Felgenradius
function rimGroup(rim, R) {
  const G = new THREE.Group(), mc = rimMat(rim.col), md = rimMat('#0c0d10');
  const add = (geo, m, x, y, z, rz) => { const o = new THREE.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); if (rz) o.rotation.z = rz; G.add(o); return o; };
  const sp = (n, len, wd, rad, off, m, z) => { const geo = new THREE.BoxGeometry(len, wd, 0.12); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + (off || 0); add(geo, m, Math.cos(a) * rad, Math.sin(a) * rad, z || 0.02, a); } };
  add(new THREE.RingGeometry(R * 0.9, R, 24), mc, 0, 0, 0.03);
  if (rim.style === 'spoke5') { sp(5, R * 0.92, R * 0.24, R * 0.48, 0.3, mc); add(new THREE.CircleGeometry(R * 0.26, 14), mc, 0, 0, 0.06); }
  else if (rim.style === 'aero') { add(new THREE.CircleGeometry(R * 0.9, 24), mc, 0, 0, 0.02); sp(10, R * 0.3, R * 0.07, R * 0.66, 0, md, 0.04); add(new THREE.RingGeometry(R * 0.3, R * 0.38, 20), md, 0, 0, 0.04); }
  else if (rim.style === 'mesh') { add(new THREE.RingGeometry(R * 0.55, R * 0.62, 24), mc, 0, 0, 0.03); add(new THREE.RingGeometry(R * 0.28, R * 0.34, 20), mc, 0, 0, 0.03); sp(14, R * 0.9, R * 0.045, R * 0.45, 0.1, mc, 0.02); }
  else { const geo = new THREE.BoxGeometry(R * 0.92, R * 0.1, 0.12); for (let i = 0; i < 5; i++) for (const d of [-1, 1]) { const a = i / 5 * Math.PI * 2 + d * 0.13; add(geo, mc, Math.cos(a) * R * 0.46, Math.sin(a) * R * 0.46, 0.02, a); } add(new THREE.CircleGeometry(R * 0.2, 12), mc, 0, 0, 0.06); }
  if (rim.glow) { add(new THREE.RingGeometry(R * 0.82, R * 0.9, 28), rimMat(rim.glow, 1, 1), 0, 0, 0.08); }
  return G;
}

// ---- Wetter: Regen, Nässe, Pfützen ----------------------------------------------------------
function makeRain(W) {
  const n = 1400, pos = new Float32Array(n * 6), base = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { base[i * 3] = (Math.random() - 0.5) * 140; base[i * 3 + 1] = Math.random() * 90 - 45; base[i * 3 + 2] = -6 - Math.random() * 230; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xb9c7dc, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  m.frustumCulled = false; m.visible = false; SC.cam.add(m);
  W.rain = { mesh: m, base, n, t: 0 };
}
function updateWeather(dt, spd) {
  const W = SC.W; if (!W) return;
  const k = clamp(WX.rain + WX.wet * 0.45, 0, 1), th = W.th;
  W.wxK += (k - W.wxK) * Math.min(1, dt * 2);
  const wk = W.wxK;
  if (W.asphaltMat) { W.asphaltMat.color.setScalar(1 - 0.5 * clamp(WX.wet, 0, 1)); W.asphaltMat.specular.setScalar(0.42 * clamp(WX.wet, 0, 1)); }
  const pt = WX.puddleOn ? clamp((WX.wet - 0.5) * 2.4, 0, 0.7) : 0; W.pudA += (pt - W.pudA) * Math.min(1, dt * 1.5); W.pudMat.opacity = W.pudA;
  const lf = { day: 1, dusk: 0.6, night: 0.22 }[window.__tod || 'day'] || 1;
  const gray = new THREE.Color(0x6d7782).multiplyScalar(lf);
  SC.scene.fog.color.copy(new THREE.Color(th.fog)).lerp(gray, 0.65 * wk);
  SC.scene.fog.near = th.fn * (1 - 0.55 * wk); SC.scene.fog.far = th.ff * (1 - 0.5 * wk);
  W.sun.intensity = th.si * (1 - 0.65 * wk); W.hemi.intensity = th.hi * (1 - 0.18 * wk);
  const cvs = SC.r.domElement, f = wk > 0.04 ? 'saturate(' + (1 - 0.4 * wk).toFixed(2) + ') brightness(' + (1 - 0.14 * wk).toFixed(2) + ')' : '';
  if (cvs.style.filter !== f) cvs.style.filter = f;
  // Regen
  const R = W.rain, show = WX.rain > 0.04;
  R.mesh.visible = show;
  if (show) {
    R.mesh.material.opacity = Math.min(0.55, 0.12 + WX.rain * 0.5);
    R.t += dt; const pos = R.mesh.geometry.attributes.position.array, fall = 70 + 40 * WX.rain, slant = clamp(spd / 700, 0, 1) * 26, len = 3 + WX.rain * 4;
    for (let i = 0; i < R.n; i++) {
      let y = R.base[i * 3 + 1] - (fall * 0.75) * dt; if (y < -45) y += 90; R.base[i * 3 + 1] = y;
      const x = R.base[i * 3], z = R.base[i * 3 + 2], o = i * 6;
      pos[o] = x; pos[o + 1] = y; pos[o + 2] = z; pos[o + 3] = x; pos[o + 4] = y - len; pos[o + 5] = z + slant * 0.25 * len / 6;
    }
    R.mesh.geometry.attributes.position.needsUpdate = true;
  }
}

// ---- Safety Car -------------------------------------------------------------------------------
function makeSCModel() {
  const g = new THREE.Group();
  const body = new THREE.MeshPhongMaterial({ color: 0xffc400, shininess: 80 }), dark = new THREE.MeshLambertMaterial({ color: 0x15171c });
  const add = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; };
  add(50, 5, 20, 0, 6, 0, body); add(26, 5, 17, -4, 10.5, 0, body); add(14, 3.4, 18, -6, 11.4, 0, dark);
  add(4, 1.4, 22, -22, 11, 0, dark); add(3, 3, 18, 24, 5, 0, dark);
  const lm = new THREE.MeshBasicMaterial({ color: 0xff8800 });
  const l1 = add(3, 1.8, 6, -6, 13.8, 5, lm), l2 = add(3, 1.8, 6, -6, 13.8, -5, lm);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 4, 12), dark); w.rotation.x = Math.PI / 2; w.position.set(sx * 17, 4.2, sz * 10.5); g.add(w); }
  g.userData = { lm };
  return g;
}
function updateSCObj(sc, t) {
  const W = SC.W; if (!W || !W.sc) return;
  W.sc.visible = !!sc; if (!sc) return;
  W.sc.position.set(sc.x, 0, sc.y); W.sc.rotation.y = -sc.a;
  W.sc.userData.lm.color.setHex(Math.floor(t * 6) % 2 ? 0xff8800 : 0x331a00);
}
function updateDamageVisual(c) {
  if (!c.obj) return; const fw = c.obj.userData.fw, d = c.dmgFW;
  fw[0].scale.z = 1 - 0.38 * d; fw[1].scale.z = 1 - 0.3 * d; fw[1].rotation.x = 0.35 * d;
  for (let k = 4; k < fw.length; k++) fw[k].scale.z = 1 - 0.3 * d; fw[2].visible = d < 0.45; fw[3].visible = d < 0.75; fw[0].position.x = 25.5 - 3 * d; fw[0].rotation.z = 0.12 * d;
}

function applyGfx() {
  if (!SC.r) return; SC.r.shadowMap.enabled = !!OPT.shadow; SC.r.shadowMap.type = THREE.PCFSoftShadowMap;
  const w = SC.W;
  if (w && w.sun) { w.sun.castShadow = !!OPT.shadow; const sh = w.sun.shadow; sh.mapSize.set(2048, 2048); const k = 260; Object.assign(sh.camera, { left: -k, right: k, top: k, bottom: -k, near: 10, far: 2200 }); sh.camera.updateProjectionMatrix(); sh.bias = -0.0006; }
  if (w) w.group.traverse(o => { if (o.isMesh && !o.isInstancedMesh) o.receiveShadow = !!OPT.shadow; });
  if (typeof cars !== 'undefined' && cars) cars.forEach(c => { if (c.obj) c.obj.traverse(o => { if (o.isMesh) o.castShadow = !!OPT.shadow; }); });
  if (typeof resize === 'function') resize();
}
