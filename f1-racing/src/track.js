// ---- Strecken-Geometrie ------------------------------------------------------
const UNITS_PER_KM = 5600;   // Spielweltmaßstab
const DS = 8;                // Abstand der Mittellinien-Samples
const SEG_SAMPLES = 60;

function wrapAngle(a) {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
}

// zentripetaler Catmull-Rom-Spline durch geschlossene Punktfolge
function splineDense(P, startSeg) {
  const n = P.length, out = [];
  const d = (a, b) => Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1]));
  for (let i = 0; i < n; i++) {
    const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
    const t0 = 0, t1 = t0 + d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3);
    for (let s = 0; s < SEG_SAMPLES; s++) {
      const t = t1 + (t2 - t1) * s / SEG_SAMPLES;
      const pt = [0, 0];
      for (let k = 0; k < 2; k++) {
        const A1 = (t1 - t) / (t1 - t0) * p0[k] + (t - t0) / (t1 - t0) * p1[k];
        const A2 = (t2 - t) / (t2 - t1) * p1[k] + (t - t1) / (t2 - t1) * p2[k];
        const A3 = (t3 - t) / (t3 - t2) * p2[k] + (t - t2) / (t3 - t2) * p3[k];
        const B1 = (t2 - t) / (t2 - t0) * A1 + (t - t0) / (t2 - t0) * A2;
        const B2 = (t3 - t) / (t3 - t1) * A2 + (t - t1) / (t3 - t1) * A3;
        pt[k] = (t2 - t) / (t2 - t1) * B1 + (t - t1) / (t2 - t1) * B2;
      }
      out.push(pt);
    }
  }
  const off = startSeg * SEG_SAMPLES + SEG_SAMPLES / 2;
  return out.slice(off).concat(out.slice(0, off));
}

function buildTrack(def) {
  const dense = splineDense(def.pts, def.startSeg == null ? 1 : def.startSeg);
  const M = dense.length;
  const cum = new Float64Array(M + 1);
  for (let i = 0; i < M; i++) {
    const a = dense[i], b = dense[(i + 1) % M];
    cum[i + 1] = cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  const target = def.km * UNITS_PER_KM;
  const f = target / cum[M];
  const N = Math.round(target / DS), ds = target / N;
  const x = new Float32Array(N), y = new Float32Array(N);
  let j = 0;
  for (let k = 0; k < N; k++) {
    const dist = k * ds / f;
    while (cum[j + 1] < dist) j++;
    const a = dense[j], b = dense[(j + 1) % M];
    const u = (dist - cum[j]) / Math.max(1e-9, cum[j + 1] - cum[j]);
    x[k] = (a[0] + (b[0] - a[0]) * u) * f;
    y[k] = (a[1] + (b[1] - a[1]) * u) * f;
  }
  // Bounding Box, Ursprung verschieben
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  for (let i = 0; i < N; i++) {
    minX = Math.min(minX, x[i]); maxX = Math.max(maxX, x[i]);
    minY = Math.min(minY, y[i]); maxY = Math.max(maxY, y[i]);
  }
  const PAD = 500;
  for (let i = 0; i < N; i++) { x[i] += PAD - minX; y[i] += PAD - minY; }
  const th = new Float32Array(N), nx = new Float32Array(N), ny = new Float32Array(N), kap = new Float32Array(N);
  const at = (arr, i) => arr[((i % N) + N) % N];
  for (let i = 0; i < N; i++) {
    th[i] = Math.atan2(at(y, i + 2) - at(y, i - 2), at(x, i + 2) - at(x, i - 2));
    nx[i] = -Math.sin(th[i]); ny[i] = Math.cos(th[i]);
  }
  const raw = new Float32Array(N);
  for (let i = 0; i < N; i++) raw[i] = wrapAngle(at(th, i + 3) - at(th, i - 3)) / (6 * ds);
  for (let i = 0; i < N; i++) {
    let s = 0; for (let k = -3; k <= 3; k++) s += at(raw, i + k);
    kap[i] = s / 7;
  }
  return { def, id: def.id, N, ds, L: target, w: def.w, x, y, th, nx, ny, k: kap,
           width: maxX - minX + 2 * PAD, height: maxY - minY + 2 * PAD };
}

// Zielgeschwindigkeit je Sample: Kurvengrenze plus Bremsrampe rückwärts
function buildSpeedProfile(trk, Gc, aBrake, vcap) {
  const N = trk.N, ds = trk.ds, v = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const kp = Math.abs(trk.k[i]);
    v[i] = kp < 1e-6 ? vcap : Math.min(vcap, Math.sqrt(Gc / kp));
  }
  for (let pass = 0; pass < 3; pass++) {
    for (let i = N - 1; i >= 0; i--) {
      const j = (i + 1) % N;
      const lim = Math.sqrt(v[j] * v[j] + 2 * aBrake * ds);
      if (v[i] > lim) v[i] = lim;
    }
  }
  return v;
}

// ---- Boxengasse (rechts der Start/Ziel-Geraden), s relativ zur Ziellinie ----
const PIT = { sIn: -1200, sFull0: -960, sFull1: 440, sOut: 700, spot0: -800, spotGap: 52, speed: 150, svc: 2.5, laneOff: 44, workOff: 22 };
function smoothstep(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
function relS(trk, i) { let s = i * trk.ds; if (s > trk.L / 2) s -= trk.L; return s; }
function pitLatAt(trk, s) {
  const P = trk.w / 2 + PIT.laneOff;
  if (s <= PIT.sIn || s >= PIT.sOut) return 0;
  if (s < PIT.sFull0) return P * smoothstep((s - PIT.sIn) / (PIT.sFull0 - PIT.sIn));
  if (s <= PIT.sFull1) return P;
  return P * smoothstep(1 - (s - PIT.sFull1) / (PIT.sOut - PIT.sFull1));
}
