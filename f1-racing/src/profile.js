// ---- Update 4.0: Sammlung, Fahrerprofil, Statistiken, Sponsoren ----------------------------------------------------------
const SP_SLOTS = { s: 3, m: 2, l: 1 };
const SPONS = [
  { id: 'sp_velox', name: 'VELOX', tier: 's', c1: '#e8002d', c2: '#ffffff', task: ['races', 1], pay: 3000, win: 0 },
  { id: 'sp_nova', name: 'NOVA ENERGY', tier: 's', c1: '#ffd60a', c2: '#111114', task: ['races', 3], pay: 4000, win: 0 },
  { id: 'sp_apex', name: 'APEX OIL', tier: 's', c1: '#0090ff', c2: '#ffffff', task: ['races', 6], pay: 5000, win: 0 },
  { id: 'sp_horizon', name: 'HORIZON', tier: 's', c1: '#36d17a', c2: '#0b0c10', task: ['podiums', 1], pay: 6000, win: 0 },
  { id: 'sp_turbine', name: 'TURBINE', tier: 's', c1: '#8a93a6', c2: '#ffffff', task: ['poles', 1], pay: 6000, win: 0 },
  { id: 'sp_aurora', name: 'AURORA BANK', tier: 'm', c1: '#1b3a8f', c2: '#ffd60a', task: ['podiums', 3], pay: 12000, win: 15000 },
  { id: 'sp_kronos', name: 'KRONOS WATCH', tier: 'm', c1: '#0b0c10', c2: '#d4af37', task: ['wins', 1], pay: 15000, win: 20000 },
  { id: 'sp_zenith', name: 'ZENITH AIR', tier: 'm', c1: '#f4f4f6', c2: '#e8002d', task: ['races', 15], pay: 14000, win: 18000 },
  { id: 'sp_quanta', name: 'QUANTA TECH', tier: 'm', c1: '#7a3cff', c2: '#27f4d2', task: ['rainWins', 1], pay: 16000, win: 22000 },
  { id: 'sp_titan', name: 'TITAN GROUP', tier: 'l', c1: '#2b2e36', c2: '#d4af37', task: ['wins', 5], pay: 40000, win: 60000, gift: 'liv' },
  { id: 'sp_orion', name: 'ORION MOTORS', tier: 'l', c1: '#e8002d', c2: '#111114', task: ['grand', 1], pay: 45000, win: 65000, gift: 'helm' },
  { id: 'sp_legend', name: 'LEGEND HOLDING', tier: 'l', c1: '#d4af37', c2: '#0b0c10', task: ['titles', 1], pay: 80000, win: 120000, gift: 'suit' },
];
const spById = id => SPONS.find(s => s.id === id);
const spProg = s => Math.min(s.task[1], eco().stats[s.task[0]] || 0);
const spReady = s => spProg(s) >= s.task[1];
function sponsorNames() { const x = ecoX(); return x.sp.active.map(id => spById(id)).filter(Boolean).map(s => s.name).concat(ownedOf('spon').map(i => itName(i))); }
function sponsorRows(o) {
  const x = ecoX(), rows = []; if (o.dnf && !o.pos) return rows;
  x.sp.active.map(spById).filter(Boolean).forEach(s => { const a = s.pay + (!o.dnf && o.pos === 1 ? s.win : 0); if (a > 0) rows.push(['eco_sponsor', a, s.name]); });
  return rows;
}
function renderSponsors() {
  const body = $('#ecoBody'), x = ecoX(), st = eco().stats;
  const slotUse = t => x.sp.active.filter(id => (spById(id) || {}).tier === t).length;
  body.innerHTML = `<p class="mute">${tr('sp_intro')}</p><div class="spgrid" id="spGrid"></div>`;
  const grid = $('#spGrid');
  SPONS.forEach(s => {
    const act = x.sp.active.includes(s.id), ready = spReady(s), c = el('div', 'spcard t-' + s.tier + (act ? ' act' : ''));
    const th = el('div', 'th'); th.appendChild(sponThumb({ c1: s.c1, c2: s.c2, shape: s.tier === 'l' ? 'box' : s.tier === 'm' ? 'tag' : 'pill' }, s.name, 170));
    c.appendChild(th);
    c.insertAdjacentHTML('beforeend', `<div class="nm">${s.name}</div><div class="sb"><span class="rar" style="--rc:${s.tier === 'l' ? '#ffc933' : s.tier === 'm' ? '#4da3ff' : '#9aa3b2'}">${tr('sp_tier_' + s.tier)}</span> ${fmtCoins(s.pay)} / ${tr('sp_race')}${s.win ? ` · +${fmtCoins(s.win)} ${tr('sp_win')}` : ''}${s.gift ? ` · 🎁 ${tr('sp_gift')}` : ''}</div>
      <div class="task">${tr('sp_task_' + s.task[0], { n: s.task[1] })} <b>${spProg(s)}/${s.task[1]}</b><i style="--p:${Math.round(100 * spProg(s) / s.task[1])}%"></i></div>`);
    const row = el('div', 'act');
    if (act) { const b = el('button', 'btn', tr('sp_end')); b.type = 'button'; b.onclick = () => { x.sp.active.splice(x.sp.active.indexOf(s.id), 1); ecoSave(); renderSponsors(); }; row.innerHTML = `<span class="ok">✓ ${tr('sp_active')}</span>`; row.appendChild(b); }
    else if (!ready) row.innerHTML = `<span class="lk">🔒 ${tr('sp_locked')}</span>`;
    else { const full = slotUse(s.tier) >= SP_SLOTS[s.tier], b = el('button', 'btn pri', full ? tr('sp_full') : tr('sp_sign')); b.type = 'button'; b.disabled = full;
      b.onclick = () => { x.sp.active.push(s.id); if (s.gift && !(x.sp.gifted || {})[s.id]) { x.sp.gifted = x.sp.gifted || {}; x.sp.gifted[s.id] = 1; const pool = CAT_BY[s.gift].filter(i => !i.legacy && ['rare', 'epic', 'legendary'].includes(i.r) && !owns(i.id)); if (pool.length) { const g = pool[(s.id.length * 7 + pool.length * 3) % pool.length]; eco().own[g.id] = 1; toastShop(tr('sp_gift_got', { n: itName(g) })); } } ecoSave(); Aud.ui('confirm'); renderSponsors(); };
      row.appendChild(b); }
    c.appendChild(row); grid.appendChild(c);
  });
}

