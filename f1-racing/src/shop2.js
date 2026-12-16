// ---- Update 4.0: Katalog (prozedural erzeugt), Seltenheiten, Shop-Rotation, Inventar --------------------------------
// Alles ist reine Spielwährung. Es gibt keine Echtgeld-Käufe und keine Möglichkeit, echtes Geld einzuzahlen.
const RARS = [
  { id: 'common', w: 45, lo: 5000, hi: 25000 }, { id: 'uncommon', w: 27, lo: 25000, hi: 75000 }, { id: 'rare', w: 16, lo: 75000, hi: 200000 },
  { id: 'epic', w: 8, lo: 200000, hi: 500000 }, { id: 'legendary', w: 3, lo: 500000, hi: 1500000 }, { id: 'mythic', w: 0.9, lo: 1500000, hi: 5000000 },
  { id: 'collector', w: 0.1, lo: 5000000, hi: 25000000 },
];
// Geplante Inhaltsmengen (SHOP 2.0) und Angebote pro Aktualisierung
const CAT_COUNT = { liv: 500, helm: 400, suit: 200, glove: 150, rim: 100, wheel: 100, visor: 75, deco: 50, anim: 50, num: 60, spon: 40, banner: 40, frame: 30 };
const CAT_SLOTS = { liv: 10, helm: 10, suit: 6, glove: 5, rim: 4, wheel: 4, visor: 4, deco: 3, anim: 3, num: 3, spon: 3, banner: 3, frame: 2 };
const SECTIONS = { liv: ['liv', 'rim', 'num'], helm: ['helm', 'visor'], wear: ['suit', 'glove'], acc: ['wheel', 'deco', 'anim', 'spon', 'banner', 'frame'] };
const CAT_ICON = { liv: '🏎', helm: '🪖', suit: '🥋', glove: '🧤', rim: '🛞', wheel: '🎛', visor: '🕶', deco: '🏆', anim: '🎆', num: '🔢', spon: '🏷', banner: '🚩', frame: '🖼' };
const rarOf = id => RARS.find(r => r.id === id);

function mkRng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function hsl2hex(h, s, l) { h = ((h % 360) + 360) % 360; const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); }
const pick = (R, a) => a[Math.floor(R() * a.length) % a.length];
function scheme(R) {
  const h = R() * 360, k = R();
  if (k < 0.16) return { main: hsl2hex(h, .78, .5), sec: '#15161a', acc: '#ffffff' };
  if (k < 0.32) return { main: '#101114', sec: hsl2hex(h, .85, .52), acc: hsl2hex(h + 30, .9, .62) };
  if (k < 0.48) return { main: '#f1f3f6', sec: hsl2hex(h, .72, .46), acc: hsl2hex(h + 180, .72, .5) };
  if (k < 0.66) return { main: hsl2hex(h, .7, .4), sec: hsl2hex(h + 150, .7, .55), acc: '#ffffff' };
  if (k < 0.82) return { main: hsl2hex(h, .6, .17), sec: hsl2hex(h + 20, .85, .55), acc: hsl2hex(h + 200, .9, .62) };
  return { main: hsl2hex(h, .8, .55), sec: hsl2hex(h + 120, .7, .4), acc: hsl2hex(h + 240, .8, .66) };
}
const FIN_BY_RAR = {
  common: ['gloss', 'gloss', 'matte'], uncommon: ['gloss', 'matte', 'pearl'], rare: ['metal', 'pearl', 'matte', 'gloss'], epic: ['metal', 'carbon', 'pearl', 'chrome'],
  legendary: ['chrome', 'gold', 'carbon', 'metal'], mythic: ['holo', 'chrome', 'gold'], collector: ['holo', 'gold', 'carbon', 'chrome'],
};
const GRAD_P = { common: 0, uncommon: 0.08, rare: 0.25, epic: 0.45, legendary: 0.6, mythic: 0.8, collector: 1 };
const RI = r => RAR_ORDER.indexOf(r);
const W1 = [['Crimson', 'Karmesin'], ['Midnight', 'Mitternacht'], ['Solar', 'Solar'], ['Arctic', 'Arktis'], ['Ember', 'Glut'], ['Cobalt', 'Kobalt'], ['Jade', 'Jade'], ['Onyx', 'Onyx'], ['Ivory', 'Elfenbein'], ['Violet', 'Violett'],
  ['Amber', 'Bernstein'], ['Steel', 'Stahl'], ['Neon', 'Neon'], ['Sunset', 'Abendrot'], ['Storm', 'Sturm'], ['Forest', 'Wald'], ['Ocean', 'Ozean'], ['Desert', 'Wüste'], ['Copper', 'Kupfer'], ['Platinum', 'Platin'],
  ['Scarlet', 'Scharlach'], ['Azure', 'Azur'], ['Lime', 'Limette'], ['Rose', 'Rosé'], ['Graphite', 'Graphit'], ['Ruby', 'Rubin'], ['Emerald', 'Smaragd'], ['Sapphire', 'Saphir'], ['Obsidian', 'Obsidian'], ['Titan', 'Titan'],
  ['Lava', 'Lava'], ['Frost', 'Frost'], ['Mint', 'Minze'], ['Coral', 'Koralle'], ['Indigo', 'Indigo'], ['Bronze', 'Bronze'], ['Pearl', 'Perle'], ['Shadow', 'Schatten'], ['Velvet', 'Samt'], ['Turbo', 'Turbo']];
