// ===================================================================================================================
// OPEN WORLD · PADDOCK-LEBEN: Smartphone, Pressekonferenz, Briefing, Merch, Missionen, Fahrer-Interaktion (Autogramm/Foto),
// Parc Fermé + Siegerehrung (Kamerafahrt), Boxenstopp-Crew + fahrende Autos, Telemetrie-Monitore, 3D-Sound, Durchsagen, Regenschirme.
// Wird als Aufsatz auf die bestehende Open World gelegt (Wrapper um owBuildPaddock / owTalk / owCamera / owWorldAnim).
// ===================================================================================================================
const OWL = { pad: null, t: 0, hrT: 0, missT: 0, hudT: 0, umbT: 0, paT: 25, monT: 0, tipShown: false, err: 0, cine: null, runT: 6, flashT: 0 };
const owLifeCfgDef = { spatial: true, pa: true, vol: 0.8, umbrella: true, notif: true };
function owLifeS() {
  const s = OW.save; if (!s.life) s.life = {}; const L = s.life;
  const d = { rep: 50, fans: 120, morale: 70, msgs: [], unread: 0, hrs: -1, autos: {}, shots: 0, posted: 0, miss: {}, int: { n: 0, day: -9 }, brief: { day: -9, focus: '' }, spons: { day: -9 }, agent: { day: -9 }, merch: {}, posts: [], pod: 0, pits: 0, titles: [], track: '' };
  for (const k in d) if (L[k] === undefined) L[k] = d[k];
  if (!L.cfg) L.cfg = {}; for (const k in owLifeCfgDef) if (L.cfg[k] === undefined) L.cfg[k] = owLifeCfgDef[k];
  return L;
}
const owlClamp = (v, a, b) => Math.max(a, Math.min(b, v));
const owlDayType = () => OW.save.day % 3;
const owlDayName = () => [MZ('Freitag · Training', 'Friday · Practice'), MZ('Samstag · Qualifying', 'Saturday · Qualifying'), MZ('Sonntag · Rennen', 'Sunday · Race')][owlDayType()];
function owlMyTeam() { const i = (typeof state !== 'undefined' ? state.teamIdx : 0) | 0; return TEAMS[owlClamp(i, 0, TEAMS.length - 1)]; }
function owlMyDrv() { const T = owlMyTeam(), j = (typeof state !== 'undefined' ? state.drvIdx : 0) | 0; return T.drivers[owlClamp(j, 0, 1)]; }
const owlPOI = id => OW.POIS.find(p => p.id === id);
function owlPadP() { const p = owlPOI('paddock'); return p || { x: 0, z: 0 }; }
const owlGx = i => -170 + i * 34;
const owlDist = (x, z) => Math.hypot(OW.pl.x - x, OW.pl.z - z);
const owlFmtMS = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
function owlPick(a, seed) { return a[Math.abs(seed | 0) % a.length]; }

// ---------------------------------------------------------------------------------------------------------------------------
// MISSIONEN
const OWL_MISS = [
  { id: 'boss', ic: '👔', n: ['Sprich mit deinem Teamchef', 'Talk to your team principal'], d: ['Der Teamchef sitzt im Büro im ersten Stock des Team-HQ.', 'The team principal sits in the office on the first floor of the team HQ.'], rew: { c: 1500, xp: 40, rep: 3 }, at: () => { const h = owlPOI('hq'); return h ? [h.x - 27, h.z + 13] : null; } },
  { id: 'eng', ic: '🎧', n: ['Finde deinen Renningenieur', 'Find your race engineer'], d: ['Dein Ingenieur steht hinter deiner Garage im Paddock.', 'Your engineer stands behind your garage in the paddock.'], rew: { c: 1200, xp: 35, rep: 2 }, at: () => { const P = owlPadP(), i = TEAMS.indexOf(owlMyTeam()); return [P.x + owlGx(i), P.z + 108]; } },
  { id: 'garage', ic: '🏁', n: ['Besuche deine Teamgarage', 'Visit your team garage'], d: ['Lauf in deine Garage und sieh dir die Crew an.', 'Walk into your garage and watch the crew.'], rew: { c: 1000, xp: 30, rep: 2 }, at: () => { const P = owlPadP(), i = TEAMS.indexOf(owlMyTeam()); return [P.x + owlGx(i), P.z + 150]; } },
  { id: 'inspect', ic: '🔧', n: ['Untersuche dein Fahrzeug', 'Inspect your car'], d: ['Stell dich ans Auto in deiner Garage und drücke E.', 'Stand next to the car in your garage and press E.'], rew: { c: 1400, xp: 40, rep: 2 }, at: () => { const P = owlPadP(), i = TEAMS.indexOf(owlMyTeam()); return [P.x + owlGx(i), P.z + 158]; } },
  { id: 'brief', ic: '📋', n: ['Besuche das Fahrerbriefing', 'Attend the driver briefing'], d: ['Der Briefing-Raum liegt links vom Pressezentrum.', 'The briefing room is left of the press centre.'], rew: { c: 1800, xp: 50, rep: 3 }, at: () => { const P = owlPadP(); return [P.x - 64, P.z + 60]; } },
  { id: 'press', ic: '🎤', n: ['Nimm an einer Pressekonferenz teil', 'Attend a press conference'], d: ['Die Bühne steht vor dem Pressezentrum.', 'The stage stands in front of the press centre.'], rew: { c: 2200, xp: 60, rep: 4 }, at: () => { const P = owlPadP(); return [P.x + 20, P.z + 62]; } },
  { id: 'meet', ic: '🤝', n: ['Triff einen anderen Fahrer', 'Meet another driver'], d: ['Sprich vor einer fremden Garage mit einem Fahrer.', 'Talk to a driver in front of another team’s garage.'], rew: { c: 1600, xp: 45, rep: 3 }, at: () => { const P = owlPadP(), i = (TEAMS.indexOf(owlMyTeam()) + 1) % TEAMS.length; return [P.x + owlGx(i), P.z + 163]; } },
  { id: 'podium', ic: '🏆', n: ['Besuche das Podium', 'Visit the podium'], d: ['Das Podium steht links im Paddock. Mit E startest du die Siegerehrung.', 'The podium stands on the left of the paddock. Press E to watch the ceremony.'], rew: { c: 3000, xp: 80, rep: 5 }, at: () => { const P = owlPadP(); return [P.x - 110, P.z + 84]; } },
];
const OWL_TITLES = { rookie: ['Paddock-Neuling', 'Paddock rookie'], pro: ['Paddock-Profi', 'Paddock pro'] };
function owLifeMission(id) {
  const L = owLifeS(); if (L.miss[id]) return; const M = OWL_MISS.find(m => m.id === id); if (!M) return;
  L.miss[id] = OW.save.day + 1; L.rep = owlClamp(L.rep + M.rew.rep, 0, 100); owGain(M.rew.c, 'mission', M.rew.xp);
  owToast(`🎯 ${MZ('Mission erledigt', 'Mission done')}: ${MZ(M.n[0], M.n[1])} (+${M.rew.c} 🪙, +${M.rew.xp} XP)`);
  owLifeMsg(MZ('Team', 'Team'), MZ(`Mission „${M.n[0]}“ abgeschlossen. Weiter so!`, `Mission “${M.n[1]}” completed. Keep it up!`));
  const left = OWL_MISS.filter(m => !L.miss[m.id]); if (!left.length && !L.titles.includes('pro')) { L.titles.push('pro'); owToast('🏅 ' + MZ('Titel freigeschaltet: Paddock-Profi', 'Title unlocked: Paddock pro')); owGain(5000, 'mission', 150); }
  else if (!L.titles.includes('rookie')) L.titles.push('rookie');
  L.track = (left[0] || {}).id || ''; owLifeHud(true);
}
function owLifeNextMission() { const L = owLifeS(); return OWL_MISS.find(m => m.id === L.track && !L.miss[m.id]) || OWL_MISS.find(m => !L.miss[m.id]) || null; }
function owLifeMissCheck() {
  const P = owlPadP(), p = OW.pl, i = TEAMS.indexOf(owlMyTeam()), gx = P.x + owlGx(i);
  if (p.mode === 'foot' && p.fl === 0) {
    if (Math.abs(p.x - gx) < 11 && p.z > P.z + 138 && p.z < P.z + 162) owLifeMission('garage');
    if (owlDist(P.x - 110, P.z + 78) < 12) owLifeMission('podium');
  }
}

