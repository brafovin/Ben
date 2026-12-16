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
const COMP = {
  S: { grip: 1.09, life: 0.6, col: '#ff3b30', k: 0 }, M: { grip: 1.0, life: 1.0, col: '#ffd60a', k: 0 }, H: { grip: 0.93, life: 1.6, col: '#f4f4f6', k: 0 },
  I: { grip: 0.92, life: 0.9, col: '#2fd05a', k: 1 }, W: { grip: 0.86, life: 1.0, col: '#2f8bff', k: 2 },
};
const TYRES = ['S', 'M', 'H', 'I', 'W'];
// Wetter: rain 0..1 (Niederschlag), wet 0..1 (Nässe der Strecke), puddles = aktive Wasserlachen, temp = Streckentemperatur °C
const WX = { rain: 0, wet: 0, puddleOn: false, puddles: [], temp: 32, mode: 'dry', plan: null, wind: { spd: 3, dir: 0, tSpd: 3, tDir: 0 } };
// Haftungsfaktor des Reifens bei aktueller Nässe
function wetGrip(tyre, wet) {
  const k = COMP[tyre].k;
  if (k === 0) return 1 - 0.66 * Math.pow(Math.min(1, wet / 0.9), 0.8);
  if (k === 1) return wet < 0.42 ? 1 - 0.3 * (0.42 - wet) / 0.42 : 1 - 0.34 * (wet - 0.42) / 0.58;
  return wet < 0.6 ? 1 - 0.34 * (0.6 - wet) / 0.6 : 1;
}
function inPuddle(c, trk) {
  if (!WX.puddleOn) return false;
  const s = c.idx * trk.ds;
  for (const p of WX.puddles) if (s > p.s0 && s < p.s1) return true;
  return false;
}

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
    pt: 0, pb: 0, tt: 0.5, ws: 0, lock: 0, gripNow: 1, brCap: 0.9, slipA: 0, imp: 0, hitF: 0, hitR: 0, dmgFW: 0, punct: 0, punctSide: 1,
    drs: 0, drsReq: false, drsEl: -1, drsAvail: false, fuel: 0, bias: 0, diff: 0, ers: 1, ovt: false, rlock: 0, kerbV: 0, bump: 0, dnf: false, dnfT: 0, spunT: 0, inPud: false, aero: 1, slip: 0, overs: 0, lastStop: 0, startPos: 0, sanction: 0, flat: 0, gear: 1,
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
  c.pt = c.pb = 0; c.tt = 0.5; c.ws = c.lock = 0; c.dmgFW = c.punct = 0; c.dnf = false; c.dnfT = 0; c.imp = c.hitF = c.hitR = 0; c.sanction = 0; c.overs = 0; c.lastStop = 0; c.flat = 0; c.ai.mist = null; c.ai.pass = null; c.ai.def = null; c.ers = 1; c.ovt = false; c.rlock = 0;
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
  // Pedale glätten (Tastatur: rampenförmig statt Ein/Aus)
  const hum = c.isPlayer;
  c.pt += clamp(inp.throttle - c.pt, -8 * dt, (hum ? 5.5 : 14) * dt);
  c.pb += clamp(inp.brake - c.pb, -7 * dt, (hum ? 3.3 : 10) * dt);
  // Lenkung glätten
  const dsd = inp.steer - c.steer;
  const rate = (Math.sign(inp.steer) !== Math.sign(c.steer) || Math.abs(inp.steer) > Math.abs(c.steer)) ? 6.5 : 10;
  c.steer += clamp(dsd, -rate * dt, rate * dt);
  const S = SURF[c.surf];
  let ca = Math.cos(c.a), sa = Math.sin(c.a);
  let vf = c.vx * ca + c.vy * sa;
  let vl = -c.vx * sa + c.vy * ca;
  const sp = Math.abs(vf);
  const x = clamp(sp / c.vmax, 0, 1.15);
  // --- Haftung: Reifen, Nässe, Temperatur, Verschleiß, Schäden
  const comp = COMP[c.tyre];
  c.inPud = c.pit ? false : inPuddle(c, trk);
  let wetMu = 1 - 0.12 * WX.wet * (c.surf === 'kerb' ? 1.8 : 1);
  if (c.surf === 'grass' || c.surf === 'gravel') wetMu *= 1 - 0.25 * WX.wet;
  let tyreWet = wetGrip(c.tyre, WX.wet);
  if (c.inPud) tyreWet *= comp.k === 2 ? 0.8 : comp.k === 1 ? 0.6 : 0.42;
  const tcold = clamp((0.6 - c.tt) / 0.6, 0, 1), thot = clamp((c.tt - 0.86) / 0.14, 0, 1);
  const tempF = 1 - 0.1 * tcold - 0.09 * thot;
  const wearF = 1 - 0.26 * c.wear * c.wear;
  const dmgF = (1 - 0.2 * c.dmgFW) * (1 - 0.38 * c.punct);
  const fuelN = c.fuel / 100;
  c.gripNow = comp.grip * tyreWet * tempF * wearF * dmgF * wetMu * (1 - 0.045 * fuelN);
  const mu = S.mu * c.gripNow;
  // --- Aerodynamik: Abtrieb ~ v², Luftwiderstand begrenzt Vmax, Windschatten / schmutzige Luft
  const aero = c.aero; // 1 = freie Luft, <1 = schmutzige Luft
  const dfAero = Math.pow(x, 1.4) * (1 - 0.4 * c.dmgFW) * (0.65 + 0.35 * aero) * (0.94 + 0.06 * Math.min(1.3, c.aeroW || 1)) * (1 - 0.3 * (c.drs || 0));
  const G = (c.G0 + 640 * dfAero) * mu;
  // Wind (Rückenwind erhöht, Gegenwind senkt die Höchstgeschwindigkeit), Überholmodus (ERS)
  const wd = WX.wind, wAlong = wd.spd * Math.cos(wd.dir - c.a), wCross = wd.spd * Math.sin(wd.dir - c.a);
  if (c.ovt && c.ers <= 0.01) c.ovt = false;
  const ovK = c.ovt ? 1 : 0;
  c.ers = clamp(c.ers + (ovK ? -0.075 : (c.pb > 0.3 ? 0.05 : 0.012)) * dt, 0, 1);
  const vcap = c.vmax * (1 + 0.012 * c.dmgFW) * (c.slipS || 1) * (1 + 0.0035 * wAlong) * (1 + 0.028 * ovK) * (1 + 0.05 * (c.drs || 0));
  // --- Antrieb (mit Traktionsgrenze)
  let acc = 0, ws = 0;
  const thr = c.pt;
  if (thr > 0) {
    const r = vf < 0 ? 1.2 : Math.max(0, 1 - (vf / vcap) * (vf / vcap));
    const demand = thr * c.A * (1 - 0.08 * fuelN) * (1 + 0.22 * ovK) * (1 + 0.06 * (c.drs || 0)) * r * S.pw;
    const latAcc = Math.abs(c.yaw) * sp;
    const useLat = clamp(latAcc / (G + 1), 0, 1.2);
    const lim = G * 0.185 * (1 - 0.82 * useLat * useLat) * (1 + 0.1 * c.diff) * (1 + 0.02 * (c.setRW || 0)) + 6;
    ws = clamp((demand - lim) / (lim + 30), 0, 1.6);
    acc += demand * (1 - 0.45 * Math.min(1, ws));
  }
  c.ws += (ws - c.ws) * Math.min(1, dt * 12);
  // --- Bremsen mit Blockieren
  c.lock = 0; c.brCap = 1; c.rlock = 0;
  if (c.pb > 0) {
    const cap = (0.84 + 0.62 * dfAero) * clamp(mu, 0.2, 1.3) * 1.0;
    c.brCap = cap;
    const capF = cap * (1 - 0.13 * c.bias), capR = cap * (1.16 + 0.34 * c.bias);   // Bremsbalance: vorne/hinten
    if (vf > 8) {
      let f = c.pb;
      if (f > capF) { c.lock = Math.min(1, (f - capF) / 0.25 + 0.3); f = capF * 0.82; c.flat = Math.min(1, c.flat + dt * 0.35); }
      else if (f > capR) { c.rlock = Math.min(1, (f - capR) / 0.25 + 0.3); f *= 0.93; }
      acc -= f * c.B * (1 - 0.05 * fuelN) * (0.55 + 0.45 * Math.min(1, S.mu * 1.1));
    } else acc -= c.pb * 150;
  }
  vf += acc * dt;
  vf -= vf * (S.roll + 0.12 * c.punct) * dt;
  if (vf < -140) vf = -140;
  // --- Gierrate (Unter-/Übersteuern)
  const dir = vf >= 0 ? 1 : -1;
  const lockU = 1 - 0.65 * c.lock;                // blockierende Vorderräder lenken kaum
  const dmgU = 1 - 0.16 * c.dmgFW;
  let yaw = c.steer * dir * sp / (55 + 0.17 * sp) * (1 - 0.28 * Math.min(1, sp / c.vmax)) * (0.6 + 0.4 * Math.min(1, mu * 1.2)) * lockU * dmgU * (1 + 0.016 * (c.setFW || 0));
  // Heck bricht aus: Gas beim Kurvenausgang, Reifenschaden zieht zur Seite
  yaw += -clamp(vl / 80, -1, 1) * (c.ws * 1.15 + c.rlock * 1.7) * (sp > 40 ? 1 : 0);
  yaw *= 1 + 0.06 * c.diff * (c.pt > 0.25 ? -1 : 1);
  yaw += wCross * 0.0035 * x;
  if (c.surf === 'kerb' && sp > 60) { c.kerbV = 1; yaw += (Math.random() - 0.5) * 0.22; } else c.kerbV = Math.max(0, c.kerbV - dt * 6);
  yaw += c.punct * c.punctSide * 0.5 * Math.min(1, sp / 200);
  c.yaw = yaw;
  const wx = vf * ca - vl * sa, wy = vf * sa + vl * ca;
  c.a += yaw * dt;
  ca = Math.cos(c.a); sa = Math.sin(c.a);
  vf = wx * ca + wy * sa;
  vl = -wx * sa + wy * ca;
  // --- Querhaftung: Heck verliert bei Radschlupf und Blockieren Grip
  const rear = (1 - 0.5 * Math.min(1, c.ws) - 0.2 * c.lock - 0.45 * c.rlock) * (1 + 0.012 * (c.setRW || 0));
  const Gl = G * rear;
  const dv = clamp(vl, -Gl * dt, Gl * dt);
  const slipFrac = Math.abs(dv) / (Gl * dt + 1e-6);
  c.slip = slipFrac;
  const wk = comp.k === 1 ? 1 + 2.4 * (1 - WX.wet) * (1 - WX.wet) : comp.k === 2 ? 1 + 4 * Math.max(0, 0.7 - WX.wet) : 1;
  const heat = 1 + 2.2 * thot + Math.max(0, WX.temp - 34) * 0.018;
  c.wear = Math.min(1, c.wear + c.speed * dt / c.tyreLife * (1 + 0.9 * slipFrac + 1.2 * c.ws + 2 * c.lock) * wk * heat * (1 + 1.5 * c.punct) * (c.wearK || 1));
  // Reifentemperatur
  const ttT = 0.34 + 0.34 * x + 0.3 * slipFrac + 0.22 * Math.min(1, c.ws) + (WX.temp - 30) / 70 - 0.3 * WX.wet - (c.surf === 'grass' || c.surf === 'gravel' ? 0.15 : 0);
  c.tt += (clamp(ttT, 0.1, 1) - c.tt) * Math.min(1, dt * 0.16);
  c.slipA = sp > 30 ? Math.atan2(vl, Math.abs(vf)) : 0;
  vl -= dv;
  vf -= Math.sign(vf) * Math.abs(dv) * 0.12;
  c.vx = vf * ca - vl * sa; c.vy = vf * sa + vl * ca;
  c.x += c.vx * dt; c.y += c.vy * dt;
  c.vf = vf; c.speed = Math.hypot(c.vx, c.vy);
  c.throttle = c.pt; c.brake = c.pb;
  // Rennstrecke
  updateIdx(c, trk);
  // Bande
  const lim = trk.w / 2 + WALL;
  if (Math.abs(c.off) > lim) {
    const sg = Math.sign(c.off), ex = Math.abs(c.off) - lim;
    const nx = trk.nx[c.idx], ny = trk.ny[c.idx];
    c.x -= sg * ex * nx; c.y -= sg * ex * ny;
    const vn = (c.vx * nx + c.vy * ny) * sg;
    if (vn > 0) { c.vx -= 1.25 * vn * nx * sg; c.vy -= 1.25 * vn * ny * sg; c.vx *= 0.9; c.vy *= 0.9; if (vn > 60) c.wall = 0.25; c.imp = Math.max(c.imp, vn); }
    c.off = sg * lim;
  }
  c.surf = c.pit ? 'asphalt' : surfaceOf(c.off, trk.w);
  const dth = wrapAngle(c.a - trk.th[c.idx]);
  c.wrong = Math.abs(dth) > 2.0 && c.speed > 40;
  if (c.wall > 0) c.wall -= dt;
}