const W2 = ['Apex', 'Vortex', 'Phantom', 'Aurora', 'Blaze', 'Falcon', 'Mirage', 'Comet', 'Eclipse', 'Cyclone', 'Dynasty', 'Edge', 'Fury', 'Glacier', 'Horizon', 'Impulse', 'Javelin', 'Kestrel', 'Legacy', 'Meteor',
  'Nitro', 'Odyssey', 'Pulse', 'Quantum', 'Raptor', 'Spectre', 'Tempest', 'Umbra', 'Venom', 'Wraith', 'Zenith', 'Arrow', 'Bolt', 'Crest', 'Drift', 'Flare', 'Gale', 'Havoc', 'Ion', 'Jet'];
const genName = i => ({ en: W1[i % 40][0] + ' ' + W2[(i * 7 + Math.floor(i / 40)) % 40], de: W1[i % 40][1] + ' ' + W2[(i * 7 + Math.floor(i / 40)) % 40] });
const BRAND_A = ['Vel', 'Nov', 'Apex', 'Hor', 'Tur', 'Aur', 'Zen', 'Kra', 'Lum', 'Pyr', 'Syn', 'Tri', 'Qua', 'Ori', 'Vex', 'Mer'], BRAND_B = ['ox', 'a', 'ion', 'ex', 'bine', 'ora', 'ith', 'ium', 'on', 'ar', 'ix', 'is'];
const brandName = i => { const a = BRAND_A[i % 16], b = BRAND_B[(i * 5 + Math.floor(i / 16)) % 12]; return (a + b).toUpperCase(); };

