// ---- MEGA-Update: Meta-System (Level/XP, Daily, Quests, Erfolge, VIP, Events, Statistik) -------------------------
// Alles läuft lokal im Browser. Spielstände liegen in localStorage ("gp.meta"). Es gibt keine globale Rangliste (dafür fehlt ein Server).
const MZ = (de, en) => (LANG === 'de' ? de : en);
const mjson = (k, d) => { try { const v = JSON.parse(store.get(k, 'null')); return v == null ? d : v; } catch (e) { return d; } };
let META_D = null;
function meta() {
  if (META_D) return META_D;
  const d = mjson('meta', {}) || {};
  d.xp = d.xp || 0; d.claimLvl = d.claimLvl || {}; d.daily = d.daily || { last: '', streak: 0, total: 0, claimedDay: '' }; d.wk = d.wk || { week: '', got: 0 };
  d.q = d.q || { d: { date: '', list: [] }, w: { week: '', list: [] }, allDaily: {} }; d.ach = d.ach || {}; d.vip = d.vip || { pts: 0, lastDaily: '', got: {} };
  d.ev = d.ev || { tok: {}, ms: {}, bought: {} }; d.st = d.st || {}; d.pay = d.pay || { hist: [], done: {}, pending: null, test: true }; d.prof = d.prof || { name: '', av: 0, bg: 0, fav: [] };
  d.rank = d.rank || { rp: 0, hist: [] }; d.modes = d.modes || {}; d.wish = d.wish || {};
  ['races', 'wins', 'losses', 'pods', 'poles', 'laps', 'overs', 'earned', 'spent', 'bought', 'chaosRaces', 'chaosWins', 'itemsUnlocked', 'dailyDone', 'quests', 'streakBest', 'perfect', 'evTok'].forEach(k => d.st[k] = d.st[k] || 0);
  return (META_D = d);
}
const metaSave = () => store.set('meta', JSON.stringify(meta()));
// ---- Datum ----------------------------------------------------------------------------------------------------------------
const pz = n => String(n).padStart(2, '0');
const dKey = (t) => { const d = t == null ? new Date() : new Date(t); return d.getFullYear() + '-' + pz(d.getMonth() + 1) + '-' + pz(d.getDate()); };
const dayNum = (key) => { const p = key.split('-').map(Number); return Math.floor(Date.UTC(p[0], p[1] - 1, p[2]) / 864e5); };
function wKey(t) { const d = t == null ? new Date() : new Date(t); const u = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = u.getUTCDay() || 7; u.setUTCDate(u.getUTCDate() + 4 - day); const y0 = new Date(Date.UTC(u.getUTCFullYear(), 0, 1)); return u.getUTCFullYear() + '-W' + pz(Math.ceil(((u - y0) / 864e5 + 1) / 7)); }
const seedOf = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const fmtN = n => Math.round(n).toLocaleString(langInfo().loc);
// ---- Level / XP -------------------------------------------------------------------------------------------------------------
const MAX_LVL = 100;
const xpNeed = n => 100 + 25 * n + n * n;                  // XP von Level n zu n+1
function lvlInfo(xp) { let l = 1, r = xp; while (l < MAX_LVL && r >= xpNeed(l)) { r -= xpNeed(l); l++; } return { lvl: l, cur: l >= MAX_LVL ? 0 : r, need: l >= MAX_LVL ? 0 : xpNeed(l), max: l >= MAX_LVL }; }
const myLvl = () => lvlInfo(meta().xp).lvl;
const LVL_NAMES = [[1, 'Rookie', 'Rookie'], [10, 'Fahrer', 'Driver'], [25, 'Profi', 'Pro'], [50, 'Elite', 'Elite'], [75, 'Meister', 'Master'], [100, 'Legende', 'Legend']];
const lvlTitle = l => { let t = LVL_NAMES[0]; LVL_NAMES.forEach(x => { if (l >= x[0]) t = x; }); return MZ(t[1], t[2]); };
// Belohnung je Level: Coins (+ Kosmetik alle 5 Level, Spezialbelohnungen bei 10/25/50/75/100)
function lvlReward(l) {
  const coins = l % 10 === 0 ? 20000 + l * 1500 : 3000 + l * 400, r = { coins, xp: 0 };
  if (l % 5 === 0) r.item = lvlItemId(l);
  if ([10, 25, 50, 75, 100].includes(l)) r.special = l === 100 ? 'legend' : 'big';
  return r;
}
const LVL_RAR = l => l >= 100 ? 'legendary' : l >= 75 ? 'epic' : l >= 50 ? 'epic' : l >= 25 ? 'rare' : l >= 10 ? 'uncommon' : 'common';
function lvlItemId(l) {
  const pool = (typeof META_ITEMS !== 'undefined' ? META_ITEMS : []).filter(i => i.r === LVL_RAR(l) && !i.vip && !i.ev);
  if (!pool.length) return null; return pool[(l * 7 + 3) % pool.length].id;
}
// ---- Pop-up-Warteschlange (nach dem Rennen, bei Level-Up usw.) ---------------------------------------------------------------
const POPQ = []; let popBusy = false;
function metaPop(o) { POPQ.push(o); if (!popBusy) { popBusy = true; setTimeout(popNext, 250); } }
function popNext() {
  const o = POPQ.shift(); if (!o) { popBusy = false; return; }
  popBusy = true;
  const ov = el('div', 'buyov mpop ' + (o.cls || '')); ov.style.setProperty('--rc', o.col || '#ffd60a');
  ov.innerHTML = `<div class="rays"></div><canvas class="fxcv"></canvas><div class="buybox big"><small>${o.kicker || ''}</small><h2>${o.title}</h2><div class="mpbody">${o.html || ''}</div><div class="rowbtn"><button class="btn pri" type="button" id="mpOk">${tr('btn_continue')}</button></div></div>`;
  document.body.appendChild(ov);
  const fx = ov.querySelector('.fxcv'); fx.width = innerWidth; fx.height = innerHeight; const g = fx.getContext('2d'), P = [], n = o.fx == null ? 90 : o.fx;
  for (let i = 0; i < n; i++) P.push({ x: innerWidth / 2, y: innerHeight * 0.4, vx: (Math.random() - 0.5) * 15, vy: -Math.random() * 15 - 3, c: ['#ffd60a', '#ff4d6d', '#27f4d2', '#ffffff', o.col || '#4da3ff'][i % 5], s: 3 + Math.random() * 4, a: Math.random() * 6 });
  const tick = () => { if (!fx.isConnected) return; g.clearRect(0, 0, fx.width, fx.height); P.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += 0.33; p.a += 0.2; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); g.restore(); }); requestAnimationFrame(tick); }; if (n) tick();
  try { Aud.ui('confirm'); } catch (e) { /* */ }
  $('#mpOk').onclick = () => { ov.remove(); popBusy = false; if (o.after) o.after(); popNext(); };
}
// ---- XP vergeben --------------------------------------------------------------------------------------------------------------
function metaXP(n, src) {
  n = Math.max(0, Math.round(n)); if (!n) return; const m = meta(), before = lvlInfo(m.xp).lvl;
  m.xp += n; const after = lvlInfo(m.xp).lvl; metaSave();
  for (let l = before + 1; l <= after; l++) { if (m.claimLvl[l]) continue; m.claimLvl[l] = 1; const r = lvlReward(l); if (r.coins) ecoAdd(r.coins, 'eco_levelup', 'Lv ' + l); if (r.item && typeof CAT !== 'undefined' && CAT[r.item]) { eco().own[r.item] = 1; metaNote('item', r.item); }
    metaPop({ kicker: MZ('LEVEL UP', 'LEVEL UP'), title: MZ('Level ', 'Level ') + l, col: l % 10 === 0 ? '#ffd60a' : '#4da3ff', cls: l % 10 === 0 ? 'r-legendary' : '', fx: l % 10 === 0 ? 200 : 90,
      html: `<p class="big">${lvlTitle(l)}</p><div class="rwlist">${r.coins ? `<div>🪙 +${fmtCoins(r.coins)}</div>` : ''}${r.item && CAT[r.item] ? `<div class="rwit"><span class="rar" style="--rc:${RARITY[CAT[r.item].r]}">${tr('rar_' + CAT[r.item].r)}</span> ${itName(CAT[r.item])}</div>` : ''}</div>` });
    metaCheckAch(); }
  ecoSave(); metaSave();
}
let METANOTE = [];
function metaNote(k, v) { METANOTE.push([k, v]); }
// ---- Ereignisse aus dem Spiel -----------------------------------------------------------------------------------------------------
// type: race {pos,racers,win,laps,dnf,overs,pole,fl,track,mode,sprint,career} | chaos_race {pos,racers,win,laps,coins,items,hits} | quali | buy {id} | pay
function metaEvent(type, o) {
  o = o || {}; const m = meta(), s = m.st; let xp = 0;
  try {
    if (type === 'race') {
      s.races++; s.laps += o.laps || 0; s.overs += o.overs || 0; if (o.win) s.wins++; else s.losses++; if (o.pos <= 3 && !o.dnf) s.pods++; if (o.pole) s.poles++;
      if (!o.dnf && o.pos <= 3 && o.clean) s.perfect++;
      xp = 60 + (o.dnf ? 0 : Math.max(0, 22 - o.pos) * 9 + (o.win ? 150 : 0) + (o.pos <= 3 ? 60 : 0) + (o.pole ? 40 : 0) + (o.fl ? 30 : 0) + Math.min(20, o.overs || 0) * 4) + Math.min(50, o.laps || 0) * 5;
      xp = Math.round(xp * (o.xpMul || 1));
    } else if (type === 'chaos_race') { s.chaosRaces++; if (o.win) s.chaosWins++; }
    else if (type === 'quali') xp = 70;
    metaQuestEvent(type, o); metaEvTokens(type, o); if (type === 'race') ecoCoinsSeen = 0;
  } catch (e) { /* Meta ist optional */ }
  metaSave(); if (xp) metaXP(xp, type); metaCheckAch(); metaSave();
}
let ecoCoinsSeen = 0;
// Münzen zählen (Einnahmen/Ausgaben) – wickelt ecoAdd ein
(function () { const base = ecoAdd; ecoAdd = function (a, k, x) { base(a, k, x); try { const s = meta().st; if (a > 0 && k !== 'eco_admin' && k !== 'eco_pay') s.earned += a; if (a < 0) { s.spent += -a; if (k === 'eco_buy') metaVipPts(-a / 10000); } if (k === 'eco_buy') { s.bought++; metaQuestEvent('buy', {}); } if (a > 0 && k !== 'eco_admin') metaQuestEvent('coins', { n: a }); metaSave(); } catch (e) { /* */ } }; })();
// ---- Quests -------------------------------------------------------------------------------------------------------------------
// m: Messgröße; t: Zielwert; rw: Coins; xp: XP
const QD = [ // tägliche Vorlagen
  { m: 'races', t: [1, 2, 3], de: 'Fahre {t} Rennen', en: 'Race {t} times', rw: 6000, xp: 80 }, { m: 'laps', t: [5, 10, 20], de: 'Fahre {t} Runden', en: 'Drive {t} laps', rw: 5000, xp: 60 },
  { m: 'pods', t: [1], de: 'Erreiche ein Podium', en: 'Finish on the podium', rw: 12000, xp: 120 }, { m: 'wins', t: [1], de: 'Gewinne ein Rennen', en: 'Win a race', rw: 18000, xp: 180 },
  { m: 'overs', t: [3, 6, 10], de: 'Überhole {t} Gegner', en: 'Overtake {t} rivals', rw: 6000, xp: 70 }, { m: 'coins', t: [20000, 40000, 80000], de: 'Sammle {t} Coins', en: 'Collect {t} coins', rw: 7000, xp: 70 },
  { m: 'buy', t: [1], de: 'Kaufe einen Gegenstand', en: 'Buy an item', rw: 4000, xp: 50 }, { m: 'top5', t: [1], de: 'Beende ein Rennen in den Top 5', en: 'Finish a race in the top 5', rw: 9000, xp: 90 },
  { m: 'chaos', t: [1, 2], de: 'Fahre {t} Chaos-Rennen', en: 'Play {t} Chaos Racing races', rw: 8000, xp: 90 }, { m: 'quali', t: [1], de: 'Absolviere eine Qualifikation', en: 'Complete a qualifying session', rw: 5000, xp: 60 },
];
const QW = [ // wöchentliche Vorlagen
  { m: 'races', t: [8, 12], de: 'Fahre {t} Rennen', en: 'Race {t} times', rw: 40000, xp: 500 }, { m: 'wins', t: [3, 5], de: 'Gewinne {t} Rennen', en: 'Win {t} races', rw: 70000, xp: 700 },
  { m: 'pods', t: [4, 6], de: 'Erreiche {t} Podien', en: 'Reach {t} podiums', rw: 60000, xp: 600 }, { m: 'laps', t: [60, 100], de: 'Fahre {t} Runden', en: 'Drive {t} laps', rw: 45000, xp: 450 },
  { m: 'overs', t: [30, 50], de: 'Überhole {t} Gegner', en: 'Overtake {t} rivals', rw: 50000, xp: 500 }, { m: 'coins', t: [250000, 400000], de: 'Sammle {t} Coins', en: 'Collect {t} coins', rw: 60000, xp: 500 },
  { m: 'buy', t: [3, 5], de: 'Kaufe {t} Gegenstände', en: 'Buy {t} items', rw: 30000, xp: 400 }, { m: 'chaos', t: [4, 6], de: 'Fahre {t} Chaos-Rennen', en: 'Play {t} Chaos Racing races', rw: 50000, xp: 450 },
];
function genQuests(tpl, seed, n, mulRw) {
  const R = mkRng(seed), pool = tpl.slice(), out = [];
  for (let i = 0; i < n && pool.length; i++) { const k = Math.floor(R() * pool.length), q = pool.splice(k, 1)[0], t = q.t[Math.floor(R() * q.t.length)]; out.push({ id: q.m + t + '_' + i, m: q.m, t, p: 0, rw: Math.round(q.rw * mulRw), xp: q.xp, de: q.de, en: q.en, done: 0, got: 0 }); }
  return out;
}
function questsEnsure() {
  const m = meta(), dk = dKey(), wk = wKey();
  if (m.q.d.date !== dk) { m.q.d = { date: dk, list: genQuests(QD, seedOf('d' + dk), 4, 1) }; m.q.allGot = 0; }
  if (m.q.w.week !== wk) { m.q.w = { week: wk, list: genQuests(QW, seedOf('w' + wk), 3, 1), item: 0 }; }
}
const qText = q => MZ(q.de, q.en).replace('{t}', fmtN(q.t));
function metaQuestEvent(type, o) {
  questsEnsure(); const m = meta(); const bump = (mm, n) => [m.q.d, m.q.w].forEach(b => b.list.forEach(q => { if (q.m === mm && !q.got) { q.p = Math.min(q.t, q.p + n); q.done = q.p >= q.t ? 1 : 0; } }));
  if (type === 'race') { bump('races', 1); bump('laps', o.laps || 0); if (!o.dnf) { if (o.pos <= 3) bump('pods', 1); if (o.win) bump('wins', 1); if (o.pos <= 5) bump('top5', 1); } bump('overs', o.overs || 0); }
  else if (type === 'chaos_race') { bump('chaos', 1); if (o.pos <= 3) bump('pods', 1); if (o.win) bump('wins', 1); }
  else if (type === 'quali') bump('quali', 1);
  else if (type === 'buy') bump('buy', 1);
  else if (type === 'coins') bump('coins', o.n || 0);
}
function claimQuest(kind, id) {
  const m = meta(), b = kind === 'w' ? m.q.w : m.q.d, q = b.list.find(x => x.id === id); if (!q || !q.done || q.got) return; q.got = 1; m.st.quests++;
  ecoAdd(q.rw, 'eco_quest', qText(q)); metaSave(); metaXP(q.xp, 'quest');
  if (kind === 'd' && b.list.every(x => x.got) && !m.q.allDaily[b.date]) { m.q.allDaily[b.date] = 1; m.st.dailyDone++; ecoAdd(10000, 'eco_quest', MZ('Alle Tagesaufgaben', 'All daily quests')); metaXP(120, 'quest'); metaPop({ kicker: MZ('BONUS', 'BONUS'), title: MZ('Alle Tagesaufgaben erledigt!', 'All daily quests done!'), html: `<div class="rwlist"><div>🪙 +${fmtCoins(10000)}</div><div>⭐ +120 XP</div></div>` }); }
  if (kind === 'w' && b.list.every(x => x.got) && !b.item) { b.item = 1; const it = weeklyItem(b.week); if (it) { eco().own[it.id] = 1; ecoSave(); metaPop({ kicker: MZ('WOCHENBELOHNUNG', 'WEEKLY REWARD'), title: itName(it), col: RARITY[it.r], cls: 'r-' + it.r, html: `<div class="th" id="mpTh"></div>` , after: null }); setTimeout(() => { const t = $('#mpTh'); if (t && typeof itemThumb === 'function') t.appendChild(itemThumb(it, 200)); }, 320); } }
  metaCheckAch(); metaSave();
}
function weeklyItem(wk) { const pool = (typeof META_ITEMS !== 'undefined' ? META_ITEMS : []).filter(i => i.weekly); if (!pool.length) return null; return pool[seedOf(wk) % pool.length]; }
// ---- Daily Rewards ---------------------------------------------------------------------------------------------------------------
const DAILY = [{ c: 5000 }, { c: 8000 }, { c: 12000 }, { c: 18000, box: 'rare' }, { c: 25000 }, { c: 40000, box: 'epic' }, { c: 75000, box: 'legend' }];
function dailyState() {
  const m = meta(), dl = m.daily, today = dKey(); let streak = dl.streak;
  if (dl.last && dl.last !== today) { const gap = dayNum(today) - dayNum(dl.last); if (gap > 1) streak = 0; }
  const can = dl.last !== today, nextDay = can ? (streak % 7) : ((dl.streak - 1) % 7) + 1;
  return { can, streak, nextIdx: can ? streak % 7 : -1, today };
}
function rollBoxItem(kind) {
  const pools = { rare: ['uncommon', 'rare', 'rare', 'epic'], epic: ['rare', 'epic', 'epic', 'legendary'], legend: ['epic', 'legendary', 'legendary', 'mythic'] }[kind], rar = pools[Math.floor(Math.random() * pools.length)];
  const have = eco().own, pool = (typeof META_ITEMS !== 'undefined' ? META_ITEMS : []).filter(i => i.r === rar && !have[i.id] && !i.vip && !i.ev); if (!pool.length) return null; return pool[Math.floor(Math.random() * pool.length)];
}
function claimDaily() {
  const st = dailyState(); if (!st.can) return null; const m = meta(), dl = m.daily; dl.streak = st.streak + 1; dl.last = st.today; dl.total++; m.st.streakBest = Math.max(m.st.streakBest, dl.streak);
  const idx = st.nextIdx, r = DAILY[idx], out = { idx, coins: r.c, item: null, weekly: 0 };
  ecoAdd(r.c, 'eco_daily', MZ('Tag ', 'Day ') + (idx + 1)); if (r.box) { const it = rollBoxItem(r.box); if (it) { eco().own[it.id] = 1; out.item = it.id; } else { ecoAdd(30000, 'eco_daily', 'Box'); out.coins += 30000; } }
  if (idx === 6) { out.weekly = 1; ecoAdd(50000, 'eco_daily', MZ('Wochenbonus', 'Weekly bonus')); out.coins += 50000; }
  ecoSave(); metaSave(); metaXP(40 + idx * 15, 'daily'); metaCheckAch(); return out;
}
// ---- Erfolge --------------------------------------------------------------------------------------------------------------------------
// f: Messfunktion, t: Ziel, c: Belohnung in Coins, xp
const ACH = [
  { id: 'win1', de: 'Erster Sieg', en: 'First win', f: s => s.wins, t: 1, c: 10000, xp: 100 }, { id: 'win10', de: '10 Siege', en: '10 wins', f: s => s.wins, t: 10, c: 40000, xp: 300 },
  { id: 'win100', de: '100 Siege', en: '100 wins', f: s => s.wins, t: 100, c: 400000, xp: 1500 }, { id: 'win1000', de: '1.000 Siege', en: '1,000 wins', f: s => s.wins, t: 1000, c: 5000000, xp: 10000 },
  { id: 'pod10', de: '10 Podien', en: '10 podiums', f: s => s.pods, t: 10, c: 30000, xp: 250 }, { id: 'pod50', de: '50 Podien', en: '50 podiums', f: s => s.pods, t: 50, c: 150000, xp: 800 },
  { id: 'race10', de: '10 Rennen', en: '10 races', f: s => s.races, t: 10, c: 15000, xp: 150 }, { id: 'race100', de: '100 Rennen', en: '100 races', f: s => s.races, t: 100, c: 200000, xp: 1000 },
  { id: 'pole1', de: 'Erste Pole-Position', en: 'First pole position', f: s => s.poles, t: 1, c: 15000, xp: 120 }, { id: 'over100', de: '100 Überholmanöver', en: '100 overtakes', f: s => s.overs, t: 100, c: 60000, xp: 400 },
  { id: 'rare1', de: 'Erstes seltenes Item', en: 'First rare item', f: (s, e) => e.rare, t: 1, c: 25000, xp: 200 }, { id: 'leg1', de: 'Erstes Legendary-Item', en: 'First legendary item', f: (s, e) => e.leg, t: 1, c: 120000, xp: 600 },
  { id: 'myth1', de: 'Erstes Mythic-Item', en: 'First mythic item', f: (s, e) => e.myth, t: 1, c: 400000, xp: 1500 }, { id: 'lvl10', de: 'Level 10', en: 'Level 10', f: (s, e) => e.lvl, t: 10, c: 30000, xp: 0 },
  { id: 'lvl50', de: 'Level 50', en: 'Level 50', f: (s, e) => e.lvl, t: 50, c: 300000, xp: 0 }, { id: 'lvl100', de: 'Level 100', en: 'Level 100', f: (s, e) => e.lvl, t: 100, c: 3000000, xp: 0 },
  { id: 'dq1', de: 'Alle täglichen Missionen abgeschlossen', en: 'Completed all daily quests', f: s => s.dailyDone, t: 1, c: 30000, xp: 250 }, { id: 'dq10', de: 'Zehnmal alle Tagesaufgaben', en: 'All daily quests ×10', f: s => s.dailyDone, t: 10, c: 250000, xp: 1200 },
  { id: 'str7', de: '7 Tage Login-Serie', en: '7-day login streak', f: s => s.streakBest, t: 7, c: 60000, xp: 400 }, { id: 'str30', de: '30 Tage Login-Serie', en: '30-day login streak', f: s => s.streakBest, t: 30, c: 600000, xp: 2000 },
  { id: 'buy1', de: 'Erster Kauf', en: 'First purchase', f: s => s.bought, t: 1, c: 8000, xp: 100 }, { id: 'buy25', de: '25 Käufe', en: '25 purchases', f: s => s.bought, t: 25, c: 120000, xp: 700 },
  { id: 'earn1m', de: '1 Mio. Coins verdient', en: 'Earned 1M coins', f: s => s.earned, t: 1e6, c: 100000, xp: 500 }, { id: 'earn20m', de: '20 Mio. Coins verdient', en: 'Earned 20M coins', f: s => s.earned, t: 2e7, c: 1500000, xp: 3000 },
  { id: 'chaos1', de: 'Erstes Chaos-Rennen', en: 'First Chaos Racing race', f: s => s.chaosRaces, t: 1, c: 10000, xp: 100 }, { id: 'chaosw10', de: '10 Chaos-Siege', en: '10 Chaos Racing wins', f: s => s.chaosWins, t: 10, c: 150000, xp: 800 },
  { id: 'vipg', de: 'VIP Gold erreicht', en: 'Reached VIP Gold', f: (s, e) => e.vip, t: 3, c: 250000, xp: 1500 }, { id: 'quest50', de: '50 Missionen abgeschlossen', en: '50 quests completed', f: s => s.quests, t: 50, c: 150000, xp: 900 },
  { id: 'rank', de: 'Gold-Liga im Ranked-Modus', en: 'Gold league in Ranked', f: (s, e) => e.league, t: 3, c: 200000, xp: 1000 }, { id: 'clean', de: '5 saubere Podien', en: '5 clean podiums', f: s => s.perfect, t: 5, c: 50000, xp: 400 },
];
function achEnv() {
  const own = Object.keys(eco().own).map(id => CAT[id]).filter(Boolean), cnt = r => own.filter(i => i.r === r).length;
  return { rare: cnt('rare') + cnt('epic') + cnt('legendary') + cnt('mythic') + cnt('collector'), leg: cnt('legendary') + cnt('mythic') + cnt('collector'), myth: cnt('mythic') + cnt('collector'), lvl: myLvl(), vip: vipTier(), league: leagueIdx() };
}
function metaCheckAch() {
  const m = meta(), e = achEnv(); let any = false;
  ACH.forEach(a => { if (m.ach[a.id]) return; if (a.f(m.st, e) >= a.t) { m.ach[a.id] = Date.now(); any = true; ecoAdd(a.c, 'eco_ach', MZ(a.de, a.en)); if (a.xp) { m.xp += a.xp; } POPQ.length < 6 && metaPop({ kicker: MZ('ERFOLG', 'ACHIEVEMENT'), title: MZ(a.de, a.en), col: '#27f4d2', fx: 60, html: `<div class="rwlist"><div>🪙 +${fmtCoins(a.c)}</div>${a.xp ? `<div>⭐ +${a.xp} XP</div>` : ''}</div>` }); } });
  if (any) { ecoSave(); metaSave(); }
}
// ---- VIP -----------------------------------------------------------------------------------------------------------------------------------
const VIP_T = [{ id: 'bronze', pts: 50, col: '#cd7f32', de: 'VIP Bronze', en: 'VIP Bronze' }, { id: 'silver', pts: 250, col: '#c9d1dc', de: 'VIP Silber', en: 'VIP Silver' }, { id: 'gold', pts: 1000, col: '#ffd24a', de: 'VIP Gold', en: 'VIP Gold' }, { id: 'diamond', pts: 4000, col: '#7ee8ff', de: 'VIP Diamond', en: 'VIP Diamond' }];
function vipTier() { const p = meta().vip.pts; let t = 0; VIP_T.forEach((v, i) => { if (p >= v.pts) t = i + 1; }); return t; }   // 0 = kein VIP
const vipName = t => t ? MZ(VIP_T[t - 1].de, VIP_T[t - 1].en) : MZ('Kein VIP', 'No VIP');
function metaVipPts(n) { const m = meta(), b = vipTier(); m.vip.pts += n; metaSave(); const a = vipTier(); if (a > b) { metaPop({ kicker: 'VIP', title: vipName(a), col: VIP_T[a - 1].col, cls: 'r-legendary', fx: 160, html: `<p class="big">${MZ('Neue Vorteile freigeschaltet: Namensfarbe, Profilrahmen, Emotes und Effekte.', 'New perks unlocked: name colour, profile frame, emotes and effects.')}</p>` }); metaCheckAch(); } }
function claimVipDaily() {
  const t = vipTier(), m = meta(), v = m.vip, today = dKey(); if (!t || v.lastDaily === today) return null;
  v.lastDaily = today; const pool = (typeof META_ITEMS !== 'undefined' ? META_ITEMS : []).filter(i => i.vip && i.vip <= t && !eco().own[i.id] && i.daily); let it = null;
  if (pool.length) { it = pool[Math.floor(Math.random() * pool.length)]; eco().own[it.id] = 1; } else ecoAdd(5000 * t, 'eco_daily', 'VIP');
  ecoSave(); metaSave(); return { item: it ? it.id : null, coins: it ? 0 : 5000 * t };
}
// ---- Events (starten und enden automatisch nach Datum) -------------------------------------------------------------------------------------------
function easterOf(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, mm = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * mm + 114) / 31), da = ((h + l - 7 * mm + 114) % 31) + 1; return new Date(y, mo - 1, da); }
const EVDEF = [
  { id: 'halloween', ic: '🎃', tok: '🎃', col: '#ff7a1a', de: 'Halloween-Event', en: 'Halloween event', tde: 'Kürbisse', ten: 'Pumpkins', pal: ['#ff7a1a', '#2a1140', '#b6ff3a'], mod: { weather: 'rain', laps: 5, rw: 1.5 }, win: y => [new Date(y, 9, 20), new Date(y, 10, 3, 23, 59)] },
  { id: 'xmas', ic: '🎄', tok: '❄', col: '#4fd1ff', de: 'Weihnachts-Event', en: 'Christmas event', tde: 'Schneeflocken', ten: 'Snowflakes', pal: ['#e8002d', '#0f6b3a', '#ffffff'], mod: { weather: 'rain', laps: 5, rw: 1.5 }, win: y => [new Date(y, 11, 10), new Date(y + 1, 0, 3, 23, 59)] },
  { id: 'summer', ic: '☀', tok: '🌴', col: '#ffd24a', de: 'Sommer-Event', en: 'Summer event', tde: 'Palmen', ten: 'Palms', pal: ['#27d3ff', '#ffd24a', '#ff6b9d'], mod: { weather: 'dry', laps: 6, rw: 1.4 }, win: y => [new Date(y, 6, 1), new Date(y, 7, 15, 23, 59)] },
  { id: 'easter', ic: '🥚', tok: '🥚', col: '#b66dff', de: 'Oster-Event', en: 'Easter event', tde: 'Ostereier', ten: 'Easter eggs', pal: ['#b66dff', '#ffb3d9', '#b6ff3a'], mod: { weather: 'dry', laps: 5, rw: 1.4 }, win: y => { const e = easterOf(y); return [new Date(y, e.getMonth(), e.getDate() - 7), new Date(y, e.getMonth(), e.getDate() + 2, 23, 59)]; } },
];
const WEEKLY_EV = [['night', '🌙', 'Nacht-Woche', 'Night week', '#6a7cff'], ['speed', '⚡', 'Speed-Woche', 'Speed week', '#ffd60a'], ['rain', '🌧', 'Regen-Woche', 'Rain week', '#4da3ff'], ['street', '🏙', 'Stadt-Woche', 'City week', '#ff4fa3'], ['classic', '🏛', 'Klassiker-Woche', 'Classics week', '#c9a45a'], ['rookie', '🌱', 'Rookie-Woche', 'Rookie week', '#4ade80']];
const MONTHLY_EV = ['❄', '💘', '🌸', '🥚', '🌷', '🏖', '☀', '🌻', '🍂', '🎃', '🍁', '🎄'];
function activeEvents(now) {
  now = now || new Date(); const out = [], y = now.getFullYear();
  EVDEF.forEach(e => { [y - 1, y].forEach(yy => { const w = e.win(yy); if (now >= w[0] && now <= w[1]) out.push(Object.assign({}, e, { kind: 'season', start: w[0], end: w[1], key: e.id + yy })); }); });
  const wk = wKey(now.getTime()), wd = WEEKLY_EV[seedOf(wk) % WEEKLY_EV.length], mon = new Date(now); mon.setDate(now.getDate() - ((now.getDay() + 6) % 7)); mon.setHours(0, 0, 0, 0); const sun = new Date(mon); sun.setDate(mon.getDate() + 6); sun.setHours(23, 59, 59);
  out.push({ id: 'wk_' + wd[0], ic: wd[1], tok: wd[1], col: wd[4], de: wd[2], en: wd[3], tde: 'Wochen-Marken', ten: 'Weekly tokens', pal: [wd[4], '#15161a', '#ffffff'], kind: 'weekly', start: mon, end: sun, key: wk, mod: { weather: wd[0] === 'rain' ? 'rain' : 'dry', laps: wd[0] === 'rookie' ? 3 : 5, rw: 1.25 } });
  const mo = now.getMonth(), ms = new Date(y, mo, 1), me = new Date(y, mo + 1, 0, 23, 59, 59), mk = y + '-M' + pz(mo + 1);
  out.push({ id: 'mo_' + mo, ic: MONTHLY_EV[mo], tok: MONTHLY_EV[mo], col: '#27f4d2', de: 'Monats-Event', en: 'Monthly event', tde: 'Monats-Marken', ten: 'Monthly tokens', pal: ['#27f4d2', '#1a1d29', '#ffd60a'], kind: 'monthly', start: ms, end: me, key: mk, mod: { weather: 'dry', laps: 8, rw: 1.3 } });
  return out;
}
const evTokName = e => MZ(e.tde, e.ten), evName = e => MZ(e.de, e.en);
const evLeft = e => { const ms = e.end - new Date(); const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5); return d > 0 ? d + MZ(' T ', ' d ') + h + ' h' : h + ' h ' + Math.floor(ms % 36e5 / 6e4) + ' min'; };
// Eventmissionen (3 je Event): Fortschritt je Event-Schlüssel
const EVMS = [{ m: 'races', t: 3, tok: 20, de: 'Fahre 3 Rennen', en: 'Race 3 times' }, { m: 'pods', t: 2, tok: 30, de: 'Erreiche 2 Podien', en: 'Reach 2 podiums' }, { m: 'wins', t: 1, tok: 50, de: 'Gewinne ein Rennen', en: 'Win a race' }];
function evState(e) { const m = meta().ev; m.ms[e.key] = m.ms[e.key] || { p: { races: 0, pods: 0, wins: 0 }, got: {} }; return m.ms[e.key]; }
function metaEvTokens(type, o) {
  if (type !== 'race' && type !== 'chaos_race') return; const m = meta();
  activeEvents().forEach(e => { const s = evState(e); const add = (type === 'race' ? 6 + (o.win ? 6 : 0) : 4) * (o.evMul || 1); m.ev.tok[e.key] = (m.ev.tok[e.key] || 0) + add; m.st.evTok += add; s.p.races++; if (o.pos <= 3 && !o.dnf) s.p.pods++; if (o.win && !o.dnf) s.p.wins++; });
}
function claimEvMission(e, i) { const s = evState(e), mm = EVMS[i]; if (s.got[i] || s.p[mm.m] < mm.t) return; s.got[i] = 1; meta().ev.tok[e.key] = (meta().ev.tok[e.key] || 0) + mm.tok; metaXP(100, 'event'); metaSave(); }
// ---- Ränge (Ranked) ------------------------------------------------------------------------------------------------------------------------------
const LEAGUES = [{ id: 'bronze', rp: 0, de: 'Bronze', en: 'Bronze', col: '#cd7f32', r: 'Anfänger', re: 'Beginner' }, { id: 'silver', rp: 300, de: 'Silber', en: 'Silver', col: '#c9d1dc', r: 'Fortgeschritten', re: 'Advanced' },
  { id: 'gold', rp: 800, de: 'Gold', en: 'Gold', col: '#ffd24a', r: 'Profi', re: 'Pro' }, { id: 'platin', rp: 1600, de: 'Platin', en: 'Platinum', col: '#5ee0c8', r: 'Elite', re: 'Elite' },
  { id: 'diamant', rp: 2800, de: 'Diamant', en: 'Diamond', col: '#7ee8ff', r: 'Meister', re: 'Master' }, { id: 'legende', rp: 4500, de: 'Legende', en: 'Legend', col: '#ff4d6d', r: 'Champion', re: 'Champion' }];
