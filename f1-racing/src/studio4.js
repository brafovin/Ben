// ---- Owner Studio 4: VISUAL EDITOR · DATABASE STUDIO · MOD MANAGER · DEVELOPMENT CENTER ------------------------------------------
//      Vier neue Hauptbereiche in der linken Seitenleiste des bestehenden Owner-/Admin-Menüs (kein zusätzliches Hauptmenü).
//      Alles lokal (localStorage), keine Dienste. Baut auf Studio 3 (u3*) auf; Mod-Manager in studio4b.js.
const S4 = { hist: [], sub: { vis: 'menu', dbs: 'drivers', mods: 'lib', dev: 'ov' }, ret: null, editMod: null, q: '' };
const s4x = u3X, s4e = u3E;
// ---- Eigene Icons (SVG) ----
const S4P = {
  vis: 'M3 4h18v16H3z M3 9h18 M9 9v11', db: 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3z M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6 M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6',
  mod: 'M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M16.5 13v7 M13 16.5h7', dev: 'M4 5h16v14H4z M7 10l3 2-3 2 M12 15h5',
  menu: 'M4 6h16 M4 12h16 M4 18h10', btn: 'M3 8h18v8H3z M8 12h8', bg: 'M3 5h18v14H3z M3 16l5-5 4 4 3-3 6 6', font: 'M5 20L12 4l7 16 M8 14h8',
  dnd: 'M12 3v18 M3 12h18 M9 6l3-3 3 3 M9 18l3 3 3-3 M6 9l-3 3 3 3 M18 9l3 3-3 3', prev: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
  layers: 'M12 3l9 5-9 5-9-5z M3 13l9 5 9-5', tpl: 'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z', save: 'M5 3h12l4 4v14H5z M8 3v6h8V3 M8 21v-7h8v7',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21c0-4 3.6-7 8-7s8 3 8 7', flag: 'M5 21V4 M5 4h12l-2 4 2 4H5', car: 'M3 14l2-6h14l2 6v4H3z M7 18v2 M17 18v2 M3 14h18',
  map: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z M9 4v14 M15 6v14', cal: 'M4 5h16v16H4z M4 10h16 M8 3v4 M16 3v4', trophy: 'M7 4h10v5a5 5 0 0 1-10 0z M7 6H4v2a3 3 0 0 0 3 3 M17 6h3v2a3 3 0 0 1-3 3 M12 14v4 M8 21h8',
  tag: 'M3 12V3h9l9 9-9 9z M7.5 7.5h.01', globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M3 12h18 M12 3c3 3 3 15 0 18 M12 3c-3 3-3 15 0 18', chart: 'M4 20V10 M10 20V4 M16 20v-7 M22 20H2',
  swap: 'M7 4L3 8l4 4 M3 8h14 M17 20l4-4-4-4 M21 16H7', shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z', play: 'M7 4l13 8-13 8z', plus: 'M12 5v14 M5 12h14',
  down: 'M12 4v11 M7 11l5 5 5-5 M4 20h16', up: 'M12 16V5 M7 9l5-5 5 5 M4 20h16', alert: 'M12 3l10 18H2z M12 10v5 M12 18h.01', music: 'M9 18V5l11-2v13 M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0 M20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  helmet: 'M4 14a8 8 0 0 1 16 0v4H8l-4-2z M12 6v4', activity: 'M3 12h4l3-8 4 16 3-8h4', hdd: 'M3 14h18v6H3z M3 14l3-9h12l3 9 M7 17h.01', clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 7v5l3 2',
  check: 'M4 12l5 5L20 6', grid: 'M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z', search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M21 21l-5-5', back: 'M11 5l-7 7 7 7 M4 12h16',
  camera: 'M4 7h4l2-3h4l2 3h4v13H4z M12 11a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7', bolt: 'M13 2L4 14h7l-1 8 9-12h-7z', image: 'M3 5h18v14H3z M3 16l5-5 4 4 3-3 6 6 M8.5 9h.01', trash: 'M4 7h16 M9 7V4h6v3 M6 7l1 14h10l1-14',
  dot: 'M12 12h.01'
};
const s4Ic = (n, s) => `<svg class="s4ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="${s || 18}" height="${s || 18}"><path d="${S4P[n] || S4P.dot}"/></svg>`;

// ---- Struktur: Hauptbereiche und Unterseiten ----
const S4T = {};
function s4Def() {
  S4T.vis = {
    ic: 'vis', de: 'VISUAL EDITOR', en: 'VISUAL EDITOR', subs: [
      ['menu', 'menu', 'Menü-Editor', 'Menu editor', s4Menu], ['btn', 'btn', 'Button-Editor', 'Button editor', s4BtnEd], ['bg', 'bg', 'Hintergrund-Editor', 'Background editor', s4BgEd],
      ['font', 'font', 'Farben & Schriftarten', 'Colours & fonts', s4FontEd], ['dnd', 'dnd', 'Drag-and-drop', 'Drag and drop', s4Dnd], ['prev', 'prev', 'Live-Vorschau', 'Live preview', s4Prev],
      ['layers', 'layers', 'Ebenenverwaltung', 'Layer manager', s4Layers], ['tpl', 'tpl', 'Designvorlagen', 'Design templates', s4Tpl], ['save', 'save', 'Speichern & Wiederherstellen', 'Save & restore', s4SaveRest]]
  };
  S4T.dbs = {
    ic: 'db', de: 'DATABASE STUDIO', en: 'DATABASE STUDIO', subs: [
      ['drivers', 'user', 'Fahrer-Datenbank', 'Driver database', b => s4Db(b, 'drivers')], ['teams', 'flag', 'Team-Datenbank', 'Team database', b => s4Db(b, 'teams')], ['cars', 'car', 'Fahrzeug-Datenbank', 'Vehicle database', b => s4Db(b, 'cars')],
      ['tracks', 'map', 'Strecken-Datenbank', 'Track database', b => s4Db(b, 'tracks')], ['seasons', 'cal', 'Saison-Datenbank', 'Season database', b => s4Db(b, 'seasons')], ['races', 'trophy', 'Renn-Datenbank', 'Race database', b => s4Db(b, 'races')],
      ['spons', 'tag', 'Sponsoren-Datenbank', 'Sponsor database', b => s4Db(b, 'spons')], ['lang', 'globe', 'Sprach-Datenbank', 'Language database', b => u3Loc(b)], ['stats', 'chart', 'Statistik-Datenbank', 'Statistics database', b => u3St(b)],
      ['prof', 'user', 'Fahrer-/Team-Profile', 'Driver / team profiles', b => s4Db(b, 'prof')], ['io', 'swap', 'Import & Export', 'Import & export', b => s4Db(b, 'io')], ['bak', 'shield', 'Datenbank-Backups', 'Database backups', s4DbBak]]
  };
  S4T.mods = {
    ic: 'mod', de: 'MOD MANAGER', en: 'MOD MANAGER', subs: [
      ['lib', 'mod', 'Mod-Bibliothek', 'Mod library', b => s4ModLib(b, '')], ['driver', 'user', 'Fahrer-Mods', 'Driver mods', b => s4ModLib(b, 'driver')], ['team', 'flag', 'Team-Mods', 'Team mods', b => s4ModLib(b, 'team')],
      ['car', 'car', 'Fahrzeug-Mods', 'Vehicle mods', b => s4ModLib(b, 'car')], ['track', 'map', 'Strecken-Mods', 'Track mods', b => s4ModLib(b, 'track')], ['logo', 'image', 'Logo-Mods', 'Logo mods', b => s4ModLib(b, 'logo')],
      ['helmet', 'helmet', 'Helm-Mods', 'Helmet mods', b => s4ModLib(b, 'helmet')], ['sound', 'music', 'Sound-Mods', 'Sound mods', b => s4ModLib(b, 'sound')], ['menu', 'menu', 'Menü-Mods', 'Menu mods', b => s4ModLib(b, 'menu')],
      ['lang', 'globe', 'Sprach-Mods', 'Language mods', b => s4ModLib(b, 'lang')], ['imp', 'up', 'Mods importieren', 'Import mods', s4ModImp], ['exp', 'down', 'Mods exportieren', 'Export mods', s4ModExp], ['conf', 'alert', 'Mod-Konflikte', 'Mod conflicts', s4ModConf]]
  };
  S4T.dev = {
    ic: 'dev', de: 'DEVELOPMENT CENTER', en: 'DEVELOPMENT CENTER', subs: [
      ['ov', 'grid', 'Entwicklungsübersicht', 'Development overview', s4DevOv], ['changes', 'clock', 'Letzte Änderungen', 'Recent changes', s4DevCh], ['mods', 'mod', 'Installierte Mods', 'Installed mods', b => s4DevMods(b, false)],
      ['active', 'check', 'Aktive Mods', 'Active mods', b => s4DevMods(b, true)], ['designs', 'tpl', 'Gespeicherte Designs', 'Saved designs', s4DevDes], ['dbstat', 'db', 'Datenbankstatus', 'Database status', s4DevDb],
      ['bak', 'shield', 'Backup-Verwaltung', 'Backup manager', s4DevBak], ['space', 'hdd', 'Speicherplatz', 'Storage', s4DevSpace], ['diag', 'activity', 'Systemdiagnose', 'System diagnosis', s4DevDiag],
      ['shots', 'camera', 'Screenshots & Rennmomente', 'Screenshots & race moments', b => u3Shot(b)], ['quick', 'bolt', 'Schnellzugriffe', 'Quick actions', b => u3Quick(b)]]
  };
}

// ---- Navigation (mit Zurück-Verlauf) ----
function s4Nav(tab, sub, silent) {
  if (!silent && S4T[admTab]) { const cur = [admTab, S4.sub[admTab]]; const l = S4.hist[S4.hist.length - 1]; if (!l || l[0] !== cur[0] || l[1] !== cur[1]) S4.hist.push(cur); if (S4.hist.length > 40) S4.hist.shift(); }
  if (sub) S4.sub[tab] = sub; admTab = tab; renderAdmin();
}
function s4Back() { const l = S4.hist.pop(); if (!l) { admTab = 'owner'; renderAdmin(); return; } S4.sub[l[0]] = l[1]; admTab = l[0]; renderAdmin(); }
// Aus Studio 3 bekannte Sprünge auf die neuen Bereiche umleiten
(function () {
  const base = u3Go, map = { u3ui: ['vis', 'menu'], u3loc: ['dbs', 'lang'], u3st: ['dbs', 'stats'], u3shot: ['dev', 'shots'], u3test: ['dev', 'diag'], u3quick: ['dev', 'quick'] };
  u3Go = function (key) { if (key === 'u3db') { s4Nav('dbs', u3dbTab || 'drivers'); return; } if (map[key]) { s4Nav(map[key][0], map[key][1]); return; } base(key); };
})();

