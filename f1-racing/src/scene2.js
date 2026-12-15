// ---- Zusatzgrafik: animierte Zuschauer, Werbebanden, Schatten, Siegerehrung -------------------------------------
let CHEER = 0, CHEER_T = 0;
function crowdCheer(v) { CHEER_T = Math.max(CHEER_T, v); }
const DENS = [0.35, 0.7, 1];

// Zuschauer auf den Tribünenstufen: sitzende Körper und Köpfe, einzelne mit Fahnen; alle hüpfen bei Jubel
function buildCrowd(g, stands, rand) {
  const dens = DENS[OPT.crowd == null ? 2 : OPT.crowd];
  const list = [];
  for (const st of stands) {
    st.gr.updateMatrixWorld(true);
    for (let t = 0; t < 5; t++) {
      const h = 14 + t * 14 + 1, zc = 6 + t * 12;
      for (let x = -st.len / 2 + 4; x < st.len / 2 - 3; x += 3.4) {
        if (rand() > dens) continue;
        const v = new THREE.Vector3(x + (rand() - 0.5) * 1.2, h, zc + (rand() - 0.5) * 5).applyMatrix4(st.gr.matrixWorld);
        list.push({ x: v.x, y: v.y, z: v.z, ph: rand() * 6.28, f: 5 + rand() * 4, flag: rand() < 0.1 });
      }
    }
  }
  const n = list.length; if (!n) return null;
  const body = new THREE.InstancedMesh(new THREE.BoxGeometry(2.3, 4.2, 2).translate(0, 2.1, 0), new THREE.MeshLambertMaterial({ color: 0xffffff }), n);
  const head = new THREE.InstancedMesh(new THREE.SphereGeometry(1.15, 6, 5).translate(0, 5.3, 0), new THREE.MeshLambertMaterial({ color: 0xffffff }), n);
  const nf = list.filter(o => o.flag).length;
  const flagG = new THREE.BoxGeometry(0.25, 9, 0.25).translate(0, 7.5, 0);
  const cloth = new THREE.PlaneGeometry(5, 3.2).translate(2.6, 10.4, 0);
  const flags = new THREE.InstancedMesh(mergeGeoms ? mergeGeoms([flagG, cloth]) : flagG, new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }), Math.max(1, nf));
  const c = new THREE.Color();
  let fi = 0;
  list.forEach((o, i) => {
    c.setHSL(rand(), 0.5 + rand() * 0.4, 0.35 + rand() * 0.3); body.setColorAt(i, c);
    c.setHSL(0.07 + rand() * 0.03, 0.4, 0.3 + rand() * 0.45); head.setColorAt(i, c);
    if (o.flag) { o.fi = fi; c.setHSL(rand(), 0.8, 0.5); flags.setColorAt(fi++, c); }
  });
  body.frustumCulled = head.frustumCulled = flags.frustumCulled = false;
  [body, head, flags].forEach(m => g.add(m));
  flags.count = nf;
  return { list, body, head, flags, m: new THREE.Matrix4(), q: new THREE.Quaternion(), p: new THREE.Vector3(), s: new THREE.Vector3(1, 1, 1), e: new THREE.Euler(), acc: 0, still: false };
}
function updateCrowd(dt) {
  const W = SC.W; if (!W || !W.crowd) return;
  CHEER_T = Math.max(0, CHEER_T - dt * 0.14); CHEER += (CHEER_T - CHEER) * Math.min(1, dt * 2.2);
  const C = W.crowd; C.acc += dt; if (C.acc < 0.045) return; C.acc = 0;
  const t = performance.now() / 1000, k = 0.12 + CHEER * 1.1;
  if (CHEER < 0.02 && C.still) return; C.still = CHEER < 0.02;
  const { m, q, p, s, e } = C;
  for (let i = 0; i < C.list.length; i++) {
    const o = C.list[i], bob = Math.abs(Math.sin(t * o.f + o.ph)) * k * (1.4 + CHEER);
    p.set(o.x, o.y + bob, o.z); m.compose(p, q.identity(), s); C.body.setMatrixAt(i, m); C.head.setMatrixAt(i, m);
    if (o.flag) { e.set(0, Math.sin(t * 2.2 + o.ph) * 0.5, Math.sin(t * (6 + CHEER * 7) + o.ph) * (0.25 + CHEER * 0.5)); q.setFromEuler(e); p.y += 0.0; m.compose(p, q, s); C.flags.setMatrixAt(o.fi, m); }
  }
  C.body.instanceMatrix.needsUpdate = C.head.instanceMatrix.needsUpdate = C.flags.instanceMatrix.needsUpdate = true;
}

