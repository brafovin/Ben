// ---- Update 4.0: weitere Spielmodi (Endurance, Legenden-Szenarien, Sprint-/Regenmeisterschaft, Saison-Herausforderungen) ----
(function () { MODE_LIST.splice(MODE_LIST.indexOf('tut'), 0, 'endurance', 'legends', 'sprintchamp', 'rainchamp', 'challenge'); })();
Object.assign(MODE_ICON, { endurance: '⏳', legends: '🎖', sprintchamp: '💨', rainchamp: '🌦', challenge: '🎯' });
SEASON_MODES.push('sprintchamp', 'rainchamp');

// Frei erfundene Szenarien (keine echten historischen Rennen). Ziel: Platz <= goal.
const LEGENDS = [
  { id: 'lg1', track: 'spa', laps: 5, wx: 'rain', goal: 3, bonus: 150000 },
  { id: 'lg2', track: 'monaco', laps: 6, wx: 'dry', goal: 1, bonus: 300000 },
  { id: 'lg3', track: 'monza', laps: 5, wx: 'dry', goal: 5, bonus: 120000 },
  { id: 'lg4', track: 'singapore', laps: 5, wx: 'dynamic', goal: 3, bonus: 180000 },
  { id: 'lg5', track: 'suzuka', laps: 6, wx: 'dynamic', goal: 1, bonus: 350000 },
  { id: 'lg6', track: 'interlagos', laps: 5, wx: 'rain', goal: 2, bonus: 250000 },
];
const legDone = () => { try { return JSON.parse(store.get('legends', '{}')) || {}; } catch (e) { return {}; } };
function openLegends() {
  showScreen('hub'); const r = $('#hub'), done = legDone();
  r.innerHTML = `<div class="hubwrap"><header class="ecohd"><div class="brand">Grand<i>·</i>Prix</div><p>${tr('mode_legends')}</p><button class="btn" id="lgBack" type="button">${tr('btn_back')}</button></header><p class="mute">${tr('lg_intro')}</p>
    <div class="shopgrid shop-in">${LEGENDS.map((l, i) => { const t = TRACKS.find(x => x.id === l.track); return `<div class="scard" style="--rc:${done[l.id] ? '#36d17a' : '#ffc933'};--i:${i}"><div class="nm">${tr('lg_' + l.id)}</div><div class="sb">${t.country} · ${t.circuit}</div><p class="mute small">${tr('lg_' + l.id + '_d')}</p><div class="sb">${l.laps} ${tr('lbl_laps')} · ${tr('lg_wx_' + l.wx)} · ${tr('lg_goal', { p: l.goal })}</div><div class="act">${done[l.id] ? `<span class="ok">✓ ${tr('lg_done')}</span>` : `<span class="pr">+${fmtCoins(l.bonus)}</span>`}<button class="btn pri" data-l="${l.id}" type="button">${tr('lg_start')}</button></div></div>`; }).join('')}</div></div>`;
  $('#lgBack').onclick = renderMain;
  r.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { const l = LEGENDS.find(x => x.id === b.dataset.l); state.trackIdx = TRACKS.findIndex(x => x.id === l.track); startSession({ type: 'race', trackIdx: state.trackIdx, laps: l.laps, weather: l.wx, legend: l.id, mode: 'legends', rwMul: 1.2 }); });
}
function legendCheck(reward, pos) {
  const id = session && session.opts && session.opts.legend; if (!id) return; const sc = LEGENDS.find(l => l.id === id);
  if (!sc || player.dnf || pos > sc.goal) return; const done = legDone(); if (done[id]) return;
  done[id] = 1; store.set('legends', JSON.stringify(done)); ecoAdd(sc.bonus, 'eco_legend', tr('lg_' + id)); reward.push(['eco_legend', sc.bonus, tr('lg_' + id)]);
}

// Saison-Herausforderungen: werden aus den gespeicherten Statistiken gespeist und einmalig ausgezahlt
const CHALLENGES = [['races', 5, 40000], ['races', 20, 150000], ['podiums', 3, 80000], ['podiums', 10, 300000], ['wins', 1, 100000], ['wins', 5, 400000], ['poles', 3, 120000], ['rainWins', 1, 150000], ['grand', 1, 250000], ['titles', 1, 1000000]];
function openChallenges() {
  showScreen('hub'); const r = $('#hub'), st = eco().stats, x = ecoX(); x.ch = x.ch || { claimed: {} };
  r.innerHTML = `<div class="hubwrap"><header class="ecohd"><div class="brand">Grand<i>·</i>Prix</div><p>${tr('mode_challenge')}</p><div class="bal"><small>${tr('eco_coins')}</small><b>${fmtCoins(eco().bal)}</b></div><button class="btn" id="chBack" type="button">${tr('btn_back')}</button></header><p class="mute">${tr('ch_intro')}</p>
    <div class="spgrid">${CHALLENGES.map(([k, n, rw], i) => { const id = k + n, have = Math.min(n, st[k] || 0), ok = have >= n, cl = x.ch.claimed[id]; return `<div class="spcard ${cl ? 'act' : ''}"><div class="nm">${tr('ch_' + k, { n })}</div><div class="task"><b>${have}/${n}</b><i style="--p:${Math.round(100 * have / n)}%"></i></div><div class="act"><span class="pr">+${fmtCoins(rw)}</span>${cl ? `<span class="ok">✓ ${tr('ch_claimed')}</span>` : `<button class="btn pri" data-c="${id}" type="button" ${ok ? '' : 'disabled'}>${tr('ch_claim')}</button>`}</div></div>`; }).join('')}</div></div>`;
  $('#chBack').onclick = renderMain;
  r.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { const c = CHALLENGES.find(([k, n]) => k + n === b.dataset.c); x.ch.claimed[b.dataset.c] = 1; ecoAdd(c[2], 'eco_challenge', tr('ch_' + c[0], { n: c[1] })); Aud.ui('confirm'); openChallenges(); });
}
