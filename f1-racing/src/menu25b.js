// ---- Hauptmenü 2.0: 3D-Szene (Bühnen: hero, track, trophy, box, garage, tech) ---------------------------------------------------------
const M25ST = {
  hero:   { pos: [0.3, 1.5, 6.3], look: [0.7, 1.38, 0], fov: 30, bg: 0x0c0204, key: [0xffe9dc, 1.0, [2.5, 4, 5]], r1: [0xff1a2e, 2.2], r2: [0xff5a3c, 1.4], hemi: 0.42 },
  track:  { pos: [-5.2, 1.1, 7.5], look: [0.8, 0.9, 0], fov: 38, bg: 0x1c1218, key: [0xffd2b0, 1.15, [-4, 6, 6]], r1: [0xff6a2a, 1.3], r2: [0xff2a4a, 0.9], hemi: 0.42 },
  trophy: { pos: [0.4, 1.6, 6.0], look: [0.8, 1.45, 0], fov: 30, bg: 0x0b0804, key: [0xffe2a0, 1.0, [1, 6, 4]], r1: [0xffb81c, 1.6], r2: [0xff6a1c, 0.9], hemi: 0.4 },
  box:    { pos: [-3.6, 1.7, 7.8], look: [0.8, 1.2, 0], fov: 34, bg: 0x08090c, key: [0xf3f6ff, 1.1, [-2, 6, 5]], r1: [0xff2a3a, 1.0], r2: [0x9ab8ff, 0.35], hemi: 0.5 },
  garage: { pos: [-3.6, 1.35, 6.6], look: [0.6, 0.6, 0], fov: 36, bg: 0x08090c, key: [0xf3f6ff, 1.2, [-2, 5, 4]], r1: [0xff2a3a, 1.0], r2: [0x9ab8ff, 0.35], hemi: 0.5 },
  tech:   { pos: [-2.6, 2.4, 6.4], look: [1.2, 0.8, 0], fov: 36, bg: 0x03060a, key: [0x7fd8ff, 1.4, [0, 6, 4]], r1: [0x14d7ff, 2.4], r2: [0xff2a3a, 1.8], hemi: 0.35 },
};
const M25X = { r: null, scene: null, cam: null, G: {}, car: null, cars: {}, cur: 'hero', prev: null, fade: 0, camNow: null, camGoal: null, L: {}, clock: 0, ptsTrack: null, conf: null, trophy: null, tech: null };

