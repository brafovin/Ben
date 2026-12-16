// ---- Arena: zehn Spielmodi auf der bestehenden Rennengine ---------------------------------------------------------------------------------
// Ranked, Endless, Hardcore, Team, 1v1, Turnier, Survival, Tages-Challenge, Event, Training. Alle Gegner sind KI – es gibt keinen Online-Mehrspieler.
const ARENA_IDS = ['ranked', 'endless', 'hardcore', 'team', 'duel1', 'tour', 'survival', 'daily', 'event', 'practice'];
const ARENA = {
  ranked: { ic: '🏆', de: 'Ranked', en: 'Ranked', dd: 'Kämpfe um Ranglistenpunkte (RP) und steige von Bronze bis Legende auf.', de_: 'Fight for rank points (RP) and climb from Bronze to Legend.',
    rules: [['5 Runden, KI sehr schwer, strenge Strafen, realistischer Schaden', '5 laps, hard AI, strict penalties, realistic damage'], ['RP nach Platz: P1 +40 … letzter Platz −34, Ausfall −35', 'RP by finish: P1 +40 … last −34, DNF −35'], ['Aufgeben kostet −20 RP', 'Quitting costs −20 RP']] },
  endless: { ic: '♾', de: 'Endless', en: 'Endless', dd: 'Fahre so lange wie möglich – die KI wird mit jeder Runde schneller.', de_: 'Drive as long as you can – the AI gets faster every lap.',
    rules: [['Bis zu 60 Runden, Reifenverschleiß realistisch', 'Up to 60 laps, realistic tyre wear'], ['KI-Tempo +0,5 % pro gefahrene Runde', 'AI pace +0.5% per lap you complete'], ['Wertung: gefahrene Runden. Mit „Beenden“ im Pausenmenü wertest du ab.', 'Score: laps driven. Use “Quit” in the pause menu to cash out.']] },
  hardcore: { ic: '💀', de: 'Hardcore', en: 'Hardcore', dd: 'Maximale Schwierigkeit: aggressive KI, voller Schaden, alle Regeln. Dafür doppelte Belohnung.', de_: 'Maximum difficulty: aggressive AI, full damage, all rules. Double rewards.',
    rules: [['KI sehr schwer, aggressiv, +6 % Tempo', 'AI very hard, aggressive, +6% pace'], ['Schaden, Reifenschäden, Strafen und Streckenlimits auf Maximum', 'Damage, tyre damage, penalties and track limits at maximum'], ['Belohnung ×2,5 Coins und ×2 XP, ein Ausfall gibt nichts', 'Rewards ×2.5 coins and ×2 XP, a DNF pays nothing']] },
  team: { ic: '🤝', de: 'Team-Modus', en: 'Team mode', dd: 'Du und dein KI-Teamkollege fahren für die Konstrukteurswertung. Das beste Team gewinnt.', de_: 'You and your AI team-mate score for the constructors’ title. Best team wins.',
    rules: [['Beide Autos deines Teams sammeln F1-Punkte', 'Both cars of your team score F1 points'], ['Platz 1 der Teamwertung: +40.000, Platz 2: +20.000, Platz 3: +10.000 Coins', 'Team rank 1: +40,000, 2: +20,000, 3: +10,000 coins'], ['Teamkollege ist KI (kein Online-Mehrspieler)', 'Team-mate is AI (no online multiplayer)']] },
  duel1: { ic: '⚔', de: '1v1', en: '1v1', dd: 'Direktes Duell gegen einen Fahrer deiner Wahl – nur ihr zwei auf der Strecke.', de_: 'Head-to-head duel against a driver of your choice – just the two of you.',
    rules: [['3 Runden, gleiche Bedingungen', '3 laps, same conditions'], ['Sieg: +15.000 Coins, +1 Duell-Punkt', 'Win: +15,000 coins, +1 duel point'], ['Gegner ist KI', 'Opponent is AI']] },
  tour: { ic: '🏅', de: 'Turnier', en: 'Tournament', dd: 'Acht Fahrer, drei Runden K.-o.-System. Gewinne das Finale und hole den Pokal.', de_: 'Eight drivers, three knockout rounds. Win the final and take the cup.',
    rules: [['Viertelfinale, Halbfinale, Finale als 1v1-Duelle über 2 Runden', 'Quarter-final, semi-final and final as 2-lap duels'], ['Die anderen Duelle werden simuliert', 'The other matches are simulated'], ['Preise: 20.000 / 40.000 / 100.000 Coins', 'Prizes: 20,000 / 40,000 / 100,000 coins']] },
  survival: { ic: '🛡', de: 'Survival', en: 'Survival', dd: 'Überlebe ein chaotisches Rennen: viele Zwischenfälle, Regen und schwerer Schaden.', de_: 'Survive a chaotic race: many incidents, rain and heavy damage.',
    rules: [['10 Runden, Zwischenfälle auf „viele“, Regenwetter', '10 laps, incidents on “many”, rain'], ['Pro überlebter Runde 3.000 Coins, Zielankunft +30.000', '3,000 coins per lap survived, finish +30,000'], ['Ausfall beendet das Rennen', 'A DNF ends the race']] },
  daily: { ic: '🎯', de: 'Tages-Challenge', en: 'Daily challenge', dd: 'Jeden Tag eine neue Aufgabe mit festen Bedingungen und einer Belohnung.', de_: 'A new task with fixed conditions and a reward every day.',
    rules: [['Strecke, Wetter und Ziel wechseln täglich', 'Track, weather and goal change daily'], ['Belohnung: 25.000 Coins + 200 XP', 'Reward: 25,000 coins + 200 XP'], ['Pro Tag einmal zu schaffen', 'Once per day']] },
  event: { ic: '🎪', de: 'Event-Modus', en: 'Event mode', dd: 'Besondere Rennen, die nur während eines aktiven Events laufen – mit Bonus-Marken.', de_: 'Special races that only run during an active event – with bonus tokens.',
    rules: [['Regeln und Belohnung hängen vom laufenden Event ab', 'Rules and rewards depend on the running event'], ['Dreifache Event-Marken pro Rennen', 'Triple event tokens per race'], ['Events starten und enden automatisch', 'Events start and end automatically']] },
  practice: { ic: '🔧', de: 'Training', en: 'Practice', dd: 'Strecke üben ohne Ranglistenverlust: freie Runden, kein Druck.', de_: 'Practise a track without losing rank: free laps, no pressure.',
    rules: [['Unbegrenzte Runden, keine Gegner', 'Unlimited laps, no opponents'], ['Kein RP-Verlust, keine Strafen für den Rang', 'No RP loss, nothing counts for rank'], ['Trockenes oder nasses Wetter wählbar', 'Dry or wet weather selectable']] },
};
const RP_TABLE = [40, 30, 24, 18, 12, 7, 3, 0, -4, -8, -12, -14, -16, -18, -20, -22, -24, -26, -28, -30, -32, -34];
let arSel = 'ranked', arOpt = { track: -1, opp: 5, weather: 'dry' }, ARBAK = null;
// ---- Einstellungen vorübergehend ändern und danach wiederherstellen -----------------------------------------------------------------------------
function arenaOverride(mt) {
  if (!ARBAK) ARBAK = { state: Object.assign({}, state), opt: Object.assign({}, OPT) };
  const P = { ranked: { diff: 3, aiAgg: 3, aiPace: 102, dmg: 2, pen: 2, lim: 2, tdmg: 1, fw: 1, wear: 2 }, hardcore: { diff: 4, aiAgg: 4, aiPace: 106, dmg: 2, pen: 2, lim: 2, tdmg: 1, fw: 1, wear: 2, fuel: 2, sc: 2 },
    endless: { diff: 3, wear: 2, dmg: 2, aiAgg: 3 }, survival: { diff: 3, dmg: 2, tdmg: 1, fw: 1, wear: 2, events: 2, sc: 2 } }[mt.mode];
  if (P) Object.keys(P).forEach(k => { if (k === 'diff' || k === 'events') state[k] = P[k]; else OPT[k] = P[k]; });
}
function arenaRestore() { if (!ARBAK) return; Object.assign(state, ARBAK.state); Object.keys(OPT).forEach(k => delete OPT[k]); Object.assign(OPT, ARBAK.opt); ARBAK = null; }
(function () {
  const ss = startSession; startSession = function (o) { if (o && o.meta) arenaOverride(o.meta); else arenaRestore(); return ss(o); };
  const rm = renderMain; renderMain = function () { arenaRestore(); rm(); try { metaDecorateMain(); } catch (e) { /* */ } };
  const ls = leaveSession; leaveSession = function () { try { arenaQuit(); } catch (e) { /* */ } ls(); };
})();
// Endless: KI wird pro gefahrener Runde schneller
setInterval(() => {
  try {
    if (!session || !player || flow !== 'run' || !session.opts || !session.opts.meta || session.opts.meta.mode !== 'endless') return;
    const l = Math.floor(player.prog / trk.L); if (l > (session._endL || 0)) { session._endL = l; cars.forEach(c => { if (c !== player && c.ai) c.ai.skill *= 1.005; }); }
  } catch (e) { /* */ }
}, 700);
// ---- Start ---------------------------------------------------------------------------------------------------------------------------------------
const arTrack = () => arOpt.track >= 0 ? arOpt.track : state.trackIdx;
const arLaps = (n, ti) => Math.max(1, Math.min(n, lapsFor('p100', TRACKS[ti])));
function arenaStart(id) {
  const ti = arTrack(), tdef = TRACKS[ti], B = { type: 'race', trackIdx: ti, mode: id === 'duel1' ? 'duel' : id === 'daily' ? 'challenge' : id };
  closeArena(true);
  if (id === 'ranked') startSession(Object.assign(B, { laps: 5, meta: { mode: 'ranked' }, weather: state.weather }));
  else if (id === 'endless') startSession(Object.assign(B, { laps: 60, meta: { mode: 'endless' } }));
  else if (id === 'hardcore') startSession(Object.assign(B, { laps: 5, meta: { mode: 'hardcore', xpMul: 2 }, rwMul: 2.5 }));
  else if (id === 'team') startSession(Object.assign(B, { laps: 5, meta: { mode: 'team' } }));
  else if (id === 'duel1') startSession(Object.assign(B, { laps: 3, duel: arOpt.opp, meta: { mode: 'duel1', opp: arOpt.opp }, rwMul: 0.35 }));
  else if (id === 'survival') startSession(Object.assign(B, { laps: 10, weather: 'rain', meta: { mode: 'survival' } }));
  else if (id === 'practice') startSession({ type: 'practice', trackIdx: ti, laps: 99, free: true, mode: 'free', weather: arOpt.weather, meta: { mode: 'practice' } });
  else if (id === 'daily') { const c = dailyChallenge(); startSession(Object.assign(B, { trackIdx: c.track, laps: c.laps, weather: c.weather, meta: { mode: 'daily', goal: c.goal, n: c.n, date: c.date } })); }
  else if (id === 'event') { const e = activeEvents().find(x => x.id === arOpt.ev) || activeEvents()[0]; startSession(Object.assign(B, { laps: e.mod.laps, weather: e.mod.weather, rwMul: e.mod.rw, meta: { mode: 'event', ev: e.id, evMul: 3 } })); }
}
function tourStart() {
  const t = meta().modes.tourB; if (!t || t.done) return; const m = t.bracket[t.round][t.idx]; const ti = t.tracks[t.round];
  closeArena(true); startSession({ type: 'race', trackIdx: ti, laps: 2, duel: m.opp, mode: 'duel', rwMul: 0.2, meta: { mode: 'tour', round: t.round } });
}
// ---- Tages-Challenge ---------------------------------------------------------------------------------------------------------------------------
const GOALS = [['top3', 'Beende das Rennen auf dem Podium', 'Finish on the podium'], ['win', 'Gewinne das Rennen', 'Win the race'], ['overs', 'Überhole {n} Gegner', 'Overtake {n} rivals'], ['clean', 'Fahre ohne Strafen und ohne Frontflügelschaden', 'Race without penalties or front wing damage'], ['gain', 'Gewinne {n} Plätze gegenüber dem Start', 'Gain {n} places from the start'], ['fl', 'Fahre die schnellste Rennrunde', 'Set the fastest race lap']];
function dailyChallenge() {
  const date = dKey(), R = mkRng(seedOf('ch' + date)), g = GOALS[Math.floor(R() * GOALS.length)], n = g[0] === 'overs' ? 3 + Math.floor(R() * 5) : g[0] === 'gain' ? 3 + Math.floor(R() * 4) : 0;
  return { date, track: Math.floor(R() * TRACKS.length), laps: 3 + Math.floor(R() * 3), weather: R() < 0.3 ? 'rain' : 'dry', goal: g[0], n, text: MZ(g[1], g[2]).replace('{n}', n) };
}
function goalMet(goal, n, info, fl) {
  if (info.dnf) return false;
  return { top3: info.pos <= 3, win: info.win, overs: info.overs >= n, clean: info.clean, gain: (player.startPos || 0) - info.pos >= n, fl: !!(fl && fl.isPlayer) }[goal] || false;
}
// ---- Auswertung nach dem Rennen ---------------------------------------------------------------------------------------------------------------
function arRec(id) { const m = meta().modes; return (m[id] = m[id] || { plays: 0, best: 0, last: 0, wins: 0 }); }
function arenaDone(mt, info, rk, fl) {
  const id = mt.mode, m = meta(), rec = arRec(id), rows = [], head = MZ(ARENA[id].de, ARENA[id].en); session._arenaDone = 1; rec.plays++; rec.last = info.pos;
  if (info.win) rec.wins++; let kick = head, title = '';
  const addC = (n, label) => { if (n > 0) { ecoAdd(n, 'eco_arena', label); rows.push(`<div>🪙 +${fmtCoins(n)} <small>${label}</small></div>`); } };
  if (id === 'ranked') {
    const d = info.dnf ? -35 : RP_TABLE[clamp(info.pos - 1, 0, RP_TABLE.length - 1)], before = leagueIdx(); m.rank.rp = Math.max(0, m.rank.rp + d); m.rank.hist.unshift({ t: Date.now(), d, pos: info.pos }); if (m.rank.hist.length > 40) m.rank.hist.length = 40; rec.best = Math.max(rec.best, m.rank.rp);
    rows.push(`<div class="${d >= 0 ? 'pos' : 'neg'}">${d >= 0 ? '▲' : '▼'} ${d >= 0 ? '+' : ''}${d} RP → ${m.rank.rp} RP · ${MZ(leagueOf().de, leagueOf().en)}</div>`); if (!info.dnf) addC(2500 * leagueIdx(), MZ('Liga-Bonus', 'League bonus')); if (leagueIdx() > before) rows.push(`<div class="big">🎉 ${MZ('Aufstieg in die Liga', 'Promoted to')} ${MZ(leagueOf().de, leagueOf().en)}!</div>`);
  } else if (id === 'endless') {
    const laps = info.dnf ? Math.max(0, Math.floor(player.prog / trk.L)) : info.laps; arenaEndless(laps, rows, rec, addC);
  } else if (id === 'hardcore') { if (!info.dnf) { const b = Math.round(8000 * (23 - info.pos)); addC(b, MZ('Hardcore-Bonus', 'Hardcore bonus')); } else rows.push(`<div class="neg">${MZ('Ausfall – keine Hardcore-Belohnung', 'DNF – no hardcore reward')}</div>`); rec.best = rec.best ? Math.min(rec.best, info.pos) : info.pos; }
  else if (id === 'team') {
    const pts = {}, tpos = {}; rk.forEach((c, i) => { if (!c.dnf || i < 10) pts[c.team.id] = (pts[c.team.id] || 0) + (c.dnf ? 0 : (POINTS[i] || 0)); });
    const order = Object.keys(pts).sort((a, b) => pts[b] - pts[a]), mine = player.team.id, rank = order.indexOf(mine) + 1, prize = [0, 40000, 20000, 10000][rank] || 0;
    rows.push(`<div>${MZ('Teamwertung', 'Team standings')}: ${order.slice(0, 4).map((t, i) => `${i + 1}. ${(TEAMS.find(x => x.id === t) || {}).short || t} ${pts[t]}`).join(' · ')}</div><div>${MZ('Dein Team', 'Your team')}: P${rank || '–'} (${pts[mine] || 0} ${MZ('Punkte', 'pts')})</div>`); addC(prize, MZ('Teamwertung', 'Team result')); if (rank === 1) rec.wins++, info.win = true; rec.best = Math.max(rec.best, pts[mine] || 0);
  } else if (id === 'duel1') { const w = info.pos === 1 && !info.dnf; m.modes.duelPts = (m.modes.duelPts || 0) + (w ? 1 : 0); const v = m.modes.vs = m.modes.vs || {}; const o = v[mt.opp] = v[mt.opp] || { w: 0, l: 0 }; if (w) o.w++; else o.l++; addC(w ? 15000 : 3000, w ? MZ('Duell gewonnen', 'Duel won') : MZ('Teilnahme', 'Participation')); rows.push(`<div>${MZ('Duell-Punkte', 'Duel points')}: ${m.modes.duelPts} · ${MZ('Bilanz gegen den Gegner', 'Record vs opponent')}: ${o.w}–${o.l}</div>`); }
  else if (id === 'tour') arenaTourDone(mt, info, rows, addC);
  else if (id === 'survival') { const laps = info.dnf ? Math.max(0, Math.floor(player.prog / trk.L)) : info.laps; addC(laps * 3000, MZ('Überlebte Runden', 'Laps survived') + ' ×' + laps); if (!info.dnf) addC(30000, MZ('Ziel erreicht', 'Finished')); rec.best = Math.max(rec.best, laps); metaXP(laps * 15, 'survival'); }
  else if (id === 'daily') { const ok = goalMet(mt.goal, mt.n, info, fl), x = m.modes.dch = m.modes.dch || {}; if (ok && !x[mt.date]) { x[mt.date] = 1; addC(25000, MZ('Tages-Challenge', 'Daily challenge')); metaXP(200, 'daily'); rows.push(`<div class="pos">✓ ${MZ('Challenge geschafft!', 'Challenge complete!')}</div>`); rec.wins++; } else if (ok) rows.push(`<div>${MZ('Heute schon geschafft.', 'Already done today.')}</div>`); else rows.push(`<div class="neg">✗ ${MZ('Ziel nicht erreicht', 'Goal not reached')}</div>`); }
  else if (id === 'event') { const e = activeEvents().find(x => x.id === mt.ev); if (e) rows.push(`<div>${e.tok} +${(info.win ? 12 : 6) * 3} ${evTokName(e)}</div>`); }
  if (id !== 'ranked' && id !== 'hardcore' && !info.dnf && rows.length === 0) rows.push(`<div>${MZ('Rennen gewertet.', 'Race counted.')}</div>`);
  metaSave(); ecoSave(); metaCheckAch(); metaSave();
  metaPop({ kicker: MZ('ARENA', 'ARENA'), title: kick + ' · P' + info.pos, col: '#27f4d2', fx: id === 'ranked' && rows.some(r => r.includes('Aufstieg') || r.includes('Promoted')) ? 160 : 40, html: `<div class="rwlist">${rows.join('')}</div>` });
}
function arenaEndless(laps, rows, rec, addC) { addC(laps * 2000, MZ('Gefahrene Runden', 'Laps driven') + ' ×' + laps); metaXP(laps * 20, 'endless'); rec.best = Math.max(rec.best, laps); rows.push(`<div>${MZ('Endless-Wertung', 'Endless score')}: <b>${laps}</b> ${MZ('Runden', 'laps')} · ${MZ('Rekord', 'Record')} ${rec.best}</div>`); }
// Aufgeben: Ranked kostet RP, Endless wird abgerechnet
function arenaQuit() {
  if (!session || !session.opts || !session.opts.meta || session._arenaDone || !player || flow === 'none') return; const mt = session.opts.meta, m = meta();
  if (mt.mode === 'ranked' && session.type === 'race' && !player.finished) { session._arenaDone = 1; m.rank.rp = Math.max(0, m.rank.rp - 20); m.rank.hist.unshift({ t: Date.now(), d: -20, pos: 0 }); metaSave(); toastShop(MZ('Aufgegeben: −20 RP', 'Quit: −20 RP'), true); }
  else if (mt.mode === 'endless') { session._arenaDone = 1; const laps = Math.max(0, Math.floor(player.prog / trk.L)), rows = [], rec = arRec('endless'); rec.plays++; const addC = (n, l) => { if (n > 0) { ecoAdd(n, 'eco_arena', l); rows.push(`<div>🪙 +${fmtCoins(n)}</div>`); } }; arenaEndless(laps, rows, rec, addC); metaSave(); metaPop({ kicker: 'ARENA', title: 'Endless', col: '#27f4d2', fx: 30, html: `<div class="rwlist">${rows.join('')}</div>` }); }
}
// ---- Turnier ----------------------------------------------------------------------------------------------------------------------------------------
function tourNew() {
  const R = mkRng(Date.now() & 0xffffff), all = []; TEAMS.forEach(t => t.drivers.forEach(d => { if (!(t === TEAMS[state.teamIdx] && d === TEAMS[state.teamIdx].drivers[state.drvIdx])) all.push({ id: d.id, skill: t.pace * 0.55 + d.skill * 0.45 }); }));
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  const opp = all.slice(0, 7), field = ['me'].concat(opp.map(o => o.id)); const skill = { me: 1 }; opp.forEach(o => skill[o.id] = o.skill);
  const bracket = [[{ a: 'me', opp: opp[0].id }, { a: opp[1].id, b: opp[2].id }, { a: opp[3].id, b: opp[4].id }, { a: opp[5].id, b: opp[6].id }], [], []];
  const t = { round: 0, idx: 0, bracket, skill, tracks: [Math.floor(R() * TRACKS.length), Math.floor(R() * TRACKS.length), Math.floor(R() * TRACKS.length)], done: 0, won: 0, log: [] };
  meta().modes.tourB = t; metaSave(); return t;
}
const drvById = id => { for (const t of TEAMS) for (const d of t.drivers) if (d.id === id) return Object.assign({ team: t }, d); return null; };
function arenaTourDone(mt, info, rows, addC) {
  const t = meta().modes.tourB; if (!t) return; const won = info.pos === 1 && !info.dnf, m = t.bracket[t.round][t.idx], R = Math.random;
  const nm = id => id === 'me' ? MZ('Du', 'You') : (drvById(id) || {}).last || id;
  t.log.push(`${['QF', 'SF', 'F'][t.round]}: ${nm('me')} ${won ? '✓' : '✗'} ${nm(m.opp)}`);
  if (!won) { t.done = 1; t.won = 0; rows.push(`<div class="neg">${MZ('Ausgeschieden in Runde ', 'Eliminated in round ')}${t.round + 1}</div>`); addC(3000, MZ('Teilnahme', 'Participation')); metaSave(); return; }
  addC([20000, 40000, 100000][t.round], MZ('Turnier ', 'Tournament ') + ['QF', 'SF', MZ('Finale', 'Final')][t.round]);
  // übrige Spiele der Runde simulieren
  const winners = [{ id: 'me' }]; t.bracket[t.round].forEach((mm, i) => { if (i === t.idx) return; const sa = t.skill[mm.a] || 1, sb = t.skill[mm.b] || 1; winners.push({ id: R() < sa / (sa + sb) ? mm.a : mm.b }); });
  if (t.round === 2) { t.done = 1; t.won = 1; addC(0, ''); rows.push(`<div class="big">🏆 ${MZ('Turniersieger!', 'Tournament champion!')}</div>`); arRec('tour').wins++; metaXP(500, 'tour'); }
  else { const ids = winners.map(w => w.id); const next = []; for (let i = 0; i < ids.length; i += 2) { const a = ids[i], b = ids[i + 1]; next.push(a === 'me' || b === 'me' ? { a: 'me', opp: a === 'me' ? b : a } : { a, b }); } next.sort((x, y) => (y.a === 'me') - (x.a === 'me')); t.bracket[t.round + 1] = next; t.round++; t.idx = 0; rows.push(`<div>${MZ('Weiter in die nächste Runde!', 'On to the next round!')}</div>`); }
  metaSave();
}
// ---- Oberfläche ---------------------------------------------------------------------------------------------------------------------------------------
const arOv = () => { let o = $('#arenaOv'); if (!o) { o = el('div', 'ov'); o.id = 'arenaOv'; document.body.appendChild(o); } return o; };
function closeArena(keep) { const o = $('#arenaOv'); if (o) { o.hidden = true; o.innerHTML = ''; } if (!keep && (scr === 'main' || !session)) renderMain(); }
function openArena(id) { if (id) arSel = id; const o = arOv(); o.hidden = false; o.className = 'ov arenaov'; renderArena(); }
function renderArena() {
  const o = arOv(), A = ARENA[arSel], rec = arRec(arSel), lg = leagueOf(), m = meta();
  const trkSel = `<label class="arf"><span>${MZ('Strecke', 'Track')}</span><select id="arTrk">${TRACKS.map((t, i) => `<option value="${i}"${arTrack() === i ? ' selected' : ''}>${t.country} – ${t.circuit}</option>`).join('')}</select></label>`;
  let ctl = '', start = `<button class="btn pri big" id="arGo" type="button">▶ ${MZ('Starten', 'Start')}</button>`, extra = '';
  if (['ranked', 'endless', 'hardcore', 'team', 'survival', 'practice'].includes(arSel)) ctl = trkSel;
  if (arSel === 'practice') ctl += `<label class="arf"><span>${tr('lbl_weather')}</span><select id="arWx"><option value="dry"${arOpt.weather === 'dry' ? ' selected' : ''}>${tr('wx_m_dry')}</option><option value="rain"${arOpt.weather === 'rain' ? ' selected' : ''}>${tr('wx_m_rain')}</option></select></label>`;
  if (arSel === 'duel1') { const all = []; TEAMS.forEach(t => t.drivers.forEach(d => all.push([d.id, d.first + ' ' + d.last + ' · ' + t.short]))); ctl = trkSel + `<label class="arf"><span>${MZ('Gegner', 'Opponent')}</span><select id="arOpp">${all.map(a => `<option value="${a[0]}"${arOpt.opp == a[0] ? ' selected' : ''}>${a[1]}</option>`).join('')}</select></label>`; extra = `<p class="mute">${MZ('Duell-Punkte', 'Duel points')}: <b>${m.modes.duelPts || 0}</b></p>`; }
  if (arSel === 'daily') { const c = dailyChallenge(), done = (m.modes.dch || {})[c.date], tt = TRACKS[c.track]; ctl = ''; extra = `<div class="chbox"><b>${c.text}</b><p>${tt.country} – ${tt.circuit} · ${c.laps} ${tr('lbl_laps')} · ${c.weather === 'rain' ? tr('wx_m_rain') : tr('wx_m_dry')}</p><p>${done ? '✓ ' + MZ('Heute geschafft', 'Done today') : MZ('Noch offen', 'Still open')}</p></div>`; }
  if (arSel === 'event') { const evs = activeEvents(); if (!arOpt.ev || !evs.some(e => e.id === arOpt.ev)) arOpt.ev = evs[0].id; ctl = `<label class="arf"><span>Event</span><select id="arEv">${evs.map(e => `<option value="${e.id}"${arOpt.ev === e.id ? ' selected' : ''}>${e.ic} ${evName(e)} (${evLeft(e)})</option>`).join('')}</select></label>`; const e = evs.find(x => x.id === arOpt.ev); extra = `<p class="mute">${e.mod.laps} ${tr('lbl_laps')} · ${e.mod.weather === 'rain' ? tr('wx_m_rain') : tr('wx_m_dry')} · ×${e.mod.rw} ${MZ('Belohnung', 'rewards')}</p>`; }
  if (arSel === 'ranked') extra = `<div class="rankbox" style="--lc:${lg.col}"><b>${MZ(lg.de, lg.en)}</b> · ${m.rank.rp} RP <small>${MZ(lg.r, lg.re)}</small><div class="xpbar"><i style="width:${Math.min(100, Math.round(100 * (m.rank.rp - lg.rp) / Math.max(1, (LEAGUES[leagueIdx()] ? LEAGUES[leagueIdx()].rp : lg.rp + 1) - lg.rp)))}%"></i></div><p class="mute small">${m.rank.hist.slice(0, 6).map(h => `<span class="${h.d >= 0 ? 'pos' : 'neg'}">${h.d >= 0 ? '+' : ''}${h.d}</span>`).join(' ') || MZ('Noch kein Ranked-Rennen', 'No ranked race yet')}</p></div>`;
  if (arSel === 'tour') {
    let t = m.modes.tourB; const names = id => id === 'me' ? '<b>' + MZ('Du', 'You') + '</b>' : ((drvById(id) || {}).last || id);
    if (!t || t.done) { extra = `<p>${t && t.done ? (t.won ? '🏆 ' + MZ('Letztes Turnier gewonnen!', 'You won the last tournament!') : MZ('Letztes Turnier: ausgeschieden.', 'Last tournament: eliminated.')) : MZ('Kein laufendes Turnier.', 'No tournament running.')}</p>`; start = `<button class="btn pri big" id="arNew" type="button">${MZ('Neues Turnier', 'New tournament')}</button>`; }
    else { extra = ['QF', 'SF', 'F'].map((r, ri) => `<div class="bracket${ri === t.round ? ' cur' : ''}"><span>${r}</span>${(t.bracket[ri] || []).map(mm => `<em>${names(mm.a)} – ${names(mm.b || mm.opp)}</em>`).join('')}</div>`).join(''); const nt = TRACKS[t.tracks[t.round]]; extra += `<p class="mute">${MZ('Nächstes Duell', 'Next match')}: ${nt.country} – ${nt.circuit}</p>`; start = `<button class="btn pri big" id="arGo" type="button">▶ ${MZ('Duell starten', 'Start match')}</button>`; }
  }
  if (arSel === 'endless') extra = `<p class="mute">${MZ('Rekord', 'Record')}: <b>${rec.best || 0}</b> ${MZ('Runden', 'laps')}</p>`;
  if (arSel === 'survival') extra = `<p class="mute">${MZ('Beste überlebte Runden', 'Best laps survived')}: <b>${rec.best || 0}</b>/10</p>`;
  o.innerHTML = `<div class="arwrap"><header class="ecohd"><div class="brand">Grand<i>·</i>Prix</div><p>${MZ('Arena – 10 Spielmodi', 'Arena – 10 game modes')}</p><div class="bal"><small>${tr('eco_coins')}</small><b>${fmtCoins(eco().bal)}</b></div><button class="btn" id="arBack" type="button">${tr('btn_back')}</button></header>
    <div class="arbody"><nav class="arnav">${ARENA_IDS.map(i => `<button class="arbtn${arSel === i ? ' on' : ''}" data-m="${i}" type="button"><i>${ARENA[i].ic}</i><b>${MZ(ARENA[i].de, ARENA[i].en)}</b></button>`).join('')}</nav>
    <section class="arpanel"><h2>${A.ic} ${MZ(A.de, A.en)}</h2><p>${MZ(A.dd, A.de_)}</p><h4>${MZ('Regeln', 'Rules')}</h4><ul>${A.rules.map(r => `<li>${MZ(r[0], r[1])}</li>`).join('')}</ul>
      <div class="arctl">${ctl}</div>${extra}<p class="mute small">${MZ('Plays', 'Plays')}: ${rec.plays} · ${MZ('Siege', 'Wins')}: ${rec.wins}</p><div class="btns">${start}</div></section></div></div>`;
  o.querySelectorAll('.arbtn').forEach(b => b.onclick = () => { arSel = b.dataset.m; Aud.ui('tick'); renderArena(); });
  $('#arBack').onclick = () => closeArena();
  const sel = (id, fn) => { const e = $('#' + id); if (e) e.onchange = () => { fn(e.value); renderArena(); }; };
  sel('arTrk', v => arOpt.track = +v); sel('arWx', v => arOpt.weather = v); sel('arOpp', v => arOpt.opp = +v); sel('arEv', v => arOpt.ev = v);
  const go = $('#arGo'); if (go) go.onclick = () => { if (arSel === 'tour') tourStart(); else arenaStart(arSel); };
  const nw = $('#arNew'); if (nw) nw.onclick = () => { tourNew(); renderArena(); };
}
MODE_LIST.splice(MODE_LIST.indexOf('tut'), 0, 'arena'); MODE_ICON.arena = '🎮'; MODE_HANDLERS.arena = () => openArena();
