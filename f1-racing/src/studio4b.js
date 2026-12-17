// ---- Owner Studio 4 (Teil 2): MOD MANAGER – echtes lokales Mod-System ------------------------------------------------------------
//  Mods: { id, type, name, author, ver, on, prio, created, data }.  Typen: driver, team, car, track, logo, helmet, sound, menu, lang.
//  Anwendung: Original → Admin-Overrides → aktive Mods nach Priorität (höchste zuletzt, gewinnt). Deaktivieren stellt das Original her.
const S4O = { drv: {}, team: {}, trk: {}, tl: [], ok: false };
const S4TY = {
  driver: { ic: 'user', de: 'Fahrer-Mod', en: 'Driver mod' }, team: { ic: 'flag', de: 'Team-Mod', en: 'Team mod' }, car: { ic: 'car', de: 'Fahrzeug-Mod', en: 'Vehicle mod' }, track: { ic: 'map', de: 'Strecken-Mod', en: 'Track mod' },
  logo: { ic: 'image', de: 'Logo-Mod', en: 'Logo mod' }, helmet: { ic: 'helmet', de: 'Helm-Mod', en: 'Helmet mod' }, sound: { ic: 'music', de: 'Sound-Mod', en: 'Sound mod' }, menu: { ic: 'menu', de: 'Menü-Mod', en: 'Menu mod' }, lang: { ic: 'globe', de: 'Sprach-Mod', en: 'Language mod' }
};
const S4SND = ['tick', 'confirm', 'whoosh', 'beep'];
const S4POS = [['tl', 'oben links', 'top left'], ['tr', 'oben rechts', 'top right'], ['bl', 'unten links', 'bottom left'], ['br', 'unten rechts', 'bottom right']];
const s4Pats = () => (typeof H_PATS !== 'undefined' && Array.isArray(H_PATS) ? H_PATS.map(p => (typeof p === 'string' ? p : p[0] || p.id)) : ['none', 'stripe']);
// Felder je Typ: [id, art, deutsch, englisch, liste]
const S4FLD = {
  driver: [['target', 'sel', 'Fahrer', 'Driver', 'drv'], ['first', 'txt', 'Vorname', 'First name'], ['last', 'txt', 'Nachname', 'Last name'], ['tla', 'txt', 'TLA (3 Buchstaben)', 'TLA (3 letters)'], ['num', 'num', 'Startnummer (1–99)', 'Number (1–99)'], ['nat', 'txt', 'Nationalität (3 Buchstaben)', 'Nationality (3 letters)'], ['skill', 'num', 'Stärke (0.5–1.0)', 'Skill (0.5–1.0)']],
  team: [['target', 'sel', 'Team', 'Team', 'team'], ['name', 'txt', 'Teamname', 'Team name'], ['short', 'txt', 'Kurzname', 'Short name']],
  car: [['target', 'sel', 'Team / Fahrzeug', 'Team / vehicle', 'team'], ['car', 'txt', 'Fahrzeugname', 'Vehicle name'], ['color', 'col', 'Lackfarbe', 'Paint colour'], ['accent', 'col', 'Akzentfarbe', 'Accent colour'], ['pace', 'num', 'Leistung (0.5–1.0)', 'Performance (0.5–1.0)']],
  track: [['target', 'sel', 'Strecke', 'Track', 'trk'], ['circuit', 'txt', 'Streckenname', 'Circuit name'], ['country', 'txt', 'Land', 'Country'], ['city', 'txt', 'Ort', 'City'], ['turns', 'num', 'Kurvenanzahl', 'Number of turns']],
  helmet: [['base', 'col', 'Helmfarbe', 'Helmet colour'], ['acc', 'col', 'Akzentfarbe', 'Accent colour'], ['pat', 'sel', 'Muster', 'Pattern', 'pat'], ['num', 'txt', 'Helmnummer (1–2 Ziffern)', 'Helmet number (1–2 digits)']],
  logo: [['img', 'img', 'Logo-Bild (PNG/JPG/WebP)', 'Logo image (PNG/JPG/WebP)'], ['pos', 'sel', 'Position im Hauptmenü', 'Position in main menu', 'pos'], ['size', 'num', 'Größe in px (40–400)', 'Size in px (40–400)']],
  sound: [['target', 'sel', 'Ersetzt Ton', 'Replaces sound', 'snd'], ['aud', 'aud', 'Audiodatei (WAV/MP3/OGG, max 500 KB)', 'Audio file (WAV/MP3/OGG, max 500 KB)'], ['vol', 'num', 'Lautstärke (0–1)', 'Volume (0–1)']],
  menu: [['src', 'sel', 'Quelle (UI-Layout)', 'Source (UI layout)', 'lay']],
  lang: [['lang', 'sel', 'Sprache', 'Language', 'lng'], ['pairs', 'area', 'Texte (Schlüssel=Text, eine Zeile je Eintrag)', 'Texts (key=text, one line per entry)']]
};
const s4List = k => {
  if (k === 'drv') { const o = []; TEAMS.forEach(t => t.drivers.forEach(d => o.push([String(d.id), '#' + d.num + ' ' + d.first + ' ' + d.last + ' (' + (t.short || t.name) + ')']))); return o; }
  if (k === 'team') return TEAMS.map(t => [t.id, t.name]); if (k === 'trk') return TRACKS.map(t => [t.id, t.circuit]); if (k === 'pat') return s4Pats().map(p => [p, p]);
  if (k === 'pos') return S4POS.map(p => [p[0], s4x(p[1], p[2])]); if (k === 'snd') return S4SND.map(p => [p, p]);
  if (k === 'lay') return [['cur', s4x('Aktuelle UI-Anpassungen', 'Current UI customisations')]].concat(Object.keys(jget('u3.layouts', {})).map(n => ['L:' + n, n]));
  if (k === 'lng') return LANGS.map(l => [l.c, (l.n || l.name || l.c) + ' (' + l.c + ')']); return [];
};
const S4RK = ['tx', 'ty', 'w', 'h', 'bg', 'bgi', 'color', 'ff', 'fs', 'pad', 'bw', 'bc', 'br', 'op', 'an', 'txt', 'hide', 'name'];

