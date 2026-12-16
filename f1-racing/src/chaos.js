// ============================================================================================================
// CHAOS RACING – Arcade-Kart-Rennen (eigener WebGL-Renderer, eigener Spielstand `chaos`)
// Alles in einer IIFE, damit keine globalen Namen kollidieren. Registrierung am Ende (verzögert,
// weil modes.js erst nach dieser Datei geladen wird).
// ============================================================================================================
(function () {
'use strict';
const CZ = (de, en) => LANG === 'de' ? de : en;
const TAU = Math.PI * 2, STEP = 1 / 120, LAPS = 3, NC = 8;
const rnd = (a, b) => a + Math.random() * (b - a);
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const wrapA = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
const mulberry = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const fmtT = t => { if (t == null || !isFinite(t)) return '–:––.–––'; const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(3); };
const coin = n => Math.round(n).toLocaleString(CZ('de-DE', 'en-US')) + ' €';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---- Katalog: Karts, Farben, Reifen, Felgen, Licht, Spoiler, Flammen, Fahrer ---------------------------------------
const KARTS = [
  { id: 'k0', n: ['Flitzer', 'Sprinter'], p: 0, acc: 26, vmax: 60, turn: 1.0, w: 1.0, d: ['Ausgewogener Allrounder.', 'Balanced all-rounder.'] },
  { id: 'k1', n: ['Käfer', 'Beetle'], p: 40000, acc: 33, vmax: 56, turn: 1.2, w: 0.9, d: ['Wendig und spurtstark, etwas langsamer oben.', 'Nimble and punchy, a bit slower on top.'] },
  { id: 'k2', n: ['Brummer', 'Bruiser'], p: 80000, acc: 20, vmax: 64, turn: 0.85, w: 1.35, d: ['Schwer, schiebt andere weg, träge im Antritt.', 'Heavy, pushes others, slow to launch.'] },
  { id: 'k3', n: ['Pfeil', 'Dart'], p: 150000, acc: 18, vmax: 67, turn: 0.82, w: 0.9, d: ['Höchste Endgeschwindigkeit, schwer zu lenken.', 'Highest top speed, tricky to steer.'] },
  { id: 'k4', n: ['Buggy', 'Buggy'], p: 250000, acc: 25, vmax: 58, turn: 1.0, w: 1.1, off: 0.78, d: ['Kaum Tempoverlust im Gelände.', 'Barely slows down off-road.'] },
  { id: 'k5', n: ['Rakete', 'Rocket'], p: 400000, acc: 29, vmax: 63, turn: 0.9, w: 1.0, d: ['Starker Antritt und hohes Tempo, nervös in Kurven.', 'Strong launch and speed, twitchy in corners.'] },
];
const COLS = [
  { id: 'red', n: ['Rennrot', 'Racing Red'], p: 0, hex: 0xe5322d }, { id: 'blue', n: ['Himmelblau', 'Sky Blue'], p: 0, hex: 0x2d7be5 }, { id: 'yellow', n: ['Sonnengelb', 'Sun Yellow'], p: 0, hex: 0xf5c518 },
  { id: 'green', n: ['Giftgrün', 'Toxic Green'], p: 5000, hex: 0x3fbf4a }, { id: 'orange', n: ['Kürbis', 'Pumpkin'], p: 5000, hex: 0xff8a1f },
  { id: 'pink', n: ['Bubblegum', 'Bubblegum'], p: 8000, hex: 0xff5fb0 }, { id: 'turq', n: ['Lagune', 'Lagoon'], p: 8000, hex: 0x19cfc4 },
  { id: 'black', n: ['Mattschwarz', 'Matte Black'], p: 12000, hex: 0x2a2c34 },
  { id: 'chrome', n: ['Chrom', 'Chrome'], p: 25000, hex: 0xd2d9e4, mode: 'metal' }, { id: 'gold', n: ['Gold-Metallic', 'Gold Metallic'], p: 40000, hex: 0xe0a82e, mode: 'metal' },
  { id: 'rainbow', n: ['Regenbogen', 'Rainbow'], p: 60000, hex: 0xff0000, mode: 'rainbow' },
  { id: 'x_gold', n: ['Goldrausch', 'Gold Rush'], p: 0, hex: 0xffd23f, mode: 'metal', ex: 'allcoins' },
  { id: 'x_ghost', n: ['Geisterweiß', 'Ghost White'], p: 0, hex: 0xf4f7ff, mode: 'metal', ex: 'cleanwin' },
  { id: 'x_nebula', n: ['Nebula', 'Nebula'], p: 0, hex: 0x7a3cff, mode: 'metal', ex: 'alltracks' },
];
const TYRES = [
  { id: 'std', n: ['Standard', 'Standard'], p: 0, tire: 0x1b1b1f, ring: 0 }, { id: 'off', n: ['Geländereifen', 'Off-road'], p: 10000, tire: 0x2d2418, ring: 0, off: 0.2, big: 1.1 },
  { id: 'white', n: ['Weißwand', 'Whitewall'], p: 18000, tire: 0x1b1b1f, ring: 0xf2f2f2, grip: 0.12 }, { id: 'sport', n: ['Sportreifen', 'Sport'], p: 30000, tire: 0x17171b, ring: 0xe5322d, turn: 0.06 },
  { id: 'gold', n: ['Gold-Reifen', 'Gold'], p: 120000, tire: 0x1b1b1f, ring: 0xffc830, acc: 0.07 },
];
const RIMS = [
  { id: 'std', n: ['Standard', 'Standard'], p: 0 }, { id: 'spoke', n: ['Speiche', 'Spoke'], p: 12000 }, { id: 'star', n: ['Stern', 'Star'], p: 22000 },
  { id: 'disc', n: ['Scheibe', 'Disc'], p: 35000 }, { id: 'neon', n: ['Neon-Felge', 'Neon Rim'], p: 60000 },
];
const GLOWS = [
  { id: 'none', n: ['Kein Licht', 'None'], p: 0 }, { id: 'cyan', n: ['Cyan', 'Cyan'], p: 20000, hex: 0x19e6ff }, { id: 'magenta', n: ['Magenta', 'Magenta'], p: 20000, hex: 0xff2bd6 },
  { id: 'lime', n: ['Limette', 'Lime'], p: 25000, hex: 0x8dff2b }, { id: 'rainbow', n: ['Regenbogen', 'Rainbow'], p: 80000, hex: 0xffffff, rb: 1 },
];
const SPOILS = [{ id: 'none', n: ['Kein Spoiler', 'None'], p: 0 }, { id: 'small', n: ['Heckflügel', 'Rear Wing'], p: 15000 }, { id: 'tall', n: ['Hochflügel', 'Tall Wing'], p: 35000 }, { id: 'dual', n: ['Doppelflügel', 'Dual Wing'], p: 65000 }];
const FLAMES = [{ id: 'none', n: ['Keine', 'None'], p: 0 }, { id: 'orange', n: ['Orange', 'Orange'], p: 18000, hex: 0xff8a1f, hex2: 0xffe27a }, { id: 'blue', n: ['Blau', 'Blue'], p: 40000, hex: 0x2d8bff, hex2: 0xa8f0ff }, { id: 'violet', n: ['Violett', 'Violet'], p: 70000, hex: 0xb23cff, hex2: 0xffa0ff }];
const SKINS = [
  { id: 'rookie', n: ['Rookie', 'Rookie'], p: 0, helm: 0xf2f2f2, suit: 0xe5322d, pat: 'stripe', pc: 0xe5322d },
  { id: 'checker', n: ['Schachbrett', 'Checkers'], p: 20000, helm: 0xffffff, suit: 0x222222, pat: 'checker', pc: 0x111111 },
  { id: 'bolt', n: ['Blitz', 'Lightning'], p: 35000, helm: 0xffd60a, suit: 0x1a1a22, pat: 'bolt', pc: 0x111111 },
  { id: 'pirate', n: ['Pirat', 'Pirate'], p: 60000, helm: 0x15151a, suit: 0x4a1d1d, pat: 'skull', pc: 0xffffff },
  { id: 'astro', n: ['Astronaut', 'Astronaut'], p: 90000, helm: 0xf5f7fb, suit: 0xf5f7fb, pat: 'astro', pc: 0xffc830 },
  { id: 'knight', n: ['Ritter', 'Knight'], p: 120000, helm: 0x9aa3b2, suit: 0x6b7585, pat: 'knight', pc: 0xe5322d },
  { id: 'ninja', n: ['Ninja', 'Ninja'], p: 150000, helm: 0x17171d, suit: 0x17171d, pat: 'ninja', pc: 0xe5322d },
  { id: 'robot', n: ['Roboter', 'Robot'], p: 200000, helm: 0xb9c2d0, suit: 0x3d4656, pat: 'robot', pc: 0x19e6ff },
  { id: 'king', n: ['König', 'King'], p: 250000, helm: 0xf3d9a6, suit: 0x6b2cc9, pat: 'king', pc: 0xffc830 },
];
const CATS = [
  ['kart', 'Kart', 'Kart', KARTS], ['col', 'Farbe', 'Color', COLS], ['tyre', 'Reifen', 'Tires', TYRES], ['rim', 'Felgen', 'Rims', RIMS],
  ['glow', 'Licht', 'Underglow', GLOWS], ['spoil', 'Spoiler', 'Spoiler', SPOILS], ['flame', 'Flammen', 'Flames', FLAMES], ['skin', 'Fahrer', 'Driver', SKINS],
];
const ITEMS = {
  bomb: { ic: '💣', n: ['Bombe', 'Bomb'], c: '#ff5a3c', d: ['Wird nach vorn geworfen (Bremse gehalten: nach hinten) und explodiert.', 'Thrown ahead (hold brake: behind) and explodes.'] },
  rocket: { ic: '🚀', n: ['Rakete', 'Rocket'], c: '#ff9f1c', d: ['Zielsuchend auf den Fahrer vor dir.', 'Homes in on the racer ahead.'] },
  turbo: { ic: '⚡', n: ['Turbo', 'Turbo'], c: '#ffe14d', d: ['Kräftiger Tempostoß.', 'A strong speed burst.'] },
  shield: { ic: '🛡', n: ['Schutzschild', 'Shield'], c: '#4da3ff', d: ['Blockt den nächsten Treffer.', 'Blocks the next hit.'] },
  banana: { ic: '🍌', n: ['Bananenschale', 'Banana'], c: '#ffe14d', d: ['Wird hinter dir abgelegt, wer drauftritt dreht sich.', 'Dropped behind; whoever hits it spins out.'] },
  bolt: { ic: '🌩', n: ['Blitz', 'Lightning'], c: '#c9f0ff', d: ['Verlangsamt alle anderen kurz.', 'Briefly slows everyone else.'] },
  mine: { ic: '🧨', n: ['Mine', 'Mine'], c: '#ff3c6e', d: ['Wird abgelegt und detoniert bei Berührung.', 'Placed on the track, detonates on touch.'] },
  magnet: { ic: '🧲', n: ['Magnet', 'Magnet'], c: '#ff6b6b', d: ['Zieht Münzen in der Nähe an.', 'Pulls in nearby coins.'] },
  ghost: { ic: '👻', n: ['Geist', 'Ghost'], c: '#d9d2ff', d: ['Kurz unangreifbar und durchlässig.', 'Briefly untouchable and see-through.'] },
  mystery: { ic: '🎁', n: ['Zufallsbox', 'Mystery Box'], c: '#b36bff', d: ['Wird zu einem zufälligen anderen Item.', 'Turns into a random other item.'] },
};
const ITEM_IDS = Object.keys(ITEMS);
// Item-Gewichte (Platz 1 -> Platz letzter): hinten bessere Items
const ITEM_W = { banana: [22, 4], shield: [16, 6], mine: [14, 4], bomb: [14, 8], turbo: [8, 20], magnet: [8, 8], ghost: [6, 12], mystery: [6, 10], rocket: [2, 18], bolt: [0, 14] };
const ACH = [
  { id: 'firstwin', n: ['Erster Sieg', 'First Win'], d: ['Gewinne ein Rennen.', 'Win a race.'], rw: 20000 },
  { id: 'podium', n: ['Aufs Podium', 'On the Podium'], d: ['Beende ein Rennen unter den ersten drei.', 'Finish a race in the top three.'], rw: 10000 },
  { id: 'hits10', n: ['10 Treffer', '10 Hits'], d: ['Triff Gegner insgesamt 10-mal mit Items.', 'Hit opponents with items 10 times in total.'], rw: 15000, tgt: 10, st: 'hits' },
  { id: 'allcoins', n: ['Alle Münzen', 'All Coins'], d: ['Sammle alle Münzen der Hauptstrecke in einer Runde. Schaltet die Lackierung „Goldrausch“ frei.', 'Collect every coin of the main road in one lap. Unlocks the “Gold Rush” paint.'], rw: 25000 },
  { id: 'shortcut', n: ['Abkürzung genommen', 'Shortcut Taken'], d: ['Fahre eine Abkürzung bis zum Ende.', 'Drive a shortcut all the way through.'], rw: 10000 },
  { id: 'cleanwin', n: ['Ohne Treffer gewonnen', 'Flawless Win'], d: ['Gewinne, ohne von einem Item getroffen zu werden. Schaltet „Geisterweiß“ frei.', 'Win without being hit by an item. Unlocks “Ghost White”.'], rw: 30000 },
  { id: 'jumps10', n: ['Luftakrobat', 'Air Acrobat'], d: ['Absolviere 10 Sprünge.', 'Perform 10 jumps.'], rw: 10000, tgt: 10, st: 'jumps' },
  { id: 'items25', n: ['Item-Meister', 'Item Master'], d: ['Benutze 25 Items.', 'Use 25 items.'], rw: 12000, tgt: 25, st: 'items' },
  { id: 'wins5', n: ['Serienmeister', 'Serial Winner'], d: ['Gewinne 5 Rennen.', 'Win 5 races.'], rw: 50000, tgt: 5, st: 'wins' },
  { id: 'alltracks', n: ['Weltenbummler', 'Globetrotter'], d: ['Beende alle 6 Strecken. Schaltet „Nebula“ frei.', 'Finish all 6 tracks. Unlocks “Nebula”.'], rw: 40000 },
];

// ---- Spielstand ----------------------------------------------------------------------------------------------------
const SV_DEF = () => ({
  own: { kart: { k0: 1 }, col: { red: 1, blue: 1, yellow: 1 }, tyre: { std: 1 }, rim: { std: 1 }, glow: { none: 1 }, spoil: { none: 1 }, flame: { none: 1 }, skin: { rookie: 1 } },
  eq: { kart: 'k0', col: 'red', tyre: 'std', rim: 'std', glow: 'none', spoil: 'none', flame: 'none', skin: 'rookie' },
  best: {}, st: { races: 0, wins: 0, pods: 0, hits: 0, items: 0, jumps: 0, coins: 0, tracks: {} }, ach: {}, diff: 1, track: 0, cam: 0,
});
let SV = SV_DEF();
function svLoad() {
  const d = SV_DEF(); let o = null; try { o = JSON.parse(store.get('chaos', 'null')); } catch (e) { o = null; }
  if (o && typeof o === 'object') {
    for (const k of Object.keys(d.own)) Object.assign(d.own[k], (o.own || {})[k] || {});
    Object.assign(d.eq, o.eq || {}); Object.assign(d.best, o.best || {}); Object.assign(d.st, o.st || {}); d.st.tracks = Object.assign({}, (o.st || {}).tracks || {}); Object.assign(d.ach, o.ach || {});
    for (const k of ['diff', 'track', 'cam']) if (Number.isFinite(o[k])) d[k] = o[k];
    for (const [k, , , L] of CATS) if (!L.some(x => x.id === d.eq[k]) || !d.own[k][d.eq[k]]) d.eq[k] = SV_DEF().eq[k];
  }
  SV = d; return d;
}
const svSave = () => store.set('chaos', JSON.stringify(SV));
const catOf = k => CATS.find(c => c[0] === k)[3];
const nameOf = it => it.n[LANG === 'de' ? 0 : 1];
const unlockedEx = it => !it.ex || !!SV.ach[it.ex];
const owned = (cat, id) => !!SV.own[cat][id];
function lookSpec(eq) { eq = eq || SV.eq; const g = k => catOf(k).find(x => x.id === eq[k]) || catOf(k)[0]; return { kart: g('kart'), col: g('col'), tyre: g('tyre'), rim: g('rim'), glow: g('glow'), spoil: g('spoil'), flame: g('flame'), skin: g('skin') }; }

// ---- Geometrie-Merger (Vertexfarben, ein Mesh pro Material) --------------------------------------------------------
const GC = {};
const gcache = (k, f) => GC[k] || (GC[k] = f());
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _n3 = new THREE.Matrix3(), _c = new THREE.Color();
class MG {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; this.o = 0; }
  add(g, pos, sc, rot, col) {
    _e.set((rot && rot[0]) || 0, (rot && rot[1]) || 0, (rot && rot[2]) || 0, 'YXZ'); _q.setFromEuler(_e);
    _m.compose(_v.set(pos[0], pos[1], pos[2]), _q, _s.set(sc[0], sc[1], sc[2])); _n3.getNormalMatrix(_m); _c.set(col == null ? 0xffffff : col);
    const pa = g.attributes.position, na = g.attributes.normal, cnt = pa.count;
    for (let i = 0; i < cnt; i++) {
      _v.fromBufferAttribute(pa, i).applyMatrix4(_m); this.p.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(na, i).applyMatrix3(_n3).normalize(); this.n.push(_v.x, _v.y, _v.z); this.c.push(_c.r, _c.g, _c.b);
    }
    if (g.index) { const ix = g.index.array; for (let i = 0; i < ix.length; i++) this.i.push(ix[i] + this.o); } else for (let i = 0; i < cnt; i++) this.i.push(i + this.o);
    this.o += cnt; return this;
  }
  box(pos, s, col, rot) { return this.add(gcache('box', () => new THREE.BoxGeometry(1, 1, 1)), pos, s, rot, col); }
  cyl(pos, rt, rb, h, col, rot, seg) { const r = Math.max(rt, rb), sg = seg || 8; return this.add(gcache('cyl' + (rt / r).toFixed(2) + '_' + (rb / r).toFixed(2) + '_' + sg, () => new THREE.CylinderGeometry(rt / r, rb / r, 1, sg)), pos, [r, h, r], rot, col); }
  cone(pos, r, h, col, rot, seg) { return this.cyl(pos, 0.0001, r, h, col, rot, seg); }
  sph(pos, r, col, sc, seg) { const sg = seg || 10; return this.add(gcache('sph' + sg, () => new THREE.SphereGeometry(1, sg, Math.max(5, sg >> 1))), pos, sc ? [r * sc[0], r * sc[1], r * sc[2]] : [r, r, r], null, col); }
  tor(pos, r, t, col, rot, seg) { const sg = seg || 12; return this.add(gcache('tor' + t.toFixed(3) + '_' + sg, () => new THREE.TorusGeometry(1, t, 6, sg)), pos, [r, r, r], rot, col); }
  // freies Viereck (Flächennormale aus den Eckpunkten, bei Bedarf umgedreht)
  quad(a, b, c, d, col, up) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const flip = up && ny < 0; if (flip) { nx = -nx; ny = -ny; nz = -nz; }
    _c.set(col == null ? 0xffffff : col);
    for (const q of [a, b, c, d]) { this.p.push(q[0], q[1], q[2]); this.n.push(nx, ny, nz); this.c.push(_c.r, _c.g, _c.b); }
    const o = this.o; if (flip) this.i.push(o, o + 2, o + 1, o, o + 3, o + 2); else this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); this.o += 4; return this;
  }
  tri(a, b, c, col) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; _c.set(col); for (const q of [a, b, c]) { this.p.push(q[0], q[1], q[2]); this.n.push(nx / l, ny / l, nz / l); this.c.push(_c.r, _c.g, _c.b); } this.i.push(this.o, this.o + 1, this.o + 2); this.o += 3; return this; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
  mesh(mat) { const m = new THREE.Mesh(this.geo(), mat); m.frustumCulled = false; return m; }
}
function disposeObj(o) {
  o.traverse(c => { if (c.geometry && !c.userData.shared) c.geometry.dispose(); const ms = c.material ? (Array.isArray(c.material) ? c.material : [c.material]) : []; ms.forEach(m => { if (!m.userData.shared) { if (m.map && !(m.map.userData && m.map.userData.shared)) m.map.dispose(); m.dispose(); } }); if (c.dispose && c.isInstancedMesh) c.dispose(); });
}

// ---- Eigener Ton (WebAudio, respektiert Aud.muted) -------------------------------------------------------------------
const SND = {
  ac: null, master: null, eng: null, nb: null,
  ok() { return !(typeof Aud !== 'undefined' && Aud.muted); },
  init() { if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume(); return; } try { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; this.ac = new A(); this.master = this.ac.createGain(); this.master.gain.value = 0.5; this.master.connect(this.ac.destination); const n = this.ac.createBuffer(1, this.ac.sampleRate, this.ac.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.nb = n; } catch (e) { this.ac = null; } },
  tone(f1, f2, d, type, v, delay) { if (!this.ac || !this.ok()) return; try { const c = this.ac, t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain(); o.type = type || 'square'; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d); g.gain.setValueAtTime(v || 0.15, t); g.gain.exponentialRampToValueAtTime(0.0005, t + d); o.connect(g); g.connect(this.master); o.start(t); o.stop(t + d + 0.02); } catch (e) { /* kein Ton */ } },
  noise(d, f, v, delay) { if (!this.ac || !this.ok()) return; try { const c = this.ac, t = c.currentTime + (delay || 0), s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; fl.type = 'lowpass'; fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(Math.max(60, f * 0.15), t + d); g.gain.setValueAtTime(v || 0.3, t); g.gain.exponentialRampToValueAtTime(0.0005, t + d); s.connect(fl); fl.connect(g); g.connect(this.master); s.start(t); s.stop(t + d + 0.02); } catch (e) { /* kein Ton */ } },
  play(k) {
    switch (k) {
      case 'tick': this.tone(900, 900, 0.07, 'square', 0.1); break;
      case 'go': this.tone(880, 1320, 0.45, 'square', 0.16); break;
      case 'coin': this.tone(988, 988, 0.06, 'square', 0.09); this.tone(1319, 1319, 0.12, 'square', 0.09, 0.06); break;
      case 'box': this.tone(400, 1200, 0.25, 'triangle', 0.18); this.tone(1200, 1800, 0.15, 'triangle', 0.12, 0.1); break;
      case 'boom': this.noise(0.6, 1800, 0.5); this.tone(120, 40, 0.5, 'sawtooth', 0.25); break;
      case 'hit': this.noise(0.35, 1200, 0.35); this.tone(300, 80, 0.3, 'sawtooth', 0.2); break;
      case 'boost': this.noise(0.5, 3500, 0.2); this.tone(200, 900, 0.5, 'sawtooth', 0.12); break;
      case 'shield': this.tone(500, 1000, 0.25, 'sine', 0.2); this.tone(1000, 1500, 0.2, 'sine', 0.12, 0.12); break;
      case 'pop': this.tone(900, 200, 0.2, 'triangle', 0.2); break;
      case 'bolt': this.noise(0.6, 6000, 0.45); this.tone(2400, 100, 0.5, 'sawtooth', 0.15); break;
      case 'ghost': this.tone(700, 300, 0.5, 'sine', 0.18); this.tone(500, 900, 0.5, 'sine', 0.12, 0.2); break;
      case 'magnet': this.tone(300, 600, 0.4, 'triangle', 0.18); break;
      case 'throw': this.noise(0.15, 2500, 0.2); this.tone(500, 250, 0.15, 'square', 0.08); break;
      case 'rocket': this.noise(0.5, 4500, 0.3); this.tone(250, 600, 0.4, 'sawtooth', 0.1); break;
      case 'drop': this.tone(400, 200, 0.12, 'square', 0.1); break;
      case 'spark': this.tone(1800, 2400, 0.08, 'triangle', 0.07); break;
      case 'mini': this.tone(600, 1500, 0.2, 'square', 0.1); break;
      case 'jump': this.tone(300, 700, 0.18, 'triangle', 0.14); break;
      case 'land': this.noise(0.15, 900, 0.3); break;
      case 'bump': this.noise(0.1, 700, 0.25); this.tone(160, 100, 0.1, 'square', 0.1); break;
      case 'lap': this.tone(660, 660, 0.1, 'square', 0.12); this.tone(990, 990, 0.2, 'square', 0.12, 0.1); break;
      case 'fin': [523, 659, 784, 1046].forEach((f, i) => this.tone(f, f, 0.25, 'square', 0.13, i * 0.12)); break;
      case 'splash': this.noise(0.5, 1500, 0.35); break;
      case 'ui': this.tone(1200, 1200, 0.04, 'square', 0.06); break;
      case 'buy': this.tone(660, 660, 0.09, 'triangle', 0.15); this.tone(990, 990, 0.16, 'triangle', 0.14, 0.09); break;
      case 'no': this.tone(200, 150, 0.18, 'square', 0.12); break;
    }
  },
  engStart() { if (!this.ac || this.eng) return; try { const c = this.ac, o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g); g.connect(this.master); o.start(); o2.start(); this.eng = { o, o2, f, g }; } catch (e) { this.eng = null; } },
  engSet(sp, thr, on) { const e = this.eng; if (!e) return; const t = this.ac.currentTime, fr = 55 + sp * 2.6 + thr * 18; e.o.frequency.setTargetAtTime(fr, t, 0.05); e.o2.frequency.setTargetAtTime(fr * 0.5, t, 0.05); e.f.frequency.setTargetAtTime(350 + sp * 22, t, 0.08); e.g.gain.setTargetAtTime(on && this.ok() ? 0.035 + Math.min(sp, 70) * 0.0008 : 0, t, 0.08); },
  engStop() { if (!this.eng) return; try { this.eng.g.gain.value = 0; this.eng.o.stop(); this.eng.o2.stop(); } catch (e) { /* */ } this.eng = null; },
  close() { this.engStop(); try { if (this.ac) this.ac.close(); } catch (e) { /* */ } this.ac = null; },
};

