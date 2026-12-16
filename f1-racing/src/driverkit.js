// ---- Fahrer-Konfigurator: eigener Fahrer, Porträt, Aussehen, Team, Auto, Sponsor --------------------
const SKINS = ['#f6d5bd', '#eab98f', '#d39a6a', '#b57a4f', '#8c5a36', '#5b3a22'];
const HAIR_STYLES = ['short', 'long', 'curly', 'bun', 'mohawk', 'bald'];
const HAIR_COLS = ['#15120f', '#3b2a1a', '#6b4423', '#b07a3a', '#d8b46a', '#c9ccd2', '#a02a1a', '#3a5bd0'];
const EYE_COLS = ['#3b6fa8', '#2f7a4f', '#6b4423', '#2a2a2a', '#7a8794'];
const BEARDS = ['none', 'stubble', 'full', 'goatee'];
const KIT_DEF = { on: 0, first: 'Alex', last: 'Racer', tla: 'RAC', num: 7, skin: 1, hair: 'short', hairCol: '#3b2a1a', eyes: '#3b6fa8', beard: 'none', glasses: 0, sponsor: '', sponsorCol: '#ffffff', nat: 'GBR' };
let KIT = null;
function kitGet() {
  if (KIT) return KIT;
  let k = null; try { k = JSON.parse(store.get('drvkit', 'null')); } catch (e) { k = null; }
  KIT = Object.assign({}, KIT_DEF, k && typeof k === 'object' ? k : {});
  KIT.num = clamp(KIT.num | 0, 1, 99); KIT.skin = clamp(KIT.skin | 0, 0, SKINS.length - 1);
  return KIT;
}
function kitSave() { store.set('drvkit', JSON.stringify(KIT)); }
const kitTla = last => (String(last || 'XXX').normalize('NFD').replace(/[^A-Za-z]/g, '').toUpperCase() + 'XXX').slice(0, 3);
const DRV_ORIG = {};
function applyDriverKit() {
  TEAMS.forEach((t, ti) => t.drivers.forEach((d, di) => { const k = ti + ':' + di; if (!DRV_ORIG[k]) DRV_ORIG[k] = { first: d.first, last: d.last, tla: d.tla, num: d.num, nat: d.nat }; Object.assign(d, DRV_ORIG[k]); delete d.custom; }));
  const kit = kitGet(); if (!kit.on) return;
  const d = TEAMS[state.teamIdx].drivers[state.drvIdx];
  d.first = kit.first || 'Alex'; d.last = kit.last || 'Racer'; d.tla = kit.tla || kitTla(kit.last); d.num = kit.num; d.nat = kit.nat || 'GBR'; d.custom = true;
  const h = eco().helm; h.num = String(kit.num); h.name = (kit.last || '').toUpperCase().slice(0, 10);
}
function drvOrig(ti, di) { const k = ti + ':' + di; return DRV_ORIG[k] || TEAMS[ti].drivers[di]; }

