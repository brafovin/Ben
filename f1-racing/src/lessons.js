// ---- Tutorial: Einführung + Lektionen ---------------------------------------------------------------------
// Jede Lektion ist eine Trainingsfahrt mit eigenen Schritten; Fortschritt wird gespeichert, alle sind wiederholbar.
const GUIDE_PAGES = ['menu', 'start', 'set', 'drive', 'wheel'];
const kmh = () => player.speed * U2KMH;
const nearestAhead = () => { let best = null; for (const id of tut.ids) { const c = cars.find(x => x.id === id); if (c && c.prog > player.prog - 10 && (!best || c.prog < best.prog)) best = c; } return best; };
// Schritt-Definitionen: e = Ereignisse, die den Schritt erfüllen; u = Prüfung pro Frame
const TSTEP = {
  gas: { u: () => kmh() > 110 },
  steer: { u: (d, T) => { if ((keys.left || touch.left) && kmh() > 25) T.left += d; if ((keys.right || touch.right) && kmh() > 25) T.right += d; return T.left > 0.5 && T.right > 0.5; } },
  brake: { u: (d, T) => { if ((keys.brake || touch.brake) && kmh() > 70) T.brake += d; return T.brake > 0.7; } },
  cam: { e: ['cam'], n: 3 },
  tyre: { e: ['tyre'] },
  pit: { e: ['pitdone'] },
  radio: { u: (d, T) => (T.t += d) > 7 },
  ovt: { e: ['ovt'] },
  bal: { e: ['bias', 'diff'], n: 2 },
  q_lap: { e: ['lap'] },
  q_pb: { e: ['pb'] },
  p_call: { e: ['pitreq'] },
  p_tyre: { e: ['tyre'] },
  p_stop: { e: ['pitdone'] },
  t_wear: { u: () => player.wear > 0.2 },
  t_pick: { e: ['tyre'] },
  t_stop: { e: ['pitdone'] },
  o_catch: { u: () => { const c = nearestAhead(); return !!c && c.prog - player.prog < 110; } },
  o_pass: { u: (d, T) => { const c = T.ids.map(i => cars.find(x => x.id === i)).filter(Boolean)[0]; return !!c && player.prog > c.prog + 40; } },
  o_pass2: { u: (d, T) => { const c = T.ids.map(i => cars.find(x => x.id === i)).filter(Boolean)[1]; return !!c && player.prog > c.prog + 40; } },
  d_hold: { u: (d, T) => { const c = cars.find(x => x.id === T.ids[0]); if (!c) return false; if (c.prog > player.prog + 6) { if (T.t > 3) toast(tr('tut_d_lost'), 'warn'); T.t = 0; return false; } T.t += d; return T.t > 40; } },
};
const LESSONS = {
  basics: { track: 0, steps: ['gas', 'steer', 'brake', 'cam', 'tyre', 'pit', 'radio', 'ovt', 'bal'] },
  quali: { track: 0, type: 'quali', laps: 6, steps: ['q_lap', 'q_pb'] },
  pit: { track: 2, steps: ['p_call', 'p_tyre', 'p_stop'] },
  tyres: { track: 3, wear: 9, steps: ['t_wear', 't_pick', 't_stop'] },
  overtake: { track: 9, cars: [{ at: 20, skill: 0.74 }, { at: -900, skill: 0.76 }], steps: ['o_catch', 'ovt', 'o_pass', 'o_pass2'] },
  defend: { track: 13, fast: true, cars: [{ at: 400, skill: 0.95 }], steps: ['d_hold'] },
};
const LESSON_IDS = Object.keys(LESSONS);
const lessonDone = () => { try { return JSON.parse(store.get('lessons', '{}')) || {}; } catch (e) { return {}; } };
function lessonMark(id) { const d = lessonDone(); d[id] = 1; store.set('lessons', JSON.stringify(d)); if (LESSON_IDS.every(k => d[k])) store.set('tutdone', '1'); }

const tut = {
  step: 0, left: 0, right: 0, brake: 0, n: 0, done: false, t: 0, ids: [],
  reset() { this.step = 0; this.left = this.right = this.brake = this.n = 0; this.done = false; this.t = 0; },
  steps() { return session && session.lesson ? LESSONS[session.lesson].steps : []; },
  cur() { return this.steps()[this.step]; },
  start() { this.render(); radioSay('r_tut', {}, 2); },
  event(k) {
    if (!session || !session.lesson || this.done) return;
    const d = TSTEP[this.cur()]; if (!d || !d.e || !d.e.includes(k)) return;
    this.n++; if (this.n >= (d.n || 1)) this.next();
  },
  next() { this.step++; this.t = 0; this.n = 0; this.left = this.right = this.brake = 0; if (this.step >= this.steps().length) { this.done = true; lessonMark(session.lesson); } this.render(); Aud.beep(660, 0.12); },
  update(dt) {
    if (!session || !session.lesson || this.done || flow !== 'run') return;
    const d = TSTEP[this.cur()]; if (d && d.u && d.u(dt, this)) this.next();
  },
  render() {
    const box = $('#tutBox');
    if (this.done) {
      box.innerHTML = `<h3>${tr('tut_done_t')}</h3><p>${tr('tut_done')}</p><button class="btn pri" id="tutExit" type="button">${tr('tut_back')}</button>`;
      $('#tutExit').onclick = () => { flow = 'none'; Aud.stop(); renderTutIntro(); };
      radioSay('r_tut_done', {}, 2); return;
    }
    const s = this.cur(), all = this.steps();
    const dots = all.map((x, i) => `<i class="${i < this.step ? 'ok' : i === this.step ? 'cur' : ''}"></i>`).join('');
    box.innerHTML = `<div class="dots">${dots}</div><h3>${tr('tut_' + s + '_t')}</h3><p>${tr('tut_' + s)}</p>`;
  },
};