// ---------------------------------------------------------------------------------------------------------------------------
// NACHRICHTEN (aktualisieren sich während des Rennwochenendes mit der Spielzeit)
const OWL_MSG = [
  { h: 7, d: 0, f: ['Teamchef', 'Team principal'], t: () => [`Guten Morgen! Freitag, Trainingstag. Wir testen heute Reifen und Setup – ${owlMyDrv().last}, zeig, was drinsteckt.`, `Good morning! Friday, practice day. We test tyres and setup today – ${owlMyDrv().last}, show what you have.`] },
  { h: 10, d: 0, f: ['Renningenieur', 'Race engineer'], t: () => ['FP1 startet gleich. Plan: zwei Runs auf Medium, dann ein Quali-Sim auf Soft.', 'FP1 starts soon. Plan: two runs on mediums, then a quali sim on softs.'] },
  { h: 16, d: 0, f: ['Presse', 'Press'], t: () => ['Der Pressetermin morgen früh wurde bestätigt. Bitte kurz im Pressezentrum melden.', 'Tomorrow’s press slot is confirmed. Please check in at the press centre.'] },
  { h: 8, d: 1, f: ['Teamchef', 'Team principal'], t: () => ['Samstag, Qualifying. Wir brauchen eine saubere Q3-Runde – keine Experimente.', 'Saturday, qualifying. We need a clean Q3 lap – no experiments.'] },
  { h: 12, d: 1, f: ['Renningenieur', 'Race engineer'], t: () => [`Streckentemperatur steigt. ${OW.wx === 'rain' || OW.wx === 'storm' ? 'Regen möglich – bleib flexibel.' : 'Wir erwarten trockene Bedingungen.'}`, `Track temperature rising. ${OW.wx === 'rain' || OW.wx === 'storm' ? 'Rain possible – stay flexible.' : 'We expect dry conditions.'}`] },
  { h: 15, d: 1, f: ['Sponsor', 'Sponsor'], t: () => ['Tolle Show heute! Unsere Marke wurde 4,2 Mio. Mal gesehen. Lass uns morgen feiern.', 'Great show today! Our brand reached 4.2 million views. Let’s celebrate tomorrow.'] },
  { h: 8, d: 2, f: ['Teamchef', 'Team principal'], t: () => ['Renntag! Fokus auf den Start. Die Reifenstrategie ist im Briefing.', 'Race day! Focus on the start. Tyre strategy is in the briefing.'] },
  { h: 11, d: 2, f: ['Mutter', 'Mum'], t: () => ['Viel Erfolg heute, wir schauen alle zu! Pass auf dich auf ❤️', 'Good luck today, we are all watching! Take care ❤️'] },
  { h: 14, d: 2, f: ['Renningenieur', 'Race engineer'], t: () => ['Boxenstopp-Fenster ab Runde 15. Funk bleibt offen. Kein Stress.', 'Pit window opens on lap 15. Radio stays open. No stress.'] },
  { h: 18, d: 2, f: ['Teamchef', 'Team principal'], t: () => ['Gutes Wochenende! Morgen geht’s weiter – Debrief im Büro.', 'Good weekend! We continue tomorrow – debrief in the office.'] },
  { h: 13, d: null, f: ['Agent', 'Agent'], t: () => ['Mehrere Sponsoren fragen nach einem Termin. Ruf mich an, wenn du Zeit hast.', 'Several sponsors want a meeting. Call me when you have time.'] },
  { h: 20, d: null, f: ['Fan-Club', 'Fan club'], t: () => [`Wir sind jetzt ${owLifeS().fans} Fans! Danke für die Autogramme!`, `We are now ${owLifeS().fans} fans! Thanks for the autographs!`] },
];
function owLifeMsg(from, text) {
  const L = owLifeS(); L.msgs.unshift({ f: from, t: text, day: OW.save.day, h: OW.save.time }); if (L.msgs.length > 40) L.msgs.length = 40; L.unread++;
  if (L.cfg.notif) owToast('📱 ' + from + ': ' + text.slice(0, 70) + (text.length > 70 ? '…' : '')); owLifeHud(true);
}
function owLifeMsgTick() {
  const L = owLifeS(), hr = Math.floor(OW.save.time), key = OW.save.day * 24 + hr; if (L.hrs === key) return; const prev = L.hrs; L.hrs = key; if (prev < 0) return;
  const dt = owlDayType(); for (const m of OWL_MSG) if (m.h === hr && (m.d === null || m.d === dt)) { const t = m.t(); owLifeMsg(MZ(m.f[0], m.f[1]), MZ(t[0], t[1])); }
}

