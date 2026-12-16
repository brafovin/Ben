// ---- MEGA-Update: Spielerzentrale (Profil, Daily, Quests, Level, VIP, Events, Erfolge, Statistik, Coin-Shop), Vorschau, Hauptmenü-Anbindung -------------------
Object.assign(I18N.de, { eco_levelup: 'Level-Belohnung', eco_quest: 'Mission', eco_daily: 'Tägliche Belohnung', eco_ach: 'Erfolg', eco_pay: 'Coin-Kauf', eco_arena: 'Arena', rar_limited: 'Limited', rar_collector: 'Secret',
  cat_skin: 'Skins', cat_outfit: 'Outfits', cat_pet: 'Haustiere', cat_comp: 'Begleiter', cat_emote: 'Emotes', cat_fx: 'Effekte', sec_skins: 'Skins & Outfits', sec_pets: 'Haustiere & Begleiter', sec_fun: 'Emotes & Effekte', sec_limited: 'Limited',
  shop_lim_empty: 'Gerade läuft kein Event mit limitierten Gegenständen.', shop_preview: 'Vorschau', shop_vip_need: 'Erst ab {t} verfügbar',
  eco_note: 'Coins verdienst du durch Rennen, Missionen und Erfolge. Im Coin-Shop kannst du zusätzlich Pakete kaufen (Testmodus ohne echte Zahlung, solange kein Zahlungsanbieter eingerichtet ist).', eco_goal_note: 'Coins verdienst du durch Rennen, Missionen und Sponsoren. Teure Sammlungen brauchen viele gute Ergebnisse. Im Coin-Shop kannst du Pakete kaufen (Testmodus, solange kein Zahlungsanbieter eingerichtet ist).',
  m_arena: 'Arena', m_arena_d: 'Zehn Spielmodi: Ranked, Endless, Hardcore, Team, 1v1, Turnier, Survival, Challenge, Event, Training.', m_hubn: 'Zentrale' });
Object.assign(I18N.en, { eco_levelup: 'Level reward', eco_quest: 'Quest', eco_daily: 'Daily reward', eco_ach: 'Achievement', eco_pay: 'Coin purchase', eco_arena: 'Arena', rar_limited: 'Limited', rar_collector: 'Secret',
  cat_skin: 'Skins', cat_outfit: 'Outfits', cat_pet: 'Pets', cat_comp: 'Companions', cat_emote: 'Emotes', cat_fx: 'Effects', sec_skins: 'Skins & outfits', sec_pets: 'Pets & companions', sec_fun: 'Emotes & effects', sec_limited: 'Limited',
  shop_lim_empty: 'No event with limited items is running right now.', shop_preview: 'Preview', shop_vip_need: 'Available from {t}',
  eco_note: 'You earn coins from races, quests and achievements. The coin shop sells extra packs (test mode without real payment until a payment provider is set up).', eco_goal_note: 'You earn coins from races, quests and sponsors. Expensive collections need many good results. The coin shop sells packs (test mode until a payment provider is set up).',
  m_arena: 'Arena', m_arena_d: 'Ten game modes: Ranked, Endless, Hardcore, Team, 1v1, Tournament, Survival, Challenge, Event, Practice.', m_hubn: 'Hub' });
