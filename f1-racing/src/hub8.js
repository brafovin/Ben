// ---- Update 8.1: Hall of Fame, Pressezentrum, Rivalitäten, Challenges (Boxenstopp/Qualifying/Saison/Rekorde), Versionsverlauf ----
// Alles nutzt echte Spieldaten (Rennhistorie `hist`, Bestzeiten `best.<id>`, Karriere) und bucht Belohnungen über ecoAdd.
const GAME_VER = '8.3.0';
const H8_CHANGES = [
  { v: '8.3.0', d: '2026-12', de: ['Owner-Menü: vier neue Hauptbereiche in der linken Seitenleiste – VISUAL EDITOR, DATABASE STUDIO, MOD MANAGER, DEVELOPMENT CENTER', 'Globale Suche, Schnellzugriffe, Zurück-Navigation und eigene Icons in allen vier Bereichen', 'Mod Manager: Fahrer-, Team-, Fahrzeug-, Strecken-, Logo-, Helm-, Sound-, Menü- und Sprach-Mods mit Priorität, Konfliktlösung, Import/Export', 'Visual Editor: Button-, Hintergrund-, Farb-/Schrift-Editor, Ebenenverwaltung, Designvorlagen, Live-Vorschau, Wiederherstellungspunkte', 'Development Center: Übersicht, Änderungen, Datenbankstatus, Backups, Speicherplatz, Systemdiagnose'], en: ['Owner menu: four new main areas in the left sidebar – VISUAL EDITOR, DATABASE STUDIO, MOD MANAGER, DEVELOPMENT CENTER', 'Global search, quick access, back navigation and custom icons in all four areas', 'Mod manager: driver, team, vehicle, track, logo, helmet, sound, menu and language mods with priority, conflict resolution, import/export', 'Visual editor: button, background, colour/font editor, layer manager, design templates, live preview, restore points', 'Development center: overview, changes, database status, backups, storage, system diagnosis'] },
  { v: '8.2.0', d: '2026-12', de: ['Owner Studio 3: visueller UI-Editor und Menü-Builder (verschieben, Größe, Farben, Schrift, Rahmen, Animation, eigene Buttons, Layouts)', 'Datenbank-Studio mit Duplikat-Erkennung, Fahrer-/Team-Profilen und Export/Import', 'Übersetzungs-Studio mit eigenen Sprachen', 'Statistik-Editor mit Diagrammen, Screenshot- und Rennmomente-Studio (F9/F8), Test-Center 2 mit Fehlerprotokoll'], en: ['Owner Studio 3: visual UI editor and menu builder (move, resize, colours, font, border, animation, custom buttons, layouts)', 'Database studio with duplicate detection, driver/team profiles and export/import', 'Localization studio with custom languages', 'Statistics editor with charts, screenshot and race-moment studio (F9/F8), test centre 2 with error log'] },
  { v: '8.1.0', d: '2026-12', de: ['Hall of Fame mit Aufnahmekriterien', 'Pressezentrum: Pressekonferenz nach dem Rennen, Fan-/Medien-/Sponsor-Ansehen mit Bonus auf Rennprämien', 'Rivalitäten aus WM-Stand, Podien und Pressekonferenz, mit Duell-Start', 'Challenges: Boxenstopp (spielbar, Crew-Ausbau), Qualifying, Saison, Streckenrekorde', 'Neuer Versionsverlauf'], en: ['Hall of Fame with induction rules', 'Press centre: post-race press conference, fan/media/sponsor standing with bonus on race rewards', 'Rivalries from championship, podiums and press, with duel start', 'Challenges: pit stop (playable, crew upgrades), qualifying, season, track records', 'New version history'] },
  { v: '8.0.0', d: '2026-12', de: ['Render-Pipeline: Bloom, Filmic-Farben, Vignette, MSAA, FPS-Monitor, Auto-Qualität', 'Grafikstufen Niedrig bis Ultra, dynamische Wolken, Sonne/Mond/Sterne, Lackspiegelung'], en: ['Render pipeline: bloom, filmic colour, vignette, MSAA, FPS monitor, auto quality', 'Graphics levels Low to Ultra, dynamic clouds, sun/moon/stars, paint reflections'] },
  { v: '7.5.0', d: '2026-12', de: ['Case-System mit Roulette, Inventar, Sammlung, Marktplatz und Owner-Verwaltung', 'Einfaches Build-Menü mit 78 Objekten, Fertigbauten und Vorlagen', 'Owner Studio 2.0: Aufgaben, Bugs, Update-Creator, Spielmodi, Website-Editor, Logic-Builder, Testcenter'], en: ['Case system with roulette, inventory, collection, market and owner tools', 'Easy build menu with 78 objects, prefabs and templates', 'Owner Studio 2.0: tasks, bugs, update creator, game modes, website editor, logic builder, test centre'] },
  { v: '7.0.0', d: '2026', de: ['Open World, Häuser, Simracing-Zimmer, Creator-Studio, offizielle Website, Chess, Chaos Racing, Manager-Modus'], en: ['Open world, houses, sim room, creator studio, official website, chess, chaos racing, manager mode'] },
];
Object.assign(I18N.de, { w_hof: 'Hall of Fame', w_press: 'Presse', w_rival: 'Rivalitäten', w_chal: 'Challenges', w_ver: 'Versionen', eco_fans: 'Fan- & Medienbonus', m_pitch: 'Boxenstopp-Challenge', m_pitch_d: 'Spielbarer Boxenstopp: triff die Timing-Zonen, baue deine Crew aus und jage Rekorde.', m_qch: 'Qualifying-Challenge', m_qch_d: 'Schlage ein Zeitziel auf einer Strecke deiner Wahl und kassiere eine Belohnung.', m_sch: 'Saison-Challenge', m_sch_d: 'Fünf Saisonziele aus deinen echten Rennen, mit Belohnungen.', m_trec: 'Streckenrekorde', m_trec_d: 'Alle Strecken mit deinen Bestzeiten und den Rennrekorden. Direkt angreifen.' });
Object.assign(I18N.en, { w_hof: 'Hall of Fame', w_press: 'Press', w_rival: 'Rivalries', w_chal: 'Challenges', w_ver: 'Versions', eco_fans: 'Fan & media bonus', m_pitch: 'Pit Stop Challenge', m_pitch_d: 'Playable pit stop: hit the timing zones, upgrade your crew and chase records.', m_qch: 'Qualifying Challenge', m_qch_d: 'Beat a lap-time target on a track of your choice and earn a reward.', m_sch: 'Season Challenge', m_sch_d: 'Five season goals from your real races, with rewards.', m_trec: 'Track Records', m_trec_d: 'All circuits with your best laps and race records. Attack directly.' });
WTABS.push('hof', 'press', 'rival', 'chal', 'ver');