// ---- Porträt ----------------------------------------------------------------------------------------------
function drawPortrait(cv, k, suit) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height, cx = W / 2;
  const team = TEAMS[state.teamIdx];
  g.clearRect(0, 0, W, H);
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#1c2230'); bg.addColorStop(1, '#0d1018'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = team.color; g.globalAlpha = 0.22; g.beginPath(); g.arc(cx, H * 0.55, W * 0.5, 0, 7); g.fill(); g.globalAlpha = 1;
  const skin = SKINS[k.skin] || SKINS[1], shade = '#00000026';
  // Schultern / Rennanzug
  g.fillStyle = (suit && suit.main) || team.color; g.beginPath(); g.moveTo(cx - W * 0.46, H); g.quadraticCurveTo(cx - W * 0.42, H * 0.74, cx - W * 0.16, H * 0.7); g.lineTo(cx + W * 0.16, H * 0.7); g.quadraticCurveTo(cx + W * 0.42, H * 0.74, cx + W * 0.46, H); g.closePath(); g.fill();
  g.fillStyle = (suit && suit.sec) || team.accent; g.fillRect(cx - W * 0.46, H * 0.9, W * 0.92, H * 0.03);
  g.fillStyle = '#ffffffcc'; g.font = '700 ' + Math.round(W * 0.075) + 'px sans-serif'; g.textAlign = 'center'; g.fillText(team.short.toUpperCase(), cx, H * 0.84);
  // Hals + Kopf
  g.fillStyle = skin; g.fillRect(cx - W * 0.09, H * 0.56, W * 0.18, H * 0.17);
  g.fillStyle = shade; g.fillRect(cx - W * 0.09, H * 0.56, W * 0.18, H * 0.04);
  const hx0 = cx, hy = H * 0.4, hw = W * 0.2, hh = H * 0.23;
  const hairBack = () => {
    g.fillStyle = k.hairCol;
    if (k.hair === 'long') { g.beginPath(); g.ellipse(hx0, hy + hh * 0.2, hw * 1.28, hh * 1.25, 0, 0, 7); g.fill(); }
    if (k.hair === 'bun') { g.beginPath(); g.arc(hx0, hy - hh * 1.05, hw * 0.42, 0, 7); g.fill(); }
  };
  hairBack();
  g.fillStyle = skin; g.beginPath(); g.ellipse(hx0 - hw, hy + hh * 0.1, hw * 0.16, hh * 0.22, 0, 0, 7); g.ellipse(hx0 + hw, hy + hh * 0.1, hw * 0.16, hh * 0.22, 0, 0, 7); g.fill();
  g.beginPath(); g.ellipse(hx0, hy, hw, hh, 0, 0, 7); g.fill();
  // Bart
  if (k.beard !== 'none') {
    g.fillStyle = k.hairCol; g.globalAlpha = k.beard === 'stubble' ? 0.35 : 0.95;
    g.beginPath();
    if (k.beard === 'goatee') { g.ellipse(hx0, hy + hh * 0.78, hw * 0.34, hh * 0.3, 0, 0, 7); g.rect(hx0 - hw * 0.34, hy + hh * 0.38, hw * 0.68, hh * 0.1); }
    else { g.moveTo(hx0 - hw * 0.96, hy + hh * 0.1); g.quadraticCurveTo(hx0 - hw * 0.9, hy + hh * 1.1, hx0, hy + hh * 1.08); g.quadraticCurveTo(hx0 + hw * 0.9, hy + hh * 1.1, hx0 + hw * 0.96, hy + hh * 0.1); g.quadraticCurveTo(hx0, hy + hh * 0.45, hx0 - hw * 0.96, hy + hh * 0.1); }
    g.fill(); g.globalAlpha = 1;
  }
  // Haare vorn
  g.fillStyle = k.hairCol;
  if (k.hair === 'short' || k.hair === 'long' || k.hair === 'bun') { g.beginPath(); g.ellipse(hx0, hy - hh * 0.35, hw * 1.04, hh * 0.72, 0, Math.PI, 0); g.fill(); }
  else if (k.hair === 'curly') { for (let i = 0; i < 9; i++) { const a = Math.PI + i / 8 * Math.PI; g.beginPath(); g.arc(hx0 + Math.cos(a) * hw * 1.0, hy - hh * 0.2 + Math.sin(a) * hh * 0.95, hw * 0.24, 0, 7); g.fill(); } g.beginPath(); g.ellipse(hx0, hy - hh * 0.5, hw * 0.9, hh * 0.5, 0, Math.PI, 0); g.fill(); }
  else if (k.hair === 'mohawk') { g.beginPath(); g.moveTo(hx0 - hw * 0.18, hy - hh * 0.8); g.lineTo(hx0, hy - hh * 1.5); g.lineTo(hx0 + hw * 0.18, hy - hh * 0.8); g.closePath(); g.fill(); }
  // Gesicht
  const ey = hy - hh * 0.05;
  g.fillStyle = '#fff'; g.beginPath(); g.ellipse(hx0 - hw * 0.4, ey, hw * 0.2, hh * 0.09, 0, 0, 7); g.ellipse(hx0 + hw * 0.4, ey, hw * 0.2, hh * 0.09, 0, 0, 7); g.fill();
  g.fillStyle = k.eyes; g.beginPath(); g.arc(hx0 - hw * 0.4, ey, hh * 0.075, 0, 7); g.arc(hx0 + hw * 0.4, ey, hh * 0.075, 0, 7); g.fill();
  g.fillStyle = '#111'; g.beginPath(); g.arc(hx0 - hw * 0.4, ey, hh * 0.035, 0, 7); g.arc(hx0 + hw * 0.4, ey, hh * 0.035, 0, 7); g.fill();
  g.strokeStyle = k.hairCol; g.lineWidth = Math.max(2, W * 0.012); g.beginPath(); g.moveTo(hx0 - hw * 0.62, ey - hh * 0.17); g.lineTo(hx0 - hw * 0.2, ey - hh * 0.2); g.moveTo(hx0 + hw * 0.2, ey - hh * 0.2); g.lineTo(hx0 + hw * 0.62, ey - hh * 0.17); g.stroke();
  g.strokeStyle = '#00000040'; g.lineWidth = Math.max(1.5, W * 0.008); g.beginPath(); g.moveTo(hx0, ey + hh * 0.12); g.lineTo(hx0 - hw * 0.06, ey + hh * 0.42); g.lineTo(hx0 + hw * 0.08, ey + hh * 0.43); g.stroke();
  g.strokeStyle = '#7a3a3a'; g.lineWidth = Math.max(2, W * 0.011); g.beginPath(); g.moveTo(hx0 - hw * 0.26, ey + hh * 0.66); g.quadraticCurveTo(hx0, ey + hh * 0.78, hx0 + hw * 0.26, ey + hh * 0.66); g.stroke();
  if (k.glasses) { g.strokeStyle = '#111'; g.lineWidth = Math.max(2, W * 0.012); g.strokeRect(hx0 - hw * 0.68, ey - hh * 0.14, hw * 0.54, hh * 0.28); g.strokeRect(hx0 + hw * 0.14, ey - hh * 0.14, hw * 0.54, hh * 0.28); g.beginPath(); g.moveTo(hx0 - hw * 0.14, ey); g.lineTo(hx0 + hw * 0.14, ey); g.stroke(); }
  g.fillStyle = '#ffd60a'; g.font = '800 ' + Math.round(W * 0.14) + 'px "Big Shoulders Display",sans-serif'; g.textAlign = 'left'; g.fillText('#' + k.num, W * 0.06, H * 0.14);
}
function kitPortraitUrl() { const c = document.createElement('canvas'); c.width = 120; c.height = 140; const x = ecoX(); drawPortrait(c, kitGet(), x.suit ? suitNorm(x.suit) : null); return c.toDataURL('image/png'); }

