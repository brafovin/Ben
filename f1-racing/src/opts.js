// ---- Renneinstellungen, Tastenbelegung, Wetter-Takt, Strafen ---------------------------
const OPT_DEF = { aiAgg: 2, aiPace: 100, dmg: 2, fw: 1, tdmg: 1, pen: 2, lim: 1, sc: 2, vsc: 1, len: '3', wear: 2, fuel: 2, shadow: 1, fps: 0, scale: 100, crowd: 2, menu3d: 1, drs: 1 };
const OPT = Object.assign({}, OPT_DEF);
function loadOpts() { try { Object.assign(OPT, JSON.parse(store.get('opts', '{}'))); } catch (e) { /* Standardwerte */ } }
function saveOpts() { store.set('opts', JSON.stringify(OPT)); }
const DMG_K = [0, 0.6, 1], WEAR_K = [0.02, 0.55, 1], FUEL_K = [0, 0.5, 1];
const DIFF = [0.8, 0.87, 0.93, 0.975, 1.0];                 // KI-Schwierigkeit: sehr leicht .. sehr schwer
// Rennlänge: Anteil der echten Rennlänge (ca. 305 km, Monaco 260 km)
const realLaps = tdef => Math.round((tdef.id === 'monaco' ? 260 : 305) / tdef.km);
function lapsFor(len, tdef) { len = String(len); if (len[0] === 'p') return Math.max(1, Math.round(realLaps(tdef) * +len.slice(1) / 100)); return Math.max(1, +len || 3); }
const LEN_OPTS = Array.from({ length: 30 }, (_, i) => String(i + 1)).concat(['35', '40', '45', '50', '60', '70', '80', '100', 'p5', 'p10', 'p25', 'p50', 'p75', 'p100']);

// ---- Tastenbelegung (frei belegbar) -----------------------------------------------------------
const KB_DEF = {
  gas: ['KeyW', 'ArrowUp'], brake: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  pit: ['KeyB', ''], cam: ['KeyC', ''], tyreM: ['KeyQ', ''], tyreP: ['KeyE', ''], ovt: ['KeyO', 'ShiftLeft'], drs: ['KeyN', ''],
  bbm: ['KeyZ', ''], bbp: ['KeyX', ''], difm: ['KeyF', ''], difp: ['KeyG', ''], talk: ['KeyT', ''],
  replay: ['KeyV', ''], pause: ['KeyP', 'Escape'], reset: ['KeyR', ''], mute: ['KeyM', ''],
};
const KB_ORDER = ['gas', 'brake', 'left', 'right', 'pit', 'ovt', 'drs', 'bbm', 'bbp', 'difm', 'difp', 'tyreM', 'tyreP', 'talk', 'cam', 'replay', 'reset', 'pause', 'mute'];
let KB = {}, KBR = {};
function buildKBR() { KBR = { Space: 'brake' }; for (const a in KB) KB[a].forEach(k => { if (k) KBR[k] = a; }); }
function loadKB() { KB = {}; for (const a in KB_DEF) KB[a] = KB_DEF[a].slice(); try { const s = JSON.parse(store.get('kb', '{}')); for (const a in s) if (KB[a]) KB[a] = s[a]; } catch (e) { /* Standard */ } buildKBR(); }
function saveKB() { store.set('kb', JSON.stringify(KB)); buildKBR(); }
function resetKB() { KB = {}; for (const a in KB_DEF) KB[a] = KB_DEF[a].slice(); saveKB(); }
function setKey(action, slot, code) { for (const a in KB) KB[a] = KB[a].map(k => k === code ? '' : k); KB[action][slot] = code; saveKB(); }
function keyName(code) {
  if (!code) return '–';
  const m = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', ShiftLeft: 'Shift', ShiftRight: 'Shift', Escape: 'Esc', Space: '␣', Comma: ',', Period: '.', Semicolon: ';', BracketLeft: '[', BracketRight: ']' };
  if (m[code]) return m[code]; return code.replace(/^Key/, '').replace(/^Digit/, '');
}

// ---- Wetter: Regen etwa alle 3–4 Rennen, sonst trocken -----------------------------------------------
function wxResolve(mode, tdef) {
  if (mode === 'dry' || mode === 'rain') return mode;
  let ck = +store.get('rainClock', 0) + 1, th = +store.get('rainThr', 0) || 3 + Math.floor(Math.random() * 2);
  let wet = false;
  if (ck >= th && !(tdef.env === 'desert' && Math.random() < 0.65)) { wet = true; ck = 0; th = 3 + Math.floor(Math.random() * 2); }
  store.set('rainClock', ck); store.set('rainThr', th);
  if (!wet) return 'dry';
  if (mode === 'random') return ['dynamic', 'dynamic', 'rain', 'drizzle'][Math.floor(Math.random() * 4)];
  return 'dynamic';
}