let _h8 = null;
function h8D() {
  if (_h8) return _h8;
  const d = jget('h8', null) || {};
  d.fans = d.fans || 0; d.media = d.media || 0; d.sponsor = d.sponsor || 0; d.done = d.done || []; d.heads = d.heads || []; d.rivals = d.rivals || {};
  d.pitch = Object.assign({ best: 0, crew: 0, runs: 0, perfect: 0, last: [] }, d.pitch || {});
  d.qch = d.qch || null; d.sch = Object.assign({ start: 0, claimed: [], no: 1, init: false }, d.sch || {}); d.verSeen = d.verSeen || '';
  return (_h8 = d);
}
function h8Save() { if (_h8) jset('h8', _h8); }
const h8c = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const h8Fmt = s => (s > 0 ? Math.floor(s / 60) + ':' + (s % 60).toFixed(3).padStart(6, '0') : '–');
function h8Drv(tla) { for (const t of TEAMS) for (const d of t.drivers) if (d.tla === tla) return { t, d }; return null; }
function h8Name(tla) { const x = h8Drv(tla); return x ? x.d.last : tla; }
function h8Css() {
  if (document.getElementById('h8css')) return;
  const s = document.createElement('style'); s.id = 'h8css';
  s.textContent = `.h8bar{height:10px;background:#1c1f26;border-radius:6px;overflow:hidden}.h8bar>i{display:block;height:100%;background:linear-gradient(90deg,#e10600,#ff8a5c)}
  .h8hof{border:1px solid #c9a24a;background:linear-gradient(135deg,rgba(201,162,74,.18),rgba(0,0,0,0))}.h8row{display:flex;gap:10px;align-items:center;margin:6px 0;flex-wrap:wrap}.h8row>*:first-child{min-width:150px}
  #h8pit{position:fixed;inset:0;z-index:99999;background:rgba(6,8,12,.94);display:flex;align-items:center;justify-content:center;font-family:inherit;color:#fff}
  #h8pit .pb{width:min(720px,94vw);text-align:center}#h8pit .trk{position:relative;height:46px;background:#1b1f27;border-radius:8px;margin:14px 0;overflow:hidden;cursor:pointer;border:1px solid #333}
  #h8pit .zone{position:absolute;top:0;bottom:0;background:rgba(40,200,90,.45);border-left:2px solid #4cf08a;border-right:2px solid #4cf08a}#h8pit .mk{position:absolute;top:0;bottom:0;width:6px;background:#fff;box-shadow:0 0 10px #fff}
  #h8pit .big{font-size:46px;font-weight:800;letter-spacing:1px}#h8pit .steps{display:flex;gap:8px;justify-content:center;margin:10px 0}#h8pit .steps span{padding:6px 10px;border-radius:6px;background:#1b1f27;font-size:13px}#h8pit .steps .on{background:#e10600}#h8pit .steps .ok{background:#1f7a3f}#h8pit .steps .bad{background:#7a2a1f}`;
  document.head.appendChild(s);
}