// ---------------------------------------------------------------------------------------------------------------------------
// SMARTPHONE
const OWL_APPS = [['msg', '💬', 'Nachrichten', 'Messages'], ['drv', '🪪', 'Fahrerprofil', 'Driver profile'], ['cal', '📅', 'Kalender', 'Calendar'], ['news', '📰', 'Teamnews', 'Team news'], ['soc', '📸', 'Social', 'Social'], ['stat', '📊', 'Statistiken', 'Statistics'], ['map', '🗺', 'Karte', 'Map'], ['con', '📞', 'Kontakte', 'Contacts'], ['mis', '🎯', 'Missionen', 'Missions'], ['set', '⚙️', 'Einstellungen', 'Settings']];
let owPh = { m: null, app: 'home' };
function owPhone() {
  if (OW.modals.length || OWL.cine) return; const L = owLifeS();
  const m = owModal(`<div class="ph"><div class="ph-top"><b id="phT"></b><span>📶 FFnet · 🔋 100%</span></div><div class="ph-scr" id="phScr"></div><div class="ph-nav"><button class="btn" id="phH" type="button">⌂</button><button class="btn pri" id="phX" type="button">✕</button></div></div>`, 'phone');
  owPh.m = m; owPh.app = 'home'; m.querySelector('#phX').onclick = owModalClose; m.querySelector('#phH').onclick = () => owPhGo('home'); owPhGo('home'); L.unread = 0; owLifeHud(true);
}
function owPhGo(app, arg) {
  const m = owPh.m; if (!m || !m.isConnected) return; owPh.app = app; const L = owLifeS(), scr = m.querySelector('#phScr'), hh = Math.floor(OW.save.time), mm = Math.floor((OW.save.time - hh) * 60);
  m.querySelector('#phT').textContent = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0') + ' · ' + owlDayName();
  const T = owlMyTeam(), D = owlMyDrv(); let h = '', bind = null;
  const back = `<button class="btn ph-back" data-g="home" type="button">‹ ${MZ('Zurück', 'Back')}</button>`;
  if (app === 'home') {
    h = `<div class="ph-grid">${OWL_APPS.map(a => `<button class="ph-app" data-g="${a[0]}" type="button"><i>${a[1]}</i><span>${MZ(a[2], a[3])}</span>${a[0] === 'msg' && L.msgs.length ? `<em>${L.msgs.length}</em>` : ''}</button>`).join('')}</div><div class="ph-tip mute">${MZ('Tipp: Mit P öffnest du das Handy jederzeit.', 'Tip: press P any time to open the phone.')}</div>`;
  } else if (app === 'msg') {
    h = back + `<h4>${MZ('Nachrichten', 'Messages')}</h4>` + (L.msgs.length ? L.msgs.map(x => `<div class="ph-bub"><b>${x.f}</b><small>${MZ('Tag', 'Day')} ${x.day + 1} · ${String(Math.floor(x.h)).padStart(2, '0')}:00</small><p>${x.t}</p></div>`).join('') : `<p class="mute">${MZ('Noch keine Nachrichten. Neue kommen im Laufe des Wochenendes.', 'No messages yet. New ones arrive during the race weekend.')}</p>`);
  } else if (app === 'drv') {
    const pts = typeof career !== 'undefined' && career ? (typeof playerPts === 'function' ? playerPts() : 0) : 0, wins = typeof career !== 'undefined' && career ? career.wins || 0 : 0;
    h = back + `<div class="ph-card" style="border-color:${T.color}"><b>#${D.num} ${D.first} ${D.last}</b><small>${T.name} · ${D.nat || ''}</small><div class="ph-kv"><span>${MZ('Reputation', 'Reputation')}</span><b>${Math.round(L.rep)}/100</b><span>${MZ('Fans', 'Fans')}</span><b>${L.fans.toLocaleString()}</b><span>${MZ('Teamstimmung', 'Team morale')}</span><b>${Math.round(L.morale)}%</b><span>${MZ('Karriere-Punkte', 'Career points')}</span><b>${pts}</b><span>${MZ('Siege', 'Wins')}</span><b>${wins}</b></div>${L.titles.length ? `<div class="ph-titles">${L.titles.map(t => '🏅 ' + MZ(OWL_TITLES[t][0], OWL_TITLES[t][1])).join('<br>')}</div>` : ''}</div>`;
  } else if (app === 'cal') {
    const r0 = typeof career !== 'undefined' && career ? career.round : 0, list = [];
    for (let k = 0; k < 6; k++) { const t = TRACKS[(r0 + k) % TRACKS.length]; list.push(`<tr><td>${(r0 + k) % TRACKS.length + 1}</td><td>${t.country}</td><td>${t.city}</td></tr>`); }
    const dt = owlDayType();
    h = back + `<h4>${MZ('Dieses Wochenende', 'This weekend')}</h4><table class="ow-keys2"><tr class="${dt === 0 ? 'cur' : ''}"><td>${MZ('Freitag', 'Friday')}</td><td>FP1 11:30 · FP2 15:00</td></tr><tr class="${dt === 1 ? 'cur' : ''}"><td>${MZ('Samstag', 'Saturday')}</td><td>FP3 11:30 · Quali 15:00</td></tr><tr class="${dt === 2 ? 'cur' : ''}"><td>${MZ('Sonntag', 'Sunday')}</td><td>${MZ('Rennen', 'Race')} 15:00</td></tr></table><h4>${MZ('Kommende Rennen', 'Upcoming races')}</h4><table class="ow-keys2">${list.join('')}</table>`;
  } else if (app === 'news') {
    const lines = []; if (typeof career !== 'undefined' && career) { const all = []; TEAMS.forEach(t => t.drivers.forEach(d => all.push({ t, d, p: career.pts[t.id + d.num] !== undefined ? career.pts[t.id + d.num] : 0 }))); }
    const gens = [[`${T.short}: Die Fabrik meldet neue Aero-Teile für das nächste Rennen.`, `${T.short}: the factory reports new aero parts for the next race.`], [`${D.last} im Fokus – Experten loben die Rennintelligenz.`, `${D.last} in focus – experts praise race intelligence.`], [`Reifenhersteller: Soft-Mischung hält auf dieser Strecke nur ca. 12 Runden.`, `Tyre maker: the soft compound lasts only ~12 laps here.`], [`Wetterdienst: ${OW.wx === 'rain' || OW.wx === 'storm' ? 'Regenrisiko am Renntag hoch.' : 'Rennen voraussichtlich trocken.'}`, `Weather service: ${OW.wx === 'rain' || OW.wx === 'storm' ? 'high rain risk on race day.' : 'race expected to be dry.'}`], [`Fan-Umfrage: ${Math.round(L.fans / 12)}% unserer Leser tippen auf ${T.short}.`, `Fan poll: ${Math.round(L.fans / 12)}% of our readers back ${T.short}.`]];
    h = back + `<h4>${MZ('Teamnews', 'Team news')}</h4>` + gens.map(g => `<div class="ph-bub"><p>${MZ(g[0], g[1])}</p></div>`).join('');
  } else if (app === 'soc') {
    const base = [['@pitwall_fan', 'Was für ein Paddock-Tag! 🏎️', 'What a paddock day! 🏎️'], ['@tifosi_99', `${T.short} liegt heute vorn, ich sag’s euch.`, `${T.short} are ahead today, mark my words.`], ['@regenradar', OW.wx === 'rain' || OW.wx === 'storm' ? 'Regen im Anmarsch! Intermediates bereit?' : 'Sonne satt – Reifen-Show!', OW.wx === 'rain' || OW.wx === 'storm' ? 'Rain incoming! Intermediates ready?' : 'Plenty of sun – tyre show!']];
    const mine = L.posts.slice(0, 6).map(p => `<div class="ph-bub me"><b>@${D.last.toLowerCase()}</b><p>${p}</p></div>`).join('');
    h = back + `<h4>${MZ('Social', 'Social')} · ${L.fans.toLocaleString()} ${MZ('Fans', 'fans')}</h4>${L.shots > L.posted ? `<button class="btn pri" id="phPost" type="button">📸 ${MZ('Foto posten', 'Post photo')} (${L.shots - L.posted})</button>` : `<p class="mute">${MZ('Mach Fotos mit Fahrern, um Beiträge zu posten.', 'Take photos with drivers to post.')}</p>`}${mine}` + base.map(b => `<div class="ph-bub"><b>${b[0]}</b><p>${MZ(b[1], b[2])}</p></div>`).join('');
    bind = () => { const b = m.querySelector('#phPost'); if (b) b.onclick = () => { L.posted++; L.fans += 40 + Math.round(L.rep / 4); L.rep = owlClamp(L.rep + 0.5, 0, 100); L.posts.unshift(MZ('Foto mit einem Kollegen im Paddock 📸 #FormelFritten', 'Photo with a fellow driver in the paddock 📸 #FormelFritten')); owToast('❤️ ' + MZ('Beitrag kommt gut an: +Fans', 'Post is a hit: +fans')); owPhGo('soc'); }; };
  } else if (app === 'stat') {
    const st = OW.save.st, tot = Object.keys(L.merch).reduce((a, k) => a + L.merch[k], 0);
    h = back + `<h4>${MZ('Statistiken', 'Statistics')}</h4><div class="ph-kv big"><span>${MZ('Gefahrene km', 'Distance')}</span><b>${(st.km || 0).toFixed(1)}</b><span>${MZ('Höchstgeschwindigkeit', 'Top speed')}</span><b>${Math.round(st.top || 0)} km/h</b><span>${MZ('Autogramme', 'Autographs')}</span><b>${Object.keys(L.autos).length}/22</b><span>${MZ('Fotos', 'Photos')}</span><b>${L.shots}</b><span>${MZ('Pressekonferenzen', 'Press conferences')}</span><b>${L.int.n}</b><span>${MZ('Boxenstopps gesehen', 'Pit stops watched')}</span><b>${L.pits}</b><span>${MZ('Siegerehrungen', 'Ceremonies')}</span><b>${L.pod}</b><span>${MZ('Missionen', 'Missions')}</span><b>${Object.keys(L.miss).length}/${OWL_MISS.length}</b><span>${MZ('Fanartikel', 'Merch items')}</span><b>${tot}</b></div>`;
  } else if (app === 'map') { owModalClose(); setTimeout(owOpenMap, 30); return; }
  else if (app === 'con') {
    h = back + `<h4>${MZ('Kontakte', 'Contacts')}</h4>` + [['boss', '👔', 'Teamchef', 'Team principal'], ['eng', '🎧', 'Renningenieur', 'Race engineer'], ['agent', '💼', 'Agent (Verträge)', 'Agent (contracts)'], ['spons', '🤝', 'Sponsor-Manager', 'Sponsor manager']].map(c => `<button class="ph-row" data-c="${c[0]}" type="button"><i>${c[1]}</i><span>${MZ(c[2], c[3])}</span><em>📞</em></button>`).join('');
    bind = () => m.querySelectorAll('[data-c]').forEach(b => b.onclick = () => owPhCall(b.dataset.c));
  } else if (app === 'mis') {
    const nx = owLifeNextMission();
    h = back + `<h4>${MZ('Missionen', 'Missions')} · ${Object.keys(L.miss).length}/${OWL_MISS.length}</h4>` + OWL_MISS.map(M => `<div class="ph-mis ${L.miss[M.id] ? 'done' : ''} ${nx && nx.id === M.id ? 'cur' : ''}"><i>${L.miss[M.id] ? '✅' : M.ic}</i><div><b>${MZ(M.n[0], M.n[1])}</b><small>${MZ(M.d[0], M.d[1])}</small><small class="rw">+${M.rew.c} 🪙 · +${M.rew.xp} XP · +${M.rew.rep} ${MZ('Rep.', 'rep.')}</small></div>${L.miss[M.id] ? '' : `<button class="btn" data-w="${M.id}" type="button">📍</button>`}</div>`).join('');
    bind = () => m.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { const M = OWL_MISS.find(x => x.id === b.dataset.w), a = M.at(); if (a) { OW.wp = { x: a[0], z: a[1], label: MZ(M.n[0], M.n[1]) }; L.track = M.id; owToast('📍 ' + MZ('Wegpunkt gesetzt', 'Waypoint set')); owLifeHud(true); } });
  } else if (app === 'set') {
    const c = L.cfg, row = (k, de, en) => `<label class="ph-row"><span>${MZ(de, en)}</span><input type="checkbox" data-k="${k}" ${c[k] ? 'checked' : ''}></label>`;
    h = back + `<h4>${MZ('Einstellungen', 'Settings')}</h4>${row('spatial', '3D-Sound im Paddock', '3D paddock sound')}${row('pa', 'Lautsprecherdurchsagen', 'PA announcements')}${row('umbrella', 'Regenschirme bei Regen', 'Umbrellas in rain')}${row('notif', 'Handy-Benachrichtigungen', 'Phone notifications')}<label class="ph-row"><span>${MZ('Lautstärke Paddock', 'Paddock volume')}</span><input type="range" min="0" max="100" value="${Math.round(c.vol * 100)}" id="phVol"></label><button class="btn" id="phSet" type="button">⚙ ${MZ('Spieleinstellungen', 'Game settings')}</button>`;
    bind = () => { m.querySelectorAll('[data-k]').forEach(i => i.onchange = () => { c[i.dataset.k] = i.checked; }); m.querySelector('#phVol').oninput = e => { c.vol = e.target.value / 100; if (OWLA.bus) OWLA.bus.gain.value = c.vol * 0.55; }; m.querySelector('#phSet').onclick = () => { owModalClose(); setTimeout(() => { try { owOpenSettings(); } catch (e) { /* */ } }, 30); }; };
  }
  scr.innerHTML = h; scr.scrollTop = 0; scr.querySelectorAll('[data-g]').forEach(b => b.onclick = () => owPhGo(b.dataset.g)); if (bind) bind();
}
function owPhCall(who) {
  const L = owLifeS(), D = owlMyDrv(), T = owlMyTeam(); let s = '';
  if (who === 'boss') { s = MZ(`Teamchef: „${D.first}, ich erwarte Konstanz. Komm mal im HQ vorbei – oben im Büro.“`, `Team principal: “${D.first}, I expect consistency. Drop by the HQ – upstairs office.”`); const h = owlPOI('hq'); if (h) OW.wp = { x: h.x - 27, z: h.z + 13, label: MZ('Teamchef-Büro', 'Principal’s office') }; }
  else if (who === 'eng') { s = MZ('Renningenieur: „Ich bin hinter unserer Garage. Ich schick dir den Wegpunkt.“', 'Race engineer: “I’m behind our garage. Sending you the waypoint.”'); const P = owlPadP(), i = TEAMS.indexOf(T); OW.wp = { x: P.x + owlGx(i), z: P.z + 108, label: MZ('Renningenieur', 'Race engineer') }; }
  else if (who === 'agent') {
    if (L.agent.day === OW.save.day) s = MZ('Agent: „Heute ist alles verhandelt. Morgen wieder.“', 'Agent: “Everything is negotiated for today. Tomorrow again.”');
    else { const ok = Math.random() < 0.35 + L.rep / 200; L.agent.day = OW.save.day; if (ok) { const c = 2000 + Math.round(L.fans * 2.2 + L.rep * 30); owGain(c, 'vertrag', 40); s = MZ(`Agent: „Verhandlung erfolgreich! Neuer Bonus: ${c} 🪙.“`, `Agent: “Negotiation successful! New bonus: ${c} 🪙.”`); L.rep = owlClamp(L.rep + 1, 0, 100); } else { s = MZ('Agent: „Das Team hat abgelehnt. Mehr Ergebnisse, dann klappt’s.“', 'Agent: “The team said no. More results and it will work.”'); L.morale = owlClamp(L.morale - 3, 0, 100); } }
  } else if (who === 'spons') {
    if (L.spons.day === OW.save.day) s = MZ('Sponsor-Manager: „Wir sehen uns morgen wieder.“', 'Sponsor manager: “See you tomorrow.”');
    else { owPhSponsor(); return; }
  }
  owInfo(MZ('📞 Anruf', '📞 Call'), `<p>${s}</p>`);
}
function owPhSponsor() {
  const L = owLifeS(), safe = 1500 + Math.round(L.fans * 1.5), risky = 5200 + Math.round(L.rep * 40);
  owInfo(MZ('🤝 Sponsorentermin', '🤝 Sponsor meeting'), `<p>${MZ('Zwei Angebote liegen auf dem Tisch:', 'Two offers are on the table:')}</p>`, [[`${MZ('Sicherer Vertrag', 'Safe deal')}: ${safe} 🪙`, () => { owModalClose(); L.spons.day = OW.save.day; owGain(safe, 'sponsor', 30); L.rep = owlClamp(L.rep + 1, 0, 100); owToast('🤝 ' + MZ('Vertrag unterschrieben', 'Deal signed')); }], [`${MZ('Risiko-Deal', 'Risky deal')}: ${risky} 🪙 (45%)`, () => { owModalClose(); L.spons.day = OW.save.day; if (Math.random() < 0.45) { owGain(risky, 'sponsor', 60); L.rep = owlClamp(L.rep + 2, 0, 100); owToast('💰 ' + MZ('Treffer! Der Sponsor zahlt', 'Jackpot! The sponsor pays')); } else { L.rep = owlClamp(L.rep - 2, 0, 100); owToast(MZ('Der Sponsor springt ab.', 'The sponsor walked away.'), true); } }]]);
}