// ---- Strafen -----------------------------------------------------------------------------------------------
const PEN = { log: [], strikes: 0, cd: 0, cut: 0, blueT: 0, blueWarn: 0, blue: false, dtT: 0, count: 0, hitCd: 0 };
function penReset() { Object.assign(PEN, { log: [], strikes: 0, cd: 0, cut: 0, blueT: 0, blueWarn: 0, blue: false, dtT: 0, count: 0, hitCd: 0 }); }
function penNote(txt) { PEN.log.push({ t: raceT, txt }); if (PEN.log.length > 12) PEN.log.shift(); }
function penTime(sec, reasonKey) {
  const p = player; if (!p || !OPT.pen) return;
  PEN.count++;
  if (PEN.count >= 4 && OPT.pen === 2 && !PEN.dtT) return penDrive(reasonKey);
  p.penalty += sec; p.sanction = (p.sanction || 0) + sec; p.dirty = true;
  const why = tr('pen_' + reasonKey), key = sec >= 10 ? 'r_pen_10' : 'r_pen_5';
  toast(tr('t_penalty_add', { s: sec }), 'warn', why); radioSay(key, { why }, 3); penNote('+' + sec + ' s · ' + why);
}
function penDrive(reasonKey) {
  const p = player; if (!p || p.pit) return;
  PEN.dtT = 1; p.pitReq = true; p.pitDrive = true; p.dtLap = Math.floor(Math.max(0, p.prog) / trk.L) + 3;
  const why = tr('pen_' + reasonKey);
  toast(tr('t_drivethrough'), 'warn', why); radioSay('r_pen_dt', { why }, 3); penNote(tr('t_drivethrough') + ' · ' + why);
}
function penWarn(reasonKey, n, m) {
  const why = tr('pen_' + reasonKey);
  toast(tr('t_warning'), 'warn', why + (m ? ` ${n}/${m}` : '')); radioSay('r_pen_warn', { why }, 3); penNote(tr('t_warning') + ' · ' + why + (m ? ` ${n}/${m}` : ''));
}
// Streckenbegrenzung: Abkürzen / Verlassen der Strecke mit Vorteil
function penLimits(dt) {
  const c = player, th = [14, 5, -4][OPT.lim];
  const ex = Math.abs(c.off) - trk.w / 2 - KERB;
  if (ex > th && c.speed > 90 && !c.pit) PEN.cut += dt;
  else if (PEN.cut > 0) {
    if (ex <= th - 3 || c.speed < 60) {
      if (PEN.cut > 0.3 && c.speed > 110 && PEN.cd <= 0) {
        PEN.cd = 4; PEN.strikes++;
        const lim = OPT.pen === 1 ? 4 : 2;
        if (PEN.strikes <= lim) penWarn('limits', PEN.strikes, lim + 1);
        else penTime(PEN.strikes >= lim + 3 ? 10 : 5, 'limits');
      }
      PEN.cut = 0;
    }
  }
}
// Kollision verursacht (Spieler fährt einem Auto hinten auf)
function penContact() {
  const p = player; if (PEN.hitCd > 0 || !OPT.pen || p.hitF < 55) return;
  for (const o of cars) {
    if (o === p || o.dnf || o.hitR < 55 || o.lastHitBy !== p) continue;
    const gap = o.prog - p.prog; if (gap < -10 || gap > 80) continue;
    PEN.hitCd = 6;
    if (OPT.pen === 1 && p.hitF < 110) return;
    penTime(p.hitF > 130 ? 10 : 5, 'contact'); return;
  }
}
// Blaue Flagge: überrundete Spieler müssen schnellere Autos vorbeilassen
function penBlue(dt) {
  const p = player; let lapper = null;
  for (const o of cars) { if (o === p || o.dnf) continue; const g = o.prog - trk.L - p.prog; if (o.prog - p.prog > trk.L * 0.85 && g > -130 && g < -6 && !o.pit) { lapper = o; break; } }
  PEN.blue = !!lapper && !p.pit;
  if (lapper && !p.pit && p.speed > lapper.speed - 18 && OPT.pen) {
    PEN.blueT += dt;
    if (PEN.blueT > 9) {
      PEN.blueT = 0; PEN.blueWarn++;
      if (PEN.blueWarn <= 1 || OPT.pen === 1 && PEN.blueWarn <= 2) penWarn('blue');
      else penTime(PEN.blueWarn >= 3 && OPT.pen === 2 ? 10 : 5, 'blue');
    }
  } else PEN.blueT = Math.max(0, PEN.blueT - dt * 2);
}
function penStep(dt) {
  if (!player || session.type !== 'race' || player.finished || player.dnf || !OPT.pen) return;
  PEN.cd -= dt; PEN.hitCd -= dt;
  if (RC.live) { penLimits(dt); penBlue(dt); }
  if (PEN.dtT && player.dtLap && Math.floor(Math.max(0, player.prog) / trk.L) >= player.dtLap && player.pitDrive) {
    player.pitDrive = false; player.pitReq = false; PEN.dtT = 0; player.penalty += 20; penNote('+20 s'); toast(tr('t_penalty_add', { s: 20 }), 'warn', tr('t_dt_missed'));
  }
}

// ---- Sprachen -----------------------------------------------------------------------------------------------
const LANGS = [
  { c: 'de', n: 'Deutsch', tts: 'de-DE', loc: 'de-DE' }, { c: 'en', n: 'English', tts: 'en-GB', loc: 'en-GB' },
  { c: 'fr', n: 'Français', tts: 'fr-FR', loc: 'fr-FR' }, { c: 'es', n: 'Español', tts: 'es-ES', loc: 'es-ES' },
  { c: 'it', n: 'Italiano', tts: 'it-IT', loc: 'it-IT' }, { c: 'nl', n: 'Nederlands', tts: 'nl-NL', loc: 'nl-NL' },
  { c: 'pt', n: 'Português', tts: 'pt-PT', loc: 'pt-PT' }, { c: 'br', n: 'Português (Brasil)', tts: 'pt-BR', loc: 'pt-BR' },
];
const langInfo = () => LANGS.find(l => l.c === LANG) || LANGS[1];
