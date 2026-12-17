// ---- Owner Studio 3: Visueller UI-Editor, Menü-Builder, Datenbank-Studio, Übersetzungs-Studio, Statistik-Editor,
//      Screenshot-/Rennmomente-Studio, Test-/Fehlerprotokoll. Alles lokal (localStorage), keine Dienste. ----------------------
const U3 = { on: false, sel: null, rules: null, btns: null, undo: [], redo: [], shot: false, hov: null };
const u3X = (d, e) => (LANG === 'de' ? d : e);
const u3E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const u3id = p => p + Date.now().toString(36).slice(-4) + Math.floor(Math.random() * 1296).toString(36);
function u3Download(name, text) { try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); } catch (e) { /* Browser ohne Download */ } }

// ---- Fehlerprotokoll ----
(function () {
  const push = m => { try { const l = jget('err.log', []); l.push({ t: Date.now(), m: String(m).slice(0, 300) }); while (l.length > 60) l.shift(); jset('err.log', l); } catch (e) { /* */ } };
  window.addEventListener('error', e => push((e.message || 'Fehler') + (e.filename ? ' @' + String(e.filename).split('/').pop() + ':' + e.lineno : '')));
  window.addEventListener('unhandledrejection', e => push('Promise: ' + (e.reason && e.reason.message || e.reason)));
})();

// ---- Übersetzungen: Überschreibungen & eigene Sprachen beim Start anwenden ----
function u3LocApply() {
  try {
    const cl = jget('loc.langs', []), ov = jget('loc.ov', {});
    cl.forEach(l => { if (!LANGS.some(x => x.c === l.c)) LANGS.push({ c: l.c, n: l.n, tts: l.tts || 'en-GB', loc: l.loc || 'en-GB', flag: l.flag }); if (!I18N[l.c]) I18N[l.c] = {}; LANG_HINT[l.c] = l.hint || l.n; });
    Object.keys(ov).forEach(c => { if (!I18N[c]) I18N[c] = {}; Object.assign(I18N[c], ov[c]); });
  } catch (e) { /* Standardtexte */ }
}
u3LocApply();

