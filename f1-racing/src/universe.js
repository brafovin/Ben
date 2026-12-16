// ---- Update 7: Flaggen, Fahrerwechselmarkt, Statistikzentrum, Rekordbuch, Zeitplan, Weltkarte, Fahrzeugdatenbank,
//      Schwierigkeitsprofile, eigene Meisterschaftsregeln, Spielstand-Manager --------------------------------------------
const ISO2 = { GBR: 'GB', MON: 'MC', AUS: 'AU', NED: 'NL', FRA: 'FR', ARG: 'AR', ITA: 'IT', ESP: 'ES', GER: 'DE', FIN: 'FI', MEX: 'MX', THA: 'TH', CAN: 'CA', BRA: 'BR', NZL: 'NZ', JPN: 'JP', DEN: 'DK', CHN: 'CN', AUT: 'AT', BEL: 'BE', USA: 'US', SUI: 'CH', POR: 'PT', SWE: 'SE', POL: 'PL', IND: 'IN', RUS: 'RU', HUN: 'HU', TUR: 'TR', KOR: 'KR', UAE: 'AE', QAT: 'QA', IRL: 'IE' };
const flagOf = nat => { const c = ISO2[nat]; return c ? String.fromCodePoint(...[...c].map(ch => 0x1F1E6 + ch.charCodeAt(0) - 65)) : '🏁'; };
const NAT_LIST = Object.keys(ISO2);
Object.assign(I18N.de, { w_map: 'Weltkarte', w_sched: 'Zeitplan', w_market: 'Fahrermarkt', w_cars: 'Fahrzeug-Datenbank', w_stats: 'Statistikzentrum', w_book: 'Rekordbuch', w_profiles: 'Schwierigkeit', w_rules2: 'Meisterschaftsregeln', w_saves: 'Spielstände' });
Object.assign(I18N.en, { w_map: 'World map', w_sched: 'Schedule', w_market: 'Driver market', w_cars: 'Car database', w_stats: 'Statistics', w_book: 'Record book', w_profiles: 'Difficulty', w_rules2: 'Championship rules', w_saves: 'Save slots' });
WTABS.push('map', 'sched', 'market', 'cars', 'book', 'stats', 'profiles', 'rules2', 'saves');
const WEXT = {};
const jget = (k, d) => { try { const v = JSON.parse(store.get(k, 'null')); return v == null ? d : v; } catch (e) { return d; } };
const jset = (k, v) => store.set(k, JSON.stringify(v));
// ---- Statistikzentrum: Spielzeit über alle Spielstände (Schlüssel "life" wird von Spielständen nicht überschrieben) ----
const LIFE_DEF = { sec: 0, raceSec: 0, races: 0, laps: 0, wins: 0, pods: 0, poles: 0, overs: 0, slotsUsed: 0 };
const lifeGet = () => Object.assign({}, LIFE_DEF, jget('life', {}));
function lifeAdd(o) { const l = lifeGet(); for (const k in o) l[k] = (l[k] || 0) + o[k]; jset('life', l); }
setInterval(() => { if (document.hidden) return; lifeAdd({ sec: 1, raceSec: (typeof scr !== 'undefined' && scr === 'race' && typeof flow !== 'undefined' && flow === 'run') ? 1 : 0 }); }, 1000);
(function () { const base = histAdd; histAdd = function (rk, fl, myPos) { base(rk, fl, myPos); try { lifeAdd({ races: 1, laps: player.dnf ? Math.max(0, Math.floor(player.prog / trk.L)) : session.laps, wins: myPos === 1 && !player.dnf ? 1 : 0, pods: myPos <= 3 && !player.dnf ? 1 : 0, poles: player.startPos === 1 ? 1 : 0, overs: player.overs || 0 }); slotAuto(); } catch (e) { /* */ } }; })();
const fmtDur = s => { const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h + ' h ' + m + ' min'; };
WEXT.stats = r => {
  const l = lifeGet(), h = histGet(), sp = jget('slots', []);
  const c = (t, v) => `<div class="admcard wstat"><small>${t}</small><b>${v}</b></div>`;
  r.innerHTML = `<div class="admgrid">${c(AD('Gesamte Spielzeit', 'Total play time'), fmtDur(l.sec))}${c(AD('Davon im Rennen', 'In races'), fmtDur(l.raceSec))}${c(AD('Gefahrene Rennen', 'Races'), l.races)}${c(AD('Gefahrene Runden', 'Laps'), l.laps)}${c(AD('Siege', 'Wins'), l.wins)}${c(AD('Podien', 'Podiums'), l.pods)}${c(AD('Pole Positions', 'Poles'), l.poles)}${c(AD('Überholmanöver', 'Overtakes'), l.overs)}
    ${c(AD('Karriere', 'Career'), career ? AD('Saison ', 'Season ') + (career.seasonNo || 1) + ' · ' + AD('Rennen ', 'Round ') + career.round + '/' + career.season : '–')}${c(AD('Gespeicherte Rennberichte', 'Saved reports'), h.length)}${c(AD('Spielstände', 'Save slots'), sp.length)}${c(AD('Meisterschaften', 'Titles'), eco().stats.titles)}</div>
    <p class="mute small">${AD('Die Gesamtwerte zählen über alle Spielstände hinweg weiter und werden beim Laden eines Spielstands nicht zurückgesetzt. Sie beginnen mit diesem Update.', 'Totals keep counting across all save slots and are not reset when loading a slot. They start with this update.')}</p>`;
};
// ---- Rekordbuch -----------------------------------------------------------------------------------------------------
WEXT.book = r => {
  const h = histGet().filter(x => !x.sprint), mine = h.filter(x => !x.dnf);
  let streak = 0, best = 0; h.forEach(x => { if (x.me === 1 && !x.dnf) { streak++; best = Math.max(best, streak); } else streak = 0; });
  const seasons = {}; h.filter(x => x.career).forEach(x => { const s = seasons[x.season] = seasons[x.season] || { pts: 0, w: 0, p: 0 }; s.pts += x.dnf ? 0 : (POINTS[x.me - 1] || 0); s.w += x.me === 1 && !x.dnf ? 1 : 0; s.p += x.me <= 3 && !x.dnf ? 1 : 0; });
  const bs = Object.entries(seasons).sort((a, b) => b[1].pts - a[1].pts)[0];
  const t = {}; TEAMS.forEach(tm => t[tm.id] = { tm, pts: 0, w: 0, p: 0 }); h.forEach(x => x.pod.forEach((p, i) => { if (t[p[1]]) { t[p[1]].p++; if (i === 0) t[p[1]].w++; } })); h.forEach(x => x.pod.forEach((p, i) => { if (t[p[1]]) t[p[1]].pts += POINTS[i] || 0; }));
  const rows = Object.values(t).sort((a, b) => b.pts - a.pts), lead = rows[0].pts;
  const c = (a, v) => `<div class="admcard wstat"><small>${a}</small><b>${v}</b></div>`;
  r.innerHTML = `<h4>${AD('Meine Rekorde', 'My records')}</h4><div class="admgrid">${c(AD('Meiste Siege (gesamt)', 'Total wins'), mine.filter(x => x.me === 1).length)}${c(AD('Meiste Podien', 'Total podiums'), mine.filter(x => x.me <= 3).length)}${c(AD('Pole Positions', 'Poles'), h.filter(x => x.st === 1).length)}${c(AD('Längste Siegesserie', 'Longest win streak'), best)}${c(AD('Beste Saison (Punkte)', 'Best season (points)'), bs ? bs[1].pts + ' · ' + AD('Saison ', 'Season ') + bs[0] : '–')}${c(AD('Beste Platzierung', 'Best finish'), mine.length ? 'P' + Math.min(...mine.map(x => x.me)) : '–')}</div>
    <h4>${AD('Konstrukteure über alle gespeicherten Rennen (Podiumspunkte)', 'Constructors over all saved races (podium points)')}</h4><div class="tblwrap"><table class="tbl"><thead><tr><th></th><th>#</th><th>${tr('res_team')}</th><th>${tr('res_pts')}</th><th>Δ</th><th>${tr('w_wins')}</th><th>${tr('w_pods')}</th></tr></thead><tbody>${rows.map((x, i) => `<tr style="--tc:${x.tm.ui}"><td class="tc"><i></i></td><td>${i + 1}</td><td>${x.tm.name}</td><td>${x.pts}</td><td>${i ? '−' + (lead - x.pts) : ''}</td><td>${x.w}</td><td>${x.p}</td></tr>`).join('')}</tbody></table></div>
    <h4>${AD('Meine Saisonhistorie', 'My season history')}</h4>${Object.keys(seasons).length ? `<div class="tblwrap"><table class="tbl"><tbody>${Object.entries(seasons).map(([k, s]) => `<tr><td>${AD('Saison ', 'Season ')}${k}</td><td>${s.pts} ${tr('res_pts')}</td><td>${s.w} ${tr('w_wins')}</td><td>${s.p} ${tr('w_pods')}</td></tr>`).join('')}</tbody></table></div>` : `<p class="mute">${AD('Noch keine Karriere-Rennen gespeichert.', 'No career races saved yet.')}</p>`}`;
};
// ---- Fahrzeugdatenbank ----------------------------------------------------------------------------------------------
WEXT.cars = r => {
  const h = histGet().filter(x => !x.sprint), cur = TEAMS.find(t => t.id === wSel) || TEAMS[state.teamIdx], rank = TEAMS.slice().sort((a, b) => b.pace - a.pace);
  const hash = (id, k) => { let s = 0; for (const ch of id + k) s = (s * 31 + ch.charCodeAt(0)) % 997; return (s % 13) - 6; };
  const spec = t => { const b = t.pace * 100; return { power: clamp(Math.round(b + hash(t.id, 'p')), 40, 100), aero: clamp(Math.round(b + hash(t.id, 'a')), 40, 100), grip: clamp(Math.round(b + hash(t.id, 'g')), 40, 100), tyre: clamp(Math.round(b + hash(t.id, 't')), 40, 100), rel: clamp(Math.round(88 + hash(t.id, 'r') * 1.4), 60, 100) }; };
  const s = spec(cur), w = h.filter(x => x.pod[0][1] === cur.id).length, p = h.filter(x => x.pod.some(q => q[1] === cur.id)).length;
  r.innerHTML = `<div class="wgrid"><div class="wlist">${rank.map(t => `<button class="wrow${t === cur ? ' on' : ''}" data-i="${t.id}" style="--tc:${t.ui}" type="button"><i></i><b>${t.short}</b><small>${Math.round(t.pace * 100)}</small></button>`).join('')}</div>
   <div class="wdet" style="--tc:${cur.ui}"><h3>${cur.name} – ${AD('Fahrzeug', 'car')}</h3><p class="mute">${AD('Rang', 'Rank')} ${rank.indexOf(cur) + 1}/${rank.length} · ${AD('Fahrer', 'Drivers')}: ${cur.drivers.map(d => flagOf(d.nat) + ' ' + d.last).join(', ')}</p>
   ${wbar(AD('Motorleistung', 'Engine power'), s.power)}${wbar(AD('Aerodynamik', 'Aerodynamics'), s.aero)}${wbar(AD('Mechanischer Grip', 'Mechanical grip'), s.grip)}${wbar(AD('Reifenschonung', 'Tyre care'), s.tyre)}${wbar(AD('Zuverlässigkeit', 'Reliability'), s.rel)}
   <p class="mute small">${AD('Die Leistungswerte stammen aus der Teamleistung; die Unterwerte sind Spielwerte, keine echten Fahrzeugdaten.', 'Performance comes from team pace; sub-values are game values, not real car data.')}</p>
   <h4>${AD('Historie (gespeicherte Rennen)', 'History (saved races)')}</h4><p>${tr('w_wins')}: <b>${w}</b> · ${tr('w_pods')}: <b>${p}</b></p></div></div>`;
  r.querySelectorAll('.wrow').forEach(b => b.onclick = () => { wSel = b.dataset.i; WEXT.cars(r); });
};
// ---- Weltkarte --------------------------------------------------------------------------------------------------------
const GEO = { bahrain: [26.03, 50.51], jeddah: [21.63, 39.10], albertpark: [-37.85, 144.97], suzuka: [34.84, 136.54], shanghai: [31.34, 121.22], miami: [25.96, -80.24], montreal: [45.50, -73.52], monaco: [43.74, 7.42], portimao: [37.23, -8.63], silverstone: [52.07, -1.02], redbullring: [47.22, 14.76], spa: [50.44, 5.97], hungaroring: [47.58, 19.25], monza: [45.62, 9.28], madring: [40.40, -3.70], baku: [40.37, 49.85], istanbul: [40.95, 29.41], singapore: [1.29, 103.86], cota: [30.13, -97.64], mexico: [19.40, -99.09], interlagos: [-23.70, -46.70], lasvegas: [36.11, -115.17], lusail: [25.49, 51.45], yasmarina: [24.47, 54.60] };
const LAND = [ // grobe Umrisse (lon, lat) – stilisiert
  [[-168, 66], [-140, 70], [-95, 72], [-80, 70], [-62, 60], [-55, 50], [-68, 44], [-76, 35], [-81, 25], [-97, 26], [-105, 20], [-95, 16], [-83, 9], [-80, 8], [-88, 15], [-105, 25], [-118, 32], [-125, 42], [-125, 50], [-140, 60], [-165, 60]],
  [[-80, 8], [-60, 10], [-50, 0], [-35, -6], [-40, -22], [-58, -38], [-68, -54], [-74, -45], [-72, -20], [-81, -5]],
  [[-10, 36], [-9, 43], [-5, 48], [5, 54], [10, 60], [20, 70], [40, 68], [60, 70], [100, 76], [140, 72], [170, 66], [160, 55], [142, 46], [130, 38], [122, 30], [120, 22], [108, 10], [104, 1], [98, 8], [92, 20], [80, 8], [72, 20], [60, 25], [56, 25], [50, 30], [43, 13], [35, 28], [34, 32], [28, 36], [14, 38], [5, 43], [-2, 37]],
  [[-17, 21], [-6, 36], [10, 37], [32, 31], [43, 12], [51, 11], [40, -5], [35, -25], [20, -35], [14, -20], [9, -1], [-8, 4], [-17, 14]],
  [[114, -22], [122, -18], [136, -12], [142, -11], [153, -27], [150, -38], [140, -38], [130, -32], [116, -35]] ];