// ---- Daten ----
const s4Mods = () => { const a = jget('s4.mods', []); return Array.isArray(a) ? a : []; };
function s4SaveMods(a) { try { jset('s4.mods', a); } catch (e) { toast(s4x('Speicher voll – Mod konnte nicht gespeichert werden (große Bilder/Sounds?)', 'Storage full – mod could not be saved (large images/sounds?)'), 'bad'); return false; } return true; }
const s4Cmp = (a, b) => ((a.prio || 0) - (b.prio || 0)) || ((a.created || 0) - (b.created || 0));

// ---- Prüfen & säubern (Import und Formular) ----
const s4hex = v => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v.trim())) ? v.trim().toLowerCase() : '';
const s4str = (v, n) => (typeof v === 'string' ? v.replace(/[<>`]/g, '').trim().slice(0, n) : '');
const s4num = (v, lo, hi) => { v = parseFloat(v); return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : null; };
const s4url = (v, kind, max) => (typeof v === 'string' && v.length <= max && new RegExp('^data:' + kind + '/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=]+$', 'i').test(v)) ? v : '';
function s4SelOk(sel) { if (typeof sel !== 'string' || sel.length > 160 || /[{};<>\\@]/.test(sel)) return false; try { document.querySelector(sel); return true; } catch (e) { return false; } }
function s4Clean(type, d) {
  d = d && typeof d === 'object' ? d : {}; const o = {}, T = (typeof TEAMS !== 'undefined');
  if (type === 'driver') {
    const ids = s4List('drv').map(x => x[0]); if (!ids.includes(String(d.target))) throw new Error(s4x('Fahrer nicht gefunden', 'Driver not found')); o.target = String(d.target);
    const f = s4str(d.first, 20), l = s4str(d.last, 20), t = s4str(d.tla, 3).toUpperCase().replace(/[^A-Z]/g, ''), n = s4str(d.nat, 3).toUpperCase().replace(/[^A-Z]/g, ''), nu = s4num(d.num, 1, 99), sk = s4num(d.skill, 0.5, 1);
    if (f) o.first = f; if (l) o.last = l; if (t.length === 3) o.tla = t; if (n.length === 3) o.nat = n; if (nu != null) o.num = Math.round(nu); if (sk != null) o.skill = +sk.toFixed(3);
  } else if (type === 'team' || type === 'car') {
    if (!TEAMS.some(t => t.id === d.target)) throw new Error(s4x('Team nicht gefunden', 'Team not found')); o.target = d.target;
    if (type === 'team') { const n = s4str(d.name, 30), s = s4str(d.short, 12); if (n) o.name = n; if (s) o.short = s; }
    else { const c = s4str(d.car, 30), co = s4hex(d.color), ac = s4hex(d.accent), pa = s4num(d.pace, 0.5, 1); if (c) o.car = c; if (co) o.color = co; if (ac) o.accent = ac; if (pa != null) o.pace = +pa.toFixed(3); }
  } else if (type === 'track') {
    if (!TRACKS.some(t => t.id === d.target)) throw new Error(s4x('Strecke nicht gefunden', 'Track not found')); o.target = d.target;
    const c = s4str(d.circuit, 40), co = s4str(d.country, 30), ci = s4str(d.city, 30), tu = s4num(d.turns, 1, 40); if (c) o.circuit = c; if (co) o.country = co; if (ci) o.city = ci; if (tu != null) o.turns = Math.round(tu);
  } else if (type === 'helmet') {
    const b = s4hex(d.base), a = s4hex(d.acc), p = s4Pats().includes(d.pat) ? d.pat : '', n = s4str(d.num, 2).replace(/[^0-9]/g, ''); if (b) o.base = b; if (a) o.acc = a; if (p) o.pat = p; if (n) o.num = n;
    if (!Object.keys(o).length) throw new Error(s4x('Mindestens eine Helm-Eigenschaft nötig', 'At least one helmet property needed'));
  } else if (type === 'logo') {
    o.img = s4url(d.img, 'image', 450000); if (!o.img) throw new Error(s4x('Logo-Bild fehlt oder ist ungültig/zu groß', 'Logo image missing, invalid or too large')); o.pos = S4POS.some(p => p[0] === d.pos) ? d.pos : 'tl'; o.size = Math.round(s4num(d.size, 40, 400) || 120);
  } else if (type === 'sound') {
    if (!S4SND.includes(d.target)) throw new Error(s4x('Unbekannter Ton', 'Unknown sound')); o.target = d.target; o.aud = s4url(d.aud, 'audio', 700000); if (!o.aud) throw new Error(s4x('Audiodatei fehlt oder ist ungültig/zu groß (max 500 KB)', 'Audio missing, invalid or too large (max 500 KB)')); o.vol = +(s4num(d.vol, 0, 1) == null ? 0.8 : s4num(d.vol, 0, 1)).toFixed(2);
  } else if (type === 'menu') {
    o.rules = {}; o.btns = []; const R = d.rules && typeof d.rules === 'object' ? d.rules : {};
    Object.keys(R).slice(0, 200).forEach(sel => { if (!s4SelOk(sel)) return; const r = R[sel] || {}, c = {};
      ['tx', 'ty', 'w', 'h', 'pad', 'bw', 'br', 'fs'].forEach(k => { const v = s4num(r[k], -4000, 4000); if (v != null && r[k] !== '' && r[k] != null) c[k] = v; });
      ['bg', 'color', 'bc'].forEach(k => { const v = s4hex(r[k]); if (v) c[k] = v; }); const bgi = s4url(r.bgi, 'image', 450000); if (bgi) c.bgi = bgi;
      if (typeof r.ff === 'string' && S4FONTS.some(f => f[0] === r.ff)) c.ff = r.ff; const op = s4num(r.op, 0, 1); if (op != null && r.op !== '' && r.op != null) c.op = op; if (typeof r.an === 'string' && /^[a-z0-9 .\-]{1,40}$/i.test(r.an)) c.an = r.an;
      if (r.hide) c.hide = 1; const tx = s4str(r.txt, 60); if (tx) c.txt = tx; if (Object.keys(c).length) o.rules[sel] = c; });
    (Array.isArray(d.btns) ? d.btns : []).slice(0, 10).forEach(x => { if (x && MODE_LIST.includes(x.mode)) o.btns.push({ id: s4str(String(x.id || u3id('b')), 12).replace(/[^\w]/g, '') || u3id('b'), txt: s4str(x.txt, 30) || 'Button', mode: x.mode }); });
    if (!Object.keys(o.rules).length && !o.btns.length) throw new Error(s4x('Das Layout enthält keine gültigen Anpassungen', 'The layout contains no valid customisations'));
  } else if (type === 'lang') {
    if (!LANGS.some(l => l.c === d.lang)) throw new Error(s4x('Unbekannte Sprache', 'Unknown language')); o.lang = d.lang; o.pairs = {}; const P = d.pairs && typeof d.pairs === 'object' ? d.pairs : {};
    Object.keys(P).slice(0, 300).forEach(k => { if (/^[\w.\-]{1,40}$/.test(k) && typeof P[k] === 'string') { const v = s4str(P[k], 200); if (v) o.pairs[k] = v; } });
    if (!Object.keys(o.pairs).length) throw new Error(s4x('Keine gültigen Texte (Format: schluessel=Text)', 'No valid texts (format: key=text)'));
  } else throw new Error('Typ?');
  if (['driver', 'team', 'car', 'track'].includes(type) && Object.keys(o).length < 2) throw new Error(s4x('Mindestens ein Feld ändern', 'Change at least one field'));
  return o;
}
function s4CleanMod(m) {
  if (!m || typeof m !== 'object' || !S4TY[m.type]) throw new Error(s4x('Unbekannter Mod-Typ', 'Unknown mod type'));
  return { id: u3id('m'), type: m.type, name: s4str(m.name, 50) || s4x('Unbenannt', 'Untitled'), author: s4str(m.author, 30), ver: s4str(m.ver, 12) || '1.0', on: false, prio: Math.round(s4num(m.prio, -99, 99) || 0), created: Date.now(), data: s4Clean(m.type, m.data) };
}
function s4Valid(m) { try { return !!(m && S4TY[m.type] && m.data && typeof m.id === 'string' && s4Clean(m.type, m.data)); } catch (e) { return false; } }

// ---- Konflikte ----
function s4Claims(m) {
  const d = m.data || {}, t = m.type;
  if (t === 'driver') return Object.keys(d).filter(k => k !== 'target').map(k => 'drv:' + d.target + ':' + k); if (t === 'team' || t === 'car') return Object.keys(d).filter(k => k !== 'target').map(k => 'team:' + d.target + ':' + k);
  if (t === 'track') return Object.keys(d).filter(k => k !== 'target').map(k => 'trk:' + d.target + ':' + k); if (t === 'logo') return ['logo:' + d.pos]; if (t === 'helmet') return Object.keys(d).map(k => 'helmet:' + k);
  if (t === 'sound') return ['sound:' + d.target]; if (t === 'menu') return Object.keys(d.rules || {}).map(k => 'menu:' + k); if (t === 'lang') return Object.keys(d.pairs || {}).map(k => 'lang:' + d.lang + ':' + k); return [];
}
function s4Conflicts() {
  const M = s4Mods().filter(m => m.on && m.data).sort(s4Cmp), C = {};
  M.forEach(m => s4Claims(m).forEach(c => { (C[c] = C[c] || []).push(m); }));
  return Object.keys(C).filter(c => C[c].length > 1).map(c => { const L = C[c], a = L[L.length - 1], z = L[L.length - 2]; return { claim: c, mods: L, winner: a, tie: (a.prio || 0) === (z.prio || 0) }; });
}
const s4Open = () => s4Conflicts().filter(c => c.tie);
function s4ClaimName(c) {
  const p = c.split(':'), k = p[0];
  if (k === 'drv') { const d = s4Drv(p[1]); return s4x('Fahrer ', 'Driver ') + (d ? d.last : p[1]) + ' · ' + p[2]; } if (k === 'team') { const t = TEAMS.find(x => x.id === p[1]); return 'Team ' + (t ? t.short || t.name : p[1]) + ' · ' + p[2]; }
  if (k === 'trk') { const t = TRACKS.find(x => x.id === p[1]); return s4x('Strecke ', 'Track ') + (t ? t.circuit : p[1]) + ' · ' + p[2]; } if (k === 'logo') return s4x('Logo-Position ', 'Logo position ') + p[1]; if (k === 'helmet') return s4x('Helm · ', 'Helmet · ') + p[1];
  if (k === 'sound') return s4x('Ton ', 'Sound ') + p[1]; if (k === 'menu') return s4x('Menü-Element ', 'Menu element ') + p.slice(1).join(':'); if (k === 'lang') return s4x('Text ', 'Text ') + p[1] + ':' + p[2]; return c;
}
const s4Drv = id => { for (const t of TEAMS) for (const d of t.drivers) if (String(d.id) === String(id)) return d; return null; };

// ---- Anwenden ----
function s4Snap() {
  if (S4O.ok) return; S4O.ok = true; const cp = (src, keys) => { const o = {}; keys.forEach(k => { if (k in src) o[k] = src[k]; }); return o; };
  TEAMS.forEach(t => { S4O.team[t.id] = cp(t, ['name', 'short', 'color', 'accent', 'pace', 'car']); t.drivers.forEach(d => { S4O.drv[d.id] = cp(d, ['first', 'last', 'tla', 'num', 'nat', 'skill']); }); });
  TRACKS.forEach(t => { S4O.trk[t.id] = cp(t, ['circuit', 'country', 'city', 'turns']); });
}
function s4Restore() { TEAMS.forEach(t => { if (S4O.team[t.id]) Object.assign(t, S4O.team[t.id]); t.drivers.forEach(d => { if (S4O.drv[d.id]) Object.assign(d, S4O.drv[d.id]); }); }); TRACKS.forEach(t => { if (S4O.trk[t.id]) Object.assign(t, S4O.trk[t.id]); }); }
function s4ApplyMods() {
  const ms = s4Mods().filter(m => m.on && s4Valid(m)).sort(s4Cmp); S4.act = ms; S4.snd = {};
  ms.forEach(m => {
    const d = m.data;
    if (m.type === 'driver') { const dr = s4Drv(d.target); if (dr) ['first', 'last', 'tla', 'nat'].forEach(k => { if (d[k]) dr[k] = d[k]; }), d.num && (dr.num = d.num), d.skill && (dr.skill = d.skill); }
    else if (m.type === 'team' || m.type === 'car') { const t = TEAMS.find(x => x.id === d.target); if (t) ['name', 'short', 'car', 'color', 'accent', 'pace'].forEach(k => { if (d[k] != null && d[k] !== '') t[k] = d[k]; }); }
    else if (m.type === 'track') { const t = TRACKS.find(x => x.id === d.target); if (t) ['circuit', 'country', 'city', 'turns'].forEach(k => { if (d[k] != null && d[k] !== '') t[k] = d[k]; }); }
    else if (m.type === 'sound') S4.snd[d.target] = d;
  });
  try { s4Tl(ms); } catch (e) { /* */ } try { s4Helm(ms); } catch (e) { /* */ } try { s4MenuCss(ms); } catch (e) { /* */ } try { s4Logo(ms); } catch (e) { /* */ }
}
function s4Apply() { S4.inApply = true; try { s4Snap(); s4Restore(); S4.base(); s4ApplyMods(); } finally { S4.inApply = false; } }
(function () { const base = admApplyAll; S4.base = base; admApplyAll = function () { s4Snap(); base(); if (!S4.inApply) s4ApplyMods(); }; })();
function s4Tl(ms) {
  S4O.tl.slice().reverse().forEach(x => { if (!I18N[x[0]]) return; if (x[2]) I18N[x[0]][x[1]] = x[3]; else delete I18N[x[0]][x[1]]; }); S4O.tl = [];
  ms.filter(m => m.type === 'lang').forEach(m => { const D = I18N[m.data.lang]; if (!D) return; Object.keys(m.data.pairs).forEach(k => { S4O.tl.push([m.data.lang, k, k in D, D[k]]); D[k] = m.data.pairs[k]; }); });
}
function s4Helm(ms) {
  const hm = ms.filter(m => m.type === 'helmet'); let o = jget('s4.origHelm', null); const h = eco().helm; if (!h) return;
  if (hm.length) { if (!o) { o = JSON.parse(JSON.stringify({ base: h.base, main: h.main, acc: h.acc, pat: h.pat, num: h.num, on: h.on })); jset('s4.origHelm', o); }
    hm.forEach(m => { const d = m.data; if (d.base) { h.base = d.base; h.main = d.base; } if (d.acc) h.acc = d.acc; if (d.pat) h.pat = d.pat; if (d.num) h.num = d.num; }); h.on = true; ecoSave(); }
  else if (o) { ['base', 'main', 'acc', 'pat', 'num', 'on'].forEach(k => { if (k in o) h[k] = o[k]; else delete h[k]; }); jset('s4.origHelm', null); ecoSave(); }
}
function s4MenuCss(ms) {
  let s = document.getElementById('s4menu'); if (!s) { s = document.createElement('style'); s.id = 's4menu'; const u = document.getElementById('u3rules'); if (u) u.parentNode.insertBefore(s, u); else document.head.appendChild(s); }
  s.textContent = '.s4btn{position:fixed;z-index:50;padding:10px 18px;background:#e10600;color:#fff;border:0;border-radius:8px;font:700 14px inherit;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.4)}\n' + ms.filter(m => m.type === 'menu').map(m => Object.keys(m.data.rules).map(sel => { const d = u3Decl(m.data.rules[sel]); return d ? sel + '{' + d + '}' : ''; }).join('\n')).join('\n');
  document.querySelectorAll('.s4btn').forEach(b => b.remove()); let n = 0;
  ms.filter(m => m.type === 'menu').forEach(m => m.data.btns.forEach(x => { const b = document.createElement('button'); b.className = 's4btn'; b.id = 's4b_' + m.id + '_' + x.id; b.type = 'button'; b.textContent = x.txt; b.style.left = (40 + n * 24) + 'px'; b.style.top = (170 + n * 10) + 'px'; n++; b.onclick = () => { try { const f = MODE_HANDLERS[x.mode]; if (f) f(); else launchMode(x.mode); } catch (e) { toast(String(e.message || e), 'bad'); } }; document.body.appendChild(b); }));
}
function s4Logo(ms) {
  document.querySelectorAll('.s4logo').forEach(e => e.remove());
  ms.filter(m => m.type === 'logo').forEach(m => { const d = m.data, e = document.createElement('img'); e.className = 's4logo'; e.src = d.img; e.alt = ''; e.style.cssText = 'position:fixed;z-index:40;pointer-events:none;width:' + d.size + 'px;height:auto;' + (d.pos[0] === 't' ? 'top:14px;' : 'bottom:14px;') + (d.pos[1] === 'l' ? 'left:14px;' : 'right:14px;'); document.body.appendChild(e); });
}
setInterval(() => { try { const on = scr === 'main'; document.querySelectorAll('.s4logo').forEach(e => { e.style.display = on ? '' : 'none'; }); } catch (e) { /* */ } }, 600);
(function () {
  const ui = Aud.ui, bp = Aud.beep, play = n => { const m = (S4.snd || {})[n]; if (!m || Aud.muted) return false; try { const a = new Audio(m.aud); a.volume = m.vol; const p = a.play(); if (p && p.catch) p.catch(() => { }); } catch (e) { return false; } return true; };
  Aud.ui = function (n) { if (play(n)) return; return ui.apply(this, arguments); }; Aud.beep = function () { if (play('beep')) return; return bp.apply(this, arguments); };
})();
setTimeout(() => { try { s4BgCss(); s4GlobCss(); } catch (e) { /* */ } }, 0); setTimeout(() => { try { s4Apply(); } catch (e) { /* */ } }, 1200);

// ---- Bibliothek & Formular ----
function s4ModForm(box, type, mod, done) {
  const T = S4TY[type], F = S4FLD[type], P = {}, d = mod ? mod.data : {}; const isNew = !mod;
  const fld = f => {
    const id = 'mf_' + f[0], v = d[f[0]] == null ? '' : d[f[0]], lab = s4x(f[2], f[3]);
    if (f[1] === 'sel') { const L = s4List(f[4]); return `<label class="u3f">${lab}<select id="${id}">${L.map(o => `<option value="${s4e(o[0])}"${String(o[0]) === String(f[0] === 'src' ? '' : v) ? ' selected' : ''}>${s4e(o[1])}</option>`).join('')}</select></label>`; }
    if (f[1] === 'col') return `<label class="u3f">${lab}<span style="display:flex;gap:6px"><input type="color" data-cp="${id}" value="${s4hex(v) || '#e10600'}"><input id="${id}" value="${s4e(v)}" placeholder="#rrggbb" maxlength="7"></span></label>`;
    if (f[1] === 'num') return `<label class="u3f">${lab}<input id="${id}" type="number" step="any" value="${s4e(v)}"></label>`;
    if (f[1] === 'area') { const txt = v && typeof v === 'object' ? Object.keys(v).map(k => k + '=' + v[k]).join('\n') : ''; return `<label class="u3f" style="grid-column:1/-1">${lab}<textarea id="${id}" rows="5" style="width:100%" placeholder="m_quick=Mein Text">${s4e(txt)}</textarea></label>`; }
    if (f[1] === 'img' || f[1] === 'aud') return `<label class="u3f">${lab}<input id="${id}" type="file" accept="${f[1] === 'img' ? 'image/png,image/jpeg,image/webp,image/gif' : 'audio/*'}"><small class="mute">${v ? '✔ ' + s4x('vorhanden', 'present') : ''}</small></label>`;
    return `<label class="u3f">${lab}<input id="${id}" value="${s4e(v)}" maxlength="40"></label>`;
  };
  box.innerHTML = `<div class="u3form"><h4>${s4Ic(T.ic, 18)} ${isNew ? s4x('Neu: ', 'New: ') : s4x('Bearbeiten: ', 'Edit: ')}${s4x(T.de, T.en)}</h4>
    <div class="admrow">${u3Fld('mf_name', s4x('Name des Mods', 'Mod name'), mod ? mod.name : '', 'text', 'maxlength=50')}${u3Fld('mf_author', s4x('Autor', 'Author'), mod ? mod.author : '', 'text', 'maxlength=30')}${u3Fld('mf_ver', 'Version', mod ? mod.ver : '1.0', 'text', 'maxlength=12')}${u3Fld('mf_prio', s4x('Priorität (höher gewinnt)', 'Priority (higher wins)'), mod ? mod.prio : 0, 'number')}</div>
    <div class="admrow">${F.map(fld).join('')}</div><p class="mute small">${type === 'driver' || type === 'team' || type === 'car' || type === 'track' ? s4x('Leere Felder bleiben unverändert. Änderungen wirken sofort in Menüs und ab dem nächsten Rennstart.', 'Empty fields stay unchanged. Changes apply instantly in menus and from the next race start.') : ''}</p>
    <div class="btns"><button class="btn pri" id="mf_ok" type="button">${s4Ic('save', 16)} ${s4x('Speichern', 'Save')}</button> <button class="btn" id="mf_no" type="button">${s4x('Abbrechen', 'Cancel')}</button></div></div>`;
  box.querySelectorAll('[data-cp]').forEach(c => c.oninput = () => { box.querySelector('#' + c.dataset.cp).value = c.value; });
  F.forEach(f => { if (f[1] === 'img') box.querySelector('#mf_' + f[0]).onchange = e => { const fl = e.target.files[0]; if (!fl) return; u3Img(fl, 256, 256, u => { P[f[0]] = u; toast(s4x('Bild geladen', 'Image loaded'), 'ok'); }); };
    if (f[1] === 'aud') box.querySelector('#mf_' + f[0]).onchange = e => { const fl = e.target.files[0]; if (!fl) return; if (fl.size > 500000) { toast(s4x('Datei zu groß (max 500 KB)', 'File too large (max 500 KB)'), 'bad'); e.target.value = ''; return; } const r = new FileReader(); r.onload = () => { P[f[0]] = r.result; toast(s4x('Audio geladen', 'Audio loaded'), 'ok'); }; r.readAsDataURL(fl); }; });
  box.querySelector('#mf_no').onclick = () => { S4.editMod = null; done(); };
  box.querySelector('#mf_ok').onclick = () => {
    try {
      const raw = {}; F.forEach(f => { const el = box.querySelector('#mf_' + f[0]); if (f[1] === 'img' || f[1] === 'aud') raw[f[0]] = P[f[0]] || d[f[0]] || ''; else if (f[1] === 'area') { const o = {}; el.value.split('\n').forEach(l => { const i = l.indexOf('='); if (i > 0) o[l.slice(0, i).trim()] = l.slice(i + 1).trim(); }); raw[f[0]] = o; } else raw[f[0]] = el.value; });
      if (type === 'menu') { const src = raw.src; const L = jget('u3.layouts', {}); const base = src && src.indexOf('L:') === 0 && L[src.slice(2)] ? L[src.slice(2)] : { rules: u3R(), btns: u3B() }; raw.rules = JSON.parse(JSON.stringify(base.rules || {})); raw.btns = JSON.parse(JSON.stringify(base.btns || [])); }
      const data = s4Clean(type, raw), name = s4str(box.querySelector('#mf_name').value, 50) || s4x('Unbenannt', 'Untitled'), A = s4Mods();
      const o = { name, author: s4str(box.querySelector('#mf_author').value, 30), ver: s4str(box.querySelector('#mf_ver').value, 12) || '1.0', prio: Math.round(s4num(box.querySelector('#mf_prio').value, -99, 99) || 0), data };
      if (isNew) A.push(Object.assign({ id: u3id('m'), type, on: false, created: Date.now() }, o)); else { const m = A.find(x => x.id === mod.id); Object.assign(m, o); }
      if (!s4SaveMods(A)) return; s4Apply(); admLog(s4x('Mod gespeichert: ', 'Mod saved: ') + name); toast(s4x('Mod gespeichert' + (isNew ? ' (noch deaktiviert – zum Anwenden einschalten)' : ''), 'Mod saved' + (isNew ? ' (still disabled – switch on to apply)' : '')), 'ok'); S4.editMod = null; done();
    } catch (e) { toast(String(e.message || e), 'bad'); }
  };
}
function s4ModLib(b, type) {
  const A = s4Mods(), conf = s4Open(), cm = new Set(); conf.forEach(c => c.mods.forEach(m => cm.add(m.id)));
  let ed = S4.editMod; const q = S4.mq || '', types = Object.keys(S4TY), isLib = !type, filt = isLib ? (S4.mf2 || '') : type;
  const list = A.filter(m => (!filt || m.type === filt) && (!q || (m.name + ' ' + m.author + ' ' + m.type).toLowerCase().includes(q))).sort((a, c) => c.created - a.created);
  const newType = S4.newType || 'driver';
  b.innerHTML = `<p class="mute">${s4x('Mods sind lokale Erweiterungspakete: Fahrer, Teams, Fahrzeuge, Strecken, Logos, Helme, Sounds, Menü-Layouts und Sprachen. Aktivieren wendet sie sofort an, Deaktivieren stellt das Original wieder her. Bei Überschneidungen gewinnt die höhere Priorität.', 'Mods are local extension packs: drivers, teams, vehicles, tracks, logos, helmets, sounds, menu layouts and languages. Enabling applies them instantly, disabling restores the original. On overlaps the higher priority wins.')}</p>
    <div class="admgrid">${s4Card(s4x('Installiert', 'Installed'), A.length)}${s4Card(s4x('Aktiv', 'Active'), A.filter(m => m.on).length)}${s4Card(s4x('Konflikte', 'Conflicts'), conf.length, conf.length ? '⚠' : '✅')}</div>
    <div class="s4quick">${isLib ? `<select id="mt" style="padding:8px">${types.map(t => `<option value="${t}"${t === newType ? ' selected' : ''}>${s4x(S4TY[t].de, S4TY[t].en)}</option>`).join('')}</select>` : ''}<button class="btn pri" id="mnew" type="button">${s4Ic('plus', 16)} ${s4x('Neuer Mod', 'New mod')}${isLib ? '' : ' (' + s4x(S4TY[type].de, S4TY[type].en) + ')'}</button>
    <label class="s4srch" style="flex:1;min-width:160px">${s4Ic('search', 16)}<input id="mq" placeholder="${s4x('Mods filtern …', 'Filter mods …')}" value="${s4e(q)}"></label></div>
    ${isLib ? `<div class="s4nav"><button class="pill${!filt ? ' on' : ''}" data-f="" type="button">${s4x('Alle', 'All')}</button>${types.map(t => `<button class="pill${filt === t ? ' on' : ''}" data-f="${t}" type="button">${s4Ic(S4TY[t].ic, 14)} ${s4x(S4TY[t].de, S4TY[t].en)}</button>`).join('')}</div>` : ''}
    <div id="mform"></div><div id="mlist"></div>`;
  const redraw = () => s4ModLib(b, type);
  const form = b.querySelector('#mform');
  if (ed === '+new') s4ModForm(form, isLib ? b.querySelector('#mt').value : type, null, redraw);
  else if (ed) { const m = A.find(x => x.id === ed); if (m) s4ModForm(form, m.type, m, redraw); else S4.editMod = null; }
  b.querySelector('#mlist').innerHTML = list.length ? list.map(m => `<div class="s4mod${S4.editMod === m.id ? ' hl' : ''}"><div><b>${s4Ic(S4TY[m.type].ic, 16)} ${s4e(m.name)}</b> <span class="s4badge">${s4x(S4TY[m.type].de, S4TY[m.type].en)}</span><span class="s4badge">v${s4e(m.ver)}</span>${m.author ? `<span class="s4badge">${s4e(m.author)}</span>` : ''}${cm.has(m.id) ? `<span class="s4badge" style="background:#5a2a14">⚠ ${s4x('Konflikt', 'conflict')}</span>` : ''}<br><small>${s4e(s4Sum(m))}</small></div>
      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><label class="u3f" style="margin:0">Prio <input data-p="${m.id}" type="number" value="${m.prio}" style="width:58px"></label>${s4Sw('mon_' + m.id, m.on)}<button class="btn" data-e="${m.id}" type="button">${s4x('Bearbeiten', 'Edit')}</button><button class="btn" data-c="${m.id}" type="button">${s4x('Kopie', 'Copy')}</button><button class="btn" data-x="${m.id}" type="button">${s4Ic('down', 14)}</button><button class="btn" data-d="${m.id}" type="button">${s4Ic('trash', 14)}</button></div></div>`).join('') : `<p class="mute">${s4x('Keine Mods in dieser Ansicht.', 'No mods in this view.')}</p>`;
  b.querySelector('#mnew').onclick = () => { S4.editMod = '+new'; redraw(); }; if (b.querySelector('#mt')) b.querySelector('#mt').onchange = e => { S4.newType = e.target.value; };
  b.querySelector('#mq').oninput = e => { S4.mq = e.target.value.toLowerCase(); clearTimeout(S4.mqt); S4.mqt = setTimeout(() => { redraw(); const i = b.querySelector('#mq'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250); };
  b.querySelectorAll('[data-f]').forEach(x => x.onclick = () => { S4.mf2 = x.dataset.f; redraw(); });
  const save = fn => { const L = s4Mods(); fn(L); if (s4SaveMods(L)) { s4Apply(); } };
  A.forEach(m => { const sw = b.querySelector('#mon_' + m.id); if (sw) sw.onchange = () => { save(L => { L.find(x => x.id === m.id).on = sw.checked; }); admLog((sw.checked ? s4x('Mod aktiviert: ', 'Mod enabled: ') : s4x('Mod deaktiviert: ', 'Mod disabled: ')) + m.name); redraw(); }; });
  b.querySelectorAll('[data-p]').forEach(x => x.onchange = () => { save(L => { L.find(m => m.id === x.dataset.p).prio = Math.max(-99, Math.min(99, Math.round(+x.value) || 0)); }); redraw(); });
  b.querySelectorAll('[data-e]').forEach(x => x.onclick = () => { S4.editMod = x.dataset.e; redraw(); });
  b.querySelectorAll('[data-c]').forEach(x => x.onclick = () => { save(L => { const o = L.find(m => m.id === x.dataset.c), c = JSON.parse(JSON.stringify(o)); c.id = u3id('m'); c.name = (o.name + ' 2').slice(0, 50); c.on = false; c.created = Date.now(); L.push(c); }); redraw(); });
  b.querySelectorAll('[data-x]').forEach(x => x.onclick = () => { const m = A.find(z => z.id === x.dataset.x), t = JSON.stringify({ f: 'f1mod', v: 1, mods: [s4Pub(m)] }); s4Dl('mod-' + m.name.replace(/\W+/g, '_') + '.f1mod.json', t); });
  b.querySelectorAll('[data-d]').forEach(x => x.onclick = () => admConfirm(s4x('Mod löschen? (Das Original wird wiederhergestellt.)', 'Delete mod? (The original is restored.)'), () => { const m = A.find(z => z.id === x.dataset.d); save(L => { L.splice(L.findIndex(z => z.id === x.dataset.d), 1); }); admLog(s4x('Mod gelöscht: ', 'Mod deleted: ') + m.name); redraw(); }));
}
function s4Sum(m) {
  const d = m.data; if (m.type === 'driver') { const x = s4Drv(d.target); return (x ? x.first + ' ' + x.last : d.target) + ' → ' + ['first', 'last', 'tla', 'num', 'nat', 'skill'].filter(k => d[k] != null).map(k => k + ' ' + d[k]).join(', '); }
  if (m.type === 'team' || m.type === 'car') { const t = TEAMS.find(x => x.id === d.target); return (t ? t.name : d.target) + ' → ' + Object.keys(d).filter(k => k !== 'target').map(k => k + ' ' + d[k]).join(', '); }
  if (m.type === 'track') { const t = TRACKS.find(x => x.id === d.target); return (t ? t.circuit : d.target) + ' → ' + Object.keys(d).filter(k => k !== 'target').map(k => k + ' ' + d[k]).join(', '); }
  if (m.type === 'logo') return d.pos + ' · ' + d.size + 'px'; if (m.type === 'helmet') return Object.keys(d).map(k => k + ' ' + d[k]).join(', '); if (m.type === 'sound') return d.target + ' · ' + Math.round(d.vol * 100) + ' %';
  if (m.type === 'menu') return Object.keys(d.rules).length + ' ' + s4x('Elemente', 'elements') + ', ' + d.btns.length + ' Buttons'; if (m.type === 'lang') return d.lang + ' · ' + Object.keys(d.pairs).length + ' ' + s4x('Texte', 'texts'); return '';
}
const s4Pub = m => ({ type: m.type, name: m.name, author: m.author, ver: m.ver, prio: m.prio, data: m.data });
function s4ModImp(b) {
  b.innerHTML = `<p class="mute">${s4x('Mods als Datei (.f1mod.json) oder als Text importieren. Jeder Mod wird geprüft (Format, Größen, erlaubte Werte, keine Skripte) und kommt deaktiviert in die Bibliothek – du entscheidest, ob er angewendet wird.', 'Import mods as a file (.f1mod.json) or as text. Every mod is validated (format, sizes, allowed values, no scripts) and lands disabled in the library – you decide whether it is applied.')}</p>
    <div class="admrow"><label class="btn">${s4Ic('up', 16)} ${s4x('Datei(en) wählen', 'Choose file(s)')}<input id="ifile" type="file" accept=".json" multiple hidden></label></div><textarea id="itxt" rows="6" style="width:100%" placeholder='{"f":"f1mod","v":1,"mods":[…]}'></textarea>
    <div class="btns"><button class="btn pri" id="igo" type="button">${s4Ic('up', 16)} ${s4x('Importieren', 'Import')}</button></div><div id="ires"></div>`;
  const run = txt => { const res = []; try { const o = JSON.parse(txt), L = o && o.f === 'f1mod' && Array.isArray(o.mods) ? o.mods : (o && o.type ? [o] : null); if (!L) throw new Error(s4x('Kein gültiges Mod-Format', 'Not a valid mod format')); const A = s4Mods();
      L.slice(0, 50).forEach(m => { try { const c = s4CleanMod(m); let n = c.name, i = 2; while (A.some(x => x.type === c.type && x.name === c.name)) c.name = (n + ' (' + (i++) + ')').slice(0, 50); A.push(c); res.push(['✅', c.name, s4x('importiert (deaktiviert)', 'imported (disabled)')]); } catch (e) { res.push(['❌', s4str(m && m.name, 40) || '?', String(e.message || e)]); } });
      if (res.some(r => r[0] === '✅')) { if (!s4SaveMods(A)) return; admLog(s4x('Mods importiert: ', 'Mods imported: ') + res.filter(r => r[0] === '✅').length); } } catch (e) { res.push(['❌', '', String(e.message || e)]); }
    b.querySelector('#ires').innerHTML = s4Tbl([s4x('Status', 'Status'), 'Mod', s4x('Details', 'Details')], res.map(r => `<tr><td>${r[0]}</td><td>${s4e(r[1])}</td><td>${s4e(r[2])}</td></tr>`)); };
  b.querySelector('#igo').onclick = () => run(b.querySelector('#itxt').value);
  b.querySelector('#ifile').onchange = e => { Array.prototype.forEach.call(e.target.files, f => s4Rd(f, run)); };
}
function s4ModExp(b) {
  const A = s4Mods();
  b.innerHTML = `<p class="mute">${s4x('Wähle Mods und exportiere sie als Paket. Die Datei kann auf jedem Gerät wieder importiert werden.', 'Choose mods and export them as a bundle. The file can be imported on any device again.')}</p>${A.length ? s4Tbl(['', s4x('Mod', 'Mod'), s4x('Typ', 'Type'), s4x('Aktiv', 'Active')], A.map(m => `<tr><td><input type="checkbox" data-s="${m.id}" checked></td><td>${s4e(m.name)}</td><td>${s4e(m.type)}</td><td>${m.on ? '✅' : '—'}</td></tr>`)) : `<p class="mute">${s4x('Keine Mods vorhanden.', 'No mods.')}</p>`}
    <div class="btns"><button class="btn pri" id="xgo" type="button"${A.length ? '' : ' disabled'}>${s4Ic('down', 16)} ${s4x('Auswahl exportieren', 'Export selection')}</button></div><textarea id="xtxt" rows="5" style="width:100%" readonly></textarea>`;
  const go = b.querySelector('#xgo'); if (go) go.onclick = () => { const ids = Array.prototype.map.call(b.querySelectorAll('[data-s]:checked'), x => x.dataset.s), t = JSON.stringify({ f: 'f1mod', v: 1, mods: A.filter(m => ids.includes(m.id)).map(s4Pub) }); b.querySelector('#xtxt').value = t.length > 200000 ? s4x('(zu groß für die Anzeige – Datei wurde heruntergeladen)', '(too large to display – file downloaded)') : t; s4Dl('mods-paket.f1mod.json', t); };
}
function s4ModConf(b) {
  const C = s4Conflicts(), nOpen = C.filter(c => c.tie).length;
  b.innerHTML = `<div class="admgrid">${s4Card(s4x('Überschneidungen', 'Overlaps'), C.length)}${s4Card(s4x('Ungelöst', 'Unresolved'), nOpen, nOpen ? '⚠' : '✅')}</div><p class="mute">${s4x('Ein Konflikt entsteht, wenn zwei aktive Mods dasselbe Feld ändern. Aktuell gewinnt immer die höchste Priorität (bei Gleichstand der neuere Mod). Hier entscheidest du, wer gewinnt.', 'A conflict occurs when two active mods change the same field. The highest priority currently wins (the newer mod on a tie). Decide here who wins.')}</p>
    ${C.length ? C.map((c, i) => `<div class="s4cf"><b>${s4Ic('alert', 16)} ${s4e(s4ClaimName(c.claim))}</b> <span class="s4badge" style="background:${c.tie ? '#5a2a14' : '#14532d'}">${c.tie ? s4x('ungelöst (gleiche Priorität)', 'unresolved (same priority)') : s4x('gelöst durch Priorität', 'resolved by priority')}</span><br>${c.mods.map(m => `<span class="s4badge"${m.id === c.winner.id ? ' style="background:#14532d"' : ''}>${s4e(m.name)} · prio ${m.prio}${m.id === c.winner.id ? ' ✔' : ''}</span>`).join('')}<div class="btns" style="margin-top:8px">${c.mods.map(m => `<button class="btn" data-w="${i}:${m.id}" type="button">${s4x('Gewinner: ', 'Winner: ')}${s4e(m.name)}</button>`).join('')}<button class="btn" data-o="${i}" type="button">${s4x('Alle anderen deaktivieren', 'Disable all others')}</button></div></div>`).join('') : `<div class="admcard"><small>${s4x('Status', 'Status')}</small><b>✅ ${s4x('Keine Konflikte', 'No conflicts')}</b></div>`}
    ${nOpen ? `<div class="btns"><button class="btn pri" id="cauto" type="button">${s4x('Alle automatisch lösen (Höchste Priorität bleibt)', 'Resolve all automatically (highest priority stays)')}</button></div>` : ''}`;
  const win = (c, m) => { const L = s4Mods(), mx = Math.max.apply(null, c.mods.map(x => x.prio)); const t = L.find(x => x.id === m.id); if (t.prio <= mx) t.prio = Math.min(99, mx + 1); s4SaveMods(L); s4Apply(); admLog(s4x('Konflikt gelöst: ', 'Conflict resolved: ') + m.name); };
  b.querySelectorAll('[data-w]').forEach(x => x.onclick = () => { const p = x.dataset.w.split(':'), c = C[+p[0]]; win(c, c.mods.find(m => m.id === p[1])); s4ModConf(b); });
  b.querySelectorAll('[data-o]').forEach(x => x.onclick = () => { const c = C[+x.dataset.o], L = s4Mods(); c.mods.forEach(m => { if (m.id !== c.winner.id) L.find(z => z.id === m.id).on = false; }); s4SaveMods(L); s4Apply(); admLog(s4x('Konflikt gelöst (andere deaktiviert)', 'Conflict resolved (others disabled)')); s4ModConf(b); });
  if (b.querySelector('#cauto')) b.querySelector('#cauto').onclick = () => { const L = s4Mods(); C.filter(c => c.tie).forEach(c => c.mods.forEach(m => { if (m.id !== c.winner.id) { const z = L.find(q => q.id === m.id); if (z) z.on = false; } })); s4SaveMods(L); s4Apply(); admLog(s4x('Alle Konflikte automatisch gelöst', 'All conflicts resolved automatically')); s4ModConf(b); };
}
