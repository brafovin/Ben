// ---- Fahrphysik, KI, Kollisionen ---------------------------------------------
const U2KMH = 0.55;
const KERB = 12, GRASS_END = 48, WALL = 130;
const SURF = {
  asphalt: { mu: 1.0,  pw: 1.0,  roll: 0.03 },
  kerb:    { mu: 0.96, pw: 1.0,  roll: 0.07 },
  grass:   { mu: 0.62, pw: 0.55, roll: 0.75 },
  gravel:  { mu: 0.45, pw: 0.30, roll: 2.4 },
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const COMP = { S: { grip: 1.07, life: 0.7, col: '#ff3b30' }, M: { grip: 1.0, life: 1.0, col: '#ffd60a' }, H: { grip: 0.95, life: 1.5, col: '#f4f4f6' } };

function carPerf(k) { // k 0..1
  return { vmax: 596 + 38 * k, A: 205 + 26 * k, B: 820, G0: 1060 + 130 * k };
}

function makeCar(o) {
  const k = clamp((o.perf - 0.86) / 0.13, 0, 1);
  const p = carPerf(k);
  return {
    id: o.id, team: o.team, drv: o.drv, isPlayer: !!o.isPlayer,
    num: o.drv.num, tla: o.drv.tla, color: o.team.color, accent: o.team.accent, ui: o.team.ui,
    perf: o.perf, k, vmax: p.vmax, A: p.A, B: p.B, G0: p.G0,
    x: 0, y: 0, a: 0, vx: 0, vy: 0, steer: 0, yaw: 0,
    idx: 0, prog: 0, off: 0, surf: 'asphalt', speed: 0, vf: 0,
    throttle: 0, brake: 0, wrong: false,
    lap: 0, lapStart: 0, lastLap: 0, bestLap: 0, lapTimes: [],
    finished: false, finishT: 0, wall: 0, stuck: 0,
    ai: { skill: 1, lane: 0, laneT: 0 },
    grid: 0, slot: o.slot || 0,
    tyre: 'M', wear: 0, tyreLife: 1e12, nextTyre: 'M', pit: null, pitReq: false, pitCount: 0, hit: 0, penalty: 0, maxLap: -1,
  };
}

function placeCar(c, trk, sOffset, lat) {
  const N = trk.N;
  const i = (((N - Math.round(sOffset / trk.ds)) % N) + N) % N;
  c.idx = i;
  c.x = trk.x[i] + trk.nx[i] * lat;
  c.y = trk.y[i] + trk.ny[i] * lat;
  c.a = trk.th[i];
  c.vx = c.vy = 0; c.steer = 0; c.vf = 0; c.speed = 0;
  c.prog = -sOffset;
  c.off = lat; c.surf = 'asphalt';
  c.lap = 0; c.lapStart = 0; c.lastLap = 0; c.bestLap = 0; c.lapTimes = [];
  c.finished = false; c.finishT = 0; c.wall = 0; c.stuck = 0;
  c.pit = null; c.pitReq = false; c.pitCount = 0; c.wear = 0; c.maxLap = -1; c.penalty = 0; c.hit = 0;
}

function respawn(c, trk) {
  const i = c.idx;
  c.x = trk.x[i]; c.y = trk.y[i]; c.a = trk.th[i];
  c.vx = c.vy = 0; c.steer = 0; c.vf = 0; c.speed = 0; c.off = 0; c.surf = 'asphalt'; c.stuck = 0;
}

function updateIdx(c, trk) {
  const N = trk.N;
  let best = c.idx, bd = 1e18;
  for (let k = -22; k <= 22; k++) {
    const i = (c.idx + k + N) % N;
    const dx = c.x - trk.x[i], dy = c.y - trk.y[i];
    const d = dx * dx + dy * dy;
    if (d < bd) { bd = d; best = i; }
  }
  let dI = best - c.idx;
  if (dI > N / 2) dI -= N; else if (dI < -N / 2) dI += N;
  c.prog += dI * trk.ds;
  c.idx = best;
  c.off = (c.x - trk.x[best]) * trk.nx[best] + (c.y - trk.y[best]) * trk.ny[best];
}

function surfaceOf(off, w) {
  const a = Math.abs(off) - w / 2;
  if (a <= 0) return 'asphalt';
  if (a <= KERB) return 'kerb';
  if (a <= GRASS_END) return 'grass';
  return 'gravel';
}

function stepCar(c, inp, dt, trk) {
  // Lenkung glätten
  const dsd = inp.steer - c.steer;
  const rate = (Math.sign(inp.steer) !== Math.sign(c.steer) || Math.abs(inp.steer) > Math.abs(c.steer)) ? 6.5 : 10;
  c.steer += clamp(dsd, -rate * dt, rate * dt);
  const S = SURF[c.surf];
  let ca = Math.cos(c.a), sa = Math.sin(c.a);
  let vf = c.vx * ca + c.vy * sa;
  let vl = -c.vx * sa + c.vy * ca;
  const sp = Math.abs(vf);
  let acc = 0;
  if (inp.throttle > 0) {
    const r = vf < 0 ? 1.2 : Math.max(0, 1 - (vf / c.vmax) * (vf / c.vmax));
    acc += inp.throttle * c.A * r * S.pw;
  }
  if (inp.brake > 0) {
    if (vf > 8) acc -= inp.brake * c.B * (0.55 + 0.45 * S.mu);
    else acc -= inp.brake * 150;
  }
  vf += acc * dt;
  vf -= vf * S.roll * dt;
  if (vf < -140) vf = -140;
  // Gierrate
  const dir = vf >= 0 ? 1 : -1;
  const yaw = c.steer * dir * sp / (55 + 0.17 * sp) * (1 - 0.28 * Math.min(1, sp / c.vmax)) * (0.6 + 0.4 * Math.min(1, S.mu * 1.2));
  c.yaw = yaw;
  // Geschwindigkeit in Weltkoordinaten (alter Winkel), dann neuer Winkel
  const wx = vf * ca - vl * sa, wy = vf * sa + vl * ca;
  c.a += yaw * dt;
  ca = Math.cos(c.a); sa = Math.sin(c.a);
  vf = wx * ca + wy * sa;
  vl = -wx * sa + wy * ca;
  // Haftung
  const gm = COMP[c.tyre].grip * (1 - 0.24 * c.wear * c.wear);
  const G = (c.G0 + 640 * Math.min(1, sp / c.vmax)) * S.mu * gm;
  const dv = clamp(vl, -G * dt, G * dt);
  c.wear = Math.min(1, c.wear + c.speed * dt / c.tyreLife * (1 + 0.9 * Math.abs(dv) / (G * dt + 1e-6)));
  vl -= dv;
  vf -= Math.sign(vf) * Math.abs(dv) * 0.12;
  c.vx = vf * ca - vl * sa; c.vy = vf * sa + vl * ca;
  c.x += c.vx * dt; c.y += c.vy * dt;
  c.vf = vf; c.speed = Math.hypot(c.vx, c.vy);
  c.throttle = inp.throttle; c.brake = inp.brake;
  // Strecke
  updateIdx(c, trk);
  // Bande
  const lim = trk.w / 2 + WALL;
  if (Math.abs(c.off) > lim) {
    const sg = Math.sign(c.off), ex = Math.abs(c.off) - lim;
    const nx = trk.nx[c.idx], ny = trk.ny[c.idx];
    c.x -= sg * ex * nx; c.y -= sg * ex * ny;
    const vn = (c.vx * nx + c.vy * ny) * sg;
    if (vn > 0) { c.vx -= 1.25 * vn * nx * sg; c.vy -= 1.25 * vn * ny * sg; c.vx *= 0.9; c.vy *= 0.9; if (vn > 60) c.wall = 0.25; }
    c.off = sg * lim;
  }
  c.surf = c.pit ? 'asphalt' : surfaceOf(c.off, trk.w);
  const dth = wrapAngle(c.a - trk.th[c.idx]);
  c.wrong = Math.abs(dth) > 2.0 && c.speed > 40;
  if (c.wall > 0) c.wall -= dt;
}

// ---- KI ----------------------------------------------------------------------
function aiInput(c, trk, prof, cars) {
  const N = trk.N, ds = trk.ds, sp = c.speed;
  const look = Math.max(46, 30 + sp * 0.2);
  const li = (c.idx + Math.round(look / ds)) % N;
  const ki = (c.idx + Math.round((70 + sp * 0.45) / ds)) % N;
  const half = trk.w / 2;
  let want = c.ai.lane * half * 0.55 + clamp(trk.k[ki] * 1500, -1, 1) * half * 0.3;
  let cap = 1e9;
  // Fahrzeug voraus
  for (let j = 0; j < cars.length; j++) {
    const o = cars[j];
    if (o === c) continue;
    const gap = o.prog - c.prog;
    if (gap > 0 && gap < 120) {
      const lat = o.off - c.off;
      if (Math.abs(lat) < 34) {
        const away = (c.off - o.off) >= 0 ? 1 : -1;
        const room = half - 4 - away * c.off;
        const d = room > 24 ? away : -away;
        want += d * 38 * (1 - gap / 120);
        if (gap < 42 && Math.abs(lat) < 22) cap = Math.min(cap, o.speed * 0.97 + 10);
      }
    }
  }
  want = clamp(want, -half + 12, half - 12);
  const tx = trk.x[li] + trk.nx[li] * want, ty = trk.y[li] + trk.ny[li] * want;
  const err = wrapAngle(Math.atan2(ty - c.y, tx - c.x) - c.a);
  const steer = clamp(err * 2.3, -1, 1);
  let tv = prof[(c.idx + 5) % N] * c.ai.skill;
  tv = Math.min(tv, c.vmax * c.ai.skill, cap);
  if (c.surf === 'grass' || c.surf === 'gravel') tv = Math.min(tv, 220);
  const diff = tv - sp;
  return { steer, throttle: clamp(diff / 26, 0, 1), brake: clamp(-diff / 45, 0, 1) };
}

// ---- Kollisionen ---------------------------------------------------------------
const CC = [-11, 11], CR = 10.5;
function collide(cars) {
  const n = cars.length;
  for (let i = 0; i < n; i++) {
    const a = cars[i];
    for (let j = i + 1; j < n; j++) {
      const b = cars[j];
      const dx0 = b.x - a.x, dy0 = b.y - a.y;
      if (dx0 * dx0 + dy0 * dy0 > 2500) continue;
      const ac = Math.cos(a.a), as = Math.sin(a.a), bc = Math.cos(b.a), bs = Math.sin(b.a);
      for (let p = 0; p < 2; p++) for (let q = 0; q < 2; q++) {
        const ax = a.x + ac * CC[p], ay = a.y + as * CC[p];
        const bx = b.x + bc * CC[q], by = b.y + bs * CC[q];
        let dx = bx - ax, dy = by - ay;
        let d = Math.hypot(dx, dy);
        const min = CR * 2;
        if (d >= min || d === 0) continue;
        dx /= d; dy /= d;
        const push = (min - d) / 2;
        a.x -= dx * push; a.y -= dy * push; b.x += dx * push; b.y += dy * push;
        const rv = (b.vx - a.vx) * dx + (b.vy - a.vy) * dy;
        if (rv < 0) {
          const jn = -(1.18) * rv / 2;
          a.vx -= jn * dx; a.vy -= jn * dy; b.vx += jn * dx; b.vy += jn * dy;
          a.vx *= 0.995; a.vy *= 0.995; b.vx *= 0.995; b.vy *= 0.995;
          if (-rv > 50) { a.wall = Math.max(a.wall, 0.2); b.wall = Math.max(b.wall, 0.2); a.hit = Math.max(a.hit, -rv); b.hit = Math.max(b.hit, -rv); }
        }
      }
    }
  }
}

// ---- Boxenstopp-Steuerung (automatisch) -------------------------------------
function pitEntryCheck(c, trk) {
  if (!c.pitReq || c.pit || c.finished) return;
  const s = relS(trk, c.idx);
  if (s > PIT.sIn && s < PIT.sIn + 200) c.pit = { stage: 'in', t: 0, work: false, lw: 0 };
}
function pitInput(c, trk, dt) {
  const p = c.pit, N = trk.N, ds = trk.ds;
  const s = relS(trk, c.idx);
  if (p.stage === 'service') { p.t += dt; c.vx = c.vy = 0; return { steer: 0, throttle: 0, brake: 0 }; }
  const spot = PIT.spot0 + c.slot * PIT.spotGap;
  const dist = spot - s;
  if (p.stage === 'in' && dist < 170) p.work = true;
  if (p.stage === 'out' && s > spot + 80) p.work = false;
  p.lw += ((p.work ? PIT.workOff : 0) - p.lw) * Math.min(1, dt * 2.5);
  const look = Math.max(40, 28 + c.speed * 0.2);
  const li = (c.idx + Math.round(look / ds)) % N;
  const base = pitLatAt(trk, s + look);
  const want = base + (base > 10 ? p.lw : 0);
  let tv;
  if (p.stage === 'in') {
    tv = Math.min(PIT.speed, Math.sqrt(2 * 380 * Math.max(0, dist - 3)) + 8);
    if (dist < 12 && c.speed < 14) { p.stage = 'service'; p.t = 0; }
  } else tv = s < PIT.sFull1 ? PIT.speed : 420;
  const tx = trk.x[li] + trk.nx[li] * want, ty = trk.y[li] + trk.ny[li] * want;
  const err = wrapAngle(Math.atan2(ty - c.y, tx - c.x) - c.a);
  const diff = tv - c.speed;
  return { steer: clamp(err * 2.6, -1, 1), throttle: clamp(diff / 24, 0, 1), brake: clamp(-diff / 40, 0, 1) };
}
