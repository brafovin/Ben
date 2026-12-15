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
  SC.r.setPixelRatio(Math.min(dpr, 1.75)); SC.r.setSize(w, h, false);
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
  const W = { group: g, lights: [], crew: [], th };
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
  const stand = (x, z, ang, len) => {
    const gr = new THREE.Group(); gr.position.set(x, 0, z); gr.rotation.y = ang; g.add(gr);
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
function makeCarModel(c, isPlayer) {
  const g = new THREE.Group();
  const lv = c.livery;
  const col = new THREE.Color(lv ? lv.main : c.color), acc = new THREE.Color(lv ? lv.acc : c.accent), sec = new THREE.Color(lv ? lv.sec : c.color);
  const mBody = new THREE.MeshPhongMaterial({ color: lv && lv.pat && lv.pat !== 'none' ? 0xffffff : col, shininess: 70, specular: 0x555555 });
  if (lv && lv.pat && lv.pat !== 'none') mBody.map = liveryTexture(lv);
  const mSec = new THREE.MeshPhongMaterial({ color: sec, shininess: 70, specular: 0x555555 });
  const mAcc = new THREE.MeshPhongMaterial({ color: acc, shininess: 40 });
  const mDark = new THREE.MeshLambertMaterial({ color: 0x141519 });
  const mTyre = new THREE.MeshLambertMaterial({ color: 0x0e0e10 });
  const box = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; };
  box(40, 0.9, 15, 1, 1.5, 0, mDark);                                  // Unterboden
  box(24, 4.2, 5.8, 3, 4, 0, mBody);                                    // Monocoque
  const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 2.5, 19, 8), mBody); nose.rotation.z = -Math.PI / 2; nose.position.set(23, 3.5, 0); g.add(nose);
  box(15, 3.6, 4.2, -4, 3.6, 5.4, lv ? mSec : mBody); box(15, 3.6, 4.2, -4, 3.6, -5.4, lv ? mSec : mBody); // Seitenkästen
  box(18, 3.6, 4.4, -10, 5.6, 0, mBody);                                // Motorabdeckung
  box(5, 3.2, 3.4, -1, 7.6, 0, mDark);                                  // Airbox
  box(13, 4.4, 0.5, -15.5, 8.2, 0, mAcc);                               // Finne
  box(6, 0.7, 3.4, 3.5, 6.3, 0, mDark);                                 // Cockpit
  box(3.4, 0.4, 3.2, 8, 5.2, 0, mAcc);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(1.8, 10, 8), c.helmet ? new THREE.MeshPhongMaterial({ color: c.helmet.main, shininess: 90 }) : mAcc); helmet.position.set(2.6, 7.6, 0); g.add(helmet);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.32, 5, 12, Math.PI), mDark); halo.rotation.set(Math.PI / 2, 0, 0); halo.rotation.z = Math.PI / 2; halo.position.set(3.4, 7.6, 0); g.add(halo);
  box(0.5, 2.6, 0.5, 9.2, 6.2, 0, mDark);
  // Frontflügel
  const fw = [box(4.5, 0.5, 21, 25.5, 1.8, 0, mDark), box(3.2, 0.5, 19, 22.4, 2.9, 0, mAcc),
    box(6, 3.4, 0.5, 24.5, 3, 10.6, mBody), box(6, 3.4, 0.5, 24.5, 3, -10.6, mBody)];
  // Heckflügel
  box(5.5, 0.7, 17, -22, 10, 0, mDark); box(3.6, 0.6, 16, -21.6, 7.6, 0, mAcc);
  box(8, 7.4, 0.5, -21.5, 8.6, 8.6, mBody); box(8, 7.4, 0.5, -21.5, 8.6, -8.6, mBody);
  box(1.4, 6.4, 1.6, -19, 6, 0, mDark); box(4, 3, 3.4, -23, 3.4, 0, mDark);
  // Aufhängung
  box(1, 0.5, 8.6, 15, 3.8, 5.6, mDark); box(1, 0.5, 8.6, 15, 3.8, -5.6, mDark); box(1, 0.5, 8.6, -14.5, 3.8, 5.6, mDark); box(1, 0.5, 8.6, -14.5, 3.8, -5.6, mDark);
  // Räder
  const rings = [], wheels = {};
  const mkWheel = (x, z, r, wd, name, front) => {
    const steer = new THREE.Group(); steer.position.set(x, r, z); g.add(steer);
    const spin = new THREE.Group(); steer.add(spin);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, wd, 14), mTyre); t.rotation.x = Math.PI / 2; spin.add(t);
    const ringM = new THREE.MeshBasicMaterial({ color: COMP[c.tyre].col });
    const rg = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.985, r * 0.985, 0.5, 14, 1, true), ringM); rg.rotation.x = Math.PI / 2; rg.position.z = (z > 0 ? 1 : -1) * (wd / 2 + 0.05); spin.add(rg);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.45, r * 0.45, 0.6, 8), mAcc); hub.rotation.x = Math.PI / 2; hub.position.z = (z > 0 ? 1 : -1) * (wd / 2 + 0.1); spin.add(hub);
    rings.push(ringM); wheels[name] = { steer, spin, front };
  };
  mkWheel(15, 9.8, 3.0, 4.2, 'fr', true); mkWheel(15, -9.8, 3.0, 4.2, 'fl', true);
  mkWheel(-14.5, 10.2, 3.3, 5.8, 'rr', false); mkWheel(-14.5, -10.2, 3.3, 5.8, 'rl', false);
  // Startnummer
  const numTex = canvasTex(128, 64, (cx, w, h) => { cx.fillStyle = 'rgba(0,0,0,0)'; cx.clearRect(0, 0, w, h); cx.fillStyle = lum(c.color) > 0.55 ? '#101010' : '#ffffff'; cx.font = '800 54px Impact, "Arial Narrow", sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(c.num, w / 2, h / 2 + 2); }, 1, 1);
  const nm = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.5), new THREE.MeshBasicMaterial({ map: numTex, transparent: true })); nm.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); nm.position.set(-10, 7.46, 0); g.add(nm);
  // Schatten
  const shTex = canvasTex(64, 64, (cx, w, h) => { const gr = cx.createRadialGradient(32, 32, 4, 32, 32, 30); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, w, h); }, 1, 1);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(62, 32), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.set(0, 0.2, 0); g.add(sh);
  // Lenkrad (nur Cockpit-Kamera)
  const wheelG = new THREE.Group(); wheelG.position.set(8.6, 5.3, 0); wheelG.rotation.z = -0.5; wheelG.scale.set(0.62, 0.62, 0.62); g.add(wheelG);
  const wInner = new THREE.Group(); wheelG.add(wInner);
  const wb = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.4, 5.4), mDark); wInner.add(wb);
  const wl = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.8, 1.4), mDark); wl.position.z = 3; wInner.add(wl); const wr = wl.clone(); wr.position.z = -3; wInner.add(wr);
  const scr = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.2, 2.4), new THREE.MeshBasicMaterial({ color: 0x35ff8a })); scr.position.set(-0.4, 0.2, 0); wInner.add(scr);
  wheelG.visible = false;
  g.userData = { wheels, rings, helmet, wheelG, wInner, spin: 0, fw };
  g.traverse(o => { o.matrixAutoUpdate = true; });
  SC.W.group.add(g);
  c.obj = g;
  return g;
}
function setTyreColor(c) { if (c.obj) c.obj.userData.rings.forEach(m => m.color.set(COMP[c.tyre].col)); }
function updateCarObj(c, dt, isPlayerCockpit) {
  const g = c.obj; if (!g) return;
  g.position.set(c.x, 0, c.y); g.rotation.y = -c.a;
  g.rotation.z = c.dnf ? 0.22 : 0; if (c.out) { g.visible = false; return; }
  const u = g.userData, ang = c.vf * dt / 3.1;
  u.spin -= ang;
  for (const k in u.wheels) { const w = u.wheels[k]; w.spin.rotation.z = u.spin; if (w.front) w.steer.rotation.y = -c.steer * 0.5; }
  u.wInner.rotation.x = c.steer * 1.4;
  u.wheels.rl.steer.scale.y = c.punct ? 0.78 : 1;
}

