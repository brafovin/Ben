// ---- Audio: eigene Musik (synthetisiert), Motoren, Rennsounds, Funk, Mixer ---------------------
// Alles wird im Browser mit der Web-Audio-API erzeugt – keine fremden Musikstücke oder Samples.
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const MOODS = {
  menu:    { bpm: 112, major: false, lvl: { pad: .5, bass: .5, drums: .6, arp: .42, str: .35, brass: 0 }, bus: 'menu', level: 1 },
  race:    { bpm: 100, major: false, lvl: { pad: .5, bass: 0, drums: 0, arp: 0, str: .25, brass: 0 }, bus: 'race', level: .14 },
  battle:  { bpm: 126, major: false, lvl: { pad: .3, bass: .6, drums: .7, arp: .35, str: .35, brass: 0 }, bus: 'race', level: .5 },
  final:   { bpm: 128, major: false, lvl: { pad: .4, bass: .7, drums: .9, arp: .6, str: .6, brass: .4 }, bus: 'race', level: .85 },
  victory: { bpm: 104, major: true,  lvl: { pad: .5, bass: .4, drums: .5, arp: .4, str: .8, brass: .9 }, bus: 'race', level: 1 },
  podium:  { bpm: 90,  major: true,  lvl: { pad: .6, bass: .2, drums: .1, arp: .3, str: .7, brass: .2 }, bus: 'race', level: .7 },
};
const PROG_MIN = { ch: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], root: [45, 41, 36, 43] };
const PROG_MAJ = { ch: [[60, 64, 67], [53, 57, 60], [55, 59, 62], [60, 64, 67]], root: [36, 41, 43, 36] };
const ARP_PAT = [0, 1, 2, 1, 0, 2, 1, 2, 0, 1, 2, 3, 2, 1, 0, 1];
const BASS_PAT = [0, -1, 12, -1, 0, -1, 7, -1, 0, -1, 12, -1, 7, -1, 5, -1];