// ---------------------------------------------------------------------------------------------------------------------------
// PRESSEKONFERENZ / INTERVIEWS
const OWL_Q = [
  { q: ['Wie war dein Wochenende bisher?', 'How has your weekend been so far?'], a: [['Ich war der Schnellste – das Auto fliegt!', 'I was the quickest – the car flies!', 'b'], ['Das Team hat toll gearbeitet, ich bin dankbar.', 'The team did a great job, I’m grateful.', 'h'], ['Wir sind auf einem guten Weg, mal sehen.', 'We’re on a good path, let’s see.', 'd']] },
  { q: ['Dein Teamkollege war heute schneller. Ein Problem?', 'Your team-mate was quicker today. A problem?'], a: [['Nein. Morgen ist er hinter mir.', 'No. Tomorrow he’ll be behind me.', 'b'], ['Er hat es verdient. Ich lerne von ihm.', 'He deserved it. I learn from him.', 'h'], ['Wir pushen uns gegenseitig – das hilft dem Team.', 'We push each other – that helps the team.', 'd']] },
  { q: ['Hast du Respekt vor dem Wetter?', 'Are you wary of the weather?'], a: [['Regen? Ich liebe Regen!', 'Rain? I love rain!', 'b'], ['Ja, wir sind vorsichtig und bereiten uns vor.', 'Yes, we are careful and preparing.', 'h'], ['Wir haben für alles einen Plan.', 'We have a plan for everything.', 'd']] },
  { q: ['Wer ist dein größter Rivale?', 'Who is your biggest rival?'], a: [['Keiner. Ich fahre mein eigenes Rennen.', 'Nobody. I race my own race.', 'b'], ['Alle hier sind Weltklasse.', 'Everyone here is world class.', 'h'], ['Die Teams vor uns – wir wollen sie jagen.', 'The teams ahead – we want to hunt them.', 'd']] },
  { q: ['Wie fühlst du dich vor dem Start?', 'How do you feel before the start?'], a: [['Ich bin bereit für den Sieg.', 'I’m ready to win.', 'b'], ['Aufgeregt, aber konzentriert.', 'Nervous but focused.', 'h'], ['Ruhig. Wir haben alles besprochen.', 'Calm. We’ve discussed everything.', 'd']] },
  { q: ['Das Team will Entwicklungen bringen. Dein Wunsch?', 'The team plans upgrades. Your wish?'], a: [['Mehr Leistung – sonst werden wir nie gewinnen.', 'More power – otherwise we never win.', 'b'], ['Ich vertraue den Ingenieuren.', 'I trust the engineers.', 'h'], ['Ausgewogene Verbesserungen sind das Wichtigste.', 'Balanced improvements matter most.', 'd']] },
  { q: ['Was sagst du den Fans in der Tribüne?', 'What do you say to the fans in the grandstand?'], a: [['Ihr seht heute den nächsten Weltmeister!', 'You’re watching tomorrow’s champion!', 'b'], ['Danke für eure Unterstützung – ihr seid unglaublich.', 'Thank you for the support – you are incredible.', 'h'], ['Kommt zahlreich, es wird ein spannendes Rennen.', 'Come in numbers, it’ll be a thrilling race.', 'd']] },
  { q: ['Ein Journalist meint, du seist überbewertet. Antwort?', 'A journalist says you are overrated. Reply?'], a: [['Schau dir die Ergebnisse an und schreib das nochmal.', 'Look at the results and write that again.', 'b'], ['Kritik gehört dazu – ich arbeite weiter.', 'Criticism comes with it – I keep working.', 'h'], ['Ich lasse die Strecke sprechen.', 'I let the track do the talking.', 'd']] },
];
function owLifeInterview() {
  const L = owLifeS(); if (L.int.day === OW.save.day) { owInfo(MZ('🎤 Pressekonferenz', '🎤 Press conference'), `<p>${MZ('Für heute sind alle Fragen beantwortet. Komm morgen wieder.', 'All questions are answered for today. Come back tomorrow.')}</p>`); return; }
  const seed = OW.save.day * 7 + 3, qs = [0, 1, 2].map(k => OWL_Q[(seed + k * 3) % OWL_Q.length]); let i = 0, score = 0;
  const ask = () => {
    if (i >= qs.length) { L.int.day = OW.save.day; L.int.n++; const c = 600 + Math.round(L.rep * 8) + score * 100; owGain(c, 'presse', 50); owLifeMission('press'); owModalClose(); owInfo(MZ('🎤 Konferenz beendet', '🎤 Conference over'), `<p>${MZ('Reputation', 'Reputation')}: <b>${Math.round(L.rep)}/100</b> · ${MZ('Fans', 'Fans')}: <b>${L.fans.toLocaleString()}</b><br>+${c} 🪙</p>`); owLifeMsg(MZ('Presse', 'Press'), MZ('Dein Auftritt wird in den Medien diskutiert.', 'Your appearance is being discussed in the media.')); return; }
    const q = qs[i]; if (OW.modals.length) owModalClose();
    const m = owModal(`<h3>🎤 ${MZ('Pressekonferenz', 'Press conference')} ${i + 1}/${qs.length}</h3><p class="ow-q"><b>${MZ('Journalist', 'Journalist')}:</b> ${MZ(q.q[0], q.q[1])}</p><div class="ow-btns col" id="qb"></div>`);
    const qb = m.querySelector('#qb'); q.a.forEach(a => { const b = el('button', 'btn', MZ(a[0], a[1])); b.type = 'button'; b.onclick = () => {
      let dr = 0, df = 0, dm = 0; if (a[2] === 'b') { dr = L.rep >= 55 ? 4 : -2; df = 30; dm = -1; } else if (a[2] === 'h') { dr = 2; df = 12; dm = 3; } else { dr = 3; df = 18; dm = 1; }
      L.rep = owlClamp(L.rep + dr, 0, 100); L.fans += df; L.morale = owlClamp(L.morale + dm, 0, 100); score += dr > 0 ? 1 : 0; owToast(`${dr >= 0 ? '▲' : '▼'} ${MZ('Reputation', 'Reputation')} ${dr >= 0 ? '+' : ''}${dr} · +${df} ${MZ('Fans', 'fans')}`, dr < 0); i++; ask();
    }; qb.appendChild(b); });
  };
  ask();
}

