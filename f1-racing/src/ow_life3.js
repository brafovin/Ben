// ===================================================================================================================
// OPEN WORLD · PADDOCK-LEBEN, Teil 3: räumlicher 3D-Sound, Durchsagen, Regenschirme, Siegerehrung (Kamerafahrt)
// ===================================================================================================================
// ---- 3D-Sound (Web Audio, nutzt den Kontext der Open World) ---------------------------------------------------------------------
const OWLA = { ctx: null, bus: null, src: {}, fwd: new THREE.Vector3(), hype: 0, noiseB: null };
function owLaNoise(c) { if (OWLA.noiseB && OWLA.noiseB.ctxId === c) return OWLA.noiseB; const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; l = (l + 0.02 * w) / 1.02; d[i] = l * 3.5; } b.ctxId = c; OWLA.noiseB = b; return b; }
function owLaInit() {
  const c = OWAud.ctx; if (!c) return false; if (OWLA.ctx === c && OWLA.bus) return true;
  OWLA.ctx = c; OWLA.src = {}; const L = owLifeS(); OWLA.bus = c.createGain(); OWLA.bus.gain.value = L.cfg.vol * 0.55; OWLA.bus.connect(OWAud.master || c.destination);
  return true;
}
function owLaSrc(name, build, pos, ref, maxD, base) {
  let s = OWLA.src[name]; if (s) return s; const c = OWLA.ctx; s = { name, pos, ref, maxD, base, g: c.createGain(), p: c.createStereoPanner ? c.createStereoPanner() : null, nodes: [], last: 0, ext: {} }; s.g.gain.value = 0;
  s.g.connect(s.p || OWLA.bus); if (s.p) s.p.connect(OWLA.bus); build(c, s, s.g); OWLA.src[name] = s; return s;
}
function owLaNoiseSrc(c, s) { const n = c.createBufferSource(); n.buffer = OWAud.noise || owLaNoise(c); n.loop = true; n.start(); if (s) s.nodes.push(n); return n; }
function owLifeKillSrc(s) { try { s.g.gain.setTargetAtTime(0, OWLA.ctx ? OWLA.ctx.currentTime : 0, 0.05); } catch (e) { /* */ } setTimeout(() => { s.nodes.forEach(n => { try { n.stop(); } catch (e) { /* */ } try { n.disconnect(); } catch (e) { /* */ } }); try { s.g.disconnect(); if (s.p) s.p.disconnect(); } catch (e) { /* */ } }, 600); }
function owLaSpace(s, wx, wz, dt, boost) {
  const L = owLifeS(), cam = OW.cam, c = OWLA.ctx; if (!cam) return; const dx = wx - cam.position.x, dz = wz - cam.position.z, d = Math.hypot(dx, dz);
  cam.getWorldDirection(OWLA.fwd); const fx = OWLA.fwd.x, fz = OWLA.fwd.z, fl = Math.hypot(fx, fz) || 1, rx = -fz / fl, rz = fx / fl;
  let v = d > s.maxD ? 0 : s.base * (boost || 1) / (1 + (d / s.ref) * (d / s.ref)); if (OW.interior) v *= 0.7; if (!L.cfg.spatial) v = 0;
  const pan = d > 1 ? owlClamp((dx * rx + dz * rz) / d, -1, 1) * (d > 6 ? 0.9 : 0.3) : 0; s.g.gain.setTargetAtTime(v, c.currentTime, 0.1); if (s.p) s.p.pan.setTargetAtTime(pan, c.currentTime, 0.1); s.d = d;
}
function owLaTick(dt) {
  const pad = OWL.pad; if (!pad || !OWAud.ctx || OWAud.ctx.state === 'closed') { return; } if (!owLaInit()) return; const c = OWLA.ctx, L = owLifeS(), P = pad.P, now = c.currentTime;
  OWLA.bus.gain.setTargetAtTime(L.cfg.spatial ? L.cfg.vol * 0.55 : 0, now, 0.2);
  // Grundrauschen / Gespräche
  const bed = owLaSrc('bed', (c, s, out) => { const n = owLaNoiseSrc(c, s), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520; n.connect(f); f.connect(out); }, null, 1, 9999, 0.05); bed.g.gain.setTargetAtTime(L.cfg.spatial && Math.abs(OW.pl.x - P.x) < 300 ? 0.05 : 0, now, 0.4);
  const chat = owLaSrc('chat', (c, s, out) => { const n = owLaNoiseSrc(c, s), f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.7; const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 3.1; lg.gain.value = 0.5; const m = c.createGain(); m.gain.value = 0.6; lfo.connect(lg); lg.connect(m.gain); lfo.start(); s.nodes.push(lfo); n.connect(f); f.connect(m); m.connect(out); }, null, 38, 160, 0.14); owLaSpace(chat, P.x, P.z + 105, dt);
  // Publikum auf der Tribüne
  const hype = OWLA.hype = Math.max(owlClamp(OWLA.hype - dt * 0.2, 0, 1), pad.runs.some(r => r.v > 30) ? 0.55 : 0.3, OWL.cine ? 1 : 0), crowd = owLaSrc('crowd', (c, s, out) => { const n = owLaNoiseSrc(c, s), f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 650; f.Q.value = 0.5; n.connect(f); f.connect(out); }, null, 120, 420, 0.22); owLaSpace(crowd, P.x, P.z + 214, dt, 0.4 + hype);
  // Generatoren
  [-110, 0, 110].forEach((x, k) => { const g = owLaSrc('gen' + k, (c, s, out) => { const o1 = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(); o1.type = 'sawtooth'; o2.type = 'square'; o1.frequency.value = 48 + k * 1.7; o2.frequency.value = 96 + k * 3; f.type = 'lowpass'; f.frequency.value = 170; o1.connect(f); o2.connect(f); f.connect(out); o1.start(); o2.start(); s.nodes.push(o1, o2); }, null, 22, 90, 0.07); owLaSpace(g, P.x + x, P.z + 128, dt); });
  // Motoren der fahrenden Autos (mit Doppler)
  pad.runs.forEach(r => {
    const e = owLaSrc('car' + r.i, (c, s, out) => { const o1 = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), sh = c.createWaveShaper(); o1.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 1600; f.Q.value = 2; o1.connect(f); o2.connect(f); f.connect(out); o1.start(); o2.start(); s.nodes.push(o1, o2); s.ext.o1 = o1; s.ext.o2 = o2; s.ext.f = f; }, null, 40, 360, 0.22);
    const rpm = 70 + Math.abs(r.v) * 4.8 + (r.state === 'stop' ? 18 : 0), vr = e.d !== undefined && e.pd !== undefined ? (e.d - e.pd) / Math.max(dt, 0.001) : 0; e.pd = e.d; const dop = owlClamp(-vr / 343, -0.25, 0.25), fr = rpm * (1 + dop);
    e.ext.o1.frequency.setTargetAtTime(fr, now, 0.06); e.ext.o2.frequency.setTargetAtTime(fr * 0.5, now, 0.06); e.ext.f.frequency.setTargetAtTime(700 + Math.abs(r.v) * 40, now, 0.1); owLaSpace(e, r.wx || (P.x + r.car.position.x), r.wz || (P.z + r.car.position.z), dt, 0.6 + Math.min(1.4, Math.abs(r.v) / 40));
    r.audio = e;
  });
  // beendete Autos ausblenden
  for (const k in OWLA.src) if (/^car/.test(k)) { const i = +k.slice(3); if (!pad.runs.some(r => r.i === i)) { const s = OWLA.src[k]; s.g.gain.setTargetAtTime(0, now, 0.1); if (!s.dead) { s.dead = now; } else if (now - s.dead > 1) { owLifeKillSrc(s); delete OWLA.src[k]; } } }
}
function owLifeSound(kind, car, r) {
  if (!OWLA.ctx || !OWL.pad) return; const c = OWLA.ctx, L = owLifeS(); if (!L.cfg.spatial) return; const wx = OWL.pad.P.x + car.position.x, wz = OWL.pad.P.z + car.position.z, cam = OW.cam; if (!cam) return;
  const d = Math.hypot(wx - cam.position.x, wz - cam.position.z); if (d > 200) return; const vol = 0.5 / (1 + (d / 22) * (d / 22));
  const burst = (dur, hp, q, t0, gain) => { const n = c.createBufferSource(); n.buffer = OWAud.noise || owLaNoise(c); const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = hp; f.Q.value = q; const g = c.createGain(); g.gain.setValueAtTime(0, c.currentTime + t0); g.gain.linearRampToValueAtTime(vol * gain, c.currentTime + t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0008, c.currentTime + t0 + dur); n.connect(f); f.connect(g); g.connect(OWLA.bus); n.start(c.currentTime + t0, Math.random()); n.stop(c.currentTime + t0 + dur + 0.05); };
  if (kind === 'gun') { for (let i = 0; i < 4; i++) burst(0.09, 2800 + i * 300, 3, i * 0.07, 1.1); }
  else if (kind === 'arrive') burst(0.7, 3200, 4, 0, 0.8);
  else if (kind === 'launch') burst(0.5, 1500, 2, 0, 0.7);
}