// ---- KI ----------------------------------------------------------------------
const AI_DT = 1 / 120;
// Rennleitung (Safety Car / VSC) – wird von rc.js gefüllt
const RC = { mode: 'green', ev: 0, live: false, vscSpeed: 250, sc: null, t: 0, dur: 0, cause: '', endAnn: false };
function aiInput(c, trk, prof, cars) {
  const N = trk.N, ds = trk.ds, sp = c.speed, ai = c.ai;
  const look = Math.max(46, 30 + sp * 0.2);
  const li = (c.idx + Math.round(look / ds)) % N;
  const ki = (c.idx + Math.round((70 + sp * 0.45) / ds)) % N;
  const half = trk.w / 2;
  const kA = trk.k[ki], straight = Math.abs(kA) < 0.0004;
  let want = ai.lane * half * 0.55 + clamp(kA * 1500, -1, 1) * half * 0.3;
  let cap = 1e9, boost = 1;
  // nächstes Auto vorn / hinten
  let ah = null, ag = 1e9, bh = null, bg = 1e9;
  for (let j = 0; j < cars.length; j++) {
    const o = cars[j];
    if (o === c || o.dnf) continue;
    const gap = o.prog - c.prog;
    if (Math.abs(o.off - c.off) > 40) continue;
    if (gap > 0) { if (gap < ag) { ag = gap; ah = o; } }
    else if (-gap < bg) { bg = -gap; bh = o; }
  }
  ai.cool = (ai.cool || 0) - AI_DT; ai.defCool = (ai.defCool || 0) - AI_DT;
  const gripS = Math.sqrt(clamp(c.gripNow, 0.3, 1.15));
  const pace = prof[(c.idx + 5) % N] * ai.skill * gripS;
  const green = RC.mode === 'green';
  // Überholen
  if (ai.pass) {
    const p = ai.pass; p.t += AI_DT;
    if (p.o !== ah && !(p.o.prog - c.prog > -12 && p.o.prog - c.prog < 0)) { if (p.o.prog < c.prog - 12) ai.cool = 3; ai.pass = null; }
    else if (p.t > 7 || !green || c.pit) { ai.pass = null; ai.cool = 4; }
  }
  const agg = ai.agg == null ? 0.5 : ai.agg;
  if (!ai.pass && ah && green && ag < 70 + 50 * agg + (ai.style === 'dive' ? 30 : 0) && ai.cool <= 0 && c.speed > 120 && pace - ah.speed > -45 + 40 * (1 - agg) && !ah.pit && !c.pit && (ai.style !== 'patient' || c.drs > 0.3 || c.drsAvail || ag < 48 || pace - ah.speed > 12)) {
    let side = Math.abs(kA) > 0.0008 ? Math.sign(kA) : ((c.off - ah.off) >= 0 ? 1 : -1);
    if (half - 8 - side * ah.off < 34) side = -side;
    ai.pass = { o: ah, side, t: 0 };
  }
  if (ai.pass) {
    const p = ai.pass, o = p.o, gp = o.prog - c.prog, lat = Math.abs(o.off - c.off);
    want = clamp(o.off + p.side * (36 - 12 * agg), -half + 12, half - 12);
    if (gp > 0 && lat < 22) cap = o.speed * 1.02 + 8;              // im Windschatten bleiben
    else if (gp < 40 && lat >= 22) boost = (c.k > 0.55 ? 1.03 : 1.015) + (ai.style === 'late' ? 0.022 : 0); // später bremsen
  } else if (ah && ag < 120 && Math.abs(ah.off - c.off) < 34) {
    const lat = ah.off - c.off, away = (c.off - ah.off) >= 0 ? 1 : -1, room = half - 4 - away * c.off, d = room > 24 ? away : -away;
    want += d * 38 * (1 - ag / 120);
    if (ag < 42 && Math.abs(lat) < 22) cap = Math.min(cap, ah.speed * 0.97 + 10);
  }
  // Verteidigen
  if (ai.def) { ai.def.t -= AI_DT; if (ai.def.t <= 0 || !green) ai.def = null; }
  if (!ai.def && bh && green && bg < 60 && straight && ai.defCool <= 0 && !ai.pass && bh.speed > c.speed + 4 && !c.pit && Math.random() < (ai.defP != null ? 0.25 + 1.25 * ai.defP : 0.45 + 0.9 * agg) * AI_DT * (0.4 + c.k)) {
    ai.def = { lat: clamp(bh.off, -half + 14, half - 14), t: 1.1 }; ai.defCool = 7;
  }
  if (ai.def) want += (ai.def.lat - want) * 0.8;
  want = clamp(want, -half + 12, half - 12);
  // Fehler unter Druck
  let steerForce = null, mistThr = null;
  if (RC.live && green && !c.pit && !c.finished) {
    if (!ai.mist) {
      const pressure = (bg < 45 ? 1 - bg / 45 : 0) + (ag < 30 ? 0.6 * (1 - ag / 30) : 0);
      const rate = (0.0032 + 0.03 * pressure) * (1.25 - 0.55 * c.k) * RC.ev * (0.8 + 0.6 * agg) * (ai.err == null ? 1 : ai.err) * (1 + 1.6 * WX.wet) * (c.dmgFW > 0 ? 1.5 : 1);
      if (Math.abs(kA) > 0.0007 && sp > 170 && RC.t > 6 && Math.random() < rate * AI_DT) {
        const r = Math.random(), type = r < 0.66 ? 'wide' : r < 0.82 ? 'lock' : r < 0.95 ? 'spin' : 'crash';
        ai.mist = { type, t: type === 'crash' ? 1.5 : type === 'spin' ? 0.3 : 1.15, side: kA > 0 ? 1 : -1, first: true };
        c.mistKind = type;
      }
    }
    if (ai.mist) {
      const m = ai.mist; m.t -= AI_DT;
      if (m.type === 'wide') boost *= 1.14;
      else if (m.type === 'spin' && m.first) { c.a += m.side * (0.9 + Math.random() * 0.6); m.first = false; }
      else if (m.type === 'crash') { steerForce = -m.side * 1; mistThr = 0.9; }
      if (m.t <= 0) { ai.mist = null; ai.cool = Math.max(ai.cool, 2); }
    }
  }
  c.ovt = !!(ai.pass && c.ers > 0.15 && green);
  const tx = trk.x[li] + trk.nx[li] * want, ty = trk.y[li] + trk.ny[li] * want;
  const err = wrapAngle(Math.atan2(ty - c.y, tx - c.x) - c.a);
  let steer = clamp(err * 2.3, -1, 1);
  if (steerForce != null) steer = steerForce;
  let tv = pace * boost * (1 + 0.045 * (c.drs || 0));
  tv = Math.min(tv, c.vmax * ai.skill * (c.slipS || 1) * (1 + 0.05 * (c.drs || 0)), cap);
  if (c.surf === 'grass' || c.surf === 'gravel') tv = Math.min(tv, 220);
  if (!green && typeof rcCap === 'function') tv = Math.min(tv, rcCap(c, cars, tv));
  if (c.dstat && typeof WX !== 'undefined' && WX.wet > 0.3) tv *= 1 - WX.wet * 0.05 * (1 - c.dstat.rain / 100);
  if (c.punct > 0 || c.dmgFW > 0.5) tv *= 0.85;
  const diff = tv - sp;
  let thr = clamp(diff / 26, 0, 1) * (1 - clamp(c.ws * 2.2, 0, 0.85));
  let brk = clamp(-diff / 45, 0, 1);
  if (!(ai.mist && ai.mist.type === 'lock')) brk = Math.min(brk, c.brCap * 0.95); else brk = 1;
  if (mistThr != null) { thr = mistThr; brk = 0; }
  if (ai.mist && ai.mist.type === 'lock') thr = 0;
  return { steer, throttle: thr, brake: brk };
}