// ---- Hall of Fame ----
WEXT.hof = r => {
  h8Css(); const h = histGet(), st = {};
  const get = t => st[t] = st[t] || { w: 0, p: 0, pole: 0, fl: 0 };
  h.forEach(x => { x.pod.forEach((p, i) => { const s = get(p[0]); s.p++; if (i === 0) s.w++; }); if (x.pole) get(x.pole).pole++; if (x.fl) get(x.fl[0]).fl++; });
  const rows = Object.entries(st).map(([t, s]) => ({ t, s, score: s.w * 5 + s.p * 2 + s.pole * 2 + s.fl })).sort((a, b) => b.score - a.score);
  const me = TEAMS[state.teamIdx].drivers[state.drvIdx].tla;
  const mem = rows.filter(x => x.s.w >= 3), cand = rows.filter(x => x.s.w < 3 && x.s.w >= 1);
  const line = (x, hof) => { const d = h8Drv(x.t); return `<div class="admcard${hof ? ' h8hof' : ''}"><small>${hof ? '👑 Hall of Fame' : AD('Kandidat', 'Candidate')}${x.t === me ? ' · ' + AD('Du', 'You') : ''}</small><b>${d ? flagOf(d.d.nat) + ' ' : ''}${h8Name(x.t)}</b><small>${x.s.w} ${AD('Siege', 'wins')} · ${x.s.p} ${AD('Podien', 'podiums')} · ${x.s.pole} Pole · ${x.s.fl} ${AD('schnellste Runden', 'fastest laps')}</small>${hof ? '' : `<div class="h8bar"><i style="width:${Math.round(x.s.w / 3 * 100)}%"></i></div><small>${x.s.w}/3 ${AD('Siege bis zur Aufnahme', 'wins to induction')}</small>`}</div>`; };
  const tw = {}; h.forEach(x => { const t = x.pod[0] && x.pod[0][1]; if (t) tw[t] = (tw[t] || 0) + 1; });
  const tl = Object.entries(tw).sort((a, b) => b[1] - a[1]).slice(0, 5);
  r.innerHTML = `<h4>👑 ${AD('Hall of Fame', 'Hall of Fame')}</h4><p class="mute small">${AD('Aufnahme ab 3 Siegen in deinen gespeicherten Rennen (maximal die letzten 150). Die Wertung zählt Siege, Podien, Pole Positions und schnellste Runden.', 'Induction from 3 wins in your saved races (last 150 at most). Score counts wins, podiums, poles and fastest laps.')}</p>
    <div class="admgrid">${mem.length ? mem.map(x => line(x, true)).join('') : `<p class="mute">${AD('Noch niemand aufgenommen. Fahre Rennen, damit sich die Legenden herausbilden.', 'Nobody inducted yet. Race on and the legends will emerge.')}</p>`}</div>
    <h4>${AD('Kandidaten', 'Candidates')}</h4><div class="admgrid">${cand.length ? cand.slice(0, 9).map(x => line(x, false)).join('') : `<p class="mute">–</p>`}</div>
    <h4>${AD('Erfolgreichste Teams', 'Most successful teams')}</h4><div class="admgrid">${tl.length ? tl.map(([id, n]) => { const t = TEAMS.find(z => z.id === id); return `<div class="admcard"><small>${AD('Rennsiege', 'Race wins')}</small><b>${t ? t.name : id}</b><small>${n}</small></div>`; }).join('') : `<p class="mute">–</p>`}</div>`;
};