// ---- Globale Suche ----
function s4Idx(q) {
  q = (q || '').trim().toLowerCase(); if (!q) return [];
  const out = [], add = (ic, lab, sub, go, hay) => { if ((lab + ' ' + (hay || '')).toLowerCase().includes(q)) out.push({ ic, lab, sub, go }); };
  Object.keys(S4T).forEach(t => { const T = S4T[t]; T.subs.forEach(s => add(s[1], s4x(T.de, T.en) + ' › ' + s4x(s[2], s[3]), s4x('Bereich', 'Section'), () => s4Nav(t, s[0]), s[2] + ' ' + s[3] + ' ' + T.de)); });
  try { s4Mods().forEach(m => add('mod', m.name, 'Mod · ' + m.type + (m.on ? ' · ' + s4x('aktiv', 'active') : ''), () => { S4.editMod = m.id; s4Nav('mods', 'lib'); }, m.type + ' ' + (m.author || ''))); } catch (e) { /* */ }
  Object.keys(jget('u3.layouts', {})).forEach(k => add('save', k, s4x('Layout', 'Layout'), () => s4Nav('vis', 'save')));
  TEAMS.forEach(t => { add('flag', t.name, 'Team', () => { u3dbSel = t.id; s4Nav('dbs', 'teams'); }); t.drivers.forEach(d => add('user', d.first + ' ' + d.last + ' #' + d.num, s4x('Fahrer', 'Driver') + ' · ' + (t.short || t.name), () => { u3dbSel = d.id; s4Nav('dbs', 'drivers'); }, d.tla + ' ' + d.nat)); });
  TRACKS.forEach(t => add('map', t.circuit, s4x('Strecke', 'Track') + ' · ' + t.country, () => { u3dbSel = t.id; s4Nav('dbs', 'tracks'); }, t.country + ' ' + (t.city || '')));
  Object.keys(u3R()).forEach(sel => add('layers', (u3R()[sel].name || sel), s4x('Ebene', 'Layer'), () => s4Nav('vis', 'layers'), sel));
  u3B().forEach(b => add('btn', b.txt, s4x('Eigener Button', 'Custom button'), () => s4Nav('vis', 'btn')));
  try { OC_SECS.forEach(s => add('dot', s4x(s[2], s[3]), 'Owner Control Center', () => { OC.sec = s[0]; admTab = 'owner'; renderAdmin(); }, s[3])); } catch (e) { /* */ }
  if (q.length >= 3) { let n = 0; const D = I18N[LANG] || {}; for (const k in D) { if (n >= 6) break; if (typeof D[k] === 'string' && (D[k].toLowerCase().includes(q) || k.toLowerCase().includes(q))) { n++; out.push({ ic: 'globe', lab: D[k].slice(0, 70), sub: s4x('Übersetzung', 'Translation') + ' · ' + k, go: () => s4Nav('dbs', 'lang') }); } } }
  return out.slice(0, 18);
}

// ---- Rahmen jeder Seite ----
function s4Draw(tab, r) {
  if (!S4T.vis) s4Def();
  if (!OC.unlocked) {
    r.innerHTML = `<div class="ocgate"><div class="occrown">👑</div><h2>${s4x('Nur für den Owner', 'Owner only')}</h2><p class="mute">${s4x('Dieser Bereich gehört zum Owner-Menü. Schalte zuerst den Owner-Zugang frei.', 'This area is part of the owner menu. Unlock owner access first.')}</p><div class="btns"><button class="btn pri" id="s4g" type="button">👑 OWNER UNLOCK</button></div></div>`;
    $('#s4g').onclick = () => { admTab = 'owner'; renderAdmin(); }; return;
  }
  const T = S4T[tab], cur = T.subs.find(s => s[0] === S4.sub[tab]) || T.subs[0]; S4.sub[tab] = cur[0];
  r.innerHTML = `<div class="s4top"><button class="btn" id="s4bk" type="button" title="${s4x('Zurück', 'Back')}">${s4Ic('back')} ${s4x('Zurück', 'Back')}</button>
    <div class="s4srch">${s4Ic('search')}<input id="s4q" type="search" autocomplete="off" placeholder="${s4x('Global suchen: Bereiche, Mods, Fahrer, Teams, Strecken, Ebenen, Texte …', 'Global search: sections, mods, drivers, teams, tracks, layers, texts …')}" value="${s4e(S4.q)}"><div id="s4res" class="s4res" hidden></div></div></div>
    <h2 class="s4h"><span class="s4hi">${s4Ic(T.ic, 24)}</span>${s4x(T.de, T.en)} <small>› ${s4x(cur[2], cur[3])}</small></h2>
    <div class="s4quick">${[['play', s4x('UI-Editor starten', 'Start UI editor'), 'q1'], ['plus', s4x('Neuer Mod', 'New mod'), 'q2'], ['save', s4x('Layout speichern', 'Save layout'), 'q3'], ['shield', s4x('Backup erstellen', 'Create backup'), 'q4'], ['activity', s4x('Diagnose', 'Diagnosis'), 'q5']].map(q => `<button class="btn" id="${q[2]}" type="button">${s4Ic(q[0], 16)} ${q[1]}</button>`).join('')}</div>
    <div class="s4nav">${T.subs.map(s => `<button class="pill${s[0] === cur[0] ? ' on' : ''}" data-s="${s[0]}" type="button">${s4Ic(s[1], 15)} ${s4x(s[2], s[3])}</button>`).join('')}</div><div id="s4body" class="s4body"></div>`;
  $('#s4bk').onclick = s4Back;
  r.querySelectorAll('[data-s]').forEach(b => b.onclick = () => s4Nav(tab, b.dataset.s));
  const q = $('#s4q'), res = $('#s4res'), draw = () => {
    S4.q = q.value; const L = s4Idx(q.value); res.hidden = !q.value.trim();
    res.innerHTML = L.length ? L.map((x, i) => `<button class="s4r" data-i="${i}" type="button">${s4Ic(x.ic, 16)}<span>${s4e(x.lab)}<small>${s4e(x.sub)}</small></span></button>`).join('') : `<div class="mute" style="padding:10px">${s4x('Keine Treffer', 'No results')}</div>`;
    res.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { S4.q = ''; L[+b.dataset.i].go(); });
    res._L = L;
  };
  q.oninput = draw; q.onkeydown = e => { if (e.key === 'Enter' && res._L && res._L[0]) { S4.q = ''; res._L[0].go(); } else if (e.key === 'Escape') { q.value = ''; S4.q = ''; res.hidden = true; } };
  if (S4.q) draw();
  $('#q1').onclick = () => s4Away(null); $('#q2').onclick = () => { S4.editMod = '+new'; s4Nav('mods', 'lib'); };
  $('#q3').onclick = () => { const n = prompt(s4x('Name des Layouts:', 'Layout name:'), s4x('Mein Layout', 'My layout')); if (n) { const L = jget('u3.layouts', {}); L[n.slice(0, 40)] = { rules: JSON.parse(JSON.stringify(u3R())), btns: JSON.parse(JSON.stringify(u3B())) }; jset('u3.layouts', L); admLog(s4x('Layout gespeichert: ', 'Layout saved: ') + n); toast(s4x('Layout gespeichert', 'Layout saved'), 'ok'); } };
  $('#q4').onclick = () => { s4DbSnap(s4x('Schnell-Backup', 'Quick backup')); toast(s4x('Datenbank-Backup erstellt', 'Database backup created'), 'ok'); if (tab === 'dev' || (tab === 'dbs' && cur[0] === 'bak')) renderAdmin(); };
  $('#q5').onclick = () => s4Nav('dev', 'diag');
  cur[4]($('#s4body'));
}
ADM_TABS.push(['vis', s4Ic('vis'), 'VISUAL EDITOR', 'VISUAL EDITOR'], ['dbs', s4Ic('db'), 'DATABASE STUDIO', 'DATABASE STUDIO'], ['mods', s4Ic('mod'), 'MOD MANAGER', 'MOD MANAGER'], ['dev', s4Ic('dev'), 'DEVELOPMENT CENTER', 'DEVELOPMENT CENTER']);
ADM_EXT.vis = r => s4Draw('vis', r); ADM_EXT.dbs = r => s4Draw('dbs', r); ADM_EXT.mods = r => s4Draw('mods', r); ADM_EXT.dev = r => s4Draw('dev', r);
// die alten Einzel-Chips des Control Centers sind jetzt Teil der vier Bereiche (keine Dopplung)
(function () { ['u3ui', 'u3db', 'u3loc', 'u3st', 'u3shot', 'u3test', 'u3quick'].forEach(k => { const i = OC_SECS.findIndex(s => s[0] === k); if (i >= 0) OC_SECS.splice(i, 1); }); })();

// ---- Das echte Spiel ansehen/bearbeiten und per Knopf zurück ins Owner-Menü ----
function s4Away(open) {
  S4.ret = { tab: admTab, sub: S4.sub[admTab] };
  try { admClose(); } catch (e) { /* */ }
  try { if (open) open(); } catch (e) { toast(String(e.message || e), 'bad'); }
  setTimeout(() => { try { s4RetBtn(); if (!U3.on && !open) u3Start(); } catch (e) { /* */ } }, 80);
}
function s4RetBtn() {
  let b = document.getElementById('s4ret'); if (!b) { b = document.createElement('button'); b.id = 's4ret'; b.type = 'button'; document.body.appendChild(b); }
  b.innerHTML = s4Ic('back', 16) + ' ' + s4x('Zurück zum Owner-Menü', 'Back to owner menu'); b.onclick = () => { if (U3.on) u3Stop(); else s4Return(); };
}
function s4Return() {
  const r = S4.ret; S4.ret = null; const b = document.getElementById('s4ret'); if (b) b.remove(); if (!r || !OC.unlocked) return;
  admOk = true; S4.sub[r.tab] = r.sub; openAdmin(r.tab);
}
(function () { const base = u3Stop; u3Stop = function () { base(); try { s4AutoSnap(s4x('Automatisch (Editor beendet)', 'Automatic (editor closed)')); } catch (e) { /* */ } if (S4.ret) s4Return(); }; })();
function s4OpenPause() {
  if (typeof session !== 'undefined' && session && flow !== 'none') { if (flow !== 'paused') pause(true); return; }
  startSession({ type: 'race', trackIdx: state.trackIdx, laps: 2, rwMul: 0, _ps: true }); setTimeout(() => { try { pause(true); } catch (e) { /* */ } }, 1200);
}
const S4SCR = () => [['main', s4x('Hauptmenü', 'Main menu'), () => { showScreen('main'); renderMain(); }], ['pause', s4x('Pause-Menü', 'Pause menu'), s4OpenPause], ['garage', s4x('Garage', 'Garage'), () => renderGarage()],
  ['driver', s4x('Fahrer-Menü', 'Driver menu'), () => openEco('helm')], ['team', s4x('Team-Menü', 'Team menu'), () => renderSetup()], ['lang', s4x('Sprachmenü', 'Language menu'), () => renderLang()],
  ['world', s4x('Weltzentrum', 'World centre'), () => openWorld('teams')], ['shop', s4x('Shop & Profil', 'Shop & profile'), () => openEco('shop')]];
