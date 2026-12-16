// ---- Admin-Panel (Code-geschützt, lokal) ---------------------------------------------------------------------------
// Hinweis: Das Spiel läuft komplett im Browser. Der Code schützt vor versehentlichem Zugriff, ist aber keine echte Sicherheit.
const ADMIN_CODE = '1305';
const AD = (d, e) => (LANG === 'de' ? d : e);
let admTab = 'dash', admOk = false, admSel = {};
const admOv = () => { let o = $('#adminOv'); if (!o) { o = el('div', 'ov'); o.id = 'adminOv'; document.body.appendChild(o); } return o; };
const admGet = (k, def) => { try { const v = JSON.parse(store.get(k, 'null')); return v == null ? def : v; } catch (e) { return def; } };
const admSet = (k, v) => store.set(k, JSON.stringify(v));
const admNum = (s, def) => { const n = parseFloat(String(s).trim().replace(',', '.')); return Number.isFinite(n) ? n : def; };
// Geldbeträge: Punkte/Kommas/Leerzeichen als Tausendertrenner erlaubt ("1.000.000", "1,000,000")
const admAmt = (s, def) => { const t = String(s).trim().replace(/[\s.,']/g, ''); const n = /^-?\d+$/.test(t) ? parseInt(t, 10) : NaN; return Number.isFinite(n) ? n : def; };
function admLog(action, extra) {
  const l = admGet('adm.log', []); l.unshift(Object.assign({ t: Date.now(), a: action }, extra || {})); if (l.length > 300) l.length = 300; admSet('adm.log', l);
}
// ---- Zugang -----------------------------------------------------------------------------------------------------------
function openAdminGate() {
  admOk = false; const o = admOv(); o.hidden = false; o.className = 'ov admgate';
  o.innerHTML = `<div class="gatebox"><h2>🔒 Admin</h2><p class="mute">${AD('Zugangscode eingeben', 'Enter access code')}</p>
    <input id="admCode" type="password" inputmode="numeric" autocomplete="off" maxlength="12" placeholder="••••"><p id="admErr" class="admerr" aria-live="polite"></p>
    <div class="btns"><button class="btn pri" id="admEnter" type="button">${AD('Öffnen', 'Open')}</button><button class="btn" id="admCancel" type="button">${tr('btn_back')}</button></div></div>`;
  const inp = $('#admCode'); inp.focus();
  const go = () => { if (typeof ocGate === 'function' && ocGate(inp.value)) return; if (inp.value === ADMIN_CODE) { admOk = true; admLog(AD('Admin-Zugang', 'Admin login')); openAdmin(); } else { $('#admErr').textContent = AD('Falscher Code', 'Wrong code'); inp.value = ''; inp.classList.remove('shake'); void inp.offsetWidth; inp.classList.add('shake'); admLog(AD('Fehlversuch beim Code', 'Failed code attempt')); } };
  $('#admEnter').onclick = go; inp.onkeydown = e => { if (e.key === 'Enter') go(); if (e.key === 'Escape') admClose(); };
  $('#admCancel').onclick = admClose;
}
function admClose() { admOk = false; const o = $('#adminOv'); if (o) { o.hidden = true; o.innerHTML = ''; } if (session && flow === 'paused') return; if (scr === 'main' || !session || flow === 'none') { try { renderMain(); } catch (e) { /* */ } } }
// ---- Hilfen ------------------------------------------------------------------------------------------------------------
const admConfirm = (txt, fn) => { const b = el('div', 'admconf'); b.innerHTML = `<div class="gatebox"><p>${txt}</p><div class="btns"><button class="btn pri" id="acY" type="button">${AD('Ja, ausführen', 'Yes, do it')}</button><button class="btn" id="acN" type="button">${AD('Abbrechen', 'Cancel')}</button></div></div>`; $('#adminOv').appendChild(b); $('#acY').onclick = () => { b.remove(); fn(); }; $('#acN').onclick = () => b.remove(); };
const admToast = t => { const e = el('div', 'stoast', t); document.body.appendChild(e); setTimeout(() => e.remove(), 1800); };
const INF_BAL = 1e12;
function admMoney(newBal, action) {
  const d = eco(), prev = d.bal; newBal = clamp(Math.round(newBal), -1e13, 1e13);
  d.bal = newBal; d.hist.unshift({ t: Date.now(), k: 'eco_admin', x: action, a: newBal - prev, b: newBal }); if (d.hist.length > 80) d.hist.length = 80; ecoSave();
  admLog(action, { prev, next: newBal, delta: newBal - prev }); if (typeof refreshBal === 'function') refreshBal(); renderAdmin();
}
// Unbegrenztes Geld: jede Buchung hält den Kontostand oben
(function () { const base = ecoAdd; ecoAdd = function (a, k, x) { base(a, k, x); if (admGet('adm.inf', false)) { const d = eco(); if (d.bal < INF_BAL) { d.bal = INF_BAL; ecoSave(); } } }; })();
// ---- Gespeicherte Änderungen anwenden (Start) ---------------------------------------------------------------------
function admApplyAll() {
  try {
    const dv = admGet('adm.drv', {}), tm = admGet('adm.team', {}), tk = admGet('adm.trk', {});
    TEAMS.forEach(t => { const o = tm[t.id]; if (o) Object.assign(t, o); t.drivers.forEach(d => { const q = dv[d.id]; if (q) Object.assign(d, q); }); });
    TRACKS.forEach(t => { const o = tk[t.id]; if (o) Object.assign(t, o); });
  } catch (e) { /* Standardwerte */ }
}
(function () { const base = drsBuildZones; drsBuildZones = function (t) { const off = admGet('adm.drsoff', []); return off.includes(t.id) ? [] : base(t); }; })();
// ---- Panel ------------------------------------------------------------------------------------------------------------
const ADM_EXT = {};
const ADM_TABS = [['dash', '📊', 'Dashboard', 'Dashboard'], ['money', '💶', 'Geld', 'Money'], ['career', '🏆', 'Karriere', 'Career'], ['drivers', '🧑', 'Fahrer', 'Drivers'], ['teams', '🏁', 'Teams', 'Teams'], ['cars', '🏎', 'Fahrzeuge', 'Cars'], ['tracks', '🛣', 'Strecken', 'Tracks'], ['unlock', '🔓', 'Freischaltungen', 'Unlocks'], ['race', '🚦', 'Rennkontrolle', 'Race control'], ['log', '📜', 'Protokoll', 'Log']];
function openAdmin(tab) {
  if (!admOk) { openAdminGate(); return; }
  if (tab) admTab = tab; const o = admOv(); o.hidden = false; o.className = 'ov admov'; renderAdmin();
}
function renderAdmin() {
  if (!admOk) return; const o = admOv(), d = eco();
  o.innerHTML = `<div class="admbox"><aside class="admnav"><div class="admlogo">ADMIN<i>·</i>PANEL</div>${ADM_TABS.map(t => `<button class="admb${admTab === t[0] ? ' on' : ''}" data-t="${t[0]}" type="button"><i>${t[1]}</i>${AD(t[2], t[3])}</button>`).join('')}<div class="admsp"></div><button class="admb exit" id="admExit" type="button"><i>⏻</i>${AD('Verlassen', 'Leave')}</button></aside>
    <section class="admmain"><header class="admbal"><small>${AD('Kontostand', 'Balance')}${admGet('adm.inf', false) ? ' · ∞' : ''}</small><b>${fmtCoins(d.bal)}</b></header><div id="admBody" class="admbody"></div></section></div>`;
  o.querySelectorAll('.admb[data-t]').forEach(b => b.onclick = () => { admTab = b.dataset.t; renderAdmin(); });
  $('#admExit').onclick = () => { admOk = false; admLog(AD('Admin verlassen', 'Left admin')); admClose(); };
  (ADM_EXT[admTab] || ({ dash: aDash, money: aMoney, career: aCareer, drivers: aDrivers, teams: aTeams, cars: aCars, tracks: aTracks, unlock: aUnlock, race: aRace, log: aLog })[admTab])($('#admBody'));
}
const card = (t, v, s) => `<div class="admcard"><small>${t}</small><b>${v}</b>${s ? `<em>${s}</em>` : ''}</div>`;
function aDash(r) {
  const d = eco(), t = TEAMS[state.teamIdx], dr = t.drivers[state.drvIdx], own = Object.keys(d.own).filter(k => d.own[k]).length;
  const liv = CAT_LIST.filter(i => i.cat === 'liv' && owns(i.id)).length;
  r.innerHTML = `<h2>${AD('Übersicht', 'Overview')}</h2><div class="admgrid">${card(AD('Kontostand', 'Balance'), fmtCoins(d.bal))}${card(AD('Verfügbares Spielgeld', 'Available coins'), fmtCoins(Math.max(0, d.bal)))}
    ${card(AD('Karriere', 'Career'), career ? (career.champ ? AD('Meisterschaft', 'Championship') : AD('Karriere', 'Career')) + ' · ' + AD('Rennen', 'Round') + ' ' + career.round + '/' + career.season : AD('keine aktiv', 'none active'))}
    ${card(AD('Team', 'Team'), t.name)}${card(AD('Fahrer', 'Driver'), '#' + dr.num + ' ' + dr.first + ' ' + dr.last)}${card(AD('Saison', 'Season'), career ? career.seasonNo || 1 : '–')}
    ${card(AD('Strecken', 'Tracks'), TRACKS.length + ' / ' + TRACKS.length, AD('alle frei', 'all open'))}${card(AD('Fahrzeuge', 'Cars'), TEAMS.length + ' / ' + TEAMS.length, AD('alle Teamautos frei', 'all team cars open'))}
    ${card(AD('Gegenstände', 'Items'), own + ' / ' + CAT_LIST.length)}${card(AD('Lackierungen', 'Liveries'), liv)}${card(AD('Rennen gespeichert', 'Races saved'), (typeof histGet === 'function' ? histGet().length : 0))}${card(AD('Meisterschaften', 'Titles'), d.stats.titles)}</div>`;
}
function aMoney(r) {
  const d = eco(), inf = admGet('adm.inf', false);
  r.innerHTML = `<h2>${AD('Geldverwaltung', 'Money')}</h2><div class="admrow"><label>${AD('Betrag', 'Amount')}<input id="mAmt" value="100000" inputmode="decimal"></label>
    <button class="btn pri" id="mAdd" type="button">＋ ${AD('Hinzufügen', 'Add')}</button><button class="btn" id="mSub" type="button">－ ${AD('Abziehen', 'Subtract')}</button><button class="btn" id="mSet" type="button">＝ ${AD('Setzen auf', 'Set to')}</button></div>
    <div class="admrow">${[10000, 100000, 1e6, 25e6, 1e9].map(v => `<button class="pill" data-q="${v}" type="button">+${fmtCoins(v)}</button>`).join('')}</div>
    <label class="chk"><input type="checkbox" id="mInf"${inf ? ' checked' : ''}> ${AD('Unbegrenztes Spielgeld (Kontostand wird nach jeder Buchung auf 1 Billion gehalten)', 'Unlimited coins (balance is kept at 1 trillion after every booking)')}</label>
    <p class="mute">${AD('Es wird nur Spielgeld verwaltet. Änderungen gelten sofort im Shop, in der Karriere und in der Garage, weil alle dasselbe Konto nutzen.', 'Only virtual coins. Changes apply instantly in the shop, career and garage – they share one account.')}</p>
    <h3>${AD('Letzte Buchungen', 'Recent bookings')}</h3><div class="tblwrap"><table class="tbl"><tbody>${d.hist.slice(0, 8).map(h => `<tr><td>${new Date(h.t).toLocaleString(langInfo().loc)}</td><td>${h.x || h.k}</td><td>${h.a >= 0 ? '+' : ''}${fmtCoins(h.a)}</td><td>${fmtCoins(h.b)}</td></tr>`).join('')}</tbody></table></div>`;
  const amt = () => Math.abs(admAmt($('#mAmt').value, NaN));
  const need = () => { const a = amt(); if (!Number.isFinite(a)) { admToast(AD('Ungültiger Betrag', 'Invalid amount')); return null; } return a; };
  $('#mAdd').onclick = () => { const a = need(); if (a != null) admMoney(d.bal + a, AD('Geld hinzugefügt', 'Added coins')); };
  $('#mSub').onclick = () => { const a = need(); if (a != null) admConfirm(AD('Wirklich ' + fmtCoins(a) + ' abziehen?', 'Really subtract ' + fmtCoins(a) + '?'), () => admMoney(d.bal - a, AD('Geld abgezogen', 'Subtracted coins'))); };
  $('#mSet').onclick = () => { const a = admAmt($('#mAmt').value, NaN); if (!Number.isFinite(a)) return admToast(AD('Ungültiger Betrag', 'Invalid amount')); admConfirm(AD('Kontostand auf ' + fmtCoins(a) + ' setzen?', 'Set balance to ' + fmtCoins(a) + '?'), () => admMoney(a, AD('Kontostand gesetzt', 'Balance set'))); };
  r.querySelectorAll('[data-q]').forEach(b => b.onclick = () => admMoney(d.bal + +b.dataset.q, AD('Schnell hinzugefügt', 'Quick add')));
  $('#mInf').onchange = e => { admSet('adm.inf', e.target.checked); admLog(e.target.checked ? AD('Unbegrenztes Geld an', 'Unlimited on') : AD('Unbegrenztes Geld aus', 'Unlimited off')); if (e.target.checked) admMoney(Math.max(d.bal, INF_BAL), AD('Unbegrenztes Geld', 'Unlimited coins')); else renderAdmin(); };
}
function aCareer(r) {
  const c = career;
  if (!c) { r.innerHTML = `<h2>${AD('Karriere', 'Career')}</h2><p class="mute">${AD('Keine Karriere aktiv.', 'No career active.')}</p><div class="btns"><button class="btn pri" id="cNew" type="button">${AD('Neue Karriere erstellen', 'Create new career')}</button>${store.get('career.bak', null) ? `<button class="btn" id="cRes" type="button">${AD('Gesichertes Spiel laden', 'Load backup')}</button>` : ''}</div>`;
    $('#cNew').onclick = () => { admLog(AD('Neue Karriere', 'New career')); admOk = false; admClose(); setupMode = 'career'; try { openSetup('career'); } catch (e) { renderMain(); } };
    const rs = $('#cRes'); if (rs) rs.onclick = () => { store.set('career', store.get('career.bak', 'null')); try { career = JSON.parse(store.get('career', 'null')); } catch (e) { career = null; } admLog(AD('Karriere-Backup geladen', 'Backup loaded')); renderAdmin(); };
    return; }
  r.innerHTML = `<h2>${AD('Karriereverwaltung', 'Career')}</h2><div class="admgrid">
    <div class="admcard"><small>${AD('Rennen gefahren', 'Rounds done')} (0–${c.season})</small><input type="number" id="cRound" min="0" max="${c.season}" value="${c.round}"><button class="btn sm" id="cRoundS" type="button">${AD('Setzen', 'Set')}</button></div>
    <div class="admcard"><small>${AD('Saison Nr.', 'Season no.')}</small><input type="number" id="cSeas" min="1" max="99" value="${c.seasonNo || 1}"><button class="btn sm" id="cSeasS" type="button">${AD('Setzen', 'Set')}</button></div>
    <div class="admcard"><small>${AD('Eigene Meisterschaftspunkte', 'Your championship points')}</small><input type="number" id="cPts" min="0" max="9999" value="${playerPts()}"><button class="btn sm" id="cPtsS" type="button">${AD('Setzen', 'Set')}</button></div>
    <div class="admcard"><small>${AD('Siege', 'Wins')}</small><input type="number" id="cWins" min="0" max="99" value="${c.wins || 0}"><button class="btn sm" id="cWinsS" type="button">${AD('Setzen', 'Set')}</button></div></div>
  <div class="btns"><button class="btn" id="cBak" type="button">💾 ${AD('Spielstand sichern', 'Back up save')}</button>${store.get('career.bak', null) ? `<button class="btn" id="cRes" type="button">${AD('Gesichertes laden', 'Load backup')}</button>` : ''}<button class="btn" id="cNextS" type="button">${AD('Neue Saison starten', 'Start next season')}</button><button class="btn danger" id="cReset" type="button">${AD('Karriere zurücksetzen', 'Reset career')}</button></div>
  <p class="mute">${AD('Änderungen werden sofort gespeichert und im Karriere-Hub angezeigt.', 'Changes are saved immediately and shown in the career hub.')}</p>`;
  const num = (id, lo, hi) => clamp(Math.round(admNum($('#' + id).value, 0)), lo, hi);
  const done = (a, x) => { saveCareer(); admLog(a, x); renderAdmin(); };
  $('#cRoundS').onclick = () => { const v = num('cRound', 0, c.season), o = c.round; c.round = v; if (v < o) c.grid = null; done(AD('Rennfortschritt geändert', 'Round changed'), { prev: o, next: v }); };
  $('#cSeasS').onclick = () => { const o = c.seasonNo || 1; c.seasonNo = num('cSeas', 1, 99); done(AD('Saison gewechselt', 'Season changed'), { prev: o, next: c.seasonNo }); };
  $('#cPtsS').onclick = () => { const o = playerPts(), v = num('cPts', 0, 9999); c.carry = (c.carry || 0) + v - o; done(AD('Meisterschaftspunkte gesetzt', 'Points set'), { prev: o, next: v }); };
  $('#cWinsS').onclick = () => { const o = c.wins; c.wins = num('cWins', 0, 99); done(AD('Siege gesetzt', 'Wins set'), { prev: o, next: c.wins }); };
  $('#cBak').onclick = () => { store.set('career.bak', JSON.stringify(c)); admLog(AD('Karriere gesichert', 'Career backed up')); admToast(AD('Gesichert', 'Saved')); renderAdmin(); };
  const rs = $('#cRes'); if (rs) rs.onclick = () => admConfirm(AD('Gesicherten Stand laden? Der aktuelle Stand geht verloren.', 'Load backup? The current state is lost.'), () => { store.set('career', store.get('career.bak', 'null')); career = JSON.parse(store.get('career', 'null')); admLog(AD('Karriere-Backup geladen', 'Backup loaded')); renderAdmin(); });
  $('#cNextS').onclick = () => admConfirm(AD('Neue Saison starten? Punkte und Rennen werden zurückgesetzt.', 'Start next season? Points and rounds reset.'), () => { try { mktRun(3); } catch (e) { /* */ } Object.assign(c, { round: 0, pts: {}, tpts: {}, grid: null, wins: 0, paid: false, carry: 0, seatBase: 0, offers: [], seasonNo: (c.seasonNo || 1) + 1 }); done(AD('Neue Saison', 'New season')); });
  $('#cReset').onclick = () => admConfirm(AD('Karriere wirklich komplett zurücksetzen? (Tipp: vorher sichern)', 'Really reset the whole career? (Tip: back up first)'), () => { career = null; store.set('career', 'null'); admLog(AD('Karriere zurückgesetzt', 'Career reset')); renderAdmin(); });
}
function seatsList() { const o = []; TEAMS.forEach((t, ti) => t.drivers.forEach((d, di) => o.push({ t, d, ti, di }))); return o; }
function aDrivers(r) {
  const L = seatsList(), cur = L.find(x => x.d.id === admSel.drv) || L[0], { t, d } = cur;
  r.innerHTML = `<h2>${AD('Fahrerverwaltung', 'Drivers')}</h2><div class="admsplit"><div class="admlist">${L.map(x => `<button class="admli${x === cur ? ' on' : ''}" data-i="${x.d.id}" type="button" style="--tc:${x.t.ui}"><i></i>#${x.d.num} ${x.d.last}</button>`).join('')}</div>
   <div class="admform"><div class="admrow2"><label>${AD('Vorname', 'First name')}<input id="dF" value="${d.first}"></label><label>${AD('Nachname', 'Last name')}<input id="dL" value="${d.last}"></label><label>${AD('Kürzel', 'Code')}<input id="dT" maxlength="3" value="${d.tla}"></label><label>${AD('Startnummer', 'Number')}<input id="dN" type="number" min="1" max="99" value="${d.num}"></label>
   <label>${AD('Nationalität', 'Nation')}<input id="dNat" maxlength="3" value="${d.nat}"></label><label>${AD('Fahrerwert (Tempo 0,50–1,10)', 'Skill (pace 0.50–1.10)')}<input id="dS" type="number" step="0.01" min="0.5" max="1.1" value="${d.skill}"></label></div>
   <div class="btns"><button class="btn pri" id="dSave" type="button">${AD('Speichern', 'Save')}</button><button class="btn" id="dMax" type="button">${AD('Wert auf Maximum', 'Max skill')}</button><button class="btn danger" id="dRst" type="button">${AD('Zurücksetzen', 'Reset')}</button></div>
   <h3>${AD('Einem Team zuweisen (Plätze tauschen)', 'Assign to team (swap seats)')}</h3><div class="admrow"><select id="dSwap">${L.filter(x => x.d.id !== d.id).map(x => `<option value="${x.d.id}">${x.t.short} · #${x.d.num} ${x.d.last}</option>`).join('')}</select><button class="btn" id="dSwapB" type="button">${AD('Plätze tauschen', 'Swap seats')}</button></div>
   <p class="mute">${AD('Fahrer hinzufügen/entfernen: Das Feld hat feste 22 Plätze. „Hinzufügen“ ersetzt einen Fahrer durch einen neuen (Name/Nummer ändern), „Entfernen“ geht nicht ohne leeren Startplatz.', 'Adding/removing: the grid has 22 fixed seats. "Add" means replacing a driver (change name/number); removing would leave an empty grid slot.')}</p></div></div>`;
  r.querySelectorAll('.admli').forEach(b => b.onclick = () => { admSel.drv = +b.dataset.i; aDrivers(r); });
  const store1 = (id, obj) => { const ov = admGet('adm.drv', {}); ov[id] = Object.assign(ov[id] || {}, obj); admSet('adm.drv', ov); };
  const apply = (dd, obj) => { Object.assign(dd, obj); const k = seatsList().find(x => x.d === dd); if (k && DRV_ORIG[k.ti + ':' + k.di]) Object.assign(DRV_ORIG[k.ti + ':' + k.di], { first: dd.first, last: dd.last, tla: dd.tla, num: dd.num }); };
  $('#dSave').onclick = () => { const o = { first: $('#dF').value.trim() || d.first, last: $('#dL').value.trim() || d.last, tla: ($('#dT').value.toUpperCase().replace(/[^A-Z]/g, '') || d.tla).slice(0, 3), num: clamp(Math.round(admNum($('#dN').value, d.num)), 1, 99), nat: ($('#dNat').value.toUpperCase().trim() || d.nat).slice(0, 3), skill: clamp(admNum($('#dS').value, d.skill), 0.5, 1.1) }; store1(d.id, o); apply(d, o); applyDriverKit(); admLog(AD('Fahrer bearbeitet', 'Driver edited') + ': ' + o.first + ' ' + o.last); admToast(AD('Gespeichert', 'Saved')); renderAdmin(); };
  $('#dMax').onclick = () => { store1(d.id, { skill: 1.1 }); d.skill = 1.1; admLog(AD('Fahrerwert Maximum', 'Skill max') + ': ' + d.last); renderAdmin(); };
  $('#dRst').onclick = () => admConfirm(AD('Diesen Fahrer auf Standardwerte zurücksetzen? (Seite neu laden nötig)', 'Reset this driver to defaults? (reload needed)'), () => { const ov = admGet('adm.drv', {}); delete ov[d.id]; admSet('adm.drv', ov); admLog(AD('Fahrer zurückgesetzt', 'Driver reset') + ': ' + d.last); location.reload(); });
  $('#dSwapB').onclick = () => { const o = L.find(x => x.d.id === +$('#dSwap').value); if (!o) return; admConfirm(AD('Plätze von ' + d.last + ' und ' + o.d.last + ' tauschen?', 'Swap seats of ' + d.last + ' and ' + o.d.last + '?'), () => { const keys = ['first', 'last', 'tla', 'num', 'nat', 'skill'], a = {}, b = {}; keys.forEach(k => { a[k] = d[k]; b[k] = o.d[k]; }); store1(d.id, b); store1(o.d.id, a); apply(d, b); apply(o.d, a); applyDriverKit(); admLog(AD('Fahrer getauscht', 'Drivers swapped') + ': ' + a.last + ' ↔ ' + b.last); renderAdmin(); }); };
}
function aTeams(r) {
  const cur = TEAMS.find(t => t.id === admSel.team) || TEAMS[state.teamIdx], bud = admGet('adm.bud', {});
  r.innerHTML = `<h2>${AD('Teamverwaltung', 'Teams')}</h2><div class="admsplit"><div class="admlist">${TEAMS.map(t => `<button class="admli${t === cur ? ' on' : ''}" data-i="${t.id}" type="button" style="--tc:${t.ui}"><i></i>${t.short}</button>`).join('')}</div>
   <div class="admform"><div class="admrow2"><label>${AD('Teamname', 'Team name')}<input id="tN" value="${cur.name}"></label><label>${AD('Kurzname', 'Short')}<input id="tS" value="${cur.short}"></label><label>${AD('Teamfarbe (Auto)', 'Team colour (car)')}<input id="tC" type="color" value="${cur.color}"></label><label>${AD('Akzentfarbe', 'Accent colour')}<input id="tA" type="color" value="${cur.accent || '#ffffff'}"></label><label>${AD('UI-Farbe', 'UI colour')}<input id="tU" type="color" value="${cur.ui}"></label>
   <label>${AD('Fahrzeugleistung (0,50–1,00)', 'Car performance (0.50–1.00)')}<input id="tP" type="number" step="0.01" min="0.5" max="1" value="${cur.pace}"></label><label>${AD('Team-Budget (€)', 'Team budget (€)')}<input id="tB" value="${bud[cur.id] != null ? bud[cur.id] : 100000000}"></label></div>
   <div class="btns"><button class="btn pri" id="tSave" type="button">${AD('Speichern', 'Save')}</button><button class="btn" id="tMax" type="button">${AD('Leistung Maximum', 'Max performance')}</button><button class="btn" id="tUse" type="button">${AD('Als mein Team wählen', 'Use as my team')}</button></div>
   <h3>${AD('Teamkollegen', 'Team-mates')}</h3><p>${cur.drivers.map(d => '#' + d.num + ' ' + d.first + ' ' + d.last).join(' · ')}</p><p class="mute">${AD('Das Team-Budget wird gespeichert und angezeigt, hat aber keine Wirkung auf das Spiel. Alle 11 Teams sind ohnehin frei wählbar.', 'Team budget is stored and shown but has no gameplay effect. All 11 teams are already selectable.')}</p></div></div>`;
  r.querySelectorAll('.admli').forEach(b => b.onclick = () => { admSel.team = b.dataset.i; aTeams(r); });
  $('#tSave').onclick = () => { const o = { name: $('#tN').value.trim() || cur.name, short: $('#tS').value.trim() || cur.short, color: $('#tC').value, accent: $('#tA').value, ui: $('#tU').value, pace: clamp(admNum($('#tP').value, cur.pace), 0.5, 1) }; const ov = admGet('adm.team', {}); ov[cur.id] = o; admSet('adm.team', ov); Object.assign(cur, o); bud[cur.id] = admNum($('#tB').value, 0); admSet('adm.bud', bud); try { Object.keys(window).length; if (typeof TEX !== 'undefined') for (const k in TEX) delete TEX[k]; } catch (e) { /* */ } admLog(AD('Team bearbeitet', 'Team edited') + ': ' + o.name); admToast(AD('Gespeichert', 'Saved')); renderAdmin(); };
  $('#tMax').onclick = () => { const ov = admGet('adm.team', {}); ov[cur.id] = Object.assign(ov[cur.id] || {}, { pace: 1 }); admSet('adm.team', ov); cur.pace = 1; admLog(AD('Team-Leistung Maximum', 'Team perf max') + ': ' + cur.short); renderAdmin(); };
  $('#tUse').onclick = () => { state.teamIdx = TEAMS.indexOf(cur); state.drvIdx = 0; applyDriverKit(); admLog(AD('Team gewählt', 'Team selected') + ': ' + cur.short); renderAdmin(); };
}
function aCars(r) {
  const x = ecoX(), L = eco().liv, up = career && career.up;
  r.innerHTML = `<h2>${AD('Fahrzeugverwaltung', 'Cars')}</h2><div class="admgrid">${card(AD('Mein Auto', 'My car'), TEAMS[state.teamIdx].name, AD('Leistung ', 'Performance ') + Math.round(TEAMS[state.teamIdx].pace * 100))}${card(AD('Lackierungen im Besitz', 'Liveries owned'), CAT_LIST.filter(i => i.cat === 'liv' && owns(i.id)).length + ' / ' + CAT_LIST.filter(i => i.cat === 'liv').length)}${card(AD('Karriere-Upgrades', 'Career upgrades'), up ? UPG.map(k => up[k]).join(' / ') : AD('keine Karriere', 'no career'), 'Motor / Aero / Fahrwerk / Crew')}</div>
  <div class="btns"><button class="btn pri" id="vLiv" type="button">${AD('Alle Lackierungen freischalten', 'Unlock all liveries')}</button><button class="btn" id="vUp" type="button"${up ? '' : ' disabled'}>${AD('Alle Upgrades auf Maximum', 'Max all upgrades')}</button><button class="btn danger" id="vRst" type="button"${up ? '' : ' disabled'}>${AD('Fahrzeug zurücksetzen (Upgrades 0)', 'Reset car (upgrades 0)')}</button></div>
  <h3>${AD('Eigene Lackierungsfarben', 'Livery colours')}</h3><div class="admrow"><label>${AD('Haupt', 'Main')}<input type="color" id="vM" value="${L.main}"></label><label>${AD('Neben', 'Secondary')}<input type="color" id="vS" value="${L.sec}"></label><label>${AD('Akzent', 'Accent')}<input type="color" id="vA" value="${L.acc}"></label><button class="btn" id="vApply" type="button">${AD('Übernehmen & aktivieren', 'Apply & activate')}</button></div>
  <h3>${AD('Fahrzeugleistung', 'Performance')}</h3><div class="admrow"><input type="range" id="vP" min="50" max="100" value="${Math.round(TEAMS[state.teamIdx].pace * 100)}"><b id="vPv">${Math.round(TEAMS[state.teamIdx].pace * 100)}</b><button class="btn" id="vPS" type="button">${AD('Setzen', 'Set')}</button></div>`;
  $('#vLiv').onclick = () => { CAT_LIST.filter(i => i.cat === 'liv').forEach(i => { eco().own[i.id] = 1; }); ecoSave(); admLog(AD('Alle Lackierungen freigeschaltet', 'All liveries unlocked')); renderAdmin(); };
  $('#vUp').onclick = () => { UPG.forEach(k => { up[k] = 5; }); saveCareer(); try { applyCareerState(); } catch (e) { /* */ } admLog(AD('Upgrades Maximum', 'Upgrades max')); renderAdmin(); };
  $('#vRst').onclick = () => admConfirm(AD('Alle Upgrades zurücksetzen?', 'Reset all upgrades?'), () => { UPG.forEach(k => { up[k] = 0; }); saveCareer(); admLog(AD('Fahrzeug zurückgesetzt', 'Car reset')); renderAdmin(); });
  $('#vApply').onclick = () => { Object.assign(eco().liv, { main: $('#vM').value, sec: $('#vS').value, acc: $('#vA').value, on: true }); ecoSave(); admLog(AD('Lackierungsfarben geändert', 'Livery colours changed')); admToast(AD('Übernommen', 'Applied')); };
  $('#vP').oninput = e => { $('#vPv').textContent = e.target.value; };
  $('#vPS').onclick = () => { const t = TEAMS[state.teamIdx], v = +$('#vP').value / 100, ov = admGet('adm.team', {}); ov[t.id] = Object.assign(ov[t.id] || {}, { pace: v }); admSet('adm.team', ov); t.pace = v; admLog(AD('Fahrzeugleistung', 'Car performance') + ': ' + t.short + ' ' + v); renderAdmin(); };
}
function aTracks(r) {
  const cur = TRACKS.find(t => t.id === admSel.trk) || TRACKS[0], off = admGet('adm.drsoff', []);
  r.innerHTML = `<h2>${AD('Streckenverwaltung', 'Tracks')}</h2><div class="admsplit"><div class="admlist">${TRACKS.map(t => `<button class="admli${t === cur ? ' on' : ''}" data-i="${t.id}" type="button"><i></i>${t.country}</button>`).join('')}</div>
   <div class="admform"><p>${AD('Alle 24 Strecken sind frei wählbar.', 'All 24 tracks are open.')}</p><div class="admrow2"><label>${AD('Länge (km)', 'Length (km)')}<input id="kK" type="number" step="0.001" min="1" max="9" value="${cur.km}"></label><label>${AD('Kurven', 'Turns')}<input id="kT" type="number" min="3" max="40" value="${cur.turns}"></label><label>${AD('Stadt', 'City')}<input id="kC" value="${cur.city}"></label><label>${AD('Streckenname', 'Circuit')}<input id="kN" value="${cur.circuit}"></label></div>
   <label class="chk"><input type="checkbox" id="kD"${off.includes(cur.id) ? '' : ' checked'}> ${AD('DRS-Zonen auf dieser Strecke aktiv', 'DRS zones active on this track')}</label>
   <div class="btns"><button class="btn pri" id="kSave" type="button">${AD('Speichern', 'Save')}</button><button class="btn" id="kRec" type="button">${AD('Rekorde dieser Strecke zurücksetzen', 'Reset this track\'s records')}</button><button class="btn danger" id="kRecAll" type="button">${AD('Alle Rekorde zurücksetzen', 'Reset all records')}</button></div>
   <p class="mute">${AD('Die Länge ändert die echte Streckengröße (Rundenzeit). DRS-Zonen lassen sich je Strecke ein- oder ausschalten.', 'Length changes the real track size (lap time). DRS zones can be switched per track.')}</p></div></div>`;
  r.querySelectorAll('.admli').forEach(b => b.onclick = () => { admSel.trk = b.dataset.i; aTracks(r); });
  $('#kSave').onclick = () => { const o = { km: clamp(admNum($('#kK').value, cur.km), 1, 9), turns: clamp(Math.round(admNum($('#kT').value, cur.turns)), 3, 40), city: $('#kC').value.trim() || cur.city, circuit: $('#kN').value.trim() || cur.circuit }; const ov = admGet('adm.trk', {}); ov[cur.id] = o; admSet('adm.trk', ov); Object.assign(cur, o); let l = admGet('adm.drsoff', []).filter(x => x !== cur.id); if (!$('#kD').checked) l.push(cur.id); admSet('adm.drsoff', l); admLog(AD('Strecke bearbeitet', 'Track edited') + ': ' + cur.country); admToast(AD('Gespeichert', 'Saved')); renderAdmin(); };
  const clr = id => { store.set('best.' + id, ''); try { const a = admGet('rrec', {}); } catch (e) { /* */ } ['rrec', 'qrec'].forEach(k => { const m = admGet(k, {}); delete m[id]; admSet(k, m); }); };
  $('#kRec').onclick = () => admConfirm(AD('Rekorde von ' + cur.country + ' löschen?', 'Delete records of ' + cur.country + '?'), () => { clr(cur.id); admLog(AD('Rekorde zurückgesetzt', 'Records reset') + ': ' + cur.country); renderAdmin(); });
  $('#kRecAll').onclick = () => admConfirm(AD('ALLE Streckenrekorde löschen?', 'Delete ALL track records?'), () => { TRACKS.forEach(t => clr(t.id)); admLog(AD('Alle Rekorde zurückgesetzt', 'All records reset')); renderAdmin(); });
}
function aUnlock(r) {
  const cats = [...new Set(CAT_LIST.map(i => i.cat))], d = eco();
  r.innerHTML = `<h2>${AD('Freischaltungen', 'Unlocks')}</h2><div class="admgrid">${cats.map(c => { const all = CAT_LIST.filter(i => i.cat === c), n = all.filter(i => owns(i.id)).length; return `<div class="admcard"><small>${catLabel(c)}</small><b>${n} / ${all.length}</b><button class="btn sm" data-c="${c}" type="button">${AD('Alle freischalten', 'Unlock all')}</button></div>`; }).join('')}
   ${card(AD('Fahrer / Teams / Fahrzeuge / Strecken', 'Drivers / teams / cars / tracks'), AD('immer frei', 'always open'), AD('22 Fahrer · 11 Teams · 24 Strecken', '22 drivers · 11 teams · 24 tracks'))}</div>
  <div class="btns"><button class="btn pri big" id="uAll" type="button">🔓 ${AD('ALLES freischalten', 'Unlock EVERYTHING')}</button><button class="btn" id="uRew" type="button">${AD('Karrierebelohnungen freischalten', 'Unlock career rewards')}</button></div>
  <p class="mute">${AD('„Karrierebelohnungen“ setzt die Statistik (Titel, Regensieg, Grand Prix, 25 Rennen, 3 Siege) auf die Freischaltbedingungen. Das ändert auch Trophäen und Profilwerte.', '"Career rewards" lifts the stats (title, rain win, grand prix, 25 races, 3 wins) to the unlock thresholds. This also changes trophies and profile numbers.')}</p>`;
  r.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { CAT_LIST.filter(i => i.cat === b.dataset.c).forEach(i => { d.own[i.id] = 1; }); ecoSave(); admLog(AD('Freigeschaltet', 'Unlocked') + ': ' + b.dataset.c); renderAdmin(); });
  $('#uAll').onclick = () => admConfirm(AD('Wirklich alle Gegenstände freischalten?', 'Really unlock all items?'), () => { CAT_LIST.forEach(i => { d.own[i.id] = 1; }); ecoSave(); admLog(AD('ALLES freigeschaltet', 'EVERYTHING unlocked')); renderAdmin(); });
  $('#uRew').onclick = () => admConfirm(AD('Statistik auf Freischaltschwellen anheben?', 'Raise stats to unlock thresholds?'), () => { const s = d.stats; s.titles = Math.max(s.titles, 1); s.rainWins = Math.max(s.rainWins, 1); s.grand = Math.max(s.grand, 1); s.races = Math.max(s.races, 25); s.wins = Math.max(s.wins, 3); ecoSave(); admLog(AD('Karrierebelohnungen freigeschaltet', 'Career rewards unlocked')); renderAdmin(); });
}
function aRace(r) {
  const live = session && session.type === 'race' && flow !== 'none' && scr === 'race', sel = admSel.race || { trk: state.trackIdx, laps: 5, wx: 'dry', diff: state.diff };
  admSel.race = sel;
  r.innerHTML = `<h2>${AD('Rennkontrolle', 'Race control')}</h2>
   <div class="admrow2"><label>${AD('Strecke', 'Track')}<select id="rT">${TRACKS.map((t, i) => `<option value="${i}"${i === sel.trk ? ' selected' : ''}>${t.country}</option>`).join('')}</select></label>
   <label>${AD('Runden', 'Laps')}<input id="rL" type="number" min="1" max="100" value="${sel.laps}"></label>
   <label>${AD('Wetter', 'Weather')}<select id="rW">${['dry', 'drizzle', 'rain', 'dynamic'].map(w => `<option value="${w}"${w === sel.wx ? ' selected' : ''}>${w}</option>`).join('')}</select></label>
   <label>${AD('KI-Schwierigkeit', 'AI difficulty')}<select id="rD">${[0, 1, 2, 3, 4].map(v => `<option value="${v}"${v === sel.diff ? ' selected' : ''}>${v}</option>`).join('')}</select></label></div>
   <div class="btns"><button class="btn pri" id="rStart" type="button">▶ ${AD('Rennen starten', 'Start race')}</button></div>
   <h3>${AD('Laufendes Rennen', 'Running race')} ${live ? '' : '<small class="mute">(' + AD('kein Rennen aktiv – im Rennen über das Pausenmenü „Admin“ öffnen', 'no race running – open "Admin" from the pause menu during a race') + ')</small>'}</h3>
   <div class="btns"><button class="btn" id="rPause" type="button"${live ? '' : ' disabled'}>⏸ ${AD('Pausieren', 'Pause')}</button><button class="btn" id="rRes" type="button"${live ? '' : ' disabled'}>⏵ ${AD('Fortsetzen', 'Resume')}</button><button class="btn danger" id="rEnd" type="button"${live ? '' : ' disabled'}>⏹ ${AD('Rennen beenden', 'End race')}</button></div>
   <div class="btns"><button class="btn" data-w="dry" type="button"${live ? '' : ' disabled'}>☀ ${AD('Trocken', 'Dry')}</button><button class="btn" data-w="0.25" type="button"${live ? '' : ' disabled'}>🌦 ${AD('Leichter Regen', 'Light rain')}</button><button class="btn" data-w="0.9" type="button"${live ? '' : ' disabled'}>🌧 ${AD('Starkregen', 'Heavy rain')}</button>
   <button class="btn" data-e="sc" type="button"${live ? '' : ' disabled'}>🚗 Safety Car</button><button class="btn" data-e="vsc" type="button"${live ? '' : ' disabled'}>VSC</button><button class="btn" data-e="ai" type="button"${live ? '' : ' disabled'}>${AD('KI-Fahrer ausfallen lassen', 'Retire an AI car')}</button></div>
   <div class="admrow"><label>${AD('Rennlänge ändern (Runden)', 'Change length (laps)')}<input id="rLen" type="number" min="1" max="100" value="${live ? session.laps : 5}"></label><button class="btn" id="rLenS" type="button"${live ? '' : ' disabled'}>${AD('Setzen', 'Set')}</button><label>${AD('KI-Tempo %', 'AI pace %')}<input id="rPace" type="number" min="60" max="130" value="${OPT.aiPace}"></label><button class="btn" id="rPaceS" type="button">${AD('Setzen', 'Set')}</button></div>`;
  const rd = () => { sel.trk = +$('#rT').value; sel.laps = clamp(Math.round(admNum($('#rL').value, 5)), 1, 100); sel.wx = $('#rW').value; sel.diff = +$('#rD').value; };
  $('#rStart').onclick = () => { rd(); state.diff = sel.diff; state.trackIdx = sel.trk; state.weather = sel.wx; admLog(AD('Rennen gestartet', 'Race started') + ': ' + TRACKS[sel.trk].country + ', ' + sel.laps + ' ' + AD('Runden', 'laps')); const o = { type: 'race', trackIdx: sel.trk, laps: sel.laps, weather: sel.wx }; admOk = false; $('#adminOv').hidden = true; if (live) { try { leaveSession(); } catch (e) { /* */ } } startSession(o); };
  $('#rPause').onclick = () => { admLog(AD('Rennen pausiert', 'Race paused')); $('#adminOv').hidden = true; pause(true); };
  $('#rRes').onclick = () => { admLog(AD('Rennen fortgesetzt', 'Race resumed')); admOk = false; $('#adminOv').hidden = true; pause(false); };
  $('#rEnd').onclick = () => admConfirm(AD('Rennen beenden?', 'End race?'), () => { admLog(AD('Rennen beendet', 'Race ended')); admOk = false; $('#adminOv').hidden = true; $('#pauseOv').hidden = true; flow = 'none'; leaveSession(); });
  r.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { const v = b.dataset.w === 'dry' ? 0 : +b.dataset.w; WX.plan = { t0: -1, peak: v, t1: 1e9 }; if (!v) WX.plan = null; admLog(AD('Wetter geändert', 'Weather changed') + ': ' + b.dataset.w); admToast(AD('Wetter wird umgestellt', 'Weather changing')); });
  r.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { const k = b.dataset.e; let ok = false; if (k === 'ai') { const c = cars.find(x => !x.isPlayer && !x.dnf && !x.finished); if (c) { c.dnf = true; c.dnfT = raceT; ok = true; } } else { const e0 = RC.ev, l0 = RC.last; RC.ev = true; RC.last = -999; ok = rcDeploy(k, 'admin'); RC.ev = e0; if (!ok) RC.last = l0; } admLog(AD('Ereignis ausgelöst', 'Event triggered') + ': ' + k + (ok ? '' : ' (nicht möglich)')); admToast(ok ? AD('Ausgelöst', 'Triggered') : AD('Jetzt nicht möglich', 'Not possible now')); });
  $('#rLenS').onclick = () => { const v = clamp(Math.round(admNum($('#rLen').value, session.laps)), 1, 100); admLog(AD('Rennlänge', 'Race length') + ': ' + session.laps + ' → ' + v); session.laps = v; admToast(AD('Gesetzt', 'Set')); };
  $('#rPaceS').onclick = () => { OPT.aiPace = clamp(Math.round(admNum($('#rPace').value, 100)), 60, 130); saveOpts(); admLog(AD('KI-Tempo', 'AI pace') + ': ' + OPT.aiPace); admToast(AD('Gesetzt', 'Set')); };
}
function aLog(r) {
  const l = admGet('adm.log', []);
  r.innerHTML = `<h2>${AD('Admin-Protokoll', 'Admin log')}</h2><div class="btns"><button class="btn danger" id="lClr" type="button">${AD('Protokoll leeren', 'Clear log')}</button></div><div class="tblwrap"><table class="tbl"><thead><tr><th>${AD('Zeit', 'Time')}</th><th>${AD('Aktion', 'Action')}</th><th>${AD('Vorher', 'Before')}</th><th>${AD('Nachher', 'After')}</th><th>Δ</th></tr></thead><tbody>${l.map(e => `<tr><td>${new Date(e.t).toLocaleString(langInfo().loc)}</td><td>${e.a}</td><td>${e.prev != null ? (typeof e.prev === 'number' && Math.abs(e.prev) > 999 ? fmtCoins(e.prev) : e.prev) : ''}</td><td>${e.next != null ? (typeof e.next === 'number' && Math.abs(e.next) > 999 ? fmtCoins(e.next) : e.next) : ''}</td><td>${e.delta != null ? (e.delta >= 0 ? '+' : '') + fmtCoins(e.delta) : ''}</td></tr>`).join('') || `<tr><td colspan="5" class="mute">${AD('Noch keine Einträge', 'No entries yet')}</td></tr>`}</tbody></table></div>`;
  $('#lClr').onclick = () => admConfirm(AD('Protokoll wirklich leeren?', 'Really clear the log?'), () => { admSet('adm.log', []); renderAdmin(); });
}
