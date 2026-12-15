// node test/test.js  (lädt src/data.js, track.js, sim.js zusammen)
const fs = require('fs'), path = require('path');
const src = ['data', 'track', 'sim'].map(f => fs.readFileSync(path.join(__dirname, '../src', f + '.js'), 'utf8')).join('\n');
const run = new Function(src + `
  const out = [];
  for (const def of TRACKS) {
    const trk = buildTrack(def);
    // Mindestradius + Abstand fremder Streckenteile
    let kmax = 0; for (let i = 0; i < trk.N; i++) kmax = Math.max(kmax, Math.abs(trk.k[i]));
    let minGap = 1e9;
    for (let i = 0; i < trk.N; i += 3) for (let j = i + 1; j < trk.N; j += 3) {
      const arc = Math.min(j - i, trk.N - (j - i)) * trk.ds;
      if (arc < 1500) continue;
      const d = Math.hypot(trk.x[i] - trk.x[j], trk.y[i] - trk.y[j]);
      if (d < minGap) minGap = d;
    }
    // Gerade vor Start
    let kStart = 0; for (let s = -800; s < 100; s += trk.ds) kStart = Math.max(kStart, Math.abs(trk.k[((Math.round(s/trk.ds)) % trk.N + trk.N) % trk.N]));
    // KI-Solorunden
    const team = TEAMS[1], drv = team.drivers[0];
    const c = makeCar({ id: 0, team, drv, perf: 0.97 });
    c.ai.skill = 0.97; c.ai.lane = 0;
    const prof = buildSpeedProfile(trk, PROFG, 700, c.vmax);
    placeCar(c, trk, 100, 0);
    const dt = 1 / 120; let t = 0, lapT = [], off = 0, wall = 0, maxOff = 0, lastLap = 0;
    while (t < 400 && lapT.length < 2) {
      stepCar(c, aiInput(c, trk, prof, [c]), dt, trk); t += dt;
      if (c.surf === 'grass' || c.surf === 'gravel') off += dt;
      maxOff = Math.max(maxOff, Math.abs(c.off) - trk.w / 2);
      if (c.wall > 0) wall += dt;
      const lap = Math.floor(c.prog / trk.L);
      if (lap > lastLap) { lastLap = lap; lapT.push(t); }
    }
    out.push({ id: def.id, N: trk.N, minR: Math.round(1 / kmax), minGap: Math.round(minGap), startK: Math.round(1 / (kStart || 1e-9)),
      lap1: lapT[0] && lapT[0].toFixed(1), lap2: lapT[1] && (lapT[1] - lapT[0]).toFixed(1), offT: off.toFixed(1), wall: wall.toFixed(1), maxOff: Math.round(maxOff) });
  }
  return out;
`.replace('PROFG', process.env.PROFG || '1350'));
const res = run();
console.table(res);