// Werbebanden entlang der Strecke (frei erfundene Marken)
const AD_BRANDS = [['VELOX', '#e8002d', '#fff'], ['NOVA ENERGY', '#0a4bd6', '#ffd60a'], ['APEX OIL', '#111', '#ffd60a'], ['HORIZON', '#0d8f4d', '#fff'], ['TURBINE', '#f26a00', '#111'], ['AURORA', '#6a2bd6', '#fff']];
function buildAds(g, trk, out, hash, nearOther, rand) {
  const N = trk.N, per = AD_BRANDS.map(() => []);
  for (let i = 0, k = 0; i < N; i += Math.round(190 / trk.ds), k++) {
    if (nearOther[i]) continue;
    const sg = k % 2 ? 1 : -1, lat = sg * (out + 1.2), x = trk.x[i] + trk.nx[i] * lat, z = trk.y[i] + trk.ny[i] * lat;
    if (hash.near(x, z, out + 30) < out - 2) continue;
    per[(k + (rand() * 3 | 0)) % AD_BRANDS.length].push({ x, z, a: -trk.th[i] + (sg < 0 ? Math.PI * 0.5 : -Math.PI * 0.5), sg });
  }
  const tmpM = new THREE.Object3D();
  AD_BRANDS.forEach((b, bi) => {
    const L = per[bi]; if (!L.length) return;
    const tex = canvasTex(512, 96, (c, w, h) => { c.fillStyle = b[1]; c.fillRect(0, 0, w, h); c.fillStyle = b[2]; c.font = '900 64px Arial Black, Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(b[0], w / 2, h / 2 + 3); c.fillRect(0, h - 8, w, 8); });
    const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(60, 11), new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide }), L.length);
    L.forEach((o, i) => { tmpM.position.set(o.x, 8.5, o.z); tmpM.rotation.set(0, o.a, 0); tmpM.updateMatrix(); mesh.setMatrixAt(i, tmpM.matrix); });
    mesh.frustumCulled = false; g.add(mesh);
  });
}

// Sonnenlicht folgt dem Spieler (Schattenwurf)
function updateSun(c) {
  const W = SC.W; if (!W || !W.sun || !OPT.shadow) return;
  const s = W.sun; if (!s.target.parent) SC.scene.add(s.target);
  s.target.position.set(c.x, 0, c.y); s.position.set(c.x - 300, 700, c.y + 250);
}

