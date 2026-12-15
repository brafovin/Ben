// ---- Update 4.0: Garage (3D-Showroom) und 3D-Helmeditor ------------------------------------------------------------------
const GAR_CATS = ['liv', 'helm', 'suit', 'glove', 'rim', 'wheel', 'visor', 'deco', 'gar'];
let garCat = 'liv', garCamIdx = 0;
const GAR_CAMS = ['orbit', 'front', 'side', 'rear', 'top', 'cockpit', 'helmet', 'suit'];
const PAL_BASE = ['#e8002d', '#ff8000', '#ffd60a', '#36d17a', '#04794f', '#27f4d2', '#0090ff', '#1b3a8f', '#7a3cff', '#ff4fa3', '#f4f4f6', '#8a93a6', '#2b2e36', '#0b0c10', '#d4af37', '#c9ced6'];
const GAR_COLS = ['#2a2d36', '#1a1c22', '#3a2a2a', '#1f3a2f', '#1b2a4a', '#3a3320', '#2c2240', '#4a4d55'];
function loadoutNow() {
  const d = eco(), x = ecoX(), t = TEAMS[state.teamIdx];
  return { team: t, drv: t.drivers[state.drvIdx], liv: curLiv(), helm: helmNorm(d.helm.on ? d.helm : { base: '#f2f2f2', acc: t.accent || '#e8002d', pat: 'stripe' }), suit: suitNorm(x.suit || { main: t.color, sec: t.accent }), glove: gloveNorm(x.glove), rim: x.rim ? rimNorm(x.rim) : null, wheel: wheelNorm(x.wheel), deco: x.eq.deco.filter(id => CAT[id]).map(id => decoNorm(CAT[id].d)), gar: garNorm(x.gar) };
}
function colorChoices(extra) { const s = new Set(PAL_BASE); (extra || []).forEach(c => s.add(c)); ownedOf('liv').concat(ownedOf('helm'), ownedOf('suit')).slice(0, 40).forEach(i => { const d = i.d; [d.main, d.sec, d.acc, d.base].forEach(c => c && HEX.test(c) && s.add(c.toLowerCase())); }); return [...s].slice(0, 40); }
function swatchRow(label, cur, onPick, extra) {
  const row = el('div', 'crow', `<label>${label}</label>`), sw = el('div', 'cols');
  colorChoices([cur].concat(extra || [])).forEach(c => { const b = el('button', 'sw' + (cur && cur.toLowerCase() === c ? ' on' : '')); b.type = 'button'; b.style.background = c; b.setAttribute('aria-label', c); b.onclick = () => onPick(c); sw.appendChild(b); });
  const inp = el('input', 'cpick'); inp.type = 'color'; inp.value = HEX.test(cur || '') ? cur : '#ffffff'; inp.title = tr('gar_custom'); inp.oninput = () => onPick(inp.value, true); sw.appendChild(inp);
  row.appendChild(sw); return row;
}
function pillRow(label, list, cur, onPick, nameFn) {
  const row = el('div', 'crow', `<label>${label}</label>`), sw = el('div', 'pats');
  list.forEach(p => { const b = el('button', 'pill' + (cur === p ? ' on' : ''), nameFn ? nameFn(p) : p); b.type = 'button'; b.onclick = () => onPick(p); sw.appendChild(b); });
  row.appendChild(sw); return row;
}
const patName = p => tr('pat_' + p), finName = f => tr('fin_' + f), fxName = f => tr('fx_' + f);