function pickIds(n, fast) { const me = state.teamIdx * 2 + state.drvIdx, out = []; if (fast) { for (let i = 0; i < 22 && out.length < n; i += 2) if (i !== me) out.push(i); } else for (let i = 21; i >= 0 && out.length < n; i -= 2) if (i !== me) out.push(i); return out; }
function startLesson(id) {
  const L = LESSONS[id];
  const o = { type: L.type || 'practice', trackIdx: L.track, laps: L.laps || 99, lesson: id, mode: 'lesson' };
  tut.ids = [];
  if (L.cars) { const ids = pickIds(L.cars.length, L.fast); o.extra = ids; o.extraAt = {}; o.lessonSkill = {}; L.cars.forEach((c, i) => { o.extraAt[ids[i]] = c.at; o.lessonSkill[ids[i]] = c.skill; }); tut.ids = ids; }
  startSession(o);
  tut.ids = o.extra || [];
  if (L.wear) player.wearK = L.wear;
}

// ---- Tutorial-Startseite: Einführung und Lektionen ---------------------------------------------------
let guidePage = -1;
function renderTutIntro() {
  showScreen('tut'); flow = 'none'; $('#pauseOv').hidden = true;
  const r = $('#tut'), dn = lessonDone();
  if (guidePage >= 0) return renderGuide();
  const kb = arr => arr.map(k => `<kbd>${k}</kbd>`).join('');
  const done = LESSON_IDS.filter(k => dn[k]).length;
  r.innerHTML = `<div class="tutwrap"><h1>${tr('tut_h')}</h1><p class="lead">${tr('tut_lead2')}</p>
    <div class="tutbar"><b>${done} / ${LESSON_IDS.length}</b><i><u style="width:${done / LESSON_IDS.length * 100}%"></u></i></div>
    <div class="lessons"><button class="les guide" id="lsGuide" type="button"><i>0</i><b>${tr('gd_title')}</b><span>${tr('gd_desc')}</span></button>
    ${LESSON_IDS.map((k, i) => `<button class="les${dn[k] ? ' done' : ''}" data-l="${k}" type="button"><i>${i + 1}</i><b>${tr('ls_' + k)}</b><span>${tr('ls_' + k + '_d')}</span><em>${dn[k] ? '✓ ' + tr('ls_repeat') : tr('ls_start')}</em></button>`).join('')}</div>
    <div class="keysgrid">${[['W', '↑'], ['S', '↓'], ['A', '←'], ['D', '→']].map((k, i) => `<div class="kcard"><div class="kk">${kb(k)}</div><b>${tr(['k_gas', 'k_brake', 'k_left', 'k_right'][i])}</b></div>`).join('')}
      <div class="kcard"><div class="kk">${kb(['B'])}</div><b>${tr('k_box')}</b></div><div class="kcard"><div class="kk">${kb(['O'])}</div><b>${tr('k_ovt')}</b></div>
      <div class="kcard"><div class="kk">${kb(['Z', 'X'])}</div><b>${tr('k_bb')}</b></div><div class="kcard"><div class="kk">${kb(['P', 'Esc'])}</div><b>${tr('k_pause')}</b></div></div>
    <div class="btns"><button class="btn pri" id="tutBack" type="button">${tr('tut_to_menu')}</button><button class="btn" id="tutSkip" type="button">${tr('tut_skip')}</button></div></div>`;
  r.querySelectorAll('[data-l]').forEach(b => b.onclick = () => startLesson(b.dataset.l));
  $('#lsGuide').onclick = () => { guidePage = 0; renderGuide(); };
  $('#tutBack').onclick = renderMain;
  $('#tutSkip').onclick = () => { store.set('tutdone', '1'); renderMain(); };
}
function renderGuide() {
  const r = $('#tut'), n = GUIDE_PAGES.length, k = GUIDE_PAGES[guidePage];
  r.innerHTML = `<div class="tutwrap guide"><small class="gdp">${guidePage + 1} / ${n}</small><h1>${tr('gd_' + k + '_t')}</h1>
    <div class="gdbody"><div class="gdart gd-${k}" aria-hidden="true"></div><ul>${[1, 2, 3, 4].map(i => `<li>${tr('gd_' + k + '_' + i)}</li>`).join('')}</ul></div>
    <div class="btns"><button class="btn" id="gdPrev" type="button"${guidePage === 0 ? ' disabled' : ''}>${tr('btn_back')}</button><button class="btn pri" id="gdNext" type="button">${guidePage === n - 1 ? tr('gd_done') : tr('btn_next')}</button><button class="btn" id="gdExit" type="button">${tr('gd_exit')}</button></div></div>`;
  $('#gdPrev').onclick = () => { guidePage--; renderGuide(); };
  $('#gdNext').onclick = () => { if (guidePage === n - 1) { guidePage = -1; renderTutIntro(); } else { guidePage++; renderGuide(); } };
  $('#gdExit').onclick = () => { guidePage = -1; renderTutIntro(); };
}