// ---- Strecken: Definition (Mittellinie als geschlossene Kurve, Hindernisse, Items) ----------------------------------------
const poly = (R, hs, ax, az) => th => { let r = 1; for (const [k, a, p] of hs) r += a * Math.cos(k * th + p); return [Math.cos(th) * R * r * ax, Math.sin(th) * R * r * az]; };
const superE = (ax, az, pw, hs) => th => { const c = Math.cos(th), s = Math.sin(th), r = 1 / Math.pow(Math.pow(Math.abs(c), pw) + Math.pow(Math.abs(s), pw), 1 / pw); let w = 1; for (const [k, a, p] of hs) w += a * Math.cos(k * th + p); return [c * r * ax * w, s * r * az * w]; };
// Hindernisse: bl = statisch [Streckenanteil, Seite -1..1, Art]; sw = pendelnd [Anteil, Amplitude, Tempo, Art];
// zn = Zone [Anteil, Seite, Breite(0..1), Länge, Art]; mt = Meteore [Anteil, Seite]; rp = Rampen [Anteil]; ir = Item-Reihen; cl = Münzlinien
const TDEF = [
  { id: 'green', n: ['Sonnental', 'Sunny Valley'], d: ['Grüne Hügel, Baumstämme und rollende Fässer. Die Abkürzung führt über einen Fluss.', 'Green hills, logs and rolling barrels. The shortcut jumps a river.'], stars: 1, W: 11, grip: 1,
    shape: poly(150, [[2, 0.16, 0.5], [3, 0.1, 1.3], [5, 0.035, 0]], 1.25, 0.95),
    th: { sky: 0x8fd3ff, fog: 0xbfe6ff, fd: 0.0016, ground: 0x4fae45, road: [0x4b505a, 0x555a65], mark: 0xf3f3f3, curb: [0xe5322d, 0xffffff], wall: [0xffffff, 0xe5322d], sun: 0xfff4d6, hs: 0xbfe6ff, hg: 0x4a7a3a, gap: 0x2f8fe0, gapn: 'Wasser', dirt: 0x9a7a4e },
    bl: [[0.12, -0.45, 'log'], [0.31, 0.5, 'log'], [0.58, -0.3, 'log'], [0.8, 0.45, 'log']], sw: [[0.2, 0.7, 1.3, 'barrel'], [0.67, 0.7, 1.1, 'barrel'], [0.9, 0.65, 1.5, 'barrel']],
    zn: [[0.08, 0.3, 0.45, 18, 'mud'], [0.45, -0.4, 0.5, 20, 'mud'], [0.74, 0.1, 0.5, 18, 'mud']], mt: [], rp: [0.52], ir: [0.07, 0.25, 0.43, 0.62, 0.84], cl: [0.03, 0.16, 0.28, 0.4, 0.5, 0.64, 0.72, 0.82, 0.93] },
  { id: 'desert', n: ['Dünen-Canyon', 'Dune Canyon'], d: ['Kakteen, Treibsand und Steppenläufer. Die Abkürzung springt über eine Schlucht.', 'Cacti, quicksand and tumbleweeds. The shortcut jumps a canyon.'], stars: 2, W: 11, grip: 1,
    shape: poly(175, [[3, 0.2, 0.2], [2, 0.08, 1.2], [5, 0.03, 0.6]], 1.1, 1.0),
    th: { sky: 0xffd9a0, fog: 0xffe2b8, fd: 0.0018, ground: 0xe0b46a, road: [0x7b6a5a, 0x857463], mark: 0xffe9b0, curb: [0xff8a1f, 0xffffff], wall: [0xc9783a, 0xf0d9b0], sun: 0xfff0c8, hs: 0xffe2b8, hg: 0xb98c4a, gap: 0x5a3a2a, gapn: 'Schlucht', dirt: 0xc79a58 },
    bl: [[0.11, 0.5, 'cactus'], [0.29, -0.5, 'cactus'], [0.5, 0.4, 'rock'], [0.68, -0.4, 'cactus'], [0.88, 0.3, 'rock']], sw: [[0.18, 0.75, 1.5, 'tumble'], [0.6, 0.75, 1.3, 'tumble'], [0.93, 0.7, 1.7, 'tumble']],
    zn: [[0.07, 0, 0.5, 22, 'sand'], [0.38, 0.3, 0.5, 20, 'sand'], [0.76, -0.2, 0.5, 22, 'sand']], mt: [], rp: [0.47], ir: [0.06, 0.23, 0.4, 0.58, 0.8], cl: [0.02, 0.14, 0.26, 0.34, 0.46, 0.54, 0.66, 0.74, 0.85, 0.95] },
  { id: 'snow', n: ['Eisgipfel', 'Ice Peak'], d: ['Rutschiger Eisboden, Schneemänner und Schneebälle. Die Abkürzung quert einen Eissee.', 'Slippery ice, snowmen and snowballs. The shortcut crosses a frozen lake.'], stars: 3, W: 12, grip: 0.5,
    shape: poly(165, [[2, 0.22, 0.4], [4, 0.1, 0.9], [3, 0.05, 2]], 1.2, 0.95),
    th: { sky: 0xcfe8ff, fog: 0xe4f1ff, fd: 0.0021, ground: 0xf3f8ff, road: [0x6f8cab, 0x7b97b5], mark: 0xffffff, curb: [0x2d7be5, 0xffffff], wall: [0xffffff, 0x6fb8ff], sun: 0xffffff, hs: 0xdbeaff, hg: 0x8aa6c8, gap: 0x1d3f68, gapn: 'Eisspalte', dirt: 0xc9d8e6 },
    bl: [[0.1, -0.5, 'snowman'], [0.3, 0.45, 'snowman'], [0.55, -0.4, 'snowman'], [0.79, 0.5, 'snowman']], sw: [[0.22, 0.7, 1.2, 'snowball'], [0.62, 0.7, 1.4, 'snowball'], [0.9, 0.65, 1.2, 'snowball']],
    zn: [[0.06, -0.2, 0.55, 22, 'ice'], [0.41, 0.3, 0.55, 24, 'ice'], [0.7, -0.1, 0.55, 22, 'ice'], [0.87, 0.2, 0.5, 18, 'ice']], mt: [], rp: [0.5], ir: [0.08, 0.26, 0.45, 0.65, 0.83], cl: [0.04, 0.15, 0.24, 0.36, 0.48, 0.57, 0.68, 0.76, 0.88, 0.96] },
  { id: 'volcano', n: ['Magma-Pass', 'Magma Pass'], d: ['Lavapfützen und herabstürzende Feuerbälle. Die Abkürzung springt über einen Lavastrom.', 'Lava pools and falling fireballs. The shortcut jumps a lava stream.'], stars: 4, W: 11, grip: 1,
    shape: poly(180, [[4, 0.13, 0.3], [3, 0.14, 2], [2, 0.06, 0.4]], 1.05, 1.05),
    th: { sky: 0x3a120c, fog: 0x4a1a10, fd: 0.0026, ground: 0x2a1b17, road: [0x3a3538, 0x443e41], mark: 0xffa94d, curb: [0xff6a1a, 0x2a2224], wall: [0x3a2a26, 0xff5a1a], sun: 0xffb27a, hs: 0xff7a3a, hg: 0x401a10, gap: 0xff5a10, gapn: 'Lava', dirt: 0x5a4034 },
    bl: [[0.13, 0.45, 'lavarock'], [0.33, -0.5, 'lavarock'], [0.52, 0.4, 'lavarock'], [0.72, -0.4, 'lavarock']], sw: [],
    zn: [[0.09, -0.55, 0.45, 20, 'lava'], [0.27, 0.55, 0.45, 20, 'lava'], [0.44, -0.45, 0.45, 22, 'lava'], [0.66, 0.5, 0.45, 20, 'lava'], [0.86, -0.5, 0.45, 22, 'lava']], mt: [[0.19, 0.2], [0.38, -0.3], [0.58, 0.3], [0.78, 0], [0.94, -0.2]], rp: [0.49], ir: [0.06, 0.24, 0.42, 0.62, 0.82], cl: [0.03, 0.15, 0.3, 0.4, 0.5, 0.62, 0.72, 0.82, 0.9] },
  { id: 'neon', n: ['Neon-Stadt', 'Neon City'], d: ['Nachtfahrt mit Laser-Toren, Ölflecken und Boostern. Die Abkürzung führt durch eine Baulücke.', 'Night drive with laser gates, oil slicks and boosters. The shortcut leaps a gap between towers.'], stars: 3, W: 12, grip: 1,
    shape: superE(235, 150, 3.2, [[6, 0.045, 0.5], [3, 0.04, 1.5]]),
    th: { sky: 0x070312, fog: 0x14082e, fd: 0.0021, ground: 0x0b0a18, road: [0x1c1c2e, 0x232338], mark: 0x19e6ff, curb: [0xff2bd6, 0x19e6ff], wall: [0x19e6ff, 0xff2bd6], sun: 0xb99bff, hs: 0x5a3cff, hg: 0x140a30, gap: 0x2a0a50, gapn: 'Leere', dirt: 0x3a2e55, night: 1 },
    bl: [[0.14, -0.5, 'pillar'], [0.36, 0.5, 'pillar'], [0.6, -0.45, 'pillar']], sw: [[0.22, 0.8, 1.3, 'gate'], [0.55, 0.8, 1.6, 'gate'], [0.8, 0.8, 1.4, 'gate'], [0.95, 0.8, 1.8, 'gate']],
    zn: [[0.09, 0.3, 0.5, 18, 'oil'], [0.31, -0.3, 0.5, 18, 'oil'], [0.47, 0, 0.7, 22, 'boost'], [0.68, 0.2, 0.5, 18, 'oil'], [0.86, 0, 0.7, 22, 'boost']], mt: [], rp: [0.4], ir: [0.07, 0.26, 0.5, 0.64, 0.84], cl: [0.03, 0.17, 0.28, 0.4, 0.52, 0.62, 0.72, 0.8, 0.9] },
  { id: 'rainbow', n: ['Regenbogen-Himmel', 'Rainbow Sky'], d: ['Bunte Wolkenbahn mit Boost-Streifen und Bumpern. Die Abkürzung springt durch den freien Himmel.', 'Colourful cloud road with boost stripes and bumpers. The shortcut leaps across open sky.'], stars: 2, W: 12, grip: 1,
    shape: poly(185, [[5, 0.14, 0.2], [2, 0.08, 1.1], [3, 0.03, 0]], 1.0, 1.0),
    th: { sky: 0xa9dcff, fog: 0xe7f4ff, fd: 0.0013, ground: 0xf4f8ff, road: [0xffffff, 0xffffff], mark: 0xffffff, curb: [0xff4d6d, 0xffe14d], wall: [0xffffff, 0xffd6f0], sun: 0xffffff, hs: 0xdff0ff, hg: 0xffd0f0, gap: 0xa9dcff, gapn: 'Himmel', dirt: 0xe0d0ff, rb: 1 },
    bl: [[0.16, 0.5, 'cloud'], [0.4, -0.5, 'cloud'], [0.62, 0.45, 'cloud'], [0.84, -0.45, 'cloud']], sw: [[0.24, 0.7, 1.4, 'bumper'], [0.5, 0.7, 1.6, 'bumper'], [0.72, 0.7, 1.2, 'bumper'], [0.92, 0.65, 1.5, 'bumper']],
    zn: [[0.06, 0, 0.6, 24, 'boost'], [0.3, 0.2, 0.5, 22, 'boost'], [0.55, -0.2, 0.5, 22, 'boost'], [0.78, 0, 0.6, 24, 'boost']], mt: [], rp: [0.34], ir: [0.09, 0.28, 0.46, 0.66, 0.86], cl: [0.03, 0.15, 0.22, 0.38, 0.48, 0.58, 0.7, 0.8, 0.9, 0.97] },
];