// Gestaltung pro Kategorie. r = Seltenheit, R = Zufallsfunktion (fest geseedet, damit jeder Spieler denselben Katalog hat)
const GEN = {
  liv(r, R) {
    const s = scheme(R), hi = RI(r);
    return { main: s.main, sec: s.sec, acc: s.acc, pat: hi <= 0 && R() < 0.3 ? 'none' : pick(R, L_PATS.slice(1)), fin: pick(R, FIN_BY_RAR[r]), grad: R() < GRAD_P[r] ? 1 : 0, fx: hi >= 5 ? pick(R, ['pulse', 'rainbow', 'rainbow']) : hi === 4 && R() < 0.3 ? 'pulse' : 'none' };
  },
  helm(r, R) {
    const s = scheme(R), hi = RI(r), o = { base: s.main, acc: s.acc, pat: pick(R, H_PATS.slice(hi < 1 ? 0 : 1)), grad: R() < GRAD_P[r] ? s.sec : null, fin: pick(R, FIN_BY_RAR[r]), visor: pick(R, ['#111111', '#111111', '#2a3550', '#2b6fff', '#e0b84a', '#3a1d5c']), visorFin: hi >= 5 ? 'iri' : hi >= 3 ? pick(R, ['tint', 'mirror']) : 'tint', vents: 1, areas: {} };
    const n = hi < 2 ? 0 : hi < 4 ? 1 : hi < 5 ? 2 : 4;
    const pool = H_AREAS.slice(); for (let k = 0; k < n; k++) { const a = pool.splice(Math.floor(R() * pool.length), 1)[0]; o.areas[a] = { c: R() < 0.5 ? s.sec : s.acc, pat: pick(R, H_PATS), acc: s.main, c2: R() < 0.4 ? s.acc : undefined }; if (o.areas[a].c2 === undefined) delete o.areas[a].c2; }
    return o;
  },
  suit(r, R) { const s = scheme(R); return { main: s.main, sec: s.sec, acc: s.acc, pat: pick(R, S_PATS), fin: pick(R, FIN_BY_RAR[r]) }; },
  glove(r, R) { const s = scheme(R); return { main: s.main, acc: s.acc, pat: pick(R, G_PATS), fin: pick(R, FIN_BY_RAR[r]) }; },
  rim(r, R) { const hi = RI(r), cols = ['#3a3d45', '#b8bec8', '#d4af37', '#111114', '#e8002d', '#2b6fff', '#27f4d2', '#ff7a00', '#7a3cff']; return { col: pick(R, cols), style: pick(R, RIM_STYLES), glow: hi >= 3 ? pick(R, ['#27f4d2', '#ff2bd6', '#ffd60a', '#4da3ff', '#ff3b30']) : '' }; },
  wheel(r, R) { const s = scheme(R); return { body: R() < 0.6 ? '#24262c' : s.main, acc: s.sec, btn: s.acc, fin: pick(R, FIN_BY_RAR[r]) }; },
  visor(r, R) { const hi = RI(r); return { visor: pick(R, ['#2b6fff', '#e0b84a', '#cfd8e6', '#ff4fa3', '#27f4d2', '#7a3cff', '#ff7a00', '#36d17a']), visorFin: hi >= 5 ? 'iri' : hi >= 2 ? 'mirror' : 'tint' }; },
  deco(r, R) { return { kind: pick(R, DECO_KINDS), c1: pick(R, ['#e8002d', '#ffd60a', '#4da3ff', '#36d17a', '#ff7a00', '#b66dff']), c2: pick(R, ['#ffffff', '#111111', '#d4af37']) }; },
  anim(r, R) { return { kind: pick(R, ANIM_KINDS), c1: pick(R, ['#ffd60a', '#ff4fa3', '#27f4d2', '#e8002d', '#4da3ff']), c2: pick(R, ['#ffffff', '#ff7a00', '#7a3cff']) }; },
  num(r, R) { return { font: pick(R, ['impact', 'mono', 'serif', 'round']), col: pick(R, ['#ffffff', '#ffd60a', '#27f4d2', '#ff4fa3', '#d4af37', '#e8002d']), edge: pick(R, ['#000000', '#ffffff', '#1b3a8f']), fin: pick(R, FIN_BY_RAR[r]) }; },
  spon(r, R) { const s = scheme(R); return { tier: RI(r) < 2 ? 's' : RI(r) < 4 ? 'm' : 'l', c1: s.main, c2: s.acc, shape: pick(R, ['pill', 'tag', 'box']) }; },
  banner(r, R) { const s = scheme(R); return { c1: s.main, c2: s.sec, pat: pick(R, ['diag', 'stripes', 'dots', 'waves', 'grid']) }; },
  frame(r, R) { return { col: pick(R, ['#d4af37', '#b8bec8', '#e8002d', '#4da3ff', '#b66dff', '#27f4d2']), style: pick(R, ['solid', 'double', 'glow', 'dashed']) }; },
};
// Handgefertigte Sammlerstücke (nur kosmetisch). Preise aus der Vorgabe, soweit genannt.
const COLLECTORS = [
  ['liv', 'Ultimate Champion', 'Ultimativer Champion', 15000000, { main: '#0b0b0d', sec: '#d4af37', acc: '#fff1b0', pat: 'stripe', fin: 'gold', grad: 1, fx: 'pulse' }],
  ['liv', 'Carbon Black', 'Carbon Schwarz', 6500000, { main: '#0a0a0c', sec: '#1b1b20', acc: '#e8002d', pat: 'dual', fin: 'carbon', grad: 0, fx: 'none' }],
  ['liv', 'Diamond Edition', 'Diamant-Edition', 12000000, { main: '#e6f3ff', sec: '#9fd8ff', acc: '#ffffff', pat: 'fade', fin: 'holo', grad: 1, fx: 'rainbow' }],
  ['liv', 'Historic Champion', 'Historischer Champion', 5500000, { main: '#0b4a2e', sec: '#e8d44d', acc: '#ffffff', pat: 'stripe', fin: 'gloss', grad: 0, fx: 'none' }],
  ['liv', 'Royal Champion', 'Königlicher Champion', 9000000, { main: '#2a0f5c', sec: '#d4af37', acc: '#fff3b0', pat: 'chevron', fin: 'pearl', grad: 1, fx: 'pulse' }],
  ['liv', 'Platinum Legend', 'Platin-Legende', 7500000, { main: '#c9ced6', sec: '#7e8794', acc: '#ffffff', pat: 'hoops', fin: 'chrome', grad: 1, fx: 'none' }],
  ['liv', 'Black Mirror', 'Schwarzer Spiegel', 8000000, { main: '#08080a', sec: '#2b2e36', acc: '#27f4d2', pat: 'diag', fin: 'chrome', grad: 0, fx: 'pulse' }],
  ['liv', 'Aurora Prime', 'Aurora Prime', 20000000, { main: '#0d1b4c', sec: '#ff2bd6', acc: '#27f4d2', pat: 'fade', fin: 'holo', grad: 1, fx: 'rainbow' }],
  ['helm', 'Golden Champion Helmet', 'Goldener Champion-Helm', 8000000, { base: '#d4af37', acc: '#fff3b0', pat: 'dual', grad: '#8a6a10', fin: 'gold', visor: '#2b2000', visorFin: 'mirror', areas: { top: { c: '#fff3b0', pat: 'stars', acc: '#d4af37' } } }],
  ['helm', 'Diamond Edition Helmet', 'Diamant-Edition-Helm', 12000000, { base: '#e6f3ff', acc: '#ffffff', pat: 'stars', grad: '#9fd8ff', fin: 'holo', visor: '#cfd8e6', visorFin: 'iri', areas: { left: { c: '#9fd8ff', pat: 'wave', acc: '#ffffff' }, right: { c: '#9fd8ff', pat: 'wave', acc: '#ffffff' } } }],
  ['helm', 'Carbon Red Crown', 'Carbon-Rotkrone', 6000000, { base: '#0b0b0d', acc: '#e8002d', pat: 'stripe', grad: null, fin: 'carbon', visor: '#111111', visorFin: 'mirror', areas: { top: { c: '#e8002d', pat: 'chevron', acc: '#0b0b0d' }, back: { c: '#e8002d' } } }],
  ['helm', 'Royal Champion Helmet', 'Königlicher Champion-Helm', 9000000, { base: '#2a0f5c', acc: '#d4af37', pat: 'bolt', grad: '#6a3cff', fin: 'pearl', visor: '#3a1d5c', visorFin: 'iri', areas: { front: { c: '#d4af37', pat: 'dual', acc: '#2a0f5c' } } }],
  ['helm', 'Chrome Legend', 'Chrom-Legende', 7000000, { base: '#cfd8e6', acc: '#1b1b20', pat: 'checker', grad: null, fin: 'chrome', visor: '#111111', visorFin: 'mirror', areas: {} }],
  ['helm', 'Holo Prism', 'Holo-Prisma', 10000000, { base: '#101018', acc: '#27f4d2', pat: 'diag', grad: '#ff2bd6', fin: 'holo', visor: '#7a3cff', visorFin: 'iri', areas: { top: { c: '#27f4d2', c2: '#ff2bd6', pat: 'wave' } } }],
  ['suit', 'Platinum Collection', 'Platin-Kollektion', 10000000, { main: '#c9ced6', sec: '#7e8794', acc: '#ffffff', pat: 'panels', fin: 'chrome' }],
  ['suit', 'Golden Overall', 'Goldener Overall', 6000000, { main: '#d4af37', sec: '#111114', acc: '#fff3b0', pat: 'shoulder', fin: 'gold' }],
  ['suit', 'Carbon Elite', 'Carbon-Elite', 5200000, { main: '#0b0b0d', sec: '#e8002d', acc: '#ffffff', pat: 'chev', fin: 'carbon' }],
  ['suit', 'Diamond Racer', 'Diamant-Racer', 12000000, { main: '#e6f3ff', sec: '#9fd8ff', acc: '#ffffff', pat: 'fade', fin: 'holo' }],
  ['glove', 'Golden Grip', 'Goldener Griff', 5000000, { main: '#d4af37', acc: '#fff3b0', pat: 'cuff', fin: 'gold' }],
  ['glove', 'Platinum Touch', 'Platin-Touch', 6000000, { main: '#c9ced6', acc: '#ffffff', pat: 'stripe', fin: 'chrome' }],
  ['glove', 'Diamond Grip', 'Diamant-Griff', 9000000, { main: '#e6f3ff', acc: '#9fd8ff', pat: 'dots', fin: 'holo' }],
  ['rim', 'Gold Forged', 'Gold geschmiedet', 6000000, { col: '#d4af37', style: 'aero', glow: '#ffd60a' }],
  ['rim', 'Diamond Spin', 'Diamant-Spin', 8000000, { col: '#e6f3ff', style: 'mesh', glow: '#27f4d2' }],
  ['wheel', 'Mythic Gold Wheel', 'Mythisches Gold-Lenkrad', 10000000, { body: '#d4af37', acc: '#fff3b0', btn: '#ff2a2a', fin: 'gold' }],
  ['wheel', 'Mythic Carbon Wheel', 'Mythisches Carbon-Lenkrad', 7000000, { body: '#0b0b0d', acc: '#e8002d', btn: '#27f4d2', fin: 'carbon' }],
  ['wheel', 'Diamond Wheel', 'Diamant-Lenkrad', 14000000, { body: '#e6f3ff', acc: '#7a3cff', btn: '#ffd60a', fin: 'holo' }],
  ['visor', 'Diamond Mirror', 'Diamant-Spiegel', 5500000, { visor: '#e6f3ff', visorFin: 'mirror' }],
  ['visor', 'Aurora Prism', 'Aurora-Prisma', 7000000, { visor: '#7a3cff', visorFin: 'iri' }],
  ['deco', 'Golden Trophy', 'Goldene Trophäe', 5000000, { kind: 'trophy', c1: '#d4af37', c2: '#fff3b0' }],
  ['deco', 'Champion Beacon', 'Champion-Leuchtfeuer', 6000000, { kind: 'beacon', c1: '#ffd60a', c2: '#ffffff' }],
  ['anim', 'Golden Rain', 'Goldregen', 5000000, { kind: 'golden', c1: '#ffd60a', c2: '#fff3b0' }],
  ['anim', 'Inferno Celebration', 'Inferno-Feier', 8000000, { kind: 'flames', c1: '#ff7a00', c2: '#ffd60a' }],
  ['num', 'Golden Number', 'Goldene Nummer', 5000000, { font: 'impact', col: '#d4af37', edge: '#ffffff', fin: 'gold' }],
  ['num', 'Platinum Number', 'Platin-Nummer', 6000000, { font: 'round', col: '#c9ced6', edge: '#111114', fin: 'chrome' }],
  ['banner', 'Royal Banner', 'Königliches Banner', 5000000, { c1: '#2a0f5c', c2: '#d4af37', pat: 'diag' }],
  ['frame', 'Champion Frame', 'Champion-Rahmen', 5500000, { col: '#d4af37', style: 'glow' }],
];
const CAT = {}, CAT_LIST = [], CAT_BY = {};
function addItem(it) { CAT[it.id] = it; CAT_LIST.push(it); (CAT_BY[it.cat] || (CAT_BY[it.cat] = [])).push(it); }
(function buildCatalog() {
  // handgefertigte Sammlerstücke
  COLLECTORS.forEach((c, i) => addItem({ id: 'c_' + c[0] + '_' + i, cat: c[0], r: 'collector', p: c[3], n: { en: c[1], de: c[2] }, d: c[4] }));
  const collPer = {}; COLLECTORS.forEach(c => collPer[c[0]] = (collPer[c[0]] || 0) + 1);
  // Verteilung der übrigen Gegenstände: Anteil je Seltenheit (Sammlerstücke ausgenommen)
  const share = [0.34, 0.26, 0.19, 0.11, 0.06, 0.04];
  Object.keys(CAT_COUNT).forEach(cat => {
    const total = CAT_COUNT[cat] - (collPer[cat] || 0), R = mkRng(1000 + cat.charCodeAt(0) * 31 + cat.length * 7 + cat.charCodeAt(cat.length - 1));
    let idx = 0;
    share.forEach((sh, ri) => {
      const rid = RARS[ri].id, n = ri === 5 ? total - idx : Math.round(total * sh), lo = RARS[ri].lo, hi = RARS[ri].hi;
      for (let k = 0; k < n && idx < total; k++, idx++) {
        const nmx = cat === 'spon' ? { en: brandName(idx), de: brandName(idx) } : genName(idx);
        const price = Math.round((lo + (hi - lo) * Math.pow(R(), 1.6)) / (lo < 100000 ? 500 : lo < 1000000 ? 5000 : 50000)) * (lo < 100000 ? 500 : lo < 1000000 ? 5000 : 50000);
        addItem({ id: cat + '_' + idx, cat, r: rid, p: clamp(price, lo, hi), n: nmx, d: GEN[cat](rid, R) });
      }
    });
  });
  // Altbestand der ersten Version (nicht mehr im Shop, aber im Besitz sichtbar)
  LIVERIES.forEach(l => addItem({ id: l.id, cat: 'liv', r: l.r, p: l.p, n: l.n, d: livNorm(l.d), legacy: 1 }));
  HELMETS.forEach(h => addItem({ id: h.id, cat: 'helm', r: h.r, p: h.p, n: h.n, d: helmNorm(h.d), legacy: 1 }));
})();
const CATALOG_STATS = () => { const o = {}; CAT_LIST.forEach(i => { if (i.legacy) return; o[i.cat] = (o[i.cat] || 0) + 1; }); return o; };
const itName = it => (it.n && (it.n[LANG] || it.n.en || it.n.de)) || it.id;