const ENG_PROFILE = {
  ferrari: { p: 1.0, m: [1, .46, .30, .24], b: 1.12 }, mclaren: { p: .96, m: [1, .28, .50, .10], b: .95 }, redbull: { p: 1.06, m: [1, .52, .34, .30], b: 1.18 },
  mercedes: { p: .94, m: [1, .24, .54, .08], b: .92 }, rb: { p: 1.04, m: [1, .50, .36, .28], b: 1.14 }, alpine: { p: .97, m: [1, .30, .46, .12], b: 1.0 },
  aston: { p: 1.02, m: [1, .38, .40, .20], b: 1.06 }, williams: { p: .99, m: [1, .26, .52, .10], b: .96 }, haas: { p: .985, m: [1, .44, .32, .22], b: 1.08 },
  audi: { p: .975, m: [1, .34, .46, .28], b: 1.02 }, cadillac: { p: 1.012, m: [1, .42, .34, .24], b: 1.1 },
};
const Aud = {
  ctx: null, muted: false, paused: false, rep: false, battle: 0, moodName: 'menu', running: false,
  vol: { master: 0.8, menu: 0.55, race: 0.4, engine: 0.8, radio: 0.9, amb: 0.7, sfx: 0.8, comm: 0.9 },
  bus: {}, L: {}, gear: 1, rpm: 0.2, rpmOff: 0, shiftT: 0, thrPrev: 0, step: 0, nextT: 0, opp: [], lastBar: -1, tickId: 0,
  load() { try { const v = JSON.parse(store.get('aud', 'null')); if (v) { Object.assign(this.vol, v.vol || {}); this.muted = !!v.muted; } } catch (e) { /* Standard */ } },
  save() { store.set('aud', JSON.stringify({ vol: this.vol, muted: this.muted })); },
  init() {
    if (this.ctx) { this.resume(); return; }
    try {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      const c = this.ctx = new A();
      const mk = v => { const g = c.createGain(); g.gain.value = v; return g; };
      const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 14; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.2;
      this.bus = { master: mk(0), music: mk(0), engine: mk(1), radio: mk(1), amb: mk(1), sfx: mk(1) };
      this.bus.master.connect(comp); comp.connect(c.destination);
      for (const k of ['music', 'engine', 'radio', 'amb', 'sfx']) this.bus[k].connect(this.bus.master);
      const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = nb.getChannelData(0);
      let last = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.04 * w) / 1.04; d[i] = w * 0.6 + last * 3; }
      this.noise = nb;
      this.buildEngine(); this.buildAmb(); this.buildMusic();
      this.applyVol(true);
      this.nextT = c.currentTime + 0.1;
      this.tickId = setInterval(() => this.tick(), 40);
    } catch (e) { this.ctx = null; }
  },
  applyVol(now) {
    if (!this.ctx) return; const t = this.ctx.currentTime, v = this.vol, tc = now ? 0.001 : 0.08, off = this.paused;
    const set = (g, x) => g.gain.setTargetAtTime(x, t, tc);
    set(this.bus.master, this.muted ? 0 : v.master);
    set(this.bus.engine, off || this.rep ? 0 : v.engine * 1.1); set(this.bus.radio, v.radio * 1.2); set(this.bus.amb, off ? 0 : v.amb); set(this.bus.sfx, v.sfx);
    this.musicLevel(now);
  },
  setVol(k, x) { this.vol[k] = clamp(x, 0, 1); this.applyVol(); this.save(); },
  setMuted(m) { this.muted = !!m; this.applyVol(); this.save(); },
  toggle() { this.setMuted(!this.muted); if (scr === 'race') toast(tr(this.muted ? 't_sound_off' : 't_sound_on'), 'warn'); },
  suspend() { this.paused = true; this.applyVol(); },
  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); this.paused = false; this.applyVol(); },
  replay(on) { this.rep = on; this.applyVol(); },
  stop() {
    this.running = false;
    if (this.ctx && this.eng) { const t = this.ctx.currentTime; this.eng.g.gain.setTargetAtTime(0, t, 0.05); this.opp.forEach(o => o.g.gain.setTargetAtTime(0, t, 0.05)); for (const k of ['tyre', 'wind', 'kerb', 'grav', 'rain', 'turbo', 'radiobed']) if (this.n[k]) this.n[k].g.gain.setTargetAtTime(0, t, 0.05); }
  },
  noiseSrc(loop) { const s = this.ctx.createBufferSource(); s.buffer = this.noise; s.loop = loop !== false; return s; },

  // ---- Motoren ----------------------------------------------------------------------------------------
  voice(out, o) {
    const c = this.ctx, f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 1.4; f.frequency.value = 1200;
    const g = c.createGain(); g.gain.value = 0; const mix = [1, .32, .42, .16], mg = [];
    const types = ['sawtooth', 'square', 'sawtooth', 'triangle'], os = types.map((ty, i) => { const x = c.createOscillator(); x.type = ty; const m = c.createGain(); m.gain.value = mix[i]; mg.push(m); x.connect(m); m.connect(f); x.start(); return x; });
    f.connect(g);
    let pan = null; if (o && o.pan && c.createStereoPanner) { pan = c.createStereoPanner(); g.connect(pan); pan.connect(out); } else g.connect(out);
    return { os, f, g, pan, mg, pm: 1, bm: 1, tid: null };
  },
  // Jeder Rennstall bekommt einen eigenen Klang: Tonhöhe, Obertöne, Helligkeit
  setTimbre(v, tid) {
    if (v.tid === tid) return; v.tid = tid; const P = ENG_PROFILE[tid] || ENG_PROFILE.ferrari, t = this.ctx.currentTime;
    v.pm = P.p; v.bm = P.b; P.m.forEach((x, i) => v.mg[i].gain.setTargetAtTime(x, t, 0.05));
  },
  setF0(v, f0, t, tc) { f0 *= v.pm || 1; v.os[0].frequency.setTargetAtTime(f0, t, tc); v.os[1].frequency.setTargetAtTime(f0 * 2.004, t, tc); v.os[2].frequency.setTargetAtTime(f0 * 0.5, t, tc); v.os[3].frequency.setTargetAtTime(f0 * 3.01, t, tc); },
  buildEngine() {
    const c = this.ctx; this.eng = this.voice(this.bus.engine);
    const oppBus = c.createGain(); oppBus.gain.value = 0.55; oppBus.connect(this.bus.engine);
    for (let i = 0; i < 3; i++) this.opp.push(this.voice(oppBus, { pan: true }));
    // Turbo-Pfeifen
    const to = c.createOscillator(); to.type = 'sine'; to.frequency.value = 2000; const tg = c.createGain(); tg.gain.value = 0; to.connect(tg); tg.connect(this.bus.engine); to.start();
    this.n = { turbo: { o: to, g: tg } };
  },
  noiseVoice(dest, type, freq, q) {
    const c = this.ctx, s = this.noiseSrc(), f = c.createBiquadFilter(), g = c.createGain(); f.type = type; f.frequency.value = freq; f.Q.value = q || 0.7; g.gain.value = 0;
    s.connect(f); f.connect(g); g.connect(dest); s.start(0, Math.random() * 1.5); return { f, g };
  },
  buildAmb() {
    const c = this.ctx, n = this.n;
    n.tyre = this.noiseVoice(this.bus.sfx, 'bandpass', 1500, 3.5);
    n.grav = this.noiseVoice(this.bus.sfx, 'bandpass', 700, 0.7);
    n.wind = this.noiseVoice(this.bus.amb, 'lowpass', 800, 0.5);
    n.rain = this.noiseVoice(this.bus.amb, 'highpass', 3200, 0.5);
    n.spray = this.noiseVoice(this.bus.sfx, 'bandpass', 2400, 0.7);
    n.wetT = this.noiseVoice(this.bus.sfx, 'bandpass', 4200, 1.6);
    n.splash = this.noiseVoice(this.bus.sfx, 'lowpass', 900, 0.6);
    n.crowd = this.noiseVoice(this.bus.amb, 'bandpass', 550, 0.6);
    n.radiobed = this.noiseVoice(this.bus.radio, 'bandpass', 1900, 1.1);
    // Curb-Rumpeln: tiefer Ton, mit 17-Hz-Pulsen moduliert
    const ko = c.createOscillator(); ko.type = 'square'; ko.frequency.value = 38; const am = c.createGain(); am.gain.value = 0.5;
    const lfo = c.createOscillator(); lfo.frequency.value = 17; const ld = c.createGain(); ld.gain.value = 0.5; lfo.connect(ld); ld.connect(am.gain);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220; const kg = c.createGain(); kg.gain.value = 0;
    ko.connect(am); am.connect(lp); lp.connect(kg); kg.connect(this.bus.sfx); ko.start(); lfo.start(); n.kerb = { o: ko, g: kg, lfo };
  },
  rpmOf(c) { const fr = clamp(c.speed / c.vmax, 0, 1), within = clamp((fr * 8) % 1, 0, 1); return c.speed < 8 ? 0.15 + 0.5 * c.pt : 0.42 + 0.58 * within; },
  update(p, cars, dt) {
    if (!this.ctx || !p) return;
    this.running = true;
    const c = this.ctx, t = c.currentTime, n = this.n, run = flow === 'run' || flow === 'countdown' || flow === 'finish';
    const camF = [1, 0.85, 1.15, 1.1][camIdx] || 1, sf = clamp(p.speed / p.vmax, 0, 1);
    // Drehzahl + Schaltvorgänge
    const g = Math.min(8, Math.floor(sf * 8) + 1);
    const tgt = p.speed < 8 ? 0.15 + 0.5 * p.pt : this.rpmOf(p);
    if (p.speed >= 8 && g !== this.gear) {
      if (g > this.gear) { this.rpmOff -= 0.3; this.shiftT = 0.13; } else { this.rpmOff += 0.25; this.shiftT = 0.05; if (p.pt < 0.3) this.sfx('pop'); }
      this.gear = g;
    } else if (p.speed < 8) this.gear = 1;
    this.rpmOff *= Math.exp(-dt * 9); this.shiftT -= dt;
    this.rpm += (clamp(tgt + this.rpmOff, 0.1, 1.05) - this.rpm) * (1 - Math.exp(-dt * 22));
    const f0 = 80 + this.rpm * 430;
    this.setTimbre(this.eng, (p.cc && p.cc.snd) || p.team.id);
    this.setF0(this.eng, f0, t, 0.025);
    this.eng.f.frequency.setTargetAtTime((450 + this.rpm * 1500 + p.pt * 900 + (camIdx === 3 ? 300 : 0)) * this.eng.bm, t, 0.05);
    const eg = run ? (0.05 + 0.12 * p.pt + 0.05 * this.rpm) * camF * (this.shiftT > 0 ? 0.4 : 1) : 0;
    this.eng.g.gain.setTargetAtTime(eg, t, 0.04);
    // Turbo und Schubumkehr
    n.turbo.o.frequency.setTargetAtTime(1500 + this.rpm * 3800, t, 0.05);
    n.turbo.g.gain.setTargetAtTime(run ? 0.003 + 0.011 * p.pt * this.rpm : 0, t, 0.06);
    if (this.thrPrev > 0.7 && p.pt < 0.3 && p.speed > 150) this.sfx('blow');
    this.thrPrev = p.pt;
    if (run && p.pt < 0.06 && this.rpm > 0.55 && p.speed > 120 && Math.random() < dt * 14) this.sfx('pop');
    // Reifen, Wind, Curb, Kies, Regen
    const slipV = (!run || p.speed < 60 || p.surf === 'grass' || p.surf === 'gravel') ? 0 : Math.max(clamp((p.slip - 0.78) * 4.5, 0, 1), p.lock, clamp(p.ws, 0, 1) * 0.8);
    n.tyre.g.gain.setTargetAtTime(slipV * 0.2 * (1 - 0.3 * WX.wet), t, 0.05); n.tyre.f.frequency.setTargetAtTime(1000 + p.speed * 1.3 + p.lock * 600, t, 0.08);
    const wf = run ? sf * sf : 0, wc = camIdx === 1 ? 1.3 : camIdx >= 2 ? 1.5 : 1;
    n.wind.g.gain.setTargetAtTime(wf * 0.26 * wc, t, 0.1); n.wind.f.frequency.setTargetAtTime(500 + wf * 1500, t, 0.1);
    n.kerb.g.gain.setTargetAtTime(run && p.surf === 'kerb' && p.speed > 40 ? 0.22 * clamp(p.speed / 400, 0.2, 1) : 0, t, 0.03); n.kerb.o.frequency.setTargetAtTime(30 + p.speed * 0.1, t, 0.05); n.kerb.lfo.frequency.setTargetAtTime(8 + p.speed * 0.025, t, 0.05);
    const gg = run && (p.surf === 'grass' || p.surf === 'gravel') && p.speed > 25 ? clamp(p.speed / 300, 0, 1) * (p.surf === 'gravel' ? 0.34 : 0.18) * (0.6 + 0.4 * Math.random()) : 0;
    n.grav.g.gain.setTargetAtTime(gg, t, 0.04);
    n.rain.g.gain.setTargetAtTime(run ? (WX.rain * 0.16 + WX.wet * sf * 0.12) * (camIdx === 1 ? 1.4 : 1) : 0, t, 0.3);
    // Regen: Tropfen auf Helm und Cockpit, aufgewirbeltes Wasser, nasse Reifen, Pfützen
    const wetK = run ? WX.wet : 0;
    n.spray.g.gain.setTargetAtTime(wetK > 0.12 ? clamp(wetK, 0, 1) * clamp(p.speed / p.vmax, 0, 1) * 0.3 * (camIdx === 1 ? 0.8 : 1.1) : 0, t, 0.15); n.spray.f.frequency.setTargetAtTime(1800 + sf * 2200, t, 0.2);
    n.wetT.g.gain.setTargetAtTime(wetK > 0.12 && p.speed > 40 ? clamp(wetK, 0, 1) * 0.1 * (0.5 + sf) : 0, t, 0.15);
    n.splash.g.gain.setTargetAtTime(run && p.inPud && p.speed > 60 ? 0.3 : 0, t, 0.08);
    if (run && WX.rain > 0.08 && camIdx >= 1 && Math.random() < dt * (10 + WX.rain * 70)) this.burst(this.bus.amb, 'bandpass', 2800 + Math.random() * 3500, 6, 0.001, 0.002, 0.035, (0.04 + WX.rain * 0.08) * (camIdx === 1 ? 1.5 : 0.9));
    // Publikum (laut an der Start-/Zielgeraden)
    const rs = relS(trk, p.idx), prox = clamp(1 - Math.abs(rs) / 900, 0, 1);
    n.crowd.g.gain.setTargetAtTime(run && session.type === 'race' ? 0.02 + 0.06 * prox + (RC.mode === 'green' ? 0 : 0.01) : 0, t, 0.4);
    // Gegner: bis zu drei Motoren räumlich (Lautstärke nach Abstand, Stereo, Doppler)
    const near = [];
    if (run && cars) for (const o of cars) { if (o === p || o.dnf || o.out) continue; const dx = o.x - p.x, dy = o.y - p.y, d = Math.hypot(dx, dy); if (d < 1100) near.push({ o, d, dx, dy }); }
    near.sort((a, b) => a.d - b.d);
    const pf = [Math.cos(p.a), Math.sin(p.a)];
    for (let i = 0; i < 3; i++) {
      const v = this.opp[i], e = near[i];
      if (!e) { v.g.gain.setTargetAtTime(0, t, 0.1); continue; }
      const o = e.o, d = Math.max(20, e.d), ux = e.dx / d, uy = e.dy / d;
      const vr = (o.vx - p.vx) * ux + (o.vy - p.vy) * uy, dop = 2744 / (2744 + vr);
      const rpm = this.rpmOf(o), fo = (80 + rpm * 430) * dop;
      this.setTimbre(v, (o.cc && o.cc.snd) || o.team.id); this.setF0(v, fo, t, 0.05);
      v.f.frequency.setTargetAtTime((500 + (1 - d / 1100) * 1500 + rpm * 800) * v.bm, t, 0.08);
      const gv = Math.pow(clamp(1 - d / 1100, 0, 1), 1.7) * (0.22 + 0.78 * o.pt) * (o.pit ? 0.5 : 1) * 0.5;
      v.g.gain.setTargetAtTime(gv, t, 0.07);
      if (v.pan) v.pan.pan.setTargetAtTime(clamp((-pf[1] * e.dx + pf[0] * e.dy) / 260, -1, 1), t, 0.06);
    }
    // Musik: Kampf / Safety Car
    this.musicLevel();
  },

  // ---- Effekte -------------------------------------------------------------------------------------------
  env(g, t, a, hold, r, peak) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a); g.gain.setValueAtTime(Math.max(0.0002, peak), t + a + hold); g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + r); },
  burst(dest, type, freq, q, a, hold, r, peak, delay) {
    const c = this.ctx, t = c.currentTime + (delay || 0), s = this.noiseSrc(false), f = c.createBiquadFilter(), g = c.createGain();
    f.type = type; f.frequency.value = freq; f.Q.value = q || 0.8; s.connect(f); f.connect(g); g.connect(dest); this.env(g, t, a, hold, r, peak); s.start(t, Math.random() * 1.2); s.stop(t + a + hold + r + 0.05);
  },
  tone(dest, type, f1, f2, dur, peak, delay) {
    const c = this.ctx, t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(1, f2), t + dur);
    o.connect(g); g.connect(dest); this.env(g, t, 0.005, 0, dur, peak); o.start(t); o.stop(t + dur + 0.05);
  },
  sfx(name) {
    if (!this.ctx || this.muted) return; const S = this.bus.sfx, A = this.bus.amb, E = this.bus.engine;
    try {
      switch (name) {
        case 'pop': this.burst(E, 'highpass', 1800, 0.8, 0.002, 0.012, 0.05, 0.5); break;
        case 'blow': this.burst(E, 'bandpass', 2600, 1.2, 0.01, 0.05, 0.3, 0.28); break;
        case 'jack': this.tone(S, 'sine', 140, 50, 0.2, 0.5); this.burst(S, 'bandpass', 900, 1, 0.005, 0.03, 0.18, 0.4); break;
        case 'gun': for (let i = 0; i < 9; i++) this.burst(S, 'bandpass', 1800, 4, 0.002, 0.012, 0.012, 0.3, i * 0.03); this.tone(S, 'sawtooth', 300, 220, 0.3, 0.18); break;
        case 'lightsout': this.burst(A, 'lowpass', 600, 0.8, 0.5, 0.2, 1.4, 0.55); this.tone(S, 'sine', 70, 40, 0.9, 0.4); break;
        case 'alert': this.tone(S, 'square', 880, 880, 0.14, 0.18); this.tone(S, 'square', 660, 660, 0.18, 0.18, 0.18); break;
        case 'flag': [392, 494, 587].forEach((f, i) => this.tone(S, 'sawtooth', f, f, 0.5, 0.12, i * 0.09)); break;
        case 'cheer': this.burst(A, 'bandpass', 1000, 0.5, 0.35, 1.8, 2.2, 0.55); this.burst(A, 'bandpass', 2200, 0.7, 0.45, 1.4, 1.8, 0.25); break;
        case 'cheerS': this.burst(A, 'bandpass', 1000, 0.5, 0.2, 0.5, 0.9, 0.22); break;
      }
    } catch (e) { /* kein Ton */ }
  },
  ui(name) {
    if (!this.ctx || this.muted) return; const S = this.bus.sfx;
    try {
      if (name === 'tick') this.tone(S, 'sine', 1500, 900, 0.05, 0.12);
      else if (name === 'confirm') { this.tone(S, 'triangle', 660, 660, 0.09, 0.16); this.tone(S, 'triangle', 990, 990, 0.14, 0.14, 0.08); }
      else if (name === 'whoosh') { const c = this.ctx, t = c.currentTime, s = this.noiseSrc(false), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(2600, t + 0.35); s.connect(f); f.connect(g); g.connect(S); this.env(g, t, 0.1, 0.05, 0.28, 0.28); s.start(t); s.stop(t + 0.5); }
    } catch (e) { /* kein Ton */ }
  },
  beep(freq, dur) { if (!this.ctx || this.muted) return; try { this.tone(this.bus.sfx, 'sine', freq, freq, dur, 0.2); } catch (e) { /* kein Ton */ } },
  crash(car, k) {
    if (!this.ctx || this.muted || !player) return;
    try {
      const c = this.ctx, d = car === player ? 0 : Math.hypot(car.x - player.x, car.y - player.y); if (d > 1400) return;
      const g = clamp(1 - d / 1400, 0, 1) * clamp(k, 0.2, 1.4);
      const dest = c.createGain(); dest.gain.value = g; let out = dest;
      if (c.createStereoPanner) { const pn = c.createStereoPanner(), pf = [Math.cos(player.a), Math.sin(player.a)]; pn.pan.value = clamp((-pf[1] * (car.x - player.x) + pf[0] * (car.y - player.y)) / 300, -1, 1); dest.connect(pn); out = pn; }
      out.connect(this.bus.sfx);
      this.tone(dest, 'sine', 150, 40, 0.3, 0.9); this.burst(dest, 'lowpass', 1400, 0.7, 0.003, 0.05, 0.4, 0.8); this.burst(dest, 'bandpass', 2800, 2, 0.002, 0.02, 0.25, 0.5, 0.03);
    } catch (e) { /* kein Ton */ }
  },
  // Teamfunk: Rauschen + Klicken
  radio(on) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime, rb = this.n.radiobed;
      rb.g.gain.setTargetAtTime(on ? 0.05 : 0, t, 0.03);
      this.burst(this.bus.radio, 'bandpass', on ? 1800 : 1500, 0.9, 0.003, on ? 0.12 : 0.04, on ? 0.12 : 0.09, on ? 0.4 : 0.28);
      this.tone(this.bus.radio, 'sine', on ? 1200 : 800, on ? 1200 : 800, 0.05, 0.08, on ? 0.2 : 0);
    } catch (e) { /* kein Ton */ }
  },
  squelch() { this.radio(true); },

  // ---- Musik ----------------------------------------------------------------------------------------------
  mood(name) { if (!MOODS[name]) return; this.moodName = name; this.musicLevel(); },
  effMood() { let m = this.moodName; if (m === 'race' && this.battle && typeof RC !== 'undefined' && RC.mode === 'green') m = 'battle'; return MOODS[m]; },
  musicLevel(now) {
    if (!this.ctx || !this.L.pad) return;
    const m = this.effMood(), t = this.ctx.currentTime, tc = now ? 0.001 : 0.9;
    const base = m.bus === 'menu' ? this.vol.menu : this.vol.race;
    this.bus.music.gain.setTargetAtTime(base * m.level * 0.9, t, tc);
    for (const k in this.L) this.L[k].gain.setTargetAtTime(m.lvl[k], t, tc);
  },
  buildMusic() {
    const c = this.ctx; for (const k of ['pad', 'bass', 'drums', 'arp', 'str', 'brass']) { const g = c.createGain(); g.gain.value = 0; g.connect(this.bus.music); this.L[k] = g; }
  },
  tick() {
    const c = this.ctx; if (!c || c.state !== 'running') return;
    if (this.nextT < c.currentTime - 0.4) this.nextT = c.currentTime + 0.05;
    const m = this.effMood();
    while (this.nextT < c.currentTime + 0.16) { this.musStep(this.step, this.nextT, m); this.nextT += 60 / m.bpm / 4; this.step++; }
  },
  nt(dest, type, f, t, dur, peak, lp, att) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; let n = o;
    if (lp) { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; o.connect(fl); n = fl; }
    n.connect(g); g.connect(dest); const a = att || 0.005;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.start(t); o.stop(t + dur + 0.05); return o;
  },
  nz(dest, type, freq, q, t, dur, peak) {
    const c = this.ctx, s = this.noiseSrc(false), f = c.createBiquadFilter(), g = c.createGain(); f.type = type; f.frequency.value = freq; f.Q.value = q; s.connect(f); f.connect(g); g.connect(dest);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  },
  musStep(s, t, m) {
    const L = this.L, st = s % 16, bar = Math.floor(s / 16) % 4, P = m.major ? PROG_MAJ : PROG_MIN, ch = P.ch[bar], root = P.root[bar];
    const spb = 60 / m.bpm / 4, bl = spb * 16, lv = m.lvl, dr = this.L.drums;
    // Schlagzeug
    if (lv.drums > 0.03) {
      if (m.major) { if (st === 0 || st === 8) { this.tone(dr, 'sine', 110, 55, 0.5, 0.7); this.nz(dr, 'lowpass', 300, 0.7, t, 0.3, 0.4); } if (st === 12 && bar % 2 === 1) this.nz(dr, 'bandpass', 1800, 1, t, 0.1, 0.25); }
      else {
        if (st % 4 === 0) { const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.frequency.setValueAtTime(155, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2); o.connect(g); g.connect(dr); o.start(t); o.stop(t + 0.25); }
        if (st === 4 || st === 12) { this.nz(dr, 'bandpass', 1700, 0.8, t, 0.14, 0.5); this.nz(dr, 'bandpass', 3000, 0.8, t + 0.012, 0.1, 0.3); }
        if (st % 2 === 1) this.nz(dr, 'highpass', 7000, 0.7, t, 0.045, 0.22);
        else if (m.bpm > 120 && st % 2 === 0) this.nz(dr, 'highpass', 8500, 0.7, t, 0.025, 0.1);
      }
    }
    // Bass
    if (lv.bass > 0.03 && BASS_PAT[st] >= 0) this.nt(L.bass, 'sawtooth', mtof(root + BASS_PAT[st]), t, spb * 1.7, 0.5, 520 + (m.bpm > 120 ? 400 : 0));
    // Arpeggio
    if (lv.arp > 0.03 && (st % 2 === 0 || m.bpm > 120)) { const i = ARP_PAT[st] % 3, oct = ARP_PAT[st] === 3 ? 24 : 12; this.nt(L.arp, 'square', mtof(ch[i] + oct), t, spb * 1.4, 0.16, 2600); }
    // Pad, Streicher und Blech zum Taktbeginn
    if (st === 0) {
      if (lv.pad > 0.03) ch.forEach(n => { this.nt(L.pad, 'sawtooth', mtof(n), t, bl * 1.05, 0.12, 1100, bl * 0.35); this.nt(L.pad, 'sawtooth', mtof(n) * 1.006, t, bl * 1.05, 0.1, 1100, bl * 0.35); });
      if (lv.str > 0.03) ch.forEach(n => { for (const d of [0.994, 1, 1.007]) { const o = this.nt(L.str, 'sawtooth', mtof(n + 12) * d, t, bl * 1.1, 0.07, 3200, bl * 0.5); } });
      if (lv.brass > 0.03) { ch.forEach(n => this.nt(L.brass, 'sawtooth', mtof(n), t, bl * 0.6, 0.16, 1800, 0.06)); this.nt(L.brass, 'sawtooth', mtof(ch[0] + 12), t + spb * 6, bl * 0.4, 0.14, 2200, 0.05); }
    }
  },
};