['fr', 'es', 'it', 'nl', 'pt', 'br'].forEach(l => { if (I18N[l]) { delete I18N[l].eco_note; delete I18N[l].eco_goal_note; } });
// ---- Rahmen ---------------------------------------------------------------------------------------------------------------------------------
let hTab = 'home';
const HTABS = [['home', '👤', 'Profil', 'Profile'], ['daily', '🎁', 'Täglich', 'Daily'], ['quests', '📜', 'Missionen', 'Quests'], ['level', '⭐', 'Level', 'Level'], ['vip', '👑', 'VIP', 'VIP'], ['events', '🌍', 'Events', 'Events'], ['ach', '🏅', 'Erfolge', 'Achievements'], ['stats', '📊', 'Statistik', 'Stats'], ['coins', '🪙', 'Coin-Shop', 'Coin shop']];
const hubOv = () => { let o = $('#metaOv'); if (!o) { o = el('div', 'ov'); o.id = 'metaOv'; document.body.appendChild(o); } return o; };
function openHub(tab) { hTab = HTABS.some(t => t[0] === tab) ? tab : 'home'; const o = hubOv(); o.hidden = false; o.className = 'ov hubov'; questsEnsure(); renderHub(); }
function closeHub() { const o = $('#metaOv'); if (o) { o.hidden = true; o.innerHTML = ''; } if (scr === 'main') renderMain(); }
function renderHub() {
  const o = hubOv(); if (o.hidden) return; const li = lvlInfo(meta().xp), dq = dailyState().can, qd = [...meta().q.d.list, ...meta().q.w.list].filter(q => q.done && !q.got).length;
  o.innerHTML = `<div class="hubwrap"><header class="ecohd"><div class="brand">Grand<i>·</i>Prix</div><div class="lvlchip" id="hbLv"><b>Lv ${li.lvl}</b><div class="xpbar"><i style="width:${li.max ? 100 : Math.round(100 * li.cur / li.need)}%"></i></div></div><div class="bal" id="balChip"><small>${tr('eco_coins')}</small><b>${fmtCoins(eco().bal)}</b></div><button class="btn" id="hbBack" type="button">${tr('btn_back')}</button></header>
    <div class="hubbody"><nav class="hubnav">${HTABS.map(t => `<button class="hbtn${hTab === t[0] ? ' on' : ''}" data-t="${t[0]}" type="button"><i>${t[1]}</i><b>${MZ(t[2], t[3])}</b>${t[0] === 'daily' && dq ? '<em class="dot"></em>' : ''}${t[0] === 'quests' && qd ? `<em class="cnt">${qd}</em>` : ''}</button>`).join('')}</nav><section class="hubmain" id="hubMain"></section></div></div>`;
  o.querySelectorAll('.hbtn').forEach(b => b.onclick = () => { hTab = b.dataset.t; Aud.ui('tick'); renderHub(); });
  $('#hbBack').onclick = closeHub; $('#hbLv').onclick = () => { hTab = 'level'; renderHub(); };
  HUBR[hTab]($('#hubMain'));
}
const barHtml = (p, t, cls) => `<div class="pbar${cls ? ' ' + cls : ''}"><i style="width:${Math.min(100, Math.round(100 * p / Math.max(1, t)))}%"></i><span>${fmtN(p)} / ${fmtN(t)}</span></div>`;
const itemChip = id => { const it = CAT[id]; return it ? `<span class="rar" style="--rc:${RARITY[it.r]}">${tr('rar_' + it.r)}</span> ${itName(it)}` : ''; };
const HUBR = {};
// ---- Profil -------------------------------------------------------------------------------------------------------------------------------------
HUBR.home = function (b) {
  const m = meta(), li = lvlInfo(m.xp), s = m.st, lg = leagueOf(), l = typeof lifeGet === 'function' ? lifeGet() : { sec: 0 }, tier = vipTier(), fd = typeof fmtDur === 'function' ? fmtDur : n => Math.round(n / 60) + ' min';
  const cell = (k, v) => `<div class="pc"><small>${k}</small><b>${v}</b></div>`, eqs = ['skin', 'outfit', 'pet', 'comp', 'emote', 'fx', 'frame'];
  const rare = ACH.filter(a => m.ach[a.id] && a.c >= 100000);
  b.innerHTML = `<div class="prof"><div class="pcard"><div class="avwrap"><canvas id="pvAv" width="300" height="340"></canvas><div class="emoteb" id="emoteB"></div></div>
      <input id="pName" class="pname" maxlength="18" placeholder="${MZ('Spielername', 'Player name')}" value="${(m.prof.name || '').replace(/"/g, '')}" style="${nameCol() ? 'color:' + nameCol() : ''}">
      <div class="pbadges"><span class="bd" style="--c:${lg.col}">${MZ(lg.de, lg.en)}</span>${tier ? `<span class="bd" style="--c:${VIP_T[tier - 1].col}">👑 ${vipName(tier)}</span>` : ''}<span class="bd">Lv ${li.lvl} · ${lvlTitle(li.lvl)}</span></div>
      <div class="xpline">${li.max ? 'MAX' : barHtml(li.cur, li.need)}</div><div class="bgsel">${[0, 1, 2, 3, 4].map(i => `<button type="button" class="bgd b${i}${m.prof.bg === i ? ' on' : ''}" data-b="${i}" aria-label="bg ${i + 1}"></button>`).join('')}</div>
      <div class="btns"><button class="btn" id="pvGar" type="button">${tr('m_garage')}</button><button class="btn" id="pvShop" type="button">${tr('m_shop')}</button></div></div>
    <div class="pright"><h3>${MZ('Statistiken', 'Statistics')}</h3><div class="pgrid">${cell(MZ('Siege', 'Wins'), s.wins)}${cell(MZ('Niederlagen', 'Losses'), s.losses)}${cell(MZ('Rennen', 'Races'), s.races)}${cell('Podien', s.pods)}${cell('Pole', s.poles)}${cell(MZ('Runden', 'Laps'), fmtN(s.laps))}${cell(MZ('Überholmanöver', 'Overtakes'), fmtN(s.overs))}${cell(MZ('Spielzeit', 'Play time'), fd(l.sec || 0))}${cell(MZ('Siegquote', 'Win rate'), s.races ? Math.round(100 * s.wins / s.races) + '%' : '–')}${cell('Ranked RP', m.rank.rp)}${cell(MZ('Erfolge', 'Achievements'), Object.keys(m.ach).length + '/' + ACH.length)}${cell(MZ('Login-Serie', 'Login streak'), m.daily.streak)}</div>
      <h3>${MZ('Ausgerüstet', 'Equipped')}</h3><div class="peq">${eqs.map(c => { const it = c === 'frame' ? (ecoX().eq.frame && CAT[ecoX().eq.frame]) : eqIt(c); return `<div class="pe" data-c="${c}"><div class="th"></div><small>${CAT_ICON[c] || '🖼'} ${c === 'frame' ? MZ('Rahmen', 'Frame') : catLabel(c)}</small><b>${it ? itName(it) : '—'}</b></div>`; }).join('')}</div>
      <h3>${MZ('Seltene Erfolge', 'Rare achievements')}</h3><div class="prare">${rare.length ? rare.map(a => `<span class="bd gold">🏅 ${MZ(a.de, a.en)}</span>`).join('') : `<span class="mute">${MZ('Noch keine seltenen Erfolge.', 'No rare achievements yet.')}</span>`}</div></div></div>`;
  const cv = $('#pvAv'); metaAnimate(cv, null, (g, w, h, t) => drawAvatar(g, w, h, t));
  b.querySelectorAll('.pe').forEach(p => { const c = p.dataset.c, it = c === 'frame' ? (ecoX().eq.frame && CAT[ecoX().eq.frame]) : eqIt(c); if (it) p.querySelector('.th').appendChild(itemThumb(it, 90)); p.onclick = () => { if (c === 'emote' && it) playEmote(it); else openEco('shop'); if (c !== 'emote') shopSec = ({ skin: 'skins', outfit: 'skins', pet: 'pets', comp: 'pets', fx: 'fun', frame: 'acc' })[c] || 'skins'; }; });
  $('#pName').oninput = e => { m.prof.name = e.target.value.slice(0, 18); metaSave(); };
  b.querySelectorAll('.bgd').forEach(d => d.onclick = () => { m.prof.bg = +d.dataset.b; metaSave(); renderHub(); });
  $('#pvGar').onclick = () => { closeHubQuiet(); openEco('garage'); }; $('#pvShop').onclick = () => { closeHubQuiet(); openEco('shop'); };
};
const closeHubQuiet = () => { const o = $('#metaOv'); if (o) { o.hidden = true; o.innerHTML = ''; } };
function playEmote(it) { const e = $('#emoteB'); if (!e) return; e.innerHTML = ''; const c = metaThumb(it, 120, 0.4); c.className = 'emo'; e.appendChild(c); try { Aud.ui('confirm'); } catch (x) { /* */ } setTimeout(() => { if (c.isConnected) c.remove(); }, 2600); }
// ---- Tägliche Belohnung ---------------------------------------------------------------------------------------------------------------------------
function boxOpen(out) {
  const ov = el('div', 'buyov boxov'); ov.innerHTML = `<div class="gbox"><div class="lid"></div><div class="bx"></div><div class="glow"></div></div>`; document.body.appendChild(ov); try { Aud.ui('whoosh'); } catch (e) { /* */ }
  setTimeout(() => { ov.remove(); const it = out.item && CAT[out.item]; metaPop({ kicker: MZ('TÄGLICHE BELOHNUNG', 'DAILY REWARD'), title: MZ('Tag ', 'Day ') + (out.idx + 1), col: it ? RARITY[it.r] : '#ffd60a', cls: it ? 'r-' + it.r : '', fx: it ? 160 : 70, html: `<div class="rwlist"><div>🪙 +${fmtCoins(out.coins)}</div>${it ? `<div class="rwit" id="rwTh"></div><div>${itemChip(it.id)}</div>` : ''}${out.weekly ? `<div>🎉 ${MZ('Wochenbonus inklusive!', 'Weekly bonus included!')}</div>` : ''}</div>`, after: () => { if ($('#metaOv') && !$('#metaOv').hidden) renderHub(); } }); setTimeout(() => { const t = $('#rwTh'); if (t && it) t.appendChild(itemThumb(it, 160)); }, 350); }, 1500);
}
HUBR.daily = function (b) {
  const st = dailyState(), m = meta(), vt = vipTier(), vc = vt && m.vip.lastDaily !== dKey();
  b.innerHTML = `<h2>🎁 ${MZ('Tägliche Belohnungen', 'Daily rewards')}</h2><p class="mute">${MZ('Login-Serie', 'Login streak')}: <b>${st.can ? st.streak : m.daily.streak}</b> ${MZ('Tage', 'days')} · ${MZ('Bester Wert', 'Best')}: ${m.st.streakBest}. ${MZ('Verpasst du einen Tag, beginnt die Serie von vorn.', 'Miss a day and the streak starts over.')}</p>
    <div class="dgrid">${DAILY.map((r, i) => { const cur = st.can ? st.nextIdx : ((m.daily.streak - 1) % 7), claimed = st.can ? i < st.nextIdx : i <= cur, today = st.can && i === st.nextIdx; return `<div class="dcard${claimed ? ' got' : ''}${today ? ' today' : ''}${r.box ? ' box ' + r.box : ''}"><small>${MZ('Tag', 'Day')} ${i + 1}</small><div class="di">${r.box ? '🎁' : '🪙'}</div><b>${fmtN(r.c)}</b>${r.box ? `<em>${r.box === 'rare' ? 'Rare+' : r.box === 'epic' ? 'Epic+' : 'Legendary+'} ${MZ('Box', 'box')}</em>` : '<em>&nbsp;</em>'}${i === 6 ? `<em>+50.000 ${MZ('Wochenbonus', 'weekly bonus')}</em>` : ''}${claimed ? '<span class="ck">✓</span>' : ''}</div>`; }).join('')}</div>
    <div class="btns"><button class="btn pri big" id="dClaim" type="button"${st.can ? '' : ' disabled'}>${st.can ? '🎁 ' + MZ('Belohnung abholen', 'Claim reward') : MZ('Heute schon abgeholt – morgen wieder!', 'Claimed today – come back tomorrow!')}</button></div>
    <h3>👑 ${MZ('VIP-Tagesgeschenk', 'VIP daily gift')}</h3><p class="mute">${vt ? MZ('Jeden Tag ein kosmetisches Geschenk für VIP-Mitglieder.', 'A free cosmetic gift every day for VIP members.') : MZ('Ab VIP Bronze gibt es täglich ein kosmetisches Geschenk.', 'From VIP Bronze you get a free cosmetic gift each day.')}</p><button class="btn" id="vClaim" type="button"${vc ? '' : ' disabled'}>👑 ${vc ? MZ('Abholen', 'Claim') : vt ? MZ('Heute abgeholt', 'Claimed today') : MZ('Gesperrt', 'Locked')}</button>`;
  $('#dClaim').onclick = () => { const out = claimDaily(); if (out) { boxOpen(out); setTimeout(() => { if (typeof metaRefreshChrome === 'function') metaRefreshChrome(); }, 100); } };
  $('#vClaim').onclick = () => { const r = claimVipDaily(); if (r) { metaPop({ kicker: 'VIP', title: MZ('VIP-Tagesgeschenk', 'VIP daily gift'), col: VIP_T[vt - 1].col, fx: 80, html: r.item ? `<div class="rwlist"><div class="rwit" id="rwTh2"></div><div>${itemChip(r.item)}</div></div>` : `<div class="rwlist"><div>🪙 +${fmtCoins(r.coins)}</div></div>`, after: renderHub }); setTimeout(() => { const t = $('#rwTh2'); if (t && r.item) t.appendChild(itemThumb(CAT[r.item], 160)); }, 350); } };
};
// ---- Quests ----------------------------------------------------------------------------------------------------------------------------------------
const untilMid = () => { const n = new Date(), e = new Date(n); e.setHours(24, 0, 0, 0); const ms = e - n; return Math.floor(ms / 36e5) + ' h ' + Math.floor(ms % 36e5 / 6e4) + ' min'; };
const untilMon = () => { const n = new Date(), e = new Date(n); e.setDate(n.getDate() + ((8 - n.getDay()) % 7 || 7)); e.setHours(0, 0, 0, 0); const ms = e - n; return Math.floor(ms / 864e5) + MZ(' T ', ' d ') + Math.floor(ms % 864e5 / 36e5) + ' h'; };
HUBR.quests = function (b) {
  questsEnsure(); const m = meta(), card = (q, k) => `<div class="qcard${q.got ? ' got' : ''}"><div class="qt"><b>${qText(q)}</b><small>🪙 ${fmtN(q.rw)} · ⭐ ${q.xp} XP</small></div>${barHtml(q.p, q.t, q.done ? 'ok' : '')}<button class="btn${q.done && !q.got ? ' pri' : ''}" data-k="${k}" data-q="${q.id}" type="button"${q.done && !q.got ? '' : ' disabled'}>${q.got ? '✓' : MZ('Abholen', 'Claim')}</button></div>`, wi = weeklyItem(m.q.w.week);
  b.innerHTML = `<h2>📜 ${MZ('Tägliche Aufgaben', 'Daily quests')}</h2><p class="mute">${MZ('Neue Aufgaben in', 'New quests in')} ${untilMid()} · ${MZ('Alle erledigt: Bonus 10.000 Coins', 'All done: bonus 10,000 coins')}</p>${m.q.d.list.map(q => card(q, 'd')).join('')}
    <h2>🗓 ${MZ('Wöchentliche Missionen', 'Weekly missions')}</h2><p class="mute">${MZ('Neue Missionen in', 'New missions in')} ${untilMon()}</p>${m.q.w.list.map(q => card(q, 'w')).join('')}
    <div class="wkit"><h3>🎁 ${MZ('Wochen-Exklusiv-Item', 'Weekly exclusive item')}</h3>${wi ? `<div class="th" id="wkTh"></div><p>${itemChip(wi.id)} ${m.q.w.item || eco().own[wi.id] ? '✓' : ''}</p><p class="mute small">${MZ('Schließe alle drei Wochenmissionen ab, um dieses kosmetische Item zu erhalten.', 'Complete all three weekly missions to receive this cosmetic item.')}</p>` : ''}</div>`;
  if (wi) $('#wkTh').appendChild(itemThumb(wi, 150));
  b.querySelectorAll('[data-q]').forEach(x => x.onclick = () => { claimQuest(x.dataset.k, x.dataset.q); renderHub(); });
};
// ---- Level -------------------------------------------------------------------------------------------------------------------------------------------
HUBR.level = function (b) {
  const m = meta(), li = lvlInfo(m.xp), rows = [];
  for (let l = 2; l <= MAX_LVL; l++) { const r = lvlReward(l), got = l <= li.lvl; rows.push(`<tr class="${got ? 'got' : ''}${l === li.lvl + 1 ? ' next' : ''}"><td>${l}</td><td>${lvlTitle(l)}</td><td>${r.coins ? '🪙 ' + fmtN(r.coins) : ''}${r.item && CAT[r.item] ? ' · ' + itemChip(r.item) : ''}${r.special ? ' ⭐' : ''}</td><td>${got ? '✓' : ''}</td></tr>`); }
  b.innerHTML = `<h2>⭐ Level ${li.lvl} <small>${lvlTitle(li.lvl)}</small></h2>${li.max ? '<p>MAX</p>' : barHtml(li.cur, li.need)}<p class="mute">${fmtN(m.xp)} XP ${MZ('gesamt', 'total')}. ${MZ('XP bekommst du für Rennen, Missionen, Erfolge und die tägliche Belohnung.', 'You earn XP from races, quests, achievements and the daily reward.')}</p>
    <div class="tblwrap lvl"><table class="tbl"><thead><tr><th>Level</th><th>${MZ('Titel', 'Title')}</th><th>${MZ('Belohnung', 'Reward')}</th><th></th></tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
  const nx = b.querySelector('tr.next'); if (nx) nx.scrollIntoView({ block: 'center' });
};
// ---- VIP ------------------------------------------------------------------------------------------------------------------------------------------------
HUBR.vip = function (b) {
  const m = meta(), t = vipTier(), nxt = VIP_T[t], pts = Math.round(m.vip.pts);
  b.innerHTML = `<h2>👑 ${vipName(t)}</h2>${nxt ? barHtml(pts, nxt.pts, 'vip') + `<p class="mute">${MZ('Noch', 'Still')} ${fmtN(nxt.pts - pts)} ${MZ('VIP-Punkte bis', 'VIP points to')} ${MZ(nxt.de, nxt.en)}</p>` : '<p>MAX</p>'}
    <div class="vtiers">${VIP_T.map((v, i) => `<div class="vt${t > i ? ' got' : ''}" style="--c:${v.col}"><b>${MZ(v.de, v.en)}</b><small>${fmtN(v.pts)} ${MZ('Punkte', 'points')}</small><span>${t > i ? '✓' : '🔒'}</span></div>`).join('')}</div>
    <p class="mute">${MZ('VIP-Punkte sammelst du durch Käufe: 1 Punkt je 10.000 ausgegebene Coins im Shop und 10 Punkte je Euro im Coin-Shop. VIP bringt nur Kosmetik – keine Vorteile im Rennen.', 'You earn VIP points by buying: 1 point per 10,000 coins spent in the shop and 10 points per euro in the coin shop. VIP is cosmetic only – no racing advantage.')}</p>
    <h3>${MZ('Vorteile', 'Perks')}</h3><ul class="perks"><li>🎨 ${MZ('Besondere Namensfarbe (je Stufe)', 'Special name colour (per tier)')}</li><li>🖼 ${MZ('Exklusive Profilrahmen', 'Exclusive profile frames')}</li><li>💬 ${MZ('VIP-Emotes und VIP-Effekte', 'VIP emotes and effects')}</li><li>🎁 ${MZ('Tägliches kosmetisches Geschenk', 'Daily cosmetic gift')}</li></ul>
    <h3>${MZ('VIP-Gegenstände', 'VIP items')}</h3><div class="shopgrid" id="vipGrid"></div>`;
  const g = $('#vipGrid'); META_ITEMS.filter(i => i.vip || (i.id || '').startsWith('m_vipf')).sort((a, c) => a.vip - c.vip).forEach((it, i) => { const c = shopCard(it, { id: it.id, exp: 0, evTxt: (t >= it.vip ? '' : '🔒 ') + vipName(it.vip) }, i); if (t < it.vip) c.classList.add('locked'); g.appendChild(c); });
};
// ---- Events -------------------------------------------------------------------------------------------------------------------------------------------------
function evShopItems(e) { const own = META_ITEMS.filter(i => i.ev === e.id); if (own.length) return own.map(i => ({ it: i, tk: i.tk })); const pool = META_ITEMS.filter(i => !i.vip && !i.ev && !i.weekly && ['common', 'uncommon', 'rare'].includes(i.r)), R = mkRng(seedOf(e.key)), out = []; for (let k = 0; k < 6 && pool.length; k++) { const it = pool.splice(Math.floor(R() * pool.length), 1)[0]; out.push({ it, tk: { common: 40, uncommon: 90, rare: 180 }[it.r] }); } return out; }
HUBR.events = function (b) {
  const evs = activeEvents(), m = meta();
  b.innerHTML = `<h2>🌍 Events</h2><p class="mute">${MZ('Events starten und enden automatisch nach Datum. Marken verdienst du in Rennen und Event-Missionen; gekaufte Gegenstände behältst du.', 'Events start and end automatically by date. Earn tokens in races and event missions; items you buy are yours to keep.')}</p>
    ${evs.map(e => { const tok = m.ev.tok[e.key] || 0, s = evState(e); return `<div class="evcard" style="--c:${e.col}"><div class="evh"><span class="evi">${e.ic}</span><div><b>${evName(e)}</b><small>${e.kind === 'season' ? MZ('Saison-Event', 'Seasonal event') : e.kind === 'weekly' ? MZ('Wochen-Event', 'Weekly event') : MZ('Monats-Event', 'Monthly event')} · ${MZ('noch', 'ends in')} ${evLeft(e)}</small></div><div class="evtok">${e.tok} <b>${fmtN(tok)}</b> ${evTokName(e)}</div></div>
      <div class="evm">${EVMS.map((mm, i) => `<div class="evmi${s.got[i] ? ' got' : ''}"><span>${MZ(mm.de, mm.en)}</span>${barHtml(Math.min(mm.t, s.p[mm.m]), mm.t, s.p[mm.m] >= mm.t ? 'ok' : '')}<button class="btn${s.p[mm.m] >= mm.t && !s.got[i] ? ' pri' : ''}" data-ev="${e.key}" data-i="${i}" type="button"${s.p[mm.m] >= mm.t && !s.got[i] ? '' : ' disabled'}>${s.got[i] ? '✓' : '+' + mm.tok + ' ' + e.tok}</button></div>`).join('')}</div>
      <h4>${MZ('Event-Shop', 'Event shop')}</h4><div class="evshop">${evShopItems(e).map(x => `<div class="evit r-${x.it.r}" style="--rc:${RARITY[x.it.r]}"><div class="th" data-id="${x.it.id}"></div><b>${itName(x.it)}</b><small>${tr('rar_' + x.it.r)}</small><button class="btn${eco().own[x.it.id] ? '' : ' pri'}" data-buy="${x.it.id}" data-key="${e.key}" data-tk="${x.tk}" type="button"${eco().own[x.it.id] || tok < x.tk ? ' disabled' : ''}>${eco().own[x.it.id] ? '✓' : e.tok + ' ' + x.tk}</button></div>`).join('')}</div>
      <button class="btn" data-play="${e.id}" type="button">▶ ${MZ('Event-Rennen fahren', 'Play event race')}</button></div>`; }).join('')}
    <h3>${MZ('Kommende Saison-Events', 'Upcoming seasonal events')}</h3><ul class="upcoming">${upcomingEvents().map(u => `<li>${u.e.ic} <b>${evName(u.e)}</b> – ${u.s.toLocaleDateString(langInfo().loc)} … ${u.en.toLocaleDateString(langInfo().loc)}</li>`).join('')}</ul>`;
  b.querySelectorAll('.evit .th').forEach(t => t.appendChild(itemThumb(CAT[t.dataset.id], 120)));
  b.querySelectorAll('[data-ev]').forEach(x => x.onclick = () => { const e = evs.find(v => v.key === x.dataset.ev); claimEvMission(e, +x.dataset.i); renderHub(); });
  b.querySelectorAll('[data-buy]').forEach(x => x.onclick = () => { const key = x.dataset.key, tk = +x.dataset.tk, it = CAT[x.dataset.buy]; if ((m.ev.tok[key] || 0) < tk || eco().own[it.id]) return; m.ev.tok[key] -= tk; eco().own[it.id] = 1; ecoSave(); metaSave(); metaCheckAch(); presentPurchase(it); setTimeout(renderHub, 50); });
  b.querySelectorAll('[data-play]').forEach(x => x.onclick = () => { arOpt.ev = x.dataset.play; closeHubQuiet(); openArena('event'); });
};
function upcomingEvents() { const now = new Date(), out = []; [now.getFullYear(), now.getFullYear() + 1].forEach(y => EVDEF.forEach(e => { const w = e.win(y); if (w[0] > now) out.push({ e, s: w[0], en: w[1] }); })); return out.sort((a, b) => a.s - b.s).slice(0, 4); }
// ---- Erfolge ---------------------------------------------------------------------------------------------------------------------------------------------------
HUBR.ach = function (b) {
  const m = meta(), env = achEnv(), done = Object.keys(m.ach).length;
  b.innerHTML = `<h2>🏅 ${MZ('Erfolge', 'Achievements')} <small>${done}/${ACH.length}</small></h2>${barHtml(done, ACH.length)}<div class="achgrid">${ACH.map(a => { const v = Math.min(a.t, Math.floor(a.f(m.st, env))), got = !!m.ach[a.id]; return `<div class="ach${got ? ' got' : ''}"><div class="ai">${got ? '🏅' : '🔒'}</div><div><b>${MZ(a.de, a.en)}</b><small>🪙 ${fmtN(a.c)}${a.xp ? ' · ⭐ ' + fmtN(a.xp) + ' XP' : ''}</small>${barHtml(got ? a.t : v, a.t, got ? 'ok' : '')}</div></div>`; }).join('')}</div>`;
};
// ---- Statistik + lokale Bestenliste ----------------------------------------------------------------------------------------------------------------------------------
HUBR.stats = function (b) {
  const m = meta(), s = m.st, l = typeof lifeGet === 'function' ? lifeGet() : {}, lg = leagueOf(), c = (k, v) => `<div class="pc"><small>${k}</small><b>${v}</b></div>`;
  const rec = JSON.parse(store.get('rrec', '{}')), best = Object.keys(rec).filter(k => rec[k].my).map(k => [k, rec[k].my]).sort((a, c2) => a[1] - c2[1]).slice(0, 8);
  b.innerHTML = `<h2>📊 ${MZ('Spielerstatistik', 'Player statistics')}</h2><div class="pgrid">${c(MZ('Siege', 'Wins'), s.wins)}${c(MZ('Niederlagen', 'Losses'), s.losses)}${c('Podien', s.pods)}${c('Pole', s.poles)}${c(MZ('Rennen', 'Races'), s.races)}${c(MZ('Runden', 'Laps'), fmtN(s.laps))}${c(MZ('Überholmanöver', 'Overtakes'), fmtN(s.overs))}${c(MZ('Verdiente Coins', 'Coins earned'), fmtN(s.earned))}${c(MZ('Ausgegebene Coins', 'Coins spent'), fmtN(s.spent))}${c(MZ('Käufe', 'Purchases'), s.bought)}${c(MZ('Missionen', 'Quests'), s.quests)}${c('Chaos Racing', s.chaosRaces + ' / ' + s.chaosWins + ' ' + MZ('Siege', 'wins'))}</div>
    <h3>🏆 ${MZ('Rekorde', 'Records')}</h3><div class="pgrid">${c('Ranked', MZ(lg.de, lg.en) + ' · ' + m.rank.rp + ' RP')}${c('Endless', arRec('endless').best + ' ' + MZ('Runden', 'laps'))}${c('Survival', arRec('survival').best + '/10')}${c(MZ('Duell-Punkte', 'Duel points'), m.modes.duelPts || 0)}${c(MZ('Turniersiege', 'Tournament wins'), arRec('tour').wins)}${c(MZ('Login-Serie (Rekord)', 'Best streak'), s.streakBest)}</div>
    <h3>${MZ('Beste Rundenzeiten (eigene)', 'Best lap times (yours)')}</h3><div class="tblwrap"><table class="tbl"><tbody>${best.length ? best.map(x => `<tr><td>${(TRACKS.find(t => t.id === x[0]) || { country: x[0] }).country}</td><td>${fmtLap(x[1])}</td></tr>`).join('') : `<tr><td class="mute">${MZ('Noch keine Zeiten.', 'No times yet.')}</td></tr>`}</tbody></table></div>
    <p class="mute small">${MZ('Eine globale Rangliste mit anderen Spielern braucht einen Server und ist in dieser Version nicht enthalten. Alle Werte hier gelten für dieses Gerät.', 'A global leaderboard with other players needs a server and is not part of this version. All values here are for this device.')}</p>`;
};
HUBR.coins = function (b) { renderCoinShop(b); };
// ---- Vorschau für jeden Gegenstand ---------------------------------------------------------------------------------------------------------------------------------------
function previewItem(it) {
  const ov = el('div', 'buyov prev r-' + it.r); ov.style.setProperty('--rc', RARITY[it.r] || '#aaa'); const own = owns(it.id);
  ov.innerHTML = `<div class="buybox big"><small>${tr('shop_preview')}</small><h2>${itName(it)}</h2>${rarPill(it.r)} <span class="catl">${CAT_ICON[it.cat] || ''} ${catLabel(it.cat)}</span>
    <div class="stage"><canvas class="pvc" width="420" height="320"></canvas></div><p class="idesc">${itemDesc(it)}</p><p class="mute small">${MZ('Rein kosmetisch – kein Vorteil im Rennen.', 'Cosmetic only – no racing advantage.')}</p><p><b>${own ? '✓ ' + tr('shop_owned') : fmtCoins(it.p)}</b>${it.tk ? ` · ${MZ('Event-Shop', 'Event shop')}: ${it.tk}` : ''}</p>
    <div class="rowbtn">${!own && !it.ev ? `<button class="btn pri" id="pvBuy" type="button">${tr('shop_buy')} · ${priceTxt(it)}</button>` : ''}<button class="btn" id="pvClose" type="button">${tr('btn_back')}</button></div></div>`;
  document.body.appendChild(ov); const cv = ov.querySelector('.pvc');
  if (it.meta) metaAnimate(cv, it, (g, w, h, t) => metaPaint(g, w, h, it, t)); else { const t = itemThumb(it, 420), g = cv.getContext('2d'); g.fillStyle = '#0d0f14'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(t, (cv.width - t.width) / 2, (cv.height - t.height) / 2); }
  $('#pvClose').onclick = () => ov.remove(); const bb = $('#pvBuy'); if (bb) bb.onclick = () => { ov.remove(); buyItem(it); };
}
(function () { const db = doBuy; doBuy = function (it) { db(it); setTimeout(() => { const o = $('#metaOv'); if (o && !o.hidden) renderHub(); }, 80); }; })();
// ---- Hauptmenü: Level-Chip, Zentrale-Zeile, Tagesbanner -------------------------------------------------------------------------------------------------------------------------
function metaDecorateMain() {
  const r = $('#main'); if (!r || r.hidden) return; questsEnsure(); const li = lvlInfo(meta().xp), dq = dailyState().can, qd = [...meta().q.d.list, ...meta().q.w.list].filter(q => q.done && !q.got).length;
  r.querySelectorAll('.metarow,.lvlchip,.dailyb,.plus').forEach(e => e.remove());
  const bal = r.querySelector('#balChip'); if (bal) {
    const chip = el('div', 'lvlchip', `<canvas width="44" height="44"></canvas><div><b>Lv ${li.lvl}</b><div class="xpbar"><i style="width:${li.max ? 100 : Math.round(100 * li.cur / li.need)}%"></i></div></div>`); chip.title = MZ('Zur Spielerzentrale', 'Open hub'); bal.parentNode.insertBefore(chip, bal); chip.onclick = () => openHub('home');
    const pc = chip.querySelector('canvas'); try { const g = pc.getContext('2d'); g.fillStyle = '#12141b'; g.fillRect(0, 0, 44, 44); pSkin(g, 22, 22, 36, eqIt('skin'), 0.5, eco().helm); } catch (e) { /* */ }
    const plus = el('button', 'plus', '+'); plus.type = 'button'; plus.title = 'Coin-Shop'; plus.onclick = () => openHub('coins'); bal.after(plus);
  }
  const row = el('div', 'opts sec metarow', ['home|👤|' + MZ('Profil', 'Profile'), 'daily|🎁|' + MZ('Täglich', 'Daily') + (dq ? ' <i class="dot"></i>' : ''), 'quests|📜|' + MZ('Missionen', 'Quests') + (qd ? ` <b>${qd}</b>` : ''), 'vip|👑|VIP', 'events|🌍|Events', 'ach|🏅|' + MZ('Erfolge', 'Achievements'), 'coins|🪙|Coin-Shop'].map(x => { const p = x.split('|'); return `<button class="pill" data-h="${p[0]}" type="button">${p[1]} ${p[2]}</button>`; }).join(''));
  const anchor = r.querySelector('.opts.sec'); if (anchor) anchor.parentNode.insertBefore(row, anchor);
  row.querySelectorAll('[data-h]').forEach(b => b.onclick = () => openHub(b.dataset.h));
  if (dq && !window.__dailyHidden) { const bn = el('div', 'dailyb', `<span>🎁 ${MZ('Tägliche Belohnung wartet auf dich!', 'Your daily reward is waiting!')}</span><button class="btn pri" type="button">${MZ('Abholen', 'Claim')}</button><button class="x" type="button" aria-label="x">×</button>`); const w = r.querySelector('.mainwrap'); if (w) w.prepend(bn); bn.querySelector('.btn').onclick = () => openHub('daily'); bn.querySelector('.x').onclick = () => { window.__dailyHidden = 1; bn.remove(); }; }
}
function metaRefreshChrome() { if (scr === 'main') metaDecorateMain(); const o = $('#metaOv'); if (o && !o.hidden) renderHub(); }
setTimeout(() => { try { payReturn(); } catch (e) { /* */ } }, 1500);
