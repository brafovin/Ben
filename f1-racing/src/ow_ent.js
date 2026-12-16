// ---- OPEN WORLD · Teil 3: Fahrzeuge (Modelle + Physik), Verkehr, Fußgänger, Himmel, Wetter, Partikel ---------------------------------
OW.VEH = {
  f1: { n: owName('Formel-1-Wagen', 'Formula 1 car'), top: 92, acc: 31, brk: 50, grip: 11, steer: 1.95, len: 5.6, wid: 2.0, price: 0, df: 1, ic: '🏎️' },
  sport: { n: owName('Sportwagen', 'Sports car'), top: 68, acc: 21, brk: 34, grip: 8.5, steer: 1.75, len: 4.4, wid: 1.9, price: 0, df: 0.2, ic: '🚗' },
  suv: { n: owName('SUV', 'SUV'), top: 56, acc: 14, brk: 28, grip: 6.5, steer: 1.4, len: 4.9, wid: 2.0, price: 60000, df: 0, ic: '🚙' },
  classic: { n: owName('Klassischer Rennwagen', 'Classic race car'), top: 60, acc: 16, brk: 26, grip: 6.8, steer: 1.5, len: 4.4, wid: 1.8, price: 120000, df: 0, ic: '🏁' },
  hyper: { n: owName('Supercar', 'Supercar'), top: 82, acc: 27, brk: 40, grip: 9.6, steer: 1.85, len: 4.7, wid: 2.0, price: 600000, df: 0.55, ic: '⚡' }
};
OW.VKEYS = ['f1', 'sport', 'suv', 'classic', 'hyper'];
OW.PAL = ['#e8002d', '#ff6a00', '#ffb300', '#2fbf4a', '#00b3a4', '#1f6feb', '#7f5af0', '#e84393', '#f2f2f2', '#2b2b30', '#8a8f98', '#a0522d'];
function owFitCar(src, length, flip) { // normiert ein Auto-Modell: Länge entlang z, Mittelpunkt am Boden, Nase nach +z (flip dreht)
  const box = new THREE.Box3().setFromObject(src), size = new THREE.Vector3(), ctr = new THREE.Vector3(); box.getSize(size); box.getCenter(ctr);
  const w = new THREE.Group(), inner = new THREE.Group(); inner.add(src); let rot = 0; if (size.x > size.z) rot = Math.PI / 2; inner.rotation.y = rot + (flip ? Math.PI : 0);
  const L = Math.max(size.x, size.z), s = length / L; src.position.set(-ctr.x, -box.min.y, -ctr.z); inner.scale.setScalar(s); w.add(inner); w.userData.s = s; return w;
}
function owF1Model(scale, display) {
  let c; try { const n = loadoutNow(); c = makeCarModel({ team: n.team, color: n.team.color, accent: n.team.accent, tyre: 'M', livery: n.liv, helmet: n.helm, rim: n.rim, num: n.drv.num, id: 0 }, true, true); } catch (e) { c = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(2, 0.6, 5.6), new THREE.MeshStandardMaterial({ color: 0xe8002d })); b.position.y = 0.4; c.add(b); }
  const m = owFitCar(c, 5.6 * (scale || 1), OW.F1_FLIP); m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return m;
}
function owRoadModel(type, color, scale) {
  const M = owMats(), g = new THREE.Group(), s = scale || 1, V = OW.VEH[type] || OW.VEH.sport, paint = new THREE.MeshStandardMaterial({ color: new THREE.Color(color || '#c0392b'), roughness: 0.28, metalness: 0.55 }), glass = new THREE.MeshStandardMaterial({ color: 0x0c141c, roughness: 0.05, metalness: 0.9 }), dark = M.dark, tyre = new THREE.MeshStandardMaterial({ color: 0x0f0f11, roughness: 0.9 });
  const add = (geo, mat, x, y, z, rx, ry, rz) => { const m2 = new THREE.Mesh(geo, mat); m2.position.set(x, y, z); if (rx || ry || rz) m2.rotation.set(rx || 0, ry || 0, rz || 0); m2.castShadow = true; g.add(m2); return m2; };
  const L = V.len, W = V.wid, wr = type === 'suv' ? 0.42 : 0.34, wy = wr;
  const cfg = { sport: { bh: 0.55, by: 0.55, ch: 0.5, cl: 0.45, cz: -0.2 }, suv: { bh: 0.85, by: 0.85, ch: 0.7, cl: 0.62, cz: -0.1 }, classic: { bh: 0.5, by: 0.55, ch: 0.38, cl: 0.3, cz: -0.28 }, hyper: { bh: 0.42, by: 0.48, ch: 0.38, cl: 0.4, cz: -0.15 } }[type] || { bh: 0.55, by: 0.55, ch: 0.5, cl: 0.45, cz: -0.2 };
  add(new THREE.BoxGeometry(W * 0.94, cfg.bh, L * 0.92), paint, 0, wy + cfg.by * 0.55, 0);
  if (type === 'classic') { add(new THREE.BoxGeometry(W * 0.5, 0.5, L * 0.36), paint, 0, wy + 0.65, L * 0.3); add(new THREE.CylinderGeometry(0.42, 0.42, 0.36, 14), glass, 0, wy + 0.84, -0.25, 0, 0, 0); [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(f => add(new THREE.BoxGeometry(0.4, 0.12, 1.1), paint, f[0] * (W / 2 + 0.05), wy + 0.55, f[1] * (L / 2 - 0.9))); add(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 12), M.col('#f2f2f2'), 0, wy + 0.86, L * 0.34, Math.PI / 2, 0, 0); }
  else { add(new THREE.BoxGeometry(W * 0.84, cfg.ch, L * cfg.cl), glass, 0, wy + cfg.by + cfg.ch * 0.55, L * cfg.cz * 0.5); add(new THREE.BoxGeometry(W * 0.86, 0.06, L * (cfg.cl + 0.04)), paint, 0, wy + cfg.by + cfg.ch + 0.05, L * cfg.cz * 0.5); }
  if (type === 'hyper') { add(new THREE.BoxGeometry(W * 0.9, 0.06, 0.55), dark, 0, wy + 1.05, -L / 2 + 0.2); add(new THREE.BoxGeometry(0.08, 0.3, 0.3), dark, W * 0.35, wy + 0.9, -L / 2 + 0.2); add(new THREE.BoxGeometry(0.08, 0.3, 0.3), dark, -W * 0.35, wy + 0.9, -L / 2 + 0.2); add(new THREE.BoxGeometry(W * 0.96, 0.08, 0.5), dark, 0, wy + 0.16, L / 2 - 0.1); }
  if (type === 'suv') add(new THREE.BoxGeometry(W * 0.7, 0.07, L * 0.5), dark, 0, wy + 1.62, -0.2);
  const hl = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: new THREE.Color(0xfff3c4), emissiveIntensity: 0.4 }), tl = new THREE.MeshStandardMaterial({ color: 0x440000, emissive: new THREE.Color(0xff1a1a), emissiveIntensity: 0.6 });
  add(new THREE.BoxGeometry(W * 0.22, 0.12, 0.06), hl, W * 0.32, wy + cfg.by * 0.7, L * 0.46); add(new THREE.BoxGeometry(W * 0.22, 0.12, 0.06), hl, -W * 0.32, wy + cfg.by * 0.7, L * 0.46);
  const t1 = add(new THREE.BoxGeometry(W * 0.3, 0.1, 0.06), tl, W * 0.3, wy + cfg.by * 0.75, -L * 0.46), t2 = add(new THREE.BoxGeometry(W * 0.3, 0.1, 0.06), tl, -W * 0.3, wy + cfg.by * 0.75, -L * 0.46); g.userData.tail = [t1, t2]; g.userData.head = [{ material: hl }];
  const wh = []; [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(f => { const w = add(new THREE.CylinderGeometry(wr, wr, 0.3, 16), tyre, f[0] * (W / 2 - 0.12), wy, f[1] * (L / 2 - 0.85), 0, 0, Math.PI / 2); wh.push(w); add(new THREE.CylinderGeometry(wr * 0.62, wr * 0.62, 0.32, 10), M.col('#b8bcc4', { metalness: 0.8, roughness: 0.3 }), f[0] * (W / 2 - 0.12), wy, f[1] * (L / 2 - 0.85), 0, 0, Math.PI / 2); });
  g.userData.wheels = wh; g.scale.setScalar(s); return g;
}
// Fahrzeug-Instanz (Spieler oder KI)
function owVehMesh(type, color) { return type === 'f1' ? owF1Model(1, false) : owRoadModel(type, color, 1); }
function owVStats(key) {
  const V = OW.VEH[key], sv = OW.save.veh[key] || { tune: [0, 0, 0, 0], dmg: 0 }, t = sv.tune || [0, 0, 0, 0], dmg = sv.dmg || 0;
  return { top: V.top * (1 + 0.05 * t[0]) * (1 - 0.003 * dmg), acc: V.acc * (1 + 0.07 * t[0]) * (1 - 0.002 * dmg), brk: V.brk * (1 + 0.09 * t[2]), grip: V.grip * (1 + 0.07 * t[1]) * (1 - 0.0015 * dmg), steer: V.steer, df: V.df * (1 + 0.22 * t[3]), dmg, wid: V.wid, len: V.len };
}
function owSurface(x, z, h) { if (h < 0.2) return 'water'; if (owRoadEdge(x, z) < 1.5 || owAreaAt(x, z, 0)) return 'road'; return h > 50 && owSn(x / 60, z / 60, 12) > 0.4 ? 'rock' : 'grass'; }
// Fahrphysik (Arcade, mit Schlupf, Handbremse, Nässe, Abtrieb, Wind). inp: t,b,s(+links),hb
function owDrive(v, inp, dt) {
  const S = v.stats, fx = Math.sin(v.h), fz = Math.cos(v.h), rx = -fz, rz = fx, h0 = owH(v.x, v.z), surf = owSurface(v.x, v.z, h0);
  let vf = v.vx * fx + v.vz * fz, vr = v.vx * rx + v.vz * rz, grip = S.grip, top = S.top, brk = S.brk;
  const wet = OW.wet, sp = Math.abs(vf);
  grip *= 1 - 0.34 * wet; if (surf === 'grass') { grip *= 0.72; top *= 0.7; } else if (surf === 'rock') { grip *= 0.8; top *= 0.8; } else if (surf === 'water') { grip *= 0.35; top *= 0.25; }
  if (OW.season === 3 && surf !== 'road') grip *= 0.85; if (OW.season === 3) grip *= 0.93;
  grip += S.df * Math.pow(Math.min(1, sp / top), 2) * 9;
  if (inp.hb) { grip *= 0.22; vf *= Math.exp(-0.6 * dt); }
  if (inp.t > 0) { if (vf < -0.5) vf += brk * dt; else vf += S.acc * Math.max(0, 1 - Math.pow(Math.max(0, vf) / top, 2.2)) * inp.t * dt * (surf === 'grass' ? 0.7 : 1) * (1 - 0.22 * wet * Math.max(0, 1 - sp / 22)); }
  if (inp.b > 0) { if (vf > 0.6) vf -= brk * inp.b * dt * (1 - 0.3 * wet); else vf -= S.acc * 0.55 * inp.b * dt; if (vf < -14) vf = -14; }
  vf -= vf * Math.abs(vf) * (0.0011 - S.df * 0.00018) * dt * 10; vf -= Math.sign(vf) * Math.min(Math.abs(vf), 1.4 * dt);
  if (surf === 'water') vf *= Math.exp(-1.6 * dt);
  // Wind (Seitenwind schiebt, Gegen-/Rückenwind ändert Topspeed leicht)
  const wx = Math.sin(OW.windDir) * OW.windSpd, wz = Math.cos(OW.windDir) * OW.windSpd; v.vx += wx * 0.012 * dt * (0.3 + sp / 40); v.vz += wz * 0.012 * dt * (0.3 + sp / 40);
  v.vx = vf * fx + vr * rx + (v.vx - (v.vx * fx + v.vz * fz) * fx - (v.vx * rx + v.vz * rz) * rx) * 0; v.vz = vf * fz + vr * rz;
  // seitlichen Schlupf abbauen (Drift bei wenig Grip)
  vr = v.vx * rx + v.vz * rz; const kill = vr * (1 - Math.exp(-grip * dt)); v.vx -= kill * rx; v.vz -= kill * rz; v.slip = Math.abs(vr);
  // Lenken
  const sf = Math.min(1, sp / 6) * (vf < 0 ? -1 : 1), steerAmt = inp.s * S.steer * sf / (1 + Math.pow(sp / (top * 0.55), 1.5)) * (1 + (inp.hb ? 0.7 : 0)) * (1 + (v.dmgPull || 0));
  v.h += steerAmt * dt; v.steerVis = owLerp(v.steerVis || 0, inp.s, Math.min(1, dt * 10));
  v.x += v.vx * dt; v.z += v.vz * dt; v.speed = vf; v.surf = surf;
}
// Kollision Kreis (Spieler/Fahrzeug) gegen Gebäude/Bäume. Gibt Aufprallstärke zurück
function owCollide(o, R, fl, v) {
  let hit = 0;
  for (const c of OW.colliders) {
    if (c.off || (c.f !== -1 && c.f !== fl)) continue; if (o.x < c.x0 - R || o.x > c.x1 + R || o.z < c.z0 - R || o.z > c.z1 + R) continue;
    const cx = Math.max(c.x0, Math.min(o.x, c.x1)), cz = Math.max(c.z0, Math.min(o.z, c.z1)); let dx = o.x - cx, dz = o.z - cz, d2 = dx * dx + dz * dz;
    if (d2 > R * R) continue; let d = Math.sqrt(d2), nx, nz;
    if (d < 1e-4) { const l = o.x - c.x0, r2 = c.x1 - o.x, t = o.z - c.z0, b = c.z1 - o.z, m = Math.min(l, r2, t, b); if (m === l) { nx = -1; nz = 0; } else if (m === r2) { nx = 1; nz = 0; } else if (m === t) { nx = 0; nz = -1; } else { nx = 0; nz = 1; } d = 0; } else { nx = dx / d; nz = dz / d; }
    o.x += nx * (R - d); o.z += nz * (R - d);
    if (v) { const vn = v.vx * nx + v.vz * nz; if (vn < 0) { v.vx -= (1.25) * vn * nx; v.vz -= (1.25) * vn * nz; hit = Math.max(hit, -vn); } }
  }
  if (v) for (const c of OW.circles) { const dx = o.x - c.x, dz = o.z - c.z; if (Math.abs(dx) > 4 || Math.abs(dz) > 4) continue; const d = Math.hypot(dx, dz), rr = R + c.r; if (d < rr && d > 1e-4) { const nx = dx / d, nz = dz / d; o.x += nx * (rr - d); o.z += nz * (rr - d); const vn = v.vx * nx + v.vz * nz; if (vn < 0) { v.vx -= 1.2 * vn * nx; v.vz -= 1.2 * vn * nz; hit = Math.max(hit, -vn); } } }
  else for (const c of OW.circles) { const dx = o.x - c.x, dz = o.z - c.z; if (Math.abs(dx) > 3 || Math.abs(dz) > 3) continue; const d = Math.hypot(dx, dz), rr = R + c.r; if (d < rr && d > 1e-4) { o.x += dx / d * (rr - d); o.z += dz / d * (rr - d); } }
  return hit;
}
// ---- Verkehr (gepoolt, nur in Spielernähe) -----------------------------------------------------------------------------------------
OW.traffic = [];
function owTrafficInit(n) {
  while (OW.traffic.length > n) { const t = OW.traffic.pop(); OW.S.remove(t.mesh); }
  const cols = ['#c0392b', '#2c3e50', '#d4ac0d', '#7f8c8d', '#1f6feb', '#ecf0f1', '#27ae60', '#8e44ad'], types = ['sport', 'suv', 'sport', 'classic'];
  while (OW.traffic.length < n) { const m = owRoadModel(types[OW.traffic.length % 4], cols[OW.traffic.length % 8], 1); m.visible = false; OW.S.add(m); OW.traffic.push({ mesh: m, on: false, x: 0, z: 0, h: 0, ax: 0, dir: 1, line: 0, spd: 12, tgt: 12, w: 0 }); }
}
function owRoadLineNear(x, z, axis) { const city = Math.abs(x) < 500 && Math.abs(z) < 500, q = city ? 100 : 400, c = axis === 0 ? x : z; return Math.round(c / q) * q; }
function owTrafficSpawn(t, px, pz, yaw) {
  const rnd = Math.random, axis = rnd() < 0.5 ? 0 : 1, ahead = 90 + rnd() * 110, ang = yaw + (rnd() - 0.5) * 2.2, sx = px + Math.sin(ang) * ahead, sz = pz + Math.cos(ang) * ahead;
  const line = owRoadLineNear(sx, sz, axis); if (owAreaAt(axis === 0 ? line : sx, axis === 0 ? sz : line, 10)) return false;
  t.ax = axis; t.line = line; t.dir = rnd() < 0.5 ? 1 : -1; const along = axis === 0 ? sz : sx; t.s = along; t.on = true; t.mesh.visible = true; t.tgt = (Math.abs(line) < 500 && Math.abs(along) < 500) ? 11 + rnd() * 6 : 22 + rnd() * 12; t.spd = t.tgt; t.dmg = 0; return true;
}
function owTrafficUpdate(dt, px, pz, yaw, pv) {
  for (const t of OW.traffic) {
    if (!t.on) { if (Math.random() < dt * 2) owTrafficSpawn(t, px, pz, yaw); continue; }
    const prevS = t.s; t.s += t.dir * t.spd * dt;
    const city = Math.abs(t.line) < 500 && Math.abs(t.s) < 500, q = city ? 100 : 400, a = Math.floor(prevS / q), b = Math.floor(t.s / q);
    if (a !== b) { const cross = Math.max(a, b) * q; if (Math.random() < 0.3) { const nl = cross, na = 1 - t.ax; const check = na === 0 ? [nl, t.line] : [t.line, nl]; if (!owAreaAt(check[0], check[1], 6)) { t.ax = na; const old = t.line; t.line = nl; t.s = old; t.dir = Math.random() < 0.5 ? 1 : -1; } } }
    const lane = 3.2 * (t.dir > 0 ? -1 : 1) * (t.ax === 0 ? 1 : -1); // rechts fahren
    const x = t.ax === 0 ? t.line + lane * (t.dir > 0 ? 1 : 1) : t.s, z = t.ax === 0 ? t.s : t.line + lane;
    // Vorausfahrender / Spieler bremst
    let slow = 1; if (pv) { const dx = pv.x - x, dz = pv.z - z, fx = t.ax === 0 ? 0 : t.dir, fz = t.ax === 0 ? t.dir : 0, along = dx * fx + dz * fz, side = Math.abs(dx * (t.ax === 0 ? 1 : 0) + dz * (t.ax === 0 ? 0 : 1)); if (along > 0 && along < 14 && side < 3) slow = 0.2; }
    t.spd += ((t.tgt * slow) - t.spd) * Math.min(1, dt * 2.5);
    t.x = x; t.z = z; t.h = t.ax === 0 ? (t.dir > 0 ? 0 : Math.PI) : (t.dir > 0 ? Math.PI / 2 : -Math.PI / 2); const y = Math.max(owBase(x, z), 1.6) + 0.07;
    t.mesh.position.set(x, y, z); t.mesh.rotation.y = t.h; t.mesh.userData.wheels && t.mesh.userData.wheels.forEach(w => { w.rotation.x += t.spd * dt / 0.34; });
    if (Math.hypot(x - px, z - pz) > 260 || !OW.chunks.has(Math.floor(x / OW.CH) + ',' + Math.floor(z / OW.CH))) { t.on = false; t.mesh.visible = false; }
  }
}
// ---- Fußgänger (instanziert) ----------------------------------------------------------------------------------------------------
OW.peds = [];
function owPedsInit(n) {
  if (OW.pedBody) { OW.S.remove(OW.pedBody); OW.S.remove(OW.pedHead); }
  const body = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.24, 0.24, 1.35, 7).translate(0, 0.68, 0), new THREE.MeshStandardMaterial({ roughness: 0.9 }), n), head = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 8, 6).translate(0, 1.55, 0), new THREE.MeshStandardMaterial({ color: 0xe0b090, roughness: 0.9 }), n), cc = new THREE.Color();
  OW.peds = []; const cols = ['#c0392b', '#2c3e50', '#d4ac0d', '#7f8c8d', '#1f6feb', '#ecf0f1', '#27ae60', '#8e44ad', '#d35400'];
  for (let i = 0; i < n; i++) { cc.set(cols[i % cols.length]); body.setColorAt(i, cc); OW.peds.push({ on: false, x: 0, z: 0, ax: 0, dir: 1, line: 0, off: 6.4, spd: 1.2 + Math.random() * 0.6, ph: Math.random() * 6, home: Math.random() }); }
  body.instanceColor.needsUpdate = true; body.frustumCulled = false; head.frustumCulled = false; body.castShadow = true; OW.pedBody = body; OW.pedHead = head; OW.S.add(body); OW.S.add(head);
}
function owPedsUpdate(dt, px, pz, hour) {
  const mt = new THREE.Matrix4(), act = hour < 5.5 || hour > 23 ? 0.12 : hour < 7.5 || hour > 21 ? 0.5 : 1, nAct = Math.round(OW.peds.length * act); let k = 0;
  OW.peds.forEach((p, i) => {
    const want = i < nAct; if (!want) { p.on = false; } else if (!p.on && Math.abs(px) < 600 && Math.abs(pz) < 600) { const ax = Math.random() < 0.5 ? 0 : 1, ang = Math.random() * 6.28, d = 20 + Math.random() * 90, sx = px + Math.sin(ang) * d, sz = pz + Math.cos(ang) * d; if (Math.abs(sx) < 480 && Math.abs(sz) < 480) { p.ax = ax; p.line = Math.round((ax === 0 ? sx : sz) / 100) * 100; p.s = ax === 0 ? sz : sx; p.dir = Math.random() < 0.5 ? 1 : -1; p.side = Math.random() < 0.5 ? 1 : -1; p.on = !owAreaAt(ax === 0 ? p.line : sx, ax === 0 ? sz : p.line, 5); } }
    if (p.on) { p.s += p.dir * p.spd * dt; if (Math.abs(p.s) > 480) p.dir *= -1; const q = 100, c = Math.floor((p.s - p.dir * p.spd * dt) / q), c2 = Math.floor(p.s / q); if (c !== c2 && Math.random() < 0.3) { const cross = Math.max(c, c2) * q; const old = p.line; p.line = cross; p.s = old; p.ax = 1 - p.ax; } p.x = p.ax === 0 ? p.line + p.side * 6.2 : p.s; p.z = p.ax === 0 ? p.s : p.line + p.side * 6.2; if (Math.hypot(p.x - px, p.z - pz) > 170) p.on = false; }
    if (p.on) { const y = Math.max(owBase(p.x, p.z), 1.6) + 0.1, bob = 1 + Math.sin(OW.clock * 6 + p.ph) * 0.03; mt.makeScale(1, bob, 1); mt.setPosition(p.x, y, p.z); OW.pedBody.setMatrixAt(i, mt); OW.pedHead.setMatrixAt(i, mt); }
    else { mt.makeScale(0.0001, 0.0001, 0.0001); mt.setPosition(0, -500, 0); OW.pedBody.setMatrixAt(i, mt); OW.pedHead.setMatrixAt(i, mt); }
  });
  OW.pedBody.instanceMatrix.needsUpdate = true; OW.pedHead.instanceMatrix.needsUpdate = true;
}
// ---- Himmel, Licht, Wetter ----------------------------------------------------------------------------------------------------------
function owSkyInit() {
  const S = OW.S, sky = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, sun: { value: new THREE.Vector3(0, 1, 0) }, sunC: { value: new THREE.Color(1, 0.9, 0.7) }, sunI: { value: 1 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bot; uniform vec3 sun; uniform vec3 sunC; uniform float sunI; varying vec3 vP; void main(){ float h = clamp(vP.y*1.6+0.12,0.0,1.0); vec3 c = mix(bot, top, pow(h,0.7)); float d = max(dot(normalize(vP), normalize(sun)),0.0); c += sunC * (pow(d,900.0)*3.0 + pow(d,12.0)*0.25) * sunI; gl_FragColor = vec4(c,1.0); }' }));
  sky.frustumCulled = false; sky.renderOrder = -10; S.add(sky); OW.sky = sky;
  const sp = []; for (let i = 0; i < 700; i++) { const a = Math.random() * 6.283, e = Math.acos(Math.random() * 0.96 + 0.04) * 0.5 * Math.PI / 1.1, r = 860; sp.push(Math.sin(e) * Math.cos(a) * r, Math.cos(e) * r * 0.98, Math.sin(e) * Math.sin(a) * r); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); OW.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 2.4, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); OW.stars.frustumCulled = false; S.add(OW.stars);
  OW.hemi = new THREE.HemisphereLight(0xbfd8ff, 0x5a5f4a, 0.7); S.add(OW.hemi);
  OW.sun = new THREE.DirectionalLight(0xfff2d8, 1.2); OW.sun.castShadow = true; S.add(OW.sun); S.add(OW.sun.target);
  OW.fog = new THREE.Fog(0xaec6dc, 200, 900); S.fog = OW.fog;
  // Wolken
  OW.clouds = []; const cm = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, fog: false, depthWrite: false }); OW.cloudMat = cm;
  for (let i = 0; i < 26; i++) { const c = new THREE.Group(); for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), cm); s.position.set((k - 1.5) * 38 + Math.random() * 14, Math.random() * 8, Math.random() * 28); s.scale.set(48 + Math.random() * 26, 16 + Math.random() * 8, 36 + Math.random() * 14); c.add(s); } c.position.set((Math.random() - 0.5) * 1800, 230 + Math.random() * 120, (Math.random() - 0.5) * 1800); S.add(c); OW.clouds.push(c); }
  // Regen
  const N = 2200, rp = new Float32Array(N * 6); OW.rainN = N; OW.rainV = []; for (let i = 0; i < N; i++) OW.rainV.push([(Math.random() - 0.5) * 90, Math.random() * 50, (Math.random() - 0.5) * 90]);
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); OW.rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xbfd4e8, transparent: true, opacity: 0.4, fog: false, depthWrite: false })); OW.rain.frustumCulled = false; OW.rain.visible = false; S.add(OW.rain);
  // Pfützen (gepoolt)
  const pm = new THREE.MeshStandardMaterial({ color: 0x0b1118, roughness: 0.03, metalness: 0.95, transparent: true, opacity: 0.85, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); OW.puddles = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), pm, 70); OW.puddles.frustumCulled = false; OW.puddles.visible = false; S.add(OW.puddles); OW.pud = []; for (let i = 0; i < 70; i++) OW.pud.push({ x: 1e5, z: 1e5, r: 1 });
  // Wasser
  OW.water = new THREE.Mesh(new THREE.PlaneGeometry(3600, 3600).rotateX(-Math.PI / 2), owMats().water); OW.water.position.y = -0.25; OW.water.frustumCulled = false; S.add(OW.water);
  // Reifenspuren + Rauch
  const tm = new THREE.MeshBasicMaterial({ color: 0x0a0a0a, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }); OW.marks = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.3, 1.1).rotateX(-Math.PI / 2), tm, 420); OW.marks.frustumCulled = false; OW.markI = 0; const z0 = new THREE.Matrix4().makeScale(0.0001, 0.0001, 0.0001); for (let i = 0; i < 420; i++) OW.marks.setMatrixAt(i, z0); S.add(OW.marks);
  OW.smoke = []; const smat = new THREE.SpriteMaterial({ map: owCanvas(64, 64, (g, w, h) => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(235,235,235,.9)'); gr.addColorStop(1, 'rgba(235,235,235,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }), transparent: true, depthWrite: false, opacity: 0.55 }); for (let i = 0; i < 50; i++) { const s = new THREE.Sprite(smat.clone()); s.visible = false; s.userData.t = 0; S.add(s); OW.smoke.push(s); } OW.smokeI = 0;
  // Umgebungs-Reflexion (Himmel) – Tag/Nacht
  try { const pm2 = new THREE.PMREMGenerator(OW.R); const mk = (top, mid, bot) => { const t = owCanvas(256, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, top); gr.addColorStop(0.5, mid); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, w, h); }); t.mapping = THREE.EquirectangularReflectionMapping; const r = pm2.fromEquirectangular(t).texture; t.dispose(); return r; }; OW.envDay = mk('#4a82d8', '#c9dcee', '#6a6e5c'); OW.envNight = mk('#06080f', '#10151f', '#0a0c0e'); pm2.dispose(); S.environment = OW.envDay; } catch (e) { console.warn('env', e); }
}
const owSeasonCol = [['#4f9a3a', 1, 1.04, 1, 'Frühling', 'Spring'], ['#2f6b34', 1.05, 1, 0.88, 'Sommer', 'Summer'], ['#b0612a', 1.32, 0.92, 0.6, 'Herbst', 'Autumn'], ['#dbe6ec', 1.28, 1.34, 1.42, 'Winter', 'Winter']];
OW.WEATHERS = ['clear', 'cloud', 'rain', 'storm', 'fog'];
OW.WX = { clear: { cover: 0.15, rain: 0, fog: 1, n: owName('Klar', 'Clear'), ic: '☀️' }, cloud: { cover: 0.65, rain: 0, fog: 0.9, n: owName('Bewölkt', 'Cloudy'), ic: '⛅' }, rain: { cover: 0.9, rain: 0.55, fog: 0.55, n: owName('Regen', 'Rain'), ic: '🌧️' }, storm: { cover: 1, rain: 1, fog: 0.4, n: owName('Gewitter', 'Thunderstorm'), ic: '⛈️' }, fog: { cover: 0.7, rain: 0, fog: 0.16, n: owName('Nebel', 'Fog'), ic: '🌫️' } };
function owWeatherNext() { const w = OW.save.cfg.wx; if (w && w !== 'auto') return w; const r = Math.random(), cur = OW.wx; if (cur === 'clear') return r < 0.5 ? 'cloud' : r < 0.6 ? 'fog' : 'clear'; if (cur === 'cloud') return r < 0.35 ? 'clear' : r < 0.7 ? 'rain' : r < 0.8 ? 'fog' : 'cloud'; if (cur === 'rain') return r < 0.3 ? 'storm' : r < 0.7 ? 'cloud' : 'rain'; if (cur === 'storm') return r < 0.7 ? 'rain' : 'cloud'; return r < 0.6 ? 'clear' : 'cloud'; }
function owSkyUpdate(dt, px, py, pz, cam) {
  const sv = OW.save, hour = sv.time, a = (hour - 6) / 24 * 6.2831853, sinA = Math.sin(a), cosA = Math.cos(a), day = owSm(-0.12, 0.22, sinA);
  // Wetter-Übergang
  if (!(sv.cfg.wx && sv.cfg.wx !== 'auto')) { OW.wxT -= dt; if (OW.wxT <= 0) { OW.wx = owWeatherNext(); OW.wxT = 90 + Math.random() * 160; if (OW.onWx) OW.onWx(OW.wx); } } else if (OW.wx !== sv.cfg.wx) { OW.wx = sv.cfg.wx; if (OW.onWx) OW.onWx(OW.wx); }
  const W = OW.WX[OW.wx] || OW.WX.clear, k = Math.min(1, dt * 0.25);
  OW.cover = owLerp(OW.cover, W.cover, k); OW.rainAmt = owLerp(OW.rainAmt, W.rain, Math.min(1, dt * 0.35)); OW.fogW = owLerp(OW.fogW, W.fog, k);
  OW.wet = Math.max(OW.wet + (OW.rainAmt > 0.05 ? OW.rainAmt * dt * 0.1 : -dt * 0.012), 0); OW.wet = Math.min(1, OW.wet);
  OW.windSpd = owLerp(OW.windSpd, 2 + (OW.wx === 'storm' ? 14 : OW.wx === 'rain' ? 7 : OW.wx === 'cloud' ? 4 : 2) + Math.sin(OW.clock * 0.05) * 2, k); OW.windDir += Math.sin(OW.clock * 0.013) * dt * 0.05;
  const oc = OW.cover, grey = new THREE.Color(0.52, 0.55, 0.6), top = new THREE.Color(0.02, 0.03, 0.08).lerp(new THREE.Color(0.22, 0.46, 0.88), day), bot = new THREE.Color(0.03, 0.04, 0.09).lerp(new THREE.Color(0.66, 0.8, 0.94), day);
  const sunset = Math.max(0, 1 - Math.abs(sinA) / 0.28) * (cosA !== 0 ? 1 : 0); bot.lerp(new THREE.Color(1, 0.5, 0.25), sunset * 0.8 * (1 - oc * 0.6)); top.lerp(new THREE.Color(0.45, 0.35, 0.55), sunset * 0.35);
  const overcast = new THREE.Color().copy(grey).multiplyScalar(0.12 + 0.88 * day); top.lerp(overcast, oc * 0.8); bot.lerp(overcast.clone().multiplyScalar(1.15), oc * 0.85);
  if (OW.flash > 0) { top.lerp(new THREE.Color(1, 1, 1), OW.flash * 0.6); bot.lerp(new THREE.Color(1, 1, 1), OW.flash * 0.6); }
  const u = OW.sky.material.uniforms; u.top.value.copy(top); u.bot.value.copy(bot); const sd = new THREE.Vector3(cosA * 0.8, sinA, 0.35).normalize(); u.sun.value.copy(sd); u.sunC.value.set(1, 0.75 + 0.2 * day, 0.5 + 0.4 * day); u.sunI.value = Math.max(0, sinA + 0.05) * (1 - oc * 0.92);
  OW.sky.position.set(px, py, pz); OW.stars.position.set(px, py, pz); OW.stars.material.opacity = (1 - day) * (1 - oc * 0.9);
  const fogCol = bot.clone().lerp(top, 0.15); OW.fog.color.copy(fogCol); const vd = OW.cfg.view; OW.fog.near = vd * 0.25 * OW.fogW; OW.fog.far = vd * (0.55 + 0.45 * OW.fogW) * (OW.fogW < 0.3 ? 0.6 : 1) + (OW.fogW < 0.3 ? 40 : 0);
  OW.R.setClearColor(fogCol, 1);
  const warm = new THREE.Color(1, 0.96, 0.9).lerp(new THREE.Color(1, 0.6, 0.35), sunset * 0.8), moon = new THREE.Color(0.55, 0.65, 0.95);
  const dayI = Math.max(0, sinA) * 1.05 * (1 - oc * 0.72), moonI = (1 - day) * 0.32 * (1 - oc * 0.6); OW.sun.color.copy(dayI > moonI ? warm : moon); OW.sun.intensity = Math.max(dayI, moonI) * (OW.cfg.shadow ? 1 : 0.9) + OW.flash * 1.5;
  const ld = dayI > moonI ? sd : new THREE.Vector3(-sd.x, Math.abs(sd.y) * 0.6 + 0.4, -sd.z).normalize(); OW.sun.position.set(px + ld.x * 120, py + ld.y * 120 + 20, pz + ld.z * 120); OW.sun.target.position.set(px, py, pz);
  OW.hemi.color.copy(top).lerp(new THREE.Color(1, 1, 1), 0.35); OW.hemi.groundColor.set(0x4a4f3e); OW.hemi.intensity = 0.16 + 0.42 * day * (1 - oc * 0.35) + OW.flash * 1.2 + (OW.interior ? 0.35 : 0);
  OW.R.toneMappingExposure = owLerp(0.7, 0.85, day) * (OW.interior ? 1.15 : 1);
  if (OW.envDay) { const e = day > 0.35 ? OW.envDay : OW.envNight; if (OW.S.environment !== e) OW.S.environment = e; }
  // Materialien: Nacht-Fenster, Straßenlampen, Nässe, Jahreszeit
  const M = OW.mats, night = 1 - owSm(0.0, 0.3, sinA); M.bld.forEach(m => m.emissiveIntensity = night * 0.95); M.lamp.emissiveIntensity = night * 1.6;
  const wet = OW.wet; M.road.roughness = owLerp(0.88, 0.2, wet); M.road.metalness = owLerp(0.02, 0.35, wet); M.road.color.setScalar(1 - 0.42 * wet); M.trackAsph.roughness = owLerp(0.82, 0.18, wet); M.trackAsph.metalness = owLerp(0, 0.3, wet); M.trackAsph.color.setScalar(1 - 0.4 * wet); M.terrain.roughness = owLerp(0.96, 0.7, wet); M.terrain.color.setScalar(1 - 0.22 * wet).multiply(OW.seasonTint || new THREE.Color(1, 1, 1));
  // Wolken
  const wmul = OW.windSpd * 0.8 * dt; const cx = Math.sin(OW.windDir) * wmul, cz = Math.cos(OW.windDir) * wmul, nShow = Math.round(OW.clouds.length * Math.min(1, oc * 1.1 + 0.05)); OW.cloudMat.color.copy(new THREE.Color(1, 1, 1).lerp(new THREE.Color(0.35, 0.37, 0.42), Math.max(0, oc - 0.5) * 1.5)).multiplyScalar(0.25 + 0.75 * day); OW.cloudMat.opacity = 0.5 + 0.5 * oc;
  OW.clouds.forEach((c, i) => { c.visible = i < nShow; c.position.x += cx; c.position.z += cz; if (c.position.x - px > 950) c.position.x -= 1900; if (c.position.x - px < -950) c.position.x += 1900; if (c.position.z - pz > 950) c.position.z -= 1900; if (c.position.z - pz < -950) c.position.z += 1900; c.position.y = 230 + (i % 5) * 24 - (oc > 0.8 ? 40 : 0); });
  // Wasser folgt dem Spieler (gerastert)
  OW.water.position.x = Math.round(px / 100) * 100; OW.water.position.z = Math.round(pz / 100) * 100; OW.water.material.color.setRGB(0.1, 0.36, 0.52).multiplyScalar(0.25 + 0.75 * day);
  // Regen
  const ra = OW.rainAmt, vis = ra > 0.03; OW.rain.visible = vis; if (vis) { const P = OW.rain.geometry.attributes.position.array, cnt = Math.round(OW.rainN * Math.min(1, ra * 1.1)), wx = Math.sin(OW.windDir) * OW.windSpd * 0.25, wz = Math.cos(OW.windDir) * OW.windSpd * 0.25; for (let i = 0; i < OW.rainN; i++) { const r = OW.rainV[i]; r[1] -= (28 + (i % 7)) * dt; r[0] += wx * dt; r[2] += wz * dt; if (r[1] < 0) { r[1] += 50; r[0] = (Math.random() - 0.5) * 90; r[2] = (Math.random() - 0.5) * 90; } const j = i * 6, vis2 = i < cnt, x = px + r[0], y = py - 8 + r[1], z = pz + r[2]; P[j] = x; P[j + 1] = y; P[j + 2] = z; P[j + 3] = vis2 ? x - wx * 0.05 : x; P[j + 4] = vis2 ? y + 0.9 : y; P[j + 5] = vis2 ? z - wz * 0.05 : z; } OW.rain.geometry.attributes.position.needsUpdate = true; OW.rain.material.opacity = 0.18 + 0.28 * ra; }
  // Pfützen
  OW.puddles.visible = wet > 0.35; if (OW.puddles.visible) { const mt = new THREE.Matrix4(); OW.pud.forEach((p, i) => { if (Math.hypot(p.x - px, p.z - pz) > 130) { const ax = Math.random() < 0.5, ang = Math.random() * 6.28, d = 10 + Math.random() * 110, sx = px + Math.sin(ang) * d, sz = pz + Math.cos(ang) * d, q = (Math.abs(sx) < 500 && Math.abs(sz) < 500) ? 100 : 400; p.x = ax ? Math.round(sx / q) * q + (Math.random() - 0.5) * 6 : sx; p.z = ax ? sz : Math.round(sz / q) * q + (Math.random() - 0.5) * 6; p.r = 0.8 + Math.random() * 1.8; if (owAreaAt(p.x, p.z, 0)) { const t = OW.track; } p.y = Math.max(owBase(p.x, p.z), 1.6) + 0.1; } const s = p.r * Math.min(1, (wet - 0.35) * 2.2); mt.makeScale(s, 1, s * 0.7); mt.setPosition(p.x, p.y || 0, p.z); OW.puddles.setMatrixAt(i, mt); }); OW.puddles.instanceMatrix.needsUpdate = true; }
  // Gewitter
  if (OW.wx === 'storm') { OW.stormT -= dt; if (OW.stormT <= 0) { OW.flash = 1; OW.stormT = 5 + Math.random() * 13; OW.thunderT = 0.4 + Math.random() * 2.5; } } if (OW.flash > 0) OW.flash = Math.max(0, OW.flash - dt * 3.5); if (OW.thunderT > 0) { OW.thunderT -= dt; if (OW.thunderT <= 0) OWAud.thunder(); }
  OW.day = day; OW.night = night; OW.sinA = sinA;
}
function owSetSeason(i) { if (OW.season === i && OW.seasonTint) return; OW.season = i; const S = owSeasonCol[i]; OW.seasonTint = new THREE.Color(S[1], S[2], S[3]); const M = owMats(); M.crown.color.set(S[0]); M.crown2.color.set(S[0]).offsetHSL(0.01, 0, 0.04); }
// ---- Reifenspuren, Rauch ----------------------------------------------------------------------------------------------------------------
function owMark(x, z, h, y) { const m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), h); m.compose(new THREE.Vector3(x, y + 0.12, z), q, new THREE.Vector3(1, 1, 1)); OW.marks.setMatrixAt(OW.markI, m); OW.markI = (OW.markI + 1) % 420; OW.marks.instanceMatrix.needsUpdate = true; }
function owSmoke(x, y, z, amt) { const s = OW.smoke[OW.smokeI]; OW.smokeI = (OW.smokeI + 1) % OW.smoke.length; s.position.set(x, y + 0.3, z); s.userData.t = 1; s.userData.v = [(Math.random() - 0.5) * 1.2, 0.8 + Math.random() * 0.8, (Math.random() - 0.5) * 1.2]; s.scale.setScalar(1.2); s.visible = true; s.material.opacity = 0.45 * amt; }
function owSmokeUpdate(dt) { for (const s of OW.smoke) { if (!s.visible) continue; s.userData.t -= dt * 0.8; if (s.userData.t <= 0) { s.visible = false; continue; } const v = s.userData.v; s.position.x += v[0] * dt; s.position.y += v[1] * dt; s.position.z += v[2] * dt; s.scale.addScalar(dt * 3); s.material.opacity = Math.min(0.5, s.userData.t * 0.55); } }
// ---- Audio (Motor, Regen, Donner – WebAudio) ----------------------------------------------------------------------------------------------
const OWAud = {
  ctx: null, on: false,
  start() { if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; } try { const C = window.AudioContext || window.webkitAudioContext, c = new C(); this.ctx = c; this.master = c.createGain(); this.master.gain.value = 0.5; this.master.connect(c.destination); this.o1 = c.createOscillator(); this.o2 = c.createOscillator(); this.o1.type = 'sawtooth'; this.o2.type = 'square'; this.eg = c.createGain(); this.eg.gain.value = 0; this.f = c.createBiquadFilter(); this.f.type = 'lowpass'; this.f.frequency.value = 500; this.o1.connect(this.f); this.o2.connect(this.f); this.f.connect(this.eg); this.eg.connect(this.master); this.o1.start(); this.o2.start(); const buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.noise = buf; this.rs = c.createBufferSource(); this.rs.buffer = buf; this.rs.loop = true; this.rf = c.createBiquadFilter(); this.rf.type = 'highpass'; this.rf.frequency.value = 1500; this.rg = c.createGain(); this.rg.gain.value = 0; this.rs.connect(this.rf); this.rf.connect(this.rg); this.rg.connect(this.master); this.rs.start(); this.on = true; } catch (e) { this.ctx = null; } },
  set(speed, top, thr, inCar, rain) { if (!this.ctx) return; const t = this.ctx.currentTime, r = Math.max(0.06, Math.min(1, Math.abs(speed) / top)), gear = Math.min(6, 1 + Math.floor(r * 6.4)), rpm = (r * 6.4 % 1) * 0.6 + 0.35 + thr * 0.1, fr = 55 + rpm * 190; this.o1.frequency.setTargetAtTime(fr, t, 0.05); this.o2.frequency.setTargetAtTime(fr * 0.5, t, 0.05); this.f.frequency.setTargetAtTime(380 + rpm * 900 + thr * 400, t, 0.1); this.eg.gain.setTargetAtTime(inCar ? 0.05 + thr * 0.05 : 0, t, 0.08); this.rg.gain.setTargetAtTime(rain * 0.12, t, 0.5); },
  thunder() { if (!this.ctx) return; const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noise; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 220; const g = c.createGain(); g.gain.setValueAtTime(0.0001, c.currentTime); g.gain.exponentialRampToValueAtTime(0.9, c.currentTime + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 2.6); s.connect(f); f.connect(g); g.connect(this.master); s.start(); s.stop(c.currentTime + 2.8); },
  blip(fq) { if (!this.ctx) return; const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.value = fq || 660; o.type = 'sine'; g.gain.setValueAtTime(0.12, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.18); o.connect(g); g.connect(this.master); o.start(); o.stop(c.currentTime + 0.2); },
  stop() { if (!this.ctx) return; try { this.o1.stop(); this.o2.stop(); this.rs.stop(); this.ctx.close(); } catch (e) { /* */ } this.ctx = null; this.on = false; }
};
