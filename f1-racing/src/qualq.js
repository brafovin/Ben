// ---- Qualifying in drei Abschnitten (Q1 / Q2 / Q3) ---------------------------------------------------
// Q1: 22 Fahrer, die 6 langsamsten scheiden aus · Q2: 16 Fahrer, 6 scheiden aus · Q3: 10 Fahrer um die Pole.
// Der Spieler fährt allein auf der Strecke gegen die Uhr; die KI-Zeiten entstehen live nach einem
// Zeitplan (zwei Versuche je Fahrer) und bauen sich im Verlauf der Session auf (Streckenentwicklung).
const QS_LEN = [300, 240, 180];            // Sekunden pro Abschnitt
const QS_KEEP = [16, 10, 10];              // Fahrer, die im nächsten Abschnitt weiterfahren
const QS_EVO = [1, 0.9975, 0.995];         // Strecke wird schneller
let QS = null;
const qsIsLive = () => !!(QS && session && session.opts && session.opts.qs);
const qsFieldAll = () => TEAMS.flatMap(t => t.drivers.map(d => d.id));
const qsMe = () => state.teamIdx * 2 + state.drvIdx;

function qsStart(ti, gp, mode) {
  QS = { ti, gp: gp || null, mode: mode || 'qpro', stage: 0, base: computeAIQuali(), res: [{}, {}, {}], order: [[], [], []], field: qsFieldAll(), sched: {}, out: [[], [], []], me: qsMe(), done: false };
  qsBegin(1);
}
function qsPlan(stage) {
  const len = QS_LEN[stage - 1], evo = QS_EVO[stage - 1], sched = {};
  const ref = Object.values(QS.base).filter(v => v < 900); const avg = ref.length ? ref.reduce((a, b) => a + b, 0) / ref.length : 90;
  for (const id of QS.field) {
    if (id === QS.me) continue;
    const b = (QS.base[id] < 900 ? QS.base[id] : avg * 1.03) * evo;
    const lost = Math.random() < 0.07;                                   // Fehler / Verkehr: ein Versuch verloren
    sched[id] = [
      { at: len * (0.2 + Math.random() * 0.35), t: b * (1.004 + Math.random() * 0.011), bad: lost && Math.random() < 0.5 },
      { at: len * (0.62 + Math.random() * 0.32), t: b * (0.9995 + Math.random() * 0.0065), bad: lost },
    ];
  }
  QS.sched = sched;
}
function qsBegin(stage) {
  QS.stage = stage;
  if (stage > 1) QS.field = QS.order[stage - 2].slice(0, QS_KEEP[stage - 2]);
  qsPlan(stage); QS.over = false; QS.lapsAtExpiry = -1;
  if (QS.field.includes(QS.me)) startSession({ type: 'quali', trackIdx: QS.ti, laps: 99, qs: true, mode: QS.mode, gp: QS.gp });
  else qsFinishStage(null);
}
function qsAiBest(id, t) {
  const s = QS.sched[id]; if (!s) return null; let b = null;
  for (const a of s) if (!a.bad && a.at <= t && (b == null || a.t < b)) b = a.t;
  return b;
}
function qsTable(t) {
  const rows = QS.field.map(id => ({ id, t: id === QS.me ? (player && player.bestLap ? player.bestLap : null) : qsAiBest(id, t) }));
  rows.sort((a, b) => (a.t == null ? 1e9 : a.t) - (b.t == null ? 1e9 : b.t) || a.id - b.id);
  return rows;
}
// Laufende Session: Zeitablauf und Beenden
function qsTick() {
  if (!qsIsLive() || flow !== 'run' || !player) return;
  const len = QS_LEN[QS.stage - 1];
  if (!QS.over && raceT >= len) {
    QS.over = true; QS.lapsAtExpiry = player.lapTimes.length;
    toast(tr('qs_time_up'), 'warn', tr('qs_finish_lap')); radioSay('r_qs_end', {}, 2);
  }
  if (QS.over && !player.finished) {
    const lapFresh = raceT - player.lapStart < 4 && player.maxLap < 1;    // noch nicht auf fliegender Runde
    if (player.lapTimes.length > QS.lapsAtExpiry || lapFresh || raceT > len + 150) { player.finished = true; player.finishT = raceT; }
  }
}
// Live-Anzeige
let qsHudT = 0;
function qsHud() {
  let e = document.getElementById('qsHud');
  if (!qsIsLive() || scr !== 'race') { if (e) e.hidden = true; return; }
  if (!e) { e = document.createElement('div'); e.id = 'qsHud'; e.className = 'hud'; document.getElementById('race').appendChild(e); }
  const now = performance.now(); if (now - qsHudT < 250 && !e.hidden) return; qsHudT = now;
  e.hidden = false;
  const len = QS_LEN[QS.stage - 1], rem = Math.max(0, len - raceT), mm = Math.floor(rem / 60), ss = Math.floor(rem % 60);
  const rows = qsTable(raceT), keep = QS_KEEP[QS.stage - 1], lead = rows[0] && rows[0].t;
  const myPos = rows.findIndex(r => r.id === QS.me);
  let h = `<div class="qh"><b>Q${QS.stage}</b><span class="qt${rem < 30 ? ' lo' : ''}">${QS.over ? tr('qs_flag') : mm + ':' + (ss < 10 ? '0' : '') + ss}</span></div>`;
  const show = rows.map((r, i) => ({ r, i })).filter(({ i }) => i < 8 || Math.abs(i - myPos) < 2);
  let prev = -1;
  for (const { r, i } of show) {
    if (prev >= 0 && i > prev + 1) h += '<div class="qd">⋯</div>';
    prev = i;
    const { t: tm, d } = driverInfo(r.id);
    const cut = QS.stage < 3 && i === keep ? ' cut' : '';
    h += `<div class="qr${r.id === QS.me ? ' me' : ''}${cut}" style="--tc:${tm.ui}"><span>${i + 1}</span><i></i><span>${d.tla}</span><span class="tt">${r.t == null ? '–' : (i === 0 ? fmtLap(r.t) : '+' + (r.t - lead).toFixed(3))}</span></div>`;
  }
  if (QS.stage < 3) h += `<div class="qk">${tr('qs_keep', { n: keep })}</div>`;
  e.innerHTML = h;
}
// Abschnitt beendet: Ergebnisse
function qsFinishStage(me) {
  const len = QS_LEN[QS.stage - 1];
  const rows = QS.field.map(id => ({ id, t: id === QS.me ? (player && QS.field.includes(QS.me) && player.bestLap ? player.bestLap : null) : qsAiBest(id, len + 1) }));
  rows.sort((a, b) => (a.t == null ? 1e9 : a.t) - (b.t == null ? 1e9 : b.t) || a.id - b.id);
  QS.order[QS.stage - 1] = rows.map(r => r.id);
  rows.forEach(r => { QS.res[QS.stage - 1][r.id] = r.t; });
  const keep = QS.stage < 3 ? QS_KEEP[QS.stage - 1] : rows.length;
  QS.out[QS.stage - 1] = rows.slice(keep).map(r => r.id);
  QS.rows = rows; QS.keep = keep;
  if (QS.stage === 3 || !QS.order[QS.stage - 1].slice(0, keep).includes(QS.me)) { if (QS.field.includes(QS.me)) qsStageScreen(); else qsStageScreen(); }
  else qsStageScreen();
}
function qsGridOrder() {
  const g = [];
  g.push(...QS.order[2]);                                        // Q3: Plätze 1-10
  g.push(...QS.out[1]);                                          // Q2-Ausgeschiedene: 11-16
  g.push(...QS.out[0]);                                          // Q1-Ausgeschiedene: 17-22
  return g;
}
function qsSimRest() {
  while (QS.stage < 3) { QS.stage++; QS.field = QS.order[QS.stage - 2].slice(0, QS_KEEP[QS.stage - 2]); qsPlan(QS.stage); const len = QS_LEN[QS.stage - 1];
    const rows = QS.field.map(id => ({ id, t: id === QS.me ? null : qsAiBest(id, len + 1) })); rows.sort((a, b) => (a.t == null ? 1e9 : a.t) - (b.t == null ? 1e9 : b.t));
    QS.order[QS.stage - 1] = rows.map(r => r.id); rows.forEach(r => { QS.res[QS.stage - 1][r.id] = r.t; }); QS.out[QS.stage - 1] = rows.slice(QS.stage < 3 ? QS_KEEP[QS.stage - 1] : rows.length).map(r => r.id); }
}
function qsRow(i, r, lead, cutAfter, hl) {
  const { t, d } = driverInfo(r.id);
  return `<tr class="${r.id === QS.me ? 'me' : ''}${hl ? ' qout' : ''}" style="--tc:${t.ui}"><td class="tc"><i></i></td><td>${i + 1}</td><td>#${d.num}</td><td>${d.first} ${d.last}</td><td>${t.short}</td><td>${r.t == null ? '–' : fmtLap(r.t)}</td><td>${i === 0 || r.t == null ? '' : '+' + (r.t - lead).toFixed(3)}</td></tr>`;
}
function qsStageScreen() {
  const st = QS.stage, rows = QS.rows, lead = rows[0].t, keep = QS.keep, meIdx = rows.findIndex(r => r.id === QS.me);
  const meOut = QS.field.includes(QS.me) ? meIdx >= keep && st < 3 : true;
  if (player && QS.field.includes(QS.me) && player.bestLap) sessionRecord(player);
  const r = $('#results'); r.style.setProperty('--team', player.color === '#0b0c10' ? '#8a93a6' : player.color);
  const body = rows.map((x, i) => (st < 3 && i === keep ? `<tr class="qcut"><td colspan="7">${tr('qs_cutline')}</td></tr>` : '') + qsRow(i, x, lead, keep, st < 3 && i >= keep)).join('');
  const title = !QS.field.includes(QS.me) ? tr('qs_you_out_sim') : st === 3 ? (meIdx === 0 ? tr('q_pole') : tr('q_pos', { p: meIdx + 1 })) : meIdx < keep ? tr('qs_through', { s: st + 1, p: meIdx + 1 }) : tr('qs_out', { s: st, p: meIdx + 1 });
  r.innerHTML = `<div class="res"><h1>${title}</h1><p class="sub">Q${st} · ${trk.def.country} · ${trk.def.circuit} · ${tr('q_best')} ${QS.field.includes(QS.me) && player.bestLap ? fmtLap(player.bestLap) : '–'}</p>
    <div class="tblwrap"><table class="tbl"><thead><tr><th></th><th>${tr('res_pos')}</th><th>${tr('res_nr')}</th><th>${tr('res_driver')}</th><th>${tr('res_team')}</th><th>${tr('res_best')}</th><th>${tr('res_gap')}</th></tr></thead><tbody>${body}</tbody></table></div>
    <div class="btns">${st < 3 ? (!meOut ? `<button class="btn pri" id="qsNext" type="button">${tr('qs_next', { s: st + 1 })}</button>` : `<button class="btn pri" id="qsSkip" type="button">${tr('qs_skip')}</button>`) : `<button class="btn pri" id="qsGrid" type="button">${tr('qs_grid')}</button>`}<button class="btn" id="rMenu" type="button">${tr('btn_menu')}</button></div></div>`;
  showScreen('results'); r.scrollTop = 0; Aud.mood(meOut ? 'menu' : 'podium');
  const nx = $('#qsNext'); if (nx) nx.onclick = () => qsBegin(st + 1);
  const sk = $('#qsSkip'); if (sk) sk.onclick = () => { qsSimRest(); qsFinalScreen(); };
  const gd = $('#qsGrid'); if (gd) gd.onclick = qsFinalScreen;
  $('#rMenu').onclick = () => { QS = null; renderMain(); };
}
function qsFinalScreen() {
  const grid = qsGridOrder(), me = QS.me, pos = grid.indexOf(me) + 1, pole = QS.res[2][grid[0]];
  const cell = (id, k) => { const v = QS.res[k][id]; return v == null || v === undefined ? '–' : fmtLap(v); };
  const body = grid.map((id, i) => { const { t, d } = driverInfo(id);
    return `<tr class="${id === me ? 'me' : ''}" style="--tc:${t.ui}"><td class="tc"><i></i></td><td>${i + 1}</td><td>#${d.num}</td><td>${d.first} ${d.last}</td><td>${t.short}</td><td>${QS.res[0][id] !== undefined ? cell(id, 0) : '–'}</td><td>${QS.res[1][id] !== undefined ? cell(id, 1) : '–'}</td><td>${QS.res[2][id] !== undefined ? cell(id, 2) : '–'}</td></tr>`; }).join('');
  const r = $('#results'); r.style.setProperty('--team', player.color === '#0b0c10' ? '#8a93a6' : player.color);
  r.innerHTML = `<div class="res"><h1>${pos === 1 ? tr('q_pole') : tr('q_pos', { p: pos })}</h1><p class="sub">${tr('qs_grid_t')} · ${trk.def.country} · ${trk.def.circuit}</p>
    <div class="tblwrap"><table class="tbl"><thead><tr><th></th><th>${tr('res_pos')}</th><th>${tr('res_nr')}</th><th>${tr('res_driver')}</th><th>${tr('res_team')}</th><th>Q1</th><th>Q2</th><th>Q3</th></tr></thead><tbody>${body}</tbody></table></div>
    <div class="btns"><button class="btn pri" id="qsRace" type="button">${tr('q_to_race')}</button><button class="btn" id="qsAgain" type="button">${tr('q_again')}</button><button class="btn" id="rMenu" type="button">${tr('btn_menu')}</button></div></div>`;
  showScreen('results'); r.scrollTop = 0; Aud.mood(pos <= 3 ? 'podium' : 'menu');
  const tIdx = QS.ti, tdef = TRACKS[tIdx], laps = lapsFor(state.len, tdef), gpo = QS.gp ? { stage: 'race' } : null, md = QS.mode;
  QS.done = true; QS.gridIds = grid;
  $('#qsRace').onclick = () => startSession({ type: 'race', trackIdx: tIdx, laps, grid, gp: gpo, mode: md });
  $('#qsAgain').onclick = () => qsStart(tIdx, QS.gp, md);
  $('#rMenu').onclick = () => { QS = null; renderMain(); };
}
