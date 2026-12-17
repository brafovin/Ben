// ---- Hauptmenü 2.0: Navigation, Top-Bar, Eingabe (Tastatur/Maus/Gamepad), Montage, Pausenmenü --------------------------------------------
function m25esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function m25label(k, it) { if (k === 'web') return m25t('web'); if (k === 'lang') return tr('opt_lang'); return tr(it[1]); }
function m25desc(k, it) { if (k === 'web') return m25t('web_d'); if (k === 'lang') return m25t('lang'); if (it[2]) { const v = tr(it[2]); if (v && v !== it[2]) return v; } return m25t('d_' + k) || ''; }
function m25old(sel) { const r = document.getElementById('main'); const b = r && r.querySelector(sel); if (b) { b.click(); return true; } return false; }
function m25run(k) {
  if (k === 'lang') { m25showLang(true); return; }
  if (k === 'web') { const b = document.getElementById('siteBtn'); if (b) b.click(); return; }
  const pills = ['garage', 'profile', 'stats', 'settings'];
  if (pills.indexOf(k) >= 0) { m25old('.pill[data-m="' + k + '"]'); return; }
  m25old('.mode[data-m="' + k + '"]');
}
function m25moreItems() { // alle übrigen Funktionen des alten Menüs automatisch einsammeln (nichts geht verloren)
  const r = document.getElementById('main'); if (!r) return []; const used = M25_MAIN.map(x => x[0]), out = [];
  r.querySelectorAll('.mode[data-m]').forEach(b => { if (used.indexOf(b.dataset.m) < 0) out.push({ ic: (b.querySelector('i') || {}).textContent || '▸', tx: (b.querySelector('b') || b).textContent.trim(), el: b }); });
  r.querySelectorAll('.metarow [data-h]').forEach(b => out.push({ ic: '★', tx: b.textContent.replace(/\s+/g, ' ').trim(), el: b }));
  r.querySelectorAll('.opts.sec .pill[data-m]').forEach(b => { if (used.indexOf(b.dataset.m) < 0) out.push({ ic: '▸', tx: b.textContent.replace(/\s+/g, ' ').trim(), el: b }); });
  const intro = r.querySelector('.pill[data-m="intro"]'); if (intro) out.push({ ic: '▶', tx: intro.textContent.trim(), el: intro });
  return out;
}
function m25tile() {
  const r = document.getElementById('main'); let t = null;
  try { const cont = r.querySelector('.mode.cont'); if (cont) t = { ic: '🏆', k: m25t('cont'), s: cont.querySelector('span') ? cont.querySelector('span').textContent : '', f: () => cont.click() }; } catch (e) { /* */ }
  if (!t) { try { if (dailyState().can) t = { ic: '🎁', k: m25t('daily'), s: '', f: () => { const b = r.querySelector('.dailyb button'); if (b) b.click(); else openHub('daily'); } }; } catch (e) { /* */ } }
  if (!t) { const tips = m25t('tips'); t = { ic: '💡', k: m25t('tip'), s: tips[Math.floor(Date.now() / 60000) % tips.length], f: null }; }
  return t;
}
function m25topbar() {
  let name = 'Driver', lv = 1, dot = false, col = '#e8002d';
  try { const L = loadoutNow(); name = ((L.drv.first || '') + ' ' + (L.drv.last || '')).trim() || L.drv.name || name; col = L.team.color; } catch (e) { /* */ }
  try { lv = lvlInfo(meta().xp).lvl; } catch (e) { /* */ }
  try { dot = dailyState().can || [...meta().q.d.list, ...meta().q.w.list].some(q => q.done && !q.got); } catch (e) { /* */ }
  let bal = '0'; try { bal = fmtCoins(eco().bal); } catch (e) { /* */ }
  return `<button class="m25tb prof" data-a="prof" type="button" title="${m25esc(m25t('prof'))}"><i style="background:${col}">${m25esc(name.charAt(0))}</i><span><b>${m25esc(name)}</b><small>Lv ${lv}</small></span></button>
    <button class="m25tb coin" data-a="coins" type="button" title="Coins"><span>🪙</span><b>${m25esc(bal)}</b></button>
    <button class="m25tb ic" data-a="notif" type="button" title="${m25esc(m25t('notif'))}">🔔${dot ? '<u></u>' : ''}</button>
    <button class="m25tb ic" data-a="adm" type="button" title="Admin">🛡</button>
    <button class="m25tb ic" data-a="set" type="button" title="${m25esc(tr('m_settings'))}">⚙</button>`;
}
function m25mount() {
  const r = document.getElementById('main'); if (!r || scr !== 'main') return;
  try { if (typeof MSHOW !== 'undefined' && MSHOW) { MSHOW.dispose(); MSHOW = null; } } catch (e) { /* */ }
  const old = document.getElementById('m25'); if (old) old.remove();
  r.classList.add('m25on'); M25.more = false; M25.lang = false;
  if (!M25X.cv) { M25X.cv = document.createElement('canvas'); M25X.cv.className = 'm25cv'; }
  const root = document.createElement('div'); root.id = 'm25'; root.className = 'm25';
  const prim = M25_MAIN.map((it, i) => `<button class="m25i${i < 6 ? '' : ' sm'}${i === M25.cur ? ' on' : ''}" data-i="${i}" type="button"><b>${m25esc(m25label(it[0], it))}</b></button>`);
  const tile = m25tile(), slog = (typeof LP_SLOGAN !== 'undefined' && LP_SLOGAN[LANG]) || '';
  root.innerHTML = `<div class="m25wipe"></div><div class="m25vig"></div><div class="m25dof l"></div><div class="m25dof r"></div>
    <div class="m25strip"><span>${m25esc(slog)}</span><span>${m25esc(slog)}</span></div>
    <div class="m25brand"><svg viewBox="0 0 44 44" aria-hidden="true"><rect width="44" height="44" rx="8" fill="#e8002d"/><path d="M8 30 L16 12 H36 L33 18 H21 L19 22 H30 L27 28 H16 L14 34 H6 Z" fill="#fff"/></svg><div><b>FORMEL <i>FRITTEN</i></b><small>${m25esc(slog)}</small></div></div>
    <div class="m25top" id="m25top">${m25topbar()}</div>
    <div class="m25col"><nav class="m25nav" id="m25nav" aria-label="Main menu">${prim.slice(0, 6).join('')}<hr>${prim.slice(6).join('')}<button class="m25i sm more" data-a="more" type="button"><b>${m25esc(m25t('more'))} ▸</b></button></nav>
    <p class="m25desc" id="m25desc"></p>
    <button class="m25tile${tile.f ? '' : ' tip'}" id="m25tile" type="button"><span class="ic">${tile.ic}</span><span class="tx"><b>${m25esc(tile.k)}</b><small>${m25esc(tile.s)}</small></span></button></div>
    <div class="m25hint">${m25esc(m25t('hint'))}</div>
    <aside class="m25side" id="m25side" hidden></aside>`;
  root.insertBefore(M25X.cv, root.firstChild); r.appendChild(root);
  m25sync(true); m25bind(root, tile);
  M25.on = true; m25start(); try { Aud.mood('menu'); } catch (e) { /* */ }
}
function m25sync(noStage) {
  const it = M25_MAIN[M25.cur], d = document.getElementById('m25desc'); if (d) d.textContent = m25desc(it[0], it);
  document.querySelectorAll('#m25nav .m25i[data-i]').forEach(b => b.classList.toggle('on', +b.dataset.i === M25.cur));
  if (!noStage) m25setStage(it[3]);
}
function m25focus(i, snd) {
  const n = M25_MAIN.length; i = (i + n) % n; const ch = i !== M25.cur; M25.cur = i; if (ch && snd !== false) try { Aud.ui('tick'); } catch (e) { /* */ }
  m25sync(); const b = document.querySelector('#m25nav .m25i[data-i="' + i + '"]'); if (b && document.activeElement !== b && document.activeElement && document.activeElement.closest && document.activeElement.closest('#m25nav')) b.focus({ preventScroll: true });
}
function m25bind(root, tile) {
  root.querySelectorAll('#m25nav .m25i[data-i]').forEach(b => { const i = +b.dataset.i; b.onmouseenter = () => m25focus(i); b.onfocus = () => m25focus(i); b.onclick = () => { try { Aud.ui('confirm'); } catch (e) { /* */ } M25.cur = i; m25sync(); m25run(M25_MAIN[i][0]); }; });
  root.querySelector('[data-a="more"]').onclick = () => { try { Aud.ui('confirm'); } catch (e) { /* */ } m25showMore(true); };
  const tl = root.querySelector('#m25tile'); if (tile.f) tl.onclick = () => { try { Aud.ui('confirm'); } catch (e) { /* */ } tile.f(); };
  root.querySelectorAll('#m25top [data-a]').forEach(b => b.onclick = () => {
    const a = b.dataset.a; try { Aud.ui('confirm'); } catch (e) { /* */ }
    if (a === 'adm') m25old('.pill[data-m="admin"]'); else if (a === 'prof') m25old('.pill[data-m="profile"]'); else if (a === 'set') m25old('.pill[data-m="settings"]');
    else if (a === 'coins') { try { openHub('coins'); } catch (e) { /* */ } }
    else if (a === 'notif') { const q = document.querySelector('#main .dailyb button'); if (q) q.click(); else { try { openHub(dailyState().can ? 'daily' : 'quests'); } catch (e) { /* */ } } }
  });
  root.addEventListener('mousemove', e => { M25.mx = (e.clientX / innerWidth - 0.5) * 2; M25.my = (e.clientY / innerHeight - 0.5) * 2; });
  root.addEventListener('click', e => { if (M25.more || M25.lang) { if (!e.target.closest('.m25side, .m25i.more, .m25i[data-i="9"]')) m25closeSide(); } });
  const f = root.querySelector('#m25nav .m25i.on'); if (f && !document.querySelector('[id$="Ov"]:not([hidden])') && document.activeElement === document.body) { try { f.focus({ preventScroll: true }); } catch (e) { /* */ } }
}
function m25showMore(on) {
  const s = document.getElementById('m25side'); if (!s) return; M25.more = on; M25.lang = false; if (!on) { s.hidden = true; return; }
  const items = m25moreItems();
  s.innerHTML = `<h3>${m25esc(m25t('more'))}</h3><div class="m25grid">${items.map((x, i) => `<button class="m25card" data-j="${i}" type="button"><i>${m25esc(x.ic)}</i><b>${m25esc(x.tx)}</b></button>`).join('')}</div><button class="m25back" type="button">← ${m25esc(m25t('back'))}</button>`;
  s.hidden = false; s.querySelectorAll('.m25card').forEach(b => { const x = items[+b.dataset.j]; b.onmouseenter = () => { try { Aud.ui('tick'); } catch (e) { /* */ } }; b.onclick = () => { try { Aud.ui('confirm'); } catch (e) { /* */ } x.el.click(); }; });
  s.querySelector('.m25back').onclick = () => m25closeSide(); const f = s.querySelector('.m25card'); if (f) f.focus();
}
function m25showLang(on) {
  const s = document.getElementById('m25side'); if (!s) return; M25.lang = on; M25.more = false; if (!on) { s.hidden = true; return; }
  s.innerHTML = `<h3>${m25esc(m25t('lang'))}</h3><div class="m25grid lg">${LANGS.map(l => `<button class="m25card${LANG === l.c ? ' on' : ''}" data-l="${l.c}" type="button"><i>🌐</i><b>${m25esc(l.n)}</b></button>`).join('')}</div><button class="m25back" type="button">← ${m25esc(m25t('back'))}</button>`;
  s.hidden = false; s.querySelectorAll('.m25card').forEach(b => b.onclick = () => { try { Aud.ui('confirm'); } catch (e) { /* */ } setLang(b.dataset.l); renderMain(); });
  s.querySelector('.m25back').onclick = () => m25closeSide(); const f = s.querySelector('.m25card.on') || s.querySelector('.m25card'); if (f) f.focus();
}
function m25closeSide() { const s = document.getElementById('m25side'); if (s) s.hidden = true; M25.more = M25.lang = false; const b = document.querySelector('#m25nav .m25i.on'); if (b) b.focus({ preventScroll: true }); }
// ---- Eingabe ---------------------------------------------------------------------------------------------------------------------------
function m25blocked() { if (!M25.on || scr !== 'main') return true; if (document.querySelector('[id$="Ov"]:not([hidden]):not(#m25), .chessov, #chaosRoot')) return true; const a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return true; return false; }
function m25move(dir) {
  if (M25.more || M25.lang) { const cards = [...document.querySelectorAll('#m25side .m25card')]; if (!cards.length) return; let i = cards.indexOf(document.activeElement); i = i < 0 ? 0 : (i + dir + cards.length) % cards.length; cards[i].focus(); try { Aud.ui('tick'); } catch (e) { /* */ } return; }
  const items = [...document.querySelectorAll('#m25nav .m25i')]; let i = items.indexOf(document.activeElement); if (i < 0) i = M25.cur; i = (i + dir + items.length) % items.length; items[i].focus({ preventScroll: true }); if (items[i].dataset.i != null) m25focus(+items[i].dataset.i); else try { Aud.ui('tick'); } catch (e) { /* */ }
}
function m25key(e) {
  if (m25blocked()) return; const k = e.key;
  if (k === 'ArrowDown' || k === 's' || k === 'S') { e.preventDefault(); m25move(1); }
  else if (k === 'ArrowUp' || k === 'w' || k === 'W') { e.preventDefault(); m25move(-1); }
  else if (k === 'ArrowRight' && (M25.more || M25.lang)) { e.preventDefault(); m25move(1); }
  else if (k === 'ArrowLeft' && (M25.more || M25.lang)) { e.preventDefault(); m25move(-1); }
  else if (k === 'Escape' && (M25.more || M25.lang)) { e.preventDefault(); m25closeSide(); }
  else if (k === 'Enter' && document.activeElement === document.body) { e.preventDefault(); const b = document.querySelector('#m25nav .m25i.on'); if (b) b.click(); }
}
function m25pad() {
  if (!navigator.getGamepads || m25blocked()) return; let gp = null; try { gp = [...navigator.getGamepads()].find(g => g && g.connected); } catch (e) { return; } if (!gp) return;
  const P = M25.pad, up = gp.buttons[12] && gp.buttons[12].pressed || gp.axes[1] < -0.6, dn = gp.buttons[13] && gp.buttons[13].pressed || gp.axes[1] > 0.6, a = gp.buttons[0] && gp.buttons[0].pressed, b = gp.buttons[1] && gp.buttons[1].pressed;
  if (up && !P.u) m25move(-1); if (dn && !P.d) m25move(1); if (a && !P.a) { const el = document.activeElement && document.activeElement.closest && document.activeElement.closest('#m25') ? document.activeElement : document.querySelector('#m25nav .m25i.on'); if (el) el.click(); } if (b && !P.b && (M25.more || M25.lang)) m25closeSide();
  P.u = up; P.d = dn; P.a = a; P.b = b;
}
document.addEventListener('keydown', m25key);
// ---- Start/Stopp der Szene ----------------------------------------------------------------------------------------------------------
function m25sig() { try { const L = loadoutNow(); return JSON.stringify([state.teamIdx, state.drvIdx, L.liv, L.suit, L.helm, LANG]); } catch (e) { return String(state.teamIdx); } }
function m25start() {
  const X = M25X; if (!has3D() || (typeof OPT !== 'undefined' && OPT.menu3d === false)) { document.getElementById('m25').classList.add('flat'); return; }
  if (!X.r) { if (!m25initScene(X.cv)) { document.getElementById('m25').classList.add('flat'); return; } X.sig = m25sig(); }
  else if (X.sig !== m25sig()) { m25dispose(); X.sig = m25sig(); m25buildStages(); }
  X.last = 0; M25.cur = Math.min(M25.cur, M25_MAIN.length - 1); X.cur = ''; X.camNow = null; m25resize(); m25setStage('hero', true);
  cancelAnimationFrame(M25.raf); M25.raf = requestAnimationFrame(m25frame);
}
function m25dispose() {
  const X = M25X; X.scene.children.slice().forEach(o => { if (o.isLight) return; X.scene.remove(o); o.traverse(c => { if (c.geometry) c.geometry.dispose(); if (c.material) { [].concat(c.material).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); } }); });
  X.wire = null;
}
function m25off() { M25.on = false; cancelAnimationFrame(M25.raf); const r = document.getElementById('main'); if (r) r.classList.remove('m25on'); }
window.addEventListener('resize', () => { if (M25.on && M25X.r) m25resize(); });
document.addEventListener('visibilitychange', () => { M25X.last = 0; });
(function () {
  const _rm = renderMain; renderMain = function () { _rm.apply(this, arguments); try { m25mount(); } catch (e) { console.error('menu25', e); m25off(); } };
  const _kill = killMenuShow; killMenuShow = function () { _kill.apply(this, arguments); if (scr !== 'main') m25off(); };
})();