// ---- Siegerehrung ------------------------------------------------------------------------------------------
const POD = { g: null, t: 0, conf: null };
function mkPerson(suit, helmet, scale) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.9, 9, 8).translate(0, 4.5, 0), new THREE.MeshLambertMaterial({ color: suit })); g.add(body);
  const hd = new THREE.Mesh(new THREE.SphereGeometry(2.3, 10, 8).translate(0, 11.2, 0), new THREE.MeshLambertMaterial({ color: helmet })); g.add(hd);
  const vis = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1, 2.2).translate(0, 11.4, 1.4), new THREE.MeshBasicMaterial({ color: 0x0a0a10 })); g.add(vis);
  const arms = [];
  for (const sg of [-1, 1]) {
    const pv = new THREE.Group(); pv.position.set(sg * 3, 8.2, 0); g.add(pv);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 6.5, 6).translate(0, 3.25, 0), new THREE.MeshLambertMaterial({ color: suit })); pv.add(arm);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(1.1, 6, 5).translate(0, 6.8, 0), new THREE.MeshLambertMaterial({ color: 0x15161a })); pv.add(gl);
    arms.push({ pv, sg });
  }
  g.scale.setScalar(scale || 1); g.userData.arms = arms; return g;
}
function startPodium(rk) {
  if (!SC.W || !trk) return;
  clearPodium();
  const g = new THREE.Group(); POD.g = g; POD.t = 0;
  const i0 = Math.round(900 / trk.ds) % trk.N, cx = trk.x[i0], cz = trk.y[i0], ang = trk.th[i0];
  g.position.set(cx, 0, cz); g.rotation.y = -ang + Math.PI / 2;
  const mat = new THREE.MeshLambertMaterial({ color: 0xd9dce3 }), gold = new THREE.MeshLambertMaterial({ color: 0xd9a400 });
  const spec = [[0, -24, 16, 0xd9a400], [1, 0, 11, 0xc4c9d1], [2, 24, 7, 0xb4733a]]; // [Platz-Index, x-Versatz, Höhe, Farbe]
  const order = [rk[1], rk[0], rk[2]], xs = [-24, 0, 24], hs = [11, 16, 7];
  g.userData.people = [];
  order.forEach((c, k) => {
    if (!c) return;
    const blk = new THREE.Mesh(new THREE.BoxGeometry(22, hs[k], 20), new THREE.MeshLambertMaterial({ color: [0xc4c9d1, 0xd9a400, 0xb4733a][k] })); blk.position.set(xs[k], hs[k] / 2, 0); g.add(blk);
    const num = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), new THREE.MeshBasicMaterial({ map: canvasTex(64, 64, (cc, w, h) => { cc.fillStyle = '#15161a'; cc.fillRect(0, 0, w, h); cc.fillStyle = '#fff'; cc.font = '900 48px Impact, sans-serif'; cc.textAlign = 'center'; cc.textBaseline = 'middle'; cc.fillText(['2', '1', '3'][k], w / 2, h / 2 + 2); }) })); num.position.set(xs[k], hs[k] / 2, 10.1); g.add(num);
    const p = mkPerson(new THREE.Color(c.color).getHex(), new THREE.Color(c.ui).getHex(), 1.15); p.position.set(xs[k], hs[k], 0); g.add(p);
    g.userData.people.push({ p, k, ph: Math.random() * 6 });
  });
  // Pokal
  const cup = new THREE.Group(); cup.add(new THREE.Mesh(new THREE.CylinderGeometry(2, 1, 4, 10).translate(0, 5, 0), gold)); cup.add(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 2, 6).translate(0, 2, 0), gold)); cup.add(new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 0.8, 10), gold));
  cup.position.set(0, hs[1] + 14, 4); g.add(cup); g.userData.cup = cup;
  // Konfetti
  const nC = 260, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.1, 1.8), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), nC);
  const cc = new THREE.Color(); POD.cp = [];
  const an = typeof ecoLook === 'function' ? ecoLook().anim : null;   // gekaufte Sieges-Animation färbt das Konfetti
  for (let i = 0; i < nC; i++) { if (an) { if (an.kind === 'golden') cc.setHSL(0.11 + Math.random() * 0.04, 0.95, 0.45 + Math.random() * 0.25); else { cc.set(i % 2 ? an.c1 : an.c2); cc.offsetHSL(0, 0, (Math.random() - 0.5) * 0.25); } } else cc.setHSL(Math.random(), 0.9, 0.55); conf.setColorAt(i, cc); POD.cp.push({ x: (Math.random() - 0.5) * 120, y: Math.random() * 90, z: (Math.random() - 0.5) * 80, vy: 8 + Math.random() * 10, r: Math.random() * 6, rv: 2 + Math.random() * 5 }); }
  conf.frustumCulled = false; g.add(conf); POD.conf = conf;
  SC.scene.add(g); cars.forEach(c => { if (c.obj) c.obj.visible = false; });
  crowdCheer(1);
}
function updatePodium(dt) {
  if (!POD.g) return; POD.t += dt;
  const t = POD.t, d = new THREE.Object3D();
  for (const o of POD.g.userData.people) {
    const win = o.k === 1, jump = win ? Math.abs(Math.sin(t * 5 + o.ph)) * 2.2 : Math.abs(Math.sin(t * 3 + o.ph)) * 0.8;
    o.p.position.y = [11, 16, 7][o.k] + jump;
    o.p.userData.arms.forEach(a => { a.pv.rotation.z = a.sg * (win ? 2.6 + Math.sin(t * 9 + a.sg) * 0.3 : 2.0 + Math.sin(t * 6 + a.sg + o.ph) * 0.4); });
  }
  const cup = POD.g.userData.cup; cup.rotation.y = t * 1.4; cup.position.y = 16 + 15 + Math.sin(t * 2) * 0.8;
  POD.cp.forEach((c, i) => { c.y -= (6 + c.vy * 0.4) * dt; c.r += c.rv * dt; if (c.y < 0) { c.y = 90; } d.position.set(c.x + Math.sin(t + i) * 3, c.y, c.z); d.rotation.set(c.r, c.r * 0.7, 0); d.updateMatrix(); POD.conf.setMatrixAt(i, d.matrix); });
  POD.conf.instanceMatrix.needsUpdate = true;
}
function podiumCamera() {
  if (!POD.g) return; const cam = SC.cam, t = POD.t, a = 0.3 + Math.sin(t * 0.25) * 0.5, R = 140 - Math.min(25, t * 3);
  const g = POD.g, ca = Math.cos(g.rotation.y), sa = Math.sin(g.rotation.y);
  const lx = Math.sin(a) * R, lz = Math.cos(a) * R;
  cam.position.set(g.position.x + lx * ca + lz * sa, 26 + Math.sin(t * 0.4) * 4, g.position.z - lx * sa + lz * ca);
  cam.lookAt(g.position.x, 20, g.position.z);
  if (SC.camMode !== -3) { SC.camMode = -3; cam.fov = 52; cam.updateProjectionMatrix(); }
}
function clearPodium() { if (POD.g) { SC.scene.remove(POD.g); POD.g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); POD.g = null; } cars.forEach(c => { if (c.obj) c.obj.visible = true; }); }