// ---- Lautsprecherdurchsagen ----------------------------------------------------------------------------------------------------
const OWL_PA = [
  ['Achtung, Achtung: Die Boxengasse ist für Fahrzeuge geöffnet. Bitte hinter der gelben Linie bleiben.', 'Attention please: the pit lane is open for cars. Please stay behind the yellow line.'],
  ['Der Parc Fermé ist für Unbefugte gesperrt.', 'The parc fermé is closed to unauthorised persons.'],
  ['Das Fahrerbriefing beginnt in fünf Minuten.', 'The driver briefing starts in five minutes.'],
  ['Die Pressekonferenz beginnt in Kürze im Pressezentrum.', 'The press conference starts shortly at the press centre.'],
  ['Fans werden gebeten, den Zugang zur Boxengasse freizuhalten.', 'Fans are asked to keep the pit lane access clear.'],
  ['Die Siegerehrung findet nach dem Rennen am Podium statt.', 'The podium ceremony takes place after the race at the podium.'],
];
const OWL_LANGV = { de: 'de-DE', en: 'en-GB', fr: 'fr-FR', es: 'es-ES', it: 'it-IT', nl: 'nl-NL', pt: 'pt-PT', br: 'pt-BR' };
function owLifePA(text, prox) {
  const pad = OWL.pad, L = owLifeS(); if (!pad || !L.cfg.pa) return; const d = Math.hypot(OW.pl.x - pad.P.x, OW.pl.z - (pad.P.z + 110)), vol = L.cfg.vol * owlClamp(1.15 - d / 320, 0, 1); if (vol < 0.06) return;
  owToast('📢 ' + text); try { if (window.speechSynthesis && !speechSynthesis.speaking) { const u = new SpeechSynthesisUtterance(text); u.lang = OWL_LANGV[LANG] || 'en-GB'; u.volume = vol; u.rate = 0.98; u.pitch = 0.85; speechSynthesis.speak(u); } } catch (e) { /* */ }
}
function owLifePA_tick(dt) {
  OWL.paT -= dt; if (OWL.paT > 0 || !OWL.pad) return; OWL.paT = 48 + Math.random() * 40;
  const rainy = OW.wx === 'rain' || OW.wx === 'storm'; const list = OWL_PA.slice(); if (rainy) list.push(['Wetterwarnung: Starker Regen im Anmarsch. Bitte Schirme bereithalten.', 'Weather warning: heavy rain approaching. Please have umbrellas ready.']);
  const k = rainy && Math.random() < 0.5 ? list.length - 1 : (Math.random() * (list.length - (rainy ? 1 : 0))) | 0; owLifePA(MZ(list[k][0], list[k][1]));
}