// ---- Pressezentrum ----
const H8_Q = {
  win: [['Glückwunsch zum Sieg! Was war der Schlüssel?', 'Congratulations on the win! What was the key?']],
  pod: [['Ein Podium, aber nicht ganz oben. Zufrieden?', 'A podium but not the top step. Happy?']],
  mid: [['Ein Rennen im Mittelfeld. Was lief nicht optimal?', 'A midfield result. What did not go perfectly?']],
  dnf: [['Ausfall heute. Was ist passiert?', 'A retirement today. What happened?']],
};
const H8_A = {
  conf: [['Selbstbewusst: „Das Auto und ich waren heute eine Einheit.“', 'Confident: "The car and I were one today."']],
  hum: [['Bescheiden: „Das ist Teamarbeit, danke an die Mechaniker.“', 'Humble: "This is team work, thanks to the mechanics."']],
  att: [['Angriff: „Nächstes Mal setze ich mich gegen den Rivalen durch.“', 'Attack: "Next time I will beat my rival."']],
};
function h8Kind(x) { if (x.dnf) return 'dnf'; if (x.me === 1) return 'win'; if (x.me <= 3) return 'pod'; return 'mid'; }
function h8Head(x) {
  const w = h8Name(x.pod[0][0]), tr0 = TRACKS.find(t => t.id === x.tid), n = tr0 ? tr0.circuit : x.tid;
  const a = [AD(`${w} gewinnt in ${n}`, `${w} wins at ${n}`), AD(`Sieg für ${w}: ${h8Name(x.pod[1][0])} und ${h8Name(x.pod[2][0])} auf dem Podium`, `${w} takes victory: ${h8Name(x.pod[1][0])} and ${h8Name(x.pod[2][0])} complete the podium`)];
  if (x.outs && x.outs.length) a.push(AD(`${x.outs.length} Ausfälle in ${n}`, `${x.outs.length} retirements at ${n}`));
  if (x.up && x.up.n > 3) a.push(AD(`${h8Name(x.up.t)} stürmt ${x.up.n} Plätze nach vorn`, `${h8Name(x.up.t)} charges up ${x.up.n} places`));
  return a[Math.floor(((x.t / 1000) | 0) % a.length)];
}
let h8Pq = 0;
WEXT.press = r => {
  h8Css(); const d = h8D(), h = histGet(), last = h[h.length - 1];
  h.slice(-8).forEach(x => { if (!d.heads.some(z => z.t === x.t)) d.heads.push({ t: x.t, s: h8Head(x) }); });
  d.heads.sort((a, b) => a.t - b.t); while (d.heads.length > 40) d.heads.shift(); h8Save();
  const meter = (n, v, c) => `<div class="admcard"><small>${n}</small><b>${v}/100</b><div class="h8bar"><i style="width:${v}%"></i></div></div>`;
  const open = last && !d.done.includes(last.t) && !last.sprint ? last : null;
  let box = `<p class="mute">${AD('Keine offene Pressekonferenz. Nach dem nächsten Rennen wirst du eingeladen.', 'No open press conference. You will be invited after the next race.')}</p>`;
  if (open) {
    const kind = h8Kind(open), q = H8_Q[kind][0];
    box = `<div class="admcard"><small>${AD('Pressekonferenz · Frage ', 'Press conference · question ')}${h8Pq + 1}/2</small><b>${AD(q[0], q[1])}</b>${['conf', 'hum', 'att'].map(k => `<button class="btn h8a" data-k="${k}" type="button" style="margin:6px 6px 0 0">${AD(H8_A[k][0][0], H8_A[k][0][1])}</button>`).join('')}</div>`;
  }
  r.innerHTML = `<h4>📰 ${AD('Pressezentrum', 'Press centre')}</h4><div class="admgrid">${meter(AD('Fans', 'Fans'), d.fans)}${meter(AD('Medien', 'Media'), d.media)}${meter(AD('Sponsoren', 'Sponsors'), d.sponsor)}</div>
    <p class="mute small">${AD('Fans und Medien erhöhen deine Rennprämien um bis zu 10 %. Antworten in der Pressekonferenz verändern die Werte und können Rivalitäten auslösen.', 'Fans and media raise your race rewards by up to 10%. Answers in the press conference change the values and can spark rivalries.')}</p>${box}
    <h4>${AD('Schlagzeilen', 'Headlines')}</h4>${d.heads.length ? d.heads.slice().reverse().slice(0, 14).map(x => `<div class="h8row"><small class="mute">${new Date(x.t).toLocaleDateString()}</small><span>${x.s}</span></div>`).join('') : `<p class="mute">–</p>`}`;
  r.querySelectorAll('.h8a').forEach(b => b.onclick = () => {
    const k = b.dataset.k, kind = h8Kind(open), good = kind === 'win' || kind === 'pod', rnd = ((open.t / 1000) | 0) % 3;
    const E = { conf: good ? [4, 2, 1] : [1, -2, 0], hum: good ? [2, 2, 4] : [3, 1, 2], att: good ? [2, 4, 0] : [-2, 3, -1] }[k];
    d.fans = h8c(d.fans + E[0] + (rnd === 0 ? 1 : 0), 0, 100); d.media = h8c(d.media + E[1], 0, 100); d.sponsor = h8c(d.sponsor + E[2], 0, 100);
    if (k === 'att') { const rv = open.pod.find(p => p[0] !== TEAMS[state.teamIdx].drivers[state.drvIdx].tla); if (rv) d.rivals[rv[0]] = (d.rivals[rv[0]] || 0) + 1; }
    ecoAdd(2000, 'eco_fans', AD('Pressekonferenz', 'Press conference'));
    h8Pq++; if (h8Pq >= 2) { h8Pq = 0; d.done.push(open.t); while (d.done.length > 60) d.done.shift(); d.heads.push({ t: Date.now(), s: AD('Pressekonferenz: ' + (k === 'att' ? 'Kampfansage an die Konkurrenz' : k === 'conf' ? 'Selbstbewusster Auftritt' : 'Bescheidener Auftritt'), 'Press conference: ' + (k === 'att' ? 'challenge to the competition' : k === 'conf' ? 'confident appearance' : 'humble appearance')) }); }
    h8Save(); Aud.ui('tick'); WEXT.press(r);
  });
};
{ const f = ecoRaceReward; ecoRaceReward = function (o) {
  const rows = f.apply(this, arguments);
  try { if (o && !o.dnf) { const d = h8D(), pc = Math.min(0.1, (d.fans + d.media) / 200 * 0.1); if (pc > 0.004) { const base = rows.reduce((a, x) => a + (+x[1] || 0), 0), add = Math.round(base * pc); if (add > 0) { ecoAdd(add, 'eco_fans', Math.round(pc * 100) + '%'); rows.push(['eco_fans', add, Math.round(pc * 100) + '%']); } } } } catch (e) { /* Bonus darf nie die Belohnung stoppen */ }
  return rows;
}; }