function leagueIdx() { const rp = meta().rank.rp; let i = 0; LEAGUES.forEach((l, k) => { if (rp >= l.rp) i = k; }); return i + 1; }
const leagueOf = () => LEAGUES[leagueIdx() - 1];
// ---- Anbindung an das Rennende ------------------------------------------------------------------------------------------------------------------------
(function () {
  const base = histAdd;
  histAdd = function (rk, fl, myPos) {
    base(rk, fl, myPos);
    try {
      const o = session && session.opts || {}, mt = o.meta || null, dnf = !!player.dnf, win = myPos === 1 && !dnf;
      const info = { pos: myPos, racers: rk.length, win, laps: session.laps, dnf, overs: player.overs || 0, pole: (player.startPos || 0) === 1 && !!(session.opts && session.opts.grid), fl: !!(fl && fl.isPlayer), clean: !(player.penalty > 0) && !(player.dmg && player.dmg.front > 0.2), track: trk.id, mode: session.mode || session.type, sprint: !!session.sprint, career: !!session.career, evMul: mt && mt.evMul || 1, xpMul: mt && mt.xpMul || 1 };
      if (session.type === 'race') metaEvent('race', info);
      if (mt && typeof arenaDone === 'function') arenaDone(mt, info, rk, fl);
      setTimeout(() => { if (typeof metaRefreshChrome === 'function') metaRefreshChrome(); }, 400);
    } catch (e) { /* Meta ist optional */ }
  };
  const bq = qrecSet; qrecSet = function (id, t) { bq(id, t); try { metaEvent('quali', { track: id }); } catch (e) { /* */ } };
})();