const TC = {};
const getTrack = i => TC[i] || (TC[i] = makeTrack(i));
const WALLX = 6, SCHALF = 6.5, SCWALL = 3; // Bandbreite hinter der Straße (Mauer), Abkürzung: halbe Breite, Rand
function mainAt(T, s, o) {
  const N = T.N; s = ((s % N) + N) % N; const i = Math.floor(s), f = s - i, j = (i + 1) % N; o = o || {};
  o.x = T.mx[i] + (T.mx[j] - T.mx[i]) * f; o.z = T.mz[i] + (T.mz[j] - T.mz[i]) * f;
  let tx = T.tx[i] + (T.tx[j] - T.tx[i]) * f, tz = T.tz[i] + (T.tz[j] - T.tz[i]) * f; const l = Math.hypot(tx, tz) || 1; o.tx = tx / l; o.tz = tz / l; return o;
}
// Punkt auf Route (-1 Hauptstrecke, sonst Abkürzung) bei Bogenlänge arc und seitlichem Versatz off (rechts positiv)
function pathPt(T, route, arc, off, o) {
  o = o || {};
  if (route < 0) { mainAt(T, arc / T.ds, o); } else { const sc = T.sc[route]; arc = cl(arc, 0, sc.L); o.x = sc.x0 + sc.dx * arc; o.z = sc.z0 + sc.dz * arc; o.tx = sc.dx; o.tz = sc.dz; }
  o.rx = o.tz; o.rz = -o.tx; o.px = o.x; o.pz = o.z; o.x += o.rx * (off || 0); o.z += o.rz * (off || 0); o.hd = Math.atan2(o.tx, o.tz); return o;
}
function makeTrack(idx) {
  const D = TDEF[idx], W = D.W, T = { idx, D, W, th: D.th, grip: D.grip };
  const K = 4000, P = [], SS = D.ss || 1.5; for (let k = 0; k < K; k++) { const q = D.shape(k / K * TAU); P.push([q[0] * SS, q[1] * SS]); }
  const cum = [0]; for (let k = 1; k <= K; k++) { const a = P[k - 1], b = P[k % K]; cum.push(cum[k - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const L = cum[K], N = Math.round(L / 3), ds = L / N; T.N = N; T.ds = ds; T.L = L; T.mx = new Float32Array(N); T.mz = new Float32Array(N);
  let k = 0; for (let i = 0; i < N; i++) { const tg = i * ds; while (cum[k + 1] < tg) k++; const f = (tg - cum[k]) / (cum[k + 1] - cum[k] || 1), a = P[k], b = P[(k + 1) % K]; T.mx[i] = a[0] + (b[0] - a[0]) * f; T.mz[i] = a[1] + (b[1] - a[1]) * f; }
  // Mittelpunkt/Verschiebung so, dass die Startgerade bei s=0 liegt
  T.tx = new Float32Array(N); T.tz = new Float32Array(N); T.hd = new Float32Array(N); T.curv = new Float32Array(N);
  for (let i = 0; i < N; i++) { const a = (i + N - 2) % N, b = (i + 2) % N; let tx = T.mx[b] - T.mx[a], tz = T.mz[b] - T.mz[a]; const l = Math.hypot(tx, tz); T.tx[i] = tx / l; T.tz[i] = tz / l; T.hd[i] = Math.atan2(tx, tz); }
  let maxK = 0; for (let i = 0; i < N; i++) { const a = (i + N - 4) % N, b = (i + 4) % N; T.curv[i] = wrapA(T.hd[b] - T.hd[a]) / (8 * ds); maxK = Math.max(maxK, Math.abs(T.curv[i])); }
  T.minR = 1 / maxK;
  let cx = 0, cz = 0; for (let i = 0; i < N; i++) { cx += T.mx[i]; cz += T.mz[i]; } T.cx = cx / N; T.cz = cz / N; let rr = 0; for (let i = 0; i < N; i++) rr = Math.max(rr, Math.hypot(T.mx[i] - T.cx, T.mz[i] - T.cz)); T.rad = rr;
  // Raster für schnelle Abstandsabfragen (Dekor)
  T.cell = 24; T.grid = new Map(); T.addG = (x, z) => { const key = Math.floor(x / 24) + ',' + Math.floor(z / 24); let l = T.grid.get(key); if (!l) T.grid.set(key, l = []); l.push(x, z); };
  T.roadDist = (x, z) => { let best = 99; const cx0 = Math.floor(x / 24), cz0 = Math.floor(z / 24); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = T.grid.get((cx0 + a) + ',' + (cz0 + b)); if (l) for (let q = 0; q < l.length; q += 2) { const d = Math.hypot(l[q] - x, l[q + 1] - z); if (d < best) best = d; } } return best; };
  for (let i = 0; i < N; i++) T.addG(T.mx[i], T.mz[i]);
  T.sc = findShortcuts(T, D.sc || 1);
  for (const sc of T.sc) for (let a = 0; a <= sc.L; a += 4) T.addG(sc.x0 + sc.dx * a, sc.z0 + sc.dz * a);
  // Prüfpunkte
  T.cps = []; for (let c = 0; c < NC; c++) T.cps.push(c * N / NC);
  // statische Dinge in Weltkoordinaten
  const at = (route, arc, off) => pathPt(T, route, arc, off);
  T.blocks = D.bl.map(([f, o, kind]) => { const p = at(-1, f * L, o * (W - 3)); return { x: p.x, z: p.z, r: kind === 'log' ? 2.0 : kind === 'pillar' ? 1.6 : 1.8, kind, hd: p.hd }; });
  T.sweeps = D.sw.map(([f, a, sp, kind], q) => { const p = at(-1, f * L, 0); return { px: p.px, pz: p.pz, rx: p.rx, rz: p.rz, amp: a * (W - 1.5), sp, ph: q * 1.7, r: kind === 'gate' ? 2.2 : 1.9, kind, x: p.px, z: p.pz, hw: kind === 'gate' ? 4.2 : 0, hd: p.hd }; });
  T.zones = D.zn.map(([f, o, w, len, kind]) => ({ route: -1, a0: f * L - len / 2, a1: f * L + len / 2, c: o * (W - 2), hw: w * W, kind }));
  T.meteors = D.mt.map(([f, o]) => { const p = at(-1, f * L, o * (W - 3)); return { x: p.x, z: p.z, t: rnd(0, 4), st: 0 }; });
  T.ramps = D.rp.map(f => ({ route: -1, a0: f * L, len: 9, h: 2.1, hw: (W - 2) }));
  for (const sc of T.sc) { T.ramps.push({ route: sc.i, a0: sc.rampA, len: 9, h: 2.4, hw: SCHALF - 1 }); T.zones.push({ route: sc.i, a0: 0, a1: sc.L, c: 0, hw: SCHALF, kind: 'dirt' }); }
  // Item-Würfel (Reihen quer zur Strecke) und Münzen
  T.boxes = []; for (const f of D.ir) for (const o of [-0.55, 0, 0.55]) { const p = at(-1, f * L, o * (W - 3)); T.boxes.push({ x: p.x, z: p.z, t: 0, on: 1, ph: Math.random() * 6 }); }
  for (const sc of T.sc) { const p = at(sc.i, sc.rampA + 9 + sc.gapLen + 18, 0); T.boxes.push({ x: p.x, z: p.z, t: 0, on: 1, ph: 1 }); }
  T.coins = []; D.cl.forEach((f, q) => { for (let j = 0; j < 5; j++) { const off = Math.sin(q * 1.3 + j * 0.45) * (W - 4) * 0.6, p = at(-1, f * L + j * 4.5, off); T.coins.push({ x: p.x, z: p.z, y: 1.2, on: 1, main: 1 }); } });
  T.nMain = T.coins.length;
  for (const sc of T.sc) { for (let j = 0; j < 4; j++) { const p = at(sc.i, 10 + j * 4, 0); T.coins.push({ x: p.x, z: p.z, y: 1.2, on: 1, main: 0 }); } for (let j = 0; j < 5; j++) { const p = at(sc.i, sc.rampA + 12 + (sc.gapLen - 4) * j / 4, 0); T.coins.push({ x: p.x, z: p.z, y: 3.4 - Math.abs(j - 2) * 0.35, on: 1, main: 0 }); } }
  // Abkürzungs-Hindernis nach der Landung
  for (const sc of T.sc) { const p = at(sc.i, sc.rampA + 9 + sc.gapLen + 14, SCHALF * 0.45 * (idx % 2 ? 1 : -1)); T.blocks.push({ x: p.x, z: p.z, r: 1.6, kind: D.bl[0] ? D.bl[0][2] : 'rock', hd: p.hd }); }
  return T;
}
// Abkürzung finden: gerade Sehne durchs Innere, die die Strecke deutlich verkürzt und anderen Straßenteilen fernbleibt
function findShortcuts(T, cnt) {
  const N = T.N, W = T.W, res = [], used = []; const step = Math.max(2, Math.round(N / 80));
  for (let c = 0; c < cnt; c++) {
    let best = null;
    for (let a = 0; a < N; a += step) {
      if (a > N - 30 || a < 18) continue;
      for (let span = Math.round(N * 0.09); span <= N * 0.3; span += step) {
        const b = a + span; if (b > N - 18) break;
        if (used.some(u => a < u[1] + 30 && b > u[0] - 30)) continue;
        const ax = T.mx[a], az = T.mz[a], bx = T.mx[b % N], bz = T.mz[b % N]; let dx = bx - ax, dz = bz - az; const lc = Math.hypot(dx, dz); dx /= lc; dz /= lc;
        const x0 = ax + dx * W * 0.9, z0 = az + dz * W * 0.9, x1 = bx - dx * W * 0.9, z1 = bz - dz * W * 0.9, Lc = Math.hypot(x1 - x0, z1 - z0), arc = span * T.ds;
        if (Lc < 105 || arc < Lc * 1.5 || arc - Lc < 80) continue;
        let ok = true; const need = W + SCHALF + WALLX * 0.6 + 6;
        for (let q = 0; q <= 24 && ok; q++) { const x = x0 + (x1 - x0) * q / 24, z = z0 + (z1 - z0) * q / 24; for (let i = 0; i < N; i += 2) { const di = (i - a + N) % N; if (di <= span + 25 || di >= N - 25) continue; if (Math.hypot(T.mx[i] - x, T.mz[i] - z) < need) { ok = false; break; } } }
        if (!ok) continue; const sc = -Math.abs(arc - Lc - 170) + Lc * 0.05; if (!best || sc > best.sc) best = { a, b, x0, z0, x1, z1, Lc, sc, dx: (x1 - x0) / Lc, dz: (z1 - z0) / Lc };
      }
    }
    if (!best) break; used.push([best.a, best.b]);
    const gapLen = 20 + (T.idx % 3) * 3, rampA = Math.max(24, best.Lc * 0.3);
    res.push({ i: c, sA: best.a, sB: best.b, x0: best.x0, z0: best.z0, dx: best.dx, dz: best.dz, L: best.Lc, rampA, gapLen, gap0: rampA + 9, gap1: rampA + 9 + gapLen });
  }
  return res;
}
// Straßenabfrage: nächste Route (Haupt/Abkürzung), Fortschritt s, seitlicher Versatz. sHint = bisheriger Fortschritt (Fenstersuche)
function queryRoad(T, x, z, sHint, o) {
  o = o || {}; const N = T.N, mx = T.mx, mz = T.mz;
  let bi = -1, bd = 1e12; const lo = Math.floor(sHint) - 14;
  for (let q = 0; q < 29; q++) { const i = (((lo + q) % N) + N) % N, dx = mx[i] - x, dz = mz[i] - z, d = dx * dx + dz * dz; if (d < bd) { bd = d; bi = i; } }
  if (bd > 2500) { bd = 1e12; for (let i = 0; i < N; i++) { const dx = mx[i] - x, dz = mz[i] - z, d = dx * dx + dz * dz; if (d < bd) { bd = d; bi = i; } } }
  // Verfeinerung auf Segmenten
  let bs = bi, best = 1e12;
  for (const j of [(bi + N - 1) % N, bi]) { const k2 = (j + 1) % N, sx = mx[k2] - mx[j], sz = mz[k2] - mz[j], l2 = sx * sx + sz * sz; let f = ((x - mx[j]) * sx + (z - mz[j]) * sz) / l2; f = cl(f, 0, 1); const px = mx[j] + sx * f, pz = mz[j] + sz * f, d = (px - x) ** 2 + (pz - z) ** 2; if (d < best) { best = d; bs = j + f; } }
  mainAt(T, bs, o); const rx = o.tz, rz = -o.tx; let lat = (x - o.x) * rx + (z - o.z) * rz;
  o.route = -1; o.s = bs; o.arc = bs * T.ds; o.lat = lat; o.d = Math.sqrt(best); o.half = T.W; o.limit = T.W + WALLX; o.gap = false;
  let score = o.d - o.half; const mpx = o.x, mpz = o.z, mtx = o.tx, mtz = o.tz;
  for (const sc of T.sc) {
    const t = cl((x - sc.x0) * sc.dx + (z - sc.z0) * sc.dz, 0, sc.L), px = sc.x0 + sc.dx * t, pz = sc.z0 + sc.dz * t, d = Math.hypot(x - px, z - pz), sco = d - SCHALF;
    if (sco < score) { score = sco; o.route = sc.i; o.arc = t; o.d = d; o.half = SCHALF; o.limit = SCHALF + SCWALL; o.lat = (x - px) * sc.dz - (z - pz) * sc.dx; const sb = sc.sB > sc.sA ? sc.sB : sc.sB + N; o.s = (sc.sA + (sb - sc.sA) * t / sc.L) % N; o.x = px; o.z = pz; o.tx = sc.dx; o.tz = sc.dz; o.gap = t > sc.gap0 && t < sc.gap1; }
  }
  if (o.route < 0) { o.x = mpx; o.z = mpz; o.tx = mtx; o.tz = mtz; }
  return o;
}

// ---- Welt-Aufbau: Straße, Mauern, Dekor (alles gemerged: wenige Draw Calls) ---------------------------------------------
const hsl = (h, s, l) => new THREE.Color().setHSL(h, s, l).getHex();
const mix = (a, b, t) => { const A = new THREE.Color(a), B = new THREE.Color(b); return A.lerp(B, t).getHex(); };
const pick = (r, arr) => arr[Math.floor(r() * arr.length) % arr.length];
function wedge(M, P, hw, len, h, c1, c2, c3) { // Rampe: P = {x,z,tx,tz}, Start flach, Ende hoch
  const rx = P.tz, rz = -P.tx, ex = P.tx * len, ez = P.tz * len;
  const a = [P.x + rx * hw, 0.03, P.z + rz * hw], b = [P.x - rx * hw, 0.03, P.z - rz * hw], c = [b[0] + ex, h, b[2] + ez], d = [a[0] + ex, h, a[2] + ez];
  const segs = 6; for (let q = 0; q < segs; q++) { const f0 = q / segs, f1 = (q + 1) / segs; const L = (p, f) => [p[0] + ex * f * 1, 0.03 + (h - 0.03) * f, p[2] + ez * f]; const A0 = L(a, f0), A1 = L(a, f1), B0 = L(b, f0), B1 = L(b, f1); M.quad(A0, B0, B1, A1, q % 2 ? c1 : c2, true); }
  const a2 = [a[0], 0.03, a[2]], d2 = [d[0], 0.03, d[2]], b2 = [b[0], 0.03, b[2]], c2_ = [c[0], 0.03, c[2]];
  M.quad(a2, a, d, d2, c3); M.quad(b2, c2_, c, b, c3); M.quad(d2, d, c, c2_, c3);
}
function ground(T) {
  const th = T.th; let mat;
  if (th.night) { const cvs = document.createElement('canvas'); cvs.width = cvs.height = 128; const g = cvs.getContext('2d'); g.fillStyle = '#0b0a18'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#3a1d7a'; g.lineWidth = 3; g.strokeRect(0, 0, 128, 128); const tx = new THREE.CanvasTexture(cvs); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(60, 60); mat = new THREE.MeshBasicMaterial({ map: tx }); }
  else mat = new THREE.MeshLambertMaterial({ color: th.ground });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3600, 3600), mat); m.rotation.x = -Math.PI / 2; m.position.set(T.cx, -0.06, T.cz); return m;
}
function buildWorld(T, scene) {
  const th = T.th, W = T.W, N = T.N, ds = T.ds, rng = mulberry(T.idx * 977 + 13);
  const R = new MG(), Dc = new MG(), Wl = new MG(), De = new MG(), Dg = new MG();
  const edge = (i, off) => { const o = mainAt(T, i); return [o.x + o.tz * off, o.z - o.tx * off, o]; };
  const nearSc = i => T.sc.some(s => { const d1 = Math.abs(((i - s.sA + N * 1.5) % N) - N / 2), d2 = Math.abs(((i - s.sB + N * 1.5) % N) - N / 2); return d1 < 9 || d2 < 9; });
  // Hauptstraße + Bordsteine + Mittelstrich
  for (let i = 0; i < N; i++) {
    const [lx, lz] = edge(i, -W), [rx, rz] = edge(i, W), [lx2, lz2] = edge(i + 1, -W), [rx2, rz2] = edge(i + 1, W);
    const col = th.rb ? hsl((i / N * 3) % 1, 0.7, 0.72) : (Math.floor(i / 4) % 2 ? th.road[0] : th.road[1]);
    R.quad([lx, 0, lz], [rx, 0, rz], [rx2, 0, rz2], [lx2, 0, lz2], col, true);
    const cc = th.curb[Math.floor(i / 2) % 2];
    for (const sd of [-1, 1]) { const [ax, az] = edge(i, sd * W), [bx, bz] = edge(i, sd * (W - 1.6)), [cx, cz] = edge(i + 1, sd * (W - 1.6)), [dx, dz] = edge(i + 1, sd * W); R.quad([ax, 0.04, az], [bx, 0.04, bz], [cx, 0.04, cz], [dx, 0.04, dz], cc, true); }
    if (i % 6 < 3) { const [ax, az] = edge(i, -0.35), [bx, bz] = edge(i, 0.35), [cx, cz] = edge(i + 1, 0.35), [dx, dz] = edge(i + 1, -0.35); Dc.quad([ax, 0.05, az], [bx, 0.05, bz], [cx, 0.05, cz], [dx, 0.05, dz], th.mark, true); }
    if (th.night) for (const sd of [-1, 1]) { const [ax, az] = edge(i, sd * (W - 2.2)), [bx, bz] = edge(i, sd * (W - 2.7)), [cx, cz] = edge(i + 1, sd * (W - 2.7)), [dx, dz] = edge(i + 1, sd * (W - 2.2)); Dc.quad([ax, 0.06, az], [bx, 0.06, bz], [cx, 0.06, cz], [dx, 0.06, dz], sd < 0 ? 0x19e6ff : 0xff2bd6, true); }
  }
  // Mauern (Mauer = Begrenzung), Lücken an den Abkürzungen
  const wallRibbon = (pts, c0, c1, hgt, lenSkip) => {
    for (let i = 0; i < pts.length - 1; i++) { if (lenSkip && lenSkip(i)) continue; const a = pts[i], b = pts[i + 1], col = Math.floor(i / 3) % 2 ? c0 : c1; Wl.quad([a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], hgt, b[1]], [a[0], hgt, a[1]], col); }
  };
  for (const sd of [-1, 1]) { const pts = []; for (let i = 0; i <= N; i++) { const [x, z] = edge(i, sd * (W + WALLX)); pts.push([x, z]); } wallRibbon(pts, th.wall[0], th.wall[1], 1.4, i => nearSc(i)); }
  // Abkürzungen
  for (const sc of T.sc) {
    const n = Math.ceil(sc.L / 4), pt = (a, off) => [sc.x0 + sc.dx * a + sc.dz * off, sc.z0 + sc.dz * a - sc.dx * off];
    for (let j = 0; j < n; j++) {
      const a0 = j * sc.L / n, a1 = (j + 1) * sc.L / n; const gp = a0 >= sc.gap0 - 0.01 && a1 <= sc.gap1 + 0.01;
      const A = pt(a0, -SCHALF), B = pt(a0, SCHALF), C = pt(a1, SCHALF), D = pt(a1, -SCHALF);
      if (gp) Dc.quad([A[0], 0.015, A[1]], [B[0], 0.015, B[1]], [C[0], 0.015, C[1]], [D[0], 0.015, D[1]], mix(th.gap, 0xffffff, (j % 2) * 0.12), true);
      else { R.quad([A[0], 0.02, A[1]], [B[0], 0.02, B[1]], [C[0], 0.02, C[1]], [D[0], 0.02, D[1]], j % 2 ? th.dirt : mix(th.dirt, 0x000000, 0.1), true); }
    }
    const ep = (a, s2) => { const p = pt(a, 0); return { x: p[0], z: p[1] }; };
    for (const sd of [-1, 1]) { const pts = []; for (let j = 0; j <= n; j++) pts.push(pt(j * sc.L / n, sd * (SCHALF + SCWALL))); wallRibbon(pts, th.wall[0], th.wall[1], 1.0, i => { const a = i * sc.L / n; return a < 10 || a > sc.L - 10; }); }
    // Rampe + Lande-Kante + Pfeile am Eingang
    const rp = { x: sc.x0 + sc.dx * sc.rampA, z: sc.z0 + sc.dz * sc.rampA, tx: sc.dx, tz: sc.dz }; wedge(R, rp, SCHALF - 1, 9, 2.4, 0xffd60a, 0x222222, 0x555555);
    for (let q = 0; q < 3; q++) { const a = 8 + q * 7, c = pt(a, 0), tip = [c[0] + sc.dx * 3, 0.07, c[1] + sc.dz * 3], l = [c[0] - sc.dx * 1.5 + sc.dz * 3, 0.07, c[1] - sc.dz * 1.5 - sc.dx * 3], r = [c[0] - sc.dx * 1.5 - sc.dz * 3, 0.07, c[1] - sc.dz * 1.5 + sc.dx * 3]; Dc.tri(l, tip, r, 0xffe14d); Dc.tri(tip, l, r, 0xffe14d); }
    // Schild am Eingang (Pfosten mit Pfeil) auf der Hauptstrecke
    const m0 = mainAt(T, sc.sA); const sx = m0.x + m0.tz * (W + 2.5) * (sc.dx * m0.tz - sc.dz * m0.tx > 0 ? 1 : -1), sz = m0.z - m0.tx * (W + 2.5) * (sc.dx * m0.tz - sc.dz * m0.tx > 0 ? 1 : -1);
    De.cyl([sx, 2.5, sz], 0.2, 0.2, 5, 0x888888); Dg.box([sx, 5.6, sz], [3.2, 1.6, 0.3], 0xffe14d, [0, m0.tz !== undefined ? Math.atan2(sc.dx, sc.dz) : 0, 0]);
  }
  // Rampen Hauptstrecke
  for (const rp of T.ramps) if (rp.route < 0) { const o = mainAt(T, rp.a0 / ds); wedge(R, o, rp.hw, rp.len, rp.h, 0xffd60a, 0x222222, 0x555555); }
  // Zonen (flache Farbflächen)
  const zc = { mud: 0x5a3b1e, sand: 0xb48a3a, ice: 0xdcf6ff, oil: 0x15101f, lava: 0xff5a10, boost: 0x19e6ff };
  for (const z of T.zones) if (z.route < 0) {
    const nSeg = Math.max(2, Math.round((z.a1 - z.a0) / 3));
    for (let q = 0; q < nSeg; q++) {
      const a0 = z.a0 + (z.a1 - z.a0) * q / nSeg, a1 = z.a0 + (z.a1 - z.a0) * (q + 1) / nSeg, p0 = pathPt(T, -1, a0, 0), p1 = pathPt(T, -1, a1, 0);
      const A = [p0.x + p0.rx * (z.c - z.hw), 0.06, p0.z + p0.rz * (z.c - z.hw)], B = [p0.x + p0.rx * (z.c + z.hw), 0.06, p0.z + p0.rz * (z.c + z.hw)], C = [p1.x + p1.rx * (z.c + z.hw), 0.06, p1.z + p1.rz * (z.c + z.hw)], D = [p1.x + p1.rx * (z.c - z.hw), 0.06, p1.z + p1.rz * (z.c - z.hw)];
      let col = zc[z.kind]; if (z.kind === 'boost') col = q % 2 ? 0xffe14d : 0x19e6ff; if (z.kind === 'oil' && q % 2) col = 0x3a2466; if (z.kind === 'lava') col = q % 2 ? 0xff5a10 : 0xffb21a; if (th.rb && z.kind === 'boost') col = hsl(q / nSeg, 0.9, 0.55);
      Dc.quad(A, B, C, D, col, true);
    }
  }
  // Startlinie (Schachbrett) + Bogen
  { const o = mainAt(T, 0); const cells = 8, cw = 2 * W / cells; for (let r = 0; r < 2; r++) for (let q = 0; q < cells; q++) { const a = edge(0, -W + q * cw)[0], pz = 0; const f = r * 1.5; const P0 = [o.x + o.tz * (-W + q * cw) + o.tx * f, 0.06, o.z - o.tx * (-W + q * cw) + o.tz * f], P1 = [P0[0] + o.tz * cw, 0.06, P0[2] - o.tx * cw], P2 = [P1[0] + o.tx * 1.5, 0.06, P1[2] + o.tz * 1.5], P3 = [P0[0] + o.tx * 1.5, 0.06, P0[2] + o.tz * 1.5]; Dc.quad(P0, P1, P2, P3, (q + r) % 2 ? 0x111111 : 0xffffff, true); }
    for (const sd of [-1, 1]) De.box([o.x + o.tz * sd * (W + 1.5), 4, o.z - o.tx * sd * (W + 1.5)], [1.4, 8, 1.4], 0x333844);
    const hd = Math.atan2(o.tx, o.tz); for (let q = 0; q < 12; q++) { const lat = -W - 1.5 + (2 * W + 3) * (q + 0.5) / 12; Dg.box([o.x + o.tz * lat, 7.6, o.z - o.tx * lat], [(2 * W + 3) / 12, 1.2, 0.5], q % 2 ? 0xffffff : 0x111111, [0, hd, 0]); } }
  // Dekor je Thema
  const ctx = { T, De, Dg, rng, W, scatter(n, minRd, maxOff, fn) { for (let t = 0; t < n; t++) { const i = Math.floor(rng() * N), sd = rng() < 0.5 ? -1 : 1, off = W + WALLX + 5 + Math.pow(rng(), 1.5) * maxOff, o = mainAt(T, i), x = o.x + o.tz * off * sd, z = o.z - o.tx * off * sd; if (T.roadDist(x, z) > minRd) fn(x, z, rng, sd); } }, ring(n, r0, r1, fn) { for (let t = 0; t < n; t++) { const a = rng() * TAU, r = T.rad + r0 + rng() * (r1 - r0); fn(T.cx + Math.cos(a) * r, T.cz + Math.sin(a) * r, rng, a); } } };
  DECOR[T.D.id](ctx);
  for (const b of T.blocks) blockProp(De, Dg, b);
  // Mesh-Objekte
  const lit = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), litD = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), bas = new THREE.MeshBasicMaterial({ vertexColors: true });
  const g = new THREE.Group(); g.add(ground(T)); for (const [mg, mat] of [[R, lit], [Wl, litD], [De, lit], [Dc, bas], [Dg, bas]]) if (mg.i.length) g.add(mg.mesh(mat));
  // Lava-/Eis-/Wasser-Leuchtflächen unter der Lücke sind Teil der Dekal-Fläche; Sterne bei Nacht
  if (th.night) { const n = 500, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = rng() * TAU, e = rng() * 1.3 + 0.1, r = 1500; pos[i * 3] = T.cx + Math.cos(a) * Math.cos(e) * r; pos[i * 3 + 1] = Math.sin(e) * r * 0.6 + 60; pos[i * 3 + 2] = T.cz + Math.sin(a) * Math.cos(e) * r; } const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 4, sizeAttenuation: false, fog: false }))); }
  scene.add(g); return g;
}
// ---- Dekor-Bauer pro Strecke ------------------------------------------------------------------------------------------
const DECOR = {
  green(c) {
    const { De, Dg, rng } = c, greens = [0x2f8f3a, 0x3da64a, 0x2a7d36, 0x58b84a];
    c.scatter(300, 20, 120, (x, z, r) => { const s = 0.8 + r() * 0.9, g = pick(r, greens); De.cyl([x, 1.2 * s, z], 0.35 * s, 0.45 * s, 2.4 * s, 0x6b4423, null, 6); De.cone([x, 3.6 * s, z], 2.2 * s, 3.8 * s, g, null, 7); De.cone([x, 5.6 * s, z], 1.5 * s, 3 * s, mix(g, 0xffffff, 0.12), null, 7); });
    c.scatter(90, 20, 90, (x, z, r) => De.sph([x, 0.6, z], 0.9 + r() * 0.8, pick(r, greens), [1, 0.8, 1], 6));
    c.scatter(160, 20, 70, (x, z, r) => De.sph([x, 0.3, z], 0.35, pick(r, [0xff4d6d, 0xffe14d, 0xffffff, 0xff9fe0]), null, 5));
    c.ring(16, 150, 330, (x, z, r) => { const s = 40 + r() * 60; De.sph([x, 0, z], s, pick(r, [0x4fa64a, 0x3e9142, 0x5fb85a]), [1.3, 0.55, 1.3], 8); });
    for (let i = 0; i < 20; i++) { const x = c.T.cx + (rng() - 0.5) * 1400, z = c.T.cz + (rng() - 0.5) * 1400, y = 110 + rng() * 60; for (let q = 0; q < 4; q++) De.sph([x + q * 14 - 20, y + (q % 2) * 4, z], 12 + rng() * 6, 0xffffff, [1.4, 0.7, 1], 6); }
  },
  desert(c) {
    const { De, rng } = c;
    c.scatter(170, 20, 130, (x, z, r) => { const s = 0.8 + r() * 0.8, cg = 0x3f8f4a; De.cyl([x, 2 * s, z], 0.5 * s, 0.55 * s, 4 * s, cg, null, 6); if (r() < 0.8) { De.cyl([x + 0.9 * s, 2.6 * s, z], 0.3 * s, 0.3 * s, 1.8 * s, cg, null, 5); De.cyl([x + 0.45 * s, 2 * s, z], 0.25 * s, 0.25 * s, 1.0 * s, cg, [0, 0, Math.PI / 2], 5); } if (r() < 0.5) { De.cyl([x - 0.9 * s, 3 * s, z], 0.3 * s, 0.3 * s, 1.6 * s, cg, null, 5); De.cyl([x - 0.45 * s, 2.4 * s, z], 0.25 * s, 0.25 * s, 1.0 * s, cg, [0, 0, Math.PI / 2], 5); } });
    c.scatter(140, 20, 120, (x, z, r) => De.sph([x, 0.5, z], 0.8 + r() * 1.5, pick(r, [0x9b6b43, 0x8a5d3a, 0xb07a4c]), [1.2, 0.7, 1], 6));
    c.ring(22, 90, 300, (x, z, r) => { const h = 25 + r() * 50, rb = 22 + r() * 30; De.cyl([x, h / 2, z], rb * 0.75, rb, h, pick(r, [0xc9783a, 0xb86a30, 0xd88a4a]), null, 8); });
    c.ring(28, 150, 300, (x, z, r) => De.sph([x, -4, z], 40 + r() * 70, pick(r, [0xe6bf78, 0xdcae60, 0xeccb8a]), [1.6, 0.35, 1.2], 8));
  },
  snow(c) {
    const { De, rng } = c;
    c.scatter(260, 20, 130, (x, z, r) => { const s = 0.8 + r() * 0.9; De.cyl([x, 1 * s, z], 0.35 * s, 0.4 * s, 2 * s, 0x5a3a22, null, 6); De.cone([x, 3.2 * s, z], 2.4 * s, 3.4 * s, 0x1f6b44, null, 7); De.cone([x, 5.2 * s, z], 1.8 * s, 3 * s, 0x1f6b44, null, 7); De.cone([x, 5.8 * s, z], 1.2 * s, 2 * s, 0xffffff, null, 7); De.cone([x, 3.8 * s, z], 1.3 * s, 1.2 * s, 0xffffff, null, 7); });
    c.scatter(30, 20, 80, (x, z, r) => { const s = 0.9 + r() * 0.4; De.sph([x, 0.9 * s, z], 1.0 * s, 0xffffff, null, 8); De.sph([x, 2.4 * s, z], 0.75 * s, 0xffffff, null, 8); De.sph([x, 3.5 * s, z], 0.55 * s, 0xffffff, null, 8); De.cone([x, 3.5 * s, z + 0.6 * s], 0.1 * s, 0.7 * s, 0xff7a1a, [Math.PI / 2, 0, 0], 5); De.cyl([x, 4.1 * s, z], 0.45 * s, 0.45 * s, 0.5 * s, 0x222222, null, 6); });
    c.scatter(110, 20, 110, (x, z, r) => { const s = 1 + r() * 2; De.cone([x, 2 * s, z], 0.9 * s, 4 * s, pick(r, [0xa8e0ff, 0x8ad0ff, 0xc9f0ff]), null, 5); });
    c.scatter(90, 20, 100, (x, z, r) => De.sph([x, 0, z], 2 + r() * 3, 0xffffff, [1.4, 0.6, 1.2], 6));
    c.ring(14, 170, 330, (x, z, r) => { const h = 90 + r() * 120, rb = 60 + r() * 60; De.cone([x, h / 2, z], rb, h, pick(r, [0x8da3c0, 0x7a92b3]), null, 8); De.cone([x, h * 0.8, z], rb * 0.32, h * 0.4, 0xffffff, null, 8); });
  },
  volcano(c) {
    const { De, Dg, rng } = c;
    c.scatter(220, 20, 120, (x, z, r) => { const s = 0.9 + r() * 1.6; De.cone([x, 1.8 * s, z], 1.8 * s, 3.6 * s, pick(r, [0x2c2224, 0x3a2c2e, 0x241a1c]), null, 5); if (r() < 0.25) Dg.sph([x, 3.4 * s, z], 0.4 * s, 0xff7a1a, null, 5); });
    c.scatter(60, 22, 110, (x, z, r) => { const rd = 6 + r() * 14; Dg.cyl([x, 0.03, z], rd, rd, 0.04, pick(r, [0xff5a10, 0xff7a1a, 0xe84a08]), null, 10); });
    c.ring(5, 210, 330, (x, z, r) => { const h = 150 + r() * 80, rb = 110 + r() * 40; De.cone([x, h / 2, z], rb, h, 0x2a1d1c, null, 9); Dg.cone([x, h * 0.93, z], rb * 0.14, h * 0.16, 0xff6a1a, null, 9); De.sph([x + 10, h + 25, z], 28, 0x3a2e2e, [1.5, 0.8, 1.2], 6); });
    c.ring(26, 60, 260, (x, z, r) => { const h = 15 + r() * 35, rb = 16 + r() * 16; De.cone([x, h / 2, z], rb, h, 0x2a1f20, null, 6); });
  },
  neon(c) {
    const { De, Dg, rng, T } = c, cols = [0x19e6ff, 0xff2bd6, 0xffe14d, 0x8dff2b, 0x7a5cff];
    c.scatter(180, 24, 200, (x, z, r) => { const w = 9 + r() * 14, d = 9 + r() * 14, h = 20 + Math.pow(r(), 1.7) * 90, nc = pick(r, cols); De.box([x, h / 2, z], [w, h, d], pick(r, [0x1a1630, 0x211a3d, 0x140f2a])); for (let b = 0; b < 3; b++) { const by = 6 + r() * (h - 8); Dg.box([x, by, z], [w + 0.3, 0.5, d + 0.3], nc); } Dg.box([x, h + 0.4, z], [w * 0.3, 0.8, d * 0.3], nc); });
    const N = T.N; for (let i = 0; i < N; i += 10) for (const sd of [-1, 1]) { const o = mainAt(T, i), x = o.x + o.tz * (c.W + WALLX + 1.2) * sd, z = o.z - o.tx * (c.W + WALLX + 1.2) * sd; De.cyl([x, 3, z], 0.15, 0.15, 6, 0x444455, null, 5); Dg.sph([x, 6.2, z], 0.55, sd < 0 ? 0x19e6ff : 0xff2bd6, null, 5); }
    c.ring(12, 110, 330, (x, z, r) => { const w = 30 + r() * 30, h = 90 + r() * 120; De.box([x, h / 2, z], [w, h, w], 0x120e26); Dg.box([x, h * 0.6, z], [w + 0.4, 1.2, w + 0.4], pick(r, cols)); Dg.box([x, h * 0.85, z], [w + 0.4, 1.2, w + 0.4], pick(r, cols)); });
  },
  rainbow(c) {
    const { De, Dg, rng, T } = c, N = T.N, W = c.W, cols = [0xff4d4d, 0xff9f1c, 0xffe14d, 0x4dd964, 0x4da3ff, 0xb36bff];
    const cloud = (x, y, z, s, r) => { for (let q = 0; q < 4; q++) De.sph([x + (q - 1.5) * s * 0.7, y + (q % 2) * s * 0.2, z + (r() - 0.5) * s * 0.4], s * (0.6 + r() * 0.35), 0xffffff, [1.2, 0.8, 1], 6); };
    c.scatter(110, 20, 150, (x, z, r) => cloud(x, 0.5 + r() * 2, z, 5 + r() * 9, r));
    c.ring(40, 60, 330, (x, z, r) => cloud(x, -6 + r() * 70, z, 18 + r() * 25, r));
    c.scatter(70, 20, 90, (x, z, r) => { const col = pick(r, cols), s = 1 + r() * 1.6; De.cyl([x, 2 * s, z], 0.15, 0.15, 4 * s, 0xffffff, null, 5); De.sph([x, 4.6 * s, z], 1.3 * s, col, null, 8); });
    // Regenbogenbögen über der Strecke
    for (const f of [0.1, 0.33, 0.55, 0.76, 0.93]) { const o = mainAt(T, f * N), hd = Math.atan2(o.tx, o.tz); cols.forEach((col, q) => De.add(gcache('arc' + q, () => new THREE.TorusGeometry(1, 0.55 / (W + 4 + q * 1.1), 6, 16, Math.PI)), [o.x, 0, o.z], [W + 4 + q * 1.1, W + 4 + q * 1.1, W + 4 + q * 1.1], [0, hd, 0], col)); }
    Dg.sph([T.cx + 500, 260, T.cz - 600], 40, 0xfff2a0, null, 10);
  },
};