// ---- Sammlung ---------------------------------------------------------------------------------------------------------------
let colCat = 'liv', colAll = false;
function renderCollection() {
  const body = $('#ecoBody'), x = ecoX(), stats = CATALOG_STATS(), cats = ['coll'].concat(Object.keys(CAT_COUNT));
  const ownedN = cat => ownedOf(cat).length;
  const totalOwned = CAT_LIST.filter(i => owns(i.id)).length, totalAll = CAT_LIST.filter(i => !i.legacy).length;
  body.innerHTML = `<div class="colhead"><b>${tr('col_total', { a: totalOwned, b: totalAll })}</b><div class="bar"><i style="width:${Math.round(100 * totalOwned / totalAll)}%"></i></div></div>
    <div class="shoptabs">${cats.map(c => `<button class="pill${colCat === c ? ' on' : ''}${c === 'coll' ? ' gold' : ''}" data-c="${c}" type="button">${c === 'coll' ? '★ ' + tr('sec_coll') : catLabel(c)} <b>${c === 'coll' ? CAT_LIST.filter(i => i.r === 'collector' && owns(i.id)).length + '/' + CAT_LIST.filter(i => i.r === 'collector').length : ownedN(c) + '/' + stats[c]}</b></button>`).join('')}</div><div class="shopgrid shop-in" id="colGrid"></div>`;
  body.querySelectorAll('.shoptabs .pill').forEach(b => b.onclick = () => { colCat = b.dataset.c; colAll = false; Aud.ui('tick'); renderCollection(); });
  const grid = $('#colGrid');
  const items = (colCat === 'coll' ? CAT_LIST.filter(i => i.r === 'collector') : (CAT_BY[colCat] || []).filter(i => owns(i.id))).sort((a, b) => RI(b.r) - RI(a.r) || b.p - a.p);
  if (!items.length) grid.innerHTML = `<p class="mute">${tr('col_none')}</p>`;
  items.slice(0, colAll ? 9999 : 48).forEach((it, i) => {
    const own = owns(it.id), seen = x.shop.seen[it.id], c = el('div', 'scard r-' + it.r + (it.r === 'collector' ? ' coll' : '') + (!own ? ' missing' : '')); c.style.setProperty('--rc', RARITY[it.r]); c.style.setProperty('--i', i % 12);
    c.innerHTML = `<div class="th"></div><div class="nm">${itName(it)}</div><div class="sb">${rarPill(it.r)} <span class="catl">${CAT_ICON[it.cat]} ${catLabel(it.cat)}</span></div>`;
    c.querySelector('.th').appendChild(itemThumb(it, 140));
    const row = el('div', 'act');
    if (own) { row.innerHTML = `<span class="ok">✓ ${tr('shop_owned')}</span>`; if (it.cat !== 'anim' && it.cat !== 'num' && it.cat !== 'banner' && it.cat !== 'frame' || true) { const b = el('button', 'btn', isEquipped(it) ? tr('shop_equipped_b') : tr('shop_equip')); b.type = 'button'; b.onclick = () => { equipItem(it); toastShop(tr('shop_equipped')); renderCollection(); }; row.appendChild(b); } }
    else row.innerHTML = `<span class="lk">${seen ? tr('col_seen') : tr('col_unseen')}</span><span class="pr">${fmtCoins(it.p)}</span>`;
    c.appendChild(row); grid.appendChild(c);
  });
  if (!colAll && items.length > 48) { const b = el('button', 'btn', tr('col_more', { n: items.length - 48 })); b.type = 'button'; b.onclick = () => { colAll = true; renderCollection(); }; body.appendChild(b); }
}