// ---- Garage -----------------------------------------------------------------------------------------------------------------
function renderGarage() {
  const body = $('#ecoBody'), d = eco(), x = ecoX();
  body.innerHTML = `<div class="gar3"><div class="gview"><canvas id="garCv" width="960" height="560"></canvas><div class="gcams" id="gCams"></div><div class="gnote" id="gNote"></div></div>
    <div class="gpanel"><div class="shoptabs" id="gTabs"></div><div class="garctl" id="garCtl"></div></div></div>`;
  $('#gTabs').innerHTML = GAR_CATS.map(c => `<button class="pill${garCat === c ? ' on' : ''}" data-c="${c}" type="button">${c === 'gar' ? tr('gar_room') : catLabel(c)}</button>`).join('');
  $('#gTabs').querySelectorAll('.pill').forEach(b => b.onclick = () => { garCat = b.dataset.c; Aud.ui('tick'); renderGarage(); });
  $('#gCams').innerHTML = GAR_CAMS.map(c => `<button class="pill sm${GAR_CAMS[garCamIdx] === c ? ' on' : ''}" data-c="${c}" type="button">${tr('cam_' + c)}</button>`).join('');
  $('#gCams').querySelectorAll('.pill').forEach(b => b.onclick = () => { garCamIdx = GAR_CAMS.indexOf(b.dataset.c); $('#gCams').querySelectorAll('.pill').forEach(q => q.classList.toggle('on', q === b)); if (SHOW) SHOW.camPreset(b.dataset.c); Aud.ui('tick'); });
  const cv = $('#garCv');
  if (has3D()) { try { SHOW = new Showroom(cv, { mode: 'garage' }); SHOW.setLoadout(loadoutNow()); SHOW.camPreset(GAR_CAMS[garCamIdx]); SHOW.start(); } catch (e) { SHOW = null; $('#gNote').textContent = tr('gar_no3d'); } }
  else $('#gNote').textContent = tr('gar_no3d');
  const ctl = $('#garCtl'), upd = () => { ecoSave(); if (SHOW) SHOW.setLoadout(loadoutNow()); };
  // gekaufte Gegenstände dieser Kategorie
  const ownedGrid = cat => {
    const items = ownedOf(cat).sort((a, b) => RI(b.r) - RI(a.r)), box = el('div', 'ownedgrid');
    if (!items.length) { box.innerHTML = `<p class="mute small">${tr('gar_noitems')}</p>`; return box; }
    items.slice(0, 60).forEach(it => { const b = el('button', 'ocard r-' + it.r + (isEquipped(it) ? ' on' : '')); b.type = 'button'; b.style.setProperty('--rc', RARITY[it.r]); b.title = itName(it); b.appendChild(itemThumb(it, 96)); b.onclick = () => { equipItem(it); Aud.ui('confirm'); renderGarage(); }; box.appendChild(b); });
    if (items.length > 60) box.appendChild(el('p', 'mute small', '+' + (items.length - 60)));
    return box;
  };
  const resetBtn = cat => { const b = el('button', 'btn', tr('gar_default')); b.type = 'button'; b.onclick = () => { unequipCat(cat); renderGarage(); }; return b; };
  if (garCat === 'liv') {
    const cur = d.liv; if (!cur.on) Object.assign(cur, livNorm(cur), { on: false });
    const set = (k, v) => { cur[k] = v; cur.on = true; x.eq.liv = x.eq.liv; upd(); };
    ctl.appendChild(el('h4', '', tr('gar_edit')));
    ctl.appendChild(swatchRow(tr('gar_main'), cur.main, (c, live) => { set('main', c); if (!live) renderGarage(); }));
    ctl.appendChild(swatchRow(tr('gar_sec'), cur.sec, (c, live) => { set('sec', c); if (!live) renderGarage(); }));
    ctl.appendChild(swatchRow(tr('gar_acc'), cur.acc, (c, live) => { set('acc', c); if (!live) renderGarage(); }));
    ctl.appendChild(pillRow(tr('gar_pat'), L_PATS, cur.pat || 'none', p => { set('pat', p); renderGarage(); }, patName));
    ctl.appendChild(pillRow(tr('gar_fin'), unlockedFins('liv').concat(FIN.includes(cur.fin) && !unlockedFins('liv').includes(cur.fin) ? [cur.fin] : []), cur.fin || 'gloss', p => { set('fin', p); renderGarage(); }, finName));
    ctl.appendChild(pillRow(tr('gar_grad'), [0, 1], cur.grad ? 1 : 0, p => { set('grad', p); renderGarage(); }, p => p ? tr('gar_on') : tr('gar_off')));
    if (ownedOf('liv').some(i => i.d.fx && i.d.fx !== 'none')) ctl.appendChild(pillRow(tr('gar_fx'), FX, cur.fx || 'none', p => { set('fx', p); renderGarage(); }, fxName));
    ctl.appendChild(el('h4', '', tr('gar_owned'))); ctl.appendChild(ownedGrid('liv')); ctl.appendChild(resetBtn('liv')); slotsBlock(ctl, 'liv', cur, upd);
  } else if (garCat === 'helm') {
    const b = el('button', 'btn pri', '✎ ' + tr('m_helmed')); b.type = 'button'; b.onclick = () => { ecoTab = 'helm'; renderEco(); }; ctl.appendChild(b);
    ctl.appendChild(el('h4', '', tr('gar_owned'))); ctl.appendChild(ownedGrid('helm')); ctl.appendChild(el('h4', '', catLabel('visor'))); ctl.appendChild(ownedGrid('visor')); ctl.appendChild(resetBtn('helm'));
  } else if (garCat === 'suit' || garCat === 'glove') {
    const key = garCat, cur = x[key] || (x[key] = (key === 'suit' ? suitNorm({ main: TEAMS[state.teamIdx].color, sec: TEAMS[state.teamIdx].accent }) : gloveNorm()));
    ctl.appendChild(el('h4', '', tr('gar_edit')));
    ctl.appendChild(swatchRow(tr('gar_main'), cur.main, (c, live) => { cur.main = c; upd(); if (!live) renderGarage(); }));
    if (key === 'suit') ctl.appendChild(swatchRow(tr('gar_sec'), cur.sec, (c, live) => { cur.sec = c; upd(); if (!live) renderGarage(); }));
    ctl.appendChild(swatchRow(tr('gar_acc'), cur.acc, (c, live) => { cur.acc = c; upd(); if (!live) renderGarage(); }));
    ctl.appendChild(pillRow(tr('gar_pat'), key === 'suit' ? S_PATS : G_PATS, cur.pat, p => { cur.pat = p; upd(); renderGarage(); }, patName));
    ctl.appendChild(pillRow(tr('gar_fin'), unlockedFins(key), cur.fin, p => { cur.fin = p; upd(); renderGarage(); }, finName));
    ctl.appendChild(el('h4', '', tr('gar_owned'))); ctl.appendChild(ownedGrid(key)); ctl.appendChild(resetBtn(key));
  } else if (garCat === 'rim' || garCat === 'wheel' || garCat === 'visor' || garCat === 'deco') {
    ctl.appendChild(el('h4', '', tr('gar_owned'))); ctl.appendChild(ownedGrid(garCat)); ctl.appendChild(resetBtn(garCat));
    if (garCat === 'deco') ctl.appendChild(el('p', 'mute small', tr('gar_deco_note')));
    const lk = el('button', 'btn', tr('m_shop') + ' →'); lk.type = 'button'; lk.onclick = () => { ecoTab = 'shop'; shopSec = garCat === 'wheel' || garCat === 'deco' ? 'acc' : garCat === 'visor' ? 'helm' : 'liv'; renderEco(); }; ctl.appendChild(lk);
  } else {      // Garagenraum: Farbe + Hintergrund
    const g = x.gar;
    ctl.appendChild(el('h4', '', tr('gar_room')));
    ctl.appendChild(swatchRow(tr('gar_wall'), g.col, (c, live) => { g.col = c; upd(); if (!live) renderGarage(); }, GAR_COLS));
    ctl.appendChild(pillRow(tr('gar_bg'), GAR_BG, g.bg, p => { g.bg = p; upd(); renderGarage(); }, p => tr('bg_' + p)));
  }
}
// Speicherplätze (nur Lackierung); Helm-Slots liegen im Editor
function slotsBlock(ctl, kind, cur, upd) {
  const d = eco(), arr = d.slotsL, box = el('div', 'slots'); box.innerHTML = `<b>${tr('gar_slots')}</b>`;
  arr.forEach((s, i) => { const b = el('button', 'slot' + (s ? ' full' : ''), s ? '' : '+'); b.type = 'button'; if (s) b.appendChild(itemThumb({ cat: 'liv', d: s }, 90)); b.title = s ? tr('gar_load') : tr('gar_save');
    b.onclick = () => { if (s) Object.assign(cur, livNorm(s), { on: true }); else arr[i] = livNorm(cur); upd(); renderGarage(); }; b.oncontextmenu = e => { e.preventDefault(); arr[i] = null; ecoSave(); renderGarage(); }; box.appendChild(b); });
  ctl.appendChild(box);
  const cb = el('div', 'codebox', `<input id="codeIn" type="text" placeholder="${tr('gar_code')}" aria-label="${tr('gar_code')}"><button class="btn" id="codeCopy" type="button">${tr('gar_copy')}</button><button class="btn" id="codeImp" type="button">${tr('gar_import')}</button>`); ctl.appendChild(cb);
  cb.querySelector('#codeCopy').onclick = () => { const code = btoa(unescape(encodeURIComponent(JSON.stringify({ k: 'liv2', d: livNorm(cur) })))); cb.querySelector('#codeIn').value = code; try { navigator.clipboard.writeText(code); } catch (e) { /* manuell */ } toastShop(tr('gar_copied')); };
  cb.querySelector('#codeImp').onclick = () => { try { const o = JSON.parse(decodeURIComponent(escape(atob(cb.querySelector('#codeIn').value.trim())))); if (o.k !== 'liv2') throw 0; const n = livNorm(o.d); const fins = unlockedFins('liv'); if (!fins.includes(n.fin)) n.fin = 'gloss'; n.fx = 'none'; Object.assign(cur, n, { on: true }); upd(); renderGarage(); } catch (e) { toastShop(tr('gar_bad'), true); } };
  ctl.appendChild(el('p', 'mute small', tr('gar_share_note')));
}