// ---- Kart-Modelle (aus Primitiven; Karosserie / Details / Leuchtteile als getrennte Merge-Meshes) -----------------------------
const KDIM = [
  { wx: 1.05, zf: 1.05, zb: -1.0, wr: 0.46, ww: 0.4, sy: 0.78, sz: -0.45, rz: -1.6, spY: 1.0 },
  { wx: 1.0, zf: 1.0, zb: -0.95, wr: 0.44, ww: 0.42, sy: 0.85, sz: -0.2, rz: -1.5, spY: 1.5 },
  { wx: 1.15, zf: 1.1, zb: -1.05, wr: 0.55, ww: 0.5, sy: 0.95, sz: -0.5, rz: -1.6, spY: 1.45 },
  { wx: 1.18, zf: 1.35, zb: -1.1, wr: 0.45, ww: 0.4, sy: 0.7, sz: -0.5, rz: -1.9, spY: 0.7 },
  { wx: 1.15, zf: 1.0, zb: -1.0, wr: 0.62, ww: 0.52, sy: 0.95, sz: -0.35, rz: -1.55, spY: 1.2 },
  { wx: 1.1, zf: 1.2, zb: -1.1, wr: 0.46, ww: 0.42, sy: 0.85, sz: -0.1, rz: -1.9, spY: 1.3 },
];
const PI2 = Math.PI / 2;
function hexOf(col, t) { return col.mode === 'rainbow' ? hsl((t || 0) % 1, 0.9, 0.55) : col.hex; }
function buildKartGeo(look) {
  const ki = KARTS.indexOf(look.kart), d = KDIM[ki], B = new MG(), D = new MG(), G = new MG();
  const ch = 0xc7ccd6, dk = 0x23262e, ts = look.tyre;
  // Karosserie je Typ
  switch (ki) {
    case 0:
      B.box([0, 0.62, -0.2], [1.5, 0.5, 2.8]).box([0, 0.52, 1.55], [1.1, 0.34, 1.2]).box([0, 0.58, 2.15], [0.8, 0.24, 0.5]).box([-1.0, 0.55, -0.2], [0.45, 0.4, 1.5]).box([1.0, 0.55, -0.2], [0.45, 0.4, 1.5]);
      D.box([0, 1.05, -0.85], [0.9, 0.55, 0.2], dk).box([0, 0.45, 2.45], [1.0, 0.18, 0.2], 0x333844).cyl([-0.4, 0.7, -1.6], 0.1, 0.1, 0.35, dk, [PI2, 0, 0], 6).cyl([0.4, 0.7, -1.6], 0.1, 0.1, 0.35, dk, [PI2, 0, 0], 6);
      G.box([-0.35, 0.62, 2.42], [0.25, 0.14, 0.1], 0xfff3b0).box([0.35, 0.62, 2.42], [0.25, 0.14, 0.1], 0xfff3b0).box([-0.55, 0.7, -1.62], [0.3, 0.12, 0.06], 0xff2020).box([0.55, 0.7, -1.62], [0.3, 0.12, 0.06], 0xff2020); break;
    case 1:
      B.sph([0, 0.85, 0], 1.1, 0xffffff, [1.0, 0.8, 1.5], 12); D.box([0, 1.3, 0.7], [0.8, 0.4, 0.06], 0x9fd8ff, [-0.5, 0, 0]).box([0, 0.42, 1.6], [1.4, 0.14, 0.16], ch).box([0, 0.42, -1.55], [1.3, 0.14, 0.16], ch);
      G.sph([-0.6, 0.95, 1.5], 0.22, 0xfff3b0, null, 6).sph([0.6, 0.95, 1.5], 0.22, 0xfff3b0, null, 6).sph([-0.55, 0.85, -1.55], 0.15, 0xff2020, null, 5).sph([0.55, 0.85, -1.55], 0.15, 0xff2020, null, 5); break;
    case 2:
      B.box([0, 0.8, 0], [2.0, 0.9, 2.9]).box([0, 1.3, 0.9], [1.5, 0.35, 1.1]);
      D.box([0, 0.55, 1.55], [2.1, 0.35, 0.3], 0x2b2f38).box([-0.6, 1.6, -0.7], [0.1, 1.2, 0.1], ch).box([0.6, 1.6, -0.7], [0.1, 1.2, 0.1], ch).box([0, 2.15, -0.7], [1.3, 0.1, 0.1], ch).cyl([-0.75, 1.4, -1.35], 0.13, 0.13, 1.0, 0x7d8594, null, 6).cyl([0.75, 1.4, -1.35], 0.13, 0.13, 1.0, 0x7d8594, null, 6).box([0, 0.85, 1.46], [1.2, 0.4, 0.06], 0x15171c);
      G.box([-0.7, 0.95, 1.47], [0.35, 0.2, 0.08], 0xfff3b0).box([0.7, 0.95, 1.47], [0.35, 0.2, 0.08], 0xfff3b0).box([-0.8, 0.95, -1.47], [0.3, 0.15, 0.06], 0xff2020).box([0.8, 0.95, -1.47], [0.3, 0.15, 0.06], 0xff2020); break;
    case 3:
      B.box([0, 0.5, -0.3], [0.95, 0.4, 3.0]).cone([0, 0.5, 1.9], 0.5, 1.8, 0xffffff, [PI2, 0, 0], 8).box([-0.7, 0.45, -0.3], [0.35, 0.28, 1.8]).box([0.7, 0.45, -0.3], [0.35, 0.28, 1.8]);
      D.box([0, 0.3, 2.5], [2.3, 0.07, 0.5], dk).box([-1.15, 0.4, 2.5], [0.06, 0.3, 0.5], dk).box([1.15, 0.4, 2.5], [0.06, 0.3, 0.5], dk).box([0, 1.15, -1.9], [2.0, 0.08, 0.55], dk).box([-0.5, 0.8, -1.9], [0.08, 0.6, 0.1], dk).box([0.5, 0.8, -1.9], [0.08, 0.6, 0.1], dk);
      G.box([0, 0.6, -1.85], [0.5, 0.1, 0.05], 0xff2020).sph([0, 0.5, 2.8], 0.12, 0xfff3b0, null, 5); break;
    case 4:
      D.box([0, 0.75, 0], [1.2, 0.28, 2.6], dk).box([-0.6, 1.55, -0.45], [0.07, 1.0, 0.07], ch).box([0.6, 1.55, -0.45], [0.07, 1.0, 0.07], ch).box([-0.6, 1.55, 0.35], [0.07, 1.0, 0.07], ch).box([0.6, 1.55, 0.35], [0.07, 1.0, 0.07], ch).box([-0.6, 2.05, -0.05], [0.07, 0.07, 0.9], ch).box([0.6, 2.05, -0.05], [0.07, 0.07, 0.9], ch).box([0, 2.05, -0.45], [1.2, 0.07, 0.07], ch).cyl([0, 1.0, -1.55], 0.5, 0.5, 0.3, 0x1b1b1f, [PI2, 0, 0], 10);
      B.box([0, 1.0, 0.95], [1.1, 0.4, 1.0]).box([-1.15, 1.05, 1.0], [0.5, 0.1, 1.1]).box([1.15, 1.05, 1.0], [0.5, 0.1, 1.1]).box([-1.15, 1.05, -1.0], [0.5, 0.1, 1.1]).box([1.15, 1.05, -1.0], [0.5, 0.1, 1.1]);
      G.sph([-0.4, 1.05, 1.5], 0.16, 0xfff3b0, null, 6).sph([0.4, 1.05, 1.5], 0.16, 0xfff3b0, null, 6); break;
    default:
      B.cyl([0, 0.8, 0], 0.58, 0.58, 3.2, 0xffffff, [PI2, 0, 0], 12).cone([0, 0.8, 2.0], 0.58, 1.3, 0xffffff, [PI2, 0, 0], 12).box([0, 1.1, -1.5], [0.1, 0.9, 0.8]).box([-0.75, 0.7, -1.4], [0.7, 0.08, 0.7]).box([0.75, 0.7, -1.4], [0.7, 0.08, 0.7]);
      D.sph([0, 1.2, 0.35], 0.5, 0x9fe8ff, [0.8, 0.6, 1.4], 8).cyl([0, 0.8, 0.9], 0.6, 0.6, 0.3, 0xf2f2f2, [PI2, 0, 0], 12);
      G.sph([0, 0.8, -1.75], 0.3, 0xff8a1f, null, 6); break;
  }
  // Räder + Felgen
  const wr = d.wr * (ts.big || 1);
  for (const sx of [-1, 1]) for (const z of [d.zf, d.zb]) {
    const x = sx * d.wx, xo = x + sx * (d.ww / 2 + 0.015);
    D.cyl([x, wr, z], wr, wr, d.ww + (ts.big ? 0.12 : 0), ts.tire, [0, 0, PI2], 10);
    if (ts.ring) D.cyl([xo, wr, z], wr * 0.82, wr * 0.82, 0.03, ts.ring, [0, 0, PI2], 10);
    switch (look.rim.id) {
      case 'spoke': for (let a = 0; a < 4; a++) D.box([xo, wr, z], [0.05, wr * 1.45, 0.06], 0xd5dae6, [a * Math.PI / 4, 0, 0]); D.cyl([xo, wr, z], wr * 0.2, wr * 0.2, 0.07, 0x444a58, [0, 0, PI2], 6); break;
      case 'star': for (let a = 0; a < 5; a++) D.box([xo, wr, z], [0.05, wr * 1.5, 0.1], 0xe8c040, [a * Math.PI * 2 / 10, 0, 0]); D.cyl([xo, wr, z], wr * 0.2, wr * 0.2, 0.07, 0x444a58, [0, 0, PI2], 6); break;
      case 'disc': D.cyl([xo, wr, z], wr * 0.74, wr * 0.74, 0.05, 0xdfe4ee, [0, 0, PI2], 10); D.cyl([xo, wr, z], wr * 0.2, wr * 0.2, 0.09, 0x444a58, [0, 0, PI2], 6); break;
      case 'neon': D.cyl([xo, wr, z], wr * 0.5, wr * 0.5, 0.05, 0x20202a, [0, 0, PI2], 10); G.tor([xo + sx * 0.02, wr, z], wr * 0.62, 0.06, 0x19e6ff, [0, PI2, 0], 12); break;
      default: D.cyl([xo, wr, z], wr * 0.48, wr * 0.48, 0.05, 0xaab0bd, [0, 0, PI2], 8);
    }
  }
  // Spoiler
  const sp = look.spoil.id, sy = d.spY, sz = d.rz + 0.1, sc = look.col.mode === 'rainbow' ? 0xffffff : look.col.hex;
  if (sp !== 'none') {
    const tall = sp !== 'small', h = tall ? 0.9 : 0.4;
    D.box([-0.5, sy + h / 2, sz], [0.07, h, 0.1], dk).box([0.5, sy + h / 2, sz], [0.07, h, 0.1], dk).box([0, sy + h, sz], [tall ? 1.7 : 1.5, 0.08, tall ? 0.5 : 0.42], sc).box([-0.85, sy + h + 0.1, sz], [0.05, 0.28, 0.5], dk).box([0.85, sy + h + 0.1, sz], [0.05, 0.28, 0.5], dk);
    if (sp === 'dual') D.box([0, sy + h * 0.55, sz + 0.12], [1.6, 0.07, 0.38], sc);
  }
  // Fahrer
  addDriver(D, G, look.skin, d.sy, d.sz);
  return { B, D, G, dim: d };
}
function addDriver(D, G, sk, y, z) {
  const hy = y + 0.78, st = sk.suit, hm = sk.helm, pc = sk.pc, vis = 0x16202e;
  D.box([0, y + 0.3, z], [0.66, 0.6, 0.42], st).box([-0.4, y + 0.38, z + 0.32], [0.14, 0.14, 0.5], st).box([0.4, y + 0.38, z + 0.32], [0.14, 0.14, 0.5], st).tor([0, y + 0.62, z + 0.66], 0.22, 0.035, 0x15171c, [0.9, 0, 0], 10);
  switch (sk.pat) {
    case 'astro': D.sph([0, hy, z], 0.47, hm, null, 10).sph([0, hy + 0.02, z + 0.2], 0.33, pc, [1, 0.8, 0.85], 8).cyl([0.3, hy + 0.6, z], 0.02, 0.02, 0.4, 0xaaaaaa, null, 4); G.sph([0.3, hy + 0.82, z], 0.06, 0xff3030, null, 4); break;
    case 'robot': D.box([0, hy, z], [0.64, 0.56, 0.62], hm).cyl([0, hy + 0.5, z], 0.02, 0.02, 0.4, 0x888888, null, 4); G.box([-0.15, hy + 0.04, z + 0.32], [0.14, 0.1, 0.04], pc).box([0.15, hy + 0.04, z + 0.32], [0.14, 0.1, 0.04], pc).sph([0, hy + 0.72, z], 0.07, 0xff3030, null, 4); break;
    case 'king': D.sph([0, hy, z], 0.37, hm, null, 9).box([0, hy + 0.04, z + 0.28], [0.46, 0.14, 0.2], vis).cyl([0, hy + 0.36, z], 0.27, 0.27, 0.12, pc, null, 8); for (let a = 0; a < 5; a++) D.cone([Math.cos(a * 1.2566) * 0.22, hy + 0.55, z + Math.sin(a * 1.2566) * 0.22], 0.08, 0.3, pc, null, 4); break;
    case 'knight': D.sph([0, hy, z], 0.38, hm, null, 9).box([0, hy + 0.04, z + 0.3], [0.44, 0.07, 0.16], vis).cone([0, hy + 0.5, z - 0.05], 0.11, 0.5, pc, [-0.35, 0, 0], 5); break;
    case 'ninja': D.sph([0, hy, z], 0.37, hm, null, 9).cyl([0, hy + 0.08, z], 0.385, 0.385, 0.11, pc, null, 9).box([0, hy + 0.05, z + 0.3], [0.4, 0.08, 0.1], 0xffffff).box([0, hy + 0.08, z - 0.5], [0.08, 0.08, 0.42], pc); break;
    case 'skull': D.sph([0, hy, z], 0.37, hm, null, 9).box([0, hy + 0.03, z + 0.28], [0.46, 0.14, 0.2], vis).cyl([0, hy + 0.26, z], 0.375, 0.375, 0.13, 0xb81d1d, null, 9).sph([0, hy - 0.02, z + 0.34], 0.1, pc, null, 5); break;
    case 'checker': D.sph([0, hy, z], 0.37, hm, null, 9).box([0, hy + 0.03, z + 0.28], [0.46, 0.14, 0.2], vis); for (let k = 0; k < 4; k++) for (const sx of [-1, 1]) D.box([sx * 0.33, hy + (k % 2 ? 0.1 : -0.1), z + (k < 2 ? 0.12 : -0.12)], [0.09, 0.12, 0.12], pc); break;
    case 'bolt': D.sph([0, hy, z], 0.37, hm, null, 9).box([0, hy + 0.03, z + 0.28], [0.46, 0.14, 0.2], vis); for (const sx of [-1, 1]) { D.box([sx * 0.34, hy + 0.1, z], [0.05, 0.22, 0.07], pc, [0, 0, sx * 0.5]); D.box([sx * 0.33, hy - 0.08, z], [0.05, 0.2, 0.07], pc, [0, 0, -sx * 0.5]); } break;
    default: D.sph([0, hy, z], 0.37, hm, null, 9).box([0, hy + 0.03, z + 0.28], [0.46, 0.14, 0.2], vis).box([0, hy + 0.35, z], [0.1, 0.06, 0.62], pc);
  }
}
let UGT = null; function ugTex() { if (UGT) return UGT; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(0.55, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); UGT = new THREE.CanvasTexture(c); UGT.userData = { shared: 1 }; return UGT; }
const SHIELD_GEO = new THREE.SphereGeometry(2.4, 12, 8); SHIELD_GEO.userData = { shared: 1 };
function buildKart(look, opt) {
  opt = opt || {}; const { B, D, G, dim } = buildKartGeo(look), col = look.col;
  const bodyMat = col.mode === 'metal' ? new THREE.MeshPhongMaterial({ vertexColors: true, color: col.hex, shininess: 90, specular: 0xffffff, emissive: new THREE.Color(col.hex).multiplyScalar(0.18) }) : new THREE.MeshLambertMaterial({ vertexColors: true, color: col.hex, emissive: new THREE.Color(col.hex).multiplyScalar(0.12) });
  const detMat = new THREE.MeshLambertMaterial({ vertexColors: true }), glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const root = new THREE.Group(), tilt = new THREE.Group(); root.add(tilt);
  const body = B.mesh(bodyMat), det = D.mesh(detMat); tilt.add(body, det); let glow = null; if (G.i.length) { glow = G.mesh(glowMat); tilt.add(glow); }
  // Flammen
  let fl = null, flMat = null;
  if (look.flame.id !== 'none') { const F = new MG(); for (const sx of [-0.4, 0.4]) { F.cone([sx, 0, -0.5], 0.2, 1.0, look.flame.hex, [-PI2, 0, 0], 6); F.cone([sx, 0, -0.35], 0.1, 0.7, look.flame.hex2, [-PI2, 0, 0], 6); } flMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }); fl = F.mesh(flMat); fl.position.set(0, 0.7, dim.rz); fl.visible = false; tilt.add(fl); }
  // Unterbodenlicht
  let ug = null, ugMat = null;
  if (look.glow.id !== 'none') { ugMat = new THREE.MeshBasicMaterial({ color: look.glow.hex, map: ugTex(), transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }); ug = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 4.3), ugMat); ug.rotation.x = -PI2; ug.position.y = 0.1; ug.frustumCulled = false; tilt.add(ug); }
  const shMat = new THREE.MeshBasicMaterial({ color: 0x4da3ff, transparent: true, opacity: 0.28, depthWrite: false }); shMat.userData = {}; const shield = new THREE.Mesh(SHIELD_GEO, shMat); shield.position.y = 1; shield.visible = false; shield.userData.shared = 1; tilt.add(shield);
  root.userData = { dim, ghostMats: [bodyMat, detMat, glowMat, ugMat].filter(Boolean) };
  return { root, tilt, body, det, glow, fl, ug, shield, bodyMat, detMat, glowMat, flMat, ugMat, shMat, look, dim, ghost: false,
    setGhost(on) { if (this.ghost === on) return; this.ghost = on; for (const m of root.userData.ghostMats) { m.transparent = on; m.opacity = on ? 0.35 : 1; m.depthWrite = !on; m.needsUpdate = true; } },
    dispose() { disposeObj(root); } };
}

// ---- Rennsimulation ---------------------------------------------------------------------------------------------------------
let R = null; // aktuelles Rennen
const GRAV = 28, AINAMES = ['Blitz-Berta', 'Turbo-Tom', 'Nitro-Nina', 'Gizmo', 'Pixel-Pete', 'Rocky', 'Miss Mila', 'Dr. Drift', 'Kuno Kurve', 'Lilo Gas'];
const DIFFS = [{ id: 0, n: ['Leicht', 'Easy'], skill: 0.86, rb: 0.03, sc: 0.12, item: 0.5 }, { id: 1, n: ['Mittel', 'Medium'], skill: 0.94, rb: 0.05, sc: 0.35, item: 0.8 }, { id: 2, n: ['Schwer', 'Hard'], skill: 1.0, rb: 0.07, sc: 0.6, item: 1 }];
function statOf(look) {
  const k = look.kart, t = look.tyre; return { acc: k.acc * (1 + (t.acc || 0)), vmax: k.vmax, turn: k.turn * (1 + (t.turn || 0)), w: k.w, off: Math.min(0.85, (k.off || 0.5) + (t.off || 0)), grip: 1 + (t.grip || 0) };
}
function newKart(R, idx, name, look, isPlayer, slot) {
  const T = R.T, st = statOf(look), arc = T.L - (8 + 6.5 * Math.floor(slot / 2)), lat = slot % 2 ? 3.6 : -3.6, p = pathPt(T, -1, arc, lat);
  const k = { i: idx, name, look, st, isPlayer, slot, x: p.x, z: p.z, hdg: p.hd, vx: 0, vz: 0, vF: 0, vL: 0, y: 0, vy: 0, steer: 0, in: { thr: 0, steer: 0, drift: false, item: false }, drift: { on: false, dir: 0, t: 0, lvl: 0 },
    boostT: 0, stunT: 0, spinV: 0, flipT: 0, invT: 0, slowT: 0, shieldT: 0, ghostT: 0, magnetT: 0, fallT: 0, item: null, itemAge: 0, rollT: 0, rollId: null, rp: null,
    P: arc / T.ds - T.N, lap: 0, cpNext: 1, fin: null, finPos: 0, lapT0: 0, lapTimes: [], coins: 0, coinsLap: 0, hits: 0, hitsTaken: 0, itemsUsed: 0, jumps: 0, scDone: false, scMax: 0, q: {}, rank: slot + 1, stuck: 0, bumpT: 0, vcap: 1, rank0: slot + 1, lastSafe: null, wrong: 0, auto: false, blocked: 0,
    ai: { lane: rnd(-0.5, 0.5), cur: 0, route: -1, dec: -1, scT: 0, skill: 1, react: rnd(0.6, 2.2), mine: 0 } };
  k.hdg = p.hd; queryRoad(T, k.x, k.z, ((k.P % T.N) + T.N) % T.N, k.q); k.Pmod = k.P; return k;
}
const placeKart = (R, k, route, arc, lat) => { const p = pathPt(R.T, route, arc, lat); k.x = p.x; k.z = p.z; k.hdg = p.hd; k.vx = k.vz = 0; k.vF = k.vL = 0; k.y = 0; k.vy = 0; k.drift.on = false; k.drift.t = 0; k.stunT = 0; k.flipT = 0; k.rp = null; k.fallT = 0; };
function respawnMain(R, k, s) { // zurück auf die Hauptstrecke (z.B. nach Sturz oder R-Taste)
  const T = R.T, N = T.N; s = ((s % N) + N) % N; const lap = Math.floor(k.P / N); const same = k.P - lap * N; let nP = lap * N + s; if (nP - k.P > N / 2) nP -= N; else if (k.P - nP > N / 2) nP += N;
  placeKart(R, k, -1, s * T.ds, 0); k.P = nP; queryRoad(T, k.x, k.z, s, k.q); k.invT = 2; k.ghostBlink = 2; k.ai.route = -1; k.stuck = 0;
}
function readInput(R, k) {
  const I = k.in, K = R.keys, T = R.touch, gp = R.pad; I.drift = !!(K.ShiftLeft || K.ShiftRight || T.drift || gp.drift);
  const gas = K.KeyW || K.ArrowUp || T.gas || gp.gas, br = K.KeyS || K.ArrowDown || T.brake || gp.brake, l = K.KeyA || K.ArrowLeft || T.left, r = K.KeyD || K.ArrowRight || T.right;
  I.thr = (gas ? 1 : 0) - (br ? 1 : 0); I.steer = (r ? 1 : 0) - (l ? 1 : 0) + gp.steer; I.steer = cl(I.steer, -1, 1); I.back = !!br;
}
// ---- Treffer ------------------------------------------------------------------------------------------------------------------
function hitKart(R, k, type, src) {
  if (k.fallT > 0 || k.ghostT > 0 || (k.fin && type !== 'slow' && false)) return 0;
  if (type !== 'slow' && k.invT > 0) return 0;
  if (k.shieldT > 0) { k.shieldT = 0; if (src && src !== k) src.blocked++; fxRing(R, k.x, k.z, 0x4da3ff); if (k.isPlayer || (src && src.isPlayer)) { SND.play('pop'); hudMsg(k.isPlayer ? CZ('Schild hat geblockt!', 'Shield blocked it!') : CZ(k.name + ' war geschützt', k.name + ' was shielded'), 'ok'); } return 0; }
  const real = src && src !== k; // echter Item-Treffer eines anderen Fahrers
  if (type === 'slow') k.slowT = 3.6;
  else if (type === 'spin') { k.stunT = 1.05; k.spinV = (Math.random() < 0.5 ? -1 : 1) * 11; k.vx *= 0.35; k.vz *= 0.35; k.invT = 2.2; }
  else { k.stunT = 1.5; k.spinV = (Math.random() < 0.5 ? -1 : 1) * 9; k.vy = 10; k.y = Math.max(k.y, 0.02); k.flipT = 1.5; k.vx *= 0.12; k.vz *= 0.12; k.invT = 2.8; }
  k.drift.on = false; k.drift.t = 0; if (type !== 'slow') k.boostT = 0;
  if (real) { src.hits++; k.hitsTaken++; }
  if (k.isPlayer) { if (real) R.slowmo = 0.75; R.flash = type === 'slow' ? 'rgba(200,240,255,.5)' : 'rgba(255,60,40,.38)'; R.shake = 1; SND.play(type === 'slow' ? 'bolt' : 'hit'); hudMsg(real ? CZ('Getroffen von ' + src.name + '!', 'Hit by ' + src.name + '!') : (type === 'slow' ? CZ('Blitz!', 'Zapped!') : CZ('Autsch!', 'Ouch!')), 'bad'); }
  else if (real && src.isPlayer) { SND.play('hit'); hudMsg(CZ('Treffer auf ' + k.name + '!', 'Hit on ' + k.name + '!'), 'ok'); }
  return 1;
}
function exploded(R, x, z, rad, src, ownerImmune, type) {
  fxBoom(R, x, z, rad);
  for (const k of R.karts) { if (ownerImmune && k === src) continue; if (Math.hypot(k.x - x, k.z - z) < rad + 1 && k.y < 3) hitKart(R, k, type || 'hit', src); }
  const pl = R.player; if (Math.hypot(pl.x - x, pl.z - z) < 70) { SND.play('boom'); R.shake = Math.max(R.shake, 0.5); }
}
// ---- Items --------------------------------------------------------------------------------------------------------------------
function rollItemFor(R, k) {
  const n = R.karts.length, t = n > 1 ? (k.rank - 1) / (n - 1) : 0; let tot = 0; const w = ITEM_IDS.map(id => { const [a, b] = ITEM_W[id], v = lerp(a, b, t); tot += v; return v; });
  let r = Math.random() * tot; for (let i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) return ITEM_IDS[i]; } return 'banana';
}
function giveItem(R, k, id) { k.item = id; k.itemAge = 0; k.rollT = 0; }
function aheadTarget(R, k) { let best = null, bd = 1e9; for (const o of R.karts) { if (o === k || o.fin) continue; const d = o.P - k.P; if (d > 0 && d < bd) { bd = d; best = o; } } return best; }
function addProj(R, type, k, x, z, y, vx, vz, vy, extra) { const p = Object.assign({ type, owner: k, x, z, y, vx, vz, vy: vy || 0, t: 0, s: k.q.s || 0, dead: false }, extra || {}); R.proj.push(p); R.projNew = true; return p; }
function useItem(R, k, back) {
  if (!k.item || k.rollT > 0 || k.stunT > 0 || k.fallT > 0) return false;
  const id = k.item; k.item = null; k.itemAge = 0; const fx = Math.sin(k.hdg), fz = Math.cos(k.hdg), sp = Math.max(k.vF, 8);
  if (id !== 'mystery') { k.itemsUsed++; R.itemsUsed += k.isPlayer ? 1 : 0; }
  const me = k.isPlayer;
  switch (id) {
    case 'turbo': k.boostT = Math.max(k.boostT, 2.2); if (me) { SND.play('boost'); R.fovK = 1; } for (let i = 0; i < 14; i++) emit(R, k.x - fx * 2, 0.6, k.z - fz * 2, -fx * 14 + rnd(-3, 3), rnd(0, 3), -fz * 14 + rnd(-3, 3), 0.5, 1, 0.8, 0.2); break;
    case 'shield': k.shieldT = 10; if (me) SND.play('shield'); break;
    case 'ghost': k.ghostT = 5; if (me) SND.play('ghost'); break;
    case 'magnet': k.magnetT = 9; if (me) SND.play('magnet'); break;
    case 'bolt': if (me) { SND.play('bolt'); R.flash = 'rgba(255,255,255,.7)'; } for (const o of R.karts) if (o !== k) { if (o.isPlayer) { SND.play('bolt'); R.flash = 'rgba(255,255,255,.8)'; } hitKart(R, o, 'slow', k); } hudMsgFor(R, k, CZ('BLITZ!', 'LIGHTNING!')); break;
    case 'bomb': { const dir = back ? -1 : 1; addProj(R, 'bomb', k, k.x + fx * 2.6 * dir, k.z + fz * 2.6 * dir, 1.0, fx * dir * (back ? 22 : sp + 34) + (back ? k.vx : 0) * 0.3, fz * dir * (back ? 22 : sp + 34) + (back ? k.vz : 0) * 0.3, 11); if (me) SND.play('throw'); break; }
    case 'rocket': { const tg = aheadTarget(R, k); addProj(R, 'rocket', k, k.x + fx * 2.8, k.z + fz * 2.8, 0.9, 0, 0, 0, { ang: k.hdg, target: tg, spd: 88 }); if (me) SND.play('rocket'); break; }
    case 'banana': addProj(R, 'banana', k, k.x - fx * 3.2, k.z - fz * 3.2, 0, 0, 0, 0, { life: 40 }); if (me) SND.play('drop'); break;
    case 'mine': addProj(R, 'mine', k, k.x - fx * 3.6, k.z - fz * 3.6, 0, 0, 0, 0, { life: 50 }); if (me) SND.play('drop'); break;
    case 'mystery': { const pool = ITEM_IDS.filter(x => x !== 'mystery'); const nid = pool[Math.floor(Math.random() * pool.length)]; k.item = nid; k.itemAge = 0; k.rollT = 0.45; k.rollId = nid; k.mystery = true; if (me) { SND.play('box'); hudMsg(CZ('Zufallsbox: ', 'Mystery box: ') + nameOf(ITEMS[nid]), 'ok'); } break; }
  }
  R.log.push([R.raceT, k.name, id]); return true;
}
const hudMsgFor = (R, k, t) => { if (k.isPlayer) hudMsg(t, 'ok'); };
function updateProj(R, dt) {
  const T = R.T;
  for (const p of R.proj) {
    p.t += dt; const own = p.owner;
    if (p.type === 'bomb') {
      p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; p.vy -= GRAV * dt; let hit = p.y <= 0;
      if (!hit && p.t > 0.2) for (const k of R.karts) if (k !== own && Math.hypot(k.x - p.x, k.z - p.z) < 2.3 && Math.abs(k.y + 0.6 - p.y) < 2.2) { hit = true; break; }
      if (hit) { p.dead = true; exploded(R, p.x, p.z, 7, own, true); }
    } else if (p.type === 'rocket') {
      const tg = p.target && !p.target.fin ? p.target : null;
      if (tg) { const des = Math.atan2(tg.x - p.x, tg.z - p.z), d = wrapA(des - p.ang); p.ang += cl(d, -3.4 * dt, 3.4 * dt); }
      p.x += Math.sin(p.ang) * p.spd * dt; p.z += Math.cos(p.ang) * p.spd * dt; p.y = 0.9 + Math.sin(p.t * 20) * 0.1;
      if (Math.random() < 0.7) emit(R, p.x - Math.sin(p.ang) * 1.4, 0.9, p.z - Math.cos(p.ang) * 1.4, rnd(-1, 1), rnd(0, 2), rnd(-1, 1), 0.35, 1, 0.55, 0.15);
      const q = queryRoad(T, p.x, p.z, p.s, R.tmpQ || (R.tmpQ = {})); p.s = q.s;
      let hit = q.d > q.limit + 1 || p.t > 7;
      if (!hit) for (const k of R.karts) if (k !== own && k.ghostT <= 0 && Math.hypot(k.x - p.x, k.z - p.z) < 2.4 && k.y < 2.5) { hit = true; break; }
      if (hit) { p.dead = true; exploded(R, p.x, p.z, 3.6, own, true); }
    } else { // Banane / Mine liegen herum
      p.life -= dt; const arm = p.type === 'mine' ? 0.9 : 0.45; if (p.life <= 0) p.dead = true;
      if (!p.dead && p.t > arm) for (const k of R.karts) {
        if (k === own && p.t < 1.6) continue; if (k.y > 1.2 || k.ghostT > 0) continue;
        if (Math.hypot(k.x - p.x, k.z - p.z) < (p.type === 'mine' ? 2.8 : 1.9)) { p.dead = true; if (p.type === 'mine') exploded(R, p.x, p.z, 5.5, own, false); else { hitKart(R, k, 'spin', own); fxRing(R, p.x, p.z, 0xffe14d); } break; }
      }
    }
  }
  if (R.proj.some(p => p.dead)) { R.proj = R.proj.filter(p => !p.dead); R.projNew = true; }
}
// ---- KI -----------------------------------------------------------------------------------------------------------------------
function aiControl(R, k, dt) {
  const T = R.T, a = k.ai, q = k.q, I = k.in, st = k.st, N = T.N, W = T.W;
  const spd = Math.max(k.vF, 0), look = 11 + spd * 0.42;
  // Abkürzung wählen (nur auf der Hauptstrecke kurz vor dem Eingang, nur mit genug Tempo)
  if (a.route < 0 && q.route < 0) for (const sc of T.sc) {
    const ahead = ((sc.sA - q.s) % N + N) % N; const lap = Math.floor(k.P / N) + ':' + sc.i;
    if (ahead > 4 && ahead < 22 && a.dec !== lap) { a.dec = lap; if (Math.random() < R.df.sc && k.vF > st.vmax * 0.8 && !k.stunT && (k.isPlayer || R.phase === 'race') && R.karts.indexOf(k) >= 0) { a.route = sc.i; a.scT = 0; } }
  }
  let route = -1, arc = q.arc, tl = look, desLat;
  if (a.route >= 0) { const sc = T.sc[a.route]; a.scT += dt; if (q.route === a.route) { route = a.route; if (q.arc > sc.L - 6) a.route = -1; } else if (a.scT > 4 && q.route < 0) a.route = -1; else route = -2; }
  let tgt;
  if (route === -2) { const sc = T.sc[a.route]; tgt = pathPt(T, a.route, 6, 0); } // Anfahrt zum Eingang
  else if (route >= 0) { const sc = T.sc[route]; // Auf der Abkürzung: gerade durch, Rampe voll treffen
    tgt = pathPt(T, route, Math.min(sc.L, q.arc + look), cl(-q.lat * 0.5, -2, 2)); }
  else {
    // Seitenlage: Hindernisse umfahren, Würfeln folgen
    desLat = a.lane * (W - 4);
    for (const b of R.blkInfo) { const ds = ((b.s - q.s) % N + N) % N * T.ds; if (ds > 1 && ds < 50 + spd * 0.4 && Math.abs(b.lat - desLat) < b.r + 3.4) desLat = b.lat > 0 ? b.lat - b.r - 3.4 : b.lat + b.r + 3.4; }
    for (const z of R.zoneInfo) { const ds = ((z.s - q.s) % N + N) % N * T.ds; if (ds > -z.len / 2 && ds < 50 + spd * 0.4 && Math.abs(z.c - desLat) < z.hw + 1.5) { desLat = z.c > 0 ? z.c - z.hw - 1.8 : z.c + z.hw + 1.8; } }
    if (!k.item && k.rollT <= 0 && R.df.item > 0.6) for (const b of T.boxes) { if (!b.on) continue; const ds = ((b.s - q.s) % N + N) % N * T.ds; if (ds > 6 && ds < 60 && b.sc == null && Math.abs(b.lat - desLat) < 8) { desLat = b.lat; break; } }
    desLat = cl(desLat, -(W - 2.5), W - 2.5); a.cur += (desLat - a.cur) * Math.min(1, dt * 3);
    tgt = pathPt(T, -1, q.arc + look, a.cur);
  }
  const des = Math.atan2(tgt.x - k.x, tgt.z - k.z), err = wrapA(des - k.hdg); I.steer = cl(err * 2.6, -1, 1);
  // Tempo nach Kurvenkrümmung
  let km = 0; if (route < 0 || route === -2) for (let j = 0; j < 22; j += 3) km = Math.max(km, Math.abs(T.curv[Math.floor(q.s + 3 + j * (1 + spd / 40)) % N])); const vsafe = km > 1e-4 ? Math.sqrt(58 / km) : 999;
  const vt = Math.min(st.vmax * 1.5, vsafe * (R.df.id === 2 ? 1.05 : 1)), v = k.vF;
  I.thr = Math.abs(err) > 1.2 ? 0.4 : (v < vt - 1 ? 1 : (v > vt + 9 ? -1 : 0.25)); I.drift = false;
  // Rubber-Banding (leicht): zurückliegende KI etwas schneller, weit vorn liegende etwas langsamer
  let rb = 0; if (!R.finishedPlayer) { rb = cl((R.player.P - k.P) / (0.5 * N), -1, 1); } k.vcap = a.skill * (1 + R.df.rb * (rb > 0 ? rb : rb * 0.8));
  if (route >= 0) k.vcap = Math.max(k.vcap, 0.97); // auf der Abkürzung genug Tempo für den Sprung
  // Festhänger lösen
  if (R.phase === 'race' && !k.fin && v < 3 && !k.stunT && !k.fallT && k.y <= 0.01) { k.stuck += dt; if (k.stuck > 2.4) respawnMain(R, k, q.s); } else k.stuck = 0;
  aiItems(R, k, dt);
}
function aiItems(R, k, dt) {
  if (!k.item || k.rollT > 0 || k.stunT > 0 || k.fin) return; k.itemAge += dt; if (k.itemAge < k.ai.react) return;
  const id = k.item, T = R.T; let use = false, back = false;
  const near = (dir, rng, cone) => R.karts.some(o => { if (o === k || o.fin) return false; const dx = o.x - k.x, dz = o.z - k.z, d = Math.hypot(dx, dz); if (d > rng || d < 4) return false; const ang = wrapA(Math.atan2(dx, dz) - k.hdg + (dir < 0 ? Math.PI : 0)); return Math.abs(ang) < cone; });
  const straight = Math.abs(T.curv[Math.floor(k.q.s) % T.N]) < 0.004;
  switch (id) {
    case 'turbo': use = straight || k.itemAge > 5; break;
    case 'shield': use = R.proj.some(p => p.owner !== k && Math.hypot(p.x - k.x, p.z - k.z) < 30) || k.itemAge > 6; break;
    case 'ghost': use = R.proj.some(p => p.owner !== k && p.type === 'rocket' && p.target === k && Math.hypot(p.x - k.x, p.z - k.z) < 45) || k.itemAge > 7; break;
    case 'magnet': use = true; break;
    case 'bolt': use = k.rank > 2 || k.itemAge > 3; break;
    case 'mystery': use = true; break;
    case 'rocket': use = near(1, 130, 0.5) || k.itemAge > 7; break;
    case 'bomb': if (near(1, 45, 0.35)) use = true; else if (near(-1, 28, 0.5)) { use = true; back = true; } else if (k.itemAge > 7) use = true; break;
    case 'banana': case 'mine': use = near(-1, 30, 0.45) || k.itemAge > 6; break;
  }
  if (use) useItem(R, k, back);
}