// ---- Konto-Erweiterung: Inventar, Ausrüstung, Shop-Zustand, Wunschliste, Sponsoren ---------------------------------
function ecoX() {
  const d = eco();
  if (!d.x) {
    d.x = { eq: { liv: '', helm: '', suit: '', glove: '', rim: '', wheel: '', visor: '', anim: '', num: '', banner: '', frame: '', deco: [] },
      suit: null, glove: null, rim: null, wheel: null, gar: { col: '#2a2d36', bg: 'tech' }, shop: { n: 0, offers: [], wish: {}, notice: [], seen: {}, pending: false }, sp: { active: [] }, tit: '', hel: [null, null, null, null, null] };
    // Altbestand ins Inventar übernehmen
    for (const id in d.own) if (CAT[id]) d.own[id] = 1;
  }
  const x = d.x; x.eq.deco = x.eq.deco || []; x.shop = x.shop || { n: 0, offers: [], wish: {}, notice: [], seen: {} }; x.shop.wish = x.shop.wish || {}; x.shop.seen = x.shop.seen || {}; x.shop.notice = x.shop.notice || []; x.sp = x.sp || { active: [] };
  return x;
}
const owns = id => !!eco().own[id];
const ownedOf = cat => (CAT_BY[cat] || []).filter(i => owns(i.id));
const unlockedFins = cat => { const s = new Set(['gloss', 'matte', 'metal', 'pearl']); ownedOf(cat).forEach(i => { const f = i.d && i.d.fin; if (f) s.add(f); }); return FIN.filter(f => s.has(f)); };