// ---- Regenschirme ----------------------------------------------------------------------------------------------------------------
const OWL_UCOL = ['#d83a3a', '#2f6fd0', '#2fb06a', '#e8a31f', '#8e44ad', '#222428'];
function owLifeUmbrellas(dt) {
  OWL.umbT -= dt; if (OWL.umbT > 0) return; OWL.umbT = 1; const L = owLifeS(), rain = L.cfg.umbrella && OW.rainAmt > 0.28; let made = 0;
  OW.npcs.forEach((n, i) => {
    if (!n.grp || /Mechanik|Mechanic|Ingenieur|Engineer|Marshal|Streckenposten|Security|Sicherheit|Pilot|Check-in/.test(n.role || '')) return;
    let u = n.umb; if (!u) { if (!rain || made >= 12 || Math.hypot(OW.pl.x - n.x, OW.pl.z - n.z) > 160) return; made++; u = n.umb = new THREE.Group(); const M = owMats();
      owMesh(new THREE.CylinderGeometry(0.015, 0.015, 0.9, 5), M.dark, 0.34, 1.35, 0.1, u, false); const cn = owMesh(new THREE.ConeGeometry(0.62, 0.3, 10), M.col(OWL_UCOL[i % OWL_UCOL.length], { side: THREE.DoubleSide }), 0.34, 1.92, 0.1, u, false); n.grp.add(u); n.umbCol = cn; }
    u.visible = rain; if (rain && n.arm) { /* */ }
  });
}

