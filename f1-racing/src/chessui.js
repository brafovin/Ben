// ---- Schach-Modus: Oberfläche, Gegner = alle F1-Fahrer mit eigener Elo-Zahl -----------------------------------------------
// Die Elo-Werte sind frei erfundene Spielwerte (keine Aussage über echte Personen).
const CH_ELO = { VER: 2450, NOR: 2380, LEC: 2320, HAM: 2290, ALO: 2260, RUS: 2210, PIA: 2150, SAI: 2100, ANT: 2050, ALB: 1980, GAS: 1920, HUL: 1870, BOT: 1800, PER: 1740, LAW: 1680, BEA: 1620, BOR: 1560, HAD: 1500, COL: 1420, STR: 1340, LIN: 1260, CAM: 1180 };
const CH_GLY = { 1: '♟︎', 2: '♞︎', 3: '♝︎', 4: '♜︎', 5: '♛︎', 6: '♚︎' };
const CH_STYLE = { aggr: ['greift gern an', 'loves to attack'], def: ['baut feste Mauern', 'builds solid walls'], cau: ['spielt vorsichtig', 'plays it safe'], pace: ['drückt aufs Tempo', 'pushes the pace'], late: ['bremst spät – und taktisch', 'brakes late – and tactically'], bal: ['spielt ausgewogen', 'plays a balanced game'] };
const CH_QUIPS = {
  start: [['Lights out – und los geht’s!', 'Lights out – and away we go!'], ['Auf zur Pole-Position!', 'Going for pole position!']],
  cap: [['Überholmanöver!', 'Overtake!'], ['Die Lücke war da.', 'The gap was there.']], chk: [['Box, box – Schach!', 'Box, box – check!'], ['Safety Car! Dein König muss raus.', 'Safety car! Your king must move.']],
  win: [['Zielflagge! Das war mein Rennen.', 'Chequered flag! That was my race.']], lose: [['Starke Runde – du gewinnst.', 'Great lap – you win.']], draw: [['Geteilte Punkte, gutes Rennen.', 'Shared points, good race.']]
};
let chV = null, chG = null, chTimer = null, chThink = null, chSel = null, chFlip = false;
const chClamp = (v, a, b) => Math.max(a, Math.min(b, v));
const chEloOf = d => CH_ELO[d.tla] || Math.round(600 + chClamp(((d.skill || 0.9) - 0.84) / 0.16, 0, 1) * 1800);
function chBots() { const o = []; TEAMS.forEach(t => t.drivers.forEach(d => o.push({ tla: d.tla, first: d.first, last: d.last, num: d.num, nat: d.nat, team: t, elo: chEloOf(d), d }))); return o.sort((a, b) => b.elo - a.elo); }
const chLevel = e => e < 1000 ? MZ('Anfänger', 'Beginner') : e < 1300 ? MZ('Einsteiger', 'Novice') : e < 1600 ? MZ('Fortgeschritten', 'Intermediate') : e < 1900 ? MZ('Clubspieler', 'Club player') : e < 2200 ? MZ('Experte', 'Expert') : e < 2400 ? MZ('Meister', 'Master') : MZ('Großmeister', 'Grandmaster');
function chSv() { let s = null; try { s = JSON.parse(store.get('chess', 'null')); } catch (e) { /* neu */ } if (!s || typeof s !== 'object') s = {}; s.elo = s.elo || 1200; ['g', 'w', 'd', 'l'].forEach(k => s[k] = s[k] || 0); s.vs = s.vs || {}; s.tc = s.tc || 0; s.col = s.col || 'w'; s.best = s.best || 1200; return s; }
function chSave(s) { store.set('chess', JSON.stringify(s)); }
const chQuip = (k, bot) => { const l = CH_QUIPS[k]; const q = l[Math.floor(Math.random() * l.length)]; return MZ(q[0], q[1]); };
function chPlay(n) { try { Aud.ui(n); } catch (e) { /* still */ } }
function chFmtClock(ms) { ms = Math.max(0, ms); const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }

// ---- Overlay -----------------------------------------------------------------------------------------------------------------
function chOv() { let o = document.getElementById('chessOv'); if (!o) { o = document.createElement('div'); o.id = 'chessOv'; o.className = 'chov'; document.body.appendChild(o); } return o; }
function openChess() { chV = { sel: null }; chOv().hidden = false; document.addEventListener('keydown', chKey, true); chSetup(); }
function closeChess() { chStopTimers(); chG = null; const o = document.getElementById('chessOv'); if (o) o.remove(); document.removeEventListener('keydown', chKey, true); if (typeof renderMain === 'function') renderMain(); }
function chKey(e) { if (e.code === 'Escape') { if (document.querySelector('.ch-modal')) { document.querySelector('.ch-modal').remove(); } else if (chG && !chG.over) { /* im Spiel: Esc ignorieren */ } else { e.stopPropagation(); closeChess(); } } }
function chStopTimers() { clearInterval(chTimer); chTimer = null; clearTimeout(chThink); chThink = null; }

// ---- Auswahl ----------------------------------------------------------------------------------------------------------------
function chSetup() {
  chStopTimers(); chG = null; const o = chOv(), sv = chSv(), bots = chBots(); if (!chV.bot || !bots.find(b => b.tla === chV.bot)) chV.bot = (sv.last && bots.find(b => b.tla === sv.last)) ? sv.last : bots[Math.floor(bots.length / 2)].tla;
  const B = bots.find(b => b.tla === chV.bot), rec = sv.vs[B.tla] || { w: 0, d: 0, l: 0 }, st = CH_STYLE[personaOf(B.d).tag] || CH_STYLE.bal, saved = chLoadSaved();
  const exp = 1 / (1 + Math.pow(10, (B.elo - sv.elo) / 400));
  const TC = [[0, MZ('Keine Uhr', 'No clock')], [3, '3 min'], [5, '5 min'], [10, '10 min'], [15, '15 min']];
  o.innerHTML = `<div class="ch-wrap"><header class="ch-hd"><div class="ch-title"><b>♞ ${MZ('Schach', 'Chess')}</b><small>${MZ('Spiele gegen die F1-Fahrer – jeder hat seine eigene Elo', 'Play against the F1 drivers – each has their own Elo')}</small></div>
    <div class="ch-me"><small>${MZ('Deine Elo', 'Your Elo')}</small><b>${sv.elo}</b><em>${sv.w}-${sv.d}-${sv.l}</em></div><button class="btn" id="chBack" type="button">${MZ('Zurück', 'Back')}</button></header>
    ${saved ? `<div class="ch-resume"><span>♟ ${MZ('Angefangene Partie gegen', 'Unfinished game against')} <b>${saved.bot.first} ${saved.bot.last}</b> (${saved.bot.elo})</span><button class="btn pri" id="chResume" type="button">${MZ('Fortsetzen', 'Resume')}</button><button class="btn" id="chDrop" type="button">${MZ('Verwerfen', 'Discard')}</button></div>` : ''}
    <div class="ch-body"><div class="ch-list">${bots.map(b => { const r = sv.vs[b.tla] || { w: 0, d: 0, l: 0 }; return `<button class="ch-bot${b.tla === B.tla ? ' on' : ''}" data-b="${b.tla}" style="--tc:${b.team.ui}" type="button"><i>${b.num}</i><div><b>${b.first} ${b.last}</b><small>${b.team.short} · ${chLevel(b.elo)}</small></div><span>${b.elo}</span>${r.w ? '<u title="besiegt">✓</u>' : ''}</button>`; }).join('')}</div>
    <div class="ch-card" style="--tc:${B.team.ui}"><div class="ch-av"><i>${B.num}</i></div><h2>${B.first} ${B.last}</h2><p class="mute">${B.team.name} · ${B.nat}</p>
      <div class="ch-elo"><b>${B.elo}</b><span>Elo · ${chLevel(B.elo)}</span></div>
      <div class="ch-bar"><i style="width:${chClamp((B.elo - 400) / 2200 * 100, 4, 100)}%"></i></div>
      <p class="mute">${MZ('Spielstil: ' + st[0], 'Style: ' + st[1])}</p><p class="mute">${MZ('Deine Siegchance (ca.)', 'Your win chance (approx.)')}: <b>${Math.round(exp * 100)}%</b> · ${MZ('Bilanz gegen ihn', 'Your record vs.')}: ${rec.w}-${rec.d}-${rec.l}</p>
      <div class="ch-opt"><span>${MZ('Farbe', 'Colour')}</span><div>${[['w', '♔ ' + MZ('Weiß', 'White')], ['b', '♚ ' + MZ('Schwarz', 'Black')], ['r', '🎲 ' + MZ('Zufall', 'Random')]].map(x => `<button class="pill${sv.col === x[0] ? ' on' : ''}" data-c="${x[0]}" type="button">${x[1]}</button>`).join('')}</div></div>
      <div class="ch-opt"><span>${MZ('Bedenkzeit', 'Time')}</span><div>${TC.map(x => `<button class="pill${sv.tc === x[0] ? ' on' : ''}" data-t="${x[0]}" type="button">${x[1]}</button>`).join('')}</div></div>
      <button class="ch-go" id="chGo" type="button">▶ ${MZ('Partie starten', 'Start game')}</button>
      <p class="mute small">${MZ('Die Elo-Zahlen sind Spielwerte (frei erfunden) und keine echte Schachwertung. Ohne Rücknahmen/Tipps zählt die Partie für deine Elo und bringt Münzen.', 'Elo numbers are fictional game values, not real chess ratings. Games without take-backs/hints count towards your Elo and earn coins.')}</p></div></div></div>`;
  o.querySelector('#chBack').onclick = closeChess;
  o.querySelectorAll('.ch-bot').forEach(b => b.onclick = () => { chV.bot = b.dataset.b; chPlay('tick'); chSetup(); });
  o.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { sv.col = b.dataset.c; chSave(sv); chSetup(); });
  o.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { sv.tc = +b.dataset.t; chSave(sv); chSetup(); });
  o.querySelector('#chGo').onclick = () => { sv.last = B.tla; chSave(sv); chStart(B, sv.col === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : sv.col, sv.tc); };
  if (saved) { o.querySelector('#chResume').onclick = () => chResume(saved); o.querySelector('#chDrop').onclick = () => { store.set('chess.game', ''); chSetup(); }; }
}
function chLoadSaved() { try { const g = JSON.parse(store.get('chess.game', 'null')); if (!g || !g.ucis) return null; const bot = chBots().find(b => b.tla === g.tla); if (!bot) return null; return Object.assign(g, { bot }); } catch (e) { return null; } }