const s4Card = (t, v, s) => `<div class="admcard"><small>${t}</small><b>${v}</b>${s ? `<em>${s}</em>` : ''}</div>`;
const s4Tbl = (h, rows) => (typeof ocTable === 'function' ? ocTable(h, rows) : '<table>' + rows.join('') + '</table>');
const s4Sw = (id, on) => `<label class="s4sw"><input type="checkbox" id="${id}"${on ? ' checked' : ''}><i></i></label>`;
function s4Fmt(t) { try { return new Date(t).toLocaleString(); } catch (e) { return ''; } }
function s4Dl(name, text) { u3Download(name, text); }
function s4Rd(file, cb) { const r = new FileReader(); r.onload = () => cb(r.result); r.readAsText(file); }

// ======================================== VISUAL EDITOR ========================================
function s4Menu(b) {
  const rc = Object.keys(u3R()).length;
  b.innerHTML = `<p class="mute">${s4x('Wähle ein Menü. Es öffnet sich im echten Spiel, der Editor startet automatisch: Elemente anklicken, ziehen, Größe ändern, Farben/Schrift/Rahmen/Transparenz/Animation im Eigenschaften-Panel einstellen. „Fertig“ bringt dich zurück ins Owner-Menü.', 'Pick a menu. It opens in the real game and the editor starts automatically: click and drag elements, resize, set colours/font/border/opacity/animation in the properties panel. “Done” returns you to the owner menu.')}</p>
    <div class="admgrid">${s4Card(s4x('Angepasste Elemente', 'Customised elements'), rc)}${s4Card(s4x('Eigene Buttons', 'Custom buttons'), u3B().length)}${s4Card(s4x('Gespeicherte Layouts', 'Saved layouts'), Object.keys(jget('u3.layouts', {})).length)}</div>
    <div class="s4tiles">${S4SCR().map((g, i) => `<button class="s4tile" data-g="${i}" type="button">${s4Ic('menu', 22)}<b>${g[1]}</b><small>${s4x('Bearbeiten', 'Edit')}</small></button>`).join('')}<button class="s4tile" id="s4cur" type="button">${s4Ic('prev', 22)}<b>${s4x('Aktuelle Ansicht', 'Current view')}</b><small>${s4x('Bearbeiten', 'Edit')}</small></button></div>`;
  b.querySelectorAll('[data-g]').forEach(x => x.onclick = () => { const g = S4SCR()[+x.dataset.g]; s4Away(g[2]); setTimeout(() => { if (!U3.on) u3Start(); }, g[0] === 'pause' ? 1900 : 260); });
  b.querySelector('#s4cur').onclick = () => s4Away(null);
}
function s4BtnEd(b) {
  const L = u3B(), modes = (typeof MODE_LIST !== 'undefined' ? MODE_LIST : []);
  b.innerHTML = `<p class="mute">${s4x('Eigene Buttons öffnen einen beliebigen Spielmodus. Du kannst sie hier anlegen, bearbeiten, kopieren, löschen und danach im Drag-and-drop-Editor frei auf dem Bildschirm platzieren.', 'Custom buttons open any game mode. Create, edit, copy and delete them here, then place them freely on screen in the drag-and-drop editor.')}</p>
    <div class="u3form"><h4>${s4Ic('plus', 16)} ${s4x('Neuer Button', 'New button')}</h4><div class="admrow">${u3Fld('bn', s4x('Beschriftung', 'Label'), s4x('Neuer Button', 'New button'), 'text', 'maxlength=30')}
    <label class="u3f">${s4x('Öffnet Modus', 'Opens mode')}<select id="bm">${modes.map(m => `<option>${m}</option>`).join('')}</select></label><button class="btn pri" id="bad" type="button">${s4x('Anlegen', 'Create')}</button></div></div>
    <h4>${s4x('Vorhandene Buttons', 'Existing buttons')} (${L.length})</h4>${L.length ? s4Tbl([s4x('Beschriftung', 'Label'), s4x('Modus', 'Mode'), s4x('Sichtbar', 'Visible'), ''], L.map((x, i) => `<tr><td><input data-t="${i}" value="${s4e(x.txt)}" maxlength="30"></td><td><select data-m="${i}">${modes.map(m => `<option${m === x.mode ? ' selected' : ''}>${m}</option>`).join('')}</select></td><td>${s4Sw('bh' + i, !(u3R()['#u3b_' + x.id] || {}).hide)}</td><td><button class="btn" data-c="${i}" type="button">${s4x('Kopieren', 'Copy')}</button> <button class="btn" data-d="${i}" type="button">${s4Ic('trash', 14)}</button></td></tr>`)) : `<p class="mute">${s4x('Noch keine eigenen Buttons.', 'No custom buttons yet.')}</p>`}
    <div><button class="btn" id="bplace" type="button">${s4Ic('dnd', 16)} ${s4x('Auf dem Hauptmenü platzieren (Editor)', 'Place on main menu (editor)')}</button></div>`;
  b.querySelector('#bad').onclick = () => { const t = b.querySelector('#bn').value.trim(); if (!t) { toast(s4x('Beschriftung fehlt', 'Label missing'), 'bad'); return; } u3Snap(); u3B().push({ id: u3id('b'), txt: t.slice(0, 30), mode: b.querySelector('#bm').value }); u3Persist(); admLog(s4x('Button angelegt: ', 'Button created: ') + t); s4BtnEd(b); };
  b.querySelectorAll('[data-t]').forEach(x => x.onchange = () => { u3B()[+x.dataset.t].txt = x.value.trim().slice(0, 30) || u3B()[+x.dataset.t].txt; u3Persist(); });
  b.querySelectorAll('[data-m]').forEach(x => x.onchange = () => { u3B()[+x.dataset.m].mode = x.value; u3Persist(); });
  L.forEach((x, i) => { const sw = b.querySelector('#bh' + i); if (sw) sw.onchange = () => { const R = u3R(), k = '#u3b_' + x.id; R[k] = Object.assign(R[k] || {}, { hide: sw.checked ? 0 : 1 }); if (!R[k].hide && Object.keys(R[k]).every(q => !R[k][q])) delete R[k]; u3Persist(); }; });
  b.querySelectorAll('[data-c]').forEach(x => x.onclick = () => { const o = u3B()[+x.dataset.c]; u3B().push({ id: u3id('b'), txt: (o.txt + ' 2').slice(0, 30), mode: o.mode }); u3Persist(); s4BtnEd(b); });
  b.querySelectorAll('[data-d]').forEach(x => x.onclick = () => admConfirm(s4x('Button löschen?', 'Delete button?'), () => { const o = u3B()[+x.dataset.d]; delete u3R()['#u3b_' + o.id]; u3B().splice(+x.dataset.d, 1); u3Persist(); s4BtnEd(b); }));
  b.querySelector('#bplace').onclick = () => s4Away(() => { showScreen('main'); renderMain(); setTimeout(() => { if (!U3.on) u3Start(); }, 260); });
}
// Hintergründe: je Bildschirm einfarbig, Verlauf oder Bild (mit Abdunklung)
const S4BG_SCR = [['lang', 'Sprachmenü', 'Language menu'], ['main', 'Hauptmenü', 'Main menu'], ['setup', 'Team-/Fahrer-Menü', 'Team / driver menu'], ['hub', 'Garage / Hub', 'Garage / hub'], ['eco', 'Shop, Profil, Welt', 'Shop, profile, world'], ['tut', 'Tutorial', 'Tutorial'], ['results', 'Ergebnisse', 'Results'], ['pauseOv', 'Pause-Menü', 'Pause menu']];
const s4Bgs = () => jget('s4.bgs', {});
function s4BgCss() {
  let s = document.getElementById('s4bgcss'); if (!s) { s = document.createElement('style'); s.id = 's4bgcss'; document.head.appendChild(s); }
  const B = s4Bgs(), ok = c => /^#[0-9a-f]{6}$/i.test(c || ''), out = [];
  Object.keys(B).forEach(k => { const o = B[k]; if (!o || !o.type || o.type === 'none' || !S4BG_SCR.some(z => z[0] === k)) return; const c1 = ok(o.c1) ? o.c1 : '#101820', c2 = ok(o.c2) ? o.c2 : '#e10600', dark = Math.max(0, Math.min(0.9, +o.dark || 0));
    let bg = ''; if (o.type === 'solid') bg = c1; else if (o.type === 'grad') bg = `linear-gradient(${Math.round(+o.ang || 160)}deg,${c1},${c2})`;
    else if (o.type === 'img' && typeof o.img === 'string' && o.img.indexOf('data:image/') === 0) bg = `linear-gradient(rgba(0,0,0,${dark}),rgba(0,0,0,${dark})),url("${o.img}") center/cover no-repeat`;
    if (bg) out.push(`#${k}{background:${bg}!important}`); });
  s.textContent = out.join('\n');
}
function s4BgEd(b) {
  const B = s4Bgs(); let cur = S4.bgScr || 'main'; if (!S4BG_SCR.some(z => z[0] === cur)) cur = 'main';
  const o = Object.assign({ type: 'none', c1: '#101820', c2: '#e10600', ang: 160, dark: 0.35, img: '' }, B[cur] || {});
  b.innerHTML = `<p class="mute">${s4x('Stelle für jedes Menü einen eigenen Hintergrund ein: einfarbig, Farbverlauf oder eigenes Bild. Änderungen gelten sofort und werden gespeichert. (Beim Hauptmenü liegt die animierte Fahrer-Szene darüber – Bilder dort bitte zusätzlich über Menüfarben → Hintergrund wählen.)', 'Set a background per menu: solid, gradient or your own image. Changes apply instantly and are saved. (On the main menu the animated driver scene sits on top – use the menu colours → background there for images.)')}</p>
    <div class="s4nav">${S4BG_SCR.map(z => `<button class="pill${z[0] === cur ? ' on' : ''}" data-k="${z[0]}" type="button">${s4x(z[1], z[2])}${B[z[0]] && B[z[0]].type !== 'none' ? ' •' : ''}</button>`).join('')}</div>
    <div class="u3form"><div class="admrow"><label class="u3f">${s4x('Art', 'Type')}<select id="bt">${[['none', 'Standard'], ['solid', 'Einfarbig'], ['grad', 'Farbverlauf'], ['img', 'Eigenes Bild']].map(t => `<option value="${t[0]}"${o.type === t[0] ? ' selected' : ''}>${t[1]}</option>`).join('')}</select></label>
    <label class="u3f">${s4x('Farbe 1', 'Colour 1')}<input id="c1" type="color" value="${o.c1}"></label><label class="u3f">${s4x('Farbe 2', 'Colour 2')}<input id="c2" type="color" value="${o.c2}"></label>
    <label class="u3f">${s4x('Winkel', 'Angle')}<input id="an" type="range" min="0" max="360" value="${o.ang}"></label><label class="u3f">${s4x('Abdunklung', 'Darken')}<input id="dk" type="range" min="0" max="90" value="${Math.round(o.dark * 100)}"></label>
    <label class="u3f">${s4x('Bild', 'Image')}<input id="bi" type="file" accept="image/*"></label></div>
    <div id="bpv" class="s4pv" style="height:120px"></div><div class="btns"><button class="btn" id="bshow" type="button">${s4Ic('prev', 16)} ${s4x('Im Spiel ansehen', 'View in game')}</button> <button class="btn" id="brs" type="button">${s4x('Dieses Menü zurücksetzen', 'Reset this menu')}</button></div></div>`;
  const pv = () => { const t = b.querySelector('#bt').value; b.querySelector('#bpv').style.background = t === 'solid' ? b.querySelector('#c1').value : t === 'grad' ? `linear-gradient(${b.querySelector('#an').value}deg,${b.querySelector('#c1').value},${b.querySelector('#c2').value})` : t === 'img' && o.img ? `linear-gradient(rgba(0,0,0,${b.querySelector('#dk').value / 100}),rgba(0,0,0,${b.querySelector('#dk').value / 100})),url(${o.img}) center/cover` : '#222'; };
  const save = () => { o.type = b.querySelector('#bt').value; o.c1 = b.querySelector('#c1').value; o.c2 = b.querySelector('#c2').value; o.ang = +b.querySelector('#an').value; o.dark = b.querySelector('#dk').value / 100; const A = s4Bgs(); A[cur] = o; try { jset('s4.bgs', A); } catch (e) { toast(s4x('Speicher voll', 'Storage full'), 'bad'); } s4BgCss(); pv(); };
  b.querySelectorAll('[data-k]').forEach(x => x.onclick = () => { S4.bgScr = x.dataset.k; s4BgEd(b); });
  ['bt', 'c1', 'c2', 'an', 'dk'].forEach(i => b.querySelector('#' + i).oninput = save);
  b.querySelector('#bi').onchange = e => { const f = e.target.files[0]; if (!f) return; u3Img(f, 1280, 720, d => { o.img = d; b.querySelector('#bt').value = 'img'; save(); admLog(s4x('Hintergrundbild gesetzt: ', 'Background image set: ') + cur); }); };
  b.querySelector('#brs').onclick = () => { const A = s4Bgs(); delete A[cur]; jset('s4.bgs', A); s4BgCss(); s4BgEd(b); };
  b.querySelector('#bshow').onclick = () => { const g = S4SCR().find(z => z[0] === ({ lang: 'lang', main: 'main', setup: 'team', hub: 'garage', eco: 'shop', pauseOv: 'pause' })[cur]); s4Away(g ? g[2] : null); if (!g) setTimeout(() => { const r = document.getElementById('s4ret'); }, 0); };
  pv();
}
// Farben & Schriftarten (global)
const S4FONTS = [['', 'Standard'], ['system-ui,Segoe UI,Arial,sans-serif', 'System Sans'], ['Georgia,Times New Roman,serif', 'Serif'], ['Consolas,Menlo,monospace', 'Monospace'], ['Impact,Haettenschweiler,Arial Narrow Bold,sans-serif', 'Impact'], ['Trebuchet MS,Verdana,sans-serif', 'Trebuchet'], ['Courier New,monospace', 'Courier']];
const s4Glob = () => Object.assign({ ff: '', hf: '', up: false }, jget('s4.glob', {}));
function s4GlobCss() {
  let s = document.getElementById('s4globcss'); if (!s) { s = document.createElement('style'); s.id = 's4globcss'; document.head.appendChild(s); }
  const g = s4Glob(), ok = f => S4FONTS.some(z => z[0] === f), o = [];
  if (g.ff && ok(g.ff)) o.push(`body,button,input,select,textarea{font-family:${g.ff}!important}`); if (g.hf && ok(g.hf)) o.push(`h1,h2,h3,h4,.btn,.pill,.lb{font-family:${g.hf}!important}`); if (g.up) o.push('h1,h2,h3,h4{text-transform:uppercase;letter-spacing:.04em}');
  s.textContent = o.join('\n');
}
function s4FontEd(b) {
  const m = themeGet(), g = s4Glob(), acc = /^#[0-9a-f]{6}$/i.test(m.accent) ? m.accent : (MTHEMES.find(t => t.id === m.theme) || MTHEMES[0]).acc;
  b.innerHTML = `<p class="mute">${s4x('Globale Menüfarben und Schriftarten – wirkt auf alle Menüs, Hauptmenü, Pause-Menü und dieses Owner-Menü.', 'Global menu colours and fonts – applies to all menus, main menu, pause menu and this owner menu.')}</p>
    <div class="u3form"><h4>${s4x('Farben', 'Colours')}</h4><div class="admrow"><label class="u3f">${s4x('Farbschema', 'Colour scheme')}<select id="ft">${MTHEMES.map(t => `<option value="${t.id}"${m.theme === t.id ? ' selected' : ''}>${t.name || t.id}</option>`).join('')}</select></label>
    <label class="u3f">${s4x('Akzentfarbe', 'Accent colour')}<input id="fa" type="color" value="${acc}"></label><label class="u3f">${s4x('Animationen', 'Animations')}${s4Sw('fan', m.anim)}</label></div>
    <h4>${s4x('Schriftarten', 'Fonts')}</h4><div class="admrow"><label class="u3f">${s4x('Text', 'Text')}<select id="ff">${S4FONTS.map(f => `<option value="${s4e(f[0])}"${g.ff === f[0] ? ' selected' : ''}>${f[1]}</option>`).join('')}</select></label>
    <label class="u3f">${s4x('Überschriften & Buttons', 'Headings & buttons')}<select id="hf">${S4FONTS.map(f => `<option value="${s4e(f[0])}"${g.hf === f[0] ? ' selected' : ''}>${f[1]}</option>`).join('')}</select></label><label class="u3f">${s4x('Überschriften groß', 'Uppercase headings')}${s4Sw('fup', g.up)}</label></div>
    <div class="btns"><button class="btn" id="frs" type="button">${s4x('Auf Standard zurücksetzen', 'Reset to defaults')}</button></div></div>
    <div class="s4pv" style="padding:16px"><h3 style="margin:0 0 8px">${s4x('Vorschau', 'Preview')}</h3><button class="btn pri" type="button">${s4x('Beispiel-Button', 'Sample button')}</button> <button class="btn" type="button">${s4x('Zweiter Button', 'Second button')}</button></div>`;
  const sv = () => { const mm = themeGet(); mm.theme = b.querySelector('#ft').value; mm.accent = b.querySelector('#fa').value; mm.anim = b.querySelector('#fan').checked; themeSave(); themeApply(); const G = { ff: b.querySelector('#ff').value, hf: b.querySelector('#hf').value, up: b.querySelector('#fup').checked }; jset('s4.glob', G); s4GlobCss(); };
  ['ft', 'fa', 'fan', 'ff', 'hf', 'fup'].forEach(i => b.querySelector('#' + i).onchange = sv);
  b.querySelector('#ft').onchange = () => { const mm = themeGet(); mm.theme = b.querySelector('#ft').value; mm.accent = ''; themeSave(); themeApply(); s4FontEd(b); };
  b.querySelector('#frs').onclick = () => { const mm = themeGet(); mm.accent = ''; themeSave(); themeApply(); jset('s4.glob', {}); s4GlobCss(); s4FontEd(b); };
}
function s4Dnd(b) {
  b.innerHTML = `<p class="mute">${s4x('Drag-and-drop: Starte den Editor in einem beliebigen Menü. Alle Elemente lassen sich direkt mit der Maus verschieben und in der Größe ändern.', 'Drag and drop: start the editor in any menu. Elements can be moved and resized directly with the mouse.')}</p>
    <div class="s4steps">${[[s4x('Klick', 'Click'), s4x('Element auswählen (roter Rahmen)', 'select element (red frame)')], [s4x('Ziehen', 'Drag'), s4x('Element verschieben', 'move element')], [s4x('Ecke ziehen', 'Drag corner'), s4x('Größe ändern', 'resize')], [s4x('Panel rechts', 'Right panel'), s4x('Farbe, Schrift, Rahmen, Transparenz, Animation', 'colour, font, border, opacity, animation')], ['Strg+Z / Strg+Y', s4x('Rückgängig / Wiederholen', 'Undo / redo')], [s4x('Fertig', 'Done'), s4x('speichert und bringt dich hierher zurück', 'saves and brings you back here')]].map(x => `<div class="s4step"><b>${x[0]}</b><span>${x[1]}</span></div>`).join('')}</div>
    <div class="s4tiles">${S4SCR().map((g, i) => `<button class="s4tile" data-g="${i}" type="button">${s4Ic('dnd', 22)}<b>${g[1]}</b><small>${s4x('Drag-and-drop starten', 'Start drag and drop')}</small></button>`).join('')}</div>`;
  b.querySelectorAll('[data-g]').forEach(x => x.onclick = () => { const g = S4SCR()[+x.dataset.g]; s4Away(g[2]); setTimeout(() => { if (!U3.on) u3Start(); }, g[0] === 'pause' ? 1900 : 260); });
}
function s4Prev(b) {
  b.innerHTML = `<p class="mute">${s4x('Live-Vorschau: Öffnet ein Menü im Spiel mit allen aktuellen Einstellungen (Layout, Hintergründe, Farben, aktive Mods) – ohne Editor. Der Knopf unten links bringt dich zurück.', 'Live preview: opens a menu in the game with all current settings (layout, backgrounds, colours, active mods) – without the editor. The button at the bottom left brings you back.')}</p>
    <div class="s4tiles">${S4SCR().map((g, i) => `<button class="s4tile" data-g="${i}" type="button">${s4Ic('prev', 22)}<b>${g[1]}</b><small>${s4x('Vorschau', 'Preview')}</small></button>`).join('')}</div>`;
  b.querySelectorAll('[data-g]').forEach(x => x.onclick = () => { const g = S4SCR()[+x.dataset.g]; s4Away(g[2]); setTimeout(() => { try { s4RetBtn(); } catch (e) { /* */ } }, 300); });
}
function s4Layers(b) {
  const R = u3R(), keys = Object.keys(R), btns = u3B(), desc = r => { const p = []; if (r.tx || r.ty) p.push('↔ ' + (r.tx || 0) + '/' + (r.ty || 0)); if (r.w || r.h) p.push('⤢ ' + (r.w || 'auto') + '×' + (r.h || 'auto')); if (r.bg) p.push('bg ' + r.bg); if (r.color) p.push('Text ' + r.color); if (r.ff) p.push(r.ff.split(',')[0]); if (r.fs) p.push(r.fs + 'px'); if (r.op !== '' && r.op != null) p.push('α ' + r.op); if (r.an) p.push('anim'); if (r.txt) p.push('„' + String(r.txt).slice(0, 14) + '“'); return p.join(' · '); };
  b.innerHTML = `<p class="mute">${s4x('Jede Anpassung ist eine Ebene. Hier blendest du Ebenen aus, sperrst sie gegen versehentliches Verschieben, benennst sie um, suchst sie im Spiel oder löschst sie.', 'Every customisation is a layer. Hide layers here, lock them against accidental moving, rename, locate them in the game or delete them.')}</p>
    <div class="admgrid">${s4Card(s4x('Ebenen', 'Layers'), keys.length)}${s4Card(s4x('Eigene Buttons', 'Custom buttons'), btns.length)}${s4Card(s4x('Ausgeblendet', 'Hidden'), keys.filter(k => R[k].hide).length)}${s4Card(s4x('Gesperrt', 'Locked'), keys.filter(k => R[k].lock).length)}</div>
    ${keys.length ? s4Tbl([s4x('Name / Selektor', 'Name / selector'), s4x('Änderungen', 'Changes'), s4x('Sichtbar', 'Visible'), s4x('Gesperrt', 'Locked'), ''], keys.map((k, i) => `<tr><td><input data-n="${i}" value="${s4e(R[k].name || '')}" placeholder="${s4e(k.length > 36 ? k.slice(0, 33) + '…' : k)}" maxlength="40"><small class="mute"> ${s4e(k.length > 40 ? k.slice(0, 38) + '…' : k)}</small></td><td>${s4e(desc(R[k]))}</td><td>${s4Sw('lv' + i, !R[k].hide)}</td><td>${s4Sw('ll' + i, !!R[k].lock)}</td><td><button class="btn" data-f="${i}" type="button">${s4Ic('search', 14)}</button> <button class="btn" data-d="${i}" type="button">${s4Ic('trash', 14)}</button></td></tr>`)) : `<p class="mute">${s4x('Noch keine Ebenen. Starte den UI-Editor und ändere ein Element.', 'No layers yet. Start the UI editor and change an element.')}</p>`}`;
  const upd = () => { u3Persist(); };
  keys.forEach((k, i) => { const v = b.querySelector('#lv' + i), l = b.querySelector('#ll' + i); if (v) v.onchange = () => { u3Snap(); R[k].hide = v.checked ? 0 : 1; upd(); }; if (l) l.onchange = () => { R[k].lock = l.checked ? 1 : 0; upd(); }; });
  b.querySelectorAll('[data-n]').forEach(x => x.onchange = () => { R[keys[+x.dataset.n]].name = x.value.trim().slice(0, 40); upd(); });
  b.querySelectorAll('[data-f]').forEach(x => x.onclick = () => { let el = null; try { el = document.querySelector(keys[+x.dataset.f]); } catch (e) { /* */ } if (el && el.offsetParent !== null) { el.scrollIntoView({ block: 'center' }); const o0 = el.style.outline; el.style.outline = '3px solid #ff0'; setTimeout(() => el.style.outline = o0, 1500); } else toast(s4x('Element ist auf dem aktuellen Bildschirm nicht sichtbar – öffne das passende Menü über „Live-Vorschau“.', 'Element not visible on the current screen – open the matching menu via “Live preview”.'), 'warn'); });
  b.querySelectorAll('[data-d]').forEach(x => x.onclick = () => admConfirm(s4x('Ebene löschen?', 'Delete layer?'), () => { u3Snap(); delete R[keys[+x.dataset.d]]; upd(); s4Layers(b); }));
}
// Designvorlagen (komplette Gestaltungen auf einen Klick)
const S4TPL = [
  { id: 'red', n: 'Klassisch Rot', e: 'Classic red', acc: '#e10600', ff: '', hf: '', up: false, bgs: {} },
  { id: 'blue', n: 'Nacht-Blau', e: 'Night blue', acc: '#3aa0ff', ff: 'system-ui,Segoe UI,Arial,sans-serif', hf: '', up: true, bgs: { lang: { type: 'grad', c1: '#050b1a', c2: '#0e3a6b', ang: 160 }, pauseOv: { type: 'grad', c1: '#050b1a', c2: '#0a2a52', ang: 200 } } },
  { id: 'neon', n: 'Neon-Grün', e: 'Neon green', acc: '#39ff88', ff: 'Consolas,Menlo,monospace', hf: 'Consolas,Menlo,monospace', up: true, bgs: { lang: { type: 'solid', c1: '#04120a' }, setup: { type: 'grad', c1: '#04120a', c2: '#0b3a22', ang: 140 } } },
  { id: 'gold', n: 'Gold-Champion', e: 'Gold champion', acc: '#f5c542', ff: '', hf: 'Georgia,Times New Roman,serif', up: true, bgs: { lang: { type: 'grad', c1: '#120d02', c2: '#4a3608', ang: 150 }, results: { type: 'grad', c1: '#120d02', c2: '#3a2b06', ang: 170 } } },
  { id: 'sunset', n: 'Sonnenuntergang', e: 'Sunset', acc: '#ff7a3d', ff: '', hf: 'Trebuchet MS,Verdana,sans-serif', up: false, bgs: { lang: { type: 'grad', c1: '#1b0a2a', c2: '#a8321a', ang: 170 }, setup: { type: 'grad', c1: '#1b0a2a', c2: '#7a2a1a', ang: 160 }, pauseOv: { type: 'grad', c1: '#1b0a2a', c2: '#5a1e1a', ang: 190 } } },
  { id: 'carbon', n: 'Carbon-Weiß', e: 'Carbon white', acc: '#e8e8ee', ff: 'system-ui,Segoe UI,Arial,sans-serif', hf: 'Impact,Haettenschweiler,Arial Narrow Bold,sans-serif', up: true, bgs: { lang: { type: 'solid', c1: '#0c0c0e' }, setup: { type: 'solid', c1: '#121214' } } }
];
function s4Tpl(b) {
  b.innerHTML = `<p class="mute">${s4x('Designvorlagen setzen Akzentfarbe, Schriftarten und Menühintergründe auf einen Klick. Vor dem Anwenden wird automatisch ein Wiederherstellungspunkt angelegt.', 'Design templates set accent colour, fonts and menu backgrounds in one click. A restore point is created automatically before applying.')}</p>
    <div class="s4tiles">${S4TPL.map(t => `<div class="s4tile s4tpl" style="border-color:${t.acc}"><b style="color:${t.acc}">${s4x(t.n, t.e)}</b><div class="s4sw3">${[t.acc, ...(Object.values(t.bgs)[0] ? [Object.values(t.bgs)[0].c1, Object.values(t.bgs)[0].c2 || Object.values(t.bgs)[0].c1] : ['#111', '#222'])].map(c => `<i style="background:${c}"></i>`).join('')}</div><button class="btn" data-t="${t.id}" type="button">${s4x('Anwenden', 'Apply')}</button></div>`).join('')}</div>
    <h4>${s4x('Eigene Designs', 'Own designs')}</h4><div class="admrow"><label class="u3f">${s4x('Aktuelles Design speichern als', 'Save current design as')}<input id="tn" value="${s4x('Mein Design', 'My design')}" maxlength="40"></label><button class="btn pri" id="tsv" type="button">${s4Ic('save', 16)} ${s4x('Speichern', 'Save')}</button></div>
    ${(() => { const D = jget('s4.designs', {}), k = Object.keys(D); return k.length ? s4Tbl([s4x('Design', 'Design'), s4x('Akzent', 'Accent'), ''], k.map(n => `<tr><td>${s4e(n)}</td><td><i style="display:inline-block;width:18px;height:18px;border-radius:4px;background:${/^#[0-9a-f]{6}$/i.test(D[n].acc) ? D[n].acc : '#888'}"></i></td><td><button class="btn" data-a="${s4e(n)}" type="button">${s4x('Anwenden', 'Apply')}</button> <button class="btn" data-x="${s4e(n)}" type="button">${s4Ic('trash', 14)}</button></td></tr>`)) : `<p class="mute">${s4x('Noch keine eigenen Designs.', 'No own designs yet.')}</p>`; })()}`;
  const apply = t => { s4AutoSnap(s4x('Vor Designvorlage', 'Before design template')); const m = themeGet(); m.accent = t.acc; themeSave(); themeApply(); jset('s4.glob', { ff: t.ff, hf: t.hf, up: t.up }); jset('s4.bgs', JSON.parse(JSON.stringify(t.bgs || {}))); s4GlobCss(); s4BgCss(); admLog(s4x('Designvorlage angewendet', 'Design template applied')); toast(s4x('Design angewendet', 'Design applied'), 'ok'); s4Tpl(b); };
  b.querySelectorAll('[data-t]').forEach(x => x.onclick = () => apply(S4TPL.find(t => t.id === x.dataset.t)));
  b.querySelector('#tsv').onclick = () => { const n = b.querySelector('#tn').value.trim().slice(0, 40); if (!n) return; const g = s4Glob(), m = themeGet(), D = jget('s4.designs', {}); D[n] = { acc: /^#[0-9a-f]{6}$/i.test(m.accent) ? m.accent : (MTHEMES.find(t => t.id === m.theme) || MTHEMES[0]).acc, ff: g.ff, hf: g.hf, up: g.up, bgs: JSON.parse(JSON.stringify(s4Bgs())) }; try { jset('s4.designs', D); toast(s4x('Design gespeichert', 'Design saved'), 'ok'); } catch (e) { toast(s4x('Speicher voll', 'Storage full'), 'bad'); } s4Tpl(b); };
  b.querySelectorAll('[data-a]').forEach(x => x.onclick = () => apply(jget('s4.designs', {})[x.dataset.a]));
  b.querySelectorAll('[data-x]').forEach(x => x.onclick = () => admConfirm(s4x('Design löschen?', 'Delete design?'), () => { const D = jget('s4.designs', {}); delete D[x.dataset.x]; jset('s4.designs', D); s4Tpl(b); }));
}
// Automatische Wiederherstellungspunkte der UI-Gestaltung
function s4AutoSnap(label) {
  const A = jget('s4.snaps', []), cur = JSON.stringify({ r: u3R(), b: u3B(), bg: s4Bgs(), g: s4Glob(), th: themeGet() });
  if (A.length && A[0].s === cur) return; A.unshift({ t: Date.now(), l: label || '', s: cur }); while (A.length > 12) A.pop(); try { jset('s4.snaps', A); } catch (e) { /* voll */ }
}
function s4SaveRest(b) {
  const L = jget('u3.layouts', {}), n = Object.keys(L), A = jget('s4.snaps', []);
  b.innerHTML = `<div class="admgrid">${s4Card(s4x('Angepasste Elemente', 'Customised elements'), Object.keys(u3R()).length)}${s4Card(s4x('Gespeicherte Layouts', 'Saved layouts'), n.length)}${s4Card(s4x('Wiederherstellungspunkte', 'Restore points'), A.length)}</div>
    <div class="admrow"><label class="u3f">${s4x('Layout speichern als', 'Save layout as')}<input id="ln" value="${s4x('Mein Layout', 'My layout')}" maxlength="40"></label><button class="btn pri" id="lsv" type="button">${s4Ic('save', 16)} ${s4x('Layout speichern', 'Save layout')}</button><button class="btn" id="lpt" type="button">${s4x('Wiederherstellungspunkt anlegen', 'Create restore point')}</button></div>
    <h4>${s4x('Gespeicherte Layouts', 'Saved layouts')}</h4>${n.length ? s4Tbl([s4x('Name', 'Name'), s4x('Elemente', 'Elements'), ''], n.map(k => `<tr><td>${s4e(k)}</td><td>${Object.keys(L[k].rules || {}).length}</td><td><button class="btn" data-l="${s4e(k)}" type="button">${s4x('Laden', 'Load')}</button> <button class="btn" data-e="${s4e(k)}" type="button">${s4Ic('down', 14)}</button> <button class="btn" data-x="${s4e(k)}" type="button">${s4Ic('trash', 14)}</button></td></tr>`)) : `<p class="mute">${s4x('Noch keine Layouts.', 'No layouts yet.')}</p>`}
    <h4>${s4x('Wiederherstellungspunkte (automatisch bei Editor-Ende und vor Vorlagen)', 'Restore points (automatic on editor close and before templates)')}</h4>${A.length ? s4Tbl([s4x('Zeit', 'Time'), s4x('Anlass', 'Reason'), ''], A.map((x, i) => `<tr><td>${s4Fmt(x.t)}</td><td>${s4e(x.l)}</td><td><button class="btn" data-r="${i}" type="button">${s4x('Wiederherstellen', 'Restore')}</button></td></tr>`)) : `<p class="mute">${s4x('Noch keine.', 'None yet.')}</p>`}
    <h4>${s4x('Import / Export', 'Import / export')}</h4><textarea id="lio" rows="3" style="width:100%" placeholder="Layout-JSON"></textarea><div class="btns"><button class="btn" id="lex" type="button">${s4Ic('down', 16)} ${s4x('Aktuelles Layout exportieren', 'Export current layout')}</button> <button class="btn" id="lim" type="button">${s4Ic('up', 16)} ${s4x('Importieren', 'Import')}</button> <button class="btn" id="lclr" type="button">${s4x('Alles zurücksetzen', 'Reset everything')}</button></div>`;
  b.querySelector('#lsv').onclick = () => { const k = b.querySelector('#ln').value.trim().slice(0, 40); if (!k) return; const M = jget('u3.layouts', {}); M[k] = { rules: JSON.parse(JSON.stringify(u3R())), btns: JSON.parse(JSON.stringify(u3B())) }; jset('u3.layouts', M); admLog(s4x('Layout gespeichert: ', 'Layout saved: ') + k); s4SaveRest(b); };
  b.querySelector('#lpt').onclick = () => { s4AutoSnap(s4x('Manuell', 'Manual')); s4SaveRest(b); };
  b.querySelectorAll('[data-l]').forEach(x => x.onclick = () => { s4AutoSnap(s4x('Vor Layout laden', 'Before loading layout')); const l = L[x.dataset.l]; U3.rules = JSON.parse(JSON.stringify(l.rules || {})); U3.btns = JSON.parse(JSON.stringify(l.btns || [])); u3Persist(); toast(s4x('Layout geladen', 'Layout loaded'), 'ok'); s4SaveRest(b); });
  b.querySelectorAll('[data-e]').forEach(x => x.onclick = () => { const t = JSON.stringify(L[x.dataset.e]); b.querySelector('#lio').value = t; s4Dl('layout-' + x.dataset.e + '.json', t); });
  b.querySelectorAll('[data-x]').forEach(x => x.onclick = () => admConfirm(s4x('Layout löschen?', 'Delete layout?'), () => { const M = jget('u3.layouts', {}); delete M[x.dataset.x]; jset('u3.layouts', M); s4SaveRest(b); }));
  b.querySelectorAll('[data-r]').forEach(x => x.onclick = () => admConfirm(s4x('Diesen Stand wiederherstellen?', 'Restore this state?'), () => { const o = JSON.parse(A[+x.dataset.r].s); U3.rules = o.r; U3.btns = o.b; u3Persist(); jset('s4.bgs', o.bg || {}); jset('s4.glob', o.g || {}); try { Object.assign(themeGet(), o.th); themeSave(); themeApply(); } catch (e) { /* */ } s4BgCss(); s4GlobCss(); toast(s4x('Wiederhergestellt', 'Restored'), 'ok'); s4SaveRest(b); }));
  b.querySelector('#lex').onclick = () => { const t = JSON.stringify({ rules: u3R(), btns: u3B() }); b.querySelector('#lio').value = t; s4Dl('layout-aktuell.json', t); };
  b.querySelector('#lim').onclick = () => { try { const o = JSON.parse(b.querySelector('#lio').value); if (!o || typeof o.rules !== 'object') throw new Error(s4x('Kein gültiges Layout', 'Not a valid layout')); s4AutoSnap(s4x('Vor Import', 'Before import')); U3.rules = o.rules; U3.btns = Array.isArray(o.btns) ? o.btns : []; u3Persist(); toast(s4x('Importiert', 'Imported'), 'ok'); s4SaveRest(b); } catch (e) { toast(String(e.message || e), 'bad'); } };
  b.querySelector('#lclr').onclick = () => admConfirm(s4x('Alle UI-Anpassungen löschen (Wiederherstellungspunkt wird angelegt)?', 'Delete all UI customisations (a restore point is created)?'), () => { s4AutoSnap(s4x('Vor Zurücksetzen', 'Before reset')); U3.rules = {}; U3.btns = []; u3Persist(); jset('s4.bgs', {}); jset('s4.glob', {}); s4BgCss(); s4GlobCss(); s4SaveRest(b); });
}

// ======================================== DATABASE STUDIO ========================================
function s4Db(b, tab) { u3dbTab = tab; u3dbHide = true; u3Db(b); }
const S4DBK = ['adm.drv', 'adm.team', 'adm.trk', 'u3.profiles', 'u3.rules', 'u3.btns', 'u3.layouts', 'loc.ov', 'loc.langs', 'hist', 's4.mods', 's4.bgs', 's4.glob', 's4.designs'];
function s4DbSnap(name) {
  const o = { id: u3id('d'), t: Date.now(), n: name || 'Backup', d: {} }; S4DBK.forEach(k => { const v = store.get(k, null); if (v != null) o.d[k] = v; });
  const A = jget('s4.dbbak', []); A.unshift(o); while (A.length > 8) A.pop(); try { jset('s4.dbbak', A); admLog(s4x('Datenbank-Backup: ', 'Database backup: ') + o.n); } catch (e) { toast(s4x('Speicher voll – ältere Backups löschen oder exportieren', 'Storage full – delete older backups or export'), 'bad'); } return o;
}
function s4DbBak(b) {
  const A = jget('s4.dbbak', []);
  b.innerHTML = `<p class="mute">${s4x('Datenbank-Backups sichern alle Änderungen an Fahrern, Teams, Strecken, Profilen, Übersetzungen, Renn-Historie, UI-Layouts und Mods. Vor jeder Wiederherstellung wird automatisch ein Sicherheits-Backup erstellt.', 'Database backups store all edits to drivers, teams, tracks, profiles, translations, race history, UI layouts and mods. A safety backup is created automatically before every restore.')}</p>
    <div class="admrow"><label class="u3f">${s4x('Name', 'Name')}<input id="dn" value="${s4x('Backup', 'Backup')} ${new Date().toLocaleDateString()}" maxlength="40"></label><button class="btn pri" id="dnew" type="button">${s4Ic('shield', 16)} ${s4x('Backup erstellen', 'Create backup')}</button><label class="btn">${s4Ic('up', 16)} ${s4x('Backup-Datei importieren', 'Import backup file')}<input id="dimp" type="file" accept=".json" hidden></label></div>
    ${A.length ? s4Tbl([s4x('Name', 'Name'), s4x('Zeit', 'Time'), s4x('Größe', 'Size'), ''], A.map((x, i) => `<tr><td>${s4e(x.n)}</td><td>${s4Fmt(x.t)}</td><td>${(JSON.stringify(x).length / 1024).toFixed(0)} KB</td><td><button class="btn" data-r="${i}" type="button">${s4x('Wiederherstellen', 'Restore')}</button> <button class="btn" data-e="${i}" type="button">${s4Ic('down', 14)}</button> <button class="btn" data-x="${i}" type="button">${s4Ic('trash', 14)}</button></td></tr>`)) : `<p class="mute">${s4x('Noch keine Datenbank-Backups.', 'No database backups yet.')}</p>`}`;
  b.querySelector('#dnew').onclick = () => { s4DbSnap(b.querySelector('#dn').value.trim() || 'Backup'); s4DbBak(b); };
  b.querySelector('#dimp').onchange = e => { const f = e.target.files[0]; if (!f) return; s4Rd(f, t => { try { const o = JSON.parse(t); if (!o || typeof o.d !== 'object' || !o.n) throw new Error(s4x('Keine gültige Backup-Datei', 'Not a valid backup file')); const A2 = jget('s4.dbbak', []); o.id = u3id('d'); const clean = {}; S4DBK.forEach(k => { if (typeof o.d[k] === 'string') clean[k] = o.d[k]; }); o.d = clean; A2.unshift(o); while (A2.length > 8) A2.pop(); jset('s4.dbbak', A2); toast(s4x('Backup importiert', 'Backup imported'), 'ok'); s4DbBak(b); } catch (er) { toast(String(er.message || er), 'bad'); } }); };
  b.querySelectorAll('[data-r]').forEach(x => x.onclick = () => admConfirm(s4x('Datenbank aus diesem Backup wiederherstellen? (Seite wird neu geladen)', 'Restore database from this backup? (page reloads)'), () => { const o = A[+x.dataset.r]; s4DbSnap(s4x('Sicherheits-Backup vor Wiederherstellung', 'Safety backup before restore')); S4DBK.forEach(k => { if (typeof o.d[k] === 'string') store.set(k, o.d[k]); else try { localStorage.removeItem('gp.' + k); } catch (e) { /* */ } }); admLog(s4x('Datenbank wiederhergestellt: ', 'Database restored: ') + o.n); setTimeout(() => location.reload(), 300); }));
  b.querySelectorAll('[data-e]').forEach(x => x.onclick = () => s4Dl('db-backup-' + A[+x.dataset.e].id + '.json', JSON.stringify(A[+x.dataset.e])));
  b.querySelectorAll('[data-x]').forEach(x => x.onclick = () => admConfirm(s4x('Backup löschen?', 'Delete backup?'), () => { const B = jget('s4.dbbak', []); B.splice(+x.dataset.x, 1); jset('s4.dbbak', B); s4DbBak(b); }));
}

// ======================================== DEVELOPMENT CENTER ========================================
function s4Stor() {
  const rows = []; let total = 0; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i), v = localStorage.getItem(k) || ''; const sz = (k.length + v.length) * 2; total += sz; rows.push({ k: k.indexOf('gp.') === 0 ? k.slice(3) : k, sz }); } } catch (e) { /* */ }
  rows.sort((a, b) => b.sz - a.sz); return { rows, total };
}
function s4DevOv(b) {
  const M = (typeof s4Mods === 'function' ? s4Mods() : []), on = M.filter(m => m.on), cf = (typeof s4Open === 'function' ? s4Open() : []), st = s4Stor(), log = admGet('adm.log', []).slice(0, 6), er = jget('err.log', []);
  b.innerHTML = `<div class="admgrid">${s4Card(s4x('Version', 'Version'), GAME_VER)}${s4Card(s4x('Fahrer / Teams', 'Drivers / teams'), TEAMS.reduce((a, t) => a + t.drivers.length, 0) + ' / ' + TEAMS.length)}${s4Card(s4x('Strecken', 'Tracks'), TRACKS.length)}
    ${s4Card(s4x('Mods', 'Mods'), M.length, on.length + ' ' + s4x('aktiv', 'active'))}${s4Card(s4x('Mod-Konflikte', 'Mod conflicts'), cf.length)}${s4Card(s4x('UI-Ebenen', 'UI layers'), Object.keys(u3R()).length)}${s4Card(s4x('Eigene Buttons', 'Custom buttons'), u3B().length)}
    ${s4Card(s4x('Layouts / Designs', 'Layouts / designs'), Object.keys(jget('u3.layouts', {})).length + ' / ' + Object.keys(jget('s4.designs', {})).length)}${s4Card(s4x('Profile', 'Profiles'), (jget('u3.profiles', { d: [], t: [] }).d || []).length + (jget('u3.profiles', { d: [], t: [] }).t || []).length)}
    ${s4Card(s4x('Datenbank-Backups', 'Database backups'), jget('s4.dbbak', []).length)}${s4Card(s4x('Speicher', 'Storage'), (st.total / 1024).toFixed(0) + ' KB', (st.total / 5242880 * 100).toFixed(1) + ' % ' + s4x('von ~5 MB', 'of ~5 MB'))}${s4Card(s4x('Fehler im Protokoll', 'Errors logged'), er.length)}</div>
    <h4>${s4x('Schnellzugriff', 'Quick access')}</h4><div class="s4quick">${[['mods', 'lib', 'mod', 'Mod-Bibliothek', 'Mod library'], ['vis', 'menu', 'vis', 'Menü-Editor', 'Menu editor'], ['dbs', 'drivers', 'db', 'Datenbank', 'Database'], ['dev', 'diag', 'activity', 'Diagnose', 'Diagnosis'], ['dev', 'bak', 'shield', 'Backups', 'Backups'], ['mods', 'conf', 'alert', 'Konflikte', 'Conflicts']].map(q => `<button class="btn" data-q="${q[0]}:${q[1]}" type="button">${s4Ic(q[2], 16)} ${s4x(q[3], q[4])}</button>`).join('')}</div>
    <h4>${s4x('Letzte Änderungen', 'Recent changes')}</h4>${s4Tbl([s4x('Zeit', 'Time'), s4x('Aktion', 'Action')], log.map(x => `<tr><td>${s4Fmt(x.t)}</td><td>${s4e(x.a)}</td></tr>`))}`;
  b.querySelectorAll('[data-q]').forEach(x => x.onclick = () => { const p = x.dataset.q.split(':'); s4Nav(p[0], p[1]); });
}
function s4DevCh(b) {
  const l = admGet('adm.log', []); let q = '';
  const draw = () => { const f = l.filter(x => !q || (x.a + ' ' + (x.u || '')).toLowerCase().includes(q)).slice(0, 120); b.querySelector('#clx').innerHTML = s4Tbl([s4x('Zeit', 'Time'), s4x('Aktion', 'Action'), s4x('Details', 'Details')], f.map(x => `<tr><td>${s4Fmt(x.t)}</td><td>${s4e(x.a)}</td><td>${s4e([x.u, x.r, x.from != null ? x.from + ' → ' + x.to : ''].filter(Boolean).join(' · '))}</td></tr>`)); };
  b.innerHTML = `<div class="admrow"><label class="u3f">${s4x('Filter', 'Filter')}<input id="clq" placeholder="${s4x('Suchbegriff', 'Search term')}"></label><button class="btn" id="clx2" type="button">${s4Ic('down', 14)} ${s4x('Als Datei exportieren', 'Export as file')}</button></div><div id="clx"></div>`;
  b.querySelector('#clq').oninput = e => { q = e.target.value.toLowerCase(); draw(); }; b.querySelector('#clx2').onclick = () => s4Dl('aenderungen.json', JSON.stringify(l)); draw();
}
function s4DevMods(b, onlyOn) {
  const M = s4Mods().filter(m => !onlyOn || m.on);
  b.innerHTML = `<p class="mute">${onlyOn ? s4x('Diese Mods sind gerade im Spiel aktiv (nach Priorität angewendet).', 'These mods are currently active in the game (applied by priority).') : s4x('Alle installierten Mods.', 'All installed mods.')}</p>
    ${M.length ? s4Tbl([s4x('Name', 'Name'), s4x('Typ', 'Type'), s4x('Autor', 'Author'), 'Prio', s4x('Aktiv', 'Active')], M.map(m => `<tr><td>${s4e(m.name)}</td><td>${s4e(m.type)}</td><td>${s4e(m.author || '')}</td><td>${m.prio}</td><td>${m.on ? '✅' : '—'}</td></tr>`)) : `<p class="mute">${s4x('Keine Mods.', 'No mods.')}</p>`}<div class="btns"><button class="btn pri" id="gm" type="button">${s4Ic('mod', 16)} ${s4x('Zum Mod Manager', 'Go to mod manager')}</button></div>`;
  b.querySelector('#gm').onclick = () => s4Nav('mods', 'lib');
}
function s4DevDes(b) {
  const L = jget('u3.layouts', {}), D = jget('s4.designs', {}), ML = (typeof s4Mods === 'function' ? s4Mods().filter(m => m.type === 'menu') : []);
  b.innerHTML = `<h4>${s4x('Layouts', 'Layouts')} (${Object.keys(L).length})</h4>${Object.keys(L).length ? s4Tbl([s4x('Name', 'Name'), s4x('Elemente', 'Elements'), s4x('Buttons', 'Buttons')], Object.keys(L).map(k => `<tr><td>${s4e(k)}</td><td>${Object.keys(L[k].rules || {}).length}</td><td>${(L[k].btns || []).length}</td></tr>`)) : '<p class="mute">—</p>'}
    <h4>${s4x('Designs', 'Designs')} (${Object.keys(D).length})</h4>${Object.keys(D).length ? s4Tbl([s4x('Name', 'Name'), s4x('Akzent', 'Accent')], Object.keys(D).map(k => `<tr><td>${s4e(k)}</td><td><i style="display:inline-block;width:18px;height:18px;border-radius:4px;background:${/^#[0-9a-f]{6}$/i.test(D[k].acc) ? D[k].acc : '#888'}"></i></td></tr>`)) : '<p class="mute">—</p>'}
    <h4>${s4x('Menü-Mods', 'Menu mods')} (${ML.length})</h4>${ML.length ? s4Tbl([s4x('Name', 'Name'), s4x('Aktiv', 'Active')], ML.map(m => `<tr><td>${s4e(m.name)}</td><td>${m.on ? '✅' : '—'}</td></tr>`)) : '<p class="mute">—</p>'}<div class="btns"><button class="btn" id="g1" type="button">${s4x('Layouts verwalten', 'Manage layouts')}</button> <button class="btn" id="g2" type="button">${s4x('Designvorlagen', 'Design templates')}</button></div>`;
  b.querySelector('#g1').onclick = () => s4Nav('vis', 'save'); b.querySelector('#g2').onclick = () => s4Nav('vis', 'tpl');
}
function s4DevDb(b) {
  let bad = 0, json = 0; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.indexOf('gp.') !== 0) continue; const v = localStorage.getItem(k); if (v && (v[0] === '{' || v[0] === '[')) { json++; try { JSON.parse(v); } catch (e) { bad++; } } } } catch (e) { /* */ }
  const ov = k => Object.keys(admGet(k, {})).length, dup = u3Dups(), h = (typeof histGet === 'function' ? histGet() : []), pr = jget('u3.profiles', { d: [], t: [] });
  b.innerHTML = `<div class="admgrid">${s4Card(s4x('Fahrer', 'Drivers'), TEAMS.reduce((a, t) => a + t.drivers.length, 0), ov('adm.drv') + ' ' + s4x('bearbeitet', 'edited'))}${s4Card('Teams', TEAMS.length, ov('adm.team') + ' ' + s4x('bearbeitet', 'edited'))}${s4Card(s4x('Strecken', 'Tracks'), TRACKS.length, ov('adm.trk') + ' ' + s4x('bearbeitet', 'edited'))}
    ${s4Card(s4x('Rennen gespeichert', 'Races saved'), h.length)}${s4Card(s4x('Profile', 'Profiles'), (pr.d || []).length + (pr.t || []).length)}${s4Card(s4x('Übersetzungs-Overrides', 'Translation overrides'), Object.keys(jget('loc.ov', {})).reduce((a, k) => a + Object.keys(jget('loc.ov', {})[k] || {}).length, 0), (jget('loc.langs', []).length) + ' ' + s4x('eigene Sprachen', 'custom languages'))}
    ${s4Card(s4x('JSON-Einträge', 'JSON entries'), json, bad ? '⚠ ' + bad + ' ' + s4x('beschädigt', 'corrupt') : '✅ ' + s4x('alle gültig', 'all valid'))}${s4Card(s4x('Duplikate', 'Duplicates'), dup.length, dup.length ? '⚠' : '✅')}</div>
    ${dup.length ? `<div class="admcard" style="border-color:#ff8a5c"><small>⚠ ${s4x('Duplikate', 'Duplicates')}</small>${dup.map(x => `<div>${s4e(x)}</div>`).join('')}</div>` : ''}<div class="btns"><button class="btn pri" id="g1" type="button">${s4Ic('db', 16)} ${s4x('Zum Database Studio', 'Go to database studio')}</button></div>`;
  b.querySelector('#g1').onclick = () => s4Nav('dbs', 'drivers');
}
function s4DevBak(b) {
  b.innerHTML = `<h4>${s4x('Datenbank-Backups', 'Database backups')}</h4><div id="bk1"></div><h4>${s4x('Komplett-Snapshots des Spielstands', 'Full save snapshots')}</h4><div id="bk2"></div><h4>${s4x('Creator-Backups & Versionen', 'Creator backups & versions')}</h4><div id="bk3"></div>`;
  try { s4DbBak(b.querySelector('#bk1')); } catch (e) { b.querySelector('#bk1').textContent = String(e.message || e); }
  try { sBak(b.querySelector('#bk2')); } catch (e) { b.querySelector('#bk2').textContent = String(e.message || e); }
  try { (OC_EXT.cbak || (() => { }))(b.querySelector('#bk3')); } catch (e) { b.querySelector('#bk3').textContent = String(e.message || e); }
}
function s4DevSpace(b) {
  const st = s4Stor(), top = st.rows.slice(0, 22), max = top.length ? top[0].sz : 1, pct = st.total / 5242880 * 100;
  b.innerHTML = `<div class="admgrid">${s4Card(s4x('Gesamt belegt', 'Total used'), (st.total / 1024).toFixed(0) + ' KB')}${s4Card(s4x('Einträge', 'Entries'), st.rows.length)}${s4Card(s4x('Auslastung (~5 MB)', 'Usage (~5 MB)'), pct.toFixed(1) + ' %', pct > 80 ? '⚠ ' + s4x('fast voll', 'almost full') : '✅')}<div class="admcard"><small>${s4x('Browser-Schätzung', 'Browser estimate')}</small><b id="spq">…</b></div></div>
    <div class="s4bars">${top.map(r => `<div class="s4bar"><span title="${s4e(r.k)}">${s4e(r.k.length > 26 ? r.k.slice(0, 24) + '…' : r.k)}</span><div><i style="width:${Math.max(1, r.sz / max * 100)}%"></i></div><em>${r.sz > 1024 ? (r.sz / 1024).toFixed(1) + ' KB' : r.sz + ' B'}</em></div>`).join('')}</div>
    <div class="btns"><button class="btn" id="spe" type="button">${s4x('Fehlerprotokoll leeren', 'Clear error log')}</button> <button class="btn" id="spa" type="button">${s4x('Auto-Wiederherstellungspunkte löschen', 'Delete auto restore points')}</button></div>`;
  try { navigator.storage.estimate().then(e => { const q = b.querySelector('#spq'); if (q) q.textContent = (e.usage / 1048576).toFixed(1) + ' / ' + (e.quota / 1048576).toFixed(0) + ' MB'; }); } catch (e) { b.querySelector('#spq').textContent = '–'; }
  b.querySelector('#spe').onclick = () => { jset('err.log', []); s4DevSpace(b); }; b.querySelector('#spa').onclick = () => { jset('s4.snaps', []); s4DevSpace(b); };
}
function s4DevDiag(b) {
  b.innerHTML = `<div id="dg1"></div><h4>${s4x('Erweiterte Prüfungen', 'Extended checks')}</h4><div id="dg2"></div>`;
  try { u3Test(b.querySelector('#dg1')); } catch (e) { b.querySelector('#dg1').textContent = String(e.message || e); }
  const chk = [], ok = (t, v, d) => chk.push([t, v, d || '']), M = s4Mods(), cf = s4Conflicts(), st = s4Stor();
  ok(s4x('Mod-Daten gültig', 'Mod data valid'), M.every(m => s4Valid(m)), M.filter(m => !s4Valid(m)).map(m => m.name).join(', '));
  ok(s4x('Keine Mod-Konflikte', 'No mod conflicts'), !cf.length, cf.length + '');
  ok(s4x('Speicher unter 80 %', 'Storage below 80 %'), st.total / 5242880 < 0.8, (st.total / 1024).toFixed(0) + ' KB');
  ok(s4x('Keine Duplikate in Fahrern/Teams', 'No duplicate drivers/teams'), !u3Dups().length, u3Dups().join('; '));
  ok(s4x('Alle UI-Selektoren gültig', 'All UI selectors valid'), Object.keys(u3R()).every(k => { try { document.querySelector(k); return true; } catch (e) { return false; } }), '');
  ok(s4x('Mindestens ein Backup vorhanden', 'At least one backup exists'), jget('s4.dbbak', []).length > 0, s4x('Empfohlen: Backup erstellen', 'Recommended: create a backup'));
  b.querySelector('#dg2').innerHTML = s4Tbl([s4x('Prüfung', 'Check'), s4x('Ergebnis', 'Result'), s4x('Details', 'Details')], chk.map(c => `<tr><td>${c[0]}</td><td>${c[1] ? '✅' : '⚠'}</td><td>${s4e(c[2])}</td></tr>`));
}