// ---- Rivalitäten ----
WEXT.rival = r => {
  h8Css(); const d = h8D(), h = histGet(), me = TEAMS[state.teamIdx].drivers[state.drvIdx], res = [];
  let tab = null; try { tab = career ? driverTable() : null; } catch (e) { tab = null; }
  const myRank = tab ? tab.findIndex(x => x.me) : -1;
  TEAMS.forEach((t, ti) => t.drivers.forEach((dr, di) => {
    if (dr.tla === me.tla) return;
    let heat = 0, why = [];
    if (tab) { const rk = tab.findIndex(x => x.d.tla === dr.tla), gap = Math.abs(rk - myRank); if (gap <= 3) { heat += (4 - gap) * 7; const dp = tab[rk].pts - tab[myRank].pts; why.push(AD(`WM: ${Math.abs(dp)} Punkte ${dp > 0 ? 'vor' : 'hinter'} dir`, `Championship: ${Math.abs(dp)} points ${dp > 0 ? 'ahead of' : 'behind'} you`)); } }
    else { const gap = Math.abs(dr.skill - me.skill); if (gap < 0.06) { heat += 14; why.push(AD('Ähnliche Fahrerstärke', 'Similar driver strength')); } }
    const sh = h.filter(x => x.me <= 3 && x.pod.some(p => p[0] === dr.tla)).length; if (sh) { heat += Math.min(24, sh * 3); why.push(AD(sh + ' gemeinsame Podien', sh + ' shared podiums')); }
    if (d.rivals[dr.tla]) { heat += d.rivals[dr.tla] * 12; why.push(AD('Von dir in der Presse herausgefordert', 'Challenged by you in the press')); }
    if (ti === state.teamIdx) { heat += 10; why.push(AD('Teamkollege', 'Team-mate')); }
    if (heat > 0) res.push({ dr, ti, di, heat: Math.min(100, heat), why, p: personaOf(dr) });
  }));
  res.sort((a, b) => b.heat - a.heat);
  const tagName = { bal: AD('Ausgewogen', 'Balanced'), aggr: AD('Aggressiv', 'Aggressive'), def: AD('Defensiv', 'Defensive'), cau: AD('Vorsichtig', 'Cautious'), pace: AD('Pace-Spezialist', 'Pace specialist'), late: AD('Später Bremser', 'Late braker') };
  r.innerHTML = `<h4>⚔ ${AD('Rivalitäten', 'Rivalries')}</h4><p class="mute small">${AD('Die Hitze ergibt sich aus WM-Abstand, gemeinsamen Podien, deinem Teamkollegen und Kampfansagen in der Pressekonferenz.', 'Heat comes from championship gap, shared podiums, your team-mate and challenges made in press conferences.')}</p>
    ${res.length ? res.slice(0, 6).map((x, i) => `<div class="admcard"><small>${flagOf(x.dr.nat)} ${x.dr.tla} · ${TEAMS[x.ti].name} · ${tagName[x.p.tag] || ''}</small><b>${x.dr.first ? x.dr.first + ' ' : ''}${x.dr.last}</b><div class="h8bar"><i style="width:${x.heat}%"></i></div><small>${x.why.join(' · ')}</small><button class="btn h8d" data-i="${x.ti * 2 + x.di}" type="button" style="margin-top:6px">⚔ ${AD('Duell starten', 'Start duel')}</button></div>`).join('') : `<p class="mute">${AD('Noch keine Rivalen. Fahre Rennen oder starte eine Karriere.', 'No rivals yet. Race on or start a career.')}</p>`}`;
  r.querySelectorAll('.h8d').forEach(b => b.onclick = () => { state.duel = +b.dataset.i; try { launchMode('duel'); } catch (e) { admToast && admToast(String(e.message || e)); } });
};

