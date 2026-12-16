// ---- Auto-Setup vor jedem Rennen: Frontflügel, Heckflügel, Reifen, Bremsbalance, Differenzial -------
// Die Werte wirken direkt in stepCar(): Abtrieb/Höchstgeschwindigkeit (applySetupWing), Einlenken
// (Frontflügel), Heck-Grip und Traktion (Heckflügel), Blockieren vorn/hinten (Bremsbalance).
function setupEffects() {
  const fw = SETUP.fw || 0, rw = SETUP.rw || 0, bias = SETUP.bias || 0, diff = SETUP.diff || 0;
  const pct = v => clamp(Math.round(50 + v), 4, 98);
  return {
    down: pct(4.2 * fw + 6.4 * rw), top: pct(-(2.1 * fw + 4.6 * rw)), turn: pct(7 * fw - 1.5 * rw), rearg: pct(8 * rw - 2 * fw + 3 * diff),
    brake: pct(38 - Math.abs(bias) * 38 + 6 * (rw > 0 ? 1 : 0)), trac: pct(6 * rw + 5 * diff),
  };
}
function setupRecommend(tdef) {
  const t = buildTrack(tdef), z = drsBuildZones(t); const frac = z.reduce((a, q) => a + q.len, 0) / t.L;
  const rw = Math.round(clamp(4 - frac * 14, -5, 5)), fw = Math.round(clamp(rw * 0.7 + 0.5, -5, 5));
  return { fw, rw };
}
let setupCtx = null;
function needCarSetup(o) {
  if (o._ps || o.lesson || o.type === 'demo' || OPT.preSetup === 0 || typeof openCarSetup !== 'function') return false;
  if (o.type === 'race') return true;
  return !!(o.qs && typeof QS !== 'undefined' && QS && QS.stage === 1);
}
function openCarSetup(o) {
  setupCtx = o;
  const tdef = TRACKS[o.trackIdx];
  let ov = document.getElementById('carSetupOv');
  if (!ov) { ov = document.createElement('div'); ov.id = 'carSetupOv'; ov.className = 'ov'; document.body.appendChild(ov); }
  ov.hidden = false;
  const row = (id, k, min, max, v, fmt) => `<div class="arow"><label for="${id}">${tr(k)}</label><input type="range" id="${id}" min="${min}" max="${max}" value="${v}"><output id="o_${id}">${fmt(v)}</output></div>`;
  const bar = (k, id) => `<div class="eff"><span>${tr(k)}</span><i><u id="${id}"></u></i></div>`;
  const rec = setupRecommend(tdef);
  const wx = tr('wx_m_' + (state.weather || 'dynamic'));
  ov.innerHTML = `<div class="setbox"><h2>${tr('cs_title')}</h2><p class="mute">${tdef.country} · ${tdef.circuit} · ${tr('cs_wx')}: ${wx}</p>
    <div class="setgrid"><div>
      ${row('csFW', 'cs_fw', -5, 5, SETUP.fw || 0, v => (v > 0 ? '+' : '') + v)}
      ${row('csRW', 'cs_rw', -5, 5, SETUP.rw || 0, v => (v > 0 ? '+' : '') + v)}
      ${row('csBB', 'set_bias', -10, 10, Math.round((SETUP.bias || 0) * 10), v => (56 + v * 0.4).toFixed(1) + ' %')}
      ${row('csDF', 'set_diff', -10, 10, Math.round((SETUP.diff || 0) * 10), v => Math.round(50 + v * 3) + ' %')}
      <div class="tyrepick" id="csTy">${TYRES.map(t => `<button type="button" class="tyb${state.tyre === t ? ' on' : ''}" data-t="${t}" style="--tc:${COMP[t].col}"><i></i>${tr('tyre_' + t)}</button>`).join('')}</div>
      <div class="btns sm"><button class="btn" id="csRec" type="button">${tr('cs_rec')} (${rec.fw > 0 ? '+' : ''}${rec.fw} / ${rec.rw > 0 ? '+' : ''}${rec.rw})</button><button class="btn" id="csReset" type="button">${tr('cs_reset')}</button></div>
    </div><div class="effs"><h3>${tr('cs_effect')}</h3>${bar('cs_e_down', 'efDown')}${bar('cs_e_top', 'efTop')}${bar('cs_e_turn', 'efTurn')}${bar('cs_e_rear', 'efRear')}${bar('cs_e_brake', 'efBrake')}${bar('cs_e_trac', 'efTrac')}<p class="mute">${tr('cs_hint')}</p></div></div>
    <div class="btns"><button class="btn pri" id="csGo" type="button">${tr('cs_go')}</button><button class="btn" id="csCancel" type="button">${tr('btn_menu')}</button></div></div>`;
  const upd = () => {
    const e = setupEffects();
    [['efDown', e.down], ['efTop', e.top], ['efTurn', e.turn], ['efRear', e.rearg], ['efBrake', e.brake], ['efTrac', e.trac]].forEach(([id, v]) => { document.getElementById(id).style.width = v + '%'; });
  };
  const bind = (id, f, fmt) => { const el = document.getElementById(id); el.oninput = () => { const v = +el.value; document.getElementById('o_' + id).textContent = fmt(v); f(v); saveSetup(); upd(); }; };
  bind('csFW', v => { SETUP.fw = v; }, v => (v > 0 ? '+' : '') + v);
  bind('csRW', v => { SETUP.rw = v; }, v => (v > 0 ? '+' : '') + v);
  bind('csBB', v => { SETUP.bias = v / 10; }, v => (56 + v * 0.4).toFixed(1) + ' %');
  bind('csDF', v => { SETUP.diff = v / 10; }, v => Math.round(50 + v * 3) + ' %');
  ov.querySelectorAll('#csTy .tyb').forEach(b => b.onclick = () => { state.tyre = b.dataset.t; store.set('tyre', state.tyre); ov.querySelectorAll('#csTy .tyb').forEach(x => x.classList.toggle('on', x === b)); });
  const setAll = (fw, rw) => { SETUP.fw = fw; SETUP.rw = rw; document.getElementById('csFW').value = fw; document.getElementById('csRW').value = rw; document.getElementById('o_csFW').textContent = (fw > 0 ? '+' : '') + fw; document.getElementById('o_csRW').textContent = (rw > 0 ? '+' : '') + rw; saveSetup(); upd(); };
  document.getElementById('csRec').onclick = () => setAll(rec.fw, rec.rw);
  document.getElementById('csReset').onclick = () => { setAll(0, 0); SETUP.bias = 0; SETUP.diff = 0; ['csBB', 'csDF'].forEach(id => { document.getElementById(id).value = 0; }); document.getElementById('o_csBB').textContent = '56.0 %'; document.getElementById('o_csDF').textContent = '50 %'; saveSetup(); upd(); };
  document.getElementById('csGo').onclick = () => { ov.hidden = true; const o2 = Object.assign({}, setupCtx, { _ps: true }); startSession(o2); };
  document.getElementById('csCancel').onclick = () => { ov.hidden = true; if (typeof QS !== 'undefined') QS = null; quitToMain(); };
  upd();
}