// ---- Styles ----
{ const css = document.createElement('style'); css.textContent = `.admb i svg.s4ic{width:18px;height:18px;vertical-align:-3px}.s4ic{flex:none;vertical-align:-3px}
.s4top{display:flex;gap:10px;align-items:center;margin-bottom:10px;flex-wrap:wrap}.s4srch{position:relative;flex:1;min-width:220px;display:flex;align-items:center;gap:8px;background:#0c0e13;border:1px solid #333;border-radius:10px;padding:6px 10px;color:#aab}
.s4srch input{flex:1;background:none;border:0;color:#fff;outline:none;font-size:14px}.s4res{position:absolute;left:0;right:0;top:100%;margin-top:6px;max-height:340px;overflow:auto;background:#0c0e13;border:1px solid #e10600;border-radius:10px;z-index:30;box-shadow:0 12px 30px rgba(0,0,0,.6)}
.s4r{display:flex;gap:10px;align-items:center;width:100%;text-align:left;background:none;border:0;border-bottom:1px solid #1d2028;color:#fff;padding:9px 12px;cursor:pointer}.s4r:hover{background:#1a1d26}.s4r small{display:block;color:#8a93a6;font-size:11px}
.s4h{display:flex;align-items:center;gap:10px;margin:6px 0 10px}.s4h small{color:#e10600;font-size:.55em;font-weight:600}.s4hi{display:inline-flex;color:#e10600}
.s4quick{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 12px}.s4nav{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 14px}.s4nav .pill{display:inline-flex;align-items:center;gap:6px}
.s4tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px;margin:12px 0}.s4tile{display:flex;flex-direction:column;gap:6px;align-items:flex-start;text-align:left;background:#0c0e13;border:1px solid #2a2e39;border-radius:12px;padding:14px;color:#fff;cursor:pointer;transition:.15s}
.s4tile:hover{border-color:#e10600;transform:translateY(-2px)}.s4tile small{color:#8a93a6}.s4tile svg{color:#e10600}.s4tpl{cursor:default}.s4tpl:hover{transform:none}.s4sw3{display:flex;gap:4px}.s4sw3 i{width:28px;height:18px;border-radius:4px;border:1px solid #333}
.s4step{display:flex;gap:12px;padding:6px 0;border-bottom:1px solid #1d2028}.s4step b{min-width:120px;color:#e10600}.s4pv{border:1px solid #333;border-radius:10px;margin:10px 0;background:#222}
.s4sw{display:inline-block;position:relative;width:42px;height:22px}.s4sw input{opacity:0;position:absolute;inset:0;width:100%;height:100%;margin:0;cursor:pointer;z-index:2}.s4sw i{position:absolute;inset:0;background:#333;border-radius:11px;transition:.15s}.s4sw i:after{content:"";position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#fff;transition:.15s}
.s4sw input:checked+i{background:#e10600}.s4sw input:checked+i:after{left:23px}
.s4bars{margin:12px 0}.s4bar{display:grid;grid-template-columns:200px 1fr 80px;gap:10px;align-items:center;padding:3px 0;font-size:13px}.s4bar div{background:#1a1d26;border-radius:6px;height:12px}.s4bar i{display:block;height:100%;background:linear-gradient(90deg,#e10600,#ff6a4d);border-radius:6px}.s4bar em{color:#8a93a6;font-style:normal;text-align:right}
#s4ret{position:fixed;left:12px;bottom:12px;z-index:100002;background:#e10600;color:#fff;border:0;border-radius:10px;padding:10px 16px;font:700 14px inherit;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.5);display:flex;gap:8px;align-items:center}
.s4cf{border:1px solid #ff8a5c;border-radius:10px;padding:10px;margin:8px 0;background:#1a1410}.s4mod{display:grid;grid-template-columns:1fr auto;gap:10px;align-items:center;background:#0c0e13;border:1px solid #2a2e39;border-radius:10px;padding:10px 12px;margin:6px 0}.s4mod.hl{border-color:#e10600}
.s4mod small{color:#8a93a6}.s4badge{display:inline-block;background:#1d2028;border-radius:6px;padding:1px 7px;font-size:11px;margin-right:6px;color:#cdd}
@media(max-width:700px){.s4bar{grid-template-columns:110px 1fr 60px}.s4mod{grid-template-columns:1fr}}`; document.head.appendChild(css); }
