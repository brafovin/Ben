// ---- Design-Daten: gemeinsamer Vertrag zwischen Shop, Garage, Helmeditor und 3D-Darstellung -------------------
// Alle Designs sind schlichte JSON-Objekte (werden in localStorage gespeichert und als Design-Code geteilt).
const FIN = ['gloss', 'matte', 'metal', 'chrome', 'carbon', 'holo', 'pearl', 'gold'];          // Oberfläche
const L_PATS = ['none', 'stripe', 'dual', 'split', 'checker', 'chevron', 'diag', 'hoops', 'fade', 'dots'];
const H_PATS = ['none', 'stripe', 'dual', 'bolt', 'flames', 'stars', 'diag', 'checker', 'wave', 'chevron'];
const S_PATS = ['none', 'stripe', 'chev', 'panels', 'split', 'fade', 'shoulder'];
const G_PATS = ['none', 'stripe', 'cuff', 'dots'];
const RIM_STYLES = ['spoke5', 'aero', 'mesh', 'split'];
const DECO_KINDS = ['flag', 'neon', 'trophy', 'banner', 'plant', 'poster', 'beacon', 'cone'];
const GAR_BG = ['plain', 'stripes', 'brick', 'tech', 'night'];
const H_AREAS = ['top', 'left', 'right', 'front', 'back'];                  // Oberseite, Seiten, Vorderseite+Kinn, Hinterseite
const VISOR_FIN = ['tint', 'mirror', 'iri'];
const FX = ['none', 'pulse', 'rainbow'];                                    // animierte Lichteffekte
const HEX = /^#[0-9a-f]{6}$/i;
const hx = (v, d) => (typeof v === 'string' && HEX.test(v)) ? v : d;
const oneOf = (v, list, d) => list.includes(v) ? v : d;

// Lackierung: {main, sec, acc, pat, fin, grad(0|1: Verlauf main->sec entlang des Autos), fx}
function livNorm(d) {
  d = d || {};
  return { main: hx(d.main, '#e8002d'), sec: hx(d.sec, '#151515'), acc: hx(d.acc, '#ffffff'), pat: oneOf(d.pat, L_PATS, 'none'), fin: oneOf(d.fin, FIN, 'gloss'), grad: d.grad ? 1 : 0, fx: oneOf(d.fx, FX, 'none'), sp: String(d.sp || '').slice(0, 10), spc: hx(d.spc, '#ffffff'),
    logo: (typeof d.logo === 'string' && d.logo.indexOf('data:image/png;base64,') === 0 && d.logo.length < 120000) ? d.logo : '', lx: Number.isFinite(+d.lx) ? +d.lx : 0.5, ly: Number.isFinite(+d.ly) ? +d.ly : 0.3, ls: Number.isFinite(+d.ls) ? +d.ls : 0.3, nx: Number.isFinite(+d.nx) ? +d.nx : 0.5, ny: Number.isFinite(+d.ny) ? +d.ny : 0.7,
    stk: Array.isArray(d.stk) ? d.stk.slice(0, 4).map(s => ({ t: String(s.t || '').slice(0, 8), x: +s.x || 0.5, y: +s.y || 0.5, s: Math.max(6, Math.min(30, +s.s || 14)), c: hx(s.c, '#ffffff') })) : [] };
}
// Helm: Basis plus pro Bereich überschreibbare Werte.  area = {c, c2, pat, acc}  (alle optional)
// {base, acc, pat, grad(#hex|null), fin, visor, visorFin, vents(0|1), ventCol, num, numCol, name, nameCol, spon:[ids], areas:{top,left,right,front,back}}
function helmNorm(d) {
  d = d || {};
  const o = {
    base: hx(d.base || d.main, '#f2f2f2'), acc: hx(d.acc, '#e8002d'), pat: oneOf(d.pat, H_PATS, 'none'), grad: hx(d.grad, null), fin: oneOf(d.fin, FIN, 'gloss'),
    visor: hx(d.visor, '#111111'), visorFin: oneOf(d.visorFin, VISOR_FIN, 'tint'), vents: d.vents == null ? 1 : (d.vents ? 1 : 0), ventCol: hx(d.ventCol, '#15161a'),
    num: String(d.num || '').slice(0, 3), numCol: hx(d.numCol, '#ffffff'), name: String(d.name || '').slice(0, 10).toUpperCase(), nameCol: hx(d.nameCol, '#ffffff'),
    spon: Array.isArray(d.spon) ? d.spon.filter(x => typeof x === 'string').slice(0, 4) : [], areas: {},
  };
  H_AREAS.forEach(a => {
    const s = d.areas && d.areas[a]; if (!s) return;
    const t = {}; if (hx(s.c, null)) t.c = s.c; if (hx(s.c2, null)) t.c2 = s.c2; if (hx(s.acc, null)) t.acc = s.acc; if (H_PATS.includes(s.pat)) t.pat = s.pat;
    if (Object.keys(t).length) o.areas[a] = t;
  });
  return o;
}
// Rennanzug {main, sec, acc, pat, fin}; Handschuhe {main, acc, pat, fin}; Felgen {col, style, glow('' oder #hex)}; Lenkrad {body, acc, btn, fin}; Garage {col, bg}
const suitNorm = d => { d = d || {}; return { main: hx(d.main, '#1b1c22'), sec: hx(d.sec, '#e8002d'), acc: hx(d.acc, '#ffffff'), pat: oneOf(d.pat, S_PATS, 'none'), fin: oneOf(d.fin, FIN, 'matte') }; };
const gloveNorm = d => { d = d || {}; return { main: hx(d.main, '#17181c'), acc: hx(d.acc, '#e8002d'), pat: oneOf(d.pat, G_PATS, 'none'), fin: oneOf(d.fin, FIN, 'matte') }; };
const rimNorm = d => { d = d || {}; return { col: hx(d.col, '#3a3d45'), style: oneOf(d.style, RIM_STYLES, 'spoke5'), glow: d.glow ? hx(d.glow, '') : '' }; };
const wheelNorm = d => { d = d || {}; return { body: hx(d.body, '#24262c'), acc: hx(d.acc, '#e8002d'), btn: hx(d.btn, '#2fd06a'), fin: oneOf(d.fin, FIN, 'carbon') }; };
const garNorm = d => { d = d || {}; return { col: hx(d.col, '#2a2d36'), bg: oneOf(d.bg, GAR_BG, 'tech') }; };
const decoNorm = d => { d = d || {}; return { kind: oneOf(d.kind, DECO_KINDS, 'flag'), c1: hx(d.c1, '#e8002d'), c2: hx(d.c2, '#ffffff') }; };
// Sieges-Animation {kind: confetti|fireworks|flames|spin|smoke|golden, c1, c2}; Startnummer {font, col, edge}
const ANIM_KINDS = ['confetti', 'fireworks', 'flames', 'spin', 'smoke', 'golden'];
const animNorm = d => { d = d || {}; return { kind: oneOf(d.kind, ANIM_KINDS, 'confetti'), c1: hx(d.c1, '#ffd60a'), c2: hx(d.c2, '#e8002d') }; };