WEXT.map = r => {
  const def = TRACKS.find(t => t.id === wSel) || null, done = career ? career.round : 0;
  r.innerHTML = `<canvas id="wmCv" width="920" height="450" class="tgcv wmcv"></canvas><div id="wmInfo" class="wdet"><p class="mute">${AD('Tippe einen Ort auf der Karte an.', 'Tap a venue on the map.')}</p></div>`;
  const cv = $('#wmCv'), c = cv.getContext('2d'), X = lon => (lon + 180) / 360 * cv.width, Y = lat => (80 - lat) / 140 * cv.height;
  const draw = hi => {
    c.clearRect(0, 0, cv.width, cv.height); c.fillStyle = '#0d1420'; c.fillRect(0, 0, cv.width, cv.height); c.strokeStyle = '#1b2638'; c.lineWidth = 1;
    for (let lo = -180; lo <= 180; lo += 30) { c.beginPath(); c.moveTo(X(lo), 0); c.lineTo(X(lo), cv.height); c.stroke(); } for (let la = -60; la <= 80; la += 20) { c.beginPath(); c.moveTo(0, Y(la)); c.lineTo(cv.width, Y(la)); c.stroke(); }
    LAND.forEach(poly => { c.beginPath(); poly.forEach(([lo, la], i) => i ? c.lineTo(X(lo), Y(la)) : c.moveTo(X(lo), Y(la))); c.closePath(); c.fillStyle = '#1f2b3d'; c.fill(); c.strokeStyle = '#334866'; c.stroke(); });
    if (career) { c.beginPath(); TRACKS.forEach((t, i) => { const g = GEO[t.id]; i ? c.lineTo(X(g[1]), Y(g[0])) : c.moveTo(X(g[1]), Y(g[0])); }); c.strokeStyle = 'rgba(255,255,255,.12)'; c.setLineDash([4, 5]); c.stroke(); c.setLineDash([]); }
    TRACKS.forEach((t, i) => { const g = GEO[t.id], x = X(g[1]), y = Y(g[0]), st = career ? (i < done ? 'd' : i === done ? 'n' : 'u') : 'u'; c.beginPath(); c.arc(x, y, hi === t.id ? 9 : 6, 0, 7); c.fillStyle = hi === t.id ? '#ffd60a' : st === 'd' ? '#2ecc71' : st === 'n' ? '#e8002d' : '#cfd6e4'; c.fill(); c.strokeStyle = '#000a'; c.stroke(); });
  };
  draw(wSel);
  const pick = e => { const b = cv.getBoundingClientRect(), mx = (e.clientX - b.left) * cv.width / b.width, my = (e.clientY - b.top) * cv.height / b.height; let bi = null, bd = 400; TRACKS.forEach(t => { const g = GEO[t.id], d = (X(g[1]) - mx) ** 2 + (Y(g[0]) - my) ** 2; if (d < bd) { bd = d; bi = t; } }); if (!bi) return; wSel = bi.id; draw(bi.id); info(bi); };
  const info = t => { const i = TRACKS.indexOf(t), best = store.get('best.' + t.id, null), nat = (TEAMS.flatMap(x => x.drivers).find(d => d.nat && ISO2[d.nat] && t.country.length < 0) || {});
    $('#wmInfo').innerHTML = `<h3>${t.country} · ${t.city}</h3><p class="mute">${t.circuit}</p><p>${AD('Rennen', 'Round')} <b>${i + 1}</b> / ${TRACKS.length} · ${t.km.toFixed(3)} km · ${t.turns} ${AD('Kurven', 'turns')} · ${AD('Bestzeit', 'Best')}: <b>${best ? fmtLap(+best) : '–'}</b> · ${AD('Position', 'Position')}: ${Math.abs(GEO[t.id][0]).toFixed(1)}°${GEO[t.id][0] >= 0 ? 'N' : 'S'} ${Math.abs(GEO[t.id][1]).toFixed(1)}°${GEO[t.id][1] >= 0 ? 'E' : 'W'}</p><canvas id="wmTrk" width="320" height="200" class="tgcv"></canvas>
    <div class="btns"><button class="btn pri" id="wmGo" type="button">${AD('Hier trainieren', 'Practise here')}</button><button class="btn" id="wmGuide" type="button">${AD('Streckenführer', 'Track guide')}</button><button class="btn" id="wmSch" type="button">${AD('Zeitplan', 'Schedule')}</button></div>`;
    try { drawGuide($('#wmTrk'), guideFor(t), 0); } catch (e) { /* */ }
    $('#wmGo').onclick = () => launchFree(t.id); $('#wmGuide').onclick = () => { wTab = 'tracks'; wSel = t.id; renderWorld(); }; $('#wmSch').onclick = () => { wTab = 'sched'; wSel = t.id; renderWorld(); }; };
  cv.onclick = pick; if (def) info(def);
  r.insertAdjacentHTML('beforeend', `<p class="mute small">${AD('Grün = gefahren, rot = nächstes Rennen (Karriere), weiß = kommend. Die Umrisse sind stilisiert.', 'Green = done, red = next (career), white = upcoming. Outlines are stylised.')}</p>`);
};
// ---- Rennwochenend-Zeitplan -------------------------------------------------------------------------------------------
const SPRINT_IDS = ['shanghai', 'miami', 'spa', 'cota', 'interlagos', 'lusail'];
const schedFor = (id, sp) => sp ? [['fp1', 'Fr', '11:30', 60], ['sq', 'Fr', '15:30', 45], ['sprint', 'Sa', '11:00', 30], ['q', 'Sa', '15:00', 60], ['race', 'So', '15:00', 90]] : [['fp1', 'Fr', '13:30', 60], ['fp2', 'Fr', '17:00', 60], ['fp3', 'Sa', '12:30', 60], ['q', 'Sa', '16:00', 60], ['race', 'So', '15:00', 90]];
const SESS_NAME = { fp1: ['Freies Training 1', 'Free practice 1'], fp2: ['Freies Training 2', 'Free practice 2'], fp3: ['Freies Training 3', 'Free practice 3'], sq: ['Sprint-Qualifying', 'Sprint qualifying'], sprint: ['Sprint', 'Sprint'], q: ['Qualifying', 'Qualifying'], race: ['Rennen', 'Race'] };
let schedTimer = 0;
WEXT.sched = r => {
  const def = TRACKS.find(t => t.id === wSel) || (career ? TRACKS[Math.min(career.round, TRACKS.length - 1)] : TRACKS[0]), sp = SPRINT_IDS.includes(def.id), plan = jget('sched.plan', {}), p = plan[def.id] || {};
  const dayOff = { Fr: 0, Sa: 1, So: 2 }, ses = schedFor(def.id, sp);
  const start0 = p.start || (() => { const d = new Date(); d.setDate(d.getDate() + ((5 - d.getDay() + 7) % 7 || 7)); d.setHours(0, 0, 0, 0); return d.getTime(); })();
  const at = s => { const d = new Date(start0); d.setDate(d.getDate() + dayOff[s[1]]); const [h, m] = (p[s[0]] || s[2]).split(':'); d.setHours(+h, +m, 0, 0); return d; };
  r.innerHTML = `<div class="admrow"><label>${AD('Strecke', 'Track')}<select id="scT">${TRACKS.map(t => `<option value="${t.id}"${t === def ? ' selected' : ''}>${t.country}</option>`).join('')}</select></label><label>${AD('Freitag (Wochenendstart)', 'Friday (weekend start)')}<input type="date" id="scD" value="${new Date(start0).toISOString().slice(0, 10)}"></label><span class="pill on">${sp ? AD('Sprint-Wochenende', 'Sprint weekend') : AD('Normales Wochenende', 'Standard weekend')}</span></div>
   <div class="tblwrap"><table class="tbl"><thead><tr><th>${AD('Session', 'Session')}</th><th>${AD('Tag', 'Day')}</th><th>${AD('Beginn (eigene Zeit editierbar)', 'Start (editable)')}</th><th>${AD('Dauer', 'Length')}</th><th>${AD('Countdown', 'Countdown')}</th><th></th></tr></thead><tbody>${ses.map(s => `<tr><td>${AD(...SESS_NAME[s[0]])}</td><td>${at(s).toLocaleDateString(langInfo().loc, { weekday: 'short', day: '2-digit', month: '2-digit' })}</td><td><input type="time" class="scTm" data-k="${s[0]}" value="${p[s[0]] || s[2]}"></td><td>${s[3]} min</td><td class="scCd" data-k="${s[0]}">–</td><td><button class="pill sm" data-go="${s[0]}" type="button">▶</button></td></tr>`).join('')}</tbody></table></div>
   <p class="mute small">${AD('Du planst dein Wochenende selbst: Datum und Uhrzeiten sind frei einstellbar und werden gespeichert. Der Countdown läuft bis zur nächsten Session. ▶ startet die Session im Spiel. Die Standardzeiten sind übliche Ortszeiten, keine echten Termine.', 'Plan the weekend yourself: date and times are editable and saved. The countdown runs to the next session. ▶ starts the session in the game. Default times are typical local times, not real dates.')}</p>`;
  const save = () => { const o = { start: new Date($('#scD').value + 'T00:00').getTime() || start0 }; r.querySelectorAll('.scTm').forEach(i => { o[i.dataset.k] = i.value; }); plan[def.id] = o; jset('sched.plan', plan); };
  $('#scT').onchange = e => { wSel = e.target.value; WEXT.sched(r); }; $('#scD').onchange = () => { save(); WEXT.sched(r); }; r.querySelectorAll('.scTm').forEach(i => i.onchange = () => { save(); WEXT.sched(r); });
  const tick = () => { if (!$('.scCd')) { clearInterval(schedTimer); return; } const now = Date.now(); let nxt = true; r.querySelectorAll('.scCd').forEach(td => { const s = ses.find(x => x[0] === td.dataset.k), t = at(s).getTime(), d = t - now; if (d <= 0) { td.textContent = AD('vorbei', 'done'); return; } const dd = Math.floor(d / 864e5), hh = Math.floor(d % 864e5 / 36e5), mm = Math.floor(d % 36e5 / 6e4), ss = Math.floor(d % 6e4 / 1e3); td.textContent = (dd ? dd + 'd ' : '') + [hh, mm, ss].map(x => String(x).padStart(2, '0')).join(':'); td.style.color = nxt ? 'var(--flag)' : ''; nxt = false; }); };
  clearInterval(schedTimer); tick(); schedTimer = setInterval(tick, 1000);
  const idx = TRACKS.indexOf(def);
  r.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { const k = b.dataset.go; if (k === 'q' || k === 'sq') qsStart(idx, null, 'qpro'); else if (k === 'race' || k === 'sprint') startSession({ type: 'race', trackIdx: idx, laps: 5, weather: state.weather, sprint: k === 'sprint' }); else launchFree(def.id); });
};
// ---- Schwierigkeitsprofile --------------------------------------------------------------------------------------------
const DIFF_PRESETS = {
  beginner: { aiAgg: 0, aiPace: 85, dmg: 0, fw: 0, tdmg: 0, pen: 0, lim: 0, sc: 1, vsc: 1, wear: 0, fuel: 0 },
  normal: { aiAgg: 2, aiPace: 100, dmg: 1, fw: 1, tdmg: 1, pen: 1, lim: 1, sc: 2, vsc: 1, wear: 1, fuel: 1 },
  advanced: { aiAgg: 3, aiPace: 105, dmg: 2, fw: 1, tdmg: 1, pen: 2, lim: 1, sc: 2, vsc: 1, wear: 2, fuel: 2 },
  expert: { aiAgg: 4, aiPace: 110, dmg: 2, fw: 1, tdmg: 1, pen: 2, lim: 2, sc: 2, vsc: 1, wear: 2, fuel: 2 },
  real: { aiAgg: 3, aiPace: 100, dmg: 2, fw: 1, tdmg: 1, pen: 2, lim: 2, sc: 2, vsc: 1, wear: 2, fuel: 2 },
};
const DIFF_STATE = { beginner: 0, normal: 2, advanced: 3, expert: 4, real: 3 };
const DIFF_NAME = { beginner: ['Anfänger', 'Beginner'], normal: ['Normal', 'Normal'], advanced: ['Fortgeschritten', 'Advanced'], expert: ['Experte', 'Expert'], real: ['Realistisch', 'Realistic'], custom: ['Individuell', 'Custom'] };
const OPT_LBL = { aiAgg: ['KI-Aggressivität (0–4)', 'AI aggression (0–4)', 0, 4], aiPace: ['KI-Tempo %', 'AI pace %', 60, 130], dmg: ['Fahrzeugschaden (0 aus – 2 realistisch)', 'Damage (0 off – 2 real)', 0, 2], fw: ['Frontflügelschaden (0/1)', 'Front-wing damage (0/1)', 0, 1], tdmg: ['Reifenschäden (0/1)', 'Tyre damage (0/1)', 0, 1], pen: ['Zeitstrafen (0–2)', 'Penalties (0–2)', 0, 2], lim: ['Streckenbegrenzung (0–2)', 'Track limits (0–2)', 0, 2], sc: ['Safety Car (0–2)', 'Safety car (0–2)', 0, 2], vsc: ['Virtuelles SC (0/1)', 'Virtual SC (0/1)', 0, 1], wear: ['Reifenverschleiß (0–2)', 'Tyre wear (0–2)', 0, 2], fuel: ['Benzinverbrauch (0–2)', 'Fuel use (0–2)', 0, 2] };
WEXT.profiles = r => {
  const cur = jget('diffprof', 'normal'), custom = jget('diffcustom', null);
  r.innerHTML = `<div class="shoptabs">${Object.keys(DIFF_NAME).filter(k => k !== 'custom' || custom).map(k => `<button class="pill${cur === k ? ' on' : ''}" data-p="${k}" type="button">${AD(...DIFF_NAME[k])}</button>`).join('')}</div><div class="admrow2">${Object.keys(OPT_LBL).map(k => `<label>${AD(OPT_LBL[k][0], OPT_LBL[k][1])}<input type="number" data-o="${k}" min="${OPT_LBL[k][2]}" max="${OPT_LBL[k][3]}" value="${OPT[k]}"></label>`).join('')}<label>${AD('Gegner-Stärke (Rennstart)', 'Opponent level')}<input type="number" id="dfD" min="0" max="4" value="${state.diff}"></label></div>
   <div class="btns"><button class="btn pri" id="dfSave" type="button">${AD('Als individuelles Profil speichern', 'Save as custom profile')}</button></div><p class="mute small">${AD('Ein Profil setzt alle Einstellungen auf einmal. Danach kannst du jeden Wert einzeln ändern und als „Individuell“ speichern.', 'A profile sets all options at once. Afterwards edit any value and save it as "Custom".')}</p>`;
  r.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const k = b.dataset.p; Object.assign(OPT, k === 'custom' ? custom : DIFF_PRESETS[k]); if (k !== 'custom') state.diff = DIFF_STATE[k]; else state.diff = custom.diff != null ? custom.diff : state.diff; saveOpts(); jset('diffprof', k); WEXT.profiles(r); toastShop(AD('Profil aktiv: ', 'Profile active: ') + AD(...DIFF_NAME[k])); });
  r.querySelectorAll('[data-o]').forEach(i => i.onchange = () => { const k = i.dataset.o; OPT[k] = clamp(Math.round(+i.value || 0), OPT_LBL[k][2], OPT_LBL[k][3]); saveOpts(); });
  $('#dfD').onchange = e => { state.diff = clamp(+e.target.value | 0, 0, 4); };
  $('#dfSave').onclick = () => { const o = {}; Object.keys(OPT_LBL).forEach(k => { o[k] = OPT[k]; }); o.diff = state.diff; jset('diffcustom', o); jset('diffprof', 'custom'); WEXT.profiles(r); toastShop(AD('Gespeichert', 'Saved')); };
};
// ---- Eigene Meisterschaftsregeln ----------------------------------------------------------------------------------------
const RULES_DEF = () => ({ pts: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], spts: [8, 7, 6, 5, 4, 3, 2, 1], season: 6, qkeep: [16, 10, 10], qlen: [300, 240, 180] });
const rulesGet = () => Object.assign(RULES_DEF(), jget('rules', {}));
function rulesApply() { const R = rulesGet(); POINTS.length = 0; R.pts.forEach(v => POINTS.push(v)); SPRINT_POINTS.length = 0; R.spts.forEach(v => SPRINT_POINTS.push(v)); state.season = R.season; R.qkeep.forEach((v, i) => { QS_KEEP[i] = v; }); R.qlen.forEach((v, i) => { QS_LEN[i] = v; }); }
WEXT.rules2 = r => {
  const R = rulesGet(), pre = jget('rules.presets', {});
  const list = (a, k, n) => a.map((v, i) => `<input type="number" class="rl" data-k="${k}" data-i="${i}" min="0" max="99" value="${v}" style="width:56px" title="P${i + 1}">`).join('');
  r.innerHTML = `<h4>${AD('Punkte Rennen (P1…P10)', 'Race points (P1…P10)')}</h4><div class="admrow">${list(R.pts, 'pts')}</div><h4>${AD('Punkte Sprint (P1…P8)', 'Sprint points (P1…P8)')}</h4><div class="admrow">${list(R.spts, 'spts')}</div>
   <div class="admrow2"><label>${AD('Anzahl der Rennen pro Saison (1–24)', 'Races per season (1–24)')}<input type="number" id="rlS" min="1" max="24" value="${R.season}"></label><label>${AD('Qualifying: Fahrer weiter Q1 / Q2 / Q3', 'Qualifying: drivers through Q1 / Q2 / Q3')}<span>${R.qkeep.map((v, i) => `<input type="number" class="rl" data-k="qkeep" data-i="${i}" min="2" max="22" value="${v}" style="width:56px">`).join('')}</span></label><label>${AD('Qualifying-Dauer Q1 / Q2 / Q3 (Sekunden)', 'Qualifying length Q1 / Q2 / Q3 (s)')}<span>${R.qlen.map((v, i) => `<input type="number" class="rl" data-k="qlen" data-i="${i}" min="60" max="900" value="${v}" style="width:68px">`).join('')}</span></label></div>
   <div class="btns"><button class="btn pri" id="rlSave" type="button">${AD('Übernehmen & speichern', 'Apply & save')}</button><button class="btn" id="rlDef" type="button">${AD('Standard', 'Default')}</button></div>
   <h4>${AD('Presets', 'Presets')}</h4><div class="admrow"><input id="rlName" placeholder="${AD('Preset-Name', 'Preset name')}"><button class="btn" id="rlPre" type="button">${AD('Als Preset speichern', 'Save preset')}</button></div><div class="admrow">${Object.keys(pre).map(k => `<button class="pill" data-pre="${k}" type="button">${k}</button><button class="pill sm" data-del="${k}" type="button">✕</button>`).join('') || `<span class="mute">${AD('Keine Presets', 'No presets')}</span>`}</div>
   <p class="mute small">${AD('Die Regeln gelten sofort für Punkte, Qualifying und neue Karrieren. Die Anzahl der Rennen steht im Karriere-Setup ebenfalls zur Wahl.', 'Rules apply at once to points, qualifying and new careers. Race count is also selectable in career setup.')}</p>`;
  const read = () => { const o = RULES_DEF(); r.querySelectorAll('.rl').forEach(i => { o[i.dataset.k][+i.dataset.i] = clamp(Math.round(+i.value || 0), 0, 900); }); o.season = clamp(Math.round(+$('#rlS').value || 6), 1, 24); return o; };
  $('#rlSave').onclick = () => { jset('rules', read()); rulesApply(); toastShop(AD('Regeln aktiv', 'Rules active')); };
  $('#rlDef').onclick = () => { jset('rules', RULES_DEF()); rulesApply(); WEXT.rules2(r); };
  $('#rlPre').onclick = () => { const n = $('#rlName').value.trim(); if (!n) return; pre[n] = read(); jset('rules.presets', pre); WEXT.rules2(r); };
  r.querySelectorAll('[data-pre]').forEach(b => b.onclick = () => { jset('rules', pre[b.dataset.pre]); rulesApply(); WEXT.rules2(r); });
  r.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { delete pre[b.dataset.del]; jset('rules.presets', pre); WEXT.rules2(r); });
};
// ---- Spielstand-Manager -----------------------------------------------------------------------------------------------
const SAVE_SKIP = ['gp.slots', 'gp.life', 'gp.autobak'];
function slotSnap() { const d = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('gp.') && !SAVE_SKIP.includes(k)) d[k] = localStorage.getItem(k); } return d; }
function slotApply(d) { const del = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('gp.') && !SAVE_SKIP.includes(k)) del.push(k); } del.forEach(k => localStorage.removeItem(k)); for (const k in d) localStorage.setItem(k, d[k]); }
function slotAuto() { const l = jget('autobak', []), now = Date.now(); if (l[0] && now - l[0].t < 120000) return; l.unshift({ t: now, name: 'Auto', data: slotSnap() }); l.length = Math.min(l.length, 3); try { jset('autobak', l); } catch (e) { l.length = 1; try { jset('autobak', l); } catch (e2) { /* Speicher voll */ } } }
const slotDesc = d => { let e = {}, c = null; try { e = JSON.parse(d['gp.eco'] || '{}'); c = JSON.parse(d['gp.career'] || 'null'); } catch (x) { /* */ } return fmtCoins(e.bal || 0) + (c ? ' · ' + AD('Saison ', 'Season ') + (c.seasonNo || 1) + ' R' + c.round : ''); };
WEXT.saves = r => {
  const sl = jget('slots', []), au = jget('autobak', []);
  r.innerHTML = `<div class="admrow"><input id="svName" placeholder="${AD('Name des Spielstands', 'Slot name')}" maxlength="30"><button class="btn pri" id="svNew" type="button">💾 ${AD('Neuen Spielstand sichern', 'Save new slot')}</button></div>
   <h4>${AD('Spielstände', 'Slots')}</h4><div class="tblwrap"><table class="tbl"><tbody>${sl.map((s, i) => `<tr><td><b>${s.name}</b></td><td>${new Date(s.t).toLocaleString(langInfo().loc)}</td><td>${slotDesc(s.data)}</td><td><button class="pill sm" data-ld="${i}" type="button">${AD('Laden', 'Load')}</button> <button class="pill sm" data-ov="${i}" type="button">${AD('Überschreiben', 'Overwrite')}</button> <button class="pill sm" data-rn="${i}" type="button">${AD('Umbenennen', 'Rename')}</button> <button class="pill sm" data-dl="${i}" type="button">✕</button></td></tr>`).join('') || `<tr><td class="mute">${AD('Noch keine Spielstände', 'No slots yet')}</td></tr>`}</tbody></table></div>
   <h4>${AD('Automatische Sicherungen (nach Rennen, max. 3)', 'Automatic backups (after races, max 3)')}</h4><div class="tblwrap"><table class="tbl"><tbody>${au.map((s, i) => `<tr><td>${new Date(s.t).toLocaleString(langInfo().loc)}</td><td>${slotDesc(s.data)}</td><td><button class="pill sm" data-al="${i}" type="button">${AD('Laden', 'Load')}</button></td></tr>`).join('') || `<tr><td class="mute">–</td></tr>`}</tbody></table></div>
   <p class="mute small">${AD('Ein Spielstand enthält Konto, Karriere, Einstellungen, Rennberichte und Designs. Die Gesamtstatistik und die Spielstandliste selbst bleiben beim Laden erhalten. Laden ersetzt den aktuellen Stand und lädt die Seite neu.', 'A slot holds account, career, settings, reports and designs. Lifetime stats and the slot list itself are kept when loading. Loading replaces the current state and reloads the page.')}</p>`;
  const put = l => { try { jset('slots', l); return true; } catch (e) { return false; } };
  $('#svNew').onclick = () => { sl.push({ id: Date.now(), name: $('#svName').value.trim() || AD('Spielstand ', 'Slot ') + (sl.length + 1), t: Date.now(), data: slotSnap() }); if (!put(sl)) { sl.pop(); toastShop(AD('Speicher voll', 'Storage full'), true); } else { lifeAdd({ slotsUsed: 1 }); WEXT.saves(r); } };
  const load = s => admConfirmGeneric(AD('Spielstand laden? Der aktuelle Stand wird ersetzt (eine Auto-Sicherung wird vorher angelegt).', 'Load slot? The current state is replaced (an auto backup is made first).'), () => { const l = jget('autobak', []); l.unshift({ t: Date.now(), name: 'Vor Laden', data: slotSnap() }); l.length = Math.min(l.length, 3); try { jset('autobak', l); } catch (e) { /* */ } slotApply(s.data); location.reload(); });
  r.querySelectorAll('[data-ld]').forEach(b => b.onclick = () => load(sl[+b.dataset.ld])); r.querySelectorAll('[data-al]').forEach(b => b.onclick = () => load(au[+b.dataset.al]));
  r.querySelectorAll('[data-ov]').forEach(b => b.onclick = () => admConfirmGeneric(AD('Diesen Spielstand mit dem aktuellen Stand überschreiben?', 'Overwrite this slot with the current state?'), () => { const s = sl[+b.dataset.ov]; s.data = slotSnap(); s.t = Date.now(); put(sl); WEXT.saves(r); }));
  r.querySelectorAll('[data-rn]').forEach(b => b.onclick = () => { const s = sl[+b.dataset.rn], n = prompt(AD('Neuer Name', 'New name'), s.name); if (n && n.trim()) { s.name = n.trim().slice(0, 30); put(sl); WEXT.saves(r); } });
  r.querySelectorAll('[data-dl]').forEach(b => b.onclick = () => admConfirmGeneric(AD('Spielstand löschen?', 'Delete slot?'), () => { sl.splice(+b.dataset.dl, 1); put(sl); WEXT.saves(r); }));
};
function admConfirmGeneric(txt, fn) { const o = el('div', 'ov'); o.style.zIndex = 500; o.innerHTML = `<div class="gatebox"><p>${txt}</p><div class="btns"><button class="btn pri" id="gcY" type="button">${AD('Ja', 'Yes')}</button><button class="btn" id="gcN" type="button">${AD('Abbrechen', 'Cancel')}</button></div></div>`; document.body.appendChild(o); o.querySelector('#gcY').onclick = () => { o.remove(); fn(); }; o.querySelector('#gcN').onclick = () => o.remove(); }
// ---- Fahrerwechselmarkt -----------------------------------------------------------------------------------------------
const MKT_KEYS = ['first', 'last', 'tla', 'num', 'nat', 'skill'];
function mktApplyAll() { const o = jget('mkt.drv', {}); TEAMS.forEach(t => t.drivers.forEach(d => { if (o[d.id]) Object.assign(d, o[d.id]); })); }
function mktSwapSeat(a, b) { // a, b: {t,d,ti,di}
  const A = {}, B = {}; MKT_KEYS.forEach(k => { A[k] = a.d[k]; B[k] = b.d[k]; });
  [[a, B], [b, A]].forEach(([s, v]) => { Object.assign(s.d, v); const k = s.ti + ':' + s.di; if (DRV_ORIG[k]) Object.assign(DRV_ORIG[k], { first: v.first, last: v.last, tla: v.tla, num: v.num }); });
  const o = jget('mkt.drv', {}); o[a.d.id] = B; o[b.d.id] = A; jset('mkt.drv', o);
}
function mktRun(n) {
  const pl = career ? career.team : state.teamIdx, pool = seatsList().filter(s => s.ti !== pl), log = jget('mkt.log', []), done = [];
  const season = career ? career.seasonNo || 1 : 0;
  for (let i = 0; i < (n || 3) && pool.length > 3; i++) {
    const a = pool.splice(Math.floor(Math.random() * pool.length), 1)[0], cand = pool.filter(s => s.ti !== a.ti && Math.abs(s.t.pace - a.t.pace) < 0.2); if (!cand.length) continue;
    const b = cand[Math.floor(Math.random() * cand.length)]; pool.splice(pool.indexOf(b), 1);
    const A = a.d.first + ' ' + a.d.last, B = b.d.first + ' ' + b.d.last, ta = a.t.short, tb = b.t.short;
    mktSwapSeat(a, b); done.push({ t: Date.now(), season, a: A, b: B, from: ta, to: tb });
  }
  done.reverse().forEach(x => log.unshift(x)); log.length = Math.min(log.length, 60); jset('mkt.log', log); return done;
}
function mktNews() { return jget('mkt.log', []).slice(0, 4).map(x => [x.t, 'team', AD(`Fahrerwechsel: ${x.a} (${x.from} → ${x.to}) und ${x.b} (${x.to} → ${x.from}) tauschen die Teams`, `Driver move: ${x.a} (${x.from} → ${x.to}) and ${x.b} (${x.to} → ${x.from}) swap teams`)]); }
WEXT.market = r => {
  const log = jget('mkt.log', []);
  r.innerHTML = `<div class="btns"><button class="btn pri" id="mkRun" type="button">🔄 ${AD('Transferfenster öffnen', 'Open transfer window')}</button></div><p class="mute small">${AD('Zum Saisonwechsel tauschen KI-Teams automatisch Fahrer (dein Team bleibt unberührt). Dabei wandern Fahrerwerte, Nummer und Nationalität mit dem Fahrer. Du kannst das Fenster auch selbst öffnen. Vertragsangebote für dich selbst kommen weiterhin in der Karriere.', 'At each season change AI teams swap drivers automatically (your team is untouched). Skill, number and nationality move with the driver. You can open the window yourself too. Offers for you still come in career mode.')}</p>
   <div class="wcols"><div><h4>${AD('Aktuelle Aufstellungen', 'Current line-ups')}</h4><div class="tblwrap"><table class="tbl"><tbody>${TEAMS.map(t => `<tr style="--tc:${t.ui}"><td class="tc"><i></i></td><td>${t.short}</td><td>${t.drivers.map(d => flagOf(d.nat) + ' #' + d.num + ' ' + d.last).join(' · ')}</td></tr>`).join('')}</tbody></table></div></div>
   <div><h4>${AD('Transferverlauf', 'Transfer history')}</h4>${log.map(x => `<div class="msg team"><i>🔄</i><div><small>${new Date(x.t).toLocaleDateString(langInfo().loc)}${x.season ? ' · ' + AD('Saison ', 'Season ') + x.season : ''}</small><p>${x.a}: ${x.from} → ${x.to}<br>${x.b}: ${x.to} → ${x.from}</p></div></div>`).join('') || `<p class="mute">${AD('Noch keine Wechsel.', 'No moves yet.')}</p>`}</div></div>`;
  $('#mkRun').onclick = () => { const d = mktRun(3); toastShop(AD(d.length + ' Wechsel', d.length + ' moves')); WEXT.market(r); };
};