// ---- Partikel-Effekte (Datenseite) ------------------------------------------------------------------------------------------
function emit(R, x, y, z, vx, vy, vz, life, r, g, b) { const P = R.part; if (P.n >= P.max) return; const i = P.n++; P.d[i * 11] = x; P.d[i * 11 + 1] = y; P.d[i * 11 + 2] = z; P.d[i * 11 + 3] = vx; P.d[i * 11 + 4] = vy; P.d[i * 11 + 5] = vz; P.d[i * 11 + 6] = life; P.d[i * 11 + 7] = life; P.d[i * 11 + 8] = r; P.d[i * 11 + 9] = g; P.d[i * 11 + 10] = b; }
function fxBoom(R, x, z, rad) { for (let i = 0; i < 46; i++) { const a = Math.random() * TAU, s = rnd(4, rad * 3.5); emit(R, x, 0.6, z, Math.cos(a) * s, rnd(2, 12), Math.sin(a) * s, rnd(0.4, 0.9), 1, rnd(0.3, 0.8), rnd(0, 0.2)); } R.blasts.push({ x, z, t: 0, rad }); }
function fxRing(R, x, z, c) { const col = new THREE.Color(c); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; emit(R, x, 1, z, Math.cos(a) * 9, 1.5, Math.sin(a) * 9, 0.5, col.r, col.g, col.b); } }
function updatePart(R, dt) { const P = R.part, d = P.d; for (let i = 0; i < P.n;) { const o = i * 11; d[o + 6] -= dt; if (d[o + 6] <= 0) { P.n--; if (i < P.n) for (let j = 0; j < 11; j++) d[o + j] = d[P.n * 11 + j]; continue; } d[o] += d[o + 3] * dt; d[o + 1] += d[o + 4] * dt; d[o + 2] += d[o + 5] * dt; d[o + 4] -= 14 * dt; if (d[o + 1] < 0.05) { d[o + 1] = 0.05; d[o + 4] *= -0.3; } i++; } }

// ---- Ein Schritt für ein Kart --------------------------------------------------------------------------------------------------
function stepKart(R, k, dt) {
  const T = R.T, st = k.st, I = k.in, N = T.N, racing = R.phase === 'race' || R.phase === 'fin';
  if (k.isPlayer && !k.auto) readInput(R, k); else if (racing) aiControl(R, k, dt);
  if (!racing) { if (k.isPlayer && !k.auto && R.phase === 'count' && I.thr > 0 && R.gasT == null) R.gasT = R.pt; I.thr = 0; I.steer = 0; I.drift = false; }
  if (k.frozen) { I.thr = 0; I.steer = 0; I.drift = false; k.vx = 0; k.vz = 0; }
  const locked = k.stunT > 0 || k.fallT > 0; if (locked) { I.thr = 0; I.steer = 0; I.drift = false; }
  k.boostT = Math.max(0, k.boostT - dt); k.stunT = Math.max(0, k.stunT - dt); k.invT = Math.max(0, k.invT - dt); k.slowT = Math.max(0, k.slowT - dt); k.shieldT = Math.max(0, k.shieldT - dt);
  k.ghostT = Math.max(0, k.ghostT - dt); k.magnetT = Math.max(0, k.magnetT - dt); k.flipT = Math.max(0, k.flipT - dt); k.padT = Math.max(0, (k.padT || 0) - dt); k.oilT = Math.max(0, (k.oilT || 0) - dt);
  if (k.rollT > 0) { k.rollT -= dt; if (k.rollT <= 0) { if (!k.mystery) k.item = k.rollId || rollItemFor(R, k); k.mystery = false; k.itemAge = 0; if (k.isPlayer) SND.play('box'); } }
  if (k.isPlayer && !k.auto && I.item && k.item) { useItem(R, k, I.back); } I.item = false;
  const q = k.q; let fx = Math.sin(k.hdg), fz = Math.cos(k.hdg), rx = Math.cos(k.hdg), rz = -Math.sin(k.hdg);
  let vF = k.vx * fx + k.vz * fz, vL = k.vx * rx + k.vz * rz; const air = k.y > 0.02 && !k.rp;
  // Untergrund
  let capMul = 1, grip = 9, accMul = 1, surf = 'road';
  if (!air && k.fallT <= 0) {
    if (q.d > q.half + 0.3) { surf = 'off'; capMul = st.off; grip = 5.5; } else if (q.route >= 0) { surf = 'dirt'; capMul = 0.92; grip = 7; } else grip = 9 * T.grip;
    for (const z of T.zones) { if (z.route !== q.route || z.kind === 'dirt' || q.arc < z.a0 || q.arc > z.a1 || Math.abs(q.lat - z.c) > z.hw) continue;
      switch (z.kind) {
        case 'mud': capMul *= 0.5; grip = Math.min(grip, 6); surf = 'mud'; break; case 'sand': capMul *= 0.58; surf = 'sand'; break;
        case 'ice': grip = 1.0; accMul = 0.6; surf = 'ice'; break;
        case 'oil': if (k.oilT <= 0 && k.ghostT <= 0 && !k.fin) { k.oilT = 2; if (hitKart(R, k, 'spin', null) && k.isPlayer) SND.play('hit'); } break;
        case 'lava': if (k.ghostT <= 0 && k.oilT <= 0) { k.oilT = 2.2; if (hitKart(R, k, 'hit', null)) fxBoom(R, k.x, k.z, 2); } break;
        case 'boost': if (k.padT <= 0) { k.padT = 0.5; k.boostT = Math.max(k.boostT, 1.3); if (k.isPlayer) { SND.play('boost'); R.fovK = 1; } } break;
      } }
  }
  const D = k.drift;
  if (!D.on) { if (I.drift && !k.dPrev && !air && vF > 26 && Math.abs(k.steer) > 0.25 && !locked) { D.on = true; D.dir = Math.sign(k.steer); D.t = 0; D.lvl = 0; k.hop = 0.3; } }
  else if (!I.drift || vF < 16 || locked || (air && k.y > 1)) { if (D.lvl > 0) { k.boostT = Math.max(k.boostT, [0, 0.55, 1.0, 1.5][D.lvl]); if (k.isPlayer) { SND.play('mini'); hudMsg(CZ('Mini-Turbo ' + D.lvl, 'Mini-turbo ' + D.lvl), 'ok'); } R.minis += k.isPlayer ? 1 : 0; } D.on = false; D.t = 0; D.lvl = 0; }
  else { D.t += dt * (0.55 + 0.45 * Math.abs(k.steer) + (Math.sign(k.steer) === D.dir ? 0.35 : 0)); const nl = D.t > 2.7 ? 3 : D.t > 1.7 ? 2 : D.t > 0.85 ? 1 : 0; if (nl > D.lvl) { D.lvl = nl; if (k.isPlayer) SND.play('spark'); } if (Math.random() < 0.5) { const c = [[1, 1, 1], [0.3, 0.6, 1], [1, 0.6, 0.1], [0.8, 0.3, 1]][D.lvl]; emit(R, k.x - fx * 1.2 - rx * D.dir * 0.9, 0.2, k.z - fz * 1.2 - rz * D.dir * 0.9, rnd(-3, 3), rnd(2, 6), rnd(-3, 3), 0.35, c[0], c[1], c[2]); } }
  k.dPrev = I.drift; if (k.hop > 0) k.hop = Math.max(0, k.hop - dt);
  if (D.on) grip = Math.min(grip, 2.4);
  // Tempo
  let vmaxE = st.vmax * capMul * k.vcap; if (k.boostT > 0) vmaxE *= 1.38; if (k.slowT > 0) vmaxE *= 0.55; if (k.ghostT > 0) vmaxE *= 1.04;
  if (!air || k.rp) {
    if (I.thr > 0) { const f = Math.min(Math.max(vF, 0) / vmaxE, 1); let a = st.acc * 1.5 * accMul * (1 - Math.pow(f, 1.5)); if (k.boostT > 0) a += 60; vF += a * dt * I.thr; }
    else if (I.thr < 0) { if (vF > 0.5) vF = Math.max(0, vF - 80 * dt); else vF = Math.max(-16, vF - st.acc * dt); }
    else vF -= Math.sign(vF) * Math.min(Math.abs(vF), (3 + 0.18 * Math.abs(vF)) * dt);
    if (vF > vmaxE) vF -= (vF - vmaxE) * Math.min(1, 3.5 * dt);
    if (surf === 'off') vF *= Math.exp(-0.5 * dt); if (k.stunT > 0) vF *= Math.exp(-3 * dt);
    vL *= Math.exp(-grip * st.grip * dt);
  }
  k.steer += (I.steer - k.steer) * Math.min(1, dt * (D.on ? 6 : 11));
  const sp = Math.abs(vF), sf = cl(sp / 14, 0, 1) * (1 - 0.3 * cl(sp / st.vmax, 0, 1)), dirv = vF >= -0.5 ? 1 : -1; let om = D.on ? (D.dir * 0.95 + k.steer * 0.75) * st.turn * 2.1 * sf : k.steer * st.turn * 2.4 * sf * dirv;
  if (air) om *= 0.3; if (k.stunT > 0) om = k.spinV * Math.min(1, k.stunT / 0.25);
  k.vF = vF; k.vL = vL; k.vx = fx * vF + rx * vL; k.vz = fz * vF + rz * vL;
  if (k.fallT > 0) { k.vx = k.vz = 0; k.fallT -= dt; k.y = -2.5 * Math.min(1, (1.3 - k.fallT) / 0.45); if (k.fallT <= 0) { k.y = 0; respawnMain(R, k, T.sc[k.fallRoute].sA - 4); } return; }
  k.x += k.vx * dt; k.z += k.vz * dt; k.hdg += om * dt;
  // Senkrecht
  if (k.y > 0 || k.vy > 0) { if (!k.rp) { k.y += k.vy * dt; k.vy -= GRAV * dt; if (k.y <= 0 && k.vy <= 0) { k.y = 0; if (k.vy < -8) { if (k.isPlayer) { SND.play('land'); R.shake = Math.max(R.shake, 0.25); } for (let i = 0; i < 8; i++) emit(R, k.x, 0.2, k.z, rnd(-4, 4), rnd(1, 4), rnd(-4, 4), 0.4, 0.8, 0.8, 0.7); } k.vy = 0; k.flipT = 0; } } }
  // Straße abfragen + Begrenzung
  queryRoad(T, k.x, k.z, ((k.P % N) + N) % N, q);
  if (q.d > q.limit) { const ex = q.d - q.limit, nx = (k.x - q.x) / q.d, nz = (k.z - q.z) / q.d; k.x -= nx * ex; k.z -= nz * ex; const vo = k.vx * nx + k.vz * nz; if (vo > 0) { k.vx -= nx * vo * 1.3; k.vz -= nz * vo * 1.3; k.vx *= 0.985; k.vz *= 0.985; if (vo > 14 && k.isPlayer && k.bumpT <= 0) { SND.play('bump'); k.bumpT = 0.3; R.shake = Math.max(R.shake, 0.2); } const th = Math.atan2(q.tx, q.tz); const dd = wrapA(th - k.hdg), dd2 = wrapA(th + Math.PI - k.hdg); k.hdg += (Math.abs(dd) < Math.abs(dd2) ? dd : dd2) * 0.04; } }
  k.bumpT = Math.max(0, k.bumpT - dt);
  // Rampen / Absturz
  let onR = null; if (!air || k.rp) for (const r of T.ramps) { if (r.route !== q.route) continue; const u = q.arc - r.a0; if (u >= 0 && u <= r.len + 0.01 && Math.abs(q.lat) <= r.hw + 1 && k.vF > 6) { onR = r; k.rampU = u; break; } }
  if (onR) { k.rp = onR; k.y = onR.h * k.rampU / onR.len; k.vy = 0; }
  else if (k.rp) { const r = k.rp; k.rp = null; if (q.arc - r.a0 > r.len * 0.8 && q.route === r.route && k.vF > 6) { k.vy = 8.5 + k.vF * 0.15 + (r.route >= 0 ? 1.5 : 0); k.y = r.h; k.jumps++; if (k.isPlayer) { SND.play('jump'); R.jumps++; } } else { k.y = 0; k.vy = 0; } }
  if (q.gap && k.y <= 0.02 && !k.rp && q.d <= q.limit && !k.ghostFly) { k.fallT = 1.3; k.fallRoute = q.route; k.falls = (k.falls || 0) + 1; if (k.isPlayer) { SND.play('splash'); hudMsg(CZ('Abgestürzt!', 'You fell!'), 'bad'); } for (let i = 0; i < 20; i++) emit(R, k.x, 0.3, k.z, rnd(-5, 5), rnd(4, 12), rnd(-5, 5), 0.7, 0.5, 0.8, 1); }
  if (q.route >= 0) { if (!k.onSc) { k.onSc = true; k.scEnter = (k.scEnter || 0) + 1; } } else k.onSc = false;
  // Fortschritt, Prüfpunkte, Runden
  { const base = ((k.P % N) + N) % N; let d = q.s - base; if (d > N / 2) d -= N; else if (d < -N / 2) d += N; k.P += d; k.dP = d; k.wrong = d < -0.01 && k.vF > 5 ? Math.min(k.wrong + dt, 5) : Math.max(0, k.wrong - dt * 2); k.Pmod = k.P; }
  if (q.route >= 0 && T.sc[q.route] && q.arc > T.sc[q.route].L - 4 && k.fallT <= 0 && !k.air && !q.gap) { if (!k.scDone) { k.scDone = true; if (k.isPlayer) { R.scTaken++; hudMsg(CZ('Abkürzung geschafft!', 'Shortcut cleared!'), 'ok'); SND.play('mini'); } } }
  while (k.cpNext < NC && k.P >= k.lap * N + T.cps[k.cpNext]) { k.cpNext++; if (k.isPlayer) R.cpFlash = 1; }
  if (k.cpNext >= NC && k.P >= (k.lap + 1) * N && !k.fin) {
    k.lap++; k.cpNext = 1; const lt = R.raceT - k.lapT0; k.lapT0 = R.raceT; k.lapTimes.push(lt);
    if (k.isPlayer) { if (R.lapMain >= R.T.nMain) R.allCoins = true; R.lapMain = 0; for (const c of T.coins) { c.on = 1; c.x = c.ox; c.z = c.oz; } R.coinDirty = true; }
    if (k.lap >= LAPS) { k.fin = R.raceT; R.finCount++; k.finPos = R.finCount; if (k.isPlayer) { R.phase = 'fin'; R.finT = 0; R.finishedPlayer = true; k.auto = true; k.ai.skill = 0.9; SND.play('fin'); hudMsg(CZ('ZIEL!', 'FINISH!'), 'ok'); } }
    else if (k.isPlayer) { SND.play('lap'); hudMsg(CZ('Runde ' + (k.lap + 1) + ' von ' + LAPS, 'Lap ' + (k.lap + 1) + ' of ' + LAPS) + (k.lap === LAPS - 1 ? CZ(' – LETZTE RUNDE', ' – FINAL LAP') : ''), 'ok'); }
  }
}
// ---- Hindernisse, Fallen, Würfel, Münzen -----------------------------------------------------------------------------------------
function updateWorld(R, dt) {
  const T = R.T, tt = R.t;
  for (const s of T.sweeps) { const o = Math.sin(tt * s.sp + s.ph) * s.amp; s.x = s.px + s.rx * o; s.z = s.pz + s.rz * o; s.o = o; }
  for (const m of T.meteors) { const pre = m.t; m.t += dt; const per = 5.8; const c = m.t % per, cp = pre % per; m.st = c < 2.4 ? 0 : c < 3.6 ? 1 : 2; if (cp < 3.6 && c >= 3.6 && R.phase !== 'intro') exploded(R, m.x, m.z, 5.5, null, false, 'hit'); if (m.st === 1) m.warn = (c - 2.4) / 1.2; }
  for (const b of T.boxes) if (!b.on) { b.t -= dt; if (b.t <= 0) b.on = 1; }
  for (const k of R.karts) {
    // Hindernisse (Blöcke) – schieben aus dem Weg, Treffer = Drehung
    if (k.ghostT <= 0 && k.fallT <= 0 && k.y < 2) {
      for (const b of T.blocks) { const dx = k.x - b.x, dz = k.z - b.z, d = Math.hypot(dx, dz), rr = b.r + 1.2; if (d < rr) { const nx = dx / (d || 1), nz = dz / (d || 1); k.x += nx * (rr - d); k.z += nz * (rr - d); const vo = k.vx * nx + k.vz * nz; if (vo < 0) { k.vx -= nx * vo * 1.5; k.vz -= nz * vo * 1.5; } if (k.invT <= 0 && Math.abs(vo) > 8) { if (hitKart(R, k, 'spin', null) && k.isPlayer) R.obst++; } } }
      for (const s of T.sweeps) { let hit = false; if (s.kind === 'gate') { const lx = (k.x - s.x) * s.rx + (k.z - s.z) * s.rz, lz = (k.x - s.x) * (-s.rz) + (k.z - s.z) * s.rx; hit = Math.abs(lx) < s.hw + 1 && Math.abs(lz) < 1.6; } else hit = Math.hypot(k.x - s.x, k.z - s.z) < s.r + 1.2; if (hit && k.invT <= 0) { if (hitKart(R, k, s.kind === 'gate' ? 'hit' : 'spin', null) && k.isPlayer) R.obst++; } }
    }
    // Würfel
    if (!k.item && k.rollT <= 0 && !k.fin && k.fallT <= 0) for (const b of T.boxes) if (b.on && Math.abs(k.x - b.x) < 2.6 && Math.abs(k.z - b.z) < 2.6 && k.y < 2.5 && Math.hypot(k.x - b.x, k.z - b.z) < 2.7) { b.on = 0; b.t = 4.5; k.rollT = k.isPlayer ? 1.1 : 0.5; k.rollId = rollItemFor(R, k); k.mystery = false; R.boxFlash = b; for (let i = 0; i < 10; i++) emit(R, b.x, 1.4, b.z, rnd(-4, 4), rnd(2, 7), rnd(-4, 4), 0.5, 0.7, 0.5, 1); if (k.isPlayer) SND.play('box'); break; }
    // Münzen (Spieler fährt drüber; Magnet zieht bei jedem Fahrer)
    if (k.isPlayer || k.magnetT > 0) for (const c of T.coins) {
      if (!c.on) continue; let dx = k.x - c.x, dz = k.z - c.z, d = Math.hypot(dx, dz);
      if (k.magnetT > 0 && d < 28 && d > 0.5) { const s2 = Math.min(d, 55 * dt); c.x += dx / d * s2; c.z += dz / d * s2; c.y += (1.2 - c.y) * Math.min(1, dt * 4); dx = k.x - c.x; dz = k.z - c.z; d = Math.hypot(dx, dz); R.coinDirty = true; }
      if (d < 2.4 && Math.abs(k.y + 0.9 - c.y) < 2.6) { c.on = 0; k.coins++; k.coinsLap++; R.coinDirty = true; if (k.isPlayer) { R.coinsGot++; if (c.main) R.lapMain++; SND.play('coin'); } }
    }
  }
  for (const b of R.blasts) b.t += dt; R.blasts = R.blasts.filter(b => b.t < 0.55);
}
function collide(R) {
  const ks = R.karts;
  for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) {
    const a = ks[i], b = ks[j]; if (a.ghostT > 0 || b.ghostT > 0 || a.fallT > 0 || b.fallT > 0 || Math.abs(a.y - b.y) > 1.3) continue;
    const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz; if (d2 >= 7.3 || d2 < 1e-6) continue; const d = Math.sqrt(d2), nx = dx / d, nz = dz / d, pen = 2.7 - d, wa = a.st.w, wb = b.st.w, mt = wa + wb;
    a.x -= nx * pen * wb / mt; a.z -= nz * pen * wb / mt; b.x += nx * pen * wa / mt; b.z += nz * pen * wa / mt;
    const rv = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
    if (rv < 0) { const jj = -1.45 * rv / (1 / wa + 1 / wb); a.vx -= jj * nx / wa; a.vz -= jj * nz / wa; b.vx += jj * nx / wb; b.vz += jj * nz / wb; if ((a.isPlayer || b.isPlayer) && rv < -5 && (R.bumpCd || 0) <= 0) { SND.play('bump'); R.bumpCd = 0.25; R.shake = Math.max(R.shake, 0.15); } for (let q = 0; q < 3; q++) emit(R, (a.x + b.x) / 2, 0.6, (a.z + b.z) / 2, rnd(-3, 3), rnd(1, 4), rnd(-3, 3), 0.25, 1, 0.9, 0.5); }
  }
  R.bumpCd = Math.max(0, (R.bumpCd || 0) - STEP);
}
function computeRanks(R) { const ks = R.karts.slice().sort((a, b) => (a.fin != null && b.fin != null) ? a.finPos - b.finPos : a.fin != null ? -1 : b.fin != null ? 1 : b.P - a.P); ks.forEach((k, i) => k.rank = i + 1); R.order = ks; }
// ---- Rennablauf ---------------------------------------------------------------------------------------------------------------------
function stepRace(R, dt) {
  R.t += dt; R.step++;
  if (R.phase === 'intro') { R.pt += dt; if (R.pt >= R.introLen) { R.phase = 'count'; R.pt = 0; R.cdn = 4; } }
  else if (R.phase === 'count') {
    R.pt += dt; const n = 3 - Math.floor(R.pt); if (n !== R.cdn && n >= 1) { R.cdn = n; hudCount(String(n)); SND.play('tick'); }
    if (R.pt >= 3) { R.phase = 'race'; R.raceT = 0; hudCount('GO!'); SND.play('go'); const pl = R.player; if (R.gasT != null && 3 - R.gasT < 0.55 && 3 - R.gasT >= 0) { pl.boostT = 1.3; hudMsg(CZ('Raketenstart!', 'Rocket start!'), 'ok'); SND.play('boost'); } for (const k of R.karts) if (!k.isPlayer && Math.random() < 0.35) k.boostT = 0.9; }
  } else { R.raceT += dt; if (R.phase === 'fin') { R.finT += dt; if (!R.hold && (R.finT > 4.5 || R.karts.every(k => k.fin != null))) endRace(R); else if (R.hold && R.karts.every(k => k.fin != null)) R.hold = false; } }
  updateWorld(R, dt);
  for (const k of R.karts) stepKart(R, k, dt); collide(R); updateProj(R, dt); updatePart(R, dt);
  if (R.step % 6 === 0) computeRanks(R);
  R.shake = Math.max(0, R.shake - dt * 1.8); R.cpFlash = Math.max(0, R.cpFlash - dt * 2);
  if (R.slowmo > 0) R.slowmo -= dt * 1 / Math.max(0.2, R.ts); // Zeitlupe-Dauer in Echtzeit
  R.ts = R.slowmo > 0 ? 0.35 : 1;
}
const PLACE_BONUS = [11000, 8000, 5500, 3500, 2200, 1200, 500, 0], POD_BONUS = [3500, 2500, 1500], COIN_VALUE = 60;
function endRace(R) {
  if (R.done) return; R.done = true; R.phase = 'done'; computeRanks(R);
  const pl = R.player, pos = pl.rank, n = R.karts.length, dm = [0.85, 1, 1.1][R.diff]; const tr_ = R.T.D;
  const rows = [], base = Math.round(3000 * dm), plc = Math.round(PLACE_BONUS[Math.min(pos - 1, 7)] * dm), pod = pos <= 3 ? Math.round(POD_BONUS[pos - 1] * dm) : 0, cn = pl.coins * COIN_VALUE;
  rows.push([CZ('Rennen beendet', 'Race finished'), base]); if (plc) rows.push([CZ('Platz ' + pos, 'Place ' + pos), plc]); if (pod) rows.push([CZ('Podium-Bonus', 'Podium bonus'), pod]); rows.push([CZ('Münzen ×' + pl.coins, 'Coins ×' + pl.coins), cn]);
  let sum = base + plc + pod + cn, total = cl(sum, 3000, 25000); if (total !== sum) rows.push([total > sum ? CZ('Mindestbelohnung', 'Minimum reward') : CZ('Rennlimit', 'Race cap'), total - sum]);
  const win = pos === 1, pod3 = pos <= 3;
  // Erfolge
  const st = SV.st, newAch = [], got = id => { if (!SV.ach[id]) { SV.ach[id] = 1; newAch.push(ACH.find(a => a.id === id)); } };
  st.races++; if (win) st.wins++; if (pod3) st.pods++; st.hits += pl.hits; st.items += pl.itemsUsed; st.jumps += R.jumps; st.coins += pl.coins; st.tracks[tr_.id] = (st.tracks[tr_.id] || 0) + 1;
  if (win) got('firstwin'); if (pod3) got('podium'); if (st.hits >= 10) got('hits10'); if (R.allCoins) got('allcoins'); if (R.scTaken > 0) got('shortcut'); if (win && pl.hitsTaken === 0) got('cleanwin');
  if (st.jumps >= 10) got('jumps10'); if (st.items >= 25) got('items25'); if (st.wins >= 5) got('wins5'); if (TDEF.every(t => st.tracks[t.id])) got('alltracks');
  const achRows = newAch.map(a => [CZ('Erfolg: ', 'Achievement: ') + nameOf(a), a.rw]); const achSum = achRows.reduce((s, r) => s + r[1], 0);
  const time = pl.fin; let record = false; if (time != null && pl.lap >= LAPS) { if (!SV.best[tr_.id] || time < SV.best[tr_.id]) { SV.best[tr_.id] = time; record = true; } }
  svSave();
  if (typeof ecoAdd === 'function') { try { ecoAdd(total, 'eco_chaos', nameOf(tr_) + ' · P' + pos); for (const a of newAch) ecoAdd(a.rw, 'eco_chaos', nameOf(a)); if (typeof ecoSave === 'function') ecoSave(); } catch (e) { /* Konto nicht erreichbar */ } }
  const xp = 40 + (n - pos) * 14 + (win ? 60 : 0) + Math.round(pl.coins * 0.4);
  try { if (typeof metaEvent === 'function') metaEvent('chaos_race', { pos, racers: n, win, laps: LAPS, track: tr_.id, coins: total, items: pl.itemsUsed, hits: pl.hits }); if (typeof metaXP === 'function') metaXP(xp, 'chaos'); } catch (e) { /* Meta nicht da */ }
  R.result = { pos, n, total, rows, achRows, achSum, xp, time, record, order: R.order.map(k => ({ name: k.name, isPlayer: k.isPlayer, fin: k.fin, rank: k.rank, color: k.look.col.hex, rainbow: k.look.col.mode === 'rainbow', kart: k.look.kart.id, dnf: k.fin == null, P: k.P })), laps: pl.lapTimes.slice(), coins: pl.coins, hits: pl.hits, items: pl.itemsUsed, newAch, diff: R.diff, track: R.tIdx };
  SND.engSet(0, 0, false); if (R.onDone) R.onDone(R.result);
}