function m25mkCar(team, isPlayer) {
  let c;
  try {
    if (isPlayer) c = owF1Model(1);
    else { const m = makeCarModel({ team, color: team.color, accent: team.accent, tyre: 'M', livery: null, helmet: null, num: team.drivers[0].num, id: 0 }, false, true); c = owFitCar(m, 5.6, OW.F1_FLIP); }
  } catch (e) { c = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(1, 0.4, 5), new THREE.MeshStandardMaterial({ color: team.color })); b.position.y = 0.3; c.add(b); }
  c.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  return c;
}
function m25backdrop() { // animierter roter Motorsport-Hintergrund (Shader)
  const mat = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, c1: { value: new THREE.Color(0xff1230) }, c2: { value: new THREE.Color(0x330006) } }, depthWrite: false,
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec2 v; uniform float t; uniform vec3 c1; uniform vec3 c2;
      float band(vec2 p,float off,float amp,float fr,float sp,float w){ float y = off + amp*sin(p.x*fr + t*sp) + 0.06*sin(p.x*fr*2.3 - t*sp*1.4); return exp(-abs(p.y-y)/w); }
      void main(){ vec2 p = v; float g = 0.0;
        g += band(p,0.62,0.20,3.0,0.30,0.030)*1.0; g += band(p,0.50,0.16,2.4,-0.25,0.045)*0.8; g += band(p,0.72,0.12,4.2,0.40,0.018)*0.9; g += band(p,0.40,0.22,2.0,0.22,0.060)*0.55; g += band(p,0.58,0.10,5.5,-0.5,0.012)*0.7;
        float rad = 1.0 - smoothstep(0.0,0.75,distance(p,vec2(0.52,0.55)));
        vec3 col = c2*(0.35+rad*1.6) + c1*g*(0.55+0.6*rad) + vec3(1.0,0.78,0.72)*pow(g,3.0)*0.16;
        col *= (smoothstep(0.0,0.18,p.y)*0.9+0.1)*0.82; col *= 1.0 - 0.55*smoothstep(0.55,1.0,distance(p,vec2(0.5,0.5)));
        gl_FragColor = vec4(col,1.0); }`,
  });
  return mat;
}
function m25buildStages(teamIdx) {
  const X = M25X, sc = X.scene; X.G = {};
  const L = loadoutNow(), T = TEAMS[state.teamIdx], n = TEAMS.length;
  const suitMain = (L.suit && L.suit.main) || T.color, suitSec = (L.suit && L.suit.sec) || T.accent;
  const hel = L.helm ? { base: L.helm.base || '#f2f2f2', acc: L.helm.acc || T.accent } : { base: '#f2f2f2', acc: T.accent };
  const A = TEAMS[(state.teamIdx + 1) % n], B = TEAMS[(state.teamIdx + 4) % n], C = TEAMS[(state.teamIdx + 7) % n];
  const mk = (team, drv, pose, extra) => m25driver(Object.assign({ name: drv.first + drv.last, team: team.short, suit: team.color, sec: team.accent, pose }, extra || {}));
  const me = m25driver({ name: (L.drv.first || 'Fahrer') + (L.drv.last || ''), team: T.short, suit: suitMain, sec: suitSec, pose: 'cross', beard: true });
  const flo = (r, col, rough) => { const f = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshStandardMaterial({ color: col, roughness: rough == null ? 0.55 : Math.max(rough, 0.5), metalness: 0.12 })); f.rotation.x = -Math.PI / 2; return f; };
  const G = n => { const g = new THREE.Group(); g.visible = false; sc.add(g); X.G[n] = g; return g; };

  // hero: rote Welle + drei Fahrer + Auto
  { const g = G('hero'), bd = new THREE.Mesh(new THREE.PlaneGeometry(30, 14), m25backdrop()); bd.position.set(0.5, 2.6, -5); g.add(bd); X.bd = bd;
    const fl = flo(9, 0x0c0508, 0.3); g.add(fl);
    const L1 = mk(A, A.drivers[0], 'sides', { helm: { base: '#f0f0f0', acc: A.accent }, beard: false });
    const R1 = mk(B, B.drivers[1], 'hips', { beard: true });
    L1.position.set(-1.25, 0, -0.5); L1.rotation.y = 0.32; R1.position.set(1.3, 0, -0.45); R1.rotation.y = -0.34; me.position.set(0, 0, 0.5);
    const grp = new THREE.Group(); grp.position.x = 1.0; grp.add(L1, R1, me); g.add(grp); X.heroDrv = [L1, me, R1]; X.heroGrp = grp; }
  // track: Asphalt, Randsteine, Leitplanke, Tribüne, Streifen
  { const g = G('track'), road = new THREE.Mesh(new THREE.PlaneGeometry(240, 11), new THREE.MeshStandardMaterial({ color: 0x1a1a20, roughness: 0.9 })); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.0, 0); g.add(road);
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(240, 80), new THREE.MeshStandardMaterial({ color: 0x1b3a22, roughness: 1 })); grass.rotation.x = -Math.PI / 2; grass.position.set(0, -0.02, -30); g.add(grass); const g2 = grass.clone(); g2.position.z = 30; g.add(g2);
    for (const s of [-1, 1]) { const ln = new THREE.Mesh(new THREE.PlaneGeometry(240, 0.18), new THREE.MeshBasicMaterial({ color: 0xffffff })); ln.rotation.x = -Math.PI / 2; ln.position.set(0, 0.01, s * 5.0); g.add(ln);
      const cb = m25ctex(256, 8, (c, w, h) => { for (let i = 0; i < 32; i++) { c.fillStyle = i % 2 ? '#fff' : '#e8002d'; c.fillRect(i * 8, 0, 8, h); } }); cb.wrapS = THREE.RepeatWrapping; cb.repeat.set(30, 1);
      const cu = new THREE.Mesh(new THREE.PlaneGeometry(240, 0.7), new THREE.MeshBasicMaterial({ map: cb })); cu.rotation.x = -Math.PI / 2; cu.position.set(0, 0.012, s * 5.6); g.add(cu); }
    const wall = new THREE.Mesh(new THREE.BoxGeometry(240, 1.0, 0.4), new THREE.MeshStandardMaterial({ color: 0xc8cbd2, roughness: 0.5 })); wall.position.set(0, 0.5, -9.5); g.add(wall);
    const ad = new THREE.Mesh(new THREE.PlaneGeometry(240, 0.9), new THREE.MeshBasicMaterial({ map: m25ctex(1024, 32, (c, w, h) => { c.fillStyle = '#12141a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { c.fillStyle = ['#e8002d', '#ffd60a', '#ffffff', '#14d7ff'][i % 4]; c.font = '900 26px Impact, sans-serif'; c.fillText(['FORMEL FRITTEN', 'NOVA', 'TURBO', 'FRITTEN', 'APEX', 'NOVA', 'BRUMM', 'TURBO', 'FRITTEN'][i], i * 116 + 6, 25); } }) })); ad.material.map.wrapS = THREE.RepeatWrapping; ad.material.map.repeat.set(9, 1); ad.position.set(0, 0.55, -9.28); g.add(ad);
    const st = new THREE.Mesh(new THREE.BoxGeometry(240, 7, 6), new THREE.MeshStandardMaterial({ color: 0x23252d, roughness: 0.9 })); st.position.set(0, 4.5, -15); g.add(st);
    const crowd = new THREE.Mesh(new THREE.PlaneGeometry(240, 6), new THREE.MeshBasicMaterial({ map: m25ctex(512, 64, (c, w, h) => { c.fillStyle = '#1a1c23'; c.fillRect(0, 0, w, h); for (let i = 0; i < 1400; i++) { c.fillStyle = ['#e8002d', '#ffd60a', '#fff', '#14d7ff', '#ff7a1a', '#3a6cff'][i % 6]; c.globalAlpha = 0.35 + Math.random() * 0.5; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }) })); crowd.position.set(0, 4.3, -11.9); g.add(crowd);
    const N = 70, pg = new THREE.BufferGeometry(), P = new Float32Array(N * 3); for (let i = 0; i < N; i++) { P[i * 3] = (Math.random() - 0.5) * 40; P[i * 3 + 1] = 0.15 + Math.random() * 2.2; P[i * 3 + 2] = (Math.random() - 0.5) * 12; }
    pg.setAttribute('position', new THREE.BufferAttribute(P, 3)); const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.05, transparent: true, opacity: 0.45 })); g.add(pts); X.ptsTrack = pts;
    const sun = new THREE.Mesh(new THREE.CircleGeometry(14, 40), new THREE.MeshBasicMaterial({ color: 0xff6a3a, transparent: true, opacity: 0.35 })); sun.position.set(-26, 18, -60); g.add(sun); }
  // trophy: Pokal, Konfetti, Scheinwerferkegel, Fahrer
  { const g = G('trophy'), fl = flo(8, 0x120d05, 0.25); g.add(fl);
    const gold = new THREE.MeshStandardMaterial({ color: 0xe0a820, roughness: 0.34, metalness: 0.85 });
    const prof = [[0.001, 0], [0.26, 0], [0.26, 0.06], [0.14, 0.1], [0.07, 0.15], [0.06, 0.45], [0.12, 0.52], [0.26, 0.75], [0.3, 1.0], [0.27, 1.12], [0.2, 1.1], [0.2, 0.95], [0.001, 0.8]].map(p => new THREE.Vector2(p[0], p[1]));
    const tr = new THREE.Group(); const cup = new THREE.Mesh(new THREE.LatheGeometry(prof, 32), gold); tr.add(cup);
    for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.025, 8, 24, Math.PI), gold); h.position.set(s * 0.29, 0.86, 0); h.rotation.z = s > 0 ? -Math.PI / 2 : Math.PI / 2; tr.add(h); }
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.5, 24), new THREE.MeshStandardMaterial({ color: 0x15161b, roughness: 0.3, metalness: 0.5 })); base.position.y = -0.25; tr.add(base);
    tr.position.set(2.0, 0.5, 0.4); tr.scale.setScalar(1.35); g.add(tr); X.trophy = tr;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.2, 9, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd78a, transparent: true, opacity: 0.09, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); cone.position.set(1.4, 4.5, 0.2); g.add(cone);
    const meT = m25driver({ name: (L.drv.first || 'F') + 'T' + (L.drv.last || ''), team: T.short, suit: suitMain, sec: suitSec, pose: 'cup', beard: true, helm: hel }); meT.position.set(0.7, 0, 0.4); meT.rotation.y = -0.15; g.add(meT); X.trophyDrv = meT;
    const N = 220, cg = new THREE.BufferGeometry(), P = new Float32Array(N * 3), Cc = new Float32Array(N * 3); const pal = [0xffd60a, 0xe8002d, 0xffffff, 0x14d7ff, 0xff7a1a];
    for (let i = 0; i < N; i++) { P[i * 3] = (Math.random() - 0.3) * 8; P[i * 3 + 1] = Math.random() * 8; P[i * 3 + 2] = (Math.random() - 0.5) * 4; const c = new THREE.Color(pal[i % 5]); Cc.set([c.r, c.g, c.b], i * 3); }
    cg.setAttribute('position', new THREE.BufferAttribute(P, 3)); cg.setAttribute('color', new THREE.BufferAttribute(Cc, 3));
    const cf = new THREE.Points(cg, new THREE.PointsMaterial({ size: 0.09, vertexColors: true })); g.add(cf); X.conf = cf; }
  // box (Karriere) + garage (Auto im Detail)
  for (const nm of ['box', 'garage']) {
    const g = G(nm), fl = flo(14, 0x16181e, 1); fl.material.metalness = 0; g.add(fl);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(30, 9), new THREE.MeshStandardMaterial({ map: m25ctex(1024, 300, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1c1f27'); gr.addColorStop(1, '#0d0f14'); c.fillStyle = gr; c.fillRect(0, 0, w, h); for (let i = 0; i < 18; i++) { c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(i * 58, 0, 3, h); } c.fillStyle = T.color; c.fillRect(0, h * 0.62, w, 22); c.fillStyle = 'rgba(255,255,255,.9)'; c.font = '900 120px "Big Shoulders Display", Impact, sans-serif'; c.textAlign = 'center'; c.fillText(T.short.toUpperCase(), w / 2, h * 0.42); }), roughness: 0.8 })); back.position.set(0.8, 4.5, -4.5); g.add(back);
    for (let i = 0; i < 3; i++) { const lt = new THREE.Mesh(new THREE.BoxGeometry(7, 0.12, 0.5), new THREE.MeshBasicMaterial({ color: 0xffffff })); lt.position.set(-3 + i * 3.6, 6.4, -1.5 + i * 0.3); g.add(lt); }
    for (let k = 0; k < 2; k++) for (let i = 0; i < 4; i++) { const ty = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.17, 10, 20), new THREE.MeshStandardMaterial({ color: 0x0f0f12, roughness: 0.9 })); ty.rotation.x = Math.PI / 2; ty.position.set(4.6 + k * 0.8, 0.17 + i * 0.34, -2.4); g.add(ty); const rm = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.02, 6, 20), new THREE.MeshBasicMaterial({ color: [0xe8002d, 0xffd60a, 0xffffff][i % 3] })); rm.rotation.x = Math.PI / 2; rm.position.set(4.6 + k * 0.8, 0.17 + i * 0.34 + 0.15, -2.4); g.add(rm); }
    const cart = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.0, 0.7), new THREE.MeshStandardMaterial({ color: 0xc41230, roughness: 0.5, metalness: 0.3 })); cart.position.set(-3.8, 0.5, -2.2); g.add(cart);
    if (nm === 'box') { const d1 = mk(T, L.drv, 'cross', { suit: suitMain, sec: suitSec, beard: true, name: (L.drv.first || 'F') + 'B' + (L.drv.last || '') }), tm = T.drivers[1 - (state.drvIdx | 0)] || T.drivers[1], d2 = mk(T, tm, 'sides', { helm: hel }); d1.position.set(-1.9, 0, 1.6); d1.rotation.y = 0.45; d2.position.set(3.9, 0, 1.2); d2.rotation.y = -0.5; g.add(d1, d2); X.boxDrv = [d1, d2]; } }
  // tech: Raster + Drahtgitter-Auto + Ringe
  { const g = G('tech'), gr = new THREE.GridHelper(40, 40, 0x14d7ff, 0x0b3a4a); gr.position.y = 0; g.add(gr); const gr2 = new THREE.GridHelper(40, 40, 0xe8002d, 0x3a0b14); gr2.position.y = 8; g.add(gr2);
    const rings = []; for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(2.4 + i * 0.9, 0.012, 6, 80), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xe8002d : 0x14d7ff, transparent: true, opacity: 0.55 })); r.rotation.x = Math.PI / 2; r.position.set(1.2, 0.05 + i * 0.02, 0); g.add(r); rings.push(r); } X.rings = rings;
    const N = 160, pg = new THREE.BufferGeometry(), P = new Float32Array(N * 3); for (let i = 0; i < N; i++) { P[i * 3] = (Math.random() - 0.5) * 24; P[i * 3 + 1] = Math.random() * 7; P[i * 3 + 2] = (Math.random() - 0.5) * 14; }
    pg.setAttribute('position', new THREE.BufferAttribute(P, 3)); const pt = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0x14d7ff, size: 0.05, transparent: true, opacity: 0.7 })); g.add(pt); X.techPts = pt; }

  // Auto (eigenes), wird zwischen den Bühnen umgehängt
  X.car = m25mkCar(T, true); X.carHolder = new THREE.Group(); X.carHolder.add(X.car); sc.add(X.carHolder);
  X.wire = null;
}
function m25wireCar() { // Drahtgitter-Variante fürs Tech-Bild
  const X = M25X; if (X.wire) return X.wire; const w = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: 0x14d7ff, wireframe: true, transparent: true, opacity: 0.5 });
  X.car.updateMatrixWorld(true); X.car.traverse(o => { if (o.isMesh && o.geometry) { const m = new THREE.Mesh(o.geometry, mat); o.updateWorldMatrix(true, false); m.applyMatrix4(o.matrixWorld.clone().premultiply(new THREE.Matrix4().copy(X.car.parent.matrixWorld).invert())); w.add(m); } });
  X.wire = w; return w;
}
function m25place(stage) { // Auto + Sichtbarkeit je Bühne
  const X = M25X, h = X.carHolder; h.rotation.set(0, 0, 0); h.scale.setScalar(1);
  if (X.wire && X.wire.parent) X.wire.parent.remove(X.wire);
  X.car.visible = true;
  if (stage === 'hero') { h.position.set(2.4, 0, -3.2); h.rotation.y = -0.85 + Math.PI; h.scale.setScalar(1.15); }
  else if (stage === 'track') { h.position.set(0, 0, 1.0); h.rotation.y = Math.PI / 2; }
  else if (stage === 'box') { h.position.set(0.9, 0.0, -0.6); h.rotation.y = 0.55; h.scale.setScalar(1.1); }
  else if (stage === 'garage') { h.position.set(0.6, 0, 0); h.rotation.y = 0.7; h.scale.setScalar(1.0); }
  else if (stage === 'trophy') { X.car.visible = false; }
  else if (stage === 'tech') { X.car.visible = false; const w = m25wireCar(); h.position.set(1.2, 0.3, 0); h.scale.setScalar(1.3); h.add(w); }
}
function m25setStage(name, instant) {
  const X = M25X; if (!X.scene || name === X.cur && !instant) return;
  X.prev = X.cur; X.cur = name; for (const k in X.G) X.G[k].visible = k === name; m25place(name);
  const s = M25ST[name]; X.camGoal = { pos: new THREE.Vector3(...s.pos), look: new THREE.Vector3(...s.look), fov: s.fov };
  if (instant || !X.camNow) X.camNow = { pos: X.camGoal.pos.clone(), look: X.camGoal.look.clone(), fov: s.fov };
  X.flash = instant ? 0 : 1; const fx = document.querySelector('#m25 .m25wipe'); if (fx) { fx.classList.remove('go'); void fx.offsetWidth; if (!instant) fx.classList.add('go'); }
}
function m25initScene(cv) {
  const X = M25X; try { X.r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); } catch (e) { X.r = null; return false; }
  const dpr = window.devicePixelRatio || 1; X.r.setPixelRatio(Math.min(dpr, OPT && OPT.quality === 'low' ? 1 : 1.5));
  X.scene = new THREE.Scene(); X.scene.background = new THREE.Color(0x0c0204); X.scene.fog = new THREE.Fog(0x0c0204, 14, 60);
  X.cam = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
  X.L.hemi = new THREE.HemisphereLight(0xffffff, 0x221018, 0.55); X.L.key = new THREE.DirectionalLight(0xffffff, 2); X.L.r1 = new THREE.PointLight(0xff1a2e, 3, 30); X.L.r2 = new THREE.PointLight(0xff5a3c, 2, 30);
  X.L.r1.position.set(-4, 3, -3); X.L.r2.position.set(5, 2.5, -2.5); X.scene.add(X.L.hemi, X.L.key, X.L.r1, X.L.r2, X.L.key.target);
  m25buildStages(); return true;
}
function m25resize() { const X = M25X, cv = X.r && X.r.domElement; if (!cv) return; const w = cv.clientWidth || innerWidth, h = cv.clientHeight || innerHeight; X.r.setSize(w, h, false); X.cam.aspect = w / h; X.cam.updateProjectionMatrix(); X.aspect = w / h; }
const m25ease = t => t * t * (3 - 2 * t);
function m25frame(ts) {
  const X = M25X; if (!M25.on || !X.r) return; M25.raf = requestAnimationFrame(m25frame);
  if (scr !== 'main' || document.hidden) return;
  const dt = Math.min(0.05, (ts - (X.last || ts)) / 1000); X.last = ts; X.clock += dt; const t = X.clock;
  // Gamepad-Navigation
  m25pad();
  // Licht/Hintergrund zur aktiven Bühne überblenden
  const s = M25ST[X.cur], k = 1 - Math.pow(0.0015, dt);
  const bg = new THREE.Color(s.bg); X.scene.background.lerp(bg, k); X.scene.fog.color.copy(X.scene.background);
  X.L.key.color.lerp(new THREE.Color(s.key[0]), k); X.L.key.intensity += (s.key[1] - X.L.key.intensity) * k; X.L.key.position.set(...s.key[2]);
  X.L.r1.color.lerp(new THREE.Color(s.r1[0]), k); X.L.r1.intensity += (s.r1[1] - X.L.r1.intensity) * k; X.L.r2.color.lerp(new THREE.Color(s.r2[0]), k); X.L.r2.intensity += (s.r2[1] - X.L.r2.intensity) * k; X.L.hemi.intensity += (s.hemi - X.L.hemi.intensity) * k;
  // Kamera: weich zum Ziel + Maus-Parallax + leichtes Atmen
  const g = X.camGoal, c = X.camNow, kc = 1 - Math.pow(0.02, dt);
  c.pos.lerp(g.pos, kc); c.look.lerp(g.look, kc); c.fov += (g.fov - c.fov) * kc;
  const mx = M25.mx, my = M25.my, br = Math.sin(t * 0.35) * 0.12, drift = Math.sin(t * 0.2) * 0.25;
  X.cam.position.set(c.pos.x + mx * 0.55 + drift * (X.cur === 'track' ? 0.3 : 1), c.pos.y - my * 0.25 + br * 0.4, c.pos.z + Math.cos(t * 0.17) * 0.18);
  X.cam.lookAt(c.look.x + mx * 0.15, c.look.y - my * 0.08, c.look.z); X.cam.fov = c.fov * (X.aspect < 1 ? 1.5 : 1); X.cam.updateProjectionMatrix();
  // Hochformat: Motiv nach oben schieben
  X.cam.setViewOffset && (X.aspect < 1 ? X.cam.setViewOffset(innerWidth, innerHeight, 0, innerHeight * 0.12, innerWidth, innerHeight) : X.cam.clearViewOffset());
  // Animationen der Bühnen
  if (X.cur === 'hero') {
    if (X.bd) X.bd.material.uniforms.t.value = t; X.heroDrv.forEach((d, i) => { d.scale.y = 1 + Math.sin(t * 1.3 + i) * 0.004; const hd = d.userData.head; if (hd) hd.rotation.y = Math.sin(t * 0.4 + i * 2) * 0.12; });
    X.carHolder.rotation.y = -0.85 + Math.PI + Math.sin(t * 0.25) * 0.05;
  } else if (X.cur === 'track') {
    X.carHolder.position.x = Math.sin(t * 0.6) * 1.6; X.carHolder.rotation.y = Math.PI / 2 + Math.sin(t * 0.6) * 0.03; const P = X.ptsTrack.geometry.attributes.position; for (let i = 0; i < P.count; i++) { let x = P.getX(i) - dt * 22; if (x < -20) x += 40; P.setX(i, x); } P.needsUpdate = true;
  } else if (X.cur === 'trophy') {
    X.trophy.rotation.y = t * 0.8; const P = X.conf.geometry.attributes.position; for (let i = 0; i < P.count; i++) { let y = P.getY(i) - dt * (0.9 + (i % 5) * 0.25); if (y < 0) y += 8; P.setY(i, y); P.setX(i, P.getX(i) + Math.sin(t * 1.5 + i) * dt * 0.3); } P.needsUpdate = true;
    const hd = X.trophyDrv.userData.head; if (hd) hd.rotation.y = Math.sin(t * 0.5) * 0.1 + 0.2;
  } else if (X.cur === 'box') {
    X.carHolder.rotation.y = 0.55 + Math.sin(t * 0.3) * 0.08; X.boxDrv.forEach((d, i) => { const hd = d.userData.head; if (hd) hd.rotation.y = Math.sin(t * 0.5 + i) * 0.15; });
  } else if (X.cur === 'garage') { X.carHolder.rotation.y = t * 0.35;
  } else if (X.cur === 'tech') { X.carHolder.rotation.y = t * 0.5; X.rings.forEach((r, i) => { r.rotation.z = t * (0.2 + i * 0.1) * (i % 2 ? -1 : 1); r.scale.setScalar(1 + Math.sin(t + i) * 0.03); }); X.techPts.rotation.y = t * 0.03; }
  X.r.render(X.scene, X.cam);
}