// ---- Partie ------------------------------------------------------------------------------------------------------------------
function chStart(bot, col, tc) { chG = { pos: new ChPos(), ucis: [], sans: [], bot, me: col === 'w' ? 1 : -1, tc, clk: [tc * 60000, tc * 60000], over: null, undos: 0, hints: 0, last: null, hint: null, busy: false, quip: chQuip('start'), t0: Date.now() }; chFlip = chG.me === -1; chSel = null; chRender(); chPersist(); chRunClock(); chMaybeBot(); }
function chResume(s) { chG = { pos: new ChPos(), ucis: [], sans: [], bot: s.bot, me: s.me, tc: s.tc, clk: s.clk || [s.tc * 60000, s.tc * 60000], over: null, undos: s.undos || 0, hints: s.hints || 0, last: null, hint: null, busy: false, quip: chQuip('start'), t0: Date.now() };
  for (const u of s.ucis) { const m = chG.pos.moveFromUci(u); if (!m) break; chG.sans.push(chSAN(chG.pos, m)); chG.pos.make(m); chG.ucis.push(u); } const L = chG.ucis[chG.ucis.length - 1]; if (L) chG.last = [chSqFrom(L.slice(0, 2)), chSqFrom(L.slice(2, 4))];
  chFlip = chG.me === -1; chSel = null; chRender(); chRunClock(); chMaybeBot(); }