// ---- Kameras ---------------------------------------------------------------------
const CAM_FOV = [68, 86, 92, 78];
function updateCamera(mode, c, dt) {
  const cam = SC.cam, f = [Math.cos(c.a), Math.sin(c.a)], sf = Math.min(1, c.speed / 600);
  if (SC.camMode !== mode) { SC.camMode = mode; SC.camHead = c.a; cam.fov = CAM_FOV[mode]; cam.updateProjectionMatrix(); }
  const u = c.obj.userData;
  u.helmet.visible = mode !== 1; u.wheelG.visible = mode === 1;
  if (mode === 0) {
    let d = wrapAngle(c.a - SC.camHead); SC.camHead += d * (1 - Math.exp(-5.5 * dt));
    const hx = Math.cos(SC.camHead), hz = Math.sin(SC.camHead);
    cam.position.set(c.x - hx * 62, 24 + sf * 6, c.y - hz * 62);
    cam.lookAt(c.x + f[0] * 36, 6, c.y + f[1] * 36);
    const fv = 68 + sf * 14; if (Math.abs(cam.fov - fv) > 0.2) { cam.fov += (fv - cam.fov) * Math.min(1, dt * 4); cam.updateProjectionMatrix(); }
  } else {
    const sh = (Math.random() - 0.5) * sf * 0.35;
    if (mode === 1) cam.position.set(c.x + f[0] * 4.4, 8.0 + sh * 0.2, c.y + f[1] * 4.4);
    else if (mode === 2) cam.position.set(c.x + f[0] * 27, 2.3 + sh * 0.3, c.y + f[1] * 27);
    else cam.position.set(c.x - f[0] * 23, 13.5 + sh * 0.3, c.y - f[1] * 23);
    cam.lookAt(c.x + f[0] * 120, mode === 3 ? 4 : 5.2, c.y + f[1] * 120);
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
function setStartLights(n, on) { if (!SC.W) return; SC.W.lights.forEach((m, i) => m.color.setHex(i < n && on ? 0xff2a1f : 0x330806)); }
function animateCrew(slot, active, t) {
  if (!SC.W || !SC.W.crew[slot]) return;
  SC.W.crew[slot].forEach((m, k) => {
    const b = m.userData.base;
    m.position.y = active ? Math.abs(Math.sin(t * 9 + k * 1.7)) * 3 : 0;
    m.position.x = b.x + (active ? (k < 2 ? 1 : -1) * 5 + Math.sin(t * 6 + k) * 2 : 0);
  });
}


// ---- Lackierung ----------------------------------------------------------------------------
function liveryTexture(lv) {
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = lv.main; g.fillRect(0, 0, w, h);
    const band = (a, b, col) => { g.fillStyle = col; g.fillRect(0, a * h, w, (b - a) * h); };
    if (lv.pat === 'stripe') band(0.41, 0.59, lv.acc);
    else if (lv.pat === 'dual') { band(0.28, 0.37, lv.acc); band(0.63, 0.72, lv.acc); }
    else if (lv.pat === 'split') band(0.5, 1, lv.sec);
    else if (lv.pat === 'checker') { const n = 8; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { g.fillStyle = (i + j) % 2 ? lv.acc : lv.sec; g.fillRect(i * w / n, h * (0.36 + j * 0.095), w / n, h * 0.095); } }
    else if (lv.pat === 'chevron') { g.fillStyle = lv.acc; for (let i = -1; i < 6; i++) { g.beginPath(); g.moveTo(i * 26, 0); g.lineTo(i * 26 + 13, h / 2); g.lineTo(i * 26, h); g.lineTo(i * 26 + 8, h); g.lineTo(i * 26 + 21, h / 2); g.lineTo(i * 26 + 8, 0); g.fill(); } }
  });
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
  fw[2].visible = d < 0.45; fw[3].visible = d < 0.75; fw[0].position.x = 25.5 - 3 * d; fw[0].rotation.z = 0.12 * d;
}