// Aktuelle Auswahl: Standard-Designs, die direkt am Auto / im Garage-Showroom angezeigt werden
function curLiv() { const d = eco(); return d.liv.on ? livNorm(d.liv) : null; }
function curHelm() { const d = eco(); return d.helm.on ? helmNorm(d.helm) : null; }
function applyEquipped() {
  const d = eco(), x = ecoX();
  window.WHEEL_LOOK = x.wheel ? wheelNorm(x.wheel) : undefined;
}
function ecoLook() {
  const d = eco(), x = ecoX();
  return { livery: curLiv(), helmet: curHelm(), rim: x.rim ? rimNorm(x.rim) : null, suit: x.suit ? suitNorm(x.suit) : null, glove: x.glove ? gloveNorm(x.glove) : null, wheel: x.wheel ? wheelNorm(x.wheel) : null, anim: x.eq.anim && CAT[x.eq.anim] ? animNorm(CAT[x.eq.anim].d) : null, numItem: x.eq.num && CAT[x.eq.num] ? CAT[x.eq.num].d : null };
}
function equipItem(it, silent) {
  const d = eco(), x = ecoX(), c = it.cat, dd = it.d;
  if (c === 'liv') { Object.assign(d.liv, livNorm(dd), { on: true }); x.eq.liv = it.id; }
  else if (c === 'helm') { const keep = d.helm.num || '', nm0 = d.helm.name || ''; d.helm = Object.assign(helmNorm(dd), { on: true }); d.helm.num = keep; d.helm.name = nm0; x.eq.helm = it.id; }
  else if (c === 'visor') { d.helm.visor = dd.visor; d.helm.visorFin = dd.visorFin; d.helm.on = true; x.eq.visor = it.id; }
  else if (c === 'suit') { x.suit = suitNorm(dd); x.eq.suit = it.id; }
  else if (c === 'glove') { x.glove = gloveNorm(dd); x.eq.glove = it.id; }
  else if (c === 'rim') { x.rim = rimNorm(dd); x.eq.rim = it.id; }
  else if (c === 'wheel') { x.wheel = wheelNorm(dd); x.eq.wheel = it.id; }
  else if (c === 'deco') { const i = x.eq.deco.indexOf(it.id); if (i >= 0) x.eq.deco.splice(i, 1); else { x.eq.deco.push(it.id); if (x.eq.deco.length > 6) x.eq.deco.shift(); } }
  else x.eq[c] = it.id;
  applyEquipped(); ecoSave(); if (!silent) Aud.ui('confirm');
}
const isEquipped = it => { const x = ecoX(); return it.cat === 'deco' ? x.eq.deco.includes(it.id) : x.eq[it.cat] === it.id; };
const unequipCat = cat => { const x = ecoX(), d = eco(); if (cat === 'liv') d.liv.on = false; else if (cat === 'helm') d.helm.on = false; else if (cat === 'suit') x.suit = null; else if (cat === 'glove') x.glove = null; else if (cat === 'rim') x.rim = null; else if (cat === 'wheel') x.wheel = null; else if (cat === 'deco') x.eq.deco = []; if (cat !== 'deco') x.eq[cat] = ''; applyEquipped(); ecoSave(); };

