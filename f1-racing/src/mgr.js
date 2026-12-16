// ---- Manager-Modus "F1 Empire": Modell (Zustand, Fahrer, Personal, Finanzen, Entwicklung, KI-Teams, Saisonablauf) -------------------------------
// Alle globalen Namen beginnen mit mgr/Mgr/MGR_. Siehe MGR_SPEC.md. Alle Namen/Talente sind frei erfunden.
const MGR_PTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], MGR_SPTS = [8, 7, 6, 5, 4, 3, 2, 1];
const MGR_AREAS = ['aero', 'engine', 'chassis', 'susp', 'tyres'];
const MGR_FACS = ['hq', 'wind', 'sim', 'rnd', 'prod', 'qual'];
const MGRX = { M: null, snap: null, on: false, keep: 0, nosave: 0, rs: 12345 };
try { if (typeof SAVE_SKIP !== 'undefined' && !SAVE_SKIP.includes('gp.mgr.slots')) SAVE_SKIP.push('gp.mgr.slots'); } catch (e) { /* Hook ist optional */ }
// ---- Hilfsfunktionen -----------------------------------------------------------------------------------------------------------------------------
const mgrCl = (v, a, b) => v < a ? a : v > b ? b : v;
function mgrR() { const M = MGRX.M; let t = M ? (M.rs = (M.rs + 0x6D2B79F5) | 0) : (MGRX.rs = (MGRX.rs + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const mgrRI = (a, b) => a + Math.floor(mgrR() * (b - a + 1));
const mgrPick = a => a[Math.floor(mgrR() * a.length)];
const mgrRn = () => (mgrR() + mgrR() + mgrR() + mgrR() - 2) * 1.7;           // ~N(0,1)
const mgrSum = (a, f) => a.reduce((s, x) => s + (f ? f(x) : x), 0);
const mgrAvg = (a, f) => a.length ? mgrSum(a, f) / a.length : 0;
const mgrMZ = (de, en) => (typeof MZ === 'function' ? MZ(de, en) : de);
function mgrMoney(n) {
  n = +n || 0; const a = Math.abs(n), s = n < 0 ? '−' : '';
  const f = (v, d) => { let x = v.toFixed(d); if (typeof LANG !== 'undefined' && LANG === 'de') x = x.replace('.', ','); return x; };
  if (typeof LANG !== 'undefined' && LANG === 'de') return s + (a >= 1e6 ? f(a / 1e6, 1) + ' Mio. €' : a >= 1e3 ? f(a / 1e3, 0) + ' Tsd. €' : Math.round(a) + ' €');
  return s + '€' + (a >= 1e6 ? f(a / 1e6, 1) + 'M' : a >= 1e3 ? f(a / 1e3, 0) + 'k' : Math.round(a));
}
const mgr = () => { if (!MGRX.M) { try { const s = store.get('mgr', null); if (s) MGRX.M = JSON.parse(s); } catch (e) { MGRX.M = null; } } return MGRX.M; };
const mgrActive = () => !!mgr();
function mgrSave() { if (MGRX.nosave || !MGRX.M) return; try { store.set('mgr', JSON.stringify(MGRX.M)); } catch (e) { /* Speicher voll */ } }
const mgrTeam = tid => { const M = mgr(); return M ? M.teams[tid == null ? M.me : tid] : null; };
const mgrDrv = did => { const M = mgr(); return M ? M.drivers[did] || null : null; };
const mgrStaff = sid => { const M = mgr(); return M ? M.staff[sid] || null : null; };
const mgrFail = err => ({ ok: false, err });
const mgrCap = () => mgr().rules.cap;
const mgrCS = () => mgrCap() / 140e6;                       // Kostenfaktor relativ zur Startobergrenze
const mgrN = () => mgr().calendar.length;
const mgrTime = () => { const M = mgr(); return M.season + '.' + String(Math.min(99, M.round)).padStart(2, '0'); };
function mgrNote(cat, de, en, tid, imp) { const M = mgr(); if (!M) return; M.news.unshift({ t: mgrTime(), cat, txt: mgrMZ(de, en), tid: tid || undefined, i: imp || undefined }); if (M.news.length > 150) M.news.length = 150; }
const mgrNID = p => { const M = mgr(); M.nid = (M.nid || 1) + 1; return p + M.nid.toString(36); };
function mgrNews(n, filter) {
  const M = mgr(); if (!M) return []; let a = M.news;
  if (filter) a = a.filter(x => typeof filter === 'function' ? filter(x) : typeof filter === 'string' ? (x.cat === filter || x.tid === filter) : (filter.cat ? x.cat === filter.cat : true) && (filter.tid ? x.tid === filter.tid : true));
  return a.slice(0, n || 30);
}
// ---- Namen (fiktiv) -------------------------------------------------------------------------------------------------------------------------------
const MGR_NAMEPOOL = [
  { n: ['GBR', 'AUS', 'NZL', 'IRL', 'USA', 'CAN'], f: ['Tom', 'Callum', 'Ethan', 'Oliver', 'Jack', 'Noah', 'Owen', 'Reece', 'Mason', 'Ellis', 'Dylan', 'Kieran', 'Finn', 'Rhys', 'Cole', 'Troy', 'Jude', 'Ivor'], a: ['Ash', 'Black', 'Brook', 'Carr', 'Dun', 'Ell', 'Fair', 'Gray', 'Hale', 'Kings', 'Lang', 'Mar', 'Nor', 'Pen', 'Red', 'Shaw', 'Thorn', 'Wick', 'Bram', 'Cress'], b: ['ford', 'ton', 'well', 'ley', 'worth', 'field', 'wood', 'by', 'ham', 'stone', 'ridge', 'mere'] },
  { n: ['GER', 'AUT', 'SUI', 'NED', 'DEN', 'SWE', 'BEL', 'POL'], f: ['Jonas', 'Lukas', 'Felix', 'Tobias', 'Niklas', 'Matteo', 'Emil', 'Leon', 'Jannik', 'Sven', 'Bastian', 'Dirk', 'Joris', 'Pieter', 'Anders', 'Kasper', 'Stefan', 'Marek'], a: ['Berg', 'Brand', 'Eck', 'Fal', 'Gru', 'Hess', 'Kal', 'Lind', 'Mül', 'Neu', 'Rau', 'Stein', 'Tann', 'Voss', 'Wal', 'Zim', 'Holt', 'Brun'], b: ['er', 'mann', 'ner', 'ing', 'berg', 'ke', 'sen', 'dorf', 'gren', 'hoff'] },
  { n: ['FRA', 'CAN'], f: ['Louis', 'Hugo', 'Theo', 'Lucas', 'Nathan', 'Enzo', 'Maxime', 'Julien', 'Yanis', 'Rémi', 'Axel', 'Basile'], a: ['Mont', 'Beau', 'Cler', 'Du', 'Fon', 'Gar', 'Lav', 'Mor', 'Per', 'Roc', 'Sau', 'Val'], b: ['ier', 'ault', 'eau', 'ette', 'ois', 'ard', 'ent', 'ac', 'ey'] },
  { n: ['ITA', 'ESP', 'POR', 'ARG', 'MEX', 'BRA'], f: ['Marco', 'Diego', 'Rafa', 'Mateo', 'Andrés', 'Bruno', 'Tiago', 'Lorenzo', 'Gael', 'Nico', 'Dario', 'Elio', 'Santi', 'Joao', 'Iker', 'Fabio'], a: ['Cor', 'Del', 'Fer', 'Gal', 'Lom', 'Mar', 'Nav', 'Ort', 'Pal', 'Ros', 'Sal', 'Tor', 'Vil', 'Bel', 'Cas'], b: ['ini', 'ez', 'ano', 'etti', 'ado', 'ero', 'ucci', 'illa', 'eira', 'ardi', 'oza'] },
  { n: ['JPN', 'KOR', 'CHN', 'THA', 'IND'], f: ['Ren', 'Kaito', 'Haru', 'Daiki', 'Min', 'Jun', 'Wei', 'Arjun', 'Kiran', 'Tao', 'Somchai', 'Ryo', 'Hiro', 'Jin'], a: ['Tak', 'Mori', 'Sato', 'Ha', 'Ki', 'Na', 'Oka', 'Shi', 'Yam', 'Chen', 'Lin', 'Pat', 'Sin'], b: ['ahashi', 'moto', 'yama', 'da', 'zawa', 'mura', 'gawa', 'ura', 'ng', 'el', 'ra'] },
  { n: ['FIN', 'HUN', 'TUR'], f: ['Eero', 'Aleksi', 'Juho', 'Mikko', 'Zoltan', 'Bence', 'Emre', 'Kerem', 'Lauri', 'Ville'], a: ['Haa', 'Kor', 'Lah', 'Maki', 'Nie', 'Rau', 'Sal', 'Vir', 'Kov', 'Tor'], b: ['nen', 'la', 'kari', 'vaara', 'lainen', 'ács', 'gu', 'oglu', 'ola'] },
];
function mgrGenName(style) {
  const P = style ? MGR_NAMEPOOL[style] : mgrPick(MGR_NAMEPOOL), cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  return { first: mgrPick(P.f), last: cap(mgrPick(P.a) + mgrPick(P.b)), nat: mgrPick(P.n) };
}
const mgrTla = s => (String(s || 'XXX').normalize('NFD').replace(/[^A-Za-z]/g, '').toUpperCase() + 'XXX').slice(0, 3);
function mgrUniqTla(last) {
  const M = mgr(); const used = new Set(); Object.keys(M.drivers).forEach(k => used.add(M.drivers[k].tla));
  const orig = (MGRX.snap && MGRX.snap.teams) || TEAMS; orig.forEach(t => t.drivers.forEach(d => used.add(d.tla)));
  let t = mgrTla(last), n = 0; while (used.has(t) && n++ < 60) t = t.slice(0, 2) + String.fromCharCode(65 + mgrRI(0, 25)); return t;
}
function mgrUniqNum() { const M = mgr(), used = new Set(); Object.keys(M.drivers).forEach(k => used.add(M.drivers[k].num)); let n = mgrRI(2, 99), g = 0; while (used.has(n) && g++ < 200) n = mgrRI(2, 99); return n; }
// ---- Spielwerte ------------------------------------------------------------------------------------------------------------------------------------
const MGR_BASEAGE = { ALO: 38, HAM: 36, HUL: 34, BOT: 34, PER: 33, SAI: 31, GAS: 30, ALB: 30, VER: 28, RUS: 28, LEC: 28, STR: 27, NOR: 26, PIA: 25, LAW: 24, BEA: 21, BOR: 22, COL: 23, HAD: 21, CAM: 20, LIN: 19, ANT: 19 };
const MGR_TAGKIND = { aggr: 'hot', cau: 'calm', def: 'team', pace: 'leader', late: 'hot', bal: 'team' };
const MGR_PERSKIND = ['leader', 'calm', 'hot', 'team', 'diva', 'rookie'];
const mgrOvrA = a => 0.60 * a.speed + 0.15 * a.cons + 0.13 * a.exp + 0.12 * a.iq;
const mgrOvr = d => { if (typeof d === 'string') d = mgrDrv(d); return d ? mgrOvrA(d.attr) : 0; };
function mgrDrvEff(d) {      // wirksamer Sim-Skill 0.80..0.999 inkl. Moral
  const base = 0.82 + 0.18 * mgrOvrA(d.attr) / 100, m = d.morale;
  const mod = m < 35 ? -(35 - m) / 35 * 0.022 : m > 70 ? (m - 70) / 30 * 0.006 : 0;
  return mgrCl(base + mod, 0.8, 0.999);
}
function mgrWantSalary(d) {
  const v = mgrOvrA(d.attr), pot = d.age < 24 ? (d.pot - v) * 0.35 : 0, vv = mgrCl(v + pot, 0, 100);
  const base = 0.35e6 + Math.pow(Math.max(0, vv - 35) / 65, 2.4) * 36e6;
  return Math.round(base * (1 + d.pers.ego / 400) * mgrCS() / 1e4) * 1e4;
}
const mgrWantYears = d => d.age < 22 ? 3 : d.age < 30 ? 3 : d.age < 35 ? 2 : 1;
function mgrMkDriver(o) {   // o: {ovr, age, pot, tal, nat, style, kind}
  const M = mgr(), nm = o.name || mgrGenName(o.style), age = o.age || mgrRI(19, 33), ovr = mgrCl(o.ovr, 15, 99);
  const cons = mgrCl(ovr + mgrRn() * 8 + (age - 25) * 0.6, 20, 99), exp = mgrCl(20 + (age - 18) * 4 + mgrRn() * 6, 5, 99), iq = mgrCl(ovr + mgrRn() * 8 + (age - 22) * 0.5, 15, 99);
  const speed = mgrCl((ovr - 0.15 * cons - 0.13 * exp - 0.12 * iq) / 0.6, 12, 99);
  const id = o.id || mgrNID('d');
  const d = { id, first: nm.first, last: nm.last, tla: o.tla || mgrUniqTla(nm.last), nat: nm.nat, num: o.num || mgrUniqNum(), age, attr: { speed: Math.round(speed), cons: Math.round(cons), exp: Math.round(exp), wet: Math.round(mgrCl(ovr + mgrRn() * 12, 15, 99)), iq: Math.round(iq) },
    pot: Math.round(mgrCl(o.pot != null ? o.pot : ovr + (age < 24 ? mgrRI(2, 18) : 0), 20, 100)), morale: 60 + mgrRI(-8, 14), pers: { kind: o.kind || (age < 22 ? 'rookie' : mgrPick(MGR_PERSKIND.slice(0, 5))), ego: mgrRI(20, 90), loyal: mgrRI(15, 90) },
    team: null, role: 'free', contract: null, wants: { salary: 0, years: 2 }, rival: null, form: [], slot: null, stats: { pts: 0, w: 0, p: 0, pl: 0, r: 0, dnf: 0, fl: 0 } };
  if (o.tal) d.tal = 1; d.wants = { salary: mgrWantSalary(d), years: mgrWantYears(d) };
  M.drivers[id] = d; return d;
}
const MGR_ROLES = ['prin', 'tech', 'chief', 'eng', 'mech', 'aero'];
const MGR_ROLEMUL = { prin: 1.4, tech: 1.3, chief: 1.4, eng: 0.8, mech: 0.45, aero: 0.7 };
function mgrWantStaff(s) { return Math.round((0.15e6 + Math.pow(s.skill / 100, 2.2) * 6e6 * MGR_ROLEMUL[s.role]) * mgrCS() / 1e4) * 1e4; }
function mgrMkStaff(role, skill) {
  const M = mgr(), nm = mgrGenName(), id = mgrNID('s');
  const s = { id, name: nm.first + ' ' + nm.last, nat: nm.nat, role, skill: Math.round(mgrCl(skill, 15, 98)), exp: mgrRI(10, 90), salary: 0, age: mgrRI(28, 62), team: null, until: 0 };
  s.salary = mgrWantStaff(s); M.staff[id] = s; return s;
}
// ---- Strecken-Profil (Leistungsfaktoren) ---------------------------------------------------------------------------------------------------------
const MGR_TRK = { monza: [1, 0.2, 0.3, 0.12], spa: [0.9, 0.4, 0.4, 0.4], baku: [0.9, 0.3, 0.3, 0.1], jeddah: [0.8, 0.4, 0.3, 0.05], bahrain: [0.5, 0.5, 0.7, 0.03], monaco: [0.1, 1, 0.3, 0.2], hungaroring: [0.2, 0.9, 0.6, 0.2], singapore: [0.3, 0.8, 0.5, 0.35], suzuka: [0.4, 0.8, 0.6, 0.3], silverstone: [0.5, 0.8, 0.6, 0.3], redbullring: [0.7, 0.4, 0.4, 0.25], montreal: [0.7, 0.4, 0.4, 0.3], mexico: [0.8, 0.5, 0.3, 0.1], cota: [0.5, 0.6, 0.5, 0.15], miami: [0.6, 0.5, 0.5, 0.2], shanghai: [0.5, 0.6, 0.5, 0.3], albertpark: [0.5, 0.5, 0.4, 0.25], istanbul: [0.5, 0.6, 0.7, 0.25], portimao: [0.5, 0.6, 0.5, 0.2], madring: [0.5, 0.6, 0.5, 0.1], interlagos: [0.6, 0.5, 0.5, 0.35], lasvegas: [1, 0.2, 0.3, 0.02], lusail: [0.5, 0.7, 0.8, 0.02], yasmarina: [0.6, 0.5, 0.4, 0.02] };
const mgrTrkP = ti => { const d = typeof TRACKS !== 'undefined' && TRACKS[ti]; const p = (d && MGR_TRK[d.id]) || [0.5, 0.5, 0.5, 0.2]; return { power: p[0], aero: p[1], tyre: p[2], rain: p[3] }; };
const mgrTrkName = ti => { const d = typeof TRACKS !== 'undefined' && TRACKS[ti]; return d ? d.country : 'Strecke ' + ti; };
// ---- Welt aufbauen ---------------------------------------------------------------------------------------------------------------------------------
const MGR_FACCOST = { hq: [12e6, 25e6, 45e6, 70e6], wind: [12e6, 25e6, 45e6, 70e6], sim: [10e6, 20e6, 36e6, 56e6], rnd: [10e6, 22e6, 40e6, 62e6], prod: [8e6, 18e6, 32e6, 50e6], qual: [8e6, 16e6, 30e6, 48e6] };
const MGR_FACRACES = [4, 6, 9, 12];
const MGR_BRANDA = ['Aurum', 'Veltek', 'Nordica', 'Kaval', 'Solara', 'Quantix', 'Brava', 'Helion', 'Ostrel', 'Vireo', 'Cobalt', 'Lumen', 'Zenara', 'Tavio', 'Nimbus', 'Argent', 'Pyxis', 'Orbis', 'Merak', 'Delta'];
const MGR_SECT = [['Bank', 'Bank'], ['Tech', 'Tech'], ['Energie', 'Energy'], ['Getränke', 'Drinks'], ['Mode', 'Fashion'], ['Auto', 'Motors'], ['Telekom', 'Telecom'], ['Luftfahrt', 'Airlines'], ['Versicherung', 'Insurance'], ['Spiele', 'Games'], ['Uhren', 'Watches'], ['Logistik', 'Logistics']];
function mgrMkTeam(o) {      // o: {id,name,short,color,accent,ui,R0,rank,cash}
  const R0 = o.R0, n = () => mgrRn() * 3;
  const lv = mgrCl(Math.round(1 + (R0 - 40) / 12 + mgrRI(-1, 1) * 0.6), 1, 5), T = { id: o.id, name: o.name, short: o.short, color: o.color, accent: o.accent, ui: o.ui || o.color, logo: o.logo || { shape: 0, glyph: (o.short || 'F').charAt(0), c1: o.color, c2: o.accent },
    cash: o.cash, debt: 0, rep: mgrCl(Math.round(R0 - 8 + mgrRI(-5, 5)), 5, 95), fansT: mgrCl(Math.round(R0 * 0.8 + mgrRI(-8, 12)), 3, 95),
    car: { aero: R0 + n(), engine: R0 + n(), chassis: R0 + n(), susp: R0 + n(), tyres: R0 + n() }, parts: [], proj: [], tree: {}, prio: [],
    fac: { hq: lv, wind: mgrCl(lv + mgrRI(-1, 0), 1, 5), sim: mgrCl(lv + mgrRI(-1, 0), 1, 5), rnd: lv, prod: mgrCl(lv + mgrRI(-1, 0), 1, 5), qual: mgrCl(lv + mgrRI(-1, 1), 1, 5) }, facBuild: null, prodCap: 0, reliab: mgrCl(Math.round(52 + R0 * 0.3 + mgrRI(-6, 6)), 30, 95),
    staff: { prin: null, tech: null, chief: null, eng: [], mech: [], aero: [] }, drivers: [null, null], reserve: null, academy: [], sponsors: [], merch: { lvl: mgrCl(Math.round(lv - 1), 0, 5), perRace: 0 }, campaign: null,
    bud: { dev: 0.5, fac: 0.15, race: 0.35 }, investors: [], ledger: mgrNewLedger(), ledHist: [], ai: { style: mgrPick(['aggr', 'bal', 'bal', 'cons']), patience: mgrRI(2, 4), fireAt: 0 }, season: { pts: 0, w: 0, p: 0, pos: 0 }, rivalTid: null, crisis: 0 };
  return T;
}
const mgrNewLedger = () => { const M = mgr(); return { year: M ? M.season : 0, inc: { prize: 0, sponsor: 0, merch: 0, bonus: 0, invest: 0 }, exp: { drivers: 0, staff: 0, dev: 0, fac: 0, prod: 0, race: 0, debt: 0 } }; };
function mgrStaffTeam(T, R0) {
  const mk = (role, d) => { const s = mgrMkStaff(role, R0 + d + mgrRn() * 7); s.team = T.id; s.until = mgr().season + mgrRI(1, 3); return s.id; };
  T.staff.prin = mk('prin', 0); T.staff.tech = mk('tech', 0); T.staff.chief = mk('chief', 0);
  T.staff.eng = [mk('eng', 0), mk('eng', -6)]; T.staff.mech = [mk('mech', 0), mk('mech', -6)]; T.staff.aero = [mk('aero', 0), mk('aero', -6)];
}
function mgrSeatDriver(T, d, slot, years) {
  d.team = T.id; d.role = slot === 'reserve' ? 'reserve' : slot === 'academy' ? 'academy' : 'main';
  d.contract = { salary: d.wants.salary, until: mgr().season + (mgr().phase === 'offseason' ? 1 : 0) + (years || d.wants.years) - 1, clause: {} };
  if (slot === 'reserve') T.reserve = d.id; else if (slot === 'academy') { if (!T.academy.includes(d.id)) T.academy.push(d.id); } else T.drivers[slot] = d.id;
}
function mgrInitWorld(o) {
  const M = mgr(), base = (MGRX.snap && MGRX.snap.teams) || TEAMS, diff = M.diff;
  const personas = (MGRX.snap && MGRX.snap.persona) || PERSONA;
  const lookKnown = mgrPick;
  base.forEach((t, ti) => {
    const R0 = mgrCl(45 + (t.pace - 0.85) / 0.003, 25, 95), cs = mgrCS();
    const T = mgrMkTeam({ id: t.id, name: t.name, short: t.short, color: t.color, accent: t.accent, ui: t.ui, R0, cash: Math.round(cs * (30e6 + R0 * 0.55e6)) });
    M.teams[t.id] = T; T.ix = ti; mgrStaffTeam(T, R0 - 3);
    t.drivers.forEach((dd, di) => {
      const tla = dd.tla, ps = personas[tla] || { tag: 'bal', agg: 0.5, defP: 0.5, err: 1, pace: 0, style: 'dive' };
      const ovr = mgrCl((dd.skill - 0.82) / 0.18 * 100, 20, 99), age = MGR_BASEAGE[tla] || mgrRI(21, 34), cons = mgrCl(100 - (ps.err - 0.5) * 55 + mgrRn() * 3, 25, 99), iq = mgrCl(ovr + ps.pace * 12 + mgrRn() * 4, 20, 99), exp = mgrCl(20 + (age - 18) * 4 + mgrRn() * 4, 8, 99);
      const speed = mgrCl((ovr - 0.15 * cons - 0.13 * exp - 0.12 * iq) / 0.6, 12, 99);
      const d = { id: mgrNID('d'), first: dd.first, last: dd.last, tla, nat: dd.nat, num: dd.num, age, attr: { speed: Math.round(speed), cons: Math.round(cons), exp: Math.round(exp), wet: Math.round(mgrCl(ovr + mgrRn() * 10, 20, 99)), iq: Math.round(iq) },
        pot: Math.round(mgrCl(ovr + (age < 24 ? mgrRI(4, 14) : 0), 20, 100)), morale: 62 + mgrRI(-6, 12), pers: { kind: age <= 21 ? 'rookie' : MGR_TAGKIND[ps.tag] || 'team', ego: mgrRI(25, 90), loyal: mgrRI(20, 90) }, team: null, role: 'main', contract: null, wants: { salary: 0, years: 2 }, rival: null, form: [], slot: null, stats: { pts: 0, w: 0, p: 0, pl: 0, r: 0, dnf: 0, fl: 0 } };
      d.wants = { salary: mgrWantSalary(d), years: mgrWantYears(d) }; M.drivers[d.id] = d; mgrSeatDriver(T, d, di, mgrRI(1, 3));
      d.contract.salary = Math.round(d.wants.salary * (0.8 + mgrR() * 0.35) / 1e4) * 1e4;
    });
    const nsp = mgrCl(Math.round(T.rep / 28) + 1, 1, 4);
    for (let i = 0; i < nsp; i++) { const of = mgrMkOffer(T, mgrCl(Math.round(T.rep / 30) + mgrRI(-1, 0), 1, 4)); if (of && !T.sponsors.some(s => s.sector === of.sector)) mgrAddSponsor(T, of, true); }
    T.merch.perRace = mgrMerchRace(T);
  });
  mgrFillMarket();
}
function mgrFillMarket() {   // freie Fahrer, Talente, Personal
  const M = mgr(); const free = Object.values(M.drivers).filter(d => d.role === 'free' && !d.tal), tal = Object.values(M.drivers).filter(d => d.role === 'free' && d.tal);
  for (let i = free.length; i < 16; i++) { const d = mgrMkDriver({ ovr: mgrRI(32, 76), age: mgrRI(21, 36) }); d.morale = 60; }
  for (let i = tal.length; i < 10; i++) mgrMkTalent();
  const sp = Object.values(M.staff).filter(s => !s.team);
  const need = { prin: 3, tech: 3, chief: 3, eng: 6, mech: 6, aero: 6 };
  MGR_ROLES.forEach(r => { const have = sp.filter(s => s.role === r).length; for (let i = have; i < need[r]; i++) mgrMkStaff(r, mgrRI(30, 82)); });
}
function mgrMkTalent() { const age = mgrRI(16, 19), ovr = mgrRI(22, 52), d = mgrMkDriver({ ovr, age, pot: Math.min(99, ovr + mgrRI(12, 42)), tal: 1, kind: 'rookie' }); d.contract = null; d.wants.salary = Math.round(d.wants.salary * 0.4 / 1e4) * 1e4 + 1e5; return d; }
// ---- Sponsoren / Merchandise ---------------------------------------------------------------------------------------------------------------------
const mgrTierPer = t => [0.09e6, 0.2e6, 0.36e6, 0.6e6][t - 1];
const mgrSectorName = s => { const x = MGR_SECT.find(k => k[0] === s); return x ? mgrMZ(x[0], x[1]) : s; };
function mgrMkOffer(T, tier) {
  tier = mgrCl(tier, 1, 4); const sect = mgrPick(MGR_SECT), per = Math.round(mgrTierPer(tier) * mgrCS() * (0.85 + mgrR() * 0.35) * (1 + T.rep / 400 + T.fansT / 800) / 1e4) * 1e4;
  const kind = mgrPick(['pos', 'win', 'pod', 'pts', 'champ']), thr = kind === 'pos' ? mgrRI(4, 10) : kind === 'champ' ? mgrRI(2, 5) : 1;
  const val = Math.round(per * ({ pos: 0.6, win: 2, pod: 1.2, pts: 0.3, champ: 6 }[kind]) / 1e4) * 1e4;
  return { id: mgrNID('o'), name: mgrPick(MGR_BRANDA) + ' ' + mgrMZ(sect[0], sect[1]), sector: sect[0], tier, perRace: per, bonus: { kind, val, thr }, years: mgrRI(1, 3) };
}
const mgrSponsorMax = T => 3 + (T.fac.hq >= 3 ? 1 : 0) + (T.fac.hq >= 5 ? 1 : 0);
function mgrAddSponsor(T, of, noFee) {
  if (T.sponsors.length >= mgrSponsorMax(T)) return false;
  T.sponsors.push({ id: of.id, name: of.name, tier: of.tier, perRace: of.perRace, bonus: of.bonus, until: mgr().season + of.years - 1, sat: 70, sector: of.sector });
  if (!noFee) mgrBook(T, 'inc', 'bonus', Math.round(of.perRace * 1.5)); return true;
}
const mgrMerchRace = T => Math.round(T.fansT / 100 * T.merch.lvl * 0.34e6 * mgrCS() / 1e4) * 1e4;
const mgrSponsorMul = T => 1 + mgrStaffBonus(T.id).mgmt * 0.5 + 0.03 * (T.fac.hq - 1);
// ---- Personal-Boni ------------------------------------------------------------------------------------------------------------------------------
function mgrRoleSkill(T, role) {
  const M = mgr(), ids = Array.isArray(T.staff[role]) ? T.staff[role] : [T.staff[role]], a = ids.map(i => M.staff[i]).filter(Boolean);
  return a.length ? mgrAvg(a, s => s.skill * 0.85 + s.exp * 0.15) : 25;
}
function mgrStaffBonus(tid) {
  const T = mgrTeam(tid), s = r => mgrRoleSkill(T, r), f = x => (x - 55) / 55;
  const dev = mgrCl(f(0.5 * s('tech') + 0.3 * s('chief') + 0.2 * s('aero')) * 0.3 + (T.fac.rnd - 3) * 0.03, -0.25, 0.45);
  return { dev, aero: mgrCl(f(0.5 * s('aero') + 0.3 * s('chief') + 0.2 * s('tech')) * 0.3 + (T.fac.wind - 3) * 0.04, -0.3, 0.5), eng: mgrCl(f(0.7 * s('eng') + 0.3 * s('prin')) * 0.25, -0.25, 0.4),
    pit: mgrCl(f(s('mech')) * 0.25, -0.2, 0.3), strategy: mgrCl(f(0.6 * s('prin') + 0.4 * s('eng')) * 0.25, -0.2, 0.3), quality: mgrCl(f(0.5 * s('tech') + 0.5 * s('mech')) * 0.3 + (T.fac.qual - 3) * 0.03, -0.25, 0.45),
    mgmt: mgrCl(f(s('prin')) * 0.25, -0.2, 0.3), raw: { prin: s('prin'), tech: s('tech'), chief: s('chief'), eng: s('eng'), mech: s('mech'), aero: s('aero') } };
}
// ---- Auto-Bewertung -> Simulation -------------------------------------------------------------------------------------------------------------------
function mgrCarR(T, ti, setupQ) {    // Gesamtwertung 0..100 (optional Streckenfit / Setup)
  const c = T.car; let w = { aero: 0.30, engine: 0.25, chassis: 0.20, susp: 0.13, tyres: 0.12 };
  if (ti != null) { const p = mgrTrkP(ti); w = { aero: 0.30 + (p.aero - 0.5) * 0.14, engine: 0.25 + (p.power - 0.5) * 0.14, chassis: 0.20, susp: 0.13, tyres: 0.12 + (p.tyre - 0.5) * 0.08 }; }
  let R = 0; MGR_AREAS.forEach(a => { R += (c[a] || 0) * w[a]; });
  const sw = mgrSum(MGR_AREAS, a => w[a]); R /= sw;
  if (setupQ != null) R += (setupQ - 50) / 50 * 2.5;
  return R;
}
const mgrPaceOf = R => mgrCl(0.85 + (R - 45) * 0.003, 0.78, 1.0);
function mgrRatings(tid, ti, setupQ) {
  const M = mgr(), T = mgrTeam(tid); if (!T) return null;
  const R = mgrCarR(T, ti, setupQ), pace = mgrPaceOf(R);
  return { pace, R, power: T.car.engine, aero: T.car.aero, chassis: T.car.chassis, susp: T.car.susp, tyres: T.car.tyres, reliab: T.reliab,
    drv: T.drivers.map(id => { const d = M.drivers[id]; return d ? { did: d.id, skill: 0.82 + 0.18 * mgrOvrA(d.attr) / 100, eff: mgrDrvEff(d), morale: d.morale } : null; }) };
}
// ---- Finanzen ------------------------------------------------------------------------------------------------------------------------------------
function mgrBook(T, kind, key, amt) {
  if (!amt) return; const M = mgr();
  if (kind === 'inc') { T.cash += amt; T.ledger.inc[key] = (T.ledger.inc[key] || 0) + amt; if (T.id === M.me) M.stats.earned += amt; }
  else { T.cash -= amt; T.ledger.exp[key] = (T.ledger.exp[key] || 0) + amt; if (T.id === M.me) M.stats.spent += amt; }
}
const mgrTot = o => mgrSum(Object.keys(o), k => o[k]);
const mgrCapUsed = T => { const e = T.ledger.exp; return e.staff + e.dev + e.fac + e.prod + e.race; };
const mgrPayroll = T => { const M = mgr(); let s = 0; const add = id => { const x = M.staff[id]; if (x) s += x.salary; }; add(T.staff.prin); add(T.staff.tech); add(T.staff.chief); T.staff.eng.forEach(add); T.staff.mech.forEach(add); T.staff.aero.forEach(add); return s; };
const mgrDrvPay = T => { const M = mgr(); let s = 0; T.drivers.concat([T.reserve], T.academy).forEach(id => { const d = id && M.drivers[id]; if (d && d.contract) s += d.contract.salary; }); return s; };
const mgrUpkeep = T => mgrSum(MGR_FACS, k => 0.55e6 * Math.pow(T.fac[k], 1.25)) * mgrCS();
const mgrOps = T => 0.2 * mgrCap() * (T.bud.race / 0.35);
const mgrPrize = pos => Math.round(0.5 * (0.8 + 4.5 * Math.pow(0.9, pos - 1)) * 1e6 * mgrCS() / 1e3) * 1e3;
const MGR_CPRIZE = [30, 24, 19, 15, 12, 9, 7, 5, 3, 2, 1];
function mgrRunRate(T) {     // erwartete Einnahmen/Ausgaben je Rennen
  const N = mgrN(), pos = T.season.pos || Object.keys(mgr().teams).length / 2, ex = mgrPrize(Math.round(pos * 2 - 0.5)) * 2;
  const inc = ex + mgrSum(T.sponsors, s => s.perRace) * mgrSponsorMul(T) + mgrMerchRace(T);
  const exp = (mgrDrvPay(T) + mgrPayroll(T) + mgrUpkeep(T) + mgrOps(T)) / N + T.debt * 0.08 / N;
  return { inc, exp };
}
function mgrFinance(tid) {
  const M = mgr(), T = mgrTeam(tid); if (!T) return null; const L = T.ledger, inc = mgrTot(L.inc), exp = mgrTot(L.exp), rr = mgrRunRate(T), left = Math.max(0, mgrN() - M.round);
  return { cash: T.cash, debt: T.debt, cap: M.rules.cap, capUsed: mgrCapUsed(T), inc: Object.assign({ total: inc }, L.inc), exp: Object.assign({ total: exp }, L.exp), net: inc - exp, forecast: T.cash + left * (rr.inc - rr.exp), runRate: rr, ledger: L, ledHist: T.ledHist, bud: T.bud, investors: T.investors };
}
function mgrSetBudget(b) {
  const T = mgrTeam(); b = b || {}; const v = { dev: +b.dev, fac: +b.fac, race: +b.race }; if (!Object.values(v).every(x => x >= 0 && isFinite(x))) return mgrFail(mgrMZ('Ungültige Werte', 'Invalid values'));
  const s = v.dev + v.fac + v.race; if (s <= 0) return mgrFail(mgrMZ('Summe ist 0', 'Sum is zero'));
  T.bud = { dev: v.dev / s, fac: v.fac / s, race: v.race / s }; mgrSave(); return { ok: true, bud: T.bud };
}
function mgrEmergencyFunding(kind) {
  const M = mgr(), T = mgrTeam(), cap = M.rules.cap; kind = kind || 'loan';
  return mgrFund(T, kind) && (mgrSave(), { ok: true, cash: T.cash, debt: T.debt }) || mgrFail(mgrMZ('Nicht möglich: Limit erreicht.', 'Not possible: limit reached.'));
}
function mgrFund(T, kind) {   // gleiche Regeln für KI und Spieler
  const cap = mgr().rules.cap, stake = mgrSum(T.investors, i => i.stake);
  if (kind === 'loan') { const a = Math.round(0.3 * cap / 1e6) * 1e6; if (T.debt + a > 1.3 * cap) return false; T.cash += a; T.debt += a; mgrNote('fin', T.short + ' nimmt einen Kredit über ' + mgrMoney(a) + ' auf.', T.short + ' takes out a loan of ' + mgrMoney(a) + '.', T.id); return true; }
  const st = kind === 'investor' ? 15 : 25, a = Math.round((kind === 'investor' ? 0.5 : 0.8) * cap / 1e6) * 1e6; if (stake + st > 49) return false;
  const nm = mgrPick(MGR_BRANDA) + ' Capital'; T.investors.push({ name: nm, stake: st, paid: a, y: mgr().season }); T.cash += a;
  mgrNote('fin', nm + ' erwirbt ' + st + ' % an ' + T.short + ' (' + mgrMoney(a) + ').', nm + ' buys ' + st + '% of ' + T.short + ' (' + mgrMoney(a) + ').', T.id); return true;
}
// ---- Fahrer-Verwaltung (API) --------------------------------------------------------------------------------------------------------------------
const mgrFreeAgents = () => Object.values(mgr().drivers).filter(d => d.role === 'free').sort((a, b) => mgrOvr(b) - mgrOvr(a));
function mgrTeamStrength(T) { return (mgrCarR(T) + T.rep) / 2; }
function mgrAskFor(T, d, off) {          // liefert {accept, ask:{salary,years}, why}
  const want = d.wants.salary, ask = want * (1 + (d.pers.ego - 50) / 500 + (d.team === T.id ? -d.pers.loyal / 800 : 0));
  const ovr = mgrOvr(d), str = mgrTeamStrength(T), prestige = str - (ovr * 0.72 - 6) + (d.tal ? 25 : 0);
  const boost = off.salary / Math.max(1, ask), yearsOK = off.years >= 1 && off.years <= 5;
  let need = 1; if (prestige < 0) need = 1 + Math.min(0.9, -prestige / 25); if (d.pers.kind === 'diva' && prestige < 8) need += 0.15; if (d.morale < 35 && d.team === T.id) need += 0.2;
  if (off.years > mgrWantYears(d) + 1 && d.age > 33) need += 0.05;
  const ok = boost >= need * 0.985 && yearsOK;
  return { accept: ok, ask: { salary: Math.round(ask * need / 1e4) * 1e4, years: d.wants.years }, need, why: ok ? '' : prestige < -15 ? mgrMZ('Dein Team ist ihm nicht stark genug.', 'Your team is not strong enough for him.') : mgrMZ('Das Gehalt ist zu niedrig.', 'The salary is too low.') };
}
function mgrOffer(did, off) {
  const M = mgr(), T = mgrTeam(), d = M.drivers[did]; off = off || {}; if (!d) return mgrFail(mgrMZ('Fahrer nicht gefunden', 'Driver not found'));
  if (!(off.salary > 0) || !(off.years >= 1)) return mgrFail(mgrMZ('Gehalt und Laufzeit angeben', 'Enter salary and years'));
  if (d.role !== 'free' && d.team !== T.id) return mgrFail(mgrMZ('Fahrer steht bei einem anderen Team unter Vertrag', 'Driver is under contract elsewhere'));
  const r = mgrAskFor(T, d, off);
  return { ok: true, accepted: r.accept, counter: r.accept ? undefined : r.ask, msg: r.accept ? mgrMZ(d.last + ' nimmt das Angebot an.', d.last + ' accepts the offer.') : (r.why + ' ' + mgrMZ('Gegenangebot: ', 'Counter: ') + mgrMoney(r.ask.salary) + ' / ' + r.ask.years + ' ' + mgrMZ('Jahre', 'yrs')) };
}
function mgrDrvTeamIx(T, id) { return T.drivers.indexOf(id); }
function mgrSign(did, off, slot) {
  const M = mgr(), T = mgrTeam(), d = M.drivers[did]; if (!d) return mgrFail(mgrMZ('Fahrer nicht gefunden', 'Driver not found'));
  if (d.role !== 'free') return mgrFail(mgrMZ('Fahrer ist nicht verfügbar', 'Driver not available'));
  const r = mgrOffer(did, off); if (!r.ok) return r; if (!r.accepted) return mgrFail(r.msg);
  const fee = Math.round(off.salary * 0.2); if (T.cash < fee) return mgrFail(mgrMZ('Nicht genug Geld für die Handgeldzahlung (' + mgrMoney(fee) + ').', 'Not enough cash for the signing fee (' + mgrMoney(fee) + ').'));
  if (slot === 'academy') { if (d.age > 21) return mgrFail(mgrMZ('Für die Akademie zu alt (max. 21)', 'Too old for the academy (max 21)')); if (T.academy.length >= mgrAcadMax(T)) return mgrFail(mgrMZ('Akademie voll', 'Academy full')); }
  else if (slot === 'reserve') { if (T.reserve) return mgrFail(mgrMZ('Reservefahrer-Platz belegt', 'Reserve seat taken')); }
  else if (slot === 0 || slot === 1) {
    if (d.age < 18) return mgrFail(mgrMZ('Superlizenz erst ab 18', 'Super licence from age 18'));
    const cur = T.drivers[slot]; if (cur) { if (T.reserve) return mgrFail(mgrMZ('Platz belegt – erst entlassen oder Reserve frei machen.', 'Seat taken – release first or free the reserve seat.')); const c = M.drivers[cur]; if (c) { c.role = 'reserve'; T.reserve = cur; T.drivers[slot] = null; } }
  } else return mgrFail(mgrMZ('Ungültiger Platz', 'Invalid seat'));
  mgrBook(T, 'exp', 'drivers', fee); d.morale = mgrCl(d.morale + 12, 0, 100); mgrSeatDriver(T, d, slot, off.years); d.contract.salary = off.salary; d.wants.salary = Math.max(d.wants.salary, off.salary);
  mgrNote('driver', T.short + ' verpflichtet ' + d.first + ' ' + d.last + ' (' + off.years + ' J., ' + mgrMoney(off.salary) + ').', T.short + ' signs ' + d.first + ' ' + d.last + ' (' + off.years + ' yrs, ' + mgrMoney(off.salary) + ').', T.id);
  mgrApplyToSim(); mgrSave(); return { ok: true, did };
}
function mgrRelease(T, d, severe) {  // Fahrer verlässt Team (Abfindung wird extern gebucht)
  const M = mgr(); const i = T.drivers.indexOf(d.id); if (i >= 0) T.drivers[i] = null; if (T.reserve === d.id) T.reserve = null; T.academy = T.academy.filter(x => x !== d.id);
  d.team = null; d.role = 'free'; d.contract = null; if (severe) d.morale = mgrCl(d.morale - 8, 0, 100);
}
function mgrSeverance(d) { const c = d.contract; if (!c) return 0; const yrs = Math.max(0, c.until - mgr().season + 1); return Math.round(c.salary * Math.min(1.5, 0.35 * yrs + 0.25)); }
function mgrFire(did) {
  const M = mgr(), T = mgrTeam(), d = M.drivers[did]; if (!d || d.team !== T.id) return mgrFail(mgrMZ('Fahrer gehört nicht zu deinem Team', 'Driver is not in your team'));
  const sev = mgrSeverance(d); mgrBook(T, 'exp', 'drivers', sev); const mate = T.drivers.map(i => M.drivers[i]).filter(x => x && x !== d); mate.forEach(m => { m.morale = mgrCl(m.morale - 3, 0, 100); });
  mgrRelease(T, d, true); mgrEnsureLineup(T);
  mgrNote('driver', T.short + ' trennt sich von ' + d.first + ' ' + d.last + ' (Abfindung ' + mgrMoney(sev) + ').', T.short + ' parts ways with ' + d.first + ' ' + d.last + ' (severance ' + mgrMoney(sev) + ').', T.id);
  mgrApplyToSim(); mgrSave(); return { ok: true, severance: sev };
}
function mgrRenew(did, off) {
  const M = mgr(), T = mgrTeam(), d = M.drivers[did]; if (!d || d.team !== T.id) return mgrFail(mgrMZ('Fahrer gehört nicht zu deinem Team', 'Driver is not in your team'));
  const r = mgrAskFor(T, d, off || {}); if (!r.accept) return { ok: false, err: r.why + ' ' + mgrMZ('Gegenangebot: ', 'Counter: ') + mgrMoney(r.ask.salary), counter: r.ask };
  d.contract = { salary: off.salary, until: M.season + (M.phase === 'offseason' ? 1 : 0) + off.years - 1, clause: d.contract ? d.contract.clause : {} }; d.morale = mgrCl(d.morale + 6, 0, 100);
  mgrNote('driver', d.first + ' ' + d.last + ' verlängert bei ' + T.short + ' bis ' + d.contract.until + '.', d.first + ' ' + d.last + ' extends with ' + T.short + ' until ' + d.contract.until + '.', T.id); mgrSave(); return { ok: true, until: d.contract.until };
}
const mgrAcadMax = T => 1 + Math.ceil(T.fac.hq / 2);
function mgrAcademySign(did) {
  const M = mgr(), T = mgrTeam(), d = M.drivers[did]; if (!d || d.role !== 'free') return mgrFail(mgrMZ('Nicht verfügbar', 'Not available'));
  if (d.age > 21) return mgrFail(mgrMZ('Für die Akademie zu alt (max. 21)', 'Too old for the academy (max 21)')); if (T.academy.length >= mgrAcadMax(T)) return mgrFail(mgrMZ('Akademie voll (Stufe ' + T.fac.hq + ': ' + mgrAcadMax(T) + ' Plätze)', 'Academy full (level ' + T.fac.hq + ': ' + mgrAcadMax(T) + ' seats)'));
  const sal = Math.max(1e5, Math.round(d.wants.salary * 0.5 / 1e4) * 1e4); if (T.cash < sal) return mgrFail(mgrMZ('Nicht genug Geld', 'Not enough cash'));
  mgrBook(T, 'exp', 'drivers', Math.round(sal * 0.5)); mgrSeatDriver(T, d, 'academy', 3); d.contract.salary = sal; mgrNote('driver', T.short + ' nimmt ' + d.first + ' ' + d.last + ' in die Akademie auf.', T.short + ' adds ' + d.first + ' ' + d.last + ' to the academy.', T.id); mgrSave(); return { ok: true };
}
function mgrAcademyTrain(did, focus) {
  const M = mgr(), T = mgrTeam(), d = M.drivers[did]; if (!d || !T.academy.includes(did)) return mgrFail(mgrMZ('Kein Akademiefahrer', 'Not an academy driver'));
  if (!['speed', 'cons', 'exp', 'wet', 'iq'].includes(focus)) return mgrFail(mgrMZ('Ungültiger Schwerpunkt', 'Invalid focus')); if (d.trained === M.round + '.' + M.season) return mgrFail(mgrMZ('Diese Woche bereits trainiert', 'Already trained this week'));
  const cost = Math.round(0.25e6 * mgrCS()); if (T.cash < cost) return mgrFail(mgrMZ('Nicht genug Geld', 'Not enough cash'));
  mgrBook(T, 'exp', 'dev', cost); const cur = d.attr[focus], room = Math.max(0, d.pot + 8 - cur), g = Math.max(0, Math.min(room, Math.round((1.2 + T.fac.sim * 0.45 + T.fac.hq * 0.2) * (0.6 + mgrR() * 0.8))));
  d.attr[focus] = mgrCl(cur + g, 0, 99); d.trained = M.round + '.' + M.season; mgrSave(); return { ok: true, gain: g, attr: focus, value: d.attr[focus] };
}
function mgrGenTalents() { const M = mgr(); Object.values(M.drivers).filter(d => d.role === 'free' && d.tal && d.age > 21).forEach(d => { delete M.drivers[d.id]; }); const n = 12 - Object.values(M.drivers).filter(d => d.role === 'free' && d.tal).length; for (let i = 0; i < n; i++) mgrMkTalent(); return Object.values(M.drivers).filter(d => d.role === 'free' && d.tal); }
function mgrJuniorSeries() {   // Ergebnis der Junior-Serie je Akademiefahrer (alle Teams) – verbessert Attribute
  const M = mgr(), out = []; Object.values(M.teams).forEach(T => T.academy.forEach(id => {
    const d = M.drivers[id]; if (!d) return; const ovr = mgrOvrA(d.attr), score = ovr + mgrRn() * 9 + T.fac.sim, pos = mgrCl(Math.round(14 - (score - 35) / 3.2 + mgrRn() * 1.5), 1, 20);
    const g = Math.max(0, Math.round((d.pot - ovr) * 0.28 * (0.6 + mgrR() * 0.8) + (d.age < 20 ? 2 : 0))); ['speed', 'cons', 'exp', 'iq', 'wet'].forEach(k => { d.attr[k] = mgrCl(d.attr[k] + Math.round(g * (k === 'speed' ? 0.4 : 0.15) + (k === 'exp' ? 2 : 0)), 0, 99); });
    d.jpts = (d.jpts || 0) + Math.max(0, 25 - pos * 1.4) | 0; d.age = d.age; if (T.id === M.me) out.push({ did: id, name: d.first + ' ' + d.last, pos, pts: d.jpts, gain: g });
  })); return out;
}
function mgrPromote(did, slot) {
  const M = mgr(), T = mgrTeam(), d = M.drivers[did]; if (!d || !T.academy.includes(did)) return mgrFail(mgrMZ('Kein Akademiefahrer', 'Not an academy driver'));
  if (d.age < 18) return mgrFail(mgrMZ('Superlizenz erst ab 18 Jahren (' + d.first + ' ist ' + d.age + ')', 'Super licence needs age 18 (' + d.first + ' is ' + d.age + ')'));
  if (slot !== 0 && slot !== 1) slot = (M.drivers[T.drivers[0]] && M.drivers[T.drivers[1]]) ? (mgrOvr(T.drivers[0]) <= mgrOvr(T.drivers[1]) ? 0 : 1) : (T.drivers[0] ? 1 : 0);
  const cur = T.drivers[slot] && M.drivers[T.drivers[slot]];
  if (cur) { if (!T.reserve) { cur.role = 'reserve'; T.reserve = cur.id; } else { const sev = mgrSeverance(cur); mgrBook(T, 'exp', 'drivers', sev); mgrRelease(T, cur, true); } T.drivers[slot] = null; }
  T.academy = T.academy.filter(x => x !== did); d.role = 'main'; T.drivers[slot] = did; d.morale = mgrCl(d.morale + 15, 0, 100); d.contract = { salary: Math.max(d.contract ? d.contract.salary : 0, Math.round(d.wants.salary * 0.8 / 1e4) * 1e4), until: M.season + 2, clause: {} };
  mgrNote('driver', T.short + ' befördert Talent ' + d.first + ' ' + d.last + ' in die Stammbesetzung.', T.short + ' promotes talent ' + d.first + ' ' + d.last + ' to the race seat.', T.id); mgrApplyToSim(); mgrSave(); return { ok: true, slot };
}
function mgrReserveTest(did) {
  const M = mgr(), T = mgrTeam(), d = M.drivers[did || T.reserve]; if (!d || T.reserve !== d.id) return mgrFail(mgrMZ('Kein Reservefahrer', 'No reserve driver')); const W = M.weekend;
  if (W.resTest) return mgrFail(mgrMZ('Test schon gefahren', 'Already tested'));
  const cost = Math.round(0.4e6 * mgrCS()); if (T.cash < cost) return mgrFail(mgrMZ('Nicht genug Geld', 'Not enough cash')); mgrBook(T, 'exp', 'race', cost);
  const g = Math.round(2 + mgrOvrA(d.attr) / 30 + T.fac.sim * 0.8); W.resTest = 1; W.setupQ = mgrCl(W.setupQ + g, 0, 100); d.attr.exp = mgrCl(d.attr.exp + 1, 0, 99); d.morale = mgrCl(d.morale + 2, 0, 100); mgrSave(); return { ok: true, gain: g, setupQ: W.setupQ };
}
function mgrEnsureLineup(T) {   // Teams haben immer zwei Stammfahrer
  const M = mgr();
  for (let i = 0; i < 2; i++) if (!T.drivers[i] || !M.drivers[T.drivers[i]]) {
    let d = T.reserve && M.drivers[T.reserve], from = 'reserve';
    if (!d || d.age < 18) { d = T.academy.map(x => M.drivers[x]).filter(x => x && x.age >= 18).sort((a, b) => mgrOvr(b) - mgrOvr(a))[0]; from = 'academy'; }
    if (!d) { d = Object.values(M.drivers).filter(x => x.role === 'free' && x.age >= 18 && mgrOvr(x) >= 25).sort((a, b) => (mgrOvr(b) * 0.6 - b.wants.salary / 1.2e6) - (mgrOvr(a) * 0.6 - a.wants.salary / 1.2e6))[0]; from = 'free'; }
    if (!d) { d = mgrMkDriver({ ovr: mgrRI(30, 48), age: mgrRI(19, 24) }); from = 'new'; }
    if (from === 'reserve') T.reserve = null; if (from === 'academy') T.academy = T.academy.filter(x => x !== d.id);
    const sal = Math.round(d.wants.salary * 0.9 / 1e4) * 1e4; mgrSeatDriver(T, d, i, 1 + (from === 'free' ? 1 : 1)); d.contract.salary = sal; d.morale = mgrCl(d.morale, 40, 80);
    mgrNote('driver', T.short + ' setzt ' + d.first + ' ' + d.last + ' ein (Notlösung).', T.short + ' fields ' + d.first + ' ' + d.last + ' (stopgap).', T.id);
  }
}
// ---- Personal (API) ---------------------------------------------------------------------------------------------------------------------------
function mgrStaffCap(T, role) { const h = T.fac.hq; return role === 'eng' ? 2 + (h >= 3 ? 1 : 0) + (h >= 5 ? 1 : 0) : role === 'mech' ? 2 + (h >= 2 ? 1 : 0) + (h >= 4 ? 1 : 0) : role === 'aero' ? 2 + (h >= 3 ? 1 : 0) : 1; }
const mgrStaffPool = role => Object.values(mgr().staff).filter(s => !s.team && (!role || s.role === role)).sort((a, b) => b.skill - a.skill);
function mgrStaffOf(T, role) { return Array.isArray(T.staff[role]) ? T.staff[role].slice() : T.staff[role] ? [T.staff[role]] : []; }
function mgrHire(sid, off, tid) {
  const M = mgr(), T = mgrTeam(tid), s = M.staff[sid]; if (!s || s.team) return mgrFail(mgrMZ('Nicht verfügbar', 'Not available')); off = off || {}; const sal = off.salary || s.salary, yrs = off.years || 2;
  const ask = mgrWantStaff(s) * (1 + (50 - T.rep) / 400); if (sal < ask * 0.95) return { ok: false, err: mgrMZ('Gehalt zu niedrig. Wunsch: ', 'Salary too low. Wants: ') + mgrMoney(ask), counter: { salary: Math.round(ask / 1e4) * 1e4, years: yrs } };
  if (s.skill > 55 && s.skill > T.rep + 30 && sal < ask * 1.3) return mgrFail(mgrMZ('Will nicht zu einem so kleinen Team (mehr Gehalt oder mehr Ansehen).', 'Will not join such a small team (more pay or more reputation needed).'));
  const arr = Array.isArray(T.staff[s.role]), cur = mgrStaffOf(T, s.role);
  if (arr && cur.length >= mgrStaffCap(T, s.role)) return mgrFail(mgrMZ('Alle Plätze belegt – erst entlassen (Hauptquartier ausbauen für mehr Plätze).', 'All seats taken – release someone first (upgrade HQ for more seats).'));
  if (!arr && T.staff[s.role]) return mgrFail(mgrMZ('Position besetzt – erst entlassen.', 'Position filled – release first.'));
  const fee = Math.round(sal * 0.25); if (T.cash < fee) return mgrFail(mgrMZ('Nicht genug Geld', 'Not enough cash')); mgrBook(T, 'exp', 'staff', fee);
  s.team = T.id; s.salary = sal; s.until = M.season + yrs - 1; if (arr) T.staff[s.role].push(sid); else T.staff[s.role] = sid;
  mgrNote('team', T.short + ' verpflichtet ' + s.name + ' (' + mgrRoleName(s.role) + ').', T.short + ' hires ' + s.name + ' (' + mgrRoleName(s.role) + ').', T.id); mgrSave(); return { ok: true };
}
const mgrRoleName = r => ({ prin: mgrMZ('Teamchef', 'Team principal'), tech: mgrMZ('Technischer Direktor', 'Technical director'), chief: mgrMZ('Chefdesigner', 'Chief designer'), eng: mgrMZ('Renningenieur', 'Race engineer'), mech: mgrMZ('Mechaniker', 'Mechanic'), aero: mgrMZ('Aerodynamiker', 'Aerodynamicist') }[r] || r);
function mgrFireStaff(sid, tid) {
  const M = mgr(), T = mgrTeam(tid), s = M.staff[sid]; if (!s || s.team !== T.id) return mgrFail(mgrMZ('Nicht in deinem Team', 'Not in your team'));
  const sev = Math.round(s.salary * Math.min(1, 0.3 * Math.max(0, s.until - M.season + 1) + 0.2)); mgrBook(T, 'exp', 'staff', sev);
  if (Array.isArray(T.staff[s.role])) T.staff[s.role] = T.staff[s.role].filter(x => x !== sid); else T.staff[s.role] = null; s.team = null; s.until = 0;
  mgrNote('team', T.short + ' entlässt ' + s.name + '.', T.short + ' dismisses ' + s.name + '.', T.id); mgrSave(); return { ok: true, severance: sev };
}
// ---- Entwicklung --------------------------------------------------------------------------------------------------------------------------------
const MGR_TREE = [{ k: 'a1', t: 1, needs: [] }, { k: 'a2', t: 1, needs: [] }, { k: 'b1', t: 2, needs: ['a1'] }, { k: 'b2', t: 2, needs: ['a2'] }, { k: 'c1', t: 3, needs: ['b1'] }, { k: 'c2', t: 3, needs: ['b2'] }, { k: 'd1', t: 4, needs: ['c1', 'c2'] }];
const MGR_TIER = { 1: { cost: 3e6, races: 3, gain: 0.9, risk: 0.05, prod: 1 }, 2: { cost: 7e6, races: 4, gain: 1.6, risk: 0.10, prod: 2 }, 3: { cost: 13e6, races: 6, gain: 2.5, risk: 0.18, prod: 3 }, 4: { cost: 24e6, races: 8, gain: 4.0, risk: 0.28, prod: 4 } };
const MGR_ANAME = { aero: [['Frontflügel', 'Front wing'], ['Unterboden', 'Floor']], engine: [['Brennraum', 'Combustion'], ['Hybridsystem', 'Hybrid unit']], chassis: [['Monocoque', 'Monocoque'], ['Kühlung', 'Cooling']], susp: [['Vorderachse', 'Front axle'], ['Hinterachse', 'Rear axle']], tyres: [['Reifenmodell', 'Tyre model'], ['Bremsen', 'Brakes']] };
const MGR_VIS = { aero: ['fw', 'floor', 'fw', 'side', 'rw', 'floor', 'nose'], engine: ['diff', 'diff', 'rw', 'diff', 'diff', 'rw', 'halo'], chassis: ['floor', 'nose', 'floor', 'nose', 'side', 'floor', 'halo'], susp: ['nose', 'floor', 'side', 'nose', 'floor', 'side', 'halo'], tyres: ['side', 'floor', 'side', 'floor', 'nose', 'side', 'halo'] };
const mgrAreaName = a => ({ aero: mgrMZ('Aerodynamik', 'Aerodynamics'), engine: mgrMZ('Motor', 'Engine'), chassis: mgrMZ('Chassis', 'Chassis'), susp: mgrMZ('Aufhängung', 'Suspension'), tyres: mgrMZ('Reifen', 'Tyres') }[a] || a);
function mgrNodeName(area, k) {
  const i = MGR_TREE.findIndex(n => n.k === k), n = MGR_TREE[i], br = (k.endsWith('2') ? 1 : 0), b = MGR_ANAME[area][br], tn = [['Update', 'Update'], ['Evo', 'Evo'], ['Spec 2', 'Spec 2'], ['Neukonstruktion', 'Redesign']][n.t - 1];
  return n.t === 4 ? mgrAreaName(area) + ' ' + mgrMZ(tn[0], tn[1]) : mgrMZ(b[0], b[1]) + ' ' + mgrMZ(tn[0], tn[1]);
}
function mgrNodeState(T, area, node) {
  const done = (T.tree[area] || []); if (done.includes(node.k)) return 'done'; if (T.proj.some(p => p.area === area && p.node === node.k)) return 'active';
  return node.needs.every(x => done.includes(x)) ? 'open' : 'locked';
}
function mgrDevCalc(T, area, node) {
  const sb = mgrStaffBonus(T.id), B = MGR_TIER[node.t], cs = mgrCS(), f = T.fac;
  let dur = 1 - sb.dev - 0.03 * (f.rnd - 1) - (area === 'aero' ? 0.03 * (f.wind - 1) : area === 'chassis' || area === 'susp' ? 0.025 * (f.sim - 1) : 0);
  let gain = 1 + (area === 'aero' ? sb.aero : sb.dev * 0.5) + (area === 'aero' ? 0.04 * (f.wind - 1) : area === 'chassis' || area === 'susp' ? 0.035 * (f.sim - 1) : 0.02 * (f.rnd - 1));
  const atr = 0.78 + 0.045 * ((T.lastPos || T.season.pos || 6) - 1), R = T.car[area], dim = mgrCl(1.3 - R / 110, 0.35, 1.3) * atr * (T.eff || 1), risk = mgrCl(B.risk - 0.012 * f.rnd - sb.quality * 0.12 - (area === 'aero' ? 0.012 * (f.wind - 1) : 0), 0.01, 0.6);
  return { cost: Math.round(B.cost * cs / 1e4) * 1e4, races: Math.max(2, Math.round(B.races * mgrCl(dur, 0.55, 1.3))), gain: Math.round(B.gain * gain * dim * 100) / 100, risk: Math.round(risk * 1000) / 1000, prod: B.prod, staffMul: Math.round(dur * 100) / 100 };
}
function mgrDevOptions(area, tid) {
  const T = mgrTeam(tid); if (!MGR_AREAS.includes(area)) return [];
  return MGR_TREE.filter(n => mgrNodeState(T, area, n) === 'open').map(n => { const c = mgrDevCalc(T, area, n); return { id: area + ':' + n.k, name: mgrNodeName(area, n.k), cost: c.cost, races: c.races, gain: c.gain, risk: c.risk, tier: n.t, prod: c.prod, visual: MGR_VIS[area][MGR_TREE.indexOf(n)] }; });
}
function mgrDevTree(tid) {
  const T = mgrTeam(tid);
  return { areas: MGR_AREAS.map(area => ({ area, name: mgrAreaName(area), rating: Math.round(T.car[area] * 10) / 10, nodes: MGR_TREE.map(n => { const c = mgrDevCalc(T, area, n); return { id: area + ':' + n.k, name: mgrNodeName(area, n.k), state: mgrNodeState(T, area, n), needs: n.needs.map(x => area + ':' + x), gain: c.gain, cost: c.cost, races: c.races, risk: c.risk, tier: n.t }; }) })) };
}
const mgrProjSlots = T => [1, 2, 2, 3, 4][T.fac.rnd - 1];
function mgrStartProject(area, optId, tid) {
  const M = mgr(), T = mgrTeam(tid); if (!MGR_AREAS.includes(area)) return mgrFail(mgrMZ('Ungültiger Bereich', 'Invalid area'));
  const k = String(optId).split(':').pop(), node = MGR_TREE.find(n => n.k === k); if (!node || mgrNodeState(T, area, node) !== 'open') return mgrFail(mgrMZ('Diese Entwicklung ist nicht verfügbar', 'This development is not available'));
  if (T.proj.length >= mgrProjSlots(T)) return mgrFail(mgrMZ('Alle Entwicklungsplätze belegt (Entwicklungsabteilung ausbauen).', 'All development slots busy (upgrade R&D).'));
  if (M.phase === 'offseason' && T.proj.length >= mgrProjSlots(T)) return mgrFail(mgrMZ('Alle Entwicklungsplätze belegt', 'All slots busy'));
  const c = mgrDevCalc(T, area, node); if (T.cash < c.cost) return mgrFail(mgrMZ('Nicht genug Geld (' + mgrMoney(c.cost) + ')', 'Not enough cash (' + mgrMoney(c.cost) + ')'));
  if (mgrCapUsed(T) + c.cost > M.rules.cap) return mgrFail(mgrMZ('Budgetobergrenze würde überschritten (' + mgrMoney(M.rules.cap) + ').', 'Budget cap would be exceeded (' + mgrMoney(M.rules.cap) + ').'));
  const dB = (M.rules.cap - mgrPayroll(T)) * T.bud.dev; if (T.ledger.exp.dev + c.cost > dB * 1.15 && tid == null) return mgrFail(mgrMZ('Entwicklungsbudget der Saison ausgeschöpft (Budgetverteilung ändern).', 'Season development budget used up (change budget split).'));
  mgrBook(T, 'exp', 'dev', c.cost);
  T.proj.push({ id: mgrNID('p'), area, node: k, name: mgrNodeName(area, k), cost: c.cost, left: c.races, total: c.races, gain: c.gain, risk: c.risk, staffMul: c.staffMul, delayed: false, prod: c.prod, prodLeft: c.prod, visual: MGR_VIS[area][MGR_TREE.indexOf(node)] });
  if (T.id === M.me) mgrSave(); return { ok: true, id: T.proj[T.proj.length - 1].id };
}
function mgrCancelProject(id) {
  const T = mgrTeam(), i = T.proj.findIndex(p => p.id === id); if (i < 0) return mgrFail(mgrMZ('Projekt nicht gefunden', 'Project not found'));
  const p = T.proj[i], back = Math.round(p.cost * 0.25 * Math.max(0, p.left) / p.total); T.proj.splice(i, 1); T.prio = T.prio.filter(x => x !== id); if (back) { T.cash += back; T.ledger.exp.dev -= back; } mgrSave(); return { ok: true, refund: back };
}
function mgrProjectStep(T) {   // pro Rennen: Entwicklung, dann Produktion
  const M = mgr(), sb = mgrStaffBonus(T.id), delayP = mgrCl(0.045 - sb.dev * 0.1 - sb.quality * 0.04, 0.005, 0.15), cap = mgrProdCap(T), order = T.proj.slice().sort((a, b) => (T.prio.indexOf(a.id) + 1 || 99) - (T.prio.indexOf(b.id) + 1 || 99));
  let units = cap; T.prodCap = cap; const done = [];
  order.forEach(p => {
    if (p.left > 0) { p.left--; if (!p.dly1 && p.left > 0 && mgrR() < delayP) { p.dly1 = 1; p.left++; p.delayed = true; } return; }
    if (units > 0) { const use = Math.min(units, p.prodLeft); p.prodLeft -= use; units -= use; mgrBook(T, 'exp', 'prod', Math.round(use * 0.4e6 * mgrCS())); } p.delayed = p.delayed || p.prodLeft > 0;
    if (p.prodLeft <= 0) done.push(p);
  });
  done.forEach(p => {
    T.proj = T.proj.filter(x => x !== p); T.prio = T.prio.filter(x => x !== p.id); const qfail = mgrCl(0.025 - sb.quality * 0.06 - T.fac.qual * 0.004, 0, 0.1), bad = mgrR() < p.risk + qfail;
    const part = { id: p.id, area: p.area, name: p.name, gain: bad ? 0 : p.gain, visual: p.visual, round: M.round, ok: !bad, season: M.season }; T.parts.push(part); if (T.parts.length > 30) T.parts.shift();
    if (!bad) { T.car[p.area] = mgrCl(T.car[p.area] + p.gain, 0, 100); (T.tree[p.area] = T.tree[p.area] || []).push(p.node); T.partNew = T.partNew || []; T.partNew.push(part.id); }
    else { T.reliab = mgrCl(T.reliab - 2.5, 20, 100); (T.tree[p.area] = T.tree[p.area] || []).push(p.node); }
    mgrNote('tech', bad ? T.short + ': Update "' + p.name + '" bringt nicht den erhofften Effekt (Fehlschlag).' : T.short + ' bringt "' + p.name + '" (' + mgrAreaName(p.area) + ' +' + p.gain.toFixed(1) + ').', bad ? T.short + ': upgrade "' + p.name + '" fails to deliver.' : T.short + ' brings "' + p.name + '" (' + mgrAreaName(p.area) + ' +' + p.gain.toFixed(1) + ').', T.id, T.id === M.me ? 2 : 0);
  });
}
const mgrProdCap = T => [1.0, 1.5, 2.2, 3.0, 4.0][T.fac.prod - 1];
function mgrSetProdPriority(order) { const T = mgrTeam(); T.prio = (order || []).filter(id => T.proj.some(p => p.id === id)); mgrSave(); return { ok: true, prio: T.prio }; }
// ---- Fabrik ------------------------------------------------------------------------------------------------------------------------------------
const MGR_FACN = { hq: ['Hauptquartier', 'Headquarters'], wind: ['Windkanal', 'Wind tunnel'], sim: ['Simulator', 'Simulator'], rnd: ['Entwicklungsabteilung', 'R&D department'], prod: ['Produktion', 'Production'], qual: ['Qualitätssicherung', 'Quality control'] };
const MGR_FACE = { hq: ['Mehr Personalplätze, Akademie-Plätze, Sponsorenplätze, +3 % Sponsoreneinnahmen/Stufe', 'More staff seats, academy seats, sponsor slots, +3% sponsor income/level'], wind: ['Aero-Entwicklung schneller (−3 % Dauer), +4 % Gewinn, weniger Risiko', 'Faster aero development (−3% time), +4% gain, lower risk'], sim: ['Besseres Setup im Training, Chassis/Aufhängung schneller, Fahrertraining', 'Better practice setup, faster chassis/suspension, driver training'], rnd: ['Mehr parallele Projekte, kürzere Dauer, weniger Risiko', 'More parallel projects, shorter time, lower risk'], prod: ['Mehr Teile pro Rennen (weniger Verzögerungen)', 'More parts per race (fewer delays)'], qual: ['Weniger Teilefehler, höhere Zuverlässigkeit', 'Fewer part failures, higher reliability'] };
function mgrFacInfo(tid) {
  const T = mgrTeam(tid), cs = mgrCS();
  const fac = {}; MGR_FACS.forEach(k => { const l = T.fac[k]; fac[k] = { lvl: l, max: 5, name: mgrMZ(MGR_FACN[k][0], MGR_FACN[k][1]), effect: mgrMZ(MGR_FACE[k][0], MGR_FACE[k][1]), cost: l < 5 ? Math.round(MGR_FACCOST[k][l - 1] * cs / 1e4) * 1e4 : 0, races: l < 5 ? MGR_FACRACES[l - 1] : 0, upkeep: Math.round(0.55e6 * Math.pow(l, 1.25) * cs) }; });
  return { fac, building: T.facBuild, prodCap: mgrProdCap(T), projSlots: mgrProjSlots(T), upkeep: mgrUpkeep(T), prio: T.prio, projects: T.proj };
}
function mgrBuild(kind, tid) {
  const M = mgr(), T = mgrTeam(tid); if (!MGR_FACS.includes(kind)) return mgrFail(mgrMZ('Ungültige Anlage', 'Invalid facility')); if (T.facBuild) return mgrFail(mgrMZ('Es wird bereits gebaut', 'Already building'));
  const l = T.fac[kind]; if (l >= 5) return mgrFail(mgrMZ('Höchste Stufe erreicht', 'Maximum level reached')); const cost = Math.round(MGR_FACCOST[kind][l - 1] * mgrCS() / 1e4) * 1e4;
  if (T.cash < cost) return mgrFail(mgrMZ('Nicht genug Geld (' + mgrMoney(cost) + ')', 'Not enough cash (' + mgrMoney(cost) + ')')); if (mgrCapUsed(T) + cost > M.rules.cap) return mgrFail(mgrMZ('Budgetobergrenze würde überschritten', 'Budget cap would be exceeded'));
  mgrBook(T, 'exp', 'fac', cost); T.facBuild = { k: kind, left: MGR_FACRACES[l - 1], cost }; mgrNote('team', T.short + ' baut ' + MGR_FACN[kind][0] + ' aus (Stufe ' + (l + 1) + ').', T.short + ' expands ' + MGR_FACN[kind][1] + ' (level ' + (l + 1) + ').', T.id); if (T.id === M.me) mgrSave(); return { ok: true, races: T.facBuild.left };
}
function mgrFacStep(T) { const b = T.facBuild; if (!b) return; b.left--; if (b.left <= 0) { T.fac[b.k] = Math.min(5, T.fac[b.k] + 1); mgrNote('team', T.short + ': ' + MGR_FACN[b.k][0] + ' auf Stufe ' + T.fac[b.k] + ' fertig.', T.short + ': ' + MGR_FACN[b.k][1] + ' completed at level ' + T.fac[b.k] + '.', T.id); T.facBuild = null; } }
// ---- Sponsoren / Marketing (API) -----------------------------------------------------------------------------------------------------------------
function mgrSponsorOffers() {
  const M = mgr(), T = mgrTeam(), key = M.season + '.' + M.round;
  if (M.market.sk !== key || !M.market.sponsors.length) { M.market.sk = key; const top = mgrCl(Math.round(T.rep / 26) + 1 + (T.season.pos && T.season.pos <= 3 ? 1 : 0), 1, 4); M.market.sponsors = []; for (let i = 0; i < 5; i++) M.market.sponsors.push(mgrMkOffer(T, mgrCl(top - mgrRI(0, 2), 1, top))); }
  return M.market.sponsors.filter(o => !T.sponsors.some(s => s.sector === o.sector));
}
function mgrSignSponsor(id) {
  const M = mgr(), T = mgrTeam(), o = M.market.sponsors.find(x => x.id === id); if (!o) return mgrFail(mgrMZ('Angebot nicht mehr verfügbar', 'Offer no longer available'));
  if (T.sponsors.some(s => s.sector === o.sector)) return mgrFail(mgrMZ('Branchenexklusivität: Du hast schon einen Sponsor aus dieser Branche.', 'Sector exclusivity: you already have a sponsor from this sector.'));
  if (!mgrAddSponsor(T, o)) return mgrFail(mgrMZ('Keine freien Sponsorenplätze (Hauptquartier ausbauen).', 'No free sponsor slots (upgrade HQ).')); M.market.sponsors = M.market.sponsors.filter(x => x.id !== id);
  mgrNote('sponsor', o.name + ' wird Sponsor von ' + T.short + '.', o.name + ' becomes a sponsor of ' + T.short + '.', T.id); mgrSave(); return { ok: true };
}
function mgrDropSponsor(id) {
  const M = mgr(), T = mgrTeam(), i = T.sponsors.findIndex(s => s.id === id); if (i < 0) return mgrFail(mgrMZ('Sponsor nicht gefunden', 'Sponsor not found')); const s = T.sponsors[i];
  const pen = Math.round(s.perRace * Math.max(1, Math.min(6, (s.until - M.season + 1) * 2))); if (T.cash < pen) return mgrFail(mgrMZ('Vertragsstrafe ' + mgrMoney(pen) + ' nicht bezahlbar', 'Cannot pay penalty ' + mgrMoney(pen)));
  mgrBook(T, 'exp', 'race', 0); T.cash -= pen; T.ledger.exp.race += pen; T.sponsors.splice(i, 1); T.rep = mgrCl(T.rep - 2, 0, 100); mgrSave(); return { ok: true, penalty: pen };
}
function mgrMerch(lvl) {
  const T = mgrTeam(); lvl = Math.round(+lvl); if (!(lvl >= 0 && lvl <= 5)) return mgrFail(mgrMZ('Stufe 0–5', 'Level 0–5')); if (lvl <= T.merch.lvl) { T.merch.lvl = lvl; T.merch.perRace = mgrMerchRace(T); mgrSave(); return { ok: true }; }
  const cost = Math.round([0, 3e6, 6e6, 10e6, 16e6, 24e6][lvl] * mgrCS() / 1e5) * 1e5; if (T.cash < cost) return mgrFail(mgrMZ('Nicht genug Geld (' + mgrMoney(cost) + ')', 'Not enough cash (' + mgrMoney(cost) + ')'));
  mgrBook(T, 'exp', 'race', cost); T.merch.lvl = lvl; T.merch.perRace = mgrMerchRace(T); mgrSave(); return { ok: true, cost };
}
const MGR_CAMP = { social: { c: 3e6, n: 4, fans: 6, de: 'Social-Media-Kampagne', en: 'Social media campaign' }, tv: { c: 8e6, n: 5, fans: 12, de: 'TV-Kampagne', en: 'TV campaign' }, youth: { c: 4e6, n: 6, fans: 5, de: 'Jugend- & Schulprogramm', en: 'Youth & schools programme' }, sponsor: { c: 5e6, n: 4, fans: 3, sat: 15, de: 'Sponsoren-Event', en: 'Sponsor event' } };
function mgrCampaign(kind) {
  const T = mgrTeam(), c = MGR_CAMP[kind]; if (!c) return mgrFail(mgrMZ('Unbekannte Kampagne', 'Unknown campaign')); if (T.campaign) return mgrFail(mgrMZ('Es läuft bereits eine Kampagne', 'A campaign is already running'));
  const cost = Math.round(c.c * mgrCS() / 1e5) * 1e5; if (T.cash < cost) return mgrFail(mgrMZ('Nicht genug Geld (' + mgrMoney(cost) + ')', 'Not enough cash (' + mgrMoney(cost) + ')')); mgrBook(T, 'exp', 'race', cost);
  T.campaign = { k: kind, left: c.n, total: c.n, cost, fansGain: c.fans, sat: c.sat || 0 }; mgrSave(); return { ok: true, cost };
}
const mgrCampaigns = () => Object.keys(MGR_CAMP).map(k => ({ id: k, name: mgrMZ(MGR_CAMP[k].de, MGR_CAMP[k].en), cost: Math.round(MGR_CAMP[k].c * mgrCS() / 1e5) * 1e5, races: MGR_CAMP[k].n, fans: MGR_CAMP[k].fans }));
// ---- Regeln ---------------------------------------------------------------------------------------------------------------------------------------
function mgrRules() { const R = mgr().rules; return { year: R.year, cap: R.cap, engine: R.engine, aero: R.aero, sprints: mgr().sprint.length, votes: R.votes, log: R.log, next: R.votes.filter(v => !v.done).map(v => v.txt) }; }
function mgrVote(id, yes) { const R = mgr().rules, v = R.votes.find(x => x.id === id); if (!v || v.done) return mgrFail(mgrMZ('Abstimmung nicht offen', 'Vote not open')); v.my = !!yes; mgrSave(); return { ok: true }; }
const MGR_VOTES = [
  { k: 'cap_up', de: 'Budgetobergrenze um 10 % anheben', en: 'Raise the budget cap by 10%' }, { k: 'cap_down', de: 'Budgetobergrenze um 10 % senken', en: 'Lower the budget cap by 10%' },
  { k: 'engine', de: 'Neues Motorenreglement: Motorentwicklung wird teilweise zurückgesetzt', en: 'New engine regulations: engine development partly reset' }, { k: 'aero', de: 'Neues Aero-Reglement: Aero-Entwicklung wird teilweise zurückgesetzt', en: 'New aero regulations: aero development partly reset' },
  { k: 'sprint', de: 'Zwei zusätzliche Sprintwochenenden', en: 'Two additional sprint weekends' }, { k: 'nosprint', de: 'Zwei Sprintwochenenden streichen', en: 'Drop two sprint weekends' } ];
function mgrMkVotes() {
  const M = mgr(), R = M.rules; R.votes = R.votes.filter(v => !v.done); const pool = MGR_VOTES.slice(), n = mgrRI(1, 2);
  if (R.engine.gen >= 3) pool.push(MGR_VOTES[2], MGR_VOTES[2]); if (R.aero.gen >= 3) pool.push(MGR_VOTES[3], MGR_VOTES[3]);
  for (let i = 0; i < n; i++) { const v = mgrPick(pool); if (R.votes.some(x => x.k === v.k)) continue; R.votes.push({ id: mgrNID('v'), k: v.k, txt: mgrMZ(v.de, v.en), yes: 0, no: 0, my: null, done: false }); }
}
function mgrAIVote(T, v) {
  const rich = T.cash > 0.4 * mgrCap(), pos = T.season.pos || 6, big = pos <= 4;
  const p = { cap_up: rich ? 0.7 : 0.3 + (T.cash < 0 ? 0.3 : 0), cap_down: rich ? 0.35 : 0.6, engine: big ? 0.3 : 0.7, aero: big ? 0.3 : 0.7, sprint: T.ai.style === 'aggr' ? 0.65 : 0.45, nosprint: 0.4 }[v.k] || 0.5;
  return mgrR() < p;
}
function mgrResolveVotes() {
  const M = mgr(), R = M.rules; R.votes.forEach(v => {
    if (v.done) return; v.yes = 0; v.no = 0; Object.values(M.teams).forEach(T => { const y = T.id === M.me ? (v.my == null ? mgrAIVote(T, v) : v.my) : mgrAIVote(T, v); if (y) v.yes++; else v.no++; });
    v.done = true; v.pass = v.yes > v.no; const msg = [v.txt + (v.pass ? mgrMZ(' – angenommen (', ' – passed (') : mgrMZ(' – abgelehnt (', ' – rejected (')) + v.yes + ':' + v.no + ')']; R.log.unshift({ y: M.season + 1, txt: msg[0], pass: v.pass }); if (R.log.length > 40) R.log.length = 40; mgrNote('rules', msg[0], msg[0]);
    if (!v.pass) return;
    if (v.k === 'cap_up') R.cap = Math.round(R.cap * 1.1 / 1e6) * 1e6; else if (v.k === 'cap_down') R.cap = Math.round(R.cap * 0.9 / 1e6) * 1e6;
    else if (v.k === 'engine') { R.engine.gen++; R.engine.reset = 0.5; Object.values(M.teams).forEach(T => { T.car.engine = T.car.engine * 0.5 + 55 * 0.5 + mgrRn() * 3; T.tree.engine = []; }); }
    else if (v.k === 'aero') { R.aero.gen++; R.aero.reset = 0.45; Object.values(M.teams).forEach(T => { T.car.aero = T.car.aero * 0.55 + 55 * 0.45 + mgrRn() * 3; T.tree.aero = []; }); }
    else if (v.k === 'sprint') M.sprintN = Math.min(10, (M.sprintN || 6) + 2); else if (v.k === 'nosprint') M.sprintN = Math.max(0, (M.sprintN || 6) - 2);
  });
  R.year = M.season + 1;
}
// ---- Kalender / Wochenende --------------------------------------------------------------------------------------------------------------------
function mgrSprintRounds(len, n) { const a = []; for (let i = 0; i < n; i++) a.push(Math.min(len - 1, Math.floor((i + 0.5) * len / n))); return a; }
function mgrNewCalendar() { const M = mgr(), n = TRACKS.length, order = []; for (let i = 0; i < n; i++) order.push(i); M.calendar = order; M.sprint = mgrSprintRounds(n, M.sprintN == null ? 6 : M.sprintN); }
function mgrNewWeekend() {
  const M = mgr(); if (M.round >= M.calendar.length) { M.weekend = { round: M.round, stage: 'review', brief: {}, setupQ: 0, fpDone: false, orders: null, radioLog: [] }; return M.weekend; }
  const ti = M.calendar[M.round], p = mgrTrkP(ti), rainP = mgrCl(p.rain + (mgrR() - 0.5) * 0.1, 0, 0.8), wet = mgrR() < rainP, T = mgrTeam();
  M.weekend = { round: M.round, ti, stage: 'brief', brief: {}, setupQ: 38 + Math.round(mgrStaffBonus(T.id).eng * 20), fpDone: false, orders: null, radioLog: [], quali: null, wx: wet ? 'rain' : 'dry', rainP: Math.round(rainP * 100) / 100, sprint: M.sprint.includes(M.round), resTest: 0 };
  return M.weekend;
}
function mgrWeekend() { const M = mgr(); if (!M) return null; if (!M.weekend || M.weekend.round !== M.round) mgrNewWeekend(); const W = M.weekend; return Object.assign({}, W, { track: { idx: W.ti, name: mgrTrkName(W.ti), country: mgrTrkName(W.ti), circuit: (TRACKS[W.ti] || {}).circuit }, profile: mgrTrkP(W.ti) }); }
function mgrWeekendStage(s) { const W = mgr().weekend; if (!['brief', 'fp', 'setup', 'quali', 'race', 'review'].includes(s)) return mgrFail('stage'); W.stage = s; mgrSave(); return { ok: true }; }
function mgrBrief(did, mode) {
  const M = mgr(), T = mgrTeam(), W = mgrWeekendRaw(); if (!T.drivers.includes(did)) return mgrFail(mgrMZ('Nicht dein Stammfahrer', 'Not your race driver')); if (!['att', 'bal', 'con'].includes(mode)) return mgrFail(mgrMZ('Ungültiger Modus', 'Invalid mode'));
  W.brief[did] = mode; const d = M.drivers[did]; if (d.pers.kind === 'hot' && mode === 'con') d.morale = mgrCl(d.morale - 2, 0, 100); if (d.pers.kind === 'calm' && mode === 'att') d.morale = mgrCl(d.morale - 1, 0, 100);
  if (T.drivers.every(i => W.brief[i]) && W.stage === 'brief') W.stage = 'fp'; mgrSave(); return { ok: true };
}
function mgrWeekendRaw() { const M = mgr(); if (!M.weekend || M.weekend.round !== M.round) mgrNewWeekend(); return M.weekend; }
function mgrFP(mode) {
  const M = mgr(), T = mgrTeam(), W = mgrWeekendRaw(); if (M.round >= mgrN()) return mgrFail(mgrMZ('Saison beendet', 'Season over')); if (W.fpDone) return mgrFail(mgrMZ('Training bereits absolviert', 'Practice already done'));
  if (mode === 'play') { const r = mgrStartPractice(); return r; }
  const sb = mgrStaffBonus(T.id), g = Math.round(14 + sb.eng * 40 + 3 * (T.fac.sim - 1) + mgrRI(-4, 10)); W.setupQ = mgrCl(W.setupQ + g, 0, 100); W.fpDone = true; W.stage = 'setup'; W.tyreKnow = mgrCl(Math.round(40 + sb.eng * 50 + mgrRI(-8, 14)), 0, 100); mgrSave();
  return { ok: true, setupQ: W.setupQ, tyre: W.tyreKnow };
}
function mgrTeamOrder(kind) {
  const W = mgrWeekendRaw(), T = mgrTeam(); if (!['free', 'fav0', 'fav1', 'hold'].includes(kind)) return mgrFail(mgrMZ('Ungültige Stallorder', 'Invalid team order'));
  W.orders = kind === 'free' ? null : { kind }; if (kind !== 'free') { const lo = kind === 'fav0' ? 1 : 0, d = mgr().drivers[T.drivers[lo]]; if (d && d.pers.ego > 55) d.morale = mgrCl(d.morale - 3 - (d.pers.kind === 'diva' ? 3 : 0), 0, 100); } mgrSave(); return { ok: true, orders: W.orders };
}
// ---- Auswahl der Autos, Qualifying, Rennmodell -------------------------------------------------------------------------------------------------
function mgrCarList(ti, wet) {
  const M = mgr(), W = mgrWeekendRaw(), out = [];
  Object.values(M.teams).forEach(T => {
    mgrEnsureLineup(T); const me = T.id === M.me, sb = mgrStaffBonus(T.id), sq = me ? W.setupQ : 46 + sb.eng * 35 + mgrRn() * 4, rt = mgrRatings(T.id, ti, sq);
    T.drivers.forEach((id, di) => { const d = M.drivers[id], eff = mgrDrvEff(d); out.push({ did: id, tid: T.id, di, d, T, sb, me, perf: rt.pace * 0.55 + eff * 0.45, wetAdj: wet ? (d.attr.wet - 60) / 40 * 0.010 : 0, rel: rt.reliab }); });
  });
  return out;
}
function mgrDoQuali(plan) {
  const M = mgr(), W = mgrWeekendRaw(), ti = W.ti, cars = mgrCarList(ti, W.wx === 'rain'); plan = plan || { tyre: 'S', runs: 2 };
  cars.forEach(c => { let s = 0.0042; if (c.me) { s *= 1.12 - 0.12 * mgrCl(plan.runs || 2, 1, 3); c.q = c.perf + c.wetAdj + (plan.tyre === 'S' ? 0.0013 : 0) + (W.setupQ - 50) / 50 * 0.0015; if ((plan.runs || 2) === 1 && mgrR() < 0.12) c.q -= 0.012; } else c.q = c.perf + c.wetAdj + (c.T.ai.style === 'aggr' ? 0.0008 : 0); c.q += mgrRn() * s * (W.wx === 'rain' ? 1.5 : 1); });
  cars.sort((a, b) => b.q - a.q); const best = cars[0].q; W.quali = { done: true, plan, grid: cars.map(c => c.did), gaps: cars.map(c => Math.round((best - c.q) * 35 * 1000) / 1000) };
  return cars;
}
function mgrQualiPlan(plan) {
  const M = mgr(), W = mgrWeekendRaw(); if (M.round >= mgrN()) return mgrFail(mgrMZ('Saison beendet', 'Season over')); plan = { tyre: plan && plan.tyre === 'M' ? 'M' : 'S', runs: mgrCl(Math.round(plan && plan.runs || 2), 1, 3) };
  const cars = mgrDoQuali(plan); W.stage = 'quali'; mgrSave(); return { ok: true, plan, grid: cars.map((c, i) => ({ pos: i + 1, did: c.did, tid: c.tid, name: c.d.first + ' ' + c.d.last, gap: W.quali.gaps[i] })) };
}
function mgrSimRace(sprint) {
  const M = mgr(), W = mgrWeekendRaw(), ti = W.ti, wet = W.wx === 'rain', cars = mgrCarList(ti, wet), tp = mgrTrkP(ti); const T0 = mgrTeam();
  let grid = W.quali && W.quali.done ? W.quali.grid : mgrDoQuali().map(c => c.did); const gi = {}; grid.forEach((id, i) => { gi[id] = i + 1; });
  const ord = W.orders, mine = T0.drivers; const sigma = (sprint ? 0.010 : 0.0135) * (wet ? 1.45 : 1) * (1 + tp.rain * 0.1);
  cars.forEach(c => {
    c.grid = gi[c.did] || 22; let s = c.perf + c.wetAdj + (23 - c.grid) * (0.0003 + (TRACKS[ti] && TRACKS[ti].id === 'monaco' ? 0.0007 : 0)) + c.sb.strategy * 0.004 + c.sb.pit * 0.003;
    let nz = sigma, dnfP = (sprint ? 0.4 : 1) * (0.012 + (1 - c.rel / 100) * 0.16 + (1 - c.d.attr.cons / 100) * 0.04 + (wet ? 0.025 : 0));
    if (c.me) { const b = W.brief[c.did] || 'bal'; if (b === 'att') { s += 0.0025; nz *= 1.25; dnfP += 0.015; } else if (b === 'con') { s -= 0.0012; nz *= 0.8; dnfP -= 0.008; } if (ord && ord.kind !== 'hold') { const fav = ord.kind === 'fav0' ? 0 : 1; s += (c.di === fav ? 0.0028 : -0.0028); } if (ord && ord.kind === 'hold') nz *= 0.85; }
    if (c.d.rival && cars.some(o => o.did === c.d.rival && Math.abs(o.grid - c.grid) <= 2)) dnfP += 0.012;
    c.score = s + mgrRn() * nz; c.dnf = mgrR() < Math.max(0.004, dnfP); if (c.dnf) c.dnfLap = mgrR();
  });
  const fin = cars.filter(c => !c.dnf).sort((a, b) => b.score - a.score), out = cars.filter(c => c.dnf).sort((a, b) => b.dnfLap - a.dnfLap), all = fin.concat(out);
  const flc = fin.slice(0, 12).map(c => ({ c, v: c.perf + mgrRn() * 0.008 })).sort((a, b) => b.v - a.v)[0];
  const rows = all.map((c, i) => ({ pos: i + 1, did: c.did, tid: c.tid, grid: c.grid, dnf: c.dnf, fl: !!(flc && flc.c === c && !sprint), pole: c.grid === 1 }));
  return rows;
}
function mgrQuickSim() {
  const M = mgr(); if (M.phase !== 'season' || M.round >= mgrN()) return mgrFail(mgrMZ('Keine weiteren Rennen in dieser Saison.', 'No more races this season.')); const W = mgrWeekendRaw();
  const rows = mgrSimRace(false); const r = mgrRaceDone(rows, { source: 'sim', wx: W.wx }); return Object.assign({ ok: true, rows }, r);
}
function mgrRowsFrom(rk) {   // Auto-Objekte aus dem 3D-Rennen -> Zeilen
  const M = mgr(); return rk.map((c, i) => {
    if (c && c.did) return c; const did = (MGRX.slotMap || {})[c.id], T = M.teams[c.team.id]; return { pos: i + 1, did: did, tid: c.team.id, grid: c.startPos || (i + 1), dnf: !!c.dnf, fl: false, pole: c.startPos === 1, _c: 1 };
  }).filter(r => r.did && M.drivers[r.did]);
}
function mgrRaceDone(rk, info) {
  const M = mgr(); if (!M || M.round >= mgrN()) return mgrFail('no race'); info = info || {}; const W = mgrWeekendRaw(), ti = W.ti;
  let rows = mgrRowsFrom(rk); if (rows.length < 4) return mgrFail('no results'); rows.forEach((r, i) => { r.pos = i + 1; }); if (info.fl) { const f = rows.find(r => r.did === (info.fl.did || info.fl)); if (f) f.fl = true; }
  if (!rows.some(r => r.fl)) { const c = rows.filter(r => !r.dnf).slice(0, 10); if (c.length) c[mgrRI(0, Math.min(5, c.length - 1))].fl = true; }
  const info2 = { src: info.source || '3d', wx: info.wx || W.wx };
  // Sprint (Kurzmodell, nur Punkte)
  let sprintRows = null; if (W.sprint) { sprintRows = mgrSimRace(true); sprintRows.forEach(r => { const d = M.drivers[r.did]; if (!d || r.dnf) return; const p = MGR_SPTS[r.pos - 1] || 0; if (p) { d.stats.pts += p; M.teams[r.tid].season.pts += p; } if (r.pos === 1) { d.stats.w += 0; } }); mgrNote('race', 'Sprint ' + mgrTrkName(ti) + ': ' + M.drivers[sprintRows[0].did].last + ' (' + M.teams[sprintRows[0].tid].short + ') gewinnt.', 'Sprint ' + mgrTrkName(ti) + ': ' + M.drivers[sprintRows[0].did].last + ' (' + M.teams[sprintRows[0].tid].short + ') wins.'); }
  const my = M.teams[M.me], myRows = rows.filter(r => r.tid === M.me), N = mgrN();
  rows.forEach(r => {
    const d = M.drivers[r.did], T = M.teams[r.tid]; if (r.dnf) mgrBook(T, 'exp', 'race', 0.8e6 * mgrCS()); r.pts = r.dnf ? 0 : (MGR_PTS[r.pos - 1] || 0); const s = d.stats; s.r++; s.pts += r.pts; T.season.pts += r.pts; if (r.dnf) s.dnf++;
    if (!r.dnf && r.pos === 1) { s.w++; T.season.w++; } if (!r.dnf && r.pos <= 3) { s.p++; T.season.p++; } if (r.pole) s.pl++; if (r.fl) s.fl++; d.form.push(r.dnf ? 0 : r.pos); if (d.form.length > 5) d.form.shift();
  });
  // Teamkollegen-Vergleich, Moral, Rivalitäten, Streit
  Object.values(M.teams).forEach(T => {
    const rs = rows.filter(r => r.tid === T.id); if (rs.length < 2) return; const ex = mgrExpPos(T.id) * 2 - 0.5;
    rs.forEach(r => {
      const d = M.drivers[r.did], mate = rs.find(x => x !== r), dl = ex - r.pos, k = d.pers.kind === 'hot' ? 1.3 : d.pers.kind === 'calm' ? 0.7 : d.pers.kind === 'diva' ? 1.2 : 1;
      let m = r.dnf ? -4 : mgrCl(dl * 0.7, -6, 7) * k + (r.pos === 1 ? 7 : r.pos <= 3 ? 3 : 0); if (!r.dnf && mate && !mate.dnf && mate.pos < r.pos && d.pers.ego > 60) m -= 2 * (d.pers.ego / 100);
      if (T.id === M.me && W.orders && mate && r.pos > mate.pos && ((W.orders.kind === 'fav0') === (T.drivers.indexOf(r.did) === 1) || (W.orders.kind === 'fav1') === (T.drivers.indexOf(r.did) === 0))) m -= 2;
      d.morale = mgrCl(d.morale + m + (60 - d.morale) * 0.05 + (d.contract && d.contract.salary < d.wants.salary * 0.7 ? -0.6 : 0), 0, 100);
    });
    if (rs[0] && rs[1] && !rs[0].dnf && !rs[1].dnf && Math.abs(rs[0].pos - rs[1].pos) <= 2 && M.drivers[rs[0].did].pers.ego + M.drivers[rs[1].did].pers.ego > 120) T.conf = (T.conf || 0) + 1; else T.conf = Math.max(0, (T.conf || 0) - 0.3);
    if (T.conf >= 3 && !T.conflict) { T.conflict = { a: rs[0].did, b: rs[1].did, t: mgrTime() }; T.conf = 0; mgrNote('driver', 'Streit bei ' + T.short + ': ' + M.drivers[rs[0].did].last + ' und ' + M.drivers[rs[1].did].last + ' geraten aneinander.', 'Tension at ' + T.short + ': ' + M.drivers[rs[0].did].last + ' and ' + M.drivers[rs[1].did].last + ' clash.', T.id, 1); [rs[0], rs[1]].forEach(x => { const d = M.drivers[x.did]; d.morale = mgrCl(d.morale - 5, 0, 100); }); }
  });
  for (let i = 0; i + 1 < rows.length && i < 14; i++) { const a = M.drivers[rows[i].did], b = M.drivers[rows[i + 1].did]; if (a && b && !a.rival && !b.rival && rows[i].tid !== rows[i + 1].tid && !rows[i].dnf && !rows[i + 1].dnf && ['hot', 'diva'].includes(a.pers.kind) && ['hot', 'diva', 'leader'].includes(b.pers.kind) && mgrR() < 0.07) { a.rival = b.id; b.rival = a.id; mgrNote('driver', 'Rivalität: ' + a.last + ' und ' + b.last + ' liefern sich harte Duelle.', 'Rivalry: ' + a.last + ' and ' + b.last + ' are locked in hard battles.', null, 1); } }
  // Geld: Preisgeld, Sponsorenboni, Merch
  const tpos = {}; rows.forEach(r => { (tpos[r.tid] = tpos[r.tid] || []).push(r); });
  Object.keys(tpos).forEach(tid => {
    const T = M.teams[tid], rs = tpos[tid]; mgrBook(T, 'inc', 'prize', mgrSum(rs, r => mgrPrize(r.pos))); const best = Math.min.apply(null, rs.map(r => r.dnf ? 99 : r.pos)), tpts = mgrSum(rs, r => r.pts), pod = rs.filter(r => !r.dnf && r.pos <= 3).length, win = rs.filter(r => !r.dnf && r.pos === 1).length;
    T.sponsors.forEach(s => { const b = s.bonus; let v = 0; if (b.kind === 'pos' && best <= b.thr) v = b.val; else if (b.kind === 'win') v = b.val * win; else if (b.kind === 'pod') v = b.val * pod; else if (b.kind === 'pts') v = b.val * tpts / 10; if (v) mgrBook(T, 'inc', 'bonus', Math.round(v));
      const ex = mgrSponsorExp(T), good = 11 - best * 0.5 - ex; s.sat = mgrCl(s.sat + mgrCl((ex - Math.min(best, 12)) * 0.9, -5, 5) * (1 + 0.1 * (s.tier - 2)) + (T.fansT - 50) * 0.01 + (pod ? 2 : 0), 0, 100); });
  });
  // Ergebnisse speichern
  const win = rows[0], pole = rows.find(r => r.pole), fl = rows.find(r => r.fl);
  M.res.push({ r: M.round, trk: ti, win: win.did, wt: win.tid, pole: pole ? pole.did : null, fl: fl ? fl.did : null, pod: rows.slice(0, 3).map(r => r.did), wx: info2.wx });
  M.last = { round: M.round, ti, season: M.season, wx: info2.wx, src: info2.src, rows: rows.slice(0, 22).map(r => ({ pos: r.pos, did: r.did, tid: r.tid, grid: r.grid, dnf: r.dnf, pts: r.pts, fl: r.fl })), sprint: sprintRows ? sprintRows.slice(0, 8).map(r => ({ pos: r.pos, did: r.did, tid: r.tid })) : null, orders: W.orders, setupQ: W.setupQ, brief: W.brief, prize: mgrSum(myRows, r => mgrPrize(r.pos)) };
  const wd = M.drivers[win.did]; mgrNote('race', mgrTrkName(ti) + ': ' + wd.first + ' ' + wd.last + ' (' + M.teams[win.tid].short + ') gewinnt' + (info2.wx === 'rain' ? ' im Regen' : '') + '.', mgrTrkName(ti) + ': ' + wd.first + ' ' + wd.last + ' (' + M.teams[win.tid].short + ') wins' + (info2.wx === 'rain' ? ' in the rain' : '') + '.', win.tid, 1);
  rows.filter(r => r.dnf && (M.teams[r.tid].id === M.me)).forEach(r => mgrNote('race', M.drivers[r.did].last + ' scheidet aus.', M.drivers[r.did].last + ' retires.', M.me));
  M.stats.races += myRows.length ? 1 : 0; if (myRows.some(r => !r.dnf && r.pos === 1)) M.stats.wins++; if (myRows.some(r => !r.dnf && r.pos <= 3)) M.stats.pods++; if (myRows.some(r => r.pole)) M.stats.poles++;
  M.weekend.stage = 'review'; M.pend = 1;
  const res = { pos: myRows.map(r => r.pos), pts: mgrSum(myRows, r => r.pts), win: win.did }; mgrAdvance(); return res;
}
function mgrSponsorExp(T) { return mgrCl(Math.round(mgrExpPos(T.id) * 2 - 0.5), 1, 22); }
function mgrExpPos(tid) {
  const M = mgr(), a = Object.values(M.teams).map(T => ({ id: T.id, s: mgrTeamStrength(T) })).sort((x, y) => y.s - x.s); return a.findIndex(x => x.id === tid) + 1;
}
function mgrRaceReview() {
  const M = mgr(), L = M.last; if (!L) return mgrFail(mgrMZ('Noch kein Rennen gefahren', 'No race yet')); const T = M.teams[M.me], nm = id => { const d = M.drivers[id]; return d ? d.first + ' ' + d.last : '?'; };
  const mine = L.rows.filter(r => r.tid === M.me), lines = [];
  mine.forEach(r => { const g = r.grid - r.pos; lines.push({ k: 'pos', did: r.did, txt: nm(r.did) + ': ' + (r.dnf ? mgrMZ('Ausfall', 'DNF') : 'P' + r.pos) + mgrMZ(' (Start P', ' (grid P') + r.grid + ')' + (r.dnf ? '' : g > 0 ? ' ▲' + g : g < 0 ? ' ▼' + (-g) : ' ='), delta: r.dnf ? null : g }); });
  if (mine.length === 2 && !mine[0].dnf && !mine[1].dnf) lines.push({ k: 'mate', txt: mgrMZ('Teamduell: ', 'Team duel: ') + nm(mine[0].pos < mine[1].pos ? mine[0].did : mine[1].did) + mgrMZ(' war vorn.', ' was ahead.') });
  lines.push({ k: 'setup', txt: mgrMZ('Setup-Qualität: ', 'Setup quality: ') + Math.round(L.setupQ) + '/100' }); lines.push({ k: 'money', txt: mgrMZ('Preisgeld: ', 'Prize money: ') + mgrMoney(L.prize) });
  if (L.orders) lines.push({ k: 'orders', txt: mgrMZ('Stallorder: ', 'Team order: ') + L.orders.kind }); lines.push({ k: 'wx', txt: mgrMZ('Wetter: ', 'Weather: ') + (L.wx === 'rain' ? mgrMZ('Regen', 'Rain') : mgrMZ('trocken', 'dry')) });
  const worst = mine.filter(r => !r.dnf).sort((a, b) => b.pos - a.pos)[0]; if (worst) lines.push({ k: 'tip', txt: worst.pos > mgrExpPos(M.me) * 2 + 1 ? mgrMZ('Tipp: Entwicklung und Setup verbessern – das Auto war langsamer als erwartet.', 'Tip: improve development and setup – the car was slower than expected.') : mgrMZ('Leistung im Rahmen der Erwartungen.', 'Performance in line with expectations.') });
  return { ok: true, round: L.round, track: mgrTrkName(L.ti), wx: L.wx, rows: L.rows.map(r => Object.assign({ name: nm(r.did), team: M.teams[r.tid] ? M.teams[r.tid].short : r.tid }, r)), sprint: L.sprint, lines, mine };
}
// ---- Saisonablauf: nach jedem Rennen ---------------------------------------------------------------------------------------------------------
function mgrTeamRaceFinance(T) {
  const N = mgrN(), M = mgr();
  mgrBook(T, 'exp', 'drivers', mgrDrvPay(T) / N); mgrBook(T, 'exp', 'staff', mgrPayroll(T) / N); mgrBook(T, 'exp', 'fac', mgrUpkeep(T) / N); mgrBook(T, 'exp', 'race', mgrOps(T) / N * (T.id === M.me ? 1 : 0.98));
  const intr = (T.debt * 0.08 + Math.max(0, -T.cash) * 0.12) / N; mgrBook(T, 'exp', 'debt', intr);
  mgrBook(T, 'inc', 'sponsor', mgrSum(T.sponsors, s => s.perRace) * mgrSponsorMul(T) * (0.6 + s0(T) * 0.4) * (M.econ || 1)); T.merch.perRace = mgrMerchRace(T); mgrBook(T, 'inc', 'merch', T.merch.perRace);
  function s0(T) { return mgrAvg(T.sponsors, s => s.sat) / 100 || 0.7; }
}
function mgrFansRep(T, rows) {
  const rs = rows.filter(r => r.tid === T.id), ex = mgrExpPos(T.id) * 2 - 0.5, avg = mgrAvg(rs, r => r.dnf ? 20 : r.pos), dl = mgrCl((ex - avg) / 10, -1, 1);
  T.fansT = mgrCl(T.fansT + dl * 0.9 + (rs.some(r => !r.dnf && r.pos === 1) ? 1.5 : 0) + (T.fansT < T.rep ? 0.1 : -0.1), 2, 99);
  if (T.campaign) { const c = T.campaign; T.fansT = mgrCl(T.fansT + c.fansGain / c.total, 2, 99); if (c.sat) T.sponsors.forEach(s => { s.sat = mgrCl(s.sat + c.sat / c.total, 0, 100); }); if (--c.left <= 0) T.campaign = null; }
}
function mgrAdvance() {
  const M = mgr(); if (!M || !M.pend) return { ok: true, noop: true }; M.pend = 0; const rows = M.last ? M.last.rows : [], N = mgrN();
  Object.values(M.teams).forEach(T => {
    mgrTeamRaceFinance(T); mgrProjectStep(T); mgrFacStep(T); mgrFansRep(T, rows);
    const bonus = mgrStaffBonus(T.id), target = mgrCl(48 + T.fac.qual * 7 + bonus.quality * 40 + bonus.pit * 10 - (T.parts.filter(p => !p.ok && p.season === M.season).length) * 2.5, 25, 99); T.reliab += (target - T.reliab) * 0.12;
    T.sponsors = T.sponsors.filter(s => { if (s.sat < 15 && mgrR() < 0.3) { mgrNote('sponsor', s.name + ' kündigt die Partnerschaft mit ' + T.short + '.', s.name + ' ends its partnership with ' + T.short + '.', T.id, T.id === M.me ? 2 : 0); return false; } return true; });
  });
  // Rangfolge aktualisieren
  const tt = Object.values(M.teams).sort((a, b) => b.season.pts - a.season.pts || b.season.w - a.season.w); tt.forEach((T, i) => { T.season.pos = i + 1; });
  M.round++;
  Object.values(M.teams).forEach(T => { if (T.id !== M.me) mgrAIRound(T); });
  mgrBoardRound(); mgrCrisisCheck(); mgrMarketDrift();
  if (M.round < N) { M.market.sponsors = []; mgrNewWeekend(); } else M.weekend = { round: M.round, stage: 'review', brief: {}, setupQ: 0, orders: null, radioLog: [] };
  M.fans = Math.round(mgrAvg(Object.values(M.teams), T => T.fansT)); mgrSave(); return { ok: true, round: M.round, done: M.round >= N };
}
function mgrMarketDrift() {   // Rennwoche: Gerüchte, Moralausgleich, Vertragsunmut
  const M = mgr(); Object.values(M.drivers).forEach(d => { if (d.team) { if (d.morale < 25 && d.contract && d.contract.until > M.season && mgrR() < 0.04) { d.wantsOut = 1; if (d.team === M.me) mgrNote('driver', d.first + ' ' + d.last + ' ist unglücklich und will das Team verlassen.', d.first + ' ' + d.last + ' is unhappy and wants to leave the team.', M.me, 2); } if (d.morale > 45) d.wantsOut = 0; } else d.morale += (60 - d.morale) * 0.02; });
}
function mgrCrisisCheck() {
  const M = mgr(); Object.values(M.teams).forEach(T => {
    const lim = -(0.25 * M.rules.cap + T.rep * 0.002 * M.rules.cap); const was = T.crisis;
    T.crisis = T.cash < 0 ? (T.cash < lim * 0.5 ? 2 : 1) : 0; if (T.crisis && !was) mgrNote('fin', T.short + ' steckt in finanziellen Schwierigkeiten.', T.short + ' is in financial trouble.', T.id, T.id === M.me ? 2 : 1);
    if (T.cash < lim || (T.debt > 1.15 * M.rules.cap && T.cash < 0)) mgrInsolvent(T);
  });
}
function mgrInsolvent(T) {
  const M = mgr(); if (T.id === M.me) { if (!M.board.fired) { M.board.fired = true; M.board.reason = 'bankrupt'; mgrNote('board', 'Insolvenz! Der Vorstand entlässt dich.', 'Insolvency! The board dismisses you.', T.id, 2); } return; }
  const cs = mgrCap(); T.cash = Math.round(0.3 * cs); T.debt = 0; T.investors = []; T.crisis = 0; T.rep = mgrCl(T.rep - 10, 0, 100); T.sponsors.forEach(s => { s.sat = 50; }); T.ai.style = mgrPick(['aggr', 'bal', 'cons']); T.newOwner = M.season;
  mgrNote('fin', T.short + ' wird nach der Insolvenz von neuen Eigentümern übernommen.', T.short + ' is taken over by new owners after insolvency.', T.id, 2);
}
// ---- Vorstand ------------------------------------------------------------------------------------------------------------------------------------
function mgrMkGoals() {
  const M = mgr(), T = M.teams[M.me], ex = mgrExpPos(M.me), N = mgrN(), g = [];
  g.push({ id: 'pos', txt: mgrMZ('Konstrukteurswertung: mindestens Platz ' + Math.max(1, ex), 'Constructors: finish P' + Math.max(1, ex) + ' or better'), kind: 'pos', target: Math.max(1, ex), done: false, failed: false });
  if (ex <= 3) g.push({ id: 'win', txt: mgrMZ('Mindestens ' + (ex === 1 ? 6 : 2) + ' Rennsiege', 'At least ' + (ex === 1 ? 6 : 2) + ' race wins'), kind: 'wins', target: ex === 1 ? 6 : 2, done: false, failed: false });
  else if (ex <= 7) g.push({ id: 'pod', txt: mgrMZ('Mindestens ein Podium', 'At least one podium'), kind: 'pods', target: 1, done: false, failed: false });
  else g.push({ id: 'pts', txt: mgrMZ('Mindestens ' + (ex > 9 ? 20 : 60) + ' WM-Punkte', 'At least ' + (ex > 9 ? 20 : 60) + ' points'), kind: 'pts', target: ex > 9 ? 20 : 60, done: false, failed: false });
  g.push({ id: 'cash', txt: mgrMZ('Saison ohne Schulden-Anstieg beenden (Kasse ≥ 0)', 'Finish the season without cash trouble (cash ≥ 0)'), kind: 'cash', target: 0, done: false, failed: false });
  return g;
}
function mgrBoardRound() {
  const M = mgr(), B = M.board, T = M.teams[M.me]; if (B.fired || M.round === 0) return; const L = M.last; if (!L) return; const mine = L.rows.filter(r => r.tid === M.me), ex = mgrExpPos(M.me) * 2 - 0.5, avg = mgrAvg(mine, r => r.dnf ? 20 : r.pos);
  const k = [1.25, 1, 0.8][(M.diff || 2) - 1]; let d = mgrCl((ex - avg) * 0.35, -2.5, 2.5); if (d > 0) d *= k; else d /= k; if (T.cash < 0) d -= 0.6; if (mine.some(r => !r.dnf && r.pos === 1)) d += 1.2;
  B.trust = mgrCl(B.trust + d + (T.sponsors.length === 0 ? -0.3 : 0), 0, 100);
  B.goals.forEach(g => { const t = T.season; if (g.kind === 'wins') g.done = t.w >= g.target; else if (g.kind === 'pods') g.done = t.p >= g.target; else if (g.kind === 'pts') g.done = t.pts >= g.target; });
  B.crisis = T.cash < 0 ? { kind: 'cash', msg: mgrMZ('Die Kasse ist im Minus – der Vorstand erwartet Gegenmaßnahmen.', 'Cash is negative – the board expects action.') } : B.trust < 30 ? { kind: 'results', msg: mgrMZ('Der Vorstand ist unzufrieden mit den Ergebnissen.', 'The board is unhappy with results.') } : null;
  if (B.trust < 6 && M.round > 5) { B.fired = true; B.reason = 'trust'; mgrNote('board', 'Der Vorstand entlässt dich wegen anhaltender Erfolglosigkeit.', 'The board dismisses you for continued failure.', T.id, 2); }
}
function mgrBoard() {
  const M = mgr(), B = M.board, T = M.teams[M.me], tk = [];
  if (M.phase === 'offseason' || B.fired) Object.values(M.teams).filter(x => x.id !== M.me && (x.crisis || x.cash < 0.08 * M.rules.cap || (B.fired && mgrExpPos(x.id) >= 5))).sort((a, b) => a.cash - b.cash).slice(0, 6).forEach(x => tk.push({ tid: x.id, name: x.name, price: B.fired ? 0 : mgrTakeoverPrice(x), reason: x.crisis ? mgrMZ('Finanzkrise', 'Financial crisis') : mgrMZ('Schwache Lage', 'Weak position'), rating: Math.round(mgrTeamStrength(x)), cash: x.cash }));
  return { trust: Math.round(B.trust), goals: B.goals, warn: B.warn, fired: B.fired, reason: B.reason || null, expect: B.exp, investors: T.investors, crisis: B.crisis, takeovers: tk };
}
const mgrTakeoverPrice = x => Math.round((0.12 * mgrCap() + Math.max(0, -x.cash) * 0.4) / 1e6) * 1e6;
function mgrTakeover(tid) {
  const M = mgr(), B = M.board, X = M.teams[tid], T = M.teams[M.me]; if (!X || tid === M.me) return mgrFail(mgrMZ('Ungültiges Team', 'Invalid team'));
  if (!(B.fired || (M.phase === 'offseason' && (X.crisis || X.cash < 0.08 * mgrCap())))) return mgrFail(mgrMZ('Übernahme nur in der Winterpause bei Teams in der Krise (oder nach Entlassung).', 'Takeovers only in the off-season for teams in crisis (or after dismissal).'));
  const price = B.fired ? 0 : mgrTakeoverPrice(X); if (T.cash < price) return mgrFail(mgrMZ('Nicht genug Geld (' + mgrMoney(price) + ')', 'Not enough cash (' + mgrMoney(price) + ')'));
  if (price) mgrBook(T, 'exp', 'race', price); M.me = tid; M.board = { trust: 55, exp: { pos: 0 }, goals: [], warn: 0, fired: false, investors: [], crisis: null }; M.board.exp = { pos: mgrExpPos(tid), budget: M.rules.cap }; M.board.goals = mgrMkGoals(); X.crisis = 0; X.ai.style = 'bal';
  mgrNote('board', 'Du übernimmst ' + X.name + '.', 'You take over ' + X.name + '.', tid, 2); MGRX.nosave = 0; mgrApplyToSim(); mgrNewWeekend(); mgrSave(); return { ok: true };
}
// ---- KI ------------------------------------------------------------------------------------------------------------------------------------
function mgrAIRound(T) {
  const M = mgr(), cap = M.rules.cap, N = mgrN(), st = T.ai.style, round = M.round, left = N - round;
  if (T.cash < -0.12 * cap) { if (!mgrFund(T, 'loan') && T.debt > 0 && mgrSum(T.investors, i => i.stake) < 40) mgrFund(T, 'investor'); if (T.cash < -0.2 * cap) { const exp = mgrStaffOf(T, 'eng').concat(mgrStaffOf(T, 'aero'), T.staff.prin ? [T.staff.prin] : []).map(i => M.staff[i]).filter(Boolean).sort((a, b) => b.salary - a.salary)[0]; if (exp && mgrR() < 0.3) mgrFireStaff(exp.id, T.id); } }
  if (round % 2 === 0 && T.sponsors.length < mgrSponsorMax(T) && mgrR() < 0.55) { const of = mgrMkOffer(T, mgrCl(Math.round(T.rep / 26) + 1 + mgrRI(-1, 0), 1, 4)); if (!T.sponsors.some(s => s.sector === of.sector)) mgrAddSponsor(T, of); }
  const reserve = (st === 'cons' ? 0.22 : st === 'bal' ? 0.1 : 0) * cap, plan = mgrPayroll(T);
  if (T.proj.length < mgrProjSlots(T) && left > 2 && T.cash > reserve + 3e6 * mgrCS() && mgrR() < (st === 'aggr' ? 0.8 : 0.55)) {
    const areas = MGR_AREAS.slice().sort((a, b) => (T.car[a] + mgrRn() * 4) - (T.car[b] + mgrRn() * 4));
    for (const a of areas) { if (T.proj.some(p => p.area === a)) continue; const opts = mgrDevOptions(a, T.id).filter(o => o.cost <= T.cash - reserve && o.cost + T.ledger.exp.dev <= (cap - plan) * T.bud.dev * 1.1 && mgrCapUsed(T) + o.cost <= cap * 0.97 && o.races <= left + 6); if (!opts.length) continue; opts.sort((x, y) => y.gain * (1 - y.risk) / y.cost - x.gain * (1 - x.risk) / x.cost + (st === 'aggr' ? (y.tier - x.tier) * 0.02e-6 : 0)); mgrStartProject(a, opts[0].id, T.id); break; }
  }
  if (!T.facBuild && round % 3 === 1 && T.cash > reserve * 2.2 + 25e6 * mgrCS() && mgrR() < 0.35) { const ks = MGR_FACS.filter(k => T.fac[k] < 5).sort((a, b) => T.fac[a] - T.fac[b] + (a === 'rnd' || a === 'wind' ? -0.5 : 0) + mgrRn() * 0.4); if (ks.length) mgrBuild(ks[0], T.id); }
  if (round % 6 === 3 && mgrR() < 0.5) mgrAIStaffUpgrade(T);
  if (round % 5 === 2 && T.cash > cap * 0.3 && T.merch.lvl < 4 && mgrR() < 0.4) { const c = Math.round([0, 3e6, 6e6, 10e6, 16e6, 24e6][T.merch.lvl + 1] * mgrCS()); if (T.cash > c * 4) { mgrBook(T, 'exp', 'race', c); T.merch.lvl++; } }
  if (!T.campaign && T.cash > cap * 0.35 && mgrR() < 0.1) { const k = mgrPick(['social', 'tv']), c = MGR_CAMP[k]; mgrBook(T, 'exp', 'race', c.c * mgrCS()); T.campaign = { k, left: c.n, total: c.n, cost: c.c * mgrCS(), fansGain: c.fans, sat: 0 }; }
  if (round === Math.floor(N / 3) || round === Math.floor(2 * N / 3)) mgrAIReview(T);
  // Budgetstil
  T.bud = st === 'aggr' ? { dev: 0.58, fac: 0.12, race: 0.3 } : st === 'cons' ? { dev: 0.4, fac: 0.2, race: 0.4 } : { dev: 0.5, fac: 0.15, race: 0.35 };
  if (T.cash > 0.6 * cap) T.bud.dev = Math.min(0.68, T.bud.dev + 0.1);
  if (T.debt > 0 && T.cash > 0.4 * cap) { const rp = Math.min(T.debt, T.cash - 0.3 * cap); T.debt -= rp; T.cash -= rp; }
  if (T.conflict && mgrR() < 0.25) T.conflict = null;
}
function mgrAIStaffUpgrade(T) {
  const M = mgr(), role = mgrPick(MGR_ROLES), cur = mgrStaffOf(T, role).map(i => M.staff[i]).filter(Boolean).sort((a, b) => a.skill - b.skill)[0], pool = mgrStaffPool(role); if (!pool.length) return;
  const cand = pool.find(s => (!cur || s.skill > cur.skill + 6) && s.salary <= 0.09 * mgrCap() * MGR_ROLEMUL[role] && T.cash > s.salary * 2 && (s.skill < T.rep + 30)); if (!cand) return;
  if (cur) { if (mgrFireStaff(cur.id, T.id).ok === false) return; } mgrHire(cand.id, { salary: Math.round(cand.salary * 1.05 / 1e4) * 1e4, years: 2 }, T.id);
}
function mgrAIReview(T) {   // Reaktion auf Saisonergebnis
  const M = mgr(), ex = mgrExpPos(T.id), pos = T.season.pos; if (pos - ex < T.ai.patience) return; T.crisis = T.crisis || 0;
  mgrNote('team', T.short + ' reagiert auf die schwache Saison.', T.short + ' reacts to the weak season.', T.id);
  const ds = T.drivers.map(i => M.drivers[i]).filter(Boolean).sort((a, b) => a.stats.pts - b.stats.pts + (mgrOvr(a) - mgrOvr(b)) * 0.3), worst = ds[0];
  if (worst && mgrR() < 0.5) { const cand = mgrFreeAgents().find(d => d.age >= 18 && !d.tal && mgrOvr(d) > mgrOvr(worst) + 4 && d.wants.salary < mgrDrvBudget(T)); if (cand && T.cash > mgrSeverance(worst)) { mgrBook(T, 'exp', 'drivers', mgrSeverance(worst)); mgrRelease(T, worst, true); mgrAISignDriver(T, cand, T.drivers.indexOf(worst.id) < 0 ? (T.drivers[0] ? 1 : 0) : 0, true); mgrNote('driver', T.short + ' tauscht ' + worst.last + ' gegen ' + cand.last + ' aus.', T.short + ' replaces ' + worst.last + ' with ' + cand.last + '.', T.id); } }
  else if (mgrR() < 0.3 && T.staff.prin) { const old = M.staff[T.staff.prin], pool = mgrStaffPool('prin'); if (old && pool[0] && pool[0].skill > old.skill) { mgrFireStaff(old.id, T.id); mgrHire(pool[0].id, { salary: pool[0].salary, years: 2 }, T.id); } }
}
function mgrDrvBudget(T) { const rr = mgrRunRate(T); return Math.max(0.5e6 * mgrCS(), (T.ai.style === 'aggr' ? 0.4 : 0.30) * rr.inc * mgrN() - 0.3 * mgrDrvPay(T)); }
function mgrAISignDriver(T, d, slot, anyway) {
  let off = { salary: d.wants.salary, years: d.wants.years }; let r = mgrAskFor(T, d, off); if (!r.accept) { off = { salary: Math.round(r.ask.salary / 1e4) * 1e4, years: d.wants.years }; r = mgrAskFor(T, d, off); }
  if (!r.accept || off.salary > mgrDrvBudget(T) * (anyway ? 1.3 : 1)) return false;
  if (typeof slot === 'number') { if (T.drivers[slot]) return false; } mgrSeatDriver(T, d, slot, off.years); d.contract.salary = off.salary; return true;
}
function mgrAIFill(T) {   // freie Plätze: Akademie, dann Markt
  const M = mgr();
  for (let i = 0; i < 2; i++) if (!T.drivers[i]) {
    const acad = T.academy.map(x => M.drivers[x]).filter(x => x && x.age >= 18 && mgrOvr(x) > 45).sort((a, b) => mgrOvr(b) - mgrOvr(a))[0];
    if (acad && mgrOvr(acad) >= 55) { T.academy = T.academy.filter(x => x !== acad.id); acad.role = 'main'; T.drivers[i] = acad.id; acad.contract = { salary: Math.round(acad.wants.salary * 0.85 / 1e4) * 1e4, until: M.season + 2, clause: {} }; mgrNote('driver', T.short + ' befördert ' + acad.last + ' aus der Akademie.', T.short + ' promotes ' + acad.last + ' from the academy.', T.id); continue; }
    const cands = mgrFreeAgents().filter(d => d.age >= 18 && !d.tal); let done = false;
    for (const d of cands) { if (mgrAISignDriver(T, d, i)) { mgrNote('driver', T.short + ' verpflichtet ' + d.first + ' ' + d.last + '.', T.short + ' signs ' + d.first + ' ' + d.last + '.', T.id, mgrOvr(d) > 70 ? 1 : 0); done = true; break; } }
    if (!done) { const best = mgrAcadPick(T); if (best && T.academy.includes(best.id)) { /* nichts */ } }
  }
  if (T.academy.length < mgrAcadMax(T) && T.cash > 0.2 * mgrCap() && mgrR() < 0.5) { const t = Object.values(M.drivers).filter(d => d.role === 'free' && d.tal).sort((a, b) => b.pot - a.pot)[0]; if (t) { mgrSeatDriver(T, t, 'academy', 3); t.contract.salary = Math.max(1e5, Math.round(t.wants.salary * 0.5 / 1e4) * 1e4); } }
  if (!T.staff.prin || !T.staff.tech || !T.staff.chief || T.staff.eng.length < 2 || T.staff.mech.length < 2 || T.staff.aero.length < 2) mgrAIStaffFill(T);
}
const mgrAcadPick = T => null;
function mgrAIStaffFill(T) {
  MGR_ROLES.forEach(role => { const arr = Array.isArray(T.staff[role]); const need = arr ? 2 : 1; let have = mgrStaffOf(T, role).length; for (let g = 0; have < need && g < 4; g++) { const pool = mgrStaffPool(role).filter(s => s.salary < 0.12 * mgrCap() * MGR_ROLEMUL[role] + 1e6); const c = pool.find(s => s.skill < T.rep + 28) || pool[pool.length - 1]; if (!c) break; const r = mgrHire(c.id, { salary: Math.max(c.salary, mgrWantStaff(c) * 1.02), years: 2 }, T.id); if (!r.ok) { if (T.cash < 0) break; } have = mgrStaffOf(T, role).length; } });
}
function mgrAIOffseason(T) {   // Verträge: verlängern oder ziehen lassen
  const M = mgr();
  T.drivers.concat([T.reserve]).forEach(id => {
    const d = id && M.drivers[id]; if (!d || !d.contract || d.contract.until > M.season) return; const ovr = mgrOvr(d), others = Object.values(M.drivers).filter(x => x.role === 'free' && x.age >= 18).map(mgrOvr).sort((a, b) => b - a)[2] || 40;
    const keep = ovr + d.pot * 0.1 + (d.age < 30 ? 4 : d.age > 35 ? -10 : 0) >= others * 0.95 + 2 && d.wants.salary < mgrDrvBudget(T) * 1.1 && !d.wantsOut;
    const topD = ovr >= 78 && d.age < 36 && mgrR() < 0.3 + (d.morale < 50 ? 0.2 : 0);
    if (keep && !topD && mgrR() < 0.9) { d.contract = { salary: d.wants.salary, until: M.season + d.wants.years, clause: {} }; } else { mgrRelease(T, d); if (ovr > 62) mgrNote('driver', d.first + ' ' + d.last + ' verlässt ' + T.short + '.', d.first + ' ' + d.last + ' leaves ' + T.short + '.', T.id, 1); }
  });
  T.academy.slice().forEach(id => { const d = M.drivers[id]; if (d && (d.age > 21 && mgrOvr(d) < 55 || d.contract && d.contract.until <= M.season && mgrR() < 0.5)) mgrRelease(T, d); });
  [T.staff.prin, T.staff.tech, T.staff.chief].concat(T.staff.eng, T.staff.mech, T.staff.aero).forEach(id => { const s = id && M.staff[id]; if (!s || s.until > M.season) return; if (mgrR() < 0.75 && s.team) { s.until = M.season + mgrRI(1, 3); s.salary = Math.max(s.salary, Math.round(mgrWantStaff(s) / 1e4) * 1e4); } else { if (Array.isArray(T.staff[s.role])) T.staff[s.role] = T.staff[s.role].filter(x => x !== id); else T.staff[s.role] = null; s.team = null; } });
}
// ---- Saisonende / Winterpause -------------------------------------------------------------------------------------------------------------------
function mgrStandings() {
  const M = mgr(); const ds = Object.values(M.drivers).filter(d => d.stats.r > 0).sort((a, b) => b.stats.pts - a.stats.pts || b.stats.w - a.stats.w || b.stats.p - a.stats.p || b.stats.r - a.stats.r);
  const ts = Object.values(M.teams).sort((a, b) => b.season.pts - a.season.pts || b.season.w - a.season.w || b.season.p - a.season.p);
  return { drivers: ds.map((d, i) => ({ pos: i + 1, did: d.id, name: d.first + ' ' + d.last, tla: d.tla, nat: d.nat, tid: d.team, pts: d.stats.pts, w: d.stats.w, p: d.stats.p, pl: d.stats.pl, r: d.stats.r })), teams: ts.map((T, i) => ({ pos: i + 1, tid: T.id, name: T.name, short: T.short, color: T.color, pts: T.season.pts, w: T.season.w, p: T.season.p })) };
}
function mgrCalendar() {
  const M = mgr(); return M.calendar.map((ti, r) => { const res = M.res.find(x => x.r === r), d = res && M.drivers[res.win]; const hd = res && (d || (M.hist.drv[res.win] || {}));
    return { round: r, trk: ti, name: mgrTrkName(ti), country: mgrTrkName(ti), circuit: (TRACKS[ti] || {}).circuit, date: mgrMZ('KW ', 'Wk ') + (9 + Math.round(r * 33 / M.calendar.length)), sprint: M.sprint.includes(r), done: r < M.round, current: r === M.round, wx: res ? res.wx : null, result: res ? { win: res.win, winName: hd ? (hd.first ? hd.first + ' ' + hd.last : hd.name) : '?', team: res.wt, pole: res.pole, fl: res.fl, pod: res.pod } : null }; });
}
const mgrDate = () => { const M = mgr(); if (!M) return null; const N = mgrN(); return { season: M.season, round: M.round, label: M.phase === 'offseason' ? M.season + ' · ' + mgrMZ('Winterpause', 'Off-season') : M.round >= N ? M.season + ' · ' + mgrMZ('Saisonende', 'Season finished') : M.season + ' · ' + mgrMZ('Rennen ', 'Round ') + (M.round + 1) + '/' + N }; };
function mgrHistAddDrv(d, y, pos, tid) {
  const H = mgr().hist.drv; const h = H[d.id] = H[d.id] || { id: d.id, name: d.first + ' ' + d.last, first: d.first, last: d.last, tla: d.tla, nat: d.nat, career: [], wins: 0, pods: 0, poles: 0, titles: 0, races: 0, pts: 0 };
  const s = d.stats; h.career.push({ y, tid, pts: s.pts, pos, w: s.w, p: s.p }); h.wins += s.w; h.pods += s.p; h.poles += s.pl; h.races += s.r; h.pts += s.pts; if (pos === 1) h.titles++; h.name = d.first + ' ' + d.last; h.last = d.last;
}
function mgrSeasonBonuses(T, pos) {
  const M = mgr(), cs = mgrCS(); mgrBook(T, 'inc', 'prize', (MGR_CPRIZE[pos - 1] || 0) * 0.7e6 * cs);
  T.sponsors.forEach(s => { if (s.bonus.kind === 'champ' && pos <= s.bonus.thr) mgrBook(T, 'inc', 'bonus', s.bonus.val); });
  const inc = T.ledger.inc, div = mgrSum(T.investors, i => i.stake) / 100 * 0.3 * (inc.prize + inc.sponsor + inc.merch); if (div > 0) mgrBook(T, 'exp', 'debt', div);
  const used = mgrCapUsed(T), over = used - M.rules.cap; if (over > 0) { const fine = Math.round(over * 1.3); mgrBook(T, 'exp', 'race', fine); T.rep = mgrCl(T.rep - 6, 0, 100); mgrNote('rules', T.short + ' überschreitet die Budgetobergrenze und zahlt ' + mgrMoney(fine) + ' Strafe.', T.short + ' breaches the budget cap and pays a ' + mgrMoney(fine) + ' fine.', T.id, 1); }
}
function mgrProgress(d, M) {
  d.age++; const a = d.attr, ovr = mgrOvrA(a), r = () => 0.5 + mgrR(), pot = d.pot;
  if (d.age <= 21) { a.speed += Math.max(0, Math.round((pot - ovr) * 0.28 * r() + 1)); a.exp += 4; a.cons += 2; a.iq += 2; }
  else if (d.age <= 27) { a.speed += Math.round((pot - ovr) * 0.12 * r() + (mgrR() < 0.5 ? 1 : 0)); a.exp += 3; a.cons += 1; a.iq += 1; }
  else if (d.age <= 30) { a.speed += mgrRI(-1, 1); a.exp += 1; a.iq += mgrRI(0, 1); a.cons += mgrRI(0, 1); }
  else { a.speed -= Math.round((d.age - 30) * 0.75 * r()); a.exp += 1; a.cons += mgrRI(-1, 0); a.iq += mgrRI(-1, 0); }
  a.wet += mgrRI(-2, 2); Object.keys(a).forEach(k => { a[k] = mgrCl(Math.round(a[k]), 8, 99); }); d.wants = { salary: mgrWantSalary(d), years: mgrWantYears(d) };
}
function mgrRetire(d, why) {
  const M = mgr(), T = d.team && M.teams[d.team]; if (T) mgrRelease(T, d); if (mgrOvr(d) > 60 || (M.hist.drv[d.id] && M.hist.drv[d.id].wins > 0)) mgrNote('driver', d.first + ' ' + d.last + ' (' + d.age + ') tritt vom Rennsport zurück.', d.first + ' ' + d.last + ' (' + d.age + ') retires from racing.', T ? T.id : null, 1);
  const h = M.hist.drv[d.id]; if (h) h.ret = M.season; delete M.drivers[d.id];
}
function mgrEndSeason() {
  const M = mgr(); if (!M) return mgrFail('no state'); if (M.phase === 'offseason') return { ok: true, noop: true }; if (M.round < mgrN()) return mgrFail(mgrMZ('Die Saison läuft noch.', 'The season is still running.'));
  Object.values(M.teams).forEach(T => { for (let i = 0; i < 16 && T.proj.length; i++) { T.proj.forEach(p => { p.left = 0; }); mgrProjectStep(T); } if (T.facBuild) { T.facBuild.left = 1; mgrFacStep(T); } });
  const st = mgrStandings(), Y = M.season, champ = st.drivers[0], champT = st.teams[0];
  st.teams.forEach(t => { const T = M.teams[t.tid]; T.season.pos = t.pos; });
  // Preisgelder, Sponsoren, Bilanz
  st.teams.forEach(t => { const T = M.teams[t.tid]; mgrSeasonBonuses(T, t.pos); const inc = mgrTot(T.ledger.inc), exp = mgrTot(T.ledger.exp); T.ledHist.push({ y: Y, inc: Math.round(inc), exp: Math.round(exp), net: Math.round(inc - exp), cash: Math.round(T.cash), pos: t.pos }); if (T.ledHist.length > 25) T.ledHist.shift(); });
  // Historie
  st.drivers.forEach(r => { const d = M.drivers[r.did]; if (d) mgrHistAddDrv(d, Y, r.pos, d.team); });
  const H = M.hist; st.teams.forEach(t => { const th = H.teamsHist[t.tid] = H.teamsHist[t.tid] || { titles: 0, wins: 0, seasons: [] }; th.seasons.push([Y, t.pos, t.pts]); th.wins += t.w; if (t.pos === 1) th.titles++; if (th.seasons.length > 25) th.seasons.shift(); });
  const nm = id => { const d = M.drivers[id] || H.drv[id]; return d ? (d.first || '') + ' ' + (d.last || '') : '?'; };
  const mySt = st.teams.find(t => t.tid === M.me); H.seasons.push({ year: Y, champD: champ ? champ.did : null, champDn: champ ? champ.name : '', champT: champT.tid, drvTable: st.drivers.slice(0, 10).map(r => [r.did, r.name, r.tid, r.pts, r.w, r.p]), teamTable: st.teams.map(t => [t.tid, t.pts]),
    results: M.res.map(r => ({ r: r.r, trk: r.trk, win: r.win, wn: nm(r.win), pole: r.pole, fl: r.fl })), me: { pos: mySt.pos, pts: mySt.pts, budget: Math.round(M.teams[M.me].cash) } });
  if (H.seasons.length > 30) H.seasons.shift();
  if (champ && M.drivers[champ.did] && M.drivers[champ.did].team === M.me) M.stats.titles++;
  mgrNote('race', Y + ': ' + champ.name + ' wird Weltmeister, ' + champT.name + ' gewinnt die Konstrukteurswertung.', Y + ': ' + champ.name + ' is world champion, ' + champT.name + ' take the constructors\' title.', champT.tid, 2);
  // Rep / Fans / Sponsoren-Zufriedenheit
  st.teams.forEach(t => { const T = M.teams[t.tid]; T.rep = mgrCl(T.rep * 0.78 + 0.22 * (100 - (t.pos - 1) * 8.5) + (t.pos === 1 ? 4 : 0), 3, 99); T.fansT = mgrCl(T.fansT + (6 - t.pos) * 0.9 + mgrRn(), 2, 99); T.sponsors.forEach(s => { s.sat = mgrCl(s.sat + (mgrExpPos(t.tid) - t.pos) * 2, 0, 100); }); });
  mgrBoardSeason(st);
  // Fahrer: Entwicklung, Rücktritte, Verträge
  Object.values(M.teams).forEach(T => { if (T.id !== M.me) mgrAIOffseason(T); });
  Object.values(M.drivers).forEach(d => { mgrProgress(d, M); });
  Object.values(M.drivers).forEach(d => { const o = mgrOvr(d), p = d.age >= 42 ? 1 : d.age >= 35 ? (d.age - 34) * 0.17 + (o < 48 ? 0.15 : 0) + (d.team ? 0 : 0.2) : 0; if (p && mgrR() < p) mgrRetire(d); else if (!d.team && d.role === 'free' && !d.tal && ((d.age > 30 && o < 40) || d.age > 38)) { delete M.drivers[d.id]; } });
  mgrJuniorSeries(); Object.values(M.drivers).forEach(d => { if (d.tal && !d.team && d.age > 20) delete M.drivers[d.id]; });
  const free = mgrFreeAgents().filter(d => !d.tal); if (free.length > 40) free.slice(40).forEach(d => { delete M.drivers[d.id]; });
  // Personal altert
  Object.values(M.staff).forEach(s => { s.age++; s.skill = mgrCl(s.skill + mgrRI(-2, 3) + (s.age < 40 ? 1 : 0), 10, 98); s.exp = mgrCl(s.exp + 3, 0, 100); s.salary = Math.max(s.salary * 0.98, mgrWantStaff(s) * (s.team ? 0.9 : 1)); if (s.age > 62 && mgrR() < 0.35) { const T = s.team && M.teams[s.team]; if (T) { if (Array.isArray(T.staff[s.role])) T.staff[s.role] = T.staff[s.role].filter(x => x !== s.id); else if (T.staff[s.role] === s.id) T.staff[s.role] = null; } delete M.staff[s.id]; } else if (!s.team && mgrR() < 0.15) delete M.staff[s.id]; });
  mgrGenTalents(); mgrFillMarket(); mgrMkVotes();
  Object.values(M.teams).forEach(T => { T.sponsors = T.sponsors.filter(s => { if (s.until > Y) return true; if (T.id === M.me) mgrNote('sponsor', 'Sponsorenvertrag mit ' + s.name + ' ausgelaufen.', 'Sponsor contract with ' + s.name + ' expired.', T.id); return false; }); });
  M.phase = 'offseason'; M.weekend = { round: M.round, stage: 'review', brief: {}, setupQ: 0, orders: null, radioLog: [] }; mgrSave();
  return { ok: true, year: Y, champ: { did: champ.did, name: champ.name, tid: champ.tid }, champT: champT.tid, myPos: mySt.pos, rows: st };
}
function mgrBoardSeason(st) {
  const M = mgr(), B = M.board; if (B.fired) return; const T = M.teams[M.me], pos = st.teams.find(t => t.tid === M.me).pos;
  B.goals.forEach(g => { if (g.kind === 'pos') g.done = pos <= g.target; else if (g.kind === 'cash') g.done = T.cash >= 0; g.failed = !g.done; });
  const ok = B.goals.filter(g => g.done).length, bad = B.goals.length - ok; B.trust = mgrCl(B.trust + ok * 6 - bad * 7 + (pos <= B.exp.pos ? 3 : -4), 0, 100);
  if (B.trust < 25) { B.warn++; mgrNote('board', 'Vorstand: Verwarnung (' + B.warn + ').', 'Board: warning (' + B.warn + ').', M.me, 2); } else if (B.trust > 55) B.warn = Math.max(0, B.warn - 1);
  if (B.warn >= 3 || B.trust <= 4) { B.fired = true; B.reason = 'trust'; mgrNote('board', 'Der Vorstand entlässt dich.', 'The board dismisses you.', M.me, 2); }
  mgrNote('board', 'Vorstand: ' + ok + ' von ' + B.goals.length + ' Zielen erreicht.', 'Board: ' + ok + ' of ' + B.goals.length + ' goals reached.', M.me);
}
function mgrNextSeason() {
  const M = mgr(); if (!M) return mgrFail('no state'); if (M.phase !== 'offseason') { if (M.round >= mgrN()) { const r = mgrEndSeason(); if (!r.ok) return r; } else return mgrFail(mgrMZ('Die Saison läuft noch.', 'The season is still running.')); }
  const Y = M.season; mgrResolveVotes();
  const me = M.teams[M.me]; me.drivers.concat([me.reserve]).concat(me.academy).forEach(id => { const d = id && M.drivers[id]; if (d && d.contract && d.contract.until <= Y) { mgrRelease(me, d); mgrNote('driver', d.first + ' ' + d.last + ' verlässt dein Team (Vertrag ausgelaufen).', d.first + ' ' + d.last + ' leaves your team (contract expired).', M.me, 1); } });
  [me.staff.prin, me.staff.tech, me.staff.chief].concat(me.staff.eng, me.staff.mech, me.staff.aero).forEach(id => { const s = id && M.staff[id]; if (s && s.until <= Y) { if (Array.isArray(me.staff[s.role])) me.staff[s.role] = me.staff[s.role].filter(x => x !== id); else me.staff[s.role] = null; s.team = null; mgrNote('team', s.name + ' (' + mgrRoleName(s.role) + ') verlässt dein Team.', s.name + ' (' + mgrRoleName(s.role) + ') leaves your team.', M.me, 1); } });
  Object.values(M.teams).sort((a, b) => b.rep - a.rep).forEach(T => { if (T.id !== M.me) { mgrAIFill(T); } });
  Object.values(M.teams).forEach(T => mgrEnsureLineup(T));
  Object.values(M.teams).forEach(T => { if (T.id !== M.me) mgrAIStaffFill(T); });
  // neue Saison
  M.season = Y + 1; M.round = 0; M.phase = 'season'; M.res = []; M.pend = 0; M.rules.year = M.season;
  const decay = { aero: 0.14 + M.rules.aero.reset * 0.1, engine: 0.10 + M.rules.engine.reset * 0.1, chassis: 0.09, susp: 0.09, tyres: 0.11 };
  Object.values(M.teams).forEach(T => {
    MGR_AREAS.forEach(a => { T.car[a] = mgrCl(T.car[a] - decay[a] * (T.car[a] - 52) + mgrRn() * 2.2, 5, 98); }); T.tree = {}; T.parts = []; T.partNew = []; T.prio = []; T.lastPos = T.season.pos; T.eff = mgrCl(0.6 * (T.eff || 1) + 0.4 * (1 + mgrRn() * 0.22), 0.65, 1.4); T.season = { pts: 0, w: 0, p: 0, pos: 0 }; T.ledger = mgrNewLedger(); T.conflict = null; T.conf = 0;
    if (T.fansT > 80) T.fansT -= 0.5; if (T.id !== M.me) T.cash = Math.max(T.cash, -M.rules.cap * 0.1 * 0 + T.cash);
  });
  M.rules.engine.reset = 0; M.rules.aero.reset = 0; M.econ = mgrR() < 0.14 ? 0.78 : 1; if (M.econ < 1) mgrNote('fin', 'Wirtschaftskrise: Sponsoren kürzen ihre Budgets.', 'Economic downturn: sponsors cut their budgets.', null, 2);
  Object.values(M.teams).forEach(T => { if (mgrR() < 0.07 && T.sponsors.length) { const s = T.sponsors.sort((a, b) => b.perRace - a.perRace)[0]; T.sponsors = T.sponsors.filter(x => x !== s); mgrNote('sponsor', s.name + ' zieht sich als Hauptsponsor von ' + T.short + ' zurück.', s.name + ' withdraws as main sponsor of ' + T.short + '.', T.id, T.id === M.me ? 2 : 1); } });
  Object.values(M.drivers).forEach(d => { d.stats = { pts: 0, w: 0, p: 0, pl: 0, r: 0, dnf: 0, fl: 0 }; d.form = []; d.trained = null; if (mgrR() < 0.06) d.rival = null; });
  M.sprint = mgrSprintRounds(M.calendar.length, M.sprintN == null ? 6 : M.sprintN);
  M.board.exp = { pos: mgrExpPos(M.me), budget: M.rules.cap }; if (!M.board.fired) M.board.goals = mgrMkGoals(); M.market.sponsors = [];
  mgrNote('race', 'Die Saison ' + M.season + ' beginnt.', 'The ' + M.season + ' season begins.', null, 2); mgrNewWeekend(); mgrApplyToSim(); mgrSave(); return { ok: true, season: M.season };
}
function mgrSimSeasonRest() {
  const M = mgr(); if (!M) return mgrFail('no state'); const was = MGRX.nosave; MGRX.nosave = 1; let n = 0; try { while (M.phase === 'season' && M.round < mgrN()) { const r = mgrQuickSim(); if (!r.ok) break; n++; } } finally { MGRX.nosave = was; } mgrSave(); return { ok: true, races: n };
}
// ---- Öffentlichkeit, Interviews, Streit --------------------------------------------------------------------------------------------------------------
const MGR_QUOTES = {
  hot: [['„Ich fahre immer am Limit – wer das nicht mag, soll woanders zuschauen.“', '"I always drive on the limit – if you don\'t like that, look elsewhere."'], ['„Der Teamkollege? Soll schneller werden.“', '"My team-mate? He should get faster."']],
  calm: [['„Wir arbeiten Schritt für Schritt. Das Auto wird kommen.“', '"We take it step by step. The car will come."'], ['„Ich bin zufrieden mit dem Team.“', '"I am happy with the team."']],
  leader: [['„Ich will, dass das ganze Team an einem Strang zieht.“', '"I want the whole team pulling in one direction."'], ['„Titel sind das Ziel, nichts anderes.“', '"Titles are the goal, nothing else."']],
  team: [['„Gemeinsam sind wir stärker – das Team hat Fortschritte gemacht.“', '"Together we are stronger – the team has made progress."']],
  diva: [['„Ein Fahrer meiner Klasse verdient das beste Auto.“', '"A driver of my class deserves the best car."'], ['„Wenn nicht bald etwas passiert, überlege ich mir meine Optionen.“', '"If nothing happens soon, I will consider my options."']],
  rookie: [['„Ich lerne jeden Tag dazu – es ist ein Traum.“', '"I learn every day – it is a dream."']],
};
function mgrDriverPublic(did, kind) {
  const M = mgr(), d = M.drivers[did]; if (!d) return mgrFail(mgrMZ('Fahrer nicht gefunden', 'Driver not found'));
  if (kind === 'praise' || kind === 'neutral' || kind === 'critic') return mgrInterview(did, kind);
  const q = mgrPick(MGR_QUOTES[d.pers.kind] || MGR_QUOTES.team), form = d.form.length ? mgrAvg(d.form.filter(x => x), x => x) : 0;
  return { ok: true, did, quote: mgrMZ(q[0], q[1]), mood: d.morale < 35 ? 'angry' : d.morale < 55 ? 'neutral' : 'happy', form: d.form, popularity: Math.round(mgrCl(30 + mgrOvr(d) * 0.5 + d.stats.w * 3 + (d.pers.kind === 'diva' ? 6 : 0), 0, 100)) };
}
function mgrInterview(did, kind) {
  const M = mgr(), T = mgrTeam(), d = M.drivers[did]; if (!d || d.team !== T.id) return mgrFail(mgrMZ('Fahrer gehört nicht zu deinem Team', 'Driver is not in your team')); if (!['praise', 'neutral', 'critic'].includes(kind)) return mgrFail('kind');
  const key = M.round + '.' + M.season + '.' + did; if (d.intv === key) return mgrFail(mgrMZ('Heute schon ein Interview gegeben', 'Interview already given today')); d.intv = key;
  const sens = d.pers.kind === 'diva' ? 1.5 : d.pers.kind === 'hot' ? 1.2 : d.pers.kind === 'calm' ? 0.6 : 1; let dm = 0, fans = 0, spons = 0, msg = '';
  if (kind === 'praise') { dm = 5 * sens; fans = 0.4; msg = mgrMZ(d.last + ' freut sich über das öffentliche Lob.', d.last + ' is pleased by the public praise.'); const mate = T.drivers.map(i => M.drivers[i]).find(x => x && x !== d); if (mate && mate.pers.ego > 60 && d.form.length && mgrAvg(d.form.filter(x => x), x => x) < 6) mate.morale = mgrCl(mate.morale - 2, 0, 100); }
  else if (kind === 'critic') { dm = -7 * sens; fans = -0.2; spons = -2; msg = mgrMZ('Öffentliche Kritik trifft ' + d.last + ' hart.', 'Public criticism hits ' + d.last + ' hard.'); if (d.pers.kind === 'calm') dm += 3; if (mgrAvg(d.form.filter(x => x), x => x) > 10) dm += 3; }
  else { dm = 1; fans = 0.1; msg = mgrMZ(d.last + ' gibt ein sachliches Interview.', d.last + ' gives a measured interview.'); }
  d.morale = mgrCl(d.morale + dm, 0, 100); T.fansT = mgrCl(T.fansT + fans, 0, 100); T.sponsors.forEach(s => { s.sat = mgrCl(s.sat + spons, 0, 100); }); mgrSave();
  return { ok: true, msg, morale: Math.round(d.morale), delta: Math.round(dm * 10) / 10, fans, quote: mgrDriverPublic(did, 'quote').quote };
}
function mgrDispute(a, b) {
  const M = mgr(), T = mgrTeam(), A = M.drivers[a], B = M.drivers[b]; if (!A || !B || A.team !== T.id || B.team !== T.id) return mgrFail(mgrMZ('Beide Fahrer müssen im eigenen Team sein', 'Both drivers must be in your team'));
  const sb = mgrStaffBonus(T.id), p = mgrCl(0.55 + sb.mgmt * 0.8 - (A.pers.ego + B.pers.ego - 100) / 400, 0.15, 0.92), ok = mgrR() < p;
  if (ok) { A.morale = mgrCl(A.morale + 6, 0, 100); B.morale = mgrCl(B.morale + 6, 0, 100); T.conflict = null; T.conf = 0; } else { A.morale = mgrCl(A.morale - 3, 0, 100); B.morale = mgrCl(B.morale - 3, 0, 100); }
  mgrSave(); return { ok: true, resolved: ok, msg: ok ? mgrMZ('Der Streit ist beigelegt.', 'The dispute is settled.') : mgrMZ('Das Gespräch hat die Lage nicht verbessert.', 'The talk did not improve things.') };
}
// ---- Historie / Rekorde ------------------------------------------------------------------------------------------------------------------------
const mgrHistory = () => mgr().hist;
const mgrDriverCareer = did => { const M = mgr(), h = M.hist.drv[did], d = M.drivers[did]; if (!h && !d) return null; const cur = d ? { y: M.season, tid: d.team, pts: d.stats.pts, pos: null, w: d.stats.w, p: d.stats.p, cur: 1 } : null; return Object.assign({}, h || { career: [], wins: 0, pods: 0, poles: 0, titles: 0, races: 0, name: d.first + ' ' + d.last }, { current: cur }); };
function mgrRecords() {
  const M = mgr(), H = M.hist, all = Object.values(H.drv), top = (k, f) => { const x = all.slice().sort((a, b) => (f ? f(b) : b[k]) - (f ? f(a) : a[k]))[0]; return x ? { did: x.id, name: x.name, n: f ? f(x) : x[k] } : null; };
  let bestSeason = null; all.forEach(h => h.career.forEach(c => { if (!bestSeason || c.pts > bestSeason.pts) bestSeason = { did: h.id, name: h.name, y: c.y, pts: c.pts }; }));
  const tt = Object.keys(H.teamsHist).map(t => ({ tid: t, name: (M.teams[t] || {}).name || t, titles: H.teamsHist[t].titles, wins: H.teamsHist[t].wins })).sort((a, b) => b.titles - a.titles || b.wins - a.wins);
  return { wins: top('wins'), titles: top('titles'), poles: top('poles'), pods: top('pods'), races: top('races'), points: top('pts'), bestSeason, teams: tt, champs: H.seasons.map(s => ({ year: s.year, d: s.champDn, t: s.champT })) };
}
// ---- Neues Spiel / Betreten / Verlassen ------------------------------------------------------------------------------------------------------
function mgrTakeSnap() {
  if (MGRX.snap) return; const cl = o => JSON.parse(JSON.stringify(o));
  MGRX.snap = { teams: cl(TEAMS), persona: cl(PERSONA), drvOrig: typeof DRV_ORIG !== 'undefined' ? cl(DRV_ORIG) : null, sel: { teamIdx: state.teamIdx, drvIdx: state.drvIdx } };
}
function mgrEnter() { if (!mgr()) return mgrFail('no career'); mgrTakeSnap(); MGRX.on = true; mgrApplyToSim(); return { ok: true }; }
function mgrExit() {
  const S = MGRX.snap; MGRX.on = false; if (!S) return { ok: true };
  TEAMS.forEach((tm, i) => { const s = S.teams[i]; Object.keys(tm).forEach(k => { if (!(k in s)) delete tm[k]; }); Object.keys(s).forEach(k => { if (k === 'drivers') return; tm[k] = s[k]; });
    tm.drivers.forEach((o, di) => { const sd = s.drivers[di]; Object.keys(o).forEach(k => delete o[k]); Object.assign(o, JSON.parse(JSON.stringify(sd))); }); });
  Object.keys(PERSONA).forEach(k => { if (!(k in S.persona)) delete PERSONA[k]; }); Object.keys(S.persona).forEach(k => { PERSONA[k] = JSON.parse(JSON.stringify(S.persona[k])); });
  if (S.drvOrig && typeof DRV_ORIG !== 'undefined') { Object.keys(DRV_ORIG).forEach(k => { if (!(k in S.drvOrig)) delete DRV_ORIG[k]; }); Object.keys(S.drvOrig).forEach(k => { DRV_ORIG[k] = JSON.parse(JSON.stringify(S.drvOrig[k])); }); }
  state.teamIdx = S.sel.teamIdx; state.drvIdx = S.sel.drvIdx; MGRX.snap = null; MGRX.slotMap = null; return { ok: true };
}
function mgrReset() { try { store.set('mgr', 'null'); } catch (e) { /* */ } MGRX.M = null; mgrExit(); return { ok: true }; }
function mgrMyTeamIdx() { const M = mgr(); const T = M && M.teams[M.me]; return T ? T.ix : -1; }
function mgrPersona(d, base) {
  const K = { hot: { agg: 0.85, defP: 0.7, style: 'late', tag: 'aggr' }, calm: { agg: 0.4, defP: 0.5, style: 'patient', tag: 'cau' }, leader: { agg: 0.62, defP: 0.8, style: 'late', tag: 'pace' }, team: { agg: 0.5, defP: 0.55, style: 'patient', tag: 'bal' }, diva: { agg: 0.8, defP: 0.6, style: 'dive', tag: 'aggr' }, rookie: { agg: 0.65, defP: 0.45, style: 'dive', tag: 'bal' } }[d.pers.kind] || {};
  const b = base || K, m = d.morale, errF = m < 35 ? 1.3 : m > 70 ? 0.95 : 1;
  return { tag: b.tag || K.tag, agg: b.agg != null ? b.agg : K.agg, defP: b.defP != null ? b.defP : K.defP, style: b.style || K.style, err: Math.max(0.35, (1.6 - d.attr.cons / 100) * errF), pace: Math.round(((d.attr.iq - 50) / 100 * 0.8 + (m - 60) / 100 * 0.4) * 100) / 100 };
}
function mgrApplyToSim(ti) {
  const M = mgr(); if (!M || !MGRX.snap) return; const W = M.weekend && M.weekend.round === M.round ? M.weekend : null; if (ti == null && W && W.ti != null) ti = W.ti; MGRX.slotMap = {};
  TEAMS.forEach((tm, tix) => {
    const T = M.teams[tm.id]; if (!T) return; T.ix = tix; Object.assign(tm, { name: T.name, short: T.short, color: T.color, accent: T.accent, ui: T.ui || T.color }); mgrEnsureLineup(T);
    tm.pace = mgrRatings(T.id, ti, T.id === M.me && W ? W.setupQ : null).pace;
    T.drivers.forEach((did, di) => { const d = M.drivers[did], o = tm.drivers[di]; o.id = tix * 2 + di; o.slot = o.id; o.num = d.num; o.first = d.first; o.last = d.last; o.tla = d.tla; o.nat = d.nat; o.skill = mgrDrvEff(d); delete o.champion; MGRX.slotMap[o.id] = did;
      if (typeof DRV_ORIG !== 'undefined') DRV_ORIG[tix + ':' + di] = { first: d.first, last: d.last, tla: d.tla, num: d.num, nat: d.nat }; const bp = MGRX.snap.persona[d.tla]; PERSONA[d.tla] = mgrPersona(d, bp); });
  });
  const mt = M.teams[M.me]; state.teamIdx = mt.ix; state.drvIdx = mgrCl(M.cfg && M.cfg.drv || 0, 0, 1);
}
function mgrNew(o) {
  o = o || {}; mgrTakeSnap(); const diff = mgrCl(o.diff || 2, 1, 3), seed = (o.seed || (Date.now() & 0xffffff)) | 0;
  const M = MGRX.M = { v: 1, name: o.name || mgrMZ('Karriere', 'Career'), season: 2026, round: 0, calendar: [], sprint: [], sprintN: 6, phase: 'season', me: null, founded: false, diff, rs: seed, nid: 1, teams: {}, drivers: {}, staff: {}, market: { sponsors: [], drivers: [], staff: [], sk: '' },
    board: { trust: 60, exp: { pos: 0, budget: 140e6 }, goals: [], warn: 0, fired: false, investors: [], crisis: null }, rules: { year: 2026, cap: 140e6, engine: { gen: 1, reset: 0 }, aero: { gen: 1, reset: 0 }, votes: [], log: [] }, fans: 0, news: [], weekend: null,
    hist: { seasons: [], drv: {}, teamsHist: {}, records: {} }, stats: { races: 0, wins: 0, pods: 0, poles: 0, titles: 0, spent: 0, earned: 0 }, res: [], last: null, cfg: { laps: 5, drv: 0 }, ver: 'mgr1', pend: 0 };
  mgrInitWorld(); mgrNewCalendar();
  if (o.mode === 'found') {
    const rid = o.replaceId != null ? (typeof o.replaceId === 'number' ? TEAMS[o.replaceId].id : o.replaceId) : TEAMS[TEAMS.length - 1].id, old = M.teams[rid]; if (!old) return mgrFail('replaceId');
    [old.drivers[0], old.drivers[1], old.reserve].concat(old.academy).forEach(id => { const d = id && M.drivers[id]; if (d) { d.team = null; d.role = 'free'; d.contract = null; } });
    mgrStaffAll(old).forEach(s => { s.team = null; }); const cs = 1, col = o.color || '#27f4d2', acc = o.accent || '#ffffff';
    const T = mgrMkTeam({ id: rid, name: (o.name || 'New Team').slice(0, 28), short: (o.short || o.name || 'NEW').slice(0, 14), color: col, accent: acc, ui: col, logo: o.logo, R0: 38, cash: Math.round(cs * (0.16 + 0.04 * (3 - diff)) * 140e6) });
    T.ix = old.ix; T.rep = 12; T.fansT = 8; T.fac = { hq: 1, wind: 1, sim: 1, rnd: 1, prod: 1, qual: 1 }; T.merch.lvl = 0; M.teams[rid] = T; mgrStaffTeam(T, 38); M.me = rid; M.founded = true; M.foundId = rid;
    for (let i = 0; i < 2; i++) { const d = mgrMkDriver({ ovr: mgrRI(34, 48), age: mgrRI(19, 24), pot: mgrRI(55, 70) }); d.morale = 75; mgrSeatDriver(T, d, i, 2); d.contract.salary = Math.round(d.wants.salary * 0.8 / 1e4) * 1e4; }
    const of = mgrMkOffer(T, 1); mgrAddSponsor(T, of, true); T.sponsors.forEach(s => { s.sat = 75; });
  } else { const tid = typeof o.teamId === 'number' ? TEAMS[o.teamId].id : (o.teamId || TEAMS[0].id); if (!M.teams[tid]) return mgrFail('teamId'); M.me = tid; const T = M.teams[tid]; T.cash = Math.round(T.cash * [1.35, 1, 0.8][diff - 1]); }
  Object.values(M.teams).forEach(T => { T.ledger = mgrNewLedger(); }); M.board.exp = { pos: mgrExpPos(M.me), budget: M.rules.cap }; M.board.goals = mgrMkGoals(); M.board.trust = [68, 60, 52][diff - 1];
  mgrNote('board', 'Willkommen bei ' + M.teams[M.me].name + '! Der Vorstand erwartet Platz ' + M.board.exp.pos + ' in der Konstrukteurswertung.', 'Welcome to ' + M.teams[M.me].name + '! The board expects P' + M.board.exp.pos + ' in the constructors\' standings.', M.me, 2);
  M.fans = Math.round(mgrAvg(Object.values(M.teams), T => T.fansT)); mgrMkVotes(); M.rules.votes.forEach(v => { v.hold = 1; }); M.rules.votes = []; mgrNewWeekend(); MGRX.on = true; mgrApplyToSim(); mgrSave(); return { ok: true, me: M.me };
}
const mgrStaffAll = T => { const M = mgr(), a = [T.staff.prin, T.staff.tech, T.staff.chief].concat(T.staff.eng, T.staff.mech, T.staff.aero).map(i => M.staff[i]).filter(Boolean); return a; };
// ---- Speicher / Slots -----------------------------------------------------------------------------------------------------------------------------
function mgrZip(s) {
  s = unescape(encodeURIComponent(s)); const MAXC = 55000; let d = new Map(), n = 256, w = '', out = [];
  for (let i = 0; i < s.length; i++) { const c = s.charAt(i), wc = w + c; if (d.has(wc) || wc.length === 1) w = wc; else { out.push(w.length === 1 ? w.charCodeAt(0) : d.get(w)); if (n < MAXC) d.set(wc, n++); else { d = new Map(); n = 256; } w = c; } }
  if (w) out.push(w.length === 1 ? w.charCodeAt(0) : d.get(w)); let r = ''; for (let i = 0; i < out.length; i += 4096) r += String.fromCharCode.apply(null, out.slice(i, i + 4096)); return r;
}
function mgrUnzip(z) {
  const MAXC = 55000; let d = [], n = 256, out = [], w = ''; const dict = new Map();
  const get = k => k < 256 ? String.fromCharCode(k) : dict.get(k);
  for (let i = 0; i < z.length; i++) { const k = z.charCodeAt(i); let e; if (i === 0) { w = get(k); out.push(w); continue; } e = k < 256 || dict.has(k) ? get(k) : w + w.charAt(0); out.push(e); if (n < MAXC) dict.set(n++, w + e.charAt(0)); else { dict.clear(); n = 256; } w = e; }
  return decodeURIComponent(escape(out.join('')));
}
function mgrSlots() { try { return JSON.parse(store.get('mgr.slots', '[]')).map(s => ({ id: s.id, name: s.name, t: s.t, desc: s.desc })); } catch (e) { return []; } }
function mgrSaveSlot(name) {
  const M = mgr(); if (!M) return mgrFail(mgrMZ('Keine Karriere', 'No career')); let l = []; try { l = JSON.parse(store.get('mgr.slots', '[]')); } catch (e) { l = []; }
  const T = M.teams[M.me], z = mgrZip(JSON.stringify(M)), s = { id: Date.now() + '' + mgrRI(10, 99), name: (name || M.name || 'Slot').slice(0, 30), t: Date.now(), desc: T.short + ' · ' + M.season + ' ' + mgrMZ('R', 'R') + M.round + ' · ' + mgrMoney(T.cash), z };
  l.push(s); if (l.length > 6) l.shift(); try { store.set('mgr.slots', JSON.stringify(l)); if (store.get('mgr.slots', '') === '') throw 0; } catch (e) { return mgrFail(mgrMZ('Speicher voll', 'Storage full')); } return { ok: true, id: s.id, size: z.length };
}
function mgrLoad(slot) {
  let l = []; try { l = JSON.parse(store.get('mgr.slots', '[]')); } catch (e) { l = []; } const s = l.find(x => x.id === (slot && slot.id != null ? slot.id : slot)); if (!s) return mgrFail(mgrMZ('Slot nicht gefunden', 'Slot not found'));
  try { const M = JSON.parse(mgrUnzip(s.z)); MGRX.M = M; mgrTakeSnap(); MGRX.on = true; mgrApplyToSim(); mgrSave(); return { ok: true }; } catch (e) { return mgrFail(mgrMZ('Slot beschädigt', 'Slot corrupted')); }
}
function mgrDelSlot(id) { let l = []; try { l = JSON.parse(store.get('mgr.slots', '[]')); } catch (e) { l = []; } l = l.filter(x => x.id !== id); store.set('mgr.slots', JSON.stringify(l)); return { ok: true }; }
const mgrExport = () => mgrZip(JSON.stringify(mgr()));
function mgrImport(str) { try { const M = JSON.parse(mgrUnzip(str)); if (!M || !M.teams) throw 0; MGRX.M = M; mgrTakeSnap(); MGRX.on = true; mgrApplyToSim(); mgrSave(); return { ok: true }; } catch (e) { return mgrFail(mgrMZ('Ungültige Daten', 'Invalid data')); } }
const mgrSetPlayerDriver = i => { const M = mgr(); M.cfg.drv = mgrCl(i | 0, 0, 1); mgrApplyToSim(); mgrSave(); return { ok: true }; };
function mgrTeamInfo(tid) {   // Start-Assistent: Stärke/Budget/Ziel eines Teams (auch ohne laufende Karriere)
  const M = mgr(), base = (MGRX.snap && MGRX.snap.teams) || TEAMS, i = base.findIndex(t => t.id === tid); if (i < 0) return null; const t = base[i];
  const R0 = mgrCl(45 + (t.pace - 0.85) / 0.003, 25, 95), rank = base.filter(x => x.pace > t.pace).length + 1;
  return { id: tid, strength: Math.round(mgrCl((R0 - 30) / 60 * 100, 0, 100)), rating: Math.round(R0), rank, budget: Math.round((30e6 + R0 * 0.55e6) / 1e6) * 1e6, cap: 140e6,
    goal: mgrMZ(rank <= 2 ? 'Weltmeisterschaft' : rank <= 4 ? 'Podium in der WM' : rank <= 7 ? 'Top 6' : 'Top 10 / Punkte', rank <= 2 ? 'World championship' : rank <= 4 ? 'Championship podium' : rank <= 7 ? 'Top 6' : 'Top 10 / points'), drivers: t.drivers.map(d => ({ tla: d.tla, name: d.first + ' ' + d.last, skill: Math.round(d.skill * 100) })) };
}