function chPersist() { if (!chG || chG.over) { store.set('chess.game', ''); return; } store.set('chess.game', JSON.stringify({ ucis: chG.ucis, tla: chG.bot.tla, me: chG.me, tc: chG.tc, clk: chG.clk, undos: chG.undos, hints: chG.hints })); }
function chRunClock() { clearInterval(chTimer); if (!chG || !chG.tc) return; let last = Date.now(); chTimer = setInterval(() => { if (!chG || chG.over) { clearInterval(chTimer); return; } const n = Date.now(), dt = n - last; last = n; const i = chG.pos.side === 1 ? 0 : 1; chG.clk[i] -= dt; if (chG.clk[i] <= 0) { chG.clk[i] = 0; chFinish({ end: 'time', winner: i === 0 ? -1 : 1 }); return; } const el = document.querySelector(i === 0 ? '#chClkW' : '#chClkB'); if (el) el.textContent = chFmtClock(chG.clk[i]); }, 200); }
function chDests(from) { return chG.pos.legal().filter(m => (m & 127) === from); }
function chRender() {
  const o = chOv(), g = chG, pos = g.pos, B = g.bot, flip = chFlip, b = pos.b, sv = chSv();
  const bottom = flip ? -1 : 1; // Farbe unten
  let sq = ''; const chk = pos.inCheck() ? pos.ksq[pos.side === 1 ? 0 : 1] : -1, dests = chSel != null ? chDests(chSel) : [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const rr = flip ? r : 7 - r, cc = flip ? 7 - c : c, s = rr * 16 + cc, p = b[s], light = (rr + cc) % 2 === 1;
    const dm = dests.find(m => ((m >> 7) & 127) === s), cls = ['chs', light ? 'l' : 'd']; if (s === chSel) cls.push('sel'); if (g.last && (g.last[0] === s || g.last[1] === s)) cls.push('lm'); if (s === chk) cls.push('chk'); if (dm) cls.push(p || (dm >> 17) === 1 ? 'cap' : 'mv'); if (g.hint && (g.hint[0] === s || g.hint[1] === s)) cls.push('hint');
    sq += `<div class="${cls.join(' ')}" data-s="${s}">${c === 0 ? `<em class="rk">${rr + 1}</em>` : ''}${r === 7 ? `<em class="fl">${'abcdefgh'[cc]}</em>` : ''}${p ? `<span class="chp ${p > 0 ? 'w' : 'b'}">${CH_GLY[Math.abs(p)]}</span>` : ''}</div>`;
  }
  // Geschlagene Figuren
  const init = { 1: 8, 2: 2, 3: 2, 4: 2, 5: 1 }, cnt = { 1: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }, '-1': { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } }; let mat = 0;
  for (let s = 0; s < 128; s++) { if (s & 0x88) { s += 7; continue; } const p = b[s]; if (p && Math.abs(p) < 6) { cnt[p > 0 ? 1 : -1][Math.abs(p)]++; mat += (p > 0 ? 1 : -1) * CH_VAL[Math.abs(p)]; } }
  const lost = side => [5, 4, 3, 2, 1].map(t => CH_GLY[t].repeat(Math.max(0, init[t] - cnt[side][t]))).join('');
  const myMat = g.me === 1 ? mat : -mat;
  const status = g.over ? chResultText(g.over) : g.busy ? `${B.first} ${MZ('denkt …', 'is thinking …')}` : pos.inCheck() ? `⚠ ${MZ('Schach!', 'Check!')} ${pos.side === g.me ? MZ('Du bist am Zug.', 'Your move.') : ''}` : pos.side === g.me ? MZ('Du bist am Zug.', 'Your move.') : `${B.first} ${MZ('ist am Zug.', 'to move.')}`;
  const pairs = []; for (let i = 0; i < g.sans.length; i += 2) pairs.push(`<li><i>${i / 2 + 1}.</i><span>${g.sans[i]}</span><span>${g.sans[i + 1] || ''}</span></li>`);
  const topSide = -bottom, clk = (side) => g.tc ? `<b class="ch-clk${pos.side === side && !g.over ? ' run' : ''}" id="${side === 1 ? 'chClkW' : 'chClkB'}">${chFmtClock(g.clk[side === 1 ? 0 : 1])}</b>` : '';
  const pl = (isBot, side) => `<div class="ch-pl${isBot ? ' bot' : ''}" style="--tc:${isBot ? B.team.ui : '#ffd60a'}"><i>${isBot ? B.num : '★'}</i><div><b>${isBot ? B.first + ' ' + B.last : MZ('Du', 'You')}</b><small>${isBot ? B.elo + ' Elo' : sv.elo + ' Elo'} · <span class="cap">${lost(side === 1 ? -1 : 1) ? '' : ''}${lost(side === 1 ? 1 : -1)}</span>${(isBot ? -myMat : myMat) > 0 && (isBot ? myMat < 0 : myMat > 0) ? ` +${Math.abs(myMat) / 100}` : ''}</small></div>${clk(side)}</div>`;
  o.innerHTML = `<div class="ch-wrap ch-game"><header class="ch-hd"><div class="ch-title"><b>♞ ${MZ('Schach', 'Chess')}</b><small>${g.over ? '' : (g.undos || g.hints) ? MZ('Ungewertet (Rücknahme/Tipp genutzt)', 'Unrated (take-back/hint used)') : MZ('Gewertete Partie', 'Rated game')}</small></div><button class="btn" id="chMenu" type="button">${MZ('Menü', 'Menu')}</button></header>
    <div class="ch-main"><div class="ch-boardcol">${pl(true, topSide)}<div class="chb${g.over ? ' over' : ''}" id="chBoard">${sq}</div>${pl(false, bottom)}</div>
    <aside class="ch-side"><div class="ch-status${pos.inCheck() && !g.over ? ' warn' : ''}">${status}</div><div class="ch-bubble" style="--tc:${B.team.ui}"><i>${B.num}</i><p>${g.quip || ''}</p></div>
      <ol class="ch-moves" id="chMoves">${pairs.join('') || `<li class="mute">${MZ('Noch keine Züge', 'No moves yet')}</li>`}</ol>
      <div class="ch-btns"><button class="btn" id="chHint" type="button" ${g.over || g.busy ? 'disabled' : ''}>💡 ${MZ('Tipp', 'Hint')}</button><button class="btn" id="chUndo" type="button" ${g.over || g.busy || g.sans.length < 2 || g.tc ? 'disabled' : ''}>↶ ${MZ('Zurück', 'Undo')}</button><button class="btn" id="chFlip" type="button">⇅ ${MZ('Drehen', 'Flip')}</button><button class="btn" id="chDraw" type="button" ${g.over || g.busy ? 'disabled' : ''}>½ ${MZ('Remis', 'Draw')}</button><button class="btn danger" id="chRes" type="button" ${g.over ? 'disabled' : ''}>🏳 ${MZ('Aufgeben', 'Resign')}</button>${g.over ? `<button class="btn pri" id="chAgain" type="button">${MZ('Neue Partie', 'New game')}</button>` : ''}</div></aside></div></div>`;
  o.querySelector('#chMenu').onclick = () => { if (g.over) chSetup(); else chPause(); };
  o.querySelectorAll('.chs').forEach(el => el.onclick = () => chClick(+el.dataset.s));
  const mv = o.querySelector('#chMoves'); if (mv) mv.scrollTop = mv.scrollHeight;
  o.querySelector('#chFlip').onclick = () => { chFlip = !chFlip; chRender(); };
  o.querySelector('#chHint').onclick = chHint; o.querySelector('#chUndo').onclick = chUndo; o.querySelector('#chDraw').onclick = chDraw; o.querySelector('#chRes').onclick = () => chConfirm(MZ('Wirklich aufgeben?', 'Really resign?'), () => chFinish({ end: 'resign', winner: -g.me }));
  const ag = o.querySelector('#chAgain'); if (ag) ag.onclick = chSetup;
}
function chPause() { const m = el('div', 'ch-modal', `<div class="ch-mbox"><h3>${MZ('Partie läuft', 'Game in progress')}</h3><p>${MZ('Die Partie wird gespeichert, du kannst sie später fortsetzen.', 'The game is saved – you can resume it later.')}</p><div class="ch-btns"><button class="btn" id="mpC" type="button">${MZ('Weiterspielen', 'Keep playing')}</button><button class="btn pri" id="mpS" type="button">${MZ('Speichern & Menü', 'Save & menu')}</button></div></div>`); chOv().appendChild(m); m.querySelector('#mpC').onclick = () => m.remove(); m.querySelector('#mpS').onclick = () => { m.remove(); chPersist(); chStopTimers(); chG = null; chSetup(); }; }
function chConfirm(txt, fn) { const m = el('div', 'ch-modal', `<div class="ch-mbox"><h3>${txt}</h3><div class="ch-btns"><button class="btn" id="cmN" type="button">${MZ('Abbrechen', 'Cancel')}</button><button class="btn pri" id="cmY" type="button">${MZ('Ja', 'Yes')}</button></div></div>`); chOv().appendChild(m); m.querySelector('#cmN').onclick = () => m.remove(); m.querySelector('#cmY').onclick = () => { m.remove(); fn(); }; }