// ---- Shop-Rotation: nach jedem abgeschlossenen Rennen -----------------------------------------------------------------
const COLL_STAY = 3;      // Sammlerstücke bleiben 3 Rennen im Shop
function rollRarity(R) { const tot = RARS.slice(0, 6).reduce((a, r) => a + r.w, 0); let v = R() * tot; for (let i = 0; i < 6; i++) { v -= RARS[i].w; if (v <= 0) return RARS[i].id; } return 'common'; }
function shopRefresh() {
  const x = ecoX(), sh = x.shop, d = eco(); sh.n++;
  const R = mkRng((Date.now() ^ (sh.n * 2654435761)) >>> 0), R2 = Math.random;
  const keepColl = sh.offers.filter(o => CAT[o.id] && CAT[o.id].r === 'collector' && o.exp > sh.n && !owns(o.id));
  const offers = keepColl.slice(), have = new Set(offers.map(o => o.id));
  Object.keys(CAT_SLOTS).forEach(cat => {
    const list = (CAT_BY[cat] || []).filter(i => !i.legacy && i.r !== 'collector' && !i.vip && !i.ev && !i.weekly && !owns(i.id));
    for (let k = 0; k < CAT_SLOTS[cat]; k++) {
      let ri = RAR_ORDER.indexOf(rollRarity(R2)), it = null;
      for (; ri >= 0 && !it; ri--) { const pool = list.filter(i => i.r === RAR_ORDER[ri] && !have.has(i.id)); if (pool.length) it = pool[Math.floor(R2() * pool.length)]; }
      if (it) { have.add(it.id); offers.push({ id: it.id, exp: sh.n + 1 }); }
    }
  });
  // Sammlerstücke: jedes einzelne hat nur 0,1 % Chance pro Aktualisierung (keine garantierte Freischaltung)
  const newColl = [];
  (CAT_LIST.filter(i => i.r === 'collector' && !owns(i.id) && !have.has(i.id))).forEach(i => { if (R2() < 0.001) { offers.push({ id: i.id, exp: sh.n + COLL_STAY }); have.add(i.id); newColl.push(i.id); } });
  sh.offers = offers; sh.lastColl = newColl; newColl.forEach(id => sh.seen[id] = 1);
  sh.notice = offers.filter(o => sh.wish[o.id]).map(o => o.id);
  sh.pending = true; ecoSave();
  return { n: sh.n, notice: sh.notice.slice(), coll: newColl };
}
function shopOffers() { const sh = ecoX().shop; if (!sh.offers.length && sh.n === 0) shopRefresh(); return ecoX().shop.offers.filter(o => CAT[o.id]); }
function offerLeft(o) { const left = o.exp - ecoX().shop.n; return Math.max(1, left); }