// ---- Kollisionen ---------------------------------------------------------------
const CC = [-11, 11], CR = 10.5;
function collide(cars) {
  const n = cars.length;
  for (let i = 0; i < n; i++) {
    const a = cars[i]; if (a.dnf) continue;
    for (let j = i + 1; j < n; j++) {
      const b = cars[j]; if (b.dnf) continue;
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
          if (-rv > 40) {
            if (p === 1) a.hitF = Math.max(a.hitF, -rv); else a.hitR = Math.max(a.hitR, -rv);
            if (q === 1) b.hitF = Math.max(b.hitF, -rv); else b.hitR = Math.max(b.hitR, -rv);
            if (-rv > 80) { if (p === 0) a.a += (Math.random() - 0.5) * 2.4; if (q === 0) b.a += (Math.random() - 0.5) * 2.4; }
            a.lastHitBy = b; b.lastHitBy = a;
          }
        }
      }
    }
  }
}

// ---- Boxenstopp-Steuerung (automatisch) -------------------------------------
function pitEntryCheck(c, trk) {
  if (!c.pitReq || c.pit || c.finished) return;
  const s = relS(trk, c.idx);
  if (s > PIT.sIn && s < PIT.sIn + 200) c.pit = { stage: 'in', t: 0, work: false, lw: 0, drive: !!c.pitDrive };
}
function pitInput(c, trk, dt) {
  const p = c.pit, N = trk.N, ds = trk.ds;
  const s = relS(trk, c.idx);
  if (p.drive && p.stage === 'in') p.stage = 'out';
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