// ---- Streckenspezifische Wahrzeichen und Fußgängerbrücke -------------------------------------------------------
function buildLandmarks(g, W, trk, tdef, hash, nearOther, out, rand) {
  const N = trk.N, night = tdef.tod !== 'day';
  const M = (c, emissive) => emissive ? new THREE.MeshBasicMaterial({ color: c }) : new THREE.MeshLambertMaterial({ color: c });
  const free = (i0, d, sg) => { for (let k = 0; k < N; k++) { const i = (i0 + k * 3) % N, x = trk.x[i] + trk.nx[i] * sg * (out + d), z = trk.y[i] + trk.ny[i] * sg * (out + d); if (!nearOther[i] && hash.near(x, z, out + d + 160) > out + d - 10) return { i, x, z, a: trk.th[i] }; } return null; };
  const put = (o, obj) => { if (!o) return null; obj.position.set(o.x, obj.position.y, o.z); obj.rotation.y = -o.a; g.add(obj); return obj; };
  // Brücke über die Strecke, mit Werbetafel
  {
    const i = Math.round(1500 / trk.ds) % N, w2 = trk.w / 2 + 40, br = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(6, 4, w2 * 2 + 20), M(0x9aa0ac)); deck.position.set(0, 38, 0); br.add(deck);
    for (const sg of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(8, 38, 8), M(0x80858f)); p.position.set(0, 19, sg * (w2 + 6)); br.add(p); }
    const tex = canvasTex(512, 64, (c, w, h) => { c.fillStyle = '#0d0f14'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd60a'; c.font = '900 44px Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(tdef.country.toUpperCase() + ' GRAND PRIX', w / 2, h / 2 + 2); });
    for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(w2 * 1.5, 9), new THREE.MeshBasicMaterial({ map: tex })); b.position.set(s * 3.2, 42, 0); b.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2; br.add(b); }
    br.position.set(trk.x[i], 0, trk.y[i]); br.rotation.y = -trk.th[i]; g.add(br);
  }
  const id = tdef.id;
  if (id === 'suzuka' || id === 'singapore') { // Riesenrad
    const o = free(Math.round(N * 0.3), 150, id === 'suzuka' ? 1 : -1), w = new THREE.Group(), rot = new THREE.Group(); rot.position.y = 70; w.add(rot);
    rot.add(new THREE.Mesh(new THREE.TorusGeometry(60, 1.6, 6, 32), M(night ? 0xfff0c8 : 0xdfe3ea, night)));
    for (let k = 0; k < 12; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(120, 0.6, 0.6), M(0xc8ccd6)); sp.rotation.z = k * Math.PI / 12; rot.add(sp); const cab = new THREE.Mesh(new THREE.BoxGeometry(6, 6, 6), M(k % 2 ? 0xe8002d : 0x2a8cff, night)); cab.position.set(Math.cos(k * Math.PI / 6) * 60, Math.sin(k * Math.PI / 6) * 60, 0); cab.userData.k = k; rot.add(cab); }
    for (const sg of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(2, 76, 2), M(0xb0b4be)); leg.position.set(0, 36, sg * 10); leg.rotation.x = sg * 0.2; w.add(leg); }
    if (put(o, w)) W.wheel = rot;
  }
  if (id === 'lasvegas') { const o = free(Math.round(N * 0.5), 260, 1), s = new THREE.Mesh(new THREE.SphereGeometry(95, 24, 16), M(0x4a6cff, true)); s.position.y = 95; put(o, s); }
  if (id === 'baku') { const o = free(Math.round(N * 0.4), 200, -1), t = new THREE.Group(); [[0, 0, 190, 0xd6402a], [34, 20, 160, 0xe0742a], [-34, 20, 140, 0xe8a02a]].forEach(([x, z, h, c]) => { const f = new THREE.Mesh(new THREE.CylinderGeometry(4, 22, h, 3).translate(0, h / 2, 0), M(c, true)); f.position.set(x, 0, z); t.add(f); }); put(o, t); }
  if (id === 'cota') { const o = free(Math.round(N * 0.45), 160, -1), t = new THREE.Group(); const sh = new THREE.Mesh(new THREE.CylinderGeometry(5, 8, 190, 8).translate(0, 95, 0), M(0xdfe3ea)); t.add(sh); const dk = new THREE.Mesh(new THREE.CylinderGeometry(24, 12, 14, 12).translate(0, 195, 0), M(0xd62b2b, night)); t.add(dk); put(o, t); }
  if (id === 'yasmarina') { const o = free(Math.round(N * 0.35), 220, 1), t = new THREE.Group(); const arch = new THREE.Mesh(new THREE.TorusGeometry(70, 6, 8, 24, Math.PI), M(0x2fe0ff, true)); arch.position.y = 5; t.add(arch); const bs = new THREE.Mesh(new THREE.BoxGeometry(150, 8, 40), M(0x1b2740)); bs.position.y = 8; t.add(bs); put(o, t); }
  if (id === 'monaco') { for (let k = 0; k < 6; k++) { const o = free((Math.round(N * (0.12 + k * 0.05))) % N, 120 + (k % 2) * 40, 1); if (!o) continue; const y = new THREE.Group(); const hull = new THREE.Mesh(new THREE.BoxGeometry(70 + k * 6, 10, 20), M(0xf4f6fa)); hull.position.y = 6; y.add(hull); const cab = new THREE.Mesh(new THREE.BoxGeometry(34, 10, 15), M(0xe3e8ef)); cab.position.set(-6, 15, 0); y.add(cab); const mast = new THREE.Mesh(new THREE.BoxGeometry(1, 36, 1), M(0xb9bec8)); mast.position.set(8, 30, 0); y.add(mast); put(o, y); } }
  if (id === 'mexico') { const o = free(Math.round(N * 0.6), 180, 1), st = new THREE.Mesh(new THREE.CylinderGeometry(110, 90, 40, 20, 1, true), new THREE.MeshLambertMaterial({ color: 0x8f949f, side: THREE.DoubleSide })); st.position.y = 20; put(o, st); }
  if (id === 'jeddah' || id === 'lusail') { const o = free(Math.round(N * 0.55), 190, -1), t = new THREE.Group(); [0, 1, 2].forEach(k => { const b = new THREE.Mesh(new THREE.BoxGeometry(32, 120 + k * 40, 32).translate(0, 60 + k * 20, 0), M(night ? 0x273a63 : 0xc9d3e6)); b.position.set(k * 40 - 40, 0, 0); t.add(b); const l = new THREE.Mesh(new THREE.BoxGeometry(34, 4, 34), M(0xffd27a, true)); l.position.set(k * 40 - 40, 120 + k * 40, 0); t.add(l); }); put(o, t); }
}
function updateLandmarks(dt) { const w = SC.W && SC.W.wheel; if (!w) return; w.rotation.z += dt * 0.05; w.children.forEach(c => { if (c.userData.k != null) c.rotation.z = -w.rotation.z; }); }