// ---------------------------------------------------------------------------------------------------------------------------
// BRIEFING, MERCH, FAHRZEUG-CHECK
function owLifeBriefing() {
  const L = owLifeS(); if (L.brief.day === OW.save.day) { owInfo(MZ('📋 Fahrerbriefing', '📋 Driver briefing'), `<p>${MZ('Das heutige Briefing ist erledigt. Dein Fokus:', 'Today’s briefing is done. Your focus:')} <b>${L.brief.focus}</b></p>`); owLifeMission('brief'); return; }
  const opts = [[MZ('Reifenmanagement', 'Tyre management'), MZ('Sanft fahren, Reifen schonen', 'Drive smooth, save the tyres'), 2], [MZ('Überholen', 'Overtaking'), MZ('Aggressiv im DRS-Fenster', 'Aggressive in the DRS zone'), 1], [MZ('Regen-Plan', 'Wet plan'), MZ('Intermediates, früh reagieren', 'Intermediates, react early'), 3], [MZ('Start & erste Runde', 'Start & first lap'), MZ('Sauber ohne Kontakt', 'Clean, no contact'), 2]];
  owInfo(MZ('📋 Fahrerbriefing', '📋 Driver briefing'), `<p>${MZ('Der Renningenieur zeigt die Daten. Wähle deinen Fokus für das Rennwochenende:', 'The race engineer shows the data. Choose your focus for the weekend:')}</p>`, opts.map(o => [`${o[0]} – ${o[1]}`, () => { owModalClose(); L.brief.day = OW.save.day; L.brief.focus = o[0]; L.morale = owlClamp(L.morale + o[2], 0, 100); owGain(500, 'briefing', 35); owToast('📋 ' + MZ('Briefing abgeschlossen: ', 'Briefing done: ') + o[0]); owLifeMission('brief'); }]));
}
const OWL_MERCH = [['cap', '🧢', 'Teamkappe', 'Team cap', 450, 8], ['shirt', '👕', 'Fan-Shirt', 'Fan shirt', 800, 15], ['poster', '🖼', 'Poster', 'Poster', 250, 4], ['model', '🏎', 'Modellauto 1:18', 'Model car 1:18', 1500, 25], ['jacket', '🧥', 'Team-Jacke', 'Team jacket', 2800, 50], ['helm', '⛑', 'Signierter Helm', 'Signed helmet', 9000, 160]];
function owLifeMerch() {
  const L = owLifeS(); const draw = () => {
    if (OW.modals.length) owModalClose(); const T = owlMyTeam();
    const m = owModal(`<h3>🛍 ${MZ('Fan-Shop', 'Fan shop')} · ${T.short}</h3><div class="ow-merch">${OWL_MERCH.map(x => `<button class="ow-mi" data-b="${x[0]}" type="button"><i>${x[1]}</i><b>${MZ(x[2], x[3])}</b><small>${x[4]} 🪙 · +${x[5]} ${MZ('Fans', 'fans')}</small><em>${L.merch[x[0]] ? '× ' + L.merch[x[0]] : ''}</em></button>`).join('')}</div><div class="ow-btns"><button class="btn pri" id="mc" type="button">${MZ('Schließen', 'Close')}</button></div>`, 'wide');
    m.querySelector('#mc').onclick = owModalClose;
    m.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { const x = OWL_MERCH.find(y => y[0] === b.dataset.b); if (owPay(x[4], MZ(x[2], x[3]))) { L.merch[x[0]] = (L.merch[x[0]] || 0) + 1; L.fans += x[5]; L.rep = owlClamp(L.rep + 0.3, 0, 100); owToast('🛍 ' + MZ(x[2], x[3]) + ' ✓'); draw(); } });
  }; draw();
}
function owLifeInspect(i) {
  const T = TEAMS[i], mine = T === owlMyTeam(), up = (typeof career !== 'undefined' && career && career.up) ? career.up : { eng: 0, aero: 0, chas: 0, crew: 0 };
  const pw = Math.round(T.pace * 100), aero = Math.round(70 + T.pace * 25 + (mine ? (up.aero || 0) * 2 : 0)), eng = Math.round(68 + T.pace * 28 + (mine ? (up.eng || 0) * 2 : 0)), chas = Math.round(66 + T.pace * 26 + (mine ? (up.chas || 0) * 2 : 0));
  owInfo(`🔧 ${T.name}`, `<div class="ph-kv big"><span>${MZ('Gesamtpace', 'Overall pace')}</span><b>${pw}</b><span>${MZ('Aerodynamik', 'Aerodynamics')}</span><b>${aero}</b><span>${MZ('Motor', 'Engine')}</span><b>${eng}</b><span>${MZ('Chassis', 'Chassis')}</span><b>${chas}</b><span>${MZ('Fahrer', 'Drivers')}</span><b>${T.drivers.map(d => '#' + d.num + ' ' + d.last).join(' · ')}</b></div><p class="mute">${mine ? MZ('Deine Upgrades aus der Karriere fließen in diese Werte ein.', 'Your career upgrades feed into these values.') : MZ('Fremdes Auto – nur ansehen.', 'Another team’s car – look only.')}</p>`);
  if (mine) owLifeMission('inspect');
}