function chClick(s) {
  const g = chG; if (!g || g.over || g.busy || g.pos.side !== g.me) return; const p = g.pos.b[s];
  if (chSel != null) { const ms = chDests(chSel).filter(m => ((m >> 7) & 127) === s); if (ms.length) { if (ms.length > 1) { chPromo(ms); return; } chMove(ms[0]); return; } }
  if (p && (p > 0) === (g.me > 0)) { chSel = s; g.hint = null; chPlay('tick'); } else chSel = null; chRender();
}
function chPromo(ms) {
  const m = el('div', 'ch-modal', `<div class="ch-mbox"><h3>${MZ('Umwandlung', 'Promotion')}</h3><div class="ch-promo">${ms.map(x => `<button class="chp ${chG.me > 0 ? 'w' : 'b'}" data-m="${x}" type="button">${CH_GLY[(x >> 14) & 7]}</button>`).join('')}</div></div>`); chOv().appendChild(m);
  m.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { m.remove(); chMove(+b.dataset.m); });
}
function chMove(m) {
  const g = chG, pos = g.pos, cap = pos.b[(m >> 7) & 127] || (m >> 17) === 1; g.hint = null;
  const san = chSAN(pos, m), u = chUci(m); pos.make(m); g.ucis.push(u); g.sans.push(san); g.last = [m & 127, (m >> 7) & 127]; chSel = null; chPlay(cap ? 'confirm' : 'tick');
  const mine = pos.side !== g.me; if (!mine) { if (/[+#]/.test(san)) g.quip = chQuip('chk'); else if (cap) g.quip = chQuip('cap'); }
  const st = pos.status(); chPersist(); if (st) { chRender(); chFinish(st); return; } chRender(); chMaybeBot();
}
function chMaybeBot() {
  const g = chG; if (!g || g.over || g.pos.side === g.me) return; g.busy = true; chRender();
  const t0 = Date.now(); clearTimeout(chThink);
  chThink = setTimeout(() => {
    if (chG !== g || g.over) return; const r = chBotMove(g.pos, g.bot.elo), wait = Math.max(0, 500 - (Date.now() - t0));
    chThink = setTimeout(() => { if (chG !== g || g.over) return; g.busy = false; if (r.move) chMove(r.move); else { const st = g.pos.status(); if (st) chFinish(st); } }, wait);
  }, 60);
}
function chHint() { const g = chG; if (!g || g.over || g.busy || g.pos.side !== g.me) return; const S = new ChSearch(g.pos), r = S.go(5, 600); if (r.move) { g.hint = [r.move & 127, (r.move >> 7) & 127]; g.hints++; chSel = null; g.quip = MZ('Das Team funkt dir einen Tipp …', 'Your engineer radios a tip …'); chPersist(); chRender(); } }
function chUndo() { const g = chG; if (!g || g.over || g.busy || g.sans.length < 2 || g.tc) return; const n = g.pos.side === g.me ? 2 : 1; for (let i = 0; i < n && g.ucis.length; i++) { g.pos.unmake(); g.ucis.pop(); g.sans.pop(); } g.undos++; const L = g.ucis[g.ucis.length - 1]; g.last = L ? [chSqFrom(L.slice(0, 2)), chSqFrom(L.slice(2, 4))] : null; g.hint = null; chSel = null; chPersist(); chRender(); }
function chDraw() {
  const g = chG; if (!g || g.over || g.busy) return; const pos = g.pos; let ev = chEval(pos); if (pos.side === g.me) ev = -ev; // Bewertung aus Sicht des Bots
  const ok = g.sans.length >= 24 && ev <= 40 || g.bot.elo < 1100 && Math.random() < 0.5 && ev <= 150;
  if (ok) chFinish({ end: 'agreed', winner: 0 }); else { g.quip = MZ('Remis? Nein – ich fahre weiter!', 'A draw? No – I keep pushing!'); chRender(); }
}
function chResultText(r) {
  const g = chG, w = r.winner === 0 ? '½-½' : r.winner === 1 ? '1-0' : '0-1', me = r.winner === g.me ? 'win' : r.winner === 0 ? 'draw' : 'lose';
  const why = { mate: MZ('Schachmatt', 'Checkmate'), stalemate: MZ('Patt', 'Stalemate'), fifty: MZ('50-Züge-Regel', 'Fifty-move rule'), rep: MZ('Dreifache Stellungswiederholung', 'Threefold repetition'), material: MZ('Ungenügendes Material', 'Insufficient material'), resign: MZ('Aufgabe', 'Resignation'), time: MZ('Zeit', 'Time'), agreed: MZ('Remis vereinbart', 'Draw agreed') }[r.end] || '';
  return `${w} · ${why} · ${me === 'win' ? MZ('Du gewinnst!', 'You win!') : me === 'lose' ? MZ('Du verlierst.', 'You lose.') : MZ('Unentschieden.', 'Draw.')}`;
}
function chFinish(r) {
  const g = chG; if (!g || g.over) return; g.over = r; g.busy = false; chStopTimers(); clearTimeout(chThink); chSel = null; chPersist();
  const sv = chSv(), me = r.winner === g.me ? 1 : r.winner === 0 ? 0.5 : 0, B = g.bot, rated = !g.undos && !g.hints && g.ucis.length >= 8, k = sv.g < 20 ? 40 : 24, exp = 1 / (1 + Math.pow(10, (B.elo - sv.elo) / 400)), dElo = rated ? Math.round(k * (me - exp)) : 0;
  const rec = sv.vs[B.tla] = sv.vs[B.tla] || { w: 0, d: 0, l: 0 }; if (me === 1) { sv.w++; rec.w++; } else if (me === 0.5) { sv.d++; rec.d++; } else { sv.l++; rec.l++; } sv.g++;
  if (rated) { sv.elo = Math.max(100, sv.elo + dElo); sv.best = Math.max(sv.best, sv.elo); }
  const coins = rated ? Math.round(B.elo * (me === 1 ? 3 : me === 0.5 ? 1.2 : 0.3) / 100) * 100 : 0, xp = rated ? Math.round(30 + B.elo / 25 * (me === 1 ? 1.5 : me === 0.5 ? 1 : 0.5)) : 0;
  chSave(sv); g.quip = chQuip(me === 1 ? 'lose' : me === 0.5 ? 'draw' : 'win');
  if (coins) { try { ecoAdd(coins, 'eco_chess', MZ('Schach gegen ', 'Chess vs ') + B.last); } catch (e) { /* ohne Wirtschaft */ } }
  if (xp) { try { metaXP(xp, 'chess'); } catch (e) { /* ohne Meta */ } }
  try { if (typeof metaEvent === 'function') metaEvent('chess', { win: me === 1, draw: me === 0.5, elo: B.elo, rated }); } catch (e) { /* optional */ }
  chPlay('confirm'); chRender();
  const m = el('div', 'ch-modal', `<div class="ch-mbox big ${me === 1 ? 'win' : me === 0.5 ? 'draw' : 'lose'}"><small>${chResultText(r)}</small><h2>${me === 1 ? MZ('SIEG', 'VICTORY') : me === 0.5 ? MZ('REMIS', 'DRAW') : MZ('NIEDERLAGE', 'DEFEAT')}</h2>
    <p>${B.first} ${B.last} · ${B.elo} Elo</p>${rated ? `<div class="ch-res"><div><small>${MZ('Deine Elo', 'Your Elo')}</small><b>${sv.elo} <em class="${dElo >= 0 ? 'up' : 'dn'}">${dElo >= 0 ? '+' : ''}${dElo}</em></b></div>${coins ? `<div><small>${MZ('Münzen', 'Coins')}</small><b>🪙 +${coins.toLocaleString()}</b></div>` : ''}${xp ? `<div><small>XP</small><b>+${xp}</b></div>` : ''}</div>` : `<p class="mute">${MZ('Ungewertete Partie – keine Elo-Änderung, keine Münzen.', 'Unrated game – no Elo change, no coins.')}</p>`}
    <div class="ch-btns"><button class="btn" id="rvB" type="button">${MZ('Brett ansehen', 'View board')}</button><button class="btn pri" id="rvN" type="button">${MZ('Neue Partie', 'New game')}</button></div></div>`);
  chOv().appendChild(m); m.querySelector('#rvB').onclick = () => m.remove(); m.querySelector('#rvN').onclick = () => { m.remove(); chSetup(); };
}

// ---- Eintrag im Hauptmenü ------------------------------------------------------------------------------------------------
(function () {
  try {
    I18N.de.m_chess = 'Schach'; I18N.de.m_chess_d = 'Echtes Schach gegen alle 22 F1-Fahrer – jeder Bot hat seine eigene Elo-Zahl. Höhere Elo = stärkerer Gegner.'; I18N.en.m_chess = 'Chess'; I18N.en.m_chess_d = 'Real chess against all 22 F1 drivers – every bot has its own Elo. Higher Elo = stronger opponent.';
    I18N.de.eco_chess = 'Schach'; I18N.en.eco_chess = 'Chess';
    if (typeof MODE_LIST !== 'undefined' && MODE_LIST.indexOf('chess') < 0) { MODE_LIST.splice(Math.max(0, MODE_LIST.indexOf('tut')), 0, 'chess'); MODE_ICON.chess = '♞'; MODE_HANDLERS.chess = () => openChess(); }
  } catch (e) { /* Registrierung später */ }
})();