// ---- Siegerehrung (Kamerafahrt, Figuren, Konfetti, Champagner, Blitzlicht) -----------------------------------------------------
const OWL_TR = ['p1', 'p2', 'p3'];
function owLifeStandings() {
  const rows = []; const car = typeof career !== 'undefined' ? career : null, mine = car ? car.team * 2 + car.drv : -1;
  TEAMS.forEach((T, ti) => T.drivers.forEach((d, j) => { const id = ti * 2 + j; let pts = car ? (id === mine ? (typeof playerPts === 'function' ? playerPts() : 0) : (car.pts[d.id !== undefined ? d.id : id] || 0)) : 0; rows.push({ T, d, id, pts, r: T.pace * 0.6 + (d.skill || 0.8) * 0.4 + Math.random() * 0.12 }); }));
  const any = rows.some(r => r.pts > 0); rows.sort((a, b) => any ? (b.pts - a.pts || b.r - a.r) : b.r - a.r); return rows;
}
function owLifeCineStart() {
  const pad = OWL.pad; if (!pad || OWL.cine || typeof m25driver !== 'function') return; const L = owLifeS(), PX = pad.pod.x, PZ = pad.pod.z;
  const top = owLifeStandings().slice(0, 3), grp = new THREE.Group(); pad.g.add(grp); const offs = [0, -3.4, 3.4], hs = [1.2, 0.88, 0.6]; const figs = [];
  top.forEach((r, k) => { const f = m25driver({ name: r.d.first + r.d.last, team: r.T.short, suit: r.T.color, sec: r.T.accent, pose: ['cup', 'hips', 'cross'][k], beard: false }); f.position.set(PX + offs[k] * 1.4, 0.12, PZ + 22 + k * 1.2); f.rotation.y = Math.PI; grp.add(f); figs.push(f);
    const tr = new THREE.Group(); const gold = new THREE.MeshStandardMaterial({ color: k === 0 ? 0xffd24a : k === 1 ? 0xd6dae0 : 0xcd7f32, metalness: 0.9, roughness: 0.25 }); const a = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.18, 0.36, 10), gold), b = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), gold); a.position.y = 0.18; b.position.y = 0.5; tr.add(a, b); tr.visible = false; grp.add(tr); f.userData.trophy = tr; });
  // Partikel: Konfetti + Champagner
  const NC = 320, cp = new Float32Array(NC * 3), cc = new Float32Array(NC * 3), cv = []; const pal = [0xff3b3b, 0xffd60a, 0x35ff8a, 0x4cd3ff, 0xffffff, 0xff6fb5];
  for (let i = 0; i < NC; i++) { cp[i * 3] = PX + (Math.random() - 0.5) * 30; cp[i * 3 + 1] = 40; cp[i * 3 + 2] = PZ + (Math.random() - 0.5) * 18; const col = new THREE.Color(pal[i % pal.length]); cc[i * 3] = col.r; cc[i * 3 + 1] = col.g; cc[i * 3 + 2] = col.b; cv.push([Math.random() * 6, 0.8 + Math.random() * 1.4, Math.random() * 6]); }
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(cp, 3)); cg.setAttribute('color', new THREE.BufferAttribute(cc, 3)); const conf = new THREE.Points(cg, new THREE.PointsMaterial({ size: 0.34, vertexColors: true, sizeAttenuation: true })); conf.frustumCulled = false; grp.add(conf);
  const NS = 150, sp = new Float32Array(NS * 3), sv = []; for (let i = 0; i < NS; i++) { sp[i * 3 + 1] = -50; sv.push([0, 0, 0, 0]); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); const spray = new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.2, color: 0xfff3c0, transparent: true, opacity: 0.85 })); spray.frustumCulled = false; grp.add(spray);
  const flash = new THREE.PointLight(0xffffff, 0, 60, 1.6); flash.position.set(PX, 6, PZ + 14); grp.add(flash);
  const C = { t: 0, cam: 0, auto: true, camT: 0, top, figs, grp, conf, cp, cv, NC, spray, sp, sv, NS, flash, PX, PZ, offs, hs, pad, hud: OW.save.cfg.hud, pos: new THREE.Vector3(), look: new THREE.Vector3(), shown: false, flashT: 0, sprayI: 0 };
  C.pos.copy(OW.cam.position); C.look.set(PX, 2, PZ); OWL.cine = C; OW.paused = true; OW.save.cfg.hud = false; OW.target = null;
  const ui = el('div', 'ow-cine', `<div class="cn-top"><b>🏆 ${MZ('SIEGEREHRUNG', 'PODIUM CEREMONY')}</b><span id="cnInfo"></span></div><div class="cn-bar" id="cnBar">${[[-1, MZ('Auto', 'Auto')], [0, MZ('Weit', 'Wide')], [1, MZ('Podium', 'Front')], [2, MZ('Orbit', 'Orbit')], [3, MZ('Sieger', 'Winner')]].map(a => `<button class="btn" data-c="${a[0]}" type="button">${a[1]}</button>`).join('')}<button class="btn pri" id="cnEnd" type="button">✕ ${MZ('Beenden', 'Exit')}</button></div><div class="cn-res" id="cnRes" hidden></div><div class="cn-hint">${MZ('E: nächste Kamera · Esc: beenden', 'E: next camera · Esc: exit')}</div>`); $('#owOv').appendChild(ui); C.ui = ui;
  ui.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { const k = +b.dataset.c; if (k < 0) { C.auto = true; } else { C.auto = false; C.cam = k; } });
  ui.querySelector('#cnEnd').onclick = owLifeCineEnd; owLifePA(MZ('Meine Damen und Herren: die Siegerehrung beginnt.', 'Ladies and gentlemen: the podium ceremony is about to begin.'));
}
function owLifeCineNext() { const C = OWL.cine; if (!C) return; C.auto = false; C.cam = (C.cam + 1) % 4; }
function owLifeCineEnd() {
  const C = OWL.cine; if (!C) return; const L = owLifeS(); OWL.cine = null; try { C.pad.g.remove(C.grp); C.ui.remove(); } catch (e) { /* */ } OW.save.cfg.hud = C.hud; OW.paused = OW.modals.length > 0; L.pod++; owLifeMission('podium'); owGain(400, 'siegerehrung', 40); owToast('🏆 ' + MZ('Siegerehrung angesehen (+400 🪙)', 'Ceremony watched (+400 🪙)')); try { speechSynthesis.cancel(); } catch (e) { /* */ }
}
function owLifeCineFrame(dt) {
  const C = OWL.cine, cam = OW.cam; if (!C) return; C.t += dt; const t = C.t, PX = C.PX, PZ = C.PZ;
  // Ablauf: 0–5 s Einlauf, 5–7 Podest hoch, 7–9 Pokal, ab 9 Feier
  C.figs.forEach((f, k) => {
    const tx = PX + C.offs[k], tz = PZ - 3 + 0.2, walkT = 5.2 + k * 0.5; const sx = PX + C.offs[k] * 1.4, sz = PZ + 22 + k * 1.2;
    if (t < walkT) { const q = t / walkT; f.position.x = sx + (tx - sx) * q; f.position.z = sz + (tz + 3.4 - sz) * q; f.position.y = 0.12 + Math.abs(Math.sin(t * 7 + k)) * 0.04; f.rotation.y = Math.atan2(tx - sx, tz + 3.4 - sz); }
    else if (t < walkT + 1.3) { const q = (t - walkT) / 1.3; f.position.x = tx; f.position.z = tz + 3.4 - 3.4 * q; f.position.y = 0.12 + C.hs[k] * q; f.rotation.y = Math.PI * (1 - q); }
    else { f.position.set(tx, 0.12 + C.hs[k], tz); f.rotation.y = 0; f.position.y += (t > 9 ? Math.abs(Math.sin(t * 5 + k * 1.3)) * 0.09 : 0); }
    if (f.userData.trophy) { const tr = f.userData.trophy; tr.visible = t > 7.5; tr.position.set(f.position.x + 0.28, f.position.y + (t > 9 ? 2.15 + Math.sin(t * 4 + k) * 0.08 : 1.4), f.position.z + 0.2); }
  });
  // Konfetti + Champagner ab 9 s
  const a = C.cp; for (let i = 0; i < C.NC; i++) { const v = C.cv[i]; if (t > 9 && t < 34) { if (a[i * 3 + 1] < 0.2) { if (t < 26) { a[i * 3] = PX + (Math.random() - 0.5) * 30; a[i * 3 + 1] = 14 + Math.random() * 10; a[i * 3 + 2] = PZ + (Math.random() - 0.5) * 18; } } else { a[i * 3 + 1] -= v[1] * 4 * dt; a[i * 3] += Math.sin(t * 2 + v[0]) * 1.2 * dt; a[i * 3 + 2] += Math.cos(t * 1.6 + v[2]) * 1.0 * dt; } } else if (t <= 9) a[i * 3 + 1] = 40; }
  C.conf.geometry.attributes.position.needsUpdate = true;
  if (t > 9.5 && t < 22) { for (let b = 0; b < 3; b++) for (let k = 0; k < 2; k++) { const i = (C.sprayI++) % C.NS, f = C.figs[b]; if (!f) continue; C.sp[i * 3] = f.position.x + 0.3; C.sp[i * 3 + 1] = f.position.y + 1.9; C.sp[i * 3 + 2] = f.position.z + 0.3; C.sv[i] = [(Math.random() - 0.5) * 3, 6 + Math.random() * 3, 1.5 + Math.random() * 3.5, 1]; } }
  for (let i = 0; i < C.NS; i++) { const v = C.sv[i]; if (!v[3]) continue; C.sp[i * 3] += v[0] * dt; C.sp[i * 3 + 1] += v[1] * dt; C.sp[i * 3 + 2] += v[2] * dt; v[1] -= 9.5 * dt; if (C.sp[i * 3 + 1] < 0.2) { v[3] = 0; C.sp[i * 3 + 1] = -50; } }
  C.spray.geometry.attributes.position.needsUpdate = true;
  // Blitzlicht
  C.flashT -= dt; if (C.flashT <= 0 && t > 3) { C.flashT = 0.12 + Math.random() * 0.35; C.flash.intensity = 9; C.flash.position.set(PX + (Math.random() - 0.5) * 18, 3 + Math.random() * 3, PZ + 10 + Math.random() * 12); } else C.flash.intensity *= Math.exp(-dt * 14);
  // Kamera
  if (C.auto) { C.camT += dt; if (C.camT > 5) { C.camT = 0; C.cam = (C.cam + 1) % 4; } }
  const k = C.cam; let px, py, pz, lx, ly, lz; const wy = C.figs[0] ? C.figs[0].position.y : 1.3;
  if (k === 0) { px = PX + Math.sin(t * 0.12) * 9; py = 7; pz = PZ + 30; lx = PX; ly = 2.4; lz = PZ - 3; }
  else if (k === 1) { px = PX; py = 1.4; pz = PZ + 9; lx = PX; ly = 2.3; lz = PZ - 3; }
  else if (k === 2) { const an = t * 0.28; px = PX + Math.sin(an) * 13; py = 3.4; pz = PZ - 3 + Math.cos(an) * 13; lx = PX; ly = 2.4; lz = PZ - 3; }
  else { px = PX + 1.9; py = wy + 1.6; pz = PZ + 3.4; lx = PX; ly = wy + 1.55; lz = PZ - 3; }
  const kk = Math.min(1, dt * 2.6); C.pos.x += (px - C.pos.x) * kk; C.pos.y += (py - C.pos.y) * kk; C.pos.z += (pz - C.pos.z) * kk; C.look.x += (lx - C.look.x) * kk; C.look.y += (ly - C.look.y) * kk; C.look.z += (lz - C.look.z) * kk;
  cam.position.set(C.pos.x + pad_ox(C), C.pos.y + (C.pad.g.position.y || 0), C.pos.z + pad_oz(C)); cam.lookAt(C.look.x + pad_ox(C), C.look.y + (C.pad.g.position.y || 0), C.look.z + pad_oz(C)); if (Math.abs(cam.fov - 55) > 0.1) { cam.fov = 55; cam.updateProjectionMatrix(); }
  // UI
  const info = $('#cnInfo'); if (info) info.textContent = t < 5 ? MZ('Die Fahrer kommen zum Podium', 'The drivers walk to the podium') : t < 9 ? MZ('Pokalübergabe', 'Trophy presentation') : MZ('Siegesfeier', 'Celebration');
  if (t > 12 && !C.shown) { C.shown = true; const res = $('#cnRes'); res.hidden = false; res.innerHTML = `<h4>${MZ('Ergebnis', 'Result')}</h4>${C.top.map((r, i) => `<div class="cn-row" style="border-color:${r.T.color}"><b>${i + 1}</b><span>${r.d.first} ${r.d.last} <small>${r.d.nat || ''}</small></span><em>${r.T.short}</em></div>`).join('')}`; }
  OWLA.hype = 1;
}
const pad_ox = C => C.pad.P.x, pad_oz = C => C.pad.P.z;

// ---- Anbindung an bestehende Funktionen ------------------------------------------------------------------------------------------
const owLifeCamOrig = owCamera; owCamera = function (dt) { if (OWL.cine) { owLifeCineFrame(dt); return; } owLifeCamOrig(dt); };
const owLifeInteractOrig = owInteract; owInteract = function () { if (OWL.cine) { owLifeCineNext(); return; } owLifeInteractOrig(); };
const owLifePauseOrig = owPause; owPause = function () { if (OWL.cine) { owLifeCineEnd(); return; } owLifePauseOrig(); };
const owLifeWorldAnimOrig = owWorldAnim; owWorldAnim = function (dt) { owLifeWorldAnimOrig(dt); try { owLifeTick(dt); } catch (e) { if (!OWL.err) { console.warn('OWL tick', e); OWL.err = 1; } } };
{ const st = OWAud.stop; OWAud.stop = function () { OWLA.ctx = null; OWLA.bus = null; OWLA.src = {}; OWL.pad = null; return st.apply(this, arguments); }; }