// ---- Profil + Statistiken ---------------------------------------------------------------------------------------------------
const TITLES = [['t_rook', s => true], ['t_vet', s => s.races >= 25], ['t_win', s => s.wins >= 1], ['t_podium', s => s.podiums >= 10], ['t_rain', s => s.rainWins >= 1], ['t_champ', s => s.titles >= 1], ['t_grand', s => s.grand >= 1], ['t_coll', s => CAT_LIST.some(i => i.r === 'collector' && owns(i.id))], ['t_hoard', s => CAT_LIST.filter(i => owns(i.id)).length >= 40]];
const earnedTitles = () => TITLES.filter(t => t[1](eco().stats)).map(t => t[0]);
function renderProfile() {
  const body = $('#ecoBody'), d = eco(), x = ecoX(), s = d.stats, t = TEAMS[state.teamIdx], drv = t.drivers[state.drvIdx];
  const sub = ecoSub || 'profile', bn = x.eq.banner && CAT[x.eq.banner], fr = x.eq.frame && CAT[x.eq.frame];
  const owned = CAT_LIST.filter(i => owns(i.id)), top = owned.slice().sort((a, b) => RI(b.r) - RI(a.r) || b.p - a.p).slice(0, 6);
  const earned = d.hist.filter(h => h.a > 0).reduce((a, h) => a + h.a, 0), spent = -d.hist.filter(h => h.a < 0).reduce((a, h) => a + h.a, 0);
  const tiles = [[s.races, 'pf_races'], [s.wins, 'pf_wins'], [s.podiums, 'pf_podiums'], [s.poles, 'pf_poles'], [s.titles, 'pf_titles'], [s.rainWins, 'pf_rain'], [owned.length, 'pf_items'], [owned.filter(i => i.r === 'collector').length, 'pf_coll']];
  body.innerHTML = `<div class="shoptabs"><button class="pill${sub === 'profile' ? ' on' : ''}" data-s="profile" type="button">${tr('m_profile')}</button><button class="pill${sub === 'stats' ? ' on' : ''}" data-s="stats" type="button">${tr('m_stats')}</button></div><div id="pfBody"></div>`;
  body.querySelectorAll('.shoptabs .pill').forEach(b => b.onclick = () => { ecoSub = b.dataset.s; renderProfile(); });
  const pb = $('#pfBody');
  if (sub === 'stats') {
    const rate = s.races ? Math.round(100 * s.wins / s.races) : 0, pr = s.races ? Math.round(100 * s.podiums / s.races) : 0;
    const per = Object.keys(CAT_COUNT).map(c => { const n = ownedOf(c).length, tot = CATALOG_STATS()[c]; return `<div class="statrow"><span>${catLabel(c)}</span><div class="bar"><i style="width:${Math.round(100 * n / tot)}%"></i></div><b>${n}/${tot}</b></div>`; }).join('');
    const byR = RAR_ORDER.map(r => `<div class="statrow"><span>${rarPill(r)}</span><div class="bar"><i style="width:${Math.round(100 * owned.filter(i => i.r === r).length / Math.max(1, CAT_LIST.filter(i => !i.legacy && i.r === r).length))}%;background:${RARITY[r]}"></i></div><b>${owned.filter(i => i.r === r).length}/${CAT_LIST.filter(i => !i.legacy && i.r === r).length}</b></div>`).join('');
    pb.innerHTML = `<div class="tiles">${tiles.map(([n, k]) => `<div class="tile"><b>${n}</b><small>${tr(k)}</small></div>`).join('')}<div class="tile"><b>${rate} %</b><small>${tr('pf_winrate')}</small></div><div class="tile"><b>${pr} %</b><small>${tr('pf_podrate')}</small></div><div class="tile"><b>${fmtCoins(earned)}</b><small>${tr('pf_earned')}</small></div><div class="tile"><b>${fmtCoins(spent)}</b><small>${tr('pf_spent')}</small></div></div>
      <div class="twocol"><div><h3>${tr('pf_bycat')}</h3>${per}</div><div><h3>${tr('pf_byrar')}</h3>${byR}</div></div>`;
    return;
  }
  pb.innerHTML = `<div class="pfhead" id="pfHead"><div class="pfav"><div class="frame f-${fr ? fr.d.style : 'none'}" style="--fc:${fr ? fr.d.col : '#3a3f4a'}"><div class="th" id="pfCar"></div></div></div>
      <div class="pfinfo"><h2>${drv.name}</h2><p>${t.name} · #${drv.num}</p><p class="ttl">${x.tit ? tr(x.tit) : tr('t_rook')}</p><div class="pats" id="pfTitles"></div></div>
      <div class="pfgear"><div class="th" id="pfH"></div><div class="th" id="pfS"></div><div class="th" id="pfG"></div></div></div>
    <div class="tiles">${tiles.map(([n, k]) => `<div class="tile"><b>${n}</b><small>${tr(k)}</small></div>`).join('')}</div>
    <h3>★ ${tr('pf_show')}</h3><div class="shopgrid shop-in" id="pfShow"></div>
    <h3>${tr('pf_cosm')}</h3><div class="pats" id="pfCos"></div>`;
  if (bn) $('#pfHead').style.background = 'linear-gradient(110deg,' + bn.d.c1 + ',' + bn.d.c2 + ')';
  const lv = curLiv(), carIt = { cat: 'liv', d: lv || { main: t.color, sec: t.color, acc: t.accent, pat: 'none' } };
  $('#pfCar').appendChild(itemThumb(carIt, 220));
  $('#pfH').appendChild(itemThumb({ cat: 'helm', d: d.helm.on ? d.helm : { base: '#f2f2f2', acc: t.accent, pat: 'stripe' } }, 100));
  $('#pfS').appendChild(itemThumb({ cat: 'suit', d: x.suit || { main: t.color, sec: t.accent, acc: '#fff', pat: 'stripe' } }, 100));
  $('#pfG').appendChild(itemThumb({ cat: 'glove', d: x.glove || {} }, 100));
  const tb = $('#pfTitles'); earnedTitles().forEach(k => { const b = el('button', 'pill' + (x.tit === k ? ' on' : ''), tr(k)); b.type = 'button'; b.onclick = () => { x.tit = k; ecoSave(); renderProfile(); }; tb.appendChild(b); });
  const sg = $('#pfShow'); if (!top.length) sg.innerHTML = `<p class="mute">${tr('col_none')}</p>`;
  top.forEach((it, i) => { const c = el('div', 'scard r-' + it.r + (it.r === 'collector' ? ' coll' : '')); c.style.setProperty('--rc', RARITY[it.r]); c.style.setProperty('--i', i); c.innerHTML = `<div class="th"></div><div class="nm">${itName(it)}</div><div class="sb">${rarPill(it.r)}</div>`; c.querySelector('.th').appendChild(itemThumb(it, 130)); sg.appendChild(c); });
  const cs = $('#pfCos'); ['banner', 'frame'].forEach(cat => { ownedOf(cat).forEach(it => { const b = el('button', 'pill' + (isEquipped(it) ? ' on' : ''), CAT_ICON[cat] + ' ' + itName(it)); b.type = 'button'; b.onclick = () => { if (isEquipped(it)) unequipCat(cat); else equipItem(it); renderProfile(); }; cs.appendChild(b); }); });
  if (!cs.children.length) cs.innerHTML = `<span class="mute small">${tr('pf_nocosm')}</span>`;
}