// ---- 3D-Helmeditor ----------------------------------------------------------------------------------------------------------
let hedArea = 'all';
const HED_TABS = ['all', 'top', 'left', 'right', 'front', 'back', 'visor', 'detail'];
function renderHelmEditor() {
  const body = $('#ecoBody'), d = eco(), x = ecoX();
  if (!d.helm.on) { d.helm = Object.assign(helmNorm({ base: '#f2f2f2', acc: TEAMS[state.teamIdx].accent || '#e8002d', pat: 'stripe' }), { on: false }); }
  const H = d.helm; if (!H.areas) H.areas = {}; if (!H.spon) H.spon = [];
  body.innerHTML = `<div class="gar3"><div class="gview"><canvas id="garCv" width="960" height="620"></canvas><div class="gnote" id="gNote">${tr('hed_hint')}</div></div>
    <div class="gpanel"><div class="shoptabs" id="hTabs">${HED_TABS.map(t => `<button class="pill${hedArea === t ? ' on' : ''}" data-a="${t}" type="button">${tr('ha_' + t)}</button>`).join('')}</div><div class="garctl" id="garCtl"></div></div></div>`;
  $('#hTabs').querySelectorAll('.pill').forEach(b => b.onclick = () => { hedArea = b.dataset.a; Aud.ui('tick'); renderHelmEditor(); });
  const cv = $('#garCv'), ctl = $('#garCtl');
  const upd = () => { H.on = true; ecoSave(); if (SHOW) SHOW.setHero('helmet', helmNorm(H)); };
  if (has3D()) {
    try {
      SHOW = new Showroom(cv, { mode: 'studio' }); SHOW.setHero('helmet', helmNorm(H)); SHOW.start();
      const click = e => { const a = SHOW && SHOW.pickHelmetArea(e.clientX, e.clientY); if (a) { hedArea = a === 'visor' ? 'visor' : a; renderHelmEditor(); } };
      let mv = 0; cv.addEventListener('pointerdown', e => { mv = 0; cv._px = e.clientX; cv._py = e.clientY; }); cv.addEventListener('pointerup', e => { if (Math.abs(e.clientX - cv._px) + Math.abs(e.clientY - cv._py) < 5) click(e); });
      if (hedArea !== 'all' && hedArea !== 'detail' && SHOW.focusHelmetArea) SHOW.focusHelmetArea(hedArea);
    } catch (e) { SHOW = null; $('#gNote').textContent = tr('gar_no3d'); }
  } else $('#gNote').textContent = tr('gar_no3d');
  const hf = unlockedFins('helm'), A = hedArea, ar = H_AREAS.includes(A) ? (H.areas[A] = H.areas[A] || {}) : {};
  const pats = H_PATS;
  const rer = () => renderHelmEditor();
  if (A === 'all') {
    ctl.appendChild(swatchRow(tr('gar_main'), H.base, (c, live) => { H.base = c; upd(); if (!live) rer(); }));
    ctl.appendChild(swatchRow(tr('gar_acc'), H.acc, (c, live) => { H.acc = c; upd(); if (!live) rer(); }));
    ctl.appendChild(pillRow(tr('gar_pat'), pats, H.pat || 'none', p => { H.pat = p; upd(); rer(); }, patName));
    ctl.appendChild(pillRow(tr('hed_grad'), [0, 1], H.grad ? 1 : 0, p => { H.grad = p ? (H.grad || H.acc) : null; upd(); rer(); }, p => p ? tr('gar_on') : tr('gar_off')));
    if (H.grad) ctl.appendChild(swatchRow(tr('hed_grad2'), H.grad, (c, live) => { H.grad = c; upd(); if (!live) rer(); }));
    ctl.appendChild(pillRow(tr('gar_fin'), hf.concat(FIN.includes(H.fin) && !hf.includes(H.fin) ? [H.fin] : []), H.fin || 'gloss', p => { H.fin = p; upd(); rer(); }, finName));
  } else if (A === 'visor') {
    const vis = ['#111111', '#2a3550', '#2b6fff', '#e0b84a', '#3a1d5c'].concat(ownedOf('visor').map(i => i.d.visor));
    ctl.appendChild(swatchRow(tr('gar_visor'), H.visor, (c, live) => { H.visor = c; upd(); if (!live) rer(); }, vis));
    const vf = ['tint'].concat(ownedOf('visor').some(i => i.d.visorFin === 'mirror') || ['mirror'].includes(H.visorFin) ? ['mirror'] : [], ownedOf('visor').some(i => i.d.visorFin === 'iri') || H.visorFin === 'iri' ? ['iri'] : []);
    ctl.appendChild(pillRow(tr('hed_vfin'), vf, H.visorFin || 'tint', p => { H.visorFin = p; upd(); rer(); }, p => tr('vf_' + p)));
    ctl.appendChild(el('h4', '', catLabel('visor'))); const ob = el('div', 'ownedgrid'); ownedOf('visor').forEach(it => { const b = el('button', 'ocard r-' + it.r); b.type = 'button'; b.appendChild(itemThumb(it, 96)); b.onclick = () => { H.visor = it.d.visor; H.visorFin = it.d.visorFin; upd(); rer(); }; ob.appendChild(b); }); ctl.appendChild(ob);
  } else if (A === 'detail') {
    ctl.appendChild(pillRow(tr('hed_vents'), [1, 0], H.vents ? 1 : 0, p => { H.vents = p; upd(); rer(); }, p => p ? tr('gar_on') : tr('gar_off')));
    const nrow = el('div', 'crow', `<label>${tr('hed_num')}</label><input id="hNum" class="tin" maxlength="3" value="${H.num || ''}" placeholder="${TEAMS[state.teamIdx].drivers[state.drvIdx].num}"><label>${tr('hed_name')}</label><input id="hName" class="tin" maxlength="10" value="${H.name || ''}" placeholder="${(TEAMS[state.teamIdx].drivers[state.drvIdx].name || '').split(' ').pop().slice(0, 3).toUpperCase()}">`);
    ctl.appendChild(nrow); nrow.querySelector('#hNum').oninput = e => { H.num = e.target.value.replace(/[^0-9]/g, ''); upd(); }; nrow.querySelector('#hName').oninput = e => { H.name = e.target.value.toUpperCase().replace(/[^A-Z0-9 .\-]/g, ''); upd(); };
    ctl.appendChild(swatchRow(tr('hed_numcol'), H.numCol, (c, live) => { H.numCol = c; H.nameCol = c; upd(); if (!live) rer(); }));
    // Sponsorenaufkleber: aktive Sponsoren + gekaufte Sponsorenlogos
    const spons = sponsorNames();
    ctl.appendChild(el('h4', '', tr('hed_spon')));
    const sb = el('div', 'pats'); if (!spons.length) sb.innerHTML = `<span class="mute small">${tr('hed_nospon')}</span>`;
    spons.forEach(nme => { const on = H.spon.includes(nme), b = el('button', 'pill' + (on ? ' on' : ''), nme); b.type = 'button'; b.onclick = () => { if (on) H.spon.splice(H.spon.indexOf(nme), 1); else { H.spon.push(nme); if (H.spon.length > 4) H.spon.shift(); } upd(); rer(); }; sb.appendChild(b); });
    ctl.appendChild(sb);
  } else {      // einzelner Bereich
    ctl.appendChild(el('p', 'mute small', tr('hed_area_note')));
    ctl.appendChild(swatchRow(tr('hed_area_col'), ar.c || H.base, (c, live) => { ar.c = c; upd(); if (!live) rer(); }));
    ctl.appendChild(swatchRow(tr('hed_grad2'), ar.c2 || ar.c || H.base, (c, live) => { ar.c2 = c; upd(); if (!live) rer(); }));
    ctl.appendChild(swatchRow(tr('gar_acc'), ar.acc || H.acc, (c, live) => { ar.acc = c; upd(); if (!live) rer(); }));
    ctl.appendChild(pillRow(tr('gar_pat'), pats, ar.pat || H.pat || 'none', p => { ar.pat = p; if (!ar.c) ar.c = H.base; upd(); rer(); }, patName));
    const cb = el('button', 'btn', tr('hed_area_reset')); cb.type = 'button'; cb.onclick = () => { delete H.areas[A]; upd(); rer(); }; ctl.appendChild(cb);
  }
  // Speicherplätze, Code, Zurücksetzen
  const box = el('div', 'slots'); box.innerHTML = `<b>${tr('gar_slots')}</b>`;
  d.slotsH.forEach((s, i) => { const b = el('button', 'slot' + (s ? ' full' : ''), s ? '' : '+'); b.type = 'button'; if (s) b.appendChild(itemThumb({ cat: 'helm', d: s }, 56)); b.title = s ? tr('gar_load') : tr('gar_save');
    b.onclick = () => { if (s) { d.helm = Object.assign(helmNorm(s), { on: true }); } else d.slotsH[i] = helmNorm(H); ecoSave(); rer(); }; b.oncontextmenu = e => { e.preventDefault(); d.slotsH[i] = null; ecoSave(); rer(); }; box.appendChild(b); });
  ctl.appendChild(box);
  const cbx = el('div', 'codebox', `<input id="codeIn" type="text" placeholder="${tr('gar_code')}" aria-label="${tr('gar_code')}"><button class="btn" id="codeCopy" type="button">${tr('gar_copy')}</button><button class="btn" id="codeImp" type="button">${tr('gar_import')}</button>`); ctl.appendChild(cbx);
  cbx.querySelector('#codeCopy').onclick = () => { const code = btoa(unescape(encodeURIComponent(JSON.stringify({ k: 'helm2', d: helmNorm(H) })))); cbx.querySelector('#codeIn').value = code; try { navigator.clipboard.writeText(code); } catch (e) { /* manuell */ } toastShop(tr('gar_copied')); };
  cbx.querySelector('#codeImp').onclick = () => { try { const o = JSON.parse(decodeURIComponent(escape(atob(cbx.querySelector('#codeIn').value.trim())))); if (o.k !== 'helm2') throw 0; const n = helmNorm(o.d); const f = unlockedFins('helm'); if (!f.includes(n.fin)) n.fin = 'gloss'; d.helm = Object.assign(n, { on: true }); ecoSave(); rer(); } catch (e) { toastShop(tr('gar_bad'), true); } };
  const rb = el('button', 'btn', tr('gar_default')); rb.type = 'button'; rb.onclick = () => { d.helm.on = false; ecoSave(); rer(); }; ctl.appendChild(rb);
}

// ---- Hauptmenü-Hintergrund: eigenes Auto in animierter Garage ----------------------------------------------------------------
let MSHOW = null;
function killMenuShow() { if (MSHOW) { try { MSHOW.dispose(); } catch (e) { /* weg */ } MSHOW = null; } }
function startMenuShow() {
  killMenuShow(); if (!has3D()) return; const cv = $('#menuCv'); if (!cv) return;
  try { MSHOW = new Showroom(cv, { mode: 'menu' }); MSHOW.setLoadout(loadoutNow()); MSHOW.camPreset('orbit'); MSHOW.start(); } catch (e) { MSHOW = null; }
}
