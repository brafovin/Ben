// ---- Menü-Design: Farbschemata, Hintergründe, Animationen (Hauptmenü + Pausenmenü) -----------------
const MTHEMES = [
  { id: 'signal', acc: '#ffd60a', hi: '#e8002d', bg: '#0a0b0e', panel: '#12141a', panel2: '#1a1d25', line: '#272b35' },
  { id: 'neon', acc: '#19e3ff', hi: '#ff2bd6', bg: '#05080f', panel: '#0d1420', panel2: '#142033', line: '#1f3250' },
  { id: 'emerald', acc: '#36d17a', hi: '#d4ff3a', bg: '#06100c', panel: '#0e1a14', panel2: '#14261d', line: '#1f3a2c' },
  { id: 'sunset', acc: '#ff8a1f', hi: '#ff3d6e', bg: '#100807', panel: '#1b0f0d', panel2: '#2a1814', line: '#42261f' },
  { id: 'ice', acc: '#9ad7ff', hi: '#ffffff', bg: '#080c12', panel: '#101722', panel2: '#17212f', line: '#26364a' },
  { id: 'violet', acc: '#b388ff', hi: '#ff6ec7', bg: '#0a0713', panel: '#140f22', panel2: '#1d1631', line: '#33264f' },
  { id: 'mono', acc: '#e8e8ee', hi: '#8a93a6', bg: '#0b0b0d', panel: '#141417', panel2: '#1d1d21', line: '#2b2b31' },
];
const MBGS = ['show', 'grid', 'night', 'carbon', 'dusk', 'image'];
const MT_DEF = { theme: 'signal', accent: '', bg: 'show', img: '', anim: 1 };
let MT = null;
function themeGet() {
  if (MT) return MT;
  let o = null; try { o = JSON.parse(store.get('mtheme', 'null')); } catch (e) { o = null; }
  MT = Object.assign({}, MT_DEF, o && typeof o === 'object' ? o : {});
  if (!MTHEMES.some(t => t.id === MT.theme)) MT.theme = 'signal';
  if (!MBGS.includes(MT.bg)) MT.bg = 'show';
  return MT;
}
function themeSave() { try { store.set('mtheme', JSON.stringify(MT)); } catch (e) { MT.img = ''; if (MT.bg === 'image') MT.bg = 'show'; try { store.set('mtheme', JSON.stringify(MT)); } catch (e2) { /* voll */ } } }
function themeApply() {
  const m = themeGet(), t = MTHEMES.find(x => x.id === m.theme) || MTHEMES[0], r = document.documentElement.style;
  const acc = /^#[0-9a-f]{6}$/i.test(m.accent) ? m.accent : t.acc;
  r.setProperty('--flag', acc); r.setProperty('--acc', acc); r.setProperty('--hi', t.hi); r.setProperty('--bg', t.bg); r.setProperty('--panel', t.panel); r.setProperty('--panel2', t.panel2); r.setProperty('--line', t.line);
  const b = document.body; b.dataset.mbg = m.bg === 'image' && !m.img ? 'show' : m.bg; b.classList.toggle('noanim', !m.anim);
  r.setProperty('--mbg-img', m.img ? 'url(' + m.img + ')' : 'none');
}
function themeImage(file, done) {
  const rd = new FileReader();
  rd.onload = () => { const im = new Image(); im.onload = () => { const s = Math.min(1, 1280 / im.width), c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); done(c.toDataURL('image/jpeg', 0.72)); }; im.onerror = () => done(''); im.src = rd.result; };
  rd.readAsDataURL(file);
}
function designHtml() {
  const m = themeGet();
  return `<div class="dsg"><h4>${tr('dsg_scheme')}</h4><div class="dsgchips">${MTHEMES.map(t => `<button class="dchip${m.theme === t.id ? ' on' : ''}" data-th="${t.id}" type="button" style="--a:${t.acc};--h:${t.hi};--b:${t.panel2}"><i></i><i></i><i></i><span>${tr('th_' + t.id)}</span></button>`).join('')}</div>
    <div class="arow"><label for="dsgAcc">${tr('dsg_accent')}</label><input type="color" id="dsgAcc" value="${/^#[0-9a-f]{6}$/i.test(m.accent) ? m.accent : (MTHEMES.find(x => x.id === m.theme) || MTHEMES[0]).acc}"><button class="pill sm" id="dsgAccReset" type="button">${tr('dsg_auto')}</button></div>
    <h4>${tr('dsg_bg')}</h4><div class="shoptabs">${MBGS.map(b => `<button class="pill${m.bg === b ? ' on' : ''}" data-bg="${b}" type="button">${tr('mbg_' + b)}</button>`).join('')}</div>
    <div class="arow"><label>${tr('dsg_upload')}</label><input type="file" id="dsgFile" accept="image/*"><small class="mute">${tr('dsg_upload_d')}</small></div>
    <label class="chk" for="dsgAnim"><input type="checkbox" id="dsgAnim"${m.anim ? ' checked' : ''}> ${tr('dsg_anim')}</label></div>`;
}
function bindDesign(root, redraw) {
  const m = themeGet(), ch = () => { themeSave(); themeApply(); redraw(); };
  root.querySelectorAll('[data-th]').forEach(b => b.onclick = () => { m.theme = b.dataset.th; m.accent = ''; ch(); });
  root.querySelectorAll('[data-bg]').forEach(b => b.onclick = () => { m.bg = b.dataset.bg; if (m.bg === 'image' && !m.img) { const f = root.querySelector('#dsgFile'); if (f) f.click(); } ch(); });
  const a = root.querySelector('#dsgAcc'); a.oninput = () => { m.accent = a.value; themeSave(); themeApply(); };
  root.querySelector('#dsgAccReset').onclick = () => { m.accent = ''; ch(); };
  root.querySelector('#dsgAnim').onchange = e => { m.anim = e.target.checked ? 1 : 0; ch(); };
  root.querySelector('#dsgFile').onchange = e => { const f = e.target.files && e.target.files[0]; if (!f) return; themeImage(f, url => { if (url) { m.img = url; m.bg = 'image'; } ch(); }); };
}