// ---- Visueller UI-Editor ----
const U3_FONTS = ['inherit', 'Arial', 'Georgia', 'Verdana', 'Trebuchet MS', 'Courier New', 'Impact'];
const U3_ANIM = [['', 'Keine', 'None'], ['u3pulse 1.6s infinite', 'Pulsieren', 'Pulse'], ['u3float 3s ease-in-out infinite', 'Schweben', 'Float'], ['u3glow 2s infinite', 'Leuchten', 'Glow'], ['u3shake .5s infinite', 'Zittern', 'Shake']];
function u3R() { return U3.rules || (U3.rules = jget('u3.rules', {})); }
function u3B() { return U3.btns || (U3.btns = jget('u3.btns', [])); }
function u3Decl(r) {
  const o = [];
  if (r.tx || r.ty) o.push(`translate:${r.tx || 0}px ${r.ty || 0}px!important`);
  if (r.w) o.push(`width:${r.w}px!important;max-width:none!important;flex:none!important`); if (r.h) o.push(`height:${r.h}px!important;min-height:0!important`);
  if (r.bg) o.push(`background-color:${r.bg}!important;background-image:none!important`); if (r.bgi) o.push(`background-image:url("${r.bgi}")!important;background-size:cover!important;background-position:center!important`);
  if (r.color) o.push(`color:${r.color}!important`); if (r.ff && r.ff !== 'inherit') o.push(`font-family:${r.ff}!important`); if (r.fs) o.push(`font-size:${r.fs}px!important`);
  if (r.pad != null && r.pad !== '') o.push(`padding:${r.pad}px!important`); if (r.bw) o.push(`border:${r.bw}px solid ${r.bc || '#e10600'}!important`); if (r.br != null && r.br !== '') o.push(`border-radius:${r.br}px!important`);
  if (r.op != null && r.op !== '') o.push(`opacity:${r.op}!important`); if (r.an) o.push(`animation:${r.an}!important`); if (r.hide) o.push('display:none!important');
  return o.join(';');
}
function u3Css() {
  let s = document.getElementById('u3rules'); if (!s) { s = document.createElement('style'); s.id = 'u3rules'; document.head.appendChild(s); }
  const css = '@keyframes u3pulse{50%{transform:scale(1.05)}}@keyframes u3float{50%{transform:translateY(-6px)}}@keyframes u3glow{50%{filter:drop-shadow(0 0 10px #e10600)}}@keyframes u3shake{25%{transform:translateX(-2px)}75%{transform:translateX(2px)}}'
    + '.u3btn{position:fixed;z-index:50;padding:10px 18px;background:#e10600;color:#fff;border:0;border-radius:8px;font:700 14px inherit;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.4)}'
    + 'body.u3edit .u3hide{outline:2px dashed #ff8a5c;display:revert!important;opacity:.4!important}'
    + Object.entries(u3R()).map(([sel, r]) => { const d = u3Decl(U3.on && r.hide ? Object.assign({}, r, { hide: 0, op: 0.35 }) : r); return d ? `${sel}{${d}}` : ''; }).join('\n');
  s.textContent = css;
}
function u3Persist() { jset('u3.rules', u3R()); jset('u3.btns', u3B()); u3Css(); u3Btns(); }
function u3Btns() {
  document.querySelectorAll('.u3btn').forEach(b => { if (!u3B().some(x => 'u3b_' + x.id === b.id)) b.remove(); });
  u3B().forEach((x, i) => { let b = document.getElementById('u3b_' + x.id); if (!b) { b = document.createElement('button'); b.id = 'u3b_' + x.id; b.className = 'u3btn'; b.type = 'button'; b.style.left = (40 + i * 24) + 'px'; b.style.top = (130 + i * 10) + 'px'; document.body.appendChild(b); b.onclick = () => { if (U3.on) return; try { const f = MODE_HANDLERS[x.mode]; if (f) f(); else launchMode(x.mode); } catch (e) { toast(String(e.message || e), 'bad'); } }; } b.textContent = x.txt; });
}
function u3Sel(el) {
  if (!el || el === document.documentElement) return 'body'; if (el === document.body) return 'body';
  if (el.id) return '#' + CSS.escape(el.id);
  const p = []; let n = el;
  for (let d = 0; n && n !== document.body && d < 7; d++) { if (n.id) { p.unshift('#' + CSS.escape(n.id)); break; } const par = n.parentElement; if (!par) break; p.unshift(n.tagName.toLowerCase() + ':nth-child(' + (Array.prototype.indexOf.call(par.children, n) + 1) + ')'); n = par; }
  return p.join('>');
}
function u3Snap() { U3.undo.push(JSON.stringify([u3R(), u3B()])); if (U3.undo.length > 60) U3.undo.shift(); U3.redo = []; u3Bar(); }
function u3Restore(js) { const [r, b] = JSON.parse(js); U3.rules = r; U3.btns = b; u3Persist(); u3Panel(); u3Place(); }
function u3Undo() { if (!U3.undo.length) return; U3.redo.push(JSON.stringify([u3R(), u3B()])); u3Restore(U3.undo.pop()); u3Bar(); }
function u3Redo() { if (!U3.redo.length) return; U3.undo.push(JSON.stringify([u3R(), u3B()])); u3Restore(U3.redo.pop()); u3Bar(); }
function u3Set(k, v, snap) {
  if (!U3.sel) return; const sel = U3.selS, r = u3R()[sel] = u3R()[sel] || {}; if (snap) u3Snap();
  if (v === '' || v == null || v === false) delete r[k]; else r[k] = v; if (!Object.keys(r).length) delete u3R()[sel]; u3Persist(); u3Place();
}
function u3Bar() {
  let b = document.getElementById('u3bar'); if (!U3.on) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('div'); b.id = 'u3bar'; document.body.appendChild(b); }
  b.innerHTML = `<b>🎨 ${u3X('UI-Editor', 'UI editor')}</b><button id="u3un" type="button"${U3.undo.length ? '' : ' disabled'}>↶ ${u3X('Rückgängig', 'Undo')}</button><button id="u3re" type="button"${U3.redo.length ? '' : ' disabled'}>↷ ${u3X('Wiederholen', 'Redo')}</button><button id="u3ad" type="button">➕ ${u3X('Button', 'Button')}</button><button id="u3sv" type="button">💾 ${u3X('Layout speichern', 'Save layout')}</button><button id="u3ex" type="button">✖ ${u3X('Beenden', 'Exit')}</button><small>${u3X('Klicken = auswählen · Ziehen = verschieben · Pfeiltasten = feinjustieren · Entf = ausblenden', 'Click = select · drag = move · arrows = nudge · Del = hide')}</small>`;
  b.querySelector('#u3un').onclick = u3Undo; b.querySelector('#u3re').onclick = u3Redo; b.querySelector('#u3ex').onclick = u3Stop;
  b.querySelector('#u3sv').onclick = () => { const n = prompt(u3X('Name des Layouts:', 'Layout name:'), u3X('Mein Layout', 'My layout')); if (n) { const L = jget('u3.layouts', {}); L[n] = { rules: u3R(), btns: u3B() }; jset('u3.layouts', L); toast(u3X('Layout gespeichert', 'Layout saved'), 'ok'); } };
  b.querySelector('#u3ad').onclick = () => { const t = prompt(u3X('Beschriftung des Buttons:', 'Button label:'), u3X('Neuer Button', 'New button')); if (!t) return; const modes = MODE_LIST.join(', '), m = prompt(u3X('Welcher Modus soll geöffnet werden? Möglich: ', 'Which mode should open? Options: ') + modes, 'quick'); if (!m || !MODE_LIST.includes(m.trim())) { toast(u3X('Unbekannter Modus', 'Unknown mode'), 'bad'); return; } u3Snap(); u3B().push({ id: u3id('b'), txt: t.slice(0, 30), mode: m.trim() }); u3Persist(); };
}
function u3Place() {
  const hl = document.getElementById('u3hl'), rs = document.getElementById('u3rs'); if (!U3.sel || !U3.sel.isConnected) { if (hl) hl.style.display = 'none'; if (rs) rs.style.display = 'none'; return; }
  const r = U3.sel.getBoundingClientRect(); if (hl) { Object.assign(hl.style, { display: 'block', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }); } if (rs) { Object.assign(rs.style, { display: 'block', left: (r.right - 7) + 'px', top: (r.bottom - 7) + 'px' }); }
}
function u3Panel() {
  let p = document.getElementById('u3pan'); if (!U3.on) { if (p) p.remove(); return; }
  if (!p) { p = document.createElement('div'); p.id = 'u3pan'; document.body.appendChild(p); }
  if (!U3.sel) { p.innerHTML = `<h4>${u3X('Eigenschaften', 'Properties')}</h4><p>${u3X('Klicke ein Element an, um es zu bearbeiten.', 'Click an element to edit it.')}</p>`; return; }
  const r = u3R()[U3.selS] || {}, cs = getComputedStyle(U3.sel), hex = c => { const m = String(c).match(/\d+/g); return m && m.length >= 3 ? '#' + m.slice(0, 3).map(x => (+x).toString(16).padStart(2, '0')).join('') : '#000000'; };
  const num = (k, lbl, mn, mx, st, def) => `<label>${lbl}<input type="number" data-k="${k}" min="${mn}" max="${mx}" step="${st}" value="${r[k] != null ? r[k] : (def == null ? '' : def)}"></label>`;
  p.innerHTML = `<h4>${u3X('Eigenschaften', 'Properties')}</h4><code title="${u3E(U3.selS)}">${u3E(U3.selS.slice(-60))}</code>
    <label>${u3X('Hintergrundfarbe', 'Background')}<input type="color" data-k="bg" value="${r.bg || hex(cs.backgroundColor)}"></label><label>${u3X('Hintergrundbild', 'Background image')}<input type="file" id="u3img" accept="image/*"></label>
    <label>${u3X('Textfarbe', 'Text colour')}<input type="color" data-k="color" value="${r.color || hex(cs.color)}"></label>
    <label>${u3X('Schriftart', 'Font')}<select data-k="ff">${U3_FONTS.map(f => `<option${(r.ff || 'inherit') === f ? ' selected' : ''}>${f}</option>`).join('')}</select></label>
    ${num('fs', u3X('Schriftgröße', 'Font size'), 8, 90, 1, Math.round(parseFloat(cs.fontSize)))}${num('pad', u3X('Abstand innen', 'Padding'), 0, 80, 1)}${num('bw', u3X('Rahmenbreite', 'Border width'), 0, 12, 1)}<label>${u3X('Rahmenfarbe', 'Border colour')}<input type="color" data-k="bc" value="${r.bc || '#e10600'}"></label>${num('br', u3X('Rundung', 'Radius'), 0, 60, 1)}${num('op', u3X('Transparenz (0–1)', 'Opacity (0–1)'), 0, 1, 0.05, r.op != null ? r.op : 1)}
    <label>${u3X('Animation', 'Animation')}<select data-k="an">${U3_ANIM.map(a => `<option value="${a[0]}"${(r.an || '') === a[0] ? ' selected' : ''}>${u3X(a[1], a[2])}</option>`).join('')}</select></label>
    <label>${u3X('Text', 'Text')}<input type="text" data-k="txt" value="${u3E(r.txt || (U3.sel.children.length ? '' : U3.sel.textContent.trim()))}" ${U3.sel.children.length ? 'disabled placeholder="–"' : ''}></label>
    <div class="u3row"><button id="u3hide" type="button">${r.hide ? '👁 ' + u3X('Einblenden', 'Show') : '🙈 ' + u3X('Ausblenden', 'Hide')}</button><button id="u3rst" type="button">↺ ${u3X('Zurücksetzen', 'Reset')}</button>${U3.sel.classList.contains('u3btn') ? `<button id="u3del" type="button">🗑 ${u3X('Button löschen', 'Delete button')}</button>` : ''}</div>`;
  p.querySelectorAll('[data-k]').forEach(i => { const k = i.dataset.k; i.oninput = () => { if (i.type === 'number' && i.value === '') u3Set(k, '', false); else u3Set(k, i.type === 'number' ? +i.value : i.value, false); if (k === 'txt') { U3.sel.textContent = i.value; } }; i.onchange = () => { u3Snap(); }; });
  p.querySelector('#u3img').onchange = e => { const f = e.target.files[0]; if (!f) return; const im = new Image(), fr = new FileReader(); fr.onload = () => { im.onload = () => { const c = document.createElement('canvas'), k = Math.min(1, 1280 / im.width); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); u3Set('bgi', c.toDataURL('image/jpeg', 0.8), true); u3Panel(); }; im.src = fr.result; }; fr.readAsDataURL(f); };
  p.querySelector('#u3hide').onclick = () => { u3Set('hide', !r.hide, true); u3Panel(); };
  p.querySelector('#u3rst').onclick = () => { u3Snap(); delete u3R()[U3.selS]; u3Persist(); u3Place(); u3Panel(); };
  const dl = p.querySelector('#u3del'); if (dl) dl.onclick = () => { u3Snap(); const id = U3.sel.id.replace('u3b_', ''); U3.btns = u3B().filter(x => x.id !== id); delete u3R()[U3.selS]; U3.sel = null; u3Persist(); u3Place(); u3Panel(); };
}
function u3Pick(t) { if (!t || t.closest('#u3bar,#u3pan,#u3hl,#u3rs,#adminOv,#s4ret')) return null; const e = t === document.documentElement ? document.body : t; try { const r = u3R()[u3Sel(e)]; if (r && r.lock) return null; } catch (x) { /* */ } return e; }
function u3Down(e) {
  if (!U3.on) return; if (e.target.closest('#u3bar,#u3pan,#s4ret')) return;
  if (e.target.id === 'u3rs') { e.preventDefault(); e.stopPropagation(); const el = U3.sel, r0 = el.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY; u3Snap(); const mv = ev => { u3Set('w', Math.max(20, Math.round(r0.width + ev.clientX - x0))); u3Set('h', Math.max(12, Math.round(r0.height + ev.clientY - y0))); }, up = () => { document.removeEventListener('pointermove', mv, true); document.removeEventListener('pointerup', up, true); u3Panel(); }; document.addEventListener('pointermove', mv, true); document.addEventListener('pointerup', up, true); return; }
  const t = u3Pick(e.target); if (!t) return; e.preventDefault(); e.stopPropagation();
  U3.sel = t; U3.selS = u3Sel(t); u3Panel(); u3Place();
  const r = u3R()[U3.selS] || {}, tx0 = r.tx || 0, ty0 = r.ty || 0, x0 = e.clientX, y0 = e.clientY; let moved = false;
  const mv = ev => { const dx = ev.clientX - x0, dy = ev.clientY - y0; if (!moved && Math.abs(dx) + Math.abs(dy) < 4) return; if (!moved) { moved = true; u3Snap(); } u3Set('tx', Math.round(tx0 + dx)); u3Set('ty', Math.round(ty0 + dy)); }, up = () => { document.removeEventListener('pointermove', mv, true); document.removeEventListener('pointerup', up, true); };
  document.addEventListener('pointermove', mv, true); document.addEventListener('pointerup', up, true);
}
function u3Click(e) { if (U3.on && !e.target.closest('#u3bar,#u3pan,#s4ret')) { e.preventDefault(); e.stopPropagation(); } }
function u3Hover(e) { if (!U3.on) return; const h = document.getElementById('u3hv'), t = u3Pick(e.target); if (!h) return; if (!t) { h.style.display = 'none'; return; } const r = t.getBoundingClientRect(); Object.assign(h.style, { display: 'block', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }); }
function u3Key(e) {
  if (!U3.on || /INPUT|SELECT|TEXTAREA/.test((e.target || {}).tagName || '')) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); u3Stop(); return; }
  if (e.ctrlKey && e.key.toLowerCase() === 'z') { e.preventDefault(); u3Undo(); return; } if (e.ctrlKey && e.key.toLowerCase() === 'y') { e.preventDefault(); u3Redo(); return; }
  if (!U3.sel) return; const st = e.shiftKey ? 10 : 1, r = u3R()[U3.selS] || {};
  if (e.key.startsWith('Arrow')) { e.preventDefault(); e.stopPropagation(); u3Snap(); u3Set('tx', (r.tx || 0) + (e.key === 'ArrowRight' ? st : e.key === 'ArrowLeft' ? -st : 0)); u3Set('ty', (r.ty || 0) + (e.key === 'ArrowDown' ? st : e.key === 'ArrowUp' ? -st : 0)); }
  else if (e.key === 'Delete') { e.preventDefault(); u3Set('hide', true, true); u3Panel(); }
}
function u3Start() {
  if (U3.on) return; try { admClose(); } catch (e) { /* */ } U3.on = true; U3.sel = null; U3.undo = []; U3.redo = []; document.body.classList.add('u3edit');
  ['u3hv', 'u3hl', 'u3rs'].forEach(id => { const d = document.createElement('div'); d.id = id; document.body.appendChild(d); });
  document.addEventListener('pointerdown', u3Down, true); document.addEventListener('click', u3Click, true); document.addEventListener('pointermove', u3Hover, true); document.addEventListener('keydown', u3Key, true); window.addEventListener('resize', u3Place);
  u3Css(); u3Bar(); u3Panel();
}
function u3Stop() {
  U3.on = false; U3.sel = null; document.body.classList.remove('u3edit'); ['u3hv', 'u3hl', 'u3rs', 'u3bar', 'u3pan'].forEach(id => { const e = document.getElementById(id); if (e) e.remove(); });
  document.removeEventListener('pointerdown', u3Down, true); document.removeEventListener('click', u3Click, true); document.removeEventListener('pointermove', u3Hover, true); document.removeEventListener('keydown', u3Key, true); window.removeEventListener('resize', u3Place);
  u3Css(); toast(u3X('Layout gespeichert', 'Layout saved'), 'ok');
}
setInterval(() => { try { const R = u3R(); for (const s in R) if (R[s].txt) { const el = document.querySelector(s); if (el && !el.children.length && el.textContent !== R[s].txt) el.textContent = R[s].txt; } } catch (e) { /* ungültiger Selektor */ } }, 1200);
function u3Ui(b) {
  const L = jget('u3.layouts', {}), n = Object.keys(L), rc = Object.keys(u3R()).length;
  const go = [['main', u3X('Hauptmenü', 'Main menu'), () => { showScreen('main'); renderMain(); }], ['garage', u3X('Garage', 'Garage'), () => renderGarage()], ['lang', u3X('Sprachmenü', 'Language menu'), () => renderLang()], ['setup', u3X('Team-/Fahrer-Menü (Setup)', 'Team / driver menu (setup)'), () => renderSetup()], ['world', u3X('Weltzentrum', 'World centre'), () => openWorld('teams')]];
  b.innerHTML = `<h4>🎨 ${u3X('Visueller UI-Editor & Menü-Builder', 'Visual UI editor & menu builder')}</h4>
    <p class="mute">${u3X('Der Editor arbeitet direkt auf dem echten Spiel: Wähle ein Menü, klicke Elemente an, ziehe sie, ändere Farben, Schrift, Rahmen, Transparenz und Animation, blende Elemente aus oder füge eigene Buttons hinzu, die einen Spielmodus öffnen. Alles wird lokal gespeichert und bei jedem Start angewendet.', 'The editor works directly on the real game: pick a menu, click elements, drag them, change colour, font, border, opacity and animation, hide elements or add your own buttons that open a game mode. Everything is stored locally and applied on every start.')}</p>
    <div class="admgrid"><div class="admcard"><small>${u3X('Angepasste Elemente', 'Customised elements')}</small><b>${rc}</b></div><div class="admcard"><small>${u3X('Eigene Buttons', 'Custom buttons')}</small><b>${u3B().length}</b></div><div class="admcard"><small>${u3X('Gespeicherte Layouts', 'Saved layouts')}</small><b>${n.length}</b></div></div>
    <h4>${u3X('Menü wählen und Editor starten', 'Pick a menu and start the editor')}</h4><div>${go.map(g => `<button class="btn" data-go="${g[0]}" type="button" style="margin:0 6px 6px 0">✏ ${g[1]}</button>`).join('')}<button class="btn" id="u3cur" type="button" style="margin:0 6px 6px 0">✏ ${u3X('Aktuelle Ansicht', 'Current view')}</button></div>
    <p class="mute small">${u3X('Pause-Menü: Öffne das Owner Studio aus dem pausierten Rennen und starte „Aktuelle Ansicht“.', 'Pause menu: open the owner studio from a paused race and start “Current view”.')}</p>
    <h4>${u3X('Layouts', 'Layouts')}</h4>${n.length ? n.map(k => `<div class="s2card"><b>${u3E(k)}</b> <small class="mute">${Object.keys(L[k].rules || {}).length} ${u3X('Elemente', 'elements')}</small> <button class="btn" data-ld="${u3E(k)}" type="button">${u3X('Laden', 'Load')}</button> <button class="btn" data-ex="${u3E(k)}" type="button">${u3X('Exportieren', 'Export')}</button> <button class="btn" data-dl="${u3E(k)}" type="button">🗑</button></div>`).join('') : `<p class="mute">${u3X('Noch keine Layouts. Im Editor „Layout speichern“ klicken.', 'No layouts yet. Click “Save layout” in the editor.')}</p>`}
    <h4>${u3X('Import / Export', 'Import / export')}</h4><textarea id="u3io" rows="4" style="width:100%" placeholder="${u3X('Layout-JSON hier einfügen oder nach Export hier kopieren', 'Paste layout JSON here or copy it after export')}"></textarea><div><button class="btn" id="u3imp" type="button">⬇ ${u3X('Importieren', 'Import')}</button> <button class="btn" id="u3exall" type="button">⬆ ${u3X('Aktuelles Layout exportieren', 'Export current layout')}</button> <button class="btn" id="u3clr" type="button">↺ ${u3X('Alles zurücksetzen', 'Reset everything')}</button></div>`;
  b.querySelectorAll('[data-go]').forEach(x => x.onclick = () => { const g = go.find(z => z[0] === x.dataset.go); try { g[2](); } catch (e) { toast(String(e.message || e), 'bad'); } setTimeout(u3Start, 60); });
  b.querySelector('#u3cur').onclick = () => u3Start();
  b.querySelectorAll('[data-ld]').forEach(x => x.onclick = () => { const l = L[x.dataset.ld]; U3.rules = JSON.parse(JSON.stringify(l.rules || {})); U3.btns = JSON.parse(JSON.stringify(l.btns || [])); u3Persist(); u3Ui(b); toast(u3X('Layout geladen', 'Layout loaded'), 'ok'); });
  b.querySelectorAll('[data-ex]').forEach(x => x.onclick = () => { const t = JSON.stringify(L[x.dataset.ex]); b.querySelector('#u3io').value = t; u3Download('layout-' + x.dataset.ex + '.json', t); });
  b.querySelectorAll('[data-dl]').forEach(x => x.onclick = () => admConfirm(u3X('Layout löschen?', 'Delete layout?'), () => { delete L[x.dataset.dl]; jset('u3.layouts', L); u3Ui(b); }));
  b.querySelector('#u3exall').onclick = () => { const t = JSON.stringify({ rules: u3R(), btns: u3B() }); b.querySelector('#u3io').value = t; u3Download('layout-aktuell.json', t); };
  b.querySelector('#u3imp').onclick = () => { try { const o = JSON.parse(b.querySelector('#u3io').value); if (!o || typeof o.rules !== 'object') throw new Error(u3X('Kein gültiges Layout (rules fehlt)', 'Not a valid layout (rules missing)')); U3.rules = o.rules; U3.btns = Array.isArray(o.btns) ? o.btns : []; u3Persist(); u3Ui(b); toast(u3X('Layout importiert', 'Layout imported'), 'ok'); } catch (e) { toast(u3X('Import fehlgeschlagen: ', 'Import failed: ') + e.message, 'bad'); } };
  b.querySelector('#u3clr').onclick = () => admConfirm(u3X('Alle UI-Anpassungen löschen?', 'Delete all UI customisations?'), () => { U3.rules = {}; U3.btns = []; u3Persist(); u3Ui(b); });
}
crReg('u3ui', '🎨', 'UI-Editor & Menü-Builder', 'UI editor & menu builder', u3Ui);
try { u3Css(); u3Btns(); } catch (e) { /* */ }
setTimeout(() => { try { u3Btns(); u3Css(); } catch (e) { /* */ } }, 800);
{ const css = document.createElement('style'); css.textContent = '#u3bar{position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:100000;background:#0c0e13;border:1px solid #e10600;border-radius:10px;padding:8px 12px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;color:#fff;max-width:96vw}#u3bar button,#u3pan button{background:#1b1f27;color:#fff;border:1px solid #333;border-radius:6px;padding:6px 10px;cursor:pointer}#u3bar button:disabled{opacity:.35}#u3bar small{color:#9aa;max-width:340px}'
  + '#u3pan{position:fixed;right:8px;top:70px;bottom:8px;width:250px;z-index:100000;background:#0c0e13;border:1px solid #333;border-radius:10px;padding:10px;overflow:auto;color:#fff;font-size:13px}#u3pan label{display:block;margin:6px 0;color:#9aa}#u3pan input,#u3pan select{width:100%;box-sizing:border-box;background:#161a21;color:#fff;border:1px solid #333;border-radius:5px;padding:4px}#u3pan input[type=color]{height:30px;padding:0}#u3pan code{display:block;font-size:10px;color:#e10600;word-break:break-all}.u3row{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}'
  + '#u3hv,#u3hl{position:fixed;pointer-events:none;z-index:99998;display:none}#u3hv{outline:1px dashed #8ab4ff}#u3hl{outline:2px solid #e10600;box-shadow:0 0 0 9999px rgba(0,0,0,.12)}#u3rs{position:fixed;width:14px;height:14px;background:#e10600;border:2px solid #fff;border-radius:3px;cursor:nwse-resize;z-index:99999;display:none}body.u3edit{user-select:none}'; document.head.appendChild(css); }