// ---------------------------------------------------------------------------------------------------------------------------
// FAHRER-MENÜ (Autogramm, Foto, Info) – ersetzt den einfachen Dialog bei Fahrern, Gespräch bleibt erhalten
const owLifeTalkOrig = owTalk;
owTalk = function (npc) {
  try {
    if (npc && npc.name && /Fahrer|Driver/.test(npc.role)) { owLifeDriverMenu(npc); return; }
    if (npc && /Ingenieur|Engineer|Ingenieurin/.test(npc.role)) { const P = owlPadP(), i = TEAMS.indexOf(owlMyTeam()); if (npc.x === undefined || Math.abs(npc.x - (P.x + owlGx(i))) < 3 || /Lena/.test(npc.name)) owLifeMission('eng'); }
    if (npc && /Teamchef|Team principal/.test(npc.role)) owLifeMission('boss');
  } catch (e) { console.warn(e); }
  owLifeTalkOrig(npc);
};
function owLifeFindDrv(name) { for (const T of TEAMS) for (const d of T.drivers) if ((d.first + ' ' + d.last) === name) return { T, d }; return null; }
function owLifeDriverMenu(npc) {
  const L = owLifeS(), f = owLifeFindDrv(npc.name), got = !!L.autos[npc.name];
  const m = owModal(`<div class="ow-dlg"><b>${npc.name}</b><small>${f ? '#' + f.d.num + ' · ' + f.T.name + ' · ' + (f.d.nat || '') : npc.role}</small><p>“${owT(npc.lines[0] || { de: 'Hi!', en: 'Hi!' })}”</p><div class="ow-btns col"><button class="btn" id="dgT" type="button">💬 ${MZ('Gespräch', 'Chat')}</button><button class="btn" id="dgA" type="button">✍ ${MZ('Autogramm', 'Autograph')}${got ? ' ✓' : ''}</button><button class="btn" id="dgP" type="button">📸 ${MZ('Gemeinsames Foto', 'Photo together')}</button><button class="btn" id="dgI" type="button">ℹ ${MZ('Fahrer-Info', 'Driver info')}</button><button class="btn pri" id="dgC" type="button">${MZ('Schließen', 'Close')}</button></div></div>`, 'dlg');
  m.querySelector('#dgC').onclick = owModalClose;
  m.querySelector('#dgT').onclick = () => { owModalClose(); owLifeTalkOrig(npc); };
  m.querySelector('#dgA').onclick = () => { if (L.autos[npc.name]) { owToast(MZ('Autogramm hast du schon.', 'You already have this autograph.')); return; } L.autos[npc.name] = OW.save.day + 1; L.fans += 20; L.rep = owlClamp(L.rep + 0.5, 0, 100); owGain(250, 'autogramm', 10); owToast('✍ ' + MZ('Autogramm von ', 'Autograph from ') + npc.name + ' (+250 🪙)'); owLifeMeet(f); owModalClose(); owLifeDriverMenu(npc); };
  m.querySelector('#dgP').onclick = () => { owModalClose(); owLifeSelfie(npc); owLifeMeet(f); };
  m.querySelector('#dgI').onclick = () => { owModalClose(); const sk = f ? Math.round(f.d.skill * 100) : 80; owInfo(npc.name, `<div class="ph-kv big"><span>${MZ('Team', 'Team')}</span><b>${f ? f.T.name : '–'}</b><span>${MZ('Startnummer', 'Number')}</span><b>${f ? f.d.num : '–'}</b><span>${MZ('Nation', 'Nation')}</span><b>${f ? f.d.nat : '–'}</b><span>${MZ('Fahrerstärke', 'Driver rating')}</span><b>${sk}</b></div>`); };
}
function owLifeMeet(f) { if (f && f.T !== owlMyTeam()) owLifeMission('meet'); }
function owLifeSelfie(npc) {
  const L = owLifeS(); L.shots++; L.fans += 25; OW.save.st.photos = (OW.save.st.photos || 0) + 1; owLifeFlash(); owToast('📸 ' + MZ('Foto mit ', 'Photo with ') + npc.name + ' ✓'); try { OWAud.blip(1200); } catch (e) { /* */ }
}
function owLifeFlash() { let f = document.getElementById('owLifeFlash'); if (!f) { f = el('div'); f.id = 'owLifeFlash'; $('#owOv').appendChild(f); } f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }

// ---------------------------------------------------------------------------------------------------------------------------
// HUD: Handy-Knopf + Missions-Tracker
const owLifeBuildHudOrig = owBuildHud;
owBuildHud = function () {
  owLifeBuildHudOrig();
  try {
    const keys = document.querySelector('#owHud .ow-keys'); if (keys && !$('#owBPh')) { keys.insertAdjacentHTML('beforeend', '<button class="btn" id="owBPh" type="button">📱 P <i id="owPhB"></i></button>'); $('#owBPh').onclick = owPhone; }
    const tl = document.querySelector('#owHud .ow-tl'); if (tl && !$('#owTrk')) { tl.insertAdjacentHTML('beforeend', '<div id="owTrk" class="ow-pill trk" hidden></div>'); $('#owTrk').onclick = () => { owPhone(); setTimeout(() => owPhGo('mis'), 20); }; }
  } catch (e) { console.warn(e); }
};
function owLifeHud(force) {
  const L = owLifeS(), b = $('#owPhB'); if (b) { b.textContent = L.unread ? L.unread : ''; b.style.display = L.unread ? '' : 'none'; }
  const t = $('#owTrk'); if (!t) return; const M = owLifeNextMission(); if (!M) { t.hidden = false; t.textContent = '🏅 ' + MZ('Alle Missionen erledigt', 'All missions done'); return; }
  const a = M.at(), d = a ? Math.round(owlDist(a[0], a[1])) : 0; t.hidden = false; t.textContent = `🎯 ${MZ(M.n[0], M.n[1])}${a ? ' · ' + (d > 999 ? (d / 1000).toFixed(1) + ' km' : d + ' m') : ''}`;
}
function owLifeOpenMissions() { owPhone(); setTimeout(() => owPhGo('mis'), 20); }