// ---- Pausenmenü im selben Stil: Audio / Grafik / Steuerung / Sprache direkt erreichbar -----------------------------------------------------
(function () {
  const _rp = renderPause, _pc = pmContent;
  renderPause = function (tab) {
    _rp.apply(this, arguments);
    const nav = document.querySelector('#pauseOv .pmnav'); if (!nav) return;
    const setBtn = nav.querySelector('[data-t="settings"]'), ex = [['audio', 'pm_s_audio'], ['gfx', 'pm_s_gfx'], ['keys', 'pm_s_keys']];
    const mk = (cls, lbl, fn, on) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pmb x' + (on ? ' on' : ''); b.textContent = lbl; b.onclick = () => { try { Aud.ui('confirm'); } catch (e) { /* */ } fn(); }; return b; };
    const frag = document.createDocumentFragment();
    ex.forEach(x => frag.appendChild(mk('', tr(x[1]), () => { pmTab = 'settings'; pmSub = x[0]; renderPause(); }, pmTab === 'settings' && pmSub === x[0])));
    frag.appendChild(mk('', tr('opt_lang'), () => { pmTab = 'lang'; renderPause(); }, pmTab === 'lang'));
    if (setBtn) { setBtn.after(frag); if (pmTab === 'settings' || pmTab === 'lang') setBtn.classList.remove('on'); } else nav.appendChild(frag);
    nav.querySelectorAll('.pmb').forEach(b => { b.onmouseenter = () => { try { Aud.ui('tick'); } catch (e) { /* */ } }; });
    const sub = nav.querySelector('small'); if (sub) sub.insertAdjacentHTML('beforebegin', '<div class="pmlogo">FORMEL <i>FRITTEN</i></div>');
  };
  pmContent = function () {
    if (pmTab !== 'lang') return _pc.apply(this, arguments);
    const m = document.getElementById('pmMain'); if (!m) return;
    m.innerHTML = `<h3>${m25esc(m25t('lang'))}</h3><div class="m25grid lg pm">${LANGS.map(l => `<button class="m25card${LANG === l.c ? ' on' : ''}" data-l="${l.c}" type="button"><i>🌐</i><b>${m25esc(l.n)}</b></button>`).join('')}</div>`;
    m.querySelectorAll('.m25card').forEach(b => b.onclick = () => { setLang(b.dataset.l); renderPause('lang'); });
  };
})();