// ---- Challenges ----
let h8Sec = 'pit';
const H8_SEC = () => [['pit', '🔧 ' + AD('Boxenstopp', 'Pit stop')], ['qch', '⏱ ' + AD('Qualifying', 'Qualifying')], ['sch', '🏆 ' + AD('Saison', 'Season')], ['trec', '📍 ' + AD('Streckenrekorde', 'Track records')]];
WEXT.chal = r => {
  h8Css(); const d = h8D();
  const nav = `<div class="shoptabs">${H8_SEC().map(([k, n]) => `<button class="pill${h8Sec === k ? ' on' : ''}" data-s="${k}" type="button">${n}</button>`).join('')}</div>`;
  const b = document.createElement('div');
  ({ pit: h8Pit, qch: h8Qch, sch: h8Sch, trec: h8Trec }[h8Sec])(b);
  r.innerHTML = nav; r.appendChild(b);
  r.querySelectorAll('[data-s]').forEach(x => x.onclick = () => { h8Sec = x.dataset.s; WEXT.chal(r); });
};
const H8_CREW = ['Rookie', 'Amateur', 'Profi', 'Elite', 'Weltklasse', 'Legende'];
function h8Pit(b) {
  const d = h8D(), p = d.pitch, cost = 25000 * (p.crew + 1) * (p.crew + 1), avg = p.last.length ? p.last.reduce((a, x) => a + x, 0) / p.last.length : 0;
  b.innerHTML = `<div class="admgrid"><div class="admcard"><small>${AD('Bestzeit', 'Best time')}</small><b>${p.best ? p.best.toFixed(2) + ' s' : '–'}</b></div><div class="admcard"><small>${AD('Schnitt (letzte 10)', 'Average (last 10)')}</small><b>${avg ? avg.toFixed(2) + ' s' : '–'}</b></div><div class="admcard"><small>${AD('Versuche / perfekt', 'Runs / perfect')}</small><b>${p.runs} / ${p.perfect}</b></div><div class="admcard"><small>${AD('Boxencrew', 'Pit crew')}</small><b>${H8_CREW[p.crew]}</b><small>${AD('Stufe ', 'Level ')}${p.crew}/5</small></div></div>
    <p class="mute small">${AD('Sechs Aktionen: Wagenheber, vier Reifen, Freigabe. Drücke Leertaste (oder tippe auf die Leiste), wenn der Marker in der grünen Zone ist. Eine bessere Crew macht die Zonen breiter. Verpasste Aktionen kosten über eine Sekunde (Fehler in der Boxengasse).', 'Six actions: jack, four tyres, release. Press Space (or tap the bar) when the marker is in the green zone. A better crew widens the zones. Missed actions cost over a second (pit-lane errors).')}</p>
    <button class="btn primary" id="h8go" type="button">▶ ${AD('Boxenstopp starten', 'Start pit stop')}</button> ${p.crew < 5 ? `<button class="btn" id="h8up" type="button">⬆ ${AD('Crew ausbauen', 'Upgrade crew')} (${cost.toLocaleString('de-DE')} €)</button>` : ''}`;
  b.querySelector('#h8go').onclick = h8PitPlay;
  const up = b.querySelector('#h8up'); if (up) up.onclick = () => { if (eco().bal < cost) { toast(AD('Nicht genug Geld', 'Not enough money'), 'bad'); return; } ecoAdd(-cost, 'eco_fans', AD('Crew-Ausbau', 'Crew upgrade')); p.crew++; h8Save(); WEXT.chal($('#wBody')); };
}
function h8PitPlay() {
  h8Css(); const d = h8D(), p = d.pitch, N = ['🔧 ' + AD('Wagenheber', 'Jack'), 'VL', 'VR', 'HL', 'HR', '🚦 ' + AD('Freigabe', 'Release')];
  const ov = document.createElement('div'); ov.id = 'h8pit'; document.body.appendChild(ov);
  const S = { i: -1, pen: [], res: [], pos: 0, dir: 1, zone: 0.5, w: 0.2, run: false, t0: 0, raf: 0, state: 'ready', done: false };
  const w = 0.17 + 0.028 * p.crew;
  const paint = msg => {
    ov.innerHTML = `<div class="pb"><div style="color:#9aa">${AD('Boxenstopp-Challenge', 'Pit stop challenge')} · ${AD('Crew', 'Crew')}: ${H8_CREW[p.crew]}</div><div class="big" id="h8t">${msg || ''}</div>
      <div class="steps">${N.map((n, k) => `<span class="${S.res[k] === 1 ? 'ok' : S.res[k] === 0 ? 'bad' : k === S.i ? 'on' : ''}">${n}</span>`).join('')}</div>
      <div class="trk" id="h8trk"><div class="zone" style="left:${(S.zone - S.w / 2) * 100}%;width:${S.w * 100}%"></div><div class="mk" id="h8mk" style="left:${S.pos * 100}%"></div></div>
      <div style="color:#9aa;font-size:13px">${AD('Leertaste / Tippen = Aktion · Esc = Abbrechen', 'Space / tap = action · Esc = cancel')}</div><div id="h8end" style="margin-top:14px"></div></div>`;
    const tk = ov.querySelector('#h8trk'); if (tk) tk.onpointerdown = hit;
  };
  const stop = () => { cancelAnimationFrame(S.raf); document.removeEventListener('keydown', key, true); ov.remove(); if (typeof WEXT !== 'undefined' && $('#wBody') && wTab === 'chal') WEXT.chal($('#wBody')); };
  function nextStep() { S.i++; if (S.i >= 6) return finish(); S.zone = 0.2 + Math.random() * 0.6; S.w = w; S.pos = Math.random() < 0.5 ? 0 : 1; S.dir = S.pos ? -1 : 1; S.sp = 1.05 + 0.22 * S.i; S.run = true; S.state = 'go'; paint(AD('Los!', 'Go!')); }
  function hit() {
    if (S.state === 'ready') { return; } if (S.state !== 'go' || S.done) return;
    const off = Math.abs(S.pos - S.zone), ok = off <= S.w / 2; S.run = false; S.state = 'wait';
    S.res[S.i] = ok ? 1 : 0; S.pen[S.i] = ok ? (off / (S.w / 2)) * 0.28 : 1.1 + off * 0.8;
    paint(ok ? (off < 0.02 ? AD('Perfekt!', 'Perfect!') : AD('Gut', 'Good')) : AD('Verpasst! +' + S.pen[S.i].toFixed(1) + ' s', 'Missed! +' + S.pen[S.i].toFixed(1) + ' s')); setTimeout(() => { if (!S.done) nextStep(); }, 380);
  }
  function key(e) { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); e.stopPropagation(); hit(); } else if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); S.done = true; stop(); } }
  function finish() {
    S.done = true; cancelAnimationFrame(S.raf); const t = 1.85 + S.pen.reduce((a, x) => a + x, 0) - 0.04 * p.crew, perfectRun = S.res.every(x => x === 1);
    p.runs++; if (perfectRun) p.perfect++; p.last.push(t); while (p.last.length > 10) p.last.shift(); const rec = !p.best || t < p.best; if (rec) p.best = t;
    const reward = Math.round(h8c(4.6 - t, 0, 3) * 9000) + (rec ? 12000 : 0); if (reward > 0) ecoAdd(reward, 'eco_fans', AD('Boxenstopp ', 'Pit stop ') + t.toFixed(2) + ' s'); h8Save();
    const grade = t < 2.4 ? AD('Weltklasse', 'World class') : t < 3.0 ? AD('Stark', 'Strong') : t < 4.0 ? AD('Solide', 'Solid') : AD('Langsam', 'Slow');
    paint(t.toFixed(2) + ' s'); ov.querySelector('#h8end').innerHTML = `<div style="font-size:18px;margin-bottom:10px">${grade}${rec ? ' · 🏅 ' + AD('Neuer Rekord!', 'New record!') : ''} · +${reward.toLocaleString('de-DE')} €</div><button class="btn primary" id="h8re" type="button">↻ ${AD('Nochmal', 'Again')}</button> <button class="btn" id="h8x" type="button">${AD('Schließen', 'Close')}</button>`;
    ov.querySelector('#h8re').onclick = () => { stop(); h8PitPlay(); }; ov.querySelector('#h8x').onclick = stop;
  }
  const tick = ts => { if (S.run) { const dt = Math.min(0.05, (ts - (S.lt || ts)) / 1000); S.pos += S.dir * S.sp * dt; if (S.pos >= 1) { S.pos = 1; S.dir = -1; } if (S.pos <= 0) { S.pos = 0; S.dir = 1; } const mk = ov.querySelector('#h8mk'); if (mk) mk.style.left = S.pos * 100 + '%'; } S.lt = ts; if (!S.done) S.raf = requestAnimationFrame(tick); };
  document.addEventListener('keydown', key, true); S.raf = requestAnimationFrame(tick);
  paint(AD('Bereit …', 'Ready …')); setTimeout(() => { if (!S.done) nextStep(); }, 900 + Math.random() * 700);
}
function h8Qch(b) {
  const d = h8D(), q = d.qch;
  const tgt = (t, sb) => sb > 0 ? sb * 0.985 : t.km * 17.8;
  const cur = q ? +store.get('best.' + q.id, 0) : 0, ok = q && !q.paid && cur > 0 && cur <= q.target && (!q.startBest || cur < q.startBest);
  b.innerHTML = `<p class="mute small">${AD('Wähle eine Strecke. Dein Ziel ist 1,5 % schneller als deine bisherige Bestzeit (oder ein fester Richtwert ohne Bestzeit). Fahre im Zeitfahren eine schnellere Runde, dann holst du die Belohnung.', 'Pick a track. Your goal is 1.5% faster than your previous best (or a fixed target without one). Set a faster lap in time trial to claim the reward.')}</p>
    <div class="arow"><label for="h8t">${tr('res_track')}</label><select id="h8t">${TRACKS.map((t, i) => `<option value="${i}"${i === state.trackIdx ? ' selected' : ''}>${t.country} · ${t.circuit}</option>`).join('')}</select><output></output></div>
    <button class="btn primary" id="h8st" type="button">🎯 ${AD('Challenge starten', 'Start challenge')}</button>
    ${q ? `<div class="admcard" style="margin-top:12px"><small>${AD('Aktive Challenge', 'Active challenge')}</small><b>${(TRACKS.find(t => t.id === q.id) || {}).circuit || q.id}</b><small>${AD('Ziel', 'Target')}: ${h8Fmt(q.target)} · ${AD('Deine Bestzeit', 'Your best')}: ${h8Fmt(cur)}${q.paid ? ' · ✅ ' + AD('abgeschlossen', 'completed') : ''}</small>${ok ? `<button class="btn primary" id="h8cl" type="button" style="margin-top:6px">🎁 ${AD('Belohnung abholen', 'Claim reward')} (+${q.rew.toLocaleString('de-DE')} €)</button>` : `<button class="btn" id="h8go2" type="button" style="margin-top:6px">▶ ${AD('Zeitfahren starten', 'Start time trial')}</button>`}</div>` : ''}`;
  b.querySelector('#h8st').onclick = () => { const i = +b.querySelector('#h8t').value, t = TRACKS[i], sb = +store.get('best.' + t.id, 0); d.qch = { id: t.id, idx: i, startBest: sb, target: tgt(t, sb), rew: 30000 + Math.round(t.km * 2000), paid: false }; h8Save(); state.trackIdx = i; WEXT.chal($('#wBody')); };
  const g = b.querySelector('#h8go2'); if (g) g.onclick = () => { state.trackIdx = q.idx; launchMode('tt'); };
  const c = b.querySelector('#h8cl'); if (c) c.onclick = () => { q.paid = true; ecoAdd(q.rew, 'eco_fans', AD('Qualifying-Challenge', 'Qualifying challenge')); h8Save(); WEXT.chal($('#wBody')); };
}
function h8Goals(h) {
  const mine = h.filter(x => !x.sprint);
  return [
    { id: 'w', de: 'Gewinne 2 Rennen', en: 'Win 2 races', n: mine.filter(x => x.me === 1 && !x.dnf).length, t: 2, rew: 60000 },
    { id: 'p', de: 'Erreiche 4 Podien', en: 'Reach 4 podiums', n: mine.filter(x => x.me <= 3 && !x.dnf).length, t: 4, rew: 50000 },
    { id: 'o', de: 'Überhole 25 Fahrzeuge', en: 'Overtake 25 cars', n: mine.reduce((a, x) => a + (x.overs || 0), 0), t: 25, rew: 40000 },
    { id: 'c', de: 'Beende 5 Rennen ohne Ausfall', en: 'Finish 5 races without retiring', n: mine.filter(x => !x.dnf).length, t: 5, rew: 35000 },
    { id: 'r', de: 'Gewinne ein Regenrennen', en: 'Win a wet race', n: mine.filter(x => x.me === 1 && !x.dnf && /rain|wet/i.test(x.wx || '')).length, t: 1, rew: 70000 },
  ];
}
function h8Sch(b) {
  const d = h8D(), s = d.sch, all = histGet(); if (!s.init) { s.start = all.length; s.init = true; h8Save(); }
  const goals = h8Goals(all.slice(Math.min(s.start, all.length)));
  const allDone = goals.every(g => s.claimed.includes(g.id));
  b.innerHTML = `<p class="mute small">${AD('Zählt nur Rennen, die du nach dem Start dieser Challenge fährst (Sprints zählen nicht).', 'Only counts races you drive after this challenge started (sprints do not count).')}</p>
    ${goals.map(g => { const done = g.n >= g.t, cl = s.claimed.includes(g.id); return `<div class="admcard"><small>${AD('Ziel', 'Goal')}</small><b>${AD(g.de, g.en)}</b><div class="h8bar"><i style="width:${Math.min(100, g.n / g.t * 100)}%"></i></div><small>${Math.min(g.n, g.t)}/${g.t}</small> ${cl ? `<small>✅ ${AD('Abgeholt', 'Claimed')}</small>` : done ? `<button class="btn primary h8c" data-g="${g.id}" type="button">🎁 +${g.rew.toLocaleString('de-DE')} €</button>` : `<small>${AD('Belohnung', 'Reward')}: ${g.rew.toLocaleString('de-DE')} €</small>`}</div>`; }).join('')}
    ${allDone ? `<button class="btn primary" id="h8new" type="button">↻ ${AD('Neue Saison-Challenge', 'New season challenge')}</button>` : ''}`;
  b.querySelectorAll('.h8c').forEach(x => x.onclick = () => { const g = goals.find(z => z.id === x.dataset.g); s.claimed.push(g.id); ecoAdd(g.rew, 'eco_fans', AD('Saison-Challenge', 'Season challenge')); h8Save(); WEXT.chal($('#wBody')); });
  const nb = b.querySelector('#h8new'); if (nb) nb.onclick = () => { s.start = histGet().length; s.claimed = []; s.no++; h8Save(); WEXT.chal($('#wBody')); };
}
function h8Trec(b) {
  const R = jget('rrec', {}) || {};
  b.innerHTML = `<div class="tblwrap"><table class="tbl"><thead><tr><th>${tr('res_track')}</th><th>${AD('Meine Bestzeit', 'My best')}</th><th>${AD('Schnellste Rennrunde', 'Fastest race lap')}</th><th></th></tr></thead><tbody>${TRACKS.map((t, i) => { const bst = +store.get('best.' + t.id, 0), o = (R[t.id] || {}).fl; return `<tr><td>${t.country} · ${t.circuit}<br><small class="mute">${t.km} km · ${t.turns} ${AD('Kurven', 'turns')}</small></td><td>${h8Fmt(bst)}</td><td>${o ? h8Fmt(o[1]) + ' · ' + o[0] : '–'}</td><td><button class="btn h8r" data-i="${i}" type="button">⏲ ${AD('Angreifen', 'Attack')}</button></td></tr>`; }).join('')}</tbody></table></div>`;
  b.querySelectorAll('.h8r').forEach(x => x.onclick = () => { state.trackIdx = +x.dataset.i; launchMode('tt'); });
}