// ---- Hindernis-Optik (statisch, in die Dekor-Meshes gemerged) -----------------------------------------------------------------
function blockProp(De, Dg, b) {
  const x = b.x, z = b.z;
  switch (b.kind) {
    case 'log': De.cyl([x, 0.9, z], 0.9, 0.9, 4.4, 0x7a4a26, [0, b.hd, PI2], 8); break;
    case 'cactus': De.cyl([x, 2, z], 0.6, 0.65, 4, 0x3f8f4a, null, 7); De.cyl([x + 0.9, 2.6, z], 0.3, 0.3, 1.8, 0x3f8f4a, null, 6); De.cyl([x + 0.45, 2, z], 0.28, 0.28, 0.9, 0x3f8f4a, [0, 0, PI2], 6); De.cyl([x - 0.8, 3, z], 0.3, 0.3, 1.5, 0x3f8f4a, null, 6); break;
    case 'rock': De.sph([x, 0.9, z], 1.7, 0x8a5d3a, [1.1, 0.8, 1], 6); De.sph([x + 1, 0.5, z + 0.6], 0.9, 0x9b6b43, null, 5); break;
    case 'snowman': De.sph([x, 0.9, z], 1.1, 0xffffff, null, 8); De.sph([x, 2.5, z], 0.8, 0xffffff, null, 8); De.sph([x, 3.6, z], 0.58, 0xffffff, null, 8); De.cone([x, 3.6, z + 0.7], 0.12, 0.8, 0xff7a1a, [PI2, 0, 0], 5); De.cyl([x, 4.2, z], 0.5, 0.5, 0.55, 0x222222, null, 6); break;
    case 'lavarock': De.cone([x, 1.6, z], 1.9, 3.2, 0x2c2224, null, 5); De.cone([x + 1, 1, z + 0.4], 1, 2, 0x3a2c2e, null, 5); Dg.sph([x, 3.2, z], 0.35, 0xff7a1a, null, 5); break;
    case 'pillar': De.box([x, 2.5, z], [2.4, 5, 2.4], 0x1a1630); Dg.box([x, 1.2, z], [2.6, 0.4, 2.6], 0xff2bd6); Dg.box([x, 3.4, z], [2.6, 0.4, 2.6], 0x19e6ff); break;
    case 'cloud': for (let q = 0; q < 4; q++) De.sph([x + (q - 1.5) * 0.9, 1.2 + (q % 2) * 0.5, z + (q % 3 - 1) * 0.5], 1.2, 0xffffff, [1.2, 1, 1], 6); break;
    default: De.sph([x, 0.9, z], 1.5, 0x777777, null, 6);
  }
}
// Zeichen-Textur für Würfel
function boxTexture() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 64, 64); gr.addColorStop(0, '#ff5fb0'); gr.addColorStop(0.5, '#ffd60a'); gr.addColorStop(1, '#19e6ff'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(2, 2, 60, 60); g.fillStyle = '#fff'; g.font = 'bold 44px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 32, 36); return new THREE.CanvasTexture(c); }

// ---- Renn-Szene -------------------------------------------------------------------------------------------------------------
const MAXP = 700;
function newRace(ti, di) {
  const T = getTrack(ti), df = DIFFS[di];
  R = { tIdx: ti, T, diff: di, df, karts: [], proj: [], part: { d: new Float32Array(MAXP * 11), n: 0, max: MAXP }, blasts: [], log: [], keys: {}, touch: {}, pad: { steer: 0, gas: 0, brake: 0, drift: 0 }, phase: 'intro', pt: 0, introLen: 3.2, t: 0, raceT: 0, step: 0, acc: 0, ts: 1, slowmo: 0, shake: 0, flash: null, fovK: 0, cpFlash: 0, finCount: 0, finT: 0, finishedPlayer: false, done: false, result: null, order: [],
    itemsUsed: 0, jumps: 0, minis: 0, coinsGot: 0, lapMain: 0, allCoins: false, scTaken: 0, obst: 0, gasT: null, cdn: 4, cam: SV.cam | 0, mirror: false, camAng: 0, camPos: null, coinDirty: true, blkInfo: [], zoneInfo: [] };
  T.boxes.forEach(b => { b.on = 1; b.t = 0; }); T.coins.forEach(c => { if (c.ox == null) { c.ox = c.x; c.oz = c.z; } c.on = 1; c.x = c.ox; c.z = c.oz; c.y = c.y; }); T.meteors.forEach(m => { m.t = rnd(0, 3); });
  const q = {};
  T.boxes.forEach(b => { queryRoad(T, b.x, b.z, 0, q); b.s = q.s; b.lat = q.lat; b.sc = q.route >= 0 ? 1 : null; });
  R.blkInfo = T.blocks.map(b => { queryRoad(T, b.x, b.z, 0, q); return q.route < 0 ? { s: q.s, lat: q.lat, r: b.r } : null; }).filter(Boolean);
  R.zoneInfo = T.zones.filter(z => z.route < 0 && ['mud', 'sand', 'ice', 'oil', 'lava'].includes(z.kind)).map(z => ({ s: (z.a0 + z.a1) / 2 / T.ds, c: z.c, hw: z.hw, len: z.a1 - z.a0 }));
  const names = AINAMES.slice().sort(() => Math.random() - 0.5), slots = [0, 1, 2, 3, 4, 5, 6, 7], pslot = 3 + Math.floor(Math.random() * 4); slots.splice(slots.indexOf(pslot), 1);
  const pk = newKart(R, 0, CZ('Du', 'You'), lookSpec(), true, pslot); R.karts.push(pk); R.player = pk;
  const cols = COLS.filter(c => !c.ex), tyres = TYRES, rims = RIMS, glows = [GLOWS[0], GLOWS[0], GLOWS[1], GLOWS[2]], flames = [FLAMES[0], FLAMES[0], FLAMES[1]], spoils = SPOILS;
  slots.forEach((s, i) => { const look = { kart: KARTS[(i * 5 + Math.floor(Math.random() * 6)) % 6], col: pick(Math.random, cols), tyre: pick(Math.random, tyres), rim: pick(Math.random, rims), glow: pick(Math.random, glows), spoil: pick(Math.random, spoils), flame: pick(Math.random, flames), skin: pick(Math.random, SKINS) }; const k = newKart(R, i + 1, names[i], look, false, s); k.ai.skill = df.skill * (0.97 + Math.random() * 0.06); k.ai.lane = rnd(-0.6, 0.6); R.karts.push(k); });
  computeRanks(R); return R;
}
function buildRaceScene(R) {
  const T = R.T, th = T.th, sc = new THREE.Scene(); R.scene = sc; sc.background = new THREE.Color(th.sky); sc.fog = new THREE.FogExp2(th.fog, th.fd);
  sc.add(new THREE.HemisphereLight(th.hs, th.hg, th.night ? 0.7 : 0.78)); const dl = new THREE.DirectionalLight(th.sun, th.night ? 0.5 : 0.6); dl.position.set(0.5, 1, 0.35); sc.add(dl);
  R.world = buildWorld(T, sc);
  const cam = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.5, 3200); R.camera = cam; R.rear = new THREE.PerspectiveCamera(70, 3, 0.5, 1200);
  R.kmesh = R.karts.map(k => { const o = buildKart(k.look); sc.add(o.root); return o; });
  // Blob-Schatten (ein Mesh)
  { const g = new THREE.BufferGeometry(), n = R.karts.length; const pos = new Float32Array(n * 12), idx = []; for (let i = 0; i < n; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); R.shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }); R.shadow = new THREE.Mesh(g, R.shadowMat); R.shadow.frustumCulled = false; R.shadow.renderOrder = 1; sc.add(R.shadow); }
  // Würfel + Münzen (Instanzen)
  { const bt = boxTexture(); R.boxMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(2.1, 2.1, 2.1), new THREE.MeshBasicMaterial({ map: bt }), T.boxes.length); R.boxMesh.frustumCulled = false; sc.add(R.boxMesh);
    const cg = new THREE.CylinderGeometry(0.75, 0.75, 0.16, 14); cg.rotateX(PI2); R.coinMesh = new THREE.InstancedMesh(cg, new THREE.MeshLambertMaterial({ color: 0xffc830, emissive: 0x9a6a00 }), T.coins.length); R.coinMesh.frustumCulled = false; sc.add(R.coinMesh); }
  // Partikel
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAXP * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(MAXP * 3), 3)); const pc = document.createElement('canvas'); pc.width = pc.height = 32; const pg = pc.getContext('2d'), pr = pg.createRadialGradient(16, 16, 0, 16, 16, 16); pr.addColorStop(0, '#fff'); pr.addColorStop(0.4, 'rgba(255,255,255,.6)'); pr.addColorStop(1, 'rgba(255,255,255,0)'); pg.fillStyle = pr; pg.fillRect(0, 0, 32, 32); R.partMesh = new THREE.Points(g, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(pc), size: 1.5, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending })); R.partMesh.frustumCulled = false; sc.add(R.partMesh); }
  // Geschosse: gemeinsame Geometrie
  { const mk = f => { const m = new MG(); f(m); return m.geo(); }; R.pgeo = { bomb: mk(m => { m.sph([0, 0, 0], 0.75, 0x2a2a32, null, 10).cyl([0, 0.85, 0], 0.12, 0.12, 0.4, 0x886644, null, 5).sph([0, 1.1, 0], 0.18, 0xff5020, null, 5); }),
    rocket: mk(m => { m.cyl([0, 0, 0], 0.4, 0.4, 2.2, 0xe5e8ee, [PI2, 0, 0], 8).cone([0, 0, 1.5], 0.4, 1, 0xff3c2a, [PI2, 0, 0], 8).box([0, 0.5, -0.9], [0.1, 0.8, 0.7], 0xff3c2a).box([0, -0.5, -0.9], [0.1, 0.8, 0.7], 0xff3c2a).box([0.5, 0, -0.9], [0.8, 0.1, 0.7], 0xff3c2a).box([-0.5, 0, -0.9], [0.8, 0.1, 0.7], 0xff3c2a); }),
    banana: mk(m => { m.box([0, 0.2, 0], [1.3, 0.3, 0.45], 0xffe14d, [0, 0, 0.0]).box([0.65, 0.5, 0], [0.4, 0.5, 0.4], 0xffe14d, [0, 0, -0.5]).box([-0.65, 0.5, 0], [0.4, 0.5, 0.4], 0xffe14d, [0, 0, 0.5]).box([0.78, 0.8, 0], [0.18, 0.2, 0.2], 0x5a3a1a).box([-0.78, 0.8, 0], [0.18, 0.2, 0.2], 0x5a3a1a); }),
    mine: mk(m => { m.sph([0, 0.7, 0], 0.9, 0x3a1a24, null, 10); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; m.cone([Math.cos(a) * 0.95, 0.7, Math.sin(a) * 0.95], 0.2, 0.6, 0xc8c8d0, [0, 0, -PI2], 5); } m.cone([0, 1.6, 0], 0.2, 0.6, 0xc8c8d0, null, 5).sph([0, 1.2, 0], 0.25, 0xff2040, null, 5); }) };
    R.pmat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x220808 }); R.pmeshes = []; }
  // Pendel-Hindernisse, Meteore, Explosionen
  R.sweepMesh = T.sweeps.map(s => { const g = new THREE.Group(); let m;
    switch (s.kind) {
      case 'barrel': { const mg = new MG(); mg.cyl([0, 1, 0], 1.2, 1.2, 2, 0x8a5a2a, null, 10).cyl([0, 0.4, 0], 1.25, 1.25, 0.2, 0x555555, null, 10).cyl([0, 1.6, 0], 1.25, 1.25, 0.2, 0x555555, null, 10); m = mg.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })); break; }
      case 'tumble': { const mg = new MG(); mg.sph([0, 1.3, 0], 1.5, 0xb28a4a, null, 6).sph([0, 1.3, 0], 1.2, 0xc9a35a, null, 5); m = mg.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })); break; }
      case 'snowball': { const mg = new MG(); mg.sph([0, 1.5, 0], 1.8, 0xffffff, null, 10); m = mg.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })); break; }
      case 'gate': { const mg = new MG(), gg = new MG(); mg.box([-s.hw, 1.2, 0], [0.6, 2.4, 0.6], 0x333344).box([s.hw, 1.2, 0], [0.6, 2.4, 0.6], 0x333344); gg.box([0, 1.2, 0], [s.hw * 2, 0.35, 0.25], 0xff2bd6).box([0, 0.5, 0], [s.hw * 2, 0.2, 0.2], 0xff2bd6).box([0, 1.9, 0], [s.hw * 2, 0.2, 0.2], 0xff2bd6); const a = mg.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })), b = gg.mesh(new THREE.MeshBasicMaterial({ vertexColors: true })); g.add(a, b); m = null; break; }
      default: { const mg = new MG(); for (let q = 0; q < 5; q++) mg.sph([Math.cos(q * 1.26) * 0.8, 1.2 + (q % 2) * 0.3, Math.sin(q * 1.26) * 0.8], 1.1, pick(Math.random, [0xffb3e6, 0xffffff, 0xb3e0ff]), null, 6); m = mg.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })); }
    }
    if (m) g.add(m); g.userData.inner = m; if (s.kind === 'gate') g.rotation.y = Math.atan2(-s.rz, s.rx) + 0; sc.add(g); return g; });
  R.meteorMesh = T.meteors.map(() => { const ring = new THREE.Mesh(new THREE.RingGeometry(2.2, 5.5, 24), new THREE.MeshBasicMaterial({ color: 0xff3010, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -PI2; ring.position.y = 0.12; ring.visible = false; const ball = new THREE.Mesh(new THREE.SphereGeometry(1.8, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff7a1a })); ball.visible = false; sc.add(ring, ball); return { ring, ball }; });
  R.blastMesh = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff9a2a, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })); m.visible = false; sc.add(m); return m; });
  // Kamera-Start
  const p = R.player; R.camAng = p.hdg; R.camPos = new THREE.Vector3(p.x - Math.sin(p.hdg) * 12, 6, p.z - Math.cos(p.hdg) * 12);
}
function disposeRace() { if (!R) return; try { if (R.scene) R.scene.traverse(c => { if (c.geometry && !c.userData.shared && !(R.pgeo && Object.values(R.pgeo).includes(c.geometry))) c.geometry.dispose(); const ms = c.material ? (Array.isArray(c.material) ? c.material : [c.material]) : []; ms.forEach(m => { if (m.userData && m.userData.shared) return; if (m.map && !(m.map.userData && m.map.userData.shared)) m.map.dispose(); m.dispose(); }); if (c.isInstancedMesh) c.dispose(); }); if (R.pgeo) Object.values(R.pgeo).forEach(g => g.dispose()); if (R.pmat) R.pmat.dispose(); } catch (e) { /* schon weg */ } R.scene = null; R = null; }
const _o = new THREE.Object3D(), _col = new THREE.Color();
function syncRace(R, dt) {
  const T = R.T, t = R.t, ks = R.karts;
  ks.forEach((k, i) => {
    const o = R.kmesh[i], root = o.root, sp = Math.abs(k.vF);
    root.position.set(k.x, k.y + (k.hop > 0 ? Math.sin(k.hop / 0.3 * Math.PI) * 0.35 : 0), k.z);
    let yaw = k.hdg + (k.drift.on ? k.drift.dir * 0.32 : 0); root.rotation.y = yaw;
    let roll = -k.steer * 0.1 * cl(sp / 40, 0, 1) - (k.drift.on ? k.drift.dir * 0.14 : 0), pitch = 0; if (k.y > 0.3 && !k.rp) pitch = -cl(k.vy * 0.025, -0.5, 0.5); if (k.rp) pitch = -0.22;
    if (k.flipT > 0) pitch = (1 - k.flipT / 1.5) * TAU; o.tilt.rotation.set(pitch, 0, roll);
    root.scale.setScalar(k.slowT > 0 ? 0.7 : 1);
    root.visible = !(k.invT > 0 && k.stunT <= 0 && Math.floor(t * 14) % 2 === 0) && k.y > -2.2;
    o.shield.visible = k.shieldT > 0 && (k.shieldT > 2 || Math.floor(t * 10) % 2 === 0); if (o.shield.visible) { const s = 1 + Math.sin(t * 8) * 0.04; o.shield.scale.set(s, s, s); }
    o.setGhost(k.ghostT > 0);
    if (k.look.col.mode === 'rainbow') { const c = hsl((t * 0.35) % 1, 0.85, 0.52); o.bodyMat.color.setHex(c); o.bodyMat.emissive.setHex(c).multiplyScalar(0.18); }
    if (o.ugMat && k.look.glow.rb) o.ugMat.color.setHSL((t * 0.5) % 1, 0.9, 0.55);
    if (o.fl) { const on = k.boostT > 0 || (k.in.thr > 0.5 && sp > 25); o.fl.visible = on; if (on) { const s = (k.boostT > 0 ? 1.7 : 0.8) * (0.8 + Math.random() * 0.4); o.fl.scale.set(1, 1, s); } }
    if (k.boostT > 0 && Math.random() < 0.6) emit(R, k.x - Math.sin(k.hdg) * 2, 0.7, k.z - Math.cos(k.hdg) * 2, rnd(-1, 1) - k.vx * 0.3, rnd(0, 2), rnd(-1, 1) - k.vz * 0.3, 0.35, 1, 0.6, 0.15);
    if (R.shadow) { const a = R.shadow.geometry.attributes.position.array, s = 1.6 * (1 - cl(k.y / 10, 0, 0.6)), c = Math.cos(k.hdg), sn = Math.sin(k.hdg), h = Math.max(0.05, 0.05 + Math.min(0, k.y) * 0), sy = 0.04; const cs = [[-1, -1.5], [1, -1.5], [1, 1.5], [-1, 1.5]]; const gnd = k.fallT > 0 ? -9 : sy; for (let q = 0; q < 4; q++) { const lx = cs[q][0] * 1.2 * s, lz = cs[q][1] * 1.4 * s; a[i * 12 + q * 3] = k.x + lx * c + lz * sn; a[i * 12 + q * 3 + 1] = gnd; a[i * 12 + q * 3 + 2] = k.z - lx * sn + lz * c; } }
  });
  if (R.shadow) R.shadow.geometry.attributes.position.needsUpdate = true;
  // Würfel
  for (let i = 0; i < T.boxes.length; i++) { const b = T.boxes[i]; _o.position.set(b.x, 1.6 + Math.sin(t * 2.2 + b.ph) * 0.25, b.z); _o.rotation.set(0.4, t * 1.6 + b.ph, 0.2); const s = b.on ? 1 : Math.max(0, 1 - b.t * 3) * 0; _o.scale.setScalar(b.on ? 1 : 0.0001); _o.updateMatrix(); R.boxMesh.setMatrixAt(i, _o.matrix); }
  R.boxMesh.instanceMatrix.needsUpdate = true;
  for (let i = 0; i < T.coins.length; i++) { const c = T.coins[i]; _o.position.set(c.x, c.y + Math.sin(t * 3 + i) * 0.1, c.z); _o.rotation.set(0, t * 3 + i, 0); _o.scale.setScalar(c.on ? 1 : 0.0001); _o.updateMatrix(); R.coinMesh.setMatrixAt(i, _o.matrix); }
  R.coinMesh.instanceMatrix.needsUpdate = true;
  // Pendler
  T.sweeps.forEach((s, i) => { const g = R.sweepMesh[i]; g.position.set(s.x, 0, s.z); const m = g.userData.inner; if (s.kind === 'barrel') m.rotation.y = t * 6; else if (s.kind === 'tumble' || s.kind === 'snowball') { m.rotation.x = t * 5; m.rotation.z = t * 3; } else if (s.kind === 'bumper') g.position.y = Math.sin(t * 3 + i) * 0.3; });
  T.meteors.forEach((m, i) => { const o = R.meteorMesh[i]; if (m.st === 1) { o.ring.visible = true; o.ball.visible = true; o.ring.position.set(m.x, 0.12, m.z); const w = 0.6 + 0.4 * (m.warn || 0); o.ring.scale.set(w, w, w); o.ring.material.opacity = 0.3 + 0.5 * Math.abs(Math.sin(t * 12)); const f = 1 - (m.warn || 0); o.ball.position.set(m.x, 1.8 + f * f * 70, m.z); } else { o.ring.visible = false; o.ball.visible = false; } });
  // Geschosse
  for (const p of R.proj) if (!p.mesh) { const m = new THREE.Mesh(R.pgeo[p.type], R.pmat); m.frustumCulled = false; R.scene.add(m); p.mesh = m; R.pmeshes.push(p); }
  for (const p of R.pmeshes) { if (p.dead) { R.scene.remove(p.mesh); p.mesh = null; continue; } p.mesh.position.set(p.x, p.y, p.z); if (p.type === 'rocket') p.mesh.rotation.y = p.ang; else if (p.type === 'bomb') p.mesh.rotation.y = R.t * 8; else if (p.type === 'mine') { const s = 1 + 0.08 * Math.sin(R.t * 10); p.mesh.scale.setScalar(s); } }
  R.pmeshes = R.pmeshes.filter(p => p.mesh);
  R.blastMesh.forEach((m, i) => { const b = R.blasts[i]; if (!b) { m.visible = false; return; } m.visible = true; const f = b.t / 0.55; m.position.set(b.x, 1.2, b.z); m.scale.setScalar(b.rad * (0.3 + f * 1.1)); m.material.opacity = 0.8 * (1 - f); });
  // Partikel
  { const P = R.part, pa = R.partMesh.geometry.attributes.position.array, ca = R.partMesh.geometry.attributes.color.array; for (let i = 0; i < P.n; i++) { const o = i * 11, f = P.d[o + 6] / P.d[o + 7]; pa[i * 3] = P.d[o]; pa[i * 3 + 1] = P.d[o + 1]; pa[i * 3 + 2] = P.d[o + 2]; ca[i * 3] = P.d[o + 8] * f; ca[i * 3 + 1] = P.d[o + 9] * f; ca[i * 3 + 2] = P.d[o + 10] * f; } R.partMesh.geometry.setDrawRange(0, P.n); R.partMesh.geometry.attributes.position.needsUpdate = true; R.partMesh.geometry.attributes.color.needsUpdate = true; }
  // Kamera
  const p = R.player, cam = R.camera, mode = R.cam;
  const dist = [9.5, 15, 5.4][mode], hgt = [4.4, 8.2, 2.3][mode], look = [7, 6, 9][mode], fovB = [68, 70, 76][mode];
  let tgtAng = p.hdg; if (Math.abs(p.vF) > 5) { const va = Math.atan2(p.vx, p.vz); tgtAng = p.hdg + wrapA(va - p.hdg) * 0.45; }
  R.camAng += wrapA(tgtAng - R.camAng) * (1 - Math.exp(-dt * (mode === 2 ? 14 : 6)));
  let ang = R.camAng, d = dist, hh = hgt;
  if (R.phase === 'intro') { const f = cl(R.pt / R.introLen, 0, 1), e = 1 - Math.pow(1 - f, 2); ang = p.hdg + Math.PI * (1 - e) * 1.1 + 0.001; d = lerp(15, dist, e); hh = lerp(3.2, hgt, e); R.camAng = p.hdg; }
  const wx = p.x - Math.sin(ang) * d, wz = p.z - Math.cos(ang) * d, wy = Math.max(0, p.y * 0.6) + hh; const k2 = R.phase === 'intro' ? 1 : 1 - Math.exp(-dt * 12); R.camPos.x += (wx - R.camPos.x) * k2; R.camPos.y += (wy - R.camPos.y) * k2; R.camPos.z += (wz - R.camPos.z) * k2;
  cam.position.copy(R.camPos); if (R.shake > 0) { cam.position.x += rnd(-1, 1) * R.shake * 0.5; cam.position.y += rnd(-1, 1) * R.shake * 0.4; }
  cam.lookAt(p.x + Math.sin(ang) * look, p.y * 0.5 + 1.2, p.z + Math.cos(ang) * look);
  const fov = fovB + cl(p.vF / 60, 0, 1.4) * 7 + (p.boostT > 0 ? 9 : 0) + R.fovK * 4; R.fovK = Math.max(0, R.fovK - dt * 1.2); if (Math.abs(cam.fov - fov) > 0.05) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 6); cam.updateProjectionMatrix(); }
  if (R.mirror) { const rc = R.rear; rc.position.set(p.x - Math.sin(p.hdg) * 0.5, 2.1, p.z - Math.cos(p.hdg) * 0.5); rc.lookAt(p.x - Math.sin(p.hdg) * 30, 1.8, p.z - Math.cos(p.hdg) * 30); }
}