// ---- Oberfläche ---------------------------------------------------------------------------------------------
function renderDriverKit() {
  const body = $('#ecoBody'), k = kitGet(), x = ecoX(), d = eco(), t = TEAMS[state.teamIdx];
  const upd = () => { k.tla = (k.tla || kitTla(k.last)).toUpperCase().slice(0, 3); kitSave(); applyDriverKit(); ecoSave(); const cv = $('#kitCv'); if (cv) drawPortrait(cv, k, x.suit ? suitNorm(x.suit) : null); };
  body.innerHTML = `<div class="kit"><div class="kitl"><canvas id="kitCv" width="240" height="280"></canvas>
      <label class="chk big" for="kitOn"><input type="checkbox" id="kitOn"${k.on ? ' checked' : ''}> ${tr('kit_on')}</label>
      <div class="kitf"><label>${tr('kit_first')}<input id="kFirst" maxlength="14" value="${k.first.replace(/"/g, '')}"></label><label>${tr('kit_last')}<input id="kLast" maxlength="14" value="${k.last.replace(/"/g, '')}"></label>
      <label>${tr('kit_tla')}<input id="kTla" maxlength="3" value="${k.tla}"></label><label>${tr('kit_num')}<input id="kNum" type="number" min="1" max="99" value="${k.num}"></label><label>${AD('Nationalität', 'Nationality')} ${flagOf(k.nat || 'GBR')}<select id="kNat">${NAT_LIST.map(n => `<option value="${n}"${n === (k.nat || 'GBR') ? ' selected' : ''}>${flagOf(n)} ${n}</option>`).join('')}</select></label></div>
      <p class="mute small" id="kNote"></p></div>
    <div class="kitr" id="kitCtl"></div></div>`;
  const ctl = $('#kitCtl'), re = () => { renderDriverKit(); };
  ctl.appendChild(el('h4', '', tr('kit_team')));
  const tb = el('div', 'pats'); TEAMS.forEach((tm, i) => { const b = el('button', 'pill' + (i === state.teamIdx ? ' on' : ''), tm.short); b.type = 'button'; b.style.borderColor = i === state.teamIdx ? tm.color : ''; b.onclick = () => { state.teamIdx = i; state.drvIdx = Math.min(state.drvIdx, 1); store.set('team', i); upd(); re(); }; tb.appendChild(b); }); ctl.appendChild(tb);
  const sb = el('div', 'pats'); t.drivers.forEach((dr, i) => { const o = drvOrig(state.teamIdx, i); const b = el('button', 'pill' + (i === state.drvIdx ? ' on' : ''), tr('kit_seat', { n: i + 1 }) + ' · ' + o.first + ' ' + o.last); b.type = 'button'; b.onclick = () => { state.drvIdx = i; upd(); re(); }; sb.appendChild(b); }); ctl.appendChild(sb);
  ctl.appendChild(el('h4', '', tr('kit_portrait')));
  const sk = el('div', 'crow', `<label>${tr('kit_skin')}</label>`), sw = el('div', 'cols'); SKINS.forEach((c, i) => { const b = el('button', 'sw' + (k.skin === i ? ' on' : '')); b.type = 'button'; b.style.background = c; b.onclick = () => { k.skin = i; upd(); sw.querySelectorAll('.sw').forEach((q, j) => q.classList.toggle('on', j === i)); }; sw.appendChild(b); }); sk.appendChild(sw); ctl.appendChild(sk);
  ctl.appendChild(pillRow(tr('kit_hair'), HAIR_STYLES, k.hair, p => { k.hair = p; upd(); re(); }, p => tr('hair_' + p)));
  const simple = (label, list, key) => { const r = el('div', 'crow', `<label>${label}</label>`), s = el('div', 'cols'); list.forEach(c => { const b = el('button', 'sw' + (k[key] === c ? ' on' : '')); b.type = 'button'; b.style.background = c; b.onclick = () => { k[key] = c; upd(); s.querySelectorAll('.sw').forEach(q => q.classList.toggle('on', q.style.background === b.style.background)); }; s.appendChild(b); }); r.appendChild(s); return r; };
  ctl.appendChild(simple(tr('kit_haircol'), HAIR_COLS, 'hairCol')); ctl.appendChild(simple(tr('kit_eyes'), EYE_COLS, 'eyes'));
  ctl.appendChild(pillRow(tr('kit_beard'), BEARDS, k.beard, p => { k.beard = p; upd(); re(); }, p => tr('beard_' + p)));
  ctl.appendChild(pillRow(tr('kit_glasses'), [0, 1], k.glasses, p => { k.glasses = p; upd(); re(); }, p => p ? tr('gar_on') : tr('gar_off')));
  // Aussehen: Helm, Anzug, Handschuhe (wirken direkt in Cockpit, Garage und Podium)
  ctl.appendChild(el('h4', '', tr('kit_look')));
  const hm = d.helm; if (!hm.on) Object.assign(hm, helmNorm({ base: '#f2f2f2', acc: t.accent, pat: 'stripe' }));
  const setH = (key, v, live) => { hm[key] = v; hm.on = true; ecoSave(); if (!live) re(); };
  ctl.appendChild(swatchRow(tr('kit_helm_main'), hm.base || hm.main, (c, live) => setH('base', c, live)));
  ctl.appendChild(swatchRow(tr('kit_helm_acc'), hm.acc, (c, live) => setH('acc', c, live)));
  ctl.appendChild(pillRow(tr('kit_helm_pat'), H_PATS, hm.pat || 'none', p => setH('pat', p), patName));
  const su = x.suit || (x.suit = suitNorm({ main: t.color, sec: t.accent })), gl = x.glove || (x.glove = gloveNorm());
  ctl.appendChild(swatchRow(tr('kit_suit_main'), su.main, (c, live) => { su.main = c; upd(); if (!live) re(); }));
  ctl.appendChild(swatchRow(tr('kit_suit_sec'), su.sec, (c, live) => { su.sec = c; upd(); if (!live) re(); }));
  ctl.appendChild(swatchRow(tr('kit_glove'), gl.main, (c, live) => { gl.main = c; upd(); if (!live) re(); }));
  const eb = el('div', 'btns sm'); const b1 = el('button', 'btn', '✎ ' + tr('m_helmed')); b1.type = 'button'; b1.onclick = () => { ecoTab = 'helm'; renderEco(); };
  const b2 = el('button', 'btn', '🏎 ' + tr('m_garage')); b2.type = 'button'; b2.onclick = () => { ecoTab = 'garage'; renderEco(); }; eb.appendChild(b1); eb.appendChild(b2); ctl.appendChild(eb);
  // Auto: Lackierung + Sponsor
  ctl.appendChild(el('h4', '', tr('kit_car')));
  const lv = d.liv; if (!lv.on) Object.assign(lv, livNorm({ main: t.color, sec: t.accent, acc: '#ffffff', pat: 'stripe' }), { on: false });
  const setL = (key, v, live) => { lv[key] = v; lv.on = true; ecoSave(); if (!live) re(); };
  ctl.appendChild(swatchRow(tr('gar_main'), lv.main, (c, live) => setL('main', c, live)));
  ctl.appendChild(swatchRow(tr('gar_sec'), lv.sec, (c, live) => setL('sec', c, live)));
  ctl.appendChild(swatchRow(tr('gar_acc'), lv.acc, (c, live) => setL('acc', c, live)));
  ctl.appendChild(pillRow(tr('gar_pat'), L_PATS, lv.pat || 'none', p => setL('pat', p), patName));
  const sp = el('div', 'crow', `<label>${tr('kit_sponsor')}</label><input id="kSpon" maxlength="10" placeholder="${tr('kit_sponsor_ph')}" value="${(lv.sp || '').replace(/"/g, '')}">`); ctl.appendChild(sp);
  ctl.appendChild(swatchRow(tr('kit_sponsor_col'), lv.spc || '#ffffff', (c, live) => setL('spc', c, live)));
  ctl.appendChild(el('p', 'mute small', tr('kit_car_note')));
  const bind = (id, f) => { const e = document.getElementById(id); e.oninput = () => { f(e.value); upd(); }; };
  bind('kFirst', v => { k.first = v.trim().slice(0, 14) || 'Alex'; }); bind('kLast', v => { k.last = v.trim().slice(0, 14) || 'Racer'; k.tla = kitTla(k.last); document.getElementById('kTla').value = k.tla; });
  bind('kTla', v => { k.tla = v.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3) || kitTla(k.last); });   const nsel = $('#kNat'); if (nsel) nsel.onchange = e => { k.nat = e.target.value; kitSave(); applyDriverKit(); ecoSave(); renderDriverKit(); };
  bind('kNum', v => { k.num = clamp(parseInt(v, 10) || 1, 1, 99); noteNum(); });
  const noteNum = () => { const clash = TEAMS.flatMap((tm, ti) => tm.drivers.map((dr, di) => ({ o: drvOrig(ti, di), me: ti === state.teamIdx && di === state.drvIdx }))).find(q => !q.me && q.o.num === k.num); document.getElementById('kNote').textContent = clash ? tr('kit_num_clash', { n: clash.o.last }) : ''; }; noteNum();
  document.getElementById('kitOn').onchange = e => { k.on = e.target.checked ? 1 : 0; upd(); };
  const ks = document.getElementById('kSpon'); ks.oninput = () => { lv.sp = ks.value.slice(0, 10); lv.on = true; ecoSave(); };
  upd();
}