// ---- Versionsverlauf ----
WEXT.ver = r => {
  h8Css(); let pubs = []; try { pubs = s2D().updates.filter(u => u.st === 'pub').sort((a, b) => b.pubAt - a.pubAt); } catch (e) { pubs = []; }
  r.innerHTML = `<h4>🆕 ${AD('Version ', 'Version ')}${GAME_VER}</h4>${H8_CHANGES.map(c => `<div class="admcard"><small>v${c.v} · ${c.d}</small><ul style="margin:6px 0 0 18px">${(LANG === 'de' ? c.de : c.en).map(x => `<li>${x}</li>`).join('')}</ul></div>`).join('')}
    ${pubs.length ? `<h4>${AD('Vom Owner veröffentlichte Updates', 'Updates published by the owner')}</h4>${pubs.map(u => `<div class="admcard"><small>v${u.ver} · ${new Date(u.pubAt).toLocaleDateString()}</small><b>${LANG === 'de' ? u.name : (u.nameEn || u.name)}</b><small>${LANG === 'de' ? (u.desc || '') : (u.descEn || u.desc || '')}</small></div>`).join('')}` : ''}`;
};
// ---- Hauptmenü-Einträge ----
(function () {
  try {
    const add = (id, ic, sec) => { if (MODE_LIST.indexOf(id) < 0) { MODE_LIST.splice(Math.max(0, MODE_LIST.indexOf('tut')), 0, id); MODE_ICON[id] = ic; MODE_HANDLERS[id] = () => { h8Sec = sec; openWorld('chal'); }; } };
    add('pitch', '🔧', 'pit'); add('qch', '🎯', 'qch'); add('sch', '🏆', 'sch'); add('trec', '📍', 'trec');
    setTimeout(() => { try { const d = h8D(); if (d.verSeen !== GAME_VER) { d.verSeen = GAME_VER; h8Save(); toast(AD('Update ' + GAME_VER, 'Update ' + GAME_VER), 'ok', AD('Neu: UI-Editor, Datenbank-, Übersetzungs- und Statistik-Studio im Owner Studio', 'New: UI editor, database, localization and statistics studio in the owner studio')); } } catch (e) { /* */ } }, 6000);
  } catch (e) { /* später */ }
})();