// ---- Oberfläche: Wurzel, Hub (Rennen / Garage / Erfolge / Hilfe) ---------------------------------------------------------------
let E = null; // Engine-Zustand (Renderer, Wurzel-DOM, Modus)
const bal = () => (typeof fmtCoins === 'function' ? fmtCoins(eco().bal) : coin(eco().bal));
const money = n => (typeof fmtCoins === 'function' ? fmtCoins(n) : coin(n));
const stars = n => '★'.repeat(n) + '☆'.repeat(4 - n);
function uiHtml(h) { E.ui.innerHTML = h; E.ui.scrollTop = 0; }
function tabsHtml(t) { return `<nav class="cz-tabs" role="tablist">${[['race', CZ('Rennen', 'Race')], ['garage', CZ('Garage', 'Garage')], ['ach', CZ('Erfolge', 'Achievements')], ['help', CZ('Hilfe', 'Help')]].map(([k, n]) => `<button type="button" class="cz-tab${t === k ? ' on' : ''}" data-t="${k}" role="tab">${n}</button>`).join('')}</nav>`; }
function showHub(tab) {
  if (!E) return; stopRaceLoop(); tab = tab || E.tab || 'race'; E.tab = tab; E.mode = 'hub'; E.hud.hidden = true; E.ov.hidden = true; E.root.classList.remove('race'); E.root.classList.toggle('g3d', tab === 'garage' && !!E.rd);
  uiHtml(`<div class="cz-hub"><header class="cz-top"><button class="btn" id="czBack" type="button">← ${CZ('Hauptmenü', 'Main menu')}</button><div class="cz-title">CHAOS<i>RACING</i></div><div class="bal" id="czBal"><small>${tr('eco_coins')}</small><b>${bal()}</b></div></header>${tabsHtml(tab)}<div class="cz-body" id="czBody"></div></div>`);
  $('#czBack', E.ui).onclick = closeChaos;
  E.ui.querySelectorAll('.cz-tab').forEach(b => b.onclick = () => { SND.play('ui'); showHub(b.dataset.t); });
  const body = $('#czBody', E.ui);
  if (tab === 'race') raceTab(body); else if (tab === 'garage') garageTab(body); else if (tab === 'ach') achTab(body); else helpTab(body);
  if (E.rd) { if (tab === 'garage') { E.gk && (E.gk.visible = true); setGarageLook(); } }
  resizeE();
}
function drawPreview(cv, i) {
  const T = getTrack(i), th = T.th, g = cv.getContext('2d'), w = cv.width, h = cv.height; const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#' + new THREE.Color(th.sky).getHexString()); gr.addColorStop(1, '#' + new THREE.Color(th.ground).getHexString()); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let q = 0; q < T.N; q++) { x0 = Math.min(x0, T.mx[q]); x1 = Math.max(x1, T.mx[q]); z0 = Math.min(z0, T.mz[q]); z1 = Math.max(z1, T.mz[q]); }
  const pad = 16, s = Math.min((w - pad * 2) / (x1 - x0), (h - pad * 2) / (z1 - z0)), ox = (w - (x1 - x0) * s) / 2, oz = (h - (z1 - z0) * s) / 2, X = x => ox + (x - x0) * s, Z = z => oz + (z - z0) * s;
  const path = () => { g.beginPath(); for (let q = 0; q <= T.N; q += 2) { const a = q % T.N; q ? g.lineTo(X(T.mx[a]), Z(T.mz[a])) : g.moveTo(X(T.mx[a]), Z(T.mz[a])); } g.closePath(); };
  g.lineJoin = 'round'; g.lineCap = 'round'; path(); g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 11; g.stroke(); path(); g.strokeStyle = th.rb ? '#ffffff' : '#' + new THREE.Color(th.road[1]).getHexString(); g.lineWidth = 7.5; g.stroke();
  path(); g.strokeStyle = '#' + new THREE.Color(th.curb[0]).getHexString(); g.lineWidth = 1.2; g.setLineDash([3, 5]); g.stroke(); g.setLineDash([]);
  for (const sc of T.sc) { g.beginPath(); g.moveTo(X(sc.x0), Z(sc.z0)); g.lineTo(X(sc.x0 + sc.dx * sc.L), Z(sc.z0 + sc.dz * sc.L)); g.strokeStyle = '#ffe14d'; g.lineWidth = 3; g.setLineDash([5, 4]); g.stroke(); g.setLineDash([]); }
  g.fillStyle = '#fff'; g.fillRect(X(T.mx[0]) - 5, Z(T.mz[0]) - 2, 10, 4); g.strokeStyle = '#111'; g.lineWidth = 1; g.strokeRect(X(T.mx[0]) - 5, Z(T.mz[0]) - 2, 10, 4);
}
function raceTab(body) {
  const di = SV.diff, ti = SV.track, eqK = lookSpec().kart;
  body.innerHTML = `<div class="cz-row"><div class="cz-seg" id="czDiff"><span>${CZ('KI-Stärke', 'AI level')}</span>${DIFFS.map(d => `<button type="button" class="pill${d.id === di ? ' on' : ''}" data-d="${d.id}">${nameOf(d)}</button>`).join('')}</div><span class="pill cz-opp">${CZ('Gegner: 7 KI-Fahrer · echter Mehrspieler ist ohne Server nicht möglich', 'Opponents: 7 AI racers · real multiplayer needs a server, so it is not available')}</span></div>
    ${E.noGL ? `<div class="cz-warn">${CZ('3D ist in diesem Browser nicht verfügbar (WebGL-Fehler). Rennen können nicht gestartet werden – Garage, Erfolge und Hilfe funktionieren weiter.', '3D is not available in this browser (WebGL error). Races cannot start – garage, achievements and help still work.')}</div>` : ''}
    <div class="cz-tracks">${TDEF.map((t, i) => `<button type="button" class="cz-tc${i === ti ? ' on' : ''}" data-i="${i}"><canvas width="260" height="150"></canvas><h3>${nameOf(t)}</h3><p>${t.d[LANG === 'de' ? 0 : 1]}</p><div class="cz-meta"><span>${CZ('Risiko', 'Risk')} <b>${stars(t.stars)}</b></span><span>${CZ('Bestzeit', 'Best')} <b>${SV.best[t.id] ? fmtT(SV.best[t.id]) : '–'}</b></span></div><span class="cz-badge">⚡ ${CZ('Abkürzung', 'Shortcut')}</span></button>`).join('')}</div>
    <div class="cz-foot"><div class="cz-ride"><b>${nameOf(eqK)}</b> · ${nameOf(lookSpec().col)}<small>${CZ('Dein Kart', 'Your kart')}</small></div><button class="btn" id="czToGarage" type="button">${CZ('Garage', 'Garage')}</button><button class="btn pri big" id="czGo" type="button"${E.noGL ? ' disabled' : ''}>🏁 ${CZ('Rennen starten', 'Start race')}</button></div>`;
  body.querySelectorAll('.cz-tc').forEach((b, i) => { drawPreview(b.querySelector('canvas'), i); b.onclick = () => { SV.track = i; svSave(); body.querySelectorAll('.cz-tc').forEach(x => x.classList.toggle('on', x === b)); SND.play('ui'); }; b.ondblclick = () => startRace(SV.track, SV.diff); });
  body.querySelectorAll('#czDiff .pill').forEach(b => b.onclick = () => { SV.diff = +b.dataset.d; svSave(); body.querySelectorAll('#czDiff .pill').forEach(x => x.classList.toggle('on', x === b)); SND.play('ui'); });
  $('#czToGarage', body).onclick = () => showHub('garage'); $('#czGo', body).onclick = () => startRace(SV.track, SV.diff);
}
// ---- Garage mit 3D-Vorschau ------------------------------------------------------------------------------------------------------
function swatch(c) { if (c.mode === 'rainbow') return 'background:linear-gradient(135deg,#f44,#fa2,#ee3,#4d6,#48f,#b6f)'; const h = '#' + new THREE.Color(c.hex).getHexString(); return c.mode === 'metal' ? `background:linear-gradient(135deg,${h},#fff8,${h} 55%,#0006)` : `background:${h}`; }
function statBars(k) { const b = (v, lo, hi) => Math.round(cl((v - lo) / (hi - lo), 0.08, 1) * 100); return `<div class="cz-stats">${[[CZ('Tempo', 'Speed'), b(k.vmax, 52, 68)], [CZ('Beschl.', 'Accel'), b(k.acc, 16, 34)], [CZ('Handling', 'Handling'), b(k.turn, 0.75, 1.25)], [CZ('Gewicht', 'Weight'), b(k.w, 0.8, 1.4)], [CZ('Gelände', 'Off-road'), b(k.off || 0.5, 0.4, 0.8)]].map(([n, v]) => `<div><small>${n}</small><i><u style="width:${v}%"></u></i></div>`).join('')}</div>`; }
function garageTab(body) {
  const gs = E.gs || (E.gs = { cat: 'kart', sel: {} }), cat = gs.cat, list = catOf(cat), curSel = gs.sel[cat] || SV.eq[cat], it = list.find(x => x.id === curSel) || list[0];
  const card = x => { const own = owned(cat, x.id), eq = SV.eq[cat] === x.id, lock = x.ex && !SV.ach[x.ex]; return `<button type="button" class="cz-opt${x.id === it.id ? ' cz-sel' : ''}${eq ? ' eq' : ''}${own ? ' own' : ''}${lock ? ' lock' : ''}" data-id="${x.id}">${cat === 'col' ? `<i class="cz-sw" style="${swatch(x)}"></i>` : cat === 'glow' && x.hex ? `<i class="cz-sw" style="background:#${new THREE.Color(x.hex).getHexString()};box-shadow:0 0 10px #${new THREE.Color(x.hex).getHexString()}"></i>` : cat === 'flame' && x.hex ? `<i class="cz-sw" style="background:#${new THREE.Color(x.hex).getHexString()}"></i>` : ''}<b>${nameOf(x)}</b><small>${eq ? CZ('Ausgerüstet', 'Equipped') : own ? CZ('Besitz', 'Owned') : lock ? '🔒 ' + CZ('Erfolg', 'Achievement') : money(x.p)}</small></button>`; };
  const own = owned(cat, it.id), eq = SV.eq[cat] === it.id, lock = it.ex && !SV.ach[it.ex], canPay = eco().bal >= it.p;
  let act = eq ? `<button class="btn" disabled type="button">✓ ${CZ('Ausgerüstet', 'Equipped')}</button>` : own ? `<button class="btn pri" id="czEq" type="button">${CZ('Ausrüsten', 'Equip')}</button>` : lock ? `<button class="btn" disabled type="button">🔒 ${CZ('Gesperrt', 'Locked')}</button>` : `<button class="btn pri${canPay ? '' : ' poor'}" id="czBuy" type="button"${canPay ? '' : ' disabled'}>${canPay ? CZ('Kaufen für ', 'Buy for ') + money(it.p) : CZ('Zu wenig Coins · ', 'Not enough coins · ') + money(it.p)}</button>`;
  const ach = lock ? ACH.find(a => a.id === it.ex) : null;
  body.innerHTML = `<div class="cz-garage"><div class="cz-gp"><div class="cz-cats">${CATS.map(c => `<button type="button" class="pill${c[0] === cat ? ' on' : ''}" data-c="${c[0]}">${c[LANG === 'de' ? 1 : 2]}</button>`).join('')}</div>
    <div class="cz-opts">${list.map(card).join('')}</div>
    <div class="cz-detail"><h3>${nameOf(it)}</h3>${cat === 'kart' ? `<p>${it.d[LANG === 'de' ? 0 : 1]}</p>${statBars(it)}` : cat === 'tyre' ? `<p>${[CZ('Solide Basis.', 'Solid basics.'), CZ('Mehr Halt abseits der Straße.', 'More traction off-road.'), CZ('Weißer Zierring, etwas mehr Grip.', 'White ring, slightly more grip.'), CZ('Besseres Einlenken.', 'Sharper turn-in.'), CZ('Mehr Beschleunigung, goldene Optik.', 'More acceleration, golden look.')][TYRES.indexOf(it)]}</p>` : cat === 'rim' || cat === 'glow' || cat === 'spoil' || cat === 'flame' || cat === 'skin' ? `<p>${CZ('Rein optisch – du siehst die Wirkung links im Vorschaubild.', 'Cosmetic only – see the effect in the preview.')}</p>` : `<p>${it.ex ? CZ('Exklusiv durch Erfolg.', 'Exclusive reward.') : CZ('Optik-Lackierung.', 'Paint finish.')}</p>`}
      ${ach ? `<p class="cz-lockhint">🔒 ${CZ('Freischalten:', 'Unlock:')} ${nameOf(ach)}</p>` : ''}<div class="cz-act">${act}</div></div></div></div>`;
  body.querySelectorAll('.cz-cats .pill').forEach(b => b.onclick = () => { gs.cat = b.dataset.c; SND.play('ui'); showHub('garage'); });
  body.querySelectorAll('.cz-opt').forEach(b => b.onclick = () => { gs.sel[cat] = b.dataset.id; SND.play('ui'); garageTab(body); setGarageLook(); });
  const e1 = $('#czEq', body), b1 = $('#czBuy', body);
  if (e1) e1.onclick = () => { SV.eq[cat] = it.id; svSave(); SND.play('buy'); garageTab(body); setGarageLook(); };
  if (b1) b1.onclick = () => { if (buyItem(cat, it.id)) { SND.play('buy'); $('#czBal b', E.ui).textContent = bal(); garageTab(body); setGarageLook(); } else SND.play('no'); };
}
function buyItem(cat, id) {
  const it = catOf(cat).find(x => x.id === id); if (!it || owned(cat, id) || (it.ex && !SV.ach[it.ex])) return false; const d = eco(); if (d.bal < it.p) return false;
  ecoAdd(-it.p, 'eco_chaos', nameOf(it)); SV.own[cat][id] = 1; SV.eq[cat] = id; svSave(); return true;
}
function achTab(body) {
  const st = SV.st, got = ACH.filter(a => SV.ach[a.id]).length;
  body.innerHTML = `<div class="cz-ach"><div class="cz-sumrow"><div><b>${st.races}</b><small>${CZ('Rennen', 'Races')}</small></div><div><b>${st.wins}</b><small>${CZ('Siege', 'Wins')}</small></div><div><b>${st.pods}</b><small>${CZ('Podien', 'Podiums')}</small></div><div><b>${st.hits}</b><small>${CZ('Treffer', 'Hits')}</small></div><div><b>${st.items}</b><small>Items</small></div><div><b>${st.jumps}</b><small>${CZ('Sprünge', 'Jumps')}</small></div><div><b>${st.coins}</b><small>${CZ('Münzen', 'Coins')}</small></div><div><b>${got}/${ACH.length}</b><small>${CZ('Erfolge', 'Achievements')}</small></div></div>
    <div class="cz-achlist">${ACH.map(a => { const done = !!SV.ach[a.id], pr = a.tgt ? Math.min(a.tgt, st[a.st]) : (done ? 1 : 0), tg = a.tgt || 1; return `<div class="cz-a${done ? ' done' : ''}"><i>${done ? '🏆' : '🔒'}</i><div><b>${nameOf(a)}</b><p>${a.d[LANG === 'de' ? 0 : 1]}</p>${a.tgt ? `<span class="cz-pb"><u style="width:${pr / tg * 100}%"></u></span><small>${pr} / ${tg}</small>` : ''}</div><em>+${money(a.rw)}</em></div>`; }).join('')}</div>
    <h3 class="cz-h3">${CZ('Bestzeiten', 'Best times')}</h3><div class="cz-best">${TDEF.map(t => `<div><span>${nameOf(t)}</span><b>${SV.best[t.id] ? fmtT(SV.best[t.id]) : '–'}</b></div>`).join('')}</div></div>`;
}
function helpTab(body) {
  const keys = [['W / ↑', CZ('Gas', 'Throttle')], ['S / ↓', CZ('Bremse / Rückwärts', 'Brake / reverse')], ['A D / ← →', CZ('Lenken', 'Steer')], ['Leertaste', CZ('Item benutzen (Bremse halten: nach hinten)', 'Use item (hold brake: backwards)')], ['Shift', CZ('Driften – laden und loslassen = Mini-Turbo', 'Drift – charge and release = mini-turbo')], ['C', CZ('Kamera wechseln', 'Change camera')], ['R', CZ('Zurück auf die Strecke', 'Reset onto the track')], ['M', CZ('Rückspiegel an/aus', 'Rear mirror on/off')], ['P / Esc', CZ('Pause', 'Pause')]];
  body.innerHTML = `<div class="cz-help"><div class="cz-card"><h3>${CZ('Steuerung', 'Controls')}</h3>${keys.map(([k, d]) => `<div class="cz-key"><kbd>${k}</kbd><span>${d}</span></div>`).join('')}<p class="mute">${CZ('Handy: Touch-Tasten erscheinen automatisch. Gamepad: Stick lenken, A/RT Gas, B/LT Bremse, X Item, LB/RB Driften, Start Pause.', 'Phone: touch buttons appear automatically. Gamepad: stick steers, A/RT throttle, B/LT brake, X item, LB/RB drift, Start pause.')}</p></div>
    <div class="cz-card"><h3>Items</h3>${ITEM_IDS.map(id => `<div class="cz-key"><kbd>${ITEMS[id].ic}</kbd><span><b>${nameOf(ITEMS[id])}</b> – ${ITEMS[id].d[LANG === 'de' ? 0 : 1]}</span></div>`).join('')}<p class="mute">${CZ('Hinten im Feld bekommst du bessere Items. Item-Würfel kommen nach kurzer Zeit wieder.', 'Further back you get better items. Item boxes respawn after a short time.')}</p></div>
    <div class="cz-card"><h3>${CZ('Tipps', 'Tips')}</h3><p>${CZ('Abkürzungen sparen Zeit, sind aber riskant: Die Rampe braucht Tempo, sonst fällst du in die Lücke. Halte beim Start „Gas“ kurz vor GO für einen Raketenstart. Münzen bringen Coins, ein Magnet zieht sie an. Alle drei Runden zählen – Prüfpunkte verhindern das Schummeln.', 'Shortcuts save time but are risky: the ramp needs speed or you fall into the gap. Hold throttle just before GO for a rocket start. Coins give you money and a magnet pulls them in. All three laps count – checkpoints prevent cheating.')}</p></div></div>`;
}

// ---- Garage-3D (gleicher Renderer wie das Rennen) --------------------------------------------------------------------------------------
function buildGarageScene() {
  const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xcfe3ff, 0x2a1c44, 1.05)); const d1 = new THREE.DirectionalLight(0xffffff, 0.9); d1.position.set(3, 6, 4); sc.add(d1); const d2 = new THREE.DirectionalLight(0xff77cc, 0.55); d2.position.set(-5, 2, -4); sc.add(d2);
  const plat = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.7, 0.3, 40), new THREE.MeshLambertMaterial({ color: 0x151a28, emissive: 0x0a0e1a })); plat.position.y = -0.15; sc.add(plat);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(4.45, 0.07, 6, 48), new THREE.MeshBasicMaterial({ color: 0xffd60a })); ring.rotation.x = PI2; ring.position.y = 0.02; sc.add(ring);
  const cam = new THREE.PerspectiveCamera(36, 1, 0.1, 100); cam.position.set(0, 4.2, 13.5); cam.lookAt(0, 0.8, 0);
  E.gsc = sc; E.gcam = cam; E.gk = null; E.gkLook = ''; E.gkObj = null;
}
function setGarageLook() {
  if (!E || !E.rd || !E.gsc) return; const eq = Object.assign({}, SV.eq, E.gs ? E.gs.sel : {}), look = lookSpec(eq), key = CATS.map(c => eq[c[0]]).join('|'); if (key === E.gkLook) return; E.gkLook = key;
  if (E.gkObj) { E.gsc.remove(E.gkObj.root); E.gkObj.dispose(); } const o = buildKart(look); o.root.scale.setScalar(1.0); E.gsc.add(o.root); E.gkObj = o; E.gk = o.root; if (o.fl) { o.fl.visible = true; o.fl.scale.set(1, 1, 1.2); }
}
function resizeE() {
  if (!E || !E.rd) return; const w = innerWidth, h = innerHeight; E.rd.setSize(w, h, false);
  if (E.gcam) { E.gcam.aspect = w / h; if (w >= 900) { E.gcam.zoom = 1; E.gcam.setViewOffset(w, h, -w * 0.2, 0, w, h); } else { E.gcam.zoom = 0.78; E.gcam.setViewOffset(w, h, 0, h * 0.1, w, h); } E.gcam.updateProjectionMatrix(); }
  if (R && R.camera) { R.camera.aspect = w / h; R.camera.updateProjectionMatrix(); }
}
// ---- Hauptschleife ----------------------------------------------------------------------------------------------------------------------------
function stopRaceLoop() { if (E && E.snd) { SND.engSet(0, 0, false); } }
function loop(ts) {
  if (!E) return; E.raf = requestAnimationFrame(loop); const dt = Math.min(0.1, (ts - E.last) / 1000); E.last = ts; E.frames++;
  try {
    if (E.mode === 'race' && R && R.scene && !E.paused) { pollPad(); R.acc += dt * R.ts; let n = 0; while (R.acc >= STEP && n < 14) { stepRace(R, STEP); R.acc -= STEP; n++; } if (n >= 14) R.acc = 0; syncRace(R, dt); renderRace(); hudTick(dt); }
    else if (E.mode === 'hub' && E.rd && E.root.classList.contains('g3d') && E.gk) { E.gk.rotation.y += dt * 0.7; if (E.gkObj) { const o = E.gkObj; if (o.look.col.mode === 'rainbow') { const c = hsl((ts / 3000) % 1, 0.85, 0.52); o.bodyMat.color.setHex(c); o.bodyMat.emissive.setHex(c).multiplyScalar(0.18); } if (o.ugMat && o.look.glow.rb) o.ugMat.color.setHSL((ts / 2000) % 1, 0.9, 0.55); } E.rd.setScissorTest(false); E.rd.setViewport(0, 0, innerWidth, innerHeight); E.rd.render(E.gsc, E.gcam); }
  } catch (err) { console.error('[chaos]', err); if (E && !E.errShown) { E.errShown = true; fatal(err); } }
}
function renderRace() {
  const rd = E.rd, w = innerWidth, h = innerHeight; rd.setScissorTest(false); rd.setViewport(0, 0, w, h); rd.render(R.scene, R.camera);
  if (R.mirror) { const mw = Math.round(Math.min(320, w * 0.36)), mh = Math.round(mw * 0.3), x = Math.round((w - mw) / 2), y = h - mh - 64; R.rear.aspect = mw / mh; R.rear.updateProjectionMatrix(); rd.setScissorTest(true); rd.setViewport(x, y, mw, mh); rd.setScissor(x, y, mw, mh); rd.render(R.scene, R.rear); rd.setScissorTest(false); rd.setViewport(0, 0, w, h); }
}
function fatal(err) { try { if (R) { disposeRace(); } } catch (e) { /* */ } if (E) { SND.engStop(); showHub('race'); const b = $('#czBody', E.ui); if (b) b.insertAdjacentHTML('afterbegin', `<div class="cz-warn">${CZ('Im Rennen ist ein Fehler aufgetreten. Zurück im Menü – bitte erneut versuchen.', 'An error occurred in the race. Back in the menu – please try again.')}</div>`); } }

// ---- Gamepad ---------------------------------------------------------------------------------------------------------------------------
function pollPad() {
  const gp = (navigator.getGamepads && navigator.getGamepads()[0]) || null, p = R.pad; if (!gp) { p.steer = p.gas = p.brake = p.drift = 0; return; }
  const ax = gp.axes[0] || 0; p.steer = Math.abs(ax) > 0.15 ? ax : 0; const b = i => !!(gp.buttons[i] && gp.buttons[i].pressed);
  p.gas = b(7) || b(0) ? 1 : 0; p.brake = b(6) || b(1) ? 1 : 0; p.drift = b(4) || b(5) ? 1 : 0; const it = b(2) || b(3), st = b(9);
  if (it && !E.padItem && R.player) R.player.in.item = true; E.padItem = it; if (st && !E.padStart) togglePause(); E.padStart = st;
}
// ---- HUD ------------------------------------------------------------------------------------------------------------------------------------
function buildHud() {
  const touch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
  E.hud.innerHTML = `<div class="cz-vig" id="czFlash"></div>
    <div class="cz-tl"><div class="cz-pos"><b id="hPos">1</b><span>/8</span></div><div class="cz-lap" id="hLap">LAP 1/3</div></div>
    <div class="cz-tc2"><div class="cz-time" id="hTime">0:00.000</div><div class="cz-lapt" id="hLapT"></div></div>
    <div class="cz-tr"><canvas id="hMap" width="168" height="168"></canvas><div class="cz-coinchip">🪙 <b id="hCoins">0</b></div></div>
    <div class="cz-item" id="hItem"><i id="hItemI"></i><small id="hItemN"></small></div>
    <div class="cz-speedo"><div class="cz-kmh"><b id="hKmh">0</b><small>km/h</small></div><div class="cz-bars"><div class="cz-bar"><u id="hSpd"></u></div><div class="cz-bar dr"><u id="hDrift"></u></div><div class="cz-bar bo"><u id="hBoost"></u></div></div></div>
    <div class="cz-msgs" id="hMsgs"></div><div class="cz-count" id="hCount"></div><div class="cz-wrong" id="hWrong">${CZ('FALSCHE RICHTUNG', 'WRONG WAY')}</div><div class="cz-cp" id="hCp">✔</div><div class="cz-mirror" id="hMirror" hidden></div>
    <div class="cz-grid" id="hGrid"></div>
    <button class="cz-pausebtn" id="hPause" type="button" aria-label="Pause">⏸</button>
    <div class="cz-touch" id="hTouch"${touch ? '' : ' hidden'}><button data-k="left" type="button">◀</button><button data-k="right" type="button">▶</button><button data-k="brake" type="button" class="sm">▼</button><button data-k="gas" type="button" class="big">GAS</button><button data-k="drift" type="button" class="sm">DRIFT</button><button data-k="item" type="button" class="itm">ITEM</button></div>`;
  const h = E.h = {}; E.hud.querySelectorAll('[id]').forEach(n => h[n.id] = n); h.map = h.hMap.getContext('2d');
  h.hPause.onclick = () => togglePause();
  E.hud.querySelectorAll('#hTouch button').forEach(b => { const k = b.dataset.k; const on = e => { e.preventDefault(); if (!R) return; if (k === 'item') { R.player.in.item = true; return; } R.touch[k] = true; b.classList.add('on'); }; const off = () => { if (R) R.touch[k] = false; b.classList.remove('on'); }; b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off); });
  // Minikarte vorrendern
  const T = R.T, cv = document.createElement('canvas'); cv.width = cv.height = 168; const g = cv.getContext('2d'); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let q = 0; q < T.N; q++) { x0 = Math.min(x0, T.mx[q]); x1 = Math.max(x1, T.mx[q]); z0 = Math.min(z0, T.mz[q]); z1 = Math.max(z1, T.mz[q]); }
  const s = Math.min(148 / (x1 - x0), 148 / (z1 - z0)), ox = (168 - (x1 - x0) * s) / 2, oz = (168 - (z1 - z0) * s) / 2; E.mapT = { x0, z0, s, ox, oz };
  g.lineJoin = g.lineCap = 'round'; g.beginPath(); for (let q = 0; q <= T.N; q += 2) { const a = q % T.N, px = ox + (T.mx[a] - x0) * s, pz = oz + (T.mz[a] - z0) * s; q ? g.lineTo(px, pz) : g.moveTo(px, pz); } g.closePath(); g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 9; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 5; g.stroke();
  for (const sc of T.sc) { g.beginPath(); g.moveTo(ox + (sc.x0 - x0) * s, oz + (sc.z0 - z0) * s); g.lineTo(ox + (sc.x0 + sc.dx * sc.L - x0) * s, oz + (sc.z0 + sc.dz * sc.L - z0) * s); g.strokeStyle = '#ffe14d'; g.lineWidth = 3; g.setLineDash([4, 3]); g.stroke(); g.setLineDash([]); }
  g.fillStyle = '#fff'; g.fillRect(ox + (T.mx[0] - x0) * s - 4, oz + (T.mz[0] - z0) * s - 2, 8, 4); E.mapImg = cv;
  // Startaufstellung
  h.hGrid.innerHTML = `<h4>${CZ('Startaufstellung', 'Starting grid')}</h4>` + R.order.map(k => `<div class="${k.isPlayer ? 'me' : ''}"><b>${k.rank}</b><i style="${swatch(k.look.col)}"></i><span>${esc(k.name)}</span></div>`).join('');
}
function hudMsg(t, kind) { if (!E || !E.h || !E.h.hMsgs) return; const d = document.createElement('div'); d.className = 'cz-m cz-' + (kind || 'ok'); d.textContent = t; E.h.hMsgs.appendChild(d); while (E.h.hMsgs.children.length > 3) E.h.hMsgs.firstChild.remove(); setTimeout(() => d.remove(), 2200); }
function hudCount(t) { if (!E || !E.h || !E.h.hCount) return; const c = E.h.hCount; c.textContent = t; c.className = 'cz-count'; void c.offsetWidth; c.className = 'cz-count cz-show' + (t === 'GO!' ? ' cz-go' : ''); }
function hudTick(dt) {
  const h = E.h, p = R.player; if (!h || !h.hPos) return; E.hudT = (E.hudT || 0) + dt; SND.engSet(Math.abs(p.vF), p.in.thr, R.phase === 'race' || R.phase === 'fin' || R.phase === 'count');
  if (R.flash) { h.czFlash.style.transition = 'none'; h.czFlash.style.background = R.flash; h.czFlash.style.opacity = 1; void h.czFlash.offsetWidth; h.czFlash.style.transition = 'opacity .7s'; h.czFlash.style.opacity = 0; R.flash = null; }
  h.hGrid.style.display = R.phase === 'intro' || (R.phase === 'count' && R.pt < 1.2) ? 'block' : 'none';
  if (E.hudT < 0.06) return; E.hudT = 0;
  h.hPos.textContent = p.rank; h.hPos.parentNode.querySelector('span').textContent = '/' + R.karts.length; h.hLap.textContent = CZ('RUNDE ', 'LAP ') + Math.min(LAPS, p.lap + 1) + '/' + LAPS;
  const rt = R.phase === 'race' || R.phase === 'fin' ? (p.fin != null ? p.fin : R.raceT) : 0; h.hTime.textContent = fmtT(rt); const lt = p.lapTimes; h.hLapT.textContent = lt.length ? CZ('Letzte ', 'Last ') + fmtT(lt[lt.length - 1]) + (SV.best[R.T.D.id] ? ' · ' + CZ('Best ', 'Best ') + fmtT(SV.best[R.T.D.id]) : '') : (SV.best[R.T.D.id] ? CZ('Bestzeit ', 'Best ') + fmtT(SV.best[R.T.D.id]) : '');
  h.hCoins.textContent = p.coins; h.hKmh.textContent = Math.round(Math.abs(p.vF) * 3.6); h.hSpd.style.width = cl(Math.abs(p.vF) / (p.st.vmax * 1.38), 0, 1) * 100 + '%';
  h.hDrift.style.width = p.drift.on ? Math.min(100, p.drift.t / 2.7 * 100) + '%' : '0%'; h.hDrift.style.background = ['#fff', '#4da3ff', '#ff9f1c', '#c66bff'][p.drift.lvl]; h.hBoost.style.width = cl(p.boostT / 2.2, 0, 1) * 100 + '%';
  const it = h.hItem; if (p.rollT > 0) { h.hItemI.textContent = ITEMS[ITEM_IDS[Math.floor(R.t * 14) % ITEM_IDS.length]].ic; h.hItemN.textContent = '…'; it.className = 'cz-item roll'; }
  else if (p.item) { h.hItemI.textContent = ITEMS[p.item].ic; h.hItemN.textContent = nameOf(ITEMS[p.item]); it.className = 'cz-item has'; it.style.setProperty('--ic', ITEMS[p.item].c); }
  else { h.hItemI.textContent = ''; h.hItemN.textContent = ''; it.className = 'cz-item'; }
  h.hWrong.style.display = p.wrong > 1.2 && R.phase === 'race' ? 'block' : 'none'; h.hCp.className = 'cz-cp' + (R.cpFlash > 0.5 ? ' on' : ''); h.hMirror.hidden = !R.mirror;
  if (R.mirror) { const mw = Math.round(Math.min(320, innerWidth * 0.36)), mh = Math.round(mw * 0.3); Object.assign(h.hMirror.style, { width: mw + 'px', height: mh + 'px', left: Math.round((innerWidth - mw) / 2) + 'px', top: '64px' }); }
  // Minikarte
  const g = h.map, M = E.mapT; g.clearRect(0, 0, 168, 168); g.drawImage(E.mapImg, 0, 0); for (const k of R.order.slice().reverse()) { const x = M.ox + (k.x - M.x0) * M.s, z = M.oz + (k.z - M.z0) * M.s; g.beginPath(); g.arc(x, z, k.isPlayer ? 5.5 : 3.8, 0, TAU); g.fillStyle = k.isPlayer ? '#ffd60a' : '#' + new THREE.Color(k.look.col.hex).getHexString(); g.fill(); g.lineWidth = k.isPlayer ? 2 : 1; g.strokeStyle = '#000'; g.stroke(); }
}
// ---- Pause, Start, Ende -----------------------------------------------------------------------------------------------------------------
function togglePause() {
  if (!E || E.mode !== 'race' || !R || R.done) return; E.paused = !E.paused; SND.engSet(0, 0, false);
  if (E.paused) { E.ov.hidden = false; E.ov.innerHTML = `<div class="cz-pause"><h2>${CZ('Pause', 'Paused')}</h2><div class="cz-pbtns"><button class="btn pri" id="pResume" type="button">${CZ('Fortsetzen', 'Resume')}</button><button class="btn" id="pRestart" type="button">${CZ('Neustart', 'Restart')}</button><button class="btn" id="pQuit" type="button">${CZ('Beenden', 'Quit')}</button></div><p class="mute">${CZ('Strecke', 'Track')}: ${nameOf(R.T.D)} · ${nameOf(DIFFS[R.diff])}</p></div>`; $('#pResume', E.ov).onclick = togglePause; $('#pRestart', E.ov).onclick = () => { E.paused = false; startRace(R.tIdx, R.diff); }; $('#pQuit', E.ov).onclick = () => { E.paused = false; endToHub(); }; $('#pResume', E.ov).focus(); }
  else { E.ov.hidden = true; E.last = performance.now(); }
}
function endToHub() { if (E && R) { SND.engStop(); disposeRace(); } E.ov.hidden = true; showHub(); }
function startRace(ti, di) {
  if (!E) return; if (!E.rd) { showHub('race'); return; }
  try {
    SND.init(); SND.engStop(); E.paused = false; disposeRace(); newRace(ti, di); buildRaceScene(R); R.onDone = showResults; E.mode = 'race'; E.root.classList.add('race'); E.root.classList.remove('g3d'); E.ui.innerHTML = ''; E.ov.hidden = true; E.hud.hidden = false; buildHud(); resizeE(); SND.engStart(); E.last = performance.now(); E.errShown = false;
    R.gasT = null; hudMsg(nameOf(R.T.D), 'ok');
  } catch (err) { console.error('[chaos] Start fehlgeschlagen', err); disposeRace(); showHub('race'); const b = $('#czBody', E.ui); if (b) b.insertAdjacentHTML('afterbegin', `<div class="cz-warn">${CZ('Das Rennen konnte nicht gestartet werden (', 'The race could not be started (')}${esc(String(err && err.message || err))})</div>`); }
}
function showResults(res) {
  if (!E) return; E.mode = 'results'; E.hud.hidden = true; E.root.classList.remove('race'); SND.engStop(); const t = TDEF[res.track];
  const medal = ['🥇', '🥈', '🥉'][res.pos - 1] || '🏁';
  uiHtml(`<div class="cz-res"><div class="cz-restop"><div class="cz-medal">${medal}</div><div><h1>${CZ('Platz ', 'Place ')}${res.pos}<small> / ${res.n}</small></h1><p>${nameOf(t)} · ${nameOf(DIFFS[res.diff])}${res.time != null ? ' · ' + fmtT(res.time) : ''}${res.record ? ' · <b class="gold">' + CZ('Neue Bestzeit!', 'New record!') + '</b>' : ''}</p></div><div class="bal"><small>${tr('eco_coins')}</small><b>${bal()}</b></div></div>
    <div class="cz-resgrid"><div class="cz-card"><h3>${CZ('Wertung', 'Standings')}</h3><table class="tbl cz-tbl"><thead><tr><th>#</th><th>${CZ('Fahrer', 'Racer')}</th><th>${CZ('Zeit', 'Time')}</th></tr></thead><tbody>${res.order.map((r, i) => `<tr class="${r.isPlayer ? 'me' : ''}"><td>${i + 1}</td><td><i class="cz-sw s" style="${swatch({ hex: r.color, mode: r.rainbow ? 'rainbow' : '' })}"></i> ${esc(r.name)}</td><td>${r.fin != null ? fmtT(r.fin) : CZ('nicht im Ziel', 'unfinished')}</td></tr>`).join('')}</tbody></table>${res.laps.length ? `<p class="mute">${CZ('Deine Runden', 'Your laps')}: ${res.laps.map(fmtT).join(' · ')}</p>` : ''}</div>
      <div class="cz-card"><h3>${CZ('Belohnung', 'Rewards')}</h3>${res.rows.map(r => `<div class="cz-rw"><span>${r[0]}</span><b class="${r[1] < 0 ? 'cz-neg' : ''}">${r[1] < 0 ? '−' : '+'}${money(Math.abs(r[1]))}</b></div>`).join('')}<div class="cz-rw cz-tot"><span>${CZ('Gesamt', 'Total')}</span><b>+${money(res.total)}</b></div><div class="cz-rw"><span>XP</span><b>+${res.xp}</b></div>
        <p class="mute">${CZ('Treffer', 'Hits')}: ${res.hits} · Items: ${res.items} · ${CZ('Münzen', 'Coins')}: ${res.coins}</p>
        ${res.newAch.length ? `<h3 class="cz-h3">${CZ('Neue Erfolge', 'New achievements')}</h3>${res.achRows.map((r, i) => `<div class="cz-rw cz-achrow"><span>🏆 ${r[0]}</span><b>+${money(r[1])}</b></div>`).join('')}${res.newAch.filter(a => COLS.some(c => c.ex === a.id)).map(a => `<p class="gold">🎨 ${CZ('Neue Lackierung freigeschaltet: ', 'New paint unlocked: ')}${nameOf(COLS.find(c => c.ex === a.id))}</p>`).join('')}` : ''}</div></div>
    <div class="cz-resbtns"><button class="btn pri" id="rAgain" type="button">${CZ('Nochmal', 'Again')}</button><button class="btn" id="rOther" type="button">${CZ('Andere Strecke', 'Other track')}</button><button class="btn" id="rGarage" type="button">${CZ('Garage', 'Garage')}</button><button class="btn" id="rMenu" type="button">${CZ('Hauptmenü', 'Main menu')}</button></div></div>`);
  const ti = res.track, di = res.diff; $('#rAgain', E.ui).onclick = () => startRace(ti, di); $('#rOther', E.ui).onclick = () => { disposeRace(); showHub('race'); }; $('#rGarage', E.ui).onclick = () => { disposeRace(); showHub('garage'); }; $('#rMenu', E.ui).onclick = () => closeChaos();
  $('#rAgain', E.ui).focus(); E.root.classList.remove('g3d');
}
// ---- Tasten --------------------------------------------------------------------------------------------------------------------------------------------
const GK = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'Space', 'KeyC', 'KeyR', 'KeyP', 'Escape', 'KeyM']);
function onKeyDown(e) {
  if (!E) return; const race = E.mode === 'race' && R && !R.done;
  if (!race) { if (e.code === 'Escape' && !e.repeat) { e.stopPropagation(); if (E.mode === 'hub') closeChaos(); else if (E.mode === 'results') { disposeRace(); showHub('race'); } } return; }
  if (!GK.has(e.code)) return; e.preventDefault(); e.stopPropagation(); if (e.repeat && e.code !== 'Space') { return; }
  if (e.code === 'KeyP' || e.code === 'Escape') { if (!e.repeat) togglePause(); return; } if (E.paused) return;
  const p = R.player;
  if (e.code === 'Space') { if (!e.repeat) p.in.item = true; } else if (e.code === 'KeyC') { R.cam = (R.cam + 1) % 3; SV.cam = R.cam; svSave(); hudMsg([CZ('Kamera: Nah', 'Camera: Chase'), CZ('Kamera: Weit', 'Camera: Far'), CZ('Kamera: Cockpit-nah', 'Camera: Close')][R.cam], 'ok'); }
  else if (e.code === 'KeyR') { if (!p.fin && !p.fallT && R.phase === 'race') { respawnMain(R, p, p.q.s); hudMsg(CZ('Zurückgesetzt', 'Reset'), 'ok'); } }
  else if (e.code === 'KeyM') { R.mirror = !R.mirror; } else R.keys[e.code] = true;
}
function onKeyUp(e) { if (!E || !R) return; if (GK.has(e.code)) { R.keys[e.code] = false; if (E.mode === 'race') { e.stopPropagation(); e.preventDefault(); } } }
function onBlur() { if (E && E.mode === 'race' && R && !R.done && !E.paused) togglePause(); if (R) for (const k in R.keys) R.keys[k] = false; }

// ---- Öffnen / Schließen --------------------------------------------------------------------------------------------------------------------------------------
function openChaos() {
  if (E) return; try { if (typeof killMenuShow === 'function') killMenuShow(); } catch (e) { /* */ } try { if (typeof Aud !== 'undefined') Aud.init(); } catch (e) { /* */ }
  svLoad(); const root = document.createElement('div'); root.className = 'cz-root'; root.id = 'czRoot';
  root.innerHTML = `<canvas id="czCv"></canvas><div class="cz-bg"></div><div class="cz-ui" id="czUi"></div><div class="cz-hud" id="czHud" hidden></div><div class="cz-ov" id="czOv" hidden></div>`;
  document.body.appendChild(root); E = { root, cv: $('#czCv', root), ui: $('#czUi', root), hud: $('#czHud', root), ov: $('#czOv', root), rd: null, noGL: false, mode: 'hub', tab: 'race', raf: 0, last: performance.now(), frames: 0, paused: false, gs: { cat: 'kart', sel: {} } };
  try { if (!window.WebGLRenderingContext) throw new Error('kein WebGL'); E.rd = new THREE.WebGLRenderer({ canvas: E.cv, antialias: false, alpha: true, powerPreference: 'high-performance' }); E.rd.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); E.rd.setClearColor(0x000000, 0); buildGarageScene(); }
  catch (err) { console.warn('[chaos] WebGL nicht verfügbar', err); E.noGL = true; if (E.rd) { try { E.rd.dispose(); } catch (e) { /* */ } } E.rd = null; }
  E.kd = onKeyDown; E.ku = onKeyUp; E.bl = onBlur; E.rz = resizeE; window.addEventListener('keydown', E.kd, true); window.addEventListener('keyup', E.ku, true); window.addEventListener('blur', E.bl); window.addEventListener('resize', E.rz);
  showHub('race'); E.raf = requestAnimationFrame(t => { E.last = t; loop(t); });
}
function closeChaos() {
  if (!E) return; const e = E; cancelAnimationFrame(e.raf); window.removeEventListener('keydown', e.kd, true); window.removeEventListener('keyup', e.ku, true); window.removeEventListener('blur', e.bl); window.removeEventListener('resize', e.rz);
  try { disposeRace(); } catch (x) { /* */ } try { if (e.gkObj) e.gkObj.dispose(); if (e.gsc) e.gsc.traverse(c => { if (c.geometry) c.geometry.dispose(); if (c.material) c.material.dispose(); }); } catch (x) { /* */ }
  if (e.rd) { try { e.rd.dispose(); e.rd.forceContextLoss(); } catch (x) { /* */ } } SND.close(); e.root.remove(); E = null;
  try { if (typeof renderMain === 'function') renderMain(); } catch (x) { console.error(x); }
}

// ---- Test-Hooks (für automatisierte Tests) ------------------------------------------------------------------------------------------------------------
window.__chaos = {
  get R() { return R; }, get E() { return E; }, get SV() { return SV; }, open: openChaos, close: closeChaos, hub: showHub, start: startRace, buy: buyItem, svLoad, svSave,
  ff(sec) { if (!R) return null; let n = Math.floor(sec / STEP); while (n-- > 0 && !R.done) stepRace(R, STEP); return R.phase; },
  stepAll(sec) { if (!R) return; let n = Math.floor(sec / STEP); while (n-- > 0) stepRace(R, STEP); },
  place(i, dArc, lat) { const k = R.karts[i], T = R.T, p = R.player; placeKart(R, k, -1, p.q.arc + dArc, lat || 0); k.P = p.P + dArc / T.ds; queryRoad(T, k.x, k.z, ((k.P % T.N) + T.N) % T.N, k.q); }, freeze(i, on) { R.karts[i].frozen = on !== false; },
  auto(on) { if (R) R.player.auto = on !== false; }, give(id) { if (R) { R.player.item = id; R.player.rollT = 0; R.player.mystery = false; } }, use(back) { return R ? useItem(R, R.player, !!back) : false; },
  tracks: TDEF, track: getTrack, ITEM_IDS, ACH, KARTS, COLS, TYRES, RIMS, GLOWS, SPOILS, FLAMES, SKINS, STEP, LAPS, DIFFS, hitKart: (k, t, s) => hitKart(R, k, t, s), newSave() { SV = SV_DEF(); svSave(); },
};

// ---- Registrierung im Spielmodus-Menü (verzögert: modes.js wird erst nach dieser Datei ausgewertet) ----------------------------------------------------------------
function register() {
  try {
    I18N.de.m_chaos = 'Chaos Racing'; I18N.de.m_chaos_d = 'Kart-Rennen mit Items, Abkürzungen und Fallen.'; I18N.en.m_chaos = 'Chaos Racing'; I18N.en.m_chaos_d = 'Kart racing with items, shortcuts and traps.'; I18N.de.eco_chaos = 'Chaos Racing'; I18N.en.eco_chaos = 'Chaos Racing';
    if (MODE_LIST.indexOf('chaos') < 0) MODE_LIST.splice(Math.max(0, MODE_LIST.indexOf('tut')), 0, 'chaos'); MODE_ICON.chaos = '🏎'; MODE_HANDLERS.chaos = openChaos;
    if (typeof scr !== 'undefined' && scr === 'main' && typeof renderMain === 'function') renderMain();
  } catch (e) { console.error('[chaos] Registrierung fehlgeschlagen', e); }
}
setTimeout(register, 0);
})();
