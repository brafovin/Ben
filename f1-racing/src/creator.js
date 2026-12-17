// ================================================================================================================================
// CREATOR STUDIO (Owner Panel 2.0) · Teil 1: Datenhaltung, 3D-Vorschau, Car Creator, Livery Creator, Track Creator
// Alles wird lokal (localStorage) gespeichert. Es gibt KEINEN Server – die Owner-Sperre ist eine Client-Sperre (siehe Hinweis im Panel).
// ================================================================================================================================
const UPM = 5.6;                                   // Spieleinheiten pro Meter (UNITS_PER_KM / 1000)
const CRX = { sel: store.get('cr.sel', ''), logos: new Map(), bump: 0 };
const CRD0 = () => ({ v: 1, cars: [], livs: [], tracks: [], world: { lim: [-3300, 3300, -3300, 3300], areas: [], bumps: [], objs: [] }, assets: [] });
let CST = (() => { let d = null; try { d = JSON.parse(store.get('cr.data', 'null')); } catch (e) { d = null; } const b = CRD0(); if (d) { Object.assign(b, d); b.world = Object.assign(CRD0().world, d.world || {}); } return b; })();
const CRH = { u: [], r: [] };
const crUid = p => p + Date.now().toString(36).slice(-5) + Math.floor(Math.random() * 1296).toString(36);
const crSnap = () => JSON.stringify({ cars: CST.cars, livs: CST.livs, tracks: CST.tracks, world: CST.world });
const crClamp = (v, a, b, d) => { v = Number(v); return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d; };
const crEsc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const crX = (d, e) => (LANG === 'de' ? d : e);
// Änderung = 1) crCommit(label) VOR der Änderung  2) ändern  3) crSave(label)
function crCommit(label) { CRH.u.push({ s: crSnap(), l: label }); if (CRH.u.length > 50) CRH.u.shift(); CRH.r.length = 0; }
function crSave(label) { try { store.set('cr.data', JSON.stringify(CST)); } catch (e) { admToast(crX('Speicher voll – Änderung konnte nicht gesichert werden', 'Storage full – change could not be saved')); return false; } if (label) ocLog('Creator: ' + label); crApply(); return true; }
function crRestore(json) { const o = JSON.parse(json); CST.cars = o.cars || []; CST.livs = o.livs || []; CST.tracks = o.tracks || []; CST.world = Object.assign(CRD0().world, o.world || {}); }
function crUndo() { const h = CRH.u.pop(); if (!h) return false; CRH.r.push({ s: crSnap(), l: h.l }); crRestore(h.s); crSave('Undo: ' + h.l); return true; }
function crRedo() { const h = CRH.r.pop(); if (!h) return false; CRH.u.push({ s: crSnap(), l: h.l }); crRestore(h.s); crSave('Redo: ' + h.l); return true; }
// Backups (bis 10) und Versionen (benannte Stände, bis 20)
const crBaks = () => admGet('cr.bak', []);
function crBackup(label, kind) { const a = crBaks(); a.unshift({ id: crUid('b'), t: Date.now(), l: label || 'Backup', k: kind || 'auto', s: crSnap() }); while (a.filter(x => x.k !== 'ver').length > 10) { const i = a.map(x => x.k).lastIndexOf('auto'); if (i < 0) break; a.splice(i, 1); } while (a.filter(x => x.k === 'ver').length > 20) a.splice(a.map(x => x.k).lastIndexOf('ver'), 1); try { admSet('cr.bak', a); } catch (e) { a.length = Math.min(a.length, 3); try { admSet('cr.bak', a); } catch (e2) { /* */ } } return a[0]; }

// ---- Logos (Livery) laden --------------------------------------------------------------------------------------------------------------------
function crLogoImg(url) { if (!url || url.indexOf('data:image/') !== 0) return null; let r = CRX.logos.get(url); if (!r) { const im = new Image(); r = { im, ok: false }; im.onload = () => { r.ok = true; CRX.bump++; }; im.src = url; CRX.logos.set(url, r); } return r.ok ? r.im : null; }
const crLogoReady = url => { const r = url && CRX.logos.get(url); return !!(r && r.ok); };

// ---- 3D-Vorschau (eigener Renderer, Orbit per Maus) -------------------------------------------------------------------------------------------
function crPrev(host, w, h, o) {
  o = o || {}; const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: false }); r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); r.setSize(w, h); r.domElement.style.cssText = 'width:100%;height:auto;border-radius:10px;touch-action:none;display:block'; host.appendChild(r.domElement);
  const sc = new THREE.Scene(); sc.background = new THREE.Color(o.bg || 0x15171d); const cam = new THREE.PerspectiveCamera(o.fov || 40, w / h, o.near || 1, o.far || 4000);
  sc.add(new THREE.HemisphereLight(0xdfe8ff, 0x303540, 0.95)); const sun = new THREE.DirectionalLight(0xffffff, 0.9); sun.position.set(60, 120, 80); sc.add(sun); const sun2 = new THREE.DirectionalLight(0x8fb0ff, 0.35); sun2.position.set(-80, 40, -60); sc.add(sun2);
  const P = { r, sc, cam, az: o.az == null ? 0.7 : o.az, el: o.el == null ? 0.3 : o.el, d: o.d || 110, t: new THREE.Vector3(o.tx || 0, o.ty || 4, o.tz || 0), auto: !!o.auto, dead: false, hooks: [], tick: [] };
  P.place = () => { const ce = Math.cos(P.el); cam.position.set(P.t.x + Math.cos(P.az) * ce * P.d, P.t.y + Math.sin(P.el) * P.d, P.t.z + Math.sin(P.az) * ce * P.d); cam.lookAt(P.t); };
  let dr = null; const cv = r.domElement;
  cv.addEventListener('pointerdown', e => { if (P.hooks.some(f => f('down', e))) return; dr = { x: e.clientX, y: e.clientY, b: e.button }; P.auto = false; try { cv.setPointerCapture(e.pointerId); } catch (_) { /* */ } });
  cv.addEventListener('pointermove', e => { if (P.hooks.some(f => f('move', e))) return; if (!dr) return; const dx = e.clientX - dr.x, dy = e.clientY - dr.y; dr.x = e.clientX; dr.y = e.clientY; if (dr.b === 2 || e.shiftKey && !o.noPan) { const k = P.d * 0.0016, sx = Math.sin(P.az), cz = Math.cos(P.az); P.t.x += (sx * dx - cz * dy * 0.0) * k; P.t.z += (-cz * dx) * k; P.t.x += (-cz * dy) * k * 0; } else { P.az -= dx * 0.008; P.el = Math.max(-0.1, Math.min(1.5, P.el + dy * 0.006)); } });
  cv.addEventListener('pointerup', e => { if (P.hooks.some(f => f('up', e))) return; dr = null; });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('wheel', e => { e.preventDefault(); P.d = Math.max(o.dmin || 30, Math.min(o.dmax || 400, P.d * (e.deltaY > 0 ? 1.1 : 0.9))); }, { passive: false });
  P.view = n => { const V = { front: [0, 0.12], rear: [Math.PI, 0.12], side: [Math.PI / 2, 0.06], top: [0.7, 1.45], three: [0.7, 0.3], low: [0.3, 0.02] }[n]; if (V) { P.az = V[0]; P.el = V[1]; P.auto = false; } };
  let last = 0; P.loop = now => { if (P.dead || !host.isConnected) { P.dispose(); return; } requestAnimationFrame(P.loop); const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; if (P.auto) P.az += dt * 0.5; P.tick.forEach(f => f(dt)); P.place(); r.render(sc, cam); };
  P.dispose = () => { if (P.dead) return; P.dead = true; try { r.dispose(); r.forceContextLoss(); } catch (e) { /* */ } if (r.domElement.parentNode) r.domElement.parentNode.removeChild(r.domElement); };
  requestAnimationFrame(P.loop); return P;
}
function crClearGroup(g) { while (g.children.length) { const c = g.children[0]; g.remove(c); c.traverse && c.traverse(o => { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); }); } }

// ================================================================================================================================
// FAHRZEUGE
// ================================================================================================================================
const CR_NOSE = ['needle', 'blunt', 'spoon'], CR_SIDE = ['wide', 'undercut', 'slab'], CR_RW = ['plain', 'split', 'tall'], CR_RIM = ['spoke5', 'aero', 'mesh', 'twin'];
const CR_SND = () => Object.keys(ENG_PROFILE);
const crCarNew = () => ({ id: crUid('cc_'), name: crX('Neues Auto', 'New car'), num: 99, tier: 3, nose: 'needle', side: 'wide', rw: 'split', c1: '#1f6feb', c2: '#14171b', c3: '#ffd60a', c4: '#ffffff', livId: '', rim: 'spoke5', rimCol: '#cfd3da', tyre: 'M', fw: 0, rwa: 0, snd: 'ferrari', pitch: 1,
  pTop: 395, pAcc: 1, pBrk: 1, pMass: 798, pGrip: 1, pBal: 0, pub: false, t: Date.now() });
const crLiveryNew = () => ({ id: crUid('lv_'), name: crX('Neue Lackierung', 'New livery'), main: '#e8002d', sec: '#151515', acc: '#ffffff', pat: 'stripe', fin: 'gloss', grad: 0, fx: 'none', sp: '', spc: '#ffffff', logo: '', lx: 0.5, ly: 0.3, ls: 0.3, nx: 0.5, ny: 0.7, stk: [], t: Date.now() });
const crLivOf = c => c && c.livId ? CST.livs.find(l => l.id === c.livId) || null : null;
function crLook(c) { return { tier: crClamp(c.tier, 1, 3, 3), main: c.c1, sec: c.c2, acc: c.c3, trim: c.c4, nose: c.nose, side: c.side, rw: c.rw, suit: c.c1 }; }
// Konfiguration für makeCarModel
function crCarCfg(c) { const lv = crLivOf(c); return { team: TEAMS[0], color: c.c1, accent: c.c3, tyre: c.tyre || 'M', livery: lv, helmet: null, num: c.num, id: 0, cc: Object.assign({}, c, { look: crLook(c) }), rim: { style: c.rim, col: c.rimCol } }; }
function crCarModel(c) { const m = makeCarModel(crCarCfg(c), true, true); m.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } }); return m; }
// Physik-Werte auf das Spielerauto anwenden (aus game.js beim Rennstart)
function crSelCar() { const c = CRX.sel && CST.cars.find(x => x.id === CRX.sel && x.pub); return c || null; }
function crApplyCar(c) {
  const cc = crSelCar(); if (!cc || !c) return; c.cc = Object.assign({}, cc, { look: crLook(cc) }); const lv = crLivOf(cc); c.livery = lv || null; c.rim = { style: cc.rim, col: cc.rimCol }; c.num = cc.num; c.ccName = cc.name;
  const m = Math.pow(798 / crClamp(cc.pMass, 600, 1100, 798), 1), vmax = crClamp(cc.pTop, 250, 450, 395) * UPM / 3.6;
  c.vmax = vmax; c.A *= crClamp(cc.pAcc, 0.6, 1.5, 1) * Math.pow(m, 0.7); c.B *= crClamp(cc.pBrk, 0.6, 1.5, 1) * Math.pow(m, 0.3); c.G0 *= crClamp(cc.pGrip, 0.7, 1.3, 1) * Math.pow(m, 0.15);
  c.bias = (c.bias || 0) + crClamp(cc.pBal, -1, 1, 0) * 0.6; c.diff = (c.diff || 0) + crClamp(cc.pBal, -1, 1, 0) * 0.3; SETUP.fw = SETUP.fw || 0;
}
function crPerfText(c) { const m = Math.pow(798 / crClamp(c.pMass, 600, 1100, 798), 1); return `${Math.round(c.pTop)} km/h · ${crX('Beschl.', 'Accel')} ${(c.pAcc * Math.pow(m, 0.7) * 100).toFixed(0)}% · ${crX('Bremse', 'Brake')} ${(c.pBrk * Math.pow(m, 0.3) * 100).toFixed(0)}% · Grip ${(c.pGrip * Math.pow(m, 0.15) * 100).toFixed(0)}%`; }

// ---- Formular-Helfer (Pfad-gebundene Eingaben) -----------------------------------------------------------------------------------------------
function crBind(root, obj, after) {
  root.querySelectorAll('[data-f]').forEach(el => {
    const f = el.dataset.f, get = () => obj[f];
    if (el.type === 'checkbox') el.checked = !!get(); else if (el.tagName !== 'BUTTON') el.value = get() == null ? '' : get();
    const ev = el.type === 'range' || el.type === 'color' || el.type === 'text' || el.type === 'number' ? 'input' : 'change';
    el.addEventListener(ev, () => { let v = el.type === 'checkbox' ? el.checked : el.value; if (el.type === 'range' || el.type === 'number') v = Number(v); if (el.dataset.t === 'int') v = Math.round(Number(v)); obj[f] = v; const o = el.parentNode && el.parentNode.querySelector('output'); if (o) o.textContent = el.dataset.u ? (Math.round(v * 100) / 100) + el.dataset.u : Math.round(v * 100) / 100; after && after(f, v); });
  });
}
const crIn = (f, label, type, extra) => `<label>${label}<input data-f="${f}" type="${type || 'text'}" ${extra || ''}></label>`;
const crSl = (f, label, a, b, s, u) => `<label>${label}<span class="crsl"><input data-f="${f}" type="range" min="${a}" max="${b}" step="${s}" data-u="${u || ''}"><output></output></span></label>`;
const crSe = (f, label, opts) => `<label>${label}<select data-f="${f}">${opts.map(o => Array.isArray(o) ? `<option value="${o[0]}">${crEsc(o[1])}</option>` : `<option value="${o}">${o}</option>`).join('')}</select></label>`;
function crFillOut(root, obj) { root.querySelectorAll('input[type=range][data-f]').forEach(el => { const o = el.parentNode.querySelector('output'); if (o) o.textContent = (Math.round(obj[el.dataset.f] * 100) / 100) + (el.dataset.u || ''); }); }
function crBar(ex) { const u = CRH.u.length, r = CRH.r.length; return `<div class="crbar"><button class="btn" id="crU" type="button" ${u ? '' : 'disabled'}>↶ ${crX('Rückgängig', 'Undo')} (${u})</button><button class="btn" id="crR" type="button" ${r ? '' : 'disabled'}>↷ ${crX('Wiederherstellen', 'Redo')} (${r})</button>${ex || ''}</div>`; }
function crBarWire(box, re) { const u = box.querySelector('#crU'), r = box.querySelector('#crR'); if (u) u.onclick = () => { crUndo(); re(); }; if (r) r.onclick = () => { crRedo(); re(); }; }

// ---- Car Creator ----------------------------------------------------------------------------------------------------------------------------
const CRE = { car: null, liv: null, trk: null };
function sCCar(b) {
  const list = CST.cars; if (!CRE.car || (!list.find(x => x.id === CRE.car.id) && CRE.car._saved)) CRE.car = list[0] ? JSON.parse(JSON.stringify(list[0])) : crCarNew(); const car = CRE.car; const lvOpts = [['', crX('— keine (nur Farben) —', '— none (colours only) —')]].concat(CST.livs.map(l => [l.id, l.name]));
  b.innerHTML = `${crBar()}<div class="crgrid"><div><div id="crPv" class="crpv"></div><div class="crviews">${['front', 'side', 'rear', 'top', 'three'].map(v => `<button class="btn" data-v="${v}" type="button">${{ front: crX('Front', 'Front'), side: crX('Seite', 'Side'), rear: crX('Heck', 'Rear'), top: crX('Oben', 'Top'), three: '3/4' }[v]}</button>`).join('')}<button class="btn" id="crAuto" type="button">⟳</button></div><p class="mute" id="crPerf"></p></div>
  <div class="crform"><div class="admrow">${crIn('name', 'Name')}${crIn('num', crX('Startnummer', 'Number'), 'number', 'min="0" max="999" data-t="int"')}</div>
  <h4>${crX('Karosserie', 'Body')}</h4><div class="admrow">${crSe('nose', crX('Nase', 'Nose'), CR_NOSE)}${crSe('side', crX('Seitenkasten', 'Sidepods'), CR_SIDE)}${crSe('rw', crX('Heckflügel-Form', 'Rear wing shape'), CR_RW)}${crSe('tier', crX('Detailgrad', 'Detail level'), [[1, '1'], [2, '2'], [3, '3 (max.)']])}</div>
  <div class="admrow"><label>${crX('Hauptfarbe', 'Main')}<input data-f="c1" type="color"></label><label>${crX('Zweitfarbe', 'Second')}<input data-f="c2" type="color"></label><label>${crX('Akzent', 'Accent')}<input data-f="c3" type="color"></label><label>${crX('Zierstreifen', 'Trim')}<input data-f="c4" type="color"></label>${crSe('livId', crX('Lackierung', 'Livery'), lvOpts)}</div>
  <h4>${crX('Räder & Flügel', 'Wheels & wings')}</h4><div class="admrow">${crSe('rim', crX('Felgen', 'Rims'), CR_RIM)}<label>${crX('Felgenfarbe', 'Rim colour')}<input data-f="rimCol" type="color"></label>${crSe('tyre', crX('Reifen', 'Tyres'), [['S', 'Soft'], ['M', 'Medium'], ['H', 'Hard'], ['I', 'Intermediate'], ['W', 'Wet']])}</div>
  <div class="admrow">${crSl('fw', crX('Frontflügel (−5…+5)', 'Front wing (−5…+5)'), -5, 5, 1)}${crSl('rwa', crX('Heckflügel (−5…+5)', 'Rear wing (−5…+5)'), -5, 5, 1)}</div>
  <h4>${crX('Fahrwerte', 'Driving values')}</h4><div class="admrow">${crSl('pTop', crX('Höchstgeschwindigkeit', 'Top speed'), 250, 450, 1, ' km/h')}${crSl('pAcc', crX('Beschleunigung', 'Acceleration'), 0.6, 1.5, 0.01, '×')}${crSl('pBrk', crX('Bremsen', 'Braking'), 0.6, 1.5, 0.01, '×')}</div>
  <div class="admrow">${crSl('pMass', crX('Gewicht', 'Weight'), 600, 1100, 1, ' kg')}${crSl('pGrip', 'Grip', 0.7, 1.3, 0.01, '×')}${crSl('pBal', crX('Fahrverhalten (unter ↔ übersteuern)', 'Handling (under ↔ oversteer)'), -1, 1, 0.05)}</div>
  <div class="admrow">${crSe('snd', crX('Motorsound', 'Engine sound'), CR_SND())}${crSl('pitch', crX('Tonhöhe', 'Pitch'), 0.7, 1.3, 0.01, '×')}</div></div></div>
  <div class="admrow crbtn"><button class="btn pri" id="ccSave" type="button">💾 ${crX('Speichern', 'Save')}</button><button class="btn" id="ccDup" type="button">⧉ ${crX('Duplizieren', 'Duplicate')}</button><button class="btn" id="ccNew" type="button">＋ ${crX('Neues Auto', 'New car')}</button><button class="btn" id="ccPub" type="button"></button><button class="btn" id="ccSel" type="button"></button><button class="btn" id="ccTest" type="button">🏁 ${crX('Im Spiel testen', 'Test in game')}</button><button class="btn danger" id="ccDel" type="button">🗑 ${crX('Löschen', 'Delete')}</button></div>
  <h4>${crX('Gespeicherte Autos', 'Saved cars')}</h4>${ocTable([crX('Name', 'Name'), '#', crX('Werte', 'Values'), crX('Status', 'Status'), ''], list.map((c, i) => `<tr><td>${crEsc(c.name)}</td><td>${c.num}</td><td>${crPerfText(c)}</td><td>${c.pub ? '✔ ' + crX('veröffentlicht', 'published') : '○ ' + crX('Entwurf', 'draft')}${CRX.sel === c.id ? ' · ★' : ''}</td><td><button class="btn" data-ed="${i}" type="button">${crX('Bearbeiten', 'Edit')}</button></td></tr>`))}`;
  crBarWire(b, () => { CRE.car = null; sCCar(b); });
  const pv = crPrev($('#crPv', b), 520, 340, { az: 0.7, el: 0.3, d: 95, ty: 5, auto: true }); const grp = new THREE.Group(); pv.sc.add(grp); const gr = new THREE.Mesh(new THREE.CircleGeometry(80, 40), new THREE.MeshStandardMaterial({ color: 0x20242c, roughness: 0.9 })); gr.rotation.x = -Math.PI / 2; gr.position.y = 0.2; pv.sc.add(gr);
  let tm = 0; const rebuild = () => { crClearGroup(grp); try { grp.add(crCarModel(car)); } catch (e) { console.warn('Car', e); } };
  const upd = () => { clearTimeout(tm); tm = setTimeout(() => { rebuild(); const pe = $('#crPerf', b); if (pe) pe.textContent = crPerfText(car); }, 40); }; rebuild();
  crBind(b, car, () => { car._saved = false; upd(); updBtns(); }); crFillOut(b, car); $('#crPerf', b).textContent = crPerfText(car);
  b.querySelectorAll('[data-v]').forEach(x => x.onclick = () => pv.view(x.dataset.v)); $('#crAuto', b).onclick = () => { pv.auto = !pv.auto; };
  const updBtns = () => { const sv = CST.cars.find(x => x.id === car.id); $('#ccPub', b).textContent = (sv && sv.pub ? '⏸ ' + crX('Deaktivieren', 'Deactivate') : '🚀 ' + crX('Veröffentlichen', 'Publish')); $('#ccSel', b).textContent = (CRX.sel === car.id ? '★ ' + crX('Ist mein Auto', 'Is my car') : '☆ ' + crX('Als mein Auto wählen', 'Use as my car')); }; updBtns();
  const save = lbl => { const i = CST.cars.findIndex(x => x.id === car.id); crCommit(lbl); const cp = JSON.parse(JSON.stringify(car)); delete cp._saved; cp.name = String(cp.name || '').slice(0, 40) || 'Car'; cp.num = crClamp(cp.num, 0, 999, 99); if (i >= 0) CST.cars[i] = Object.assign(cp, { pub: CST.cars[i].pub }); else { cp.pub = false; CST.cars.push(cp); } car._saved = true; return crSave(lbl + ': ' + cp.name); };
  $('#ccSave', b).onclick = () => { if (save(crX('Auto gespeichert', 'Car saved'))) { admToast(crX('Gespeichert', 'Saved')); sCCar(b); } };
  $('#ccNew', b).onclick = () => { CRE.car = crCarNew(); sCCar(b); };
  $('#ccDup', b).onclick = () => { const n = JSON.parse(JSON.stringify(car)); n.id = crUid('cc_'); n.name += ' (2)'; n.pub = false; delete n._saved; crCommit('dup'); CST.cars.push(n); crSave('Auto dupliziert: ' + n.name); CRE.car = n; sCCar(b); };
  $('#ccPub', b).onclick = () => { if (!CST.cars.find(x => x.id === car.id)) save(crX('Auto gespeichert', 'Car saved')); const c = CST.cars.find(x => x.id === car.id); crCommit('pub'); c.pub = !c.pub; if (!c.pub && CRX.sel === c.id) { CRX.sel = ''; store.set('cr.sel', ''); } crSave((c.pub ? 'Auto veröffentlicht: ' : 'Auto deaktiviert: ') + c.name); sCCar(b); };
  $('#ccSel', b).onclick = () => { const c = CST.cars.find(x => x.id === car.id); if (!c || !c.pub) return admToast(crX('Erst speichern und veröffentlichen', 'Save and publish first')); CRX.sel = CRX.sel === c.id ? '' : c.id; store.set('cr.sel', CRX.sel); ocLog('Creator: eigenes Auto gewählt ' + CRX.sel); sCCar(b); };
  $('#ccDel', b).onclick = () => admConfirm(crX('Dieses Auto endgültig löschen? (Rückgängig möglich)', 'Delete this car? (undo possible)'), () => { crBackup('vor Löschen Auto', 'auto'); crCommit('del'); CST.cars = CST.cars.filter(x => x.id !== car.id); if (CRX.sel === car.id) { CRX.sel = ''; store.set('cr.sel', ''); } crSave('Auto gelöscht: ' + car.name); CRE.car = null; sCCar(b); });
  $('#ccTest', b).onclick = () => { if (!CST.cars.find(x => x.id === car.id && x.pub)) return admToast(crX('Erst speichern und veröffentlichen', 'Save and publish first')); CRX.sel = car.id; store.set('cr.sel', car.id); crTest(0, 'tt'); };
  b.querySelectorAll('[data-ed]').forEach(x => x.onclick = () => { CRE.car = JSON.parse(JSON.stringify(CST.cars[+x.dataset.ed])); CRE.car._saved = true; sCCar(b); });
}
// Test im Spiel: schließt das Panel und startet einen Modus
function crTest(ti, mode) { try { state.trackIdx = ti; if (typeof saveState === 'function') saveState(); } catch (e) { /* */ } admOk = false; const ov = $('#adminOv'); if (ov) ov.hidden = true; ocLog('Creator: Test ' + mode + ' Strecke ' + ti); setTimeout(() => { try { launchMode(mode); } catch (e) { console.warn(e); } }, 60); }

// ================================================================================================================================
// LACKIERUNGEN
// ================================================================================================================================
function crLogoFromFile(file, done, err) {
  if (!file) return; const okT = ['image/png', 'image/jpeg']; if (!okT.includes(file.type)) return err(crX('Nur PNG oder JPG', 'PNG or JPG only')); if (file.size > 400 * 1024) return err(crX('Datei zu groß (max. 400 KB)', 'File too large (max 400 KB)'));
  const fr = new FileReader(); fr.onerror = () => err('read'); fr.onload = () => { const u8 = new Uint8Array(fr.result), png = u8[0] === 0x89 && u8[1] === 0x50 && u8[2] === 0x4E && u8[3] === 0x47, jpg = u8[0] === 0xFF && u8[1] === 0xD8 && u8[2] === 0xFF; if (!png && !jpg) return err(crX('Datei ist kein gültiges Bild', 'Not a valid image'));
    const blob = new Blob([u8], { type: file.type }), url = URL.createObjectURL(blob), im = new Image(); im.onload = () => { const S = 128, c = document.createElement('canvas'); c.width = S; c.height = S; const g = c.getContext('2d'), k = Math.min(S / im.width, S / im.height); g.drawImage(im, (S - im.width * k) / 2, (S - im.height * k) / 2, im.width * k, im.height * k); URL.revokeObjectURL(url); done(c.toDataURL('image/png')); }; im.onerror = () => { URL.revokeObjectURL(url); err(crX('Bild nicht lesbar', 'Image unreadable')); }; im.src = url; }; fr.readAsArrayBuffer(file);
}
function sCLiv(b) {
  const list = CST.livs; if (!CRE.liv) CRE.liv = list[0] ? JSON.parse(JSON.stringify(list[0])) : crLiveryNew(); const lv = CRE.liv; lv.stk = lv.stk || [];
  b.innerHTML = `${crBar()}<div class="crgrid"><div><div id="crPv" class="crpv"></div><div class="crviews">${['side', 'front', 'rear', 'top', 'three'].map(v => `<button class="btn" data-v="${v}" type="button">${{ front: crX('Front', 'Front'), side: crX('Seite', 'Side'), rear: crX('Heck', 'Rear'), top: crX('Oben', 'Top'), three: '3/4' }[v]}</button>`).join('')}</div></div>
  <div class="crform"><div class="admrow">${crIn('name', 'Name')}</div><div class="admrow"><label>${crX('Grundfarbe', 'Base colour')}<input data-f="main" type="color"></label><label>${crX('Zweite Farbe', 'Second colour')}<input data-f="sec" type="color"></label><label>${crX('Akzentfarbe', 'Accent')}<input data-f="acc" type="color"></label><label class="chk"><input data-f="grad" type="checkbox" data-t="bool"> ${crX('Farbverlauf', 'Gradient')}</label></div>
  <div class="admrow">${crSe('pat', crX('Muster', 'Pattern'), L_PATS)}${crSe('fin', crX('Oberfläche', 'Finish'), FIN)}${crSe('fx', crX('Lichteffekt', 'Light effect'), FX)}</div>
  <h4>${crX('Sponsor & Logo', 'Sponsor & logo')}</h4><div class="admrow">${crIn('sp', crX('Sponsor-Schriftzug (max. 10)', 'Sponsor text (max 10)'), 'text', 'maxlength="10"')}<label>${crX('Schriftfarbe', 'Text colour')}<input data-f="spc" type="color"></label><label>${crX('Logo hochladen (PNG/JPG ≤ 400 KB)', 'Upload logo (PNG/JPG ≤ 400 KB)')}<input id="lvFile" type="file" accept="image/png,image/jpeg"></label><button class="btn" id="lvNoLogo" type="button">${crX('Logo entfernen', 'Remove logo')}</button></div>
  <div class="admrow">${crSl('lx', crX('Logo X', 'Logo X'), 0, 1, 0.01)}${crSl('ly', crX('Logo Y', 'Logo Y'), 0, 1, 0.01)}${crSl('ls', crX('Logo Größe', 'Logo size'), 0.1, 0.8, 0.01)}</div>
  <div class="admrow">${crSl('nx', crX('Startnummer X', 'Number X'), 0, 1, 0.01)}${crSl('ny', crX('Startnummer Y', 'Number Y'), 0, 1, 0.01)}</div>
  <h4>${crX('Sponsorenaufkleber (bis 4)', 'Sponsor stickers (up to 4)')}</h4><div id="lvStk"></div><div class="admrow"><button class="btn" id="lvStkAdd" type="button">＋ ${crX('Aufkleber', 'Sticker')}</button></div></div></div>
  <div class="admrow crbtn"><button class="btn pri" id="lvSave" type="button">💾 ${crX('Speichern', 'Save')}</button><button class="btn" id="lvDup" type="button">⧉ ${crX('Duplizieren', 'Duplicate')}</button><button class="btn" id="lvNew" type="button">＋ ${crX('Neu', 'New')}</button><button class="btn" id="lvExp" type="button">⬇ ${crX('Exportieren (JSON)', 'Export (JSON)')}</button><label class="btn">⬆ ${crX('Importieren', 'Import')}<input id="lvImp" type="file" accept="application/json,.json" hidden></label><button class="btn danger" id="lvDel" type="button">🗑 ${crX('Löschen', 'Delete')}</button></div><textarea id="lvJson" class="ff-ta" rows="3" hidden></textarea>
  <h4>${crX('Gespeicherte Lackierungen', 'Saved liveries')}</h4>${ocTable([crX('Name', 'Name'), crX('Muster', 'Pattern'), crX('Oberfläche', 'Finish'), crX('Logo', 'Logo'), ''], list.map((l, i) => `<tr><td>${crEsc(l.name)}</td><td>${l.pat}</td><td>${l.fin}</td><td>${l.logo ? '✔' : '–'}</td><td><button class="btn" data-ed="${i}" type="button">${crX('Bearbeiten', 'Edit')}</button></td></tr>`))}`;
  crBarWire(b, () => { CRE.liv = null; sCLiv(b); });
  const prevCar = Object.assign(crCarNew(), { c1: lv.main, c2: lv.sec, c3: lv.acc, num: 7 }); const pv = crPrev($('#crPv', b), 520, 340, { az: Math.PI / 2, el: 0.12, d: 95, ty: 5 }); const grp = new THREE.Group(); pv.sc.add(grp); const gr = new THREE.Mesh(new THREE.CircleGeometry(80, 40), new THREE.MeshStandardMaterial({ color: 0x20242c, roughness: 0.9 })); gr.rotation.x = -Math.PI / 2; gr.position.y = 0.2; pv.sc.add(gr);
  let tm = 0, ver = -1; const rebuild = () => { crClearGroup(grp); try { const cfg = crCarCfg(prevCar); cfg.livery = lv; grp.add((() => { const m = makeCarModel(cfg, true, true); return m; })()); } catch (e) { console.warn('Liv', e); } }; const upd = () => { clearTimeout(tm); tm = setTimeout(rebuild, 40); }; rebuild();
  pv.tick.push(() => { if (CRX.bump !== ver) { ver = CRX.bump; upd(); } });
  crBind(b, lv, (f, v) => { if (f === 'grad') lv.grad = v ? 1 : 0; upd(); }); b.querySelector('[data-f=grad]').checked = !!lv.grad; crFillOut(b, lv);
  b.querySelectorAll('[data-v]').forEach(x => x.onclick = () => pv.view(x.dataset.v));
  const stk = () => { const h = $('#lvStk', b); h.innerHTML = lv.stk.map((s, i) => `<div class="admrow"><label>${crX('Text', 'Text')}<input data-i="${i}" data-k="t" value="${crEsc(s.t)}" maxlength="8"></label><label>X<input data-i="${i}" data-k="x" type="range" min="0" max="1" step="0.01" value="${s.x}"></label><label>Y<input data-i="${i}" data-k="y" type="range" min="0" max="1" step="0.01" value="${s.y}"></label><label>${crX('Größe', 'Size')}<input data-i="${i}" data-k="s" type="range" min="6" max="30" step="1" value="${s.s}"></label><label>${crX('Farbe', 'Colour')}<input data-i="${i}" data-k="c" type="color" value="${s.c}"></label><button class="btn danger" data-sd="${i}" type="button">×</button></div>`).join(''); h.querySelectorAll('[data-k]').forEach(x => x.oninput = () => { const s = lv.stk[+x.dataset.i]; s[x.dataset.k] = x.type === 'range' ? Number(x.value) : x.value; upd(); }); h.querySelectorAll('[data-sd]').forEach(x => x.onclick = () => { lv.stk.splice(+x.dataset.sd, 1); stk(); upd(); }); }; stk();
  $('#lvStkAdd', b).onclick = () => { if (lv.stk.length >= 4) return admToast(crX('Maximal 4 Aufkleber', 'Max 4 stickers')); lv.stk.push({ t: 'LOGO', x: 0.5, y: 0.5, s: 14, c: '#ffffff' }); stk(); upd(); };
  $('#lvFile', b).onchange = e => crLogoFromFile(e.target.files[0], url => { lv.logo = url; upd(); admToast(crX('Logo geladen', 'Logo loaded')); }, m => admToast(m));
  $('#lvNoLogo', b).onclick = () => { lv.logo = ''; upd(); };
  const save = () => { const i = CST.livs.findIndex(x => x.id === lv.id); crCommit('liv'); const cp = JSON.parse(JSON.stringify(lv)); cp.name = String(cp.name || '').slice(0, 40) || 'Livery'; if (i >= 0) CST.livs[i] = cp; else CST.livs.push(cp); return crSave('Lackierung gespeichert: ' + cp.name); };
  $('#lvSave', b).onclick = () => { if (save()) { admToast(crX('Gespeichert', 'Saved')); sCLiv(b); } };
  $('#lvNew', b).onclick = () => { CRE.liv = crLiveryNew(); sCLiv(b); };
  $('#lvDup', b).onclick = () => { const n = JSON.parse(JSON.stringify(lv)); n.id = crUid('lv_'); n.name += ' (2)'; crCommit('dup'); CST.livs.push(n); crSave('Lackierung dupliziert'); CRE.liv = n; sCLiv(b); };
  $('#lvDel', b).onclick = () => admConfirm(crX('Diese Lackierung löschen? Autos, die sie nutzen, fallen auf ihre Farben zurück.', 'Delete this livery? Cars using it fall back to their colours.'), () => { crBackup('vor Löschen Lackierung', 'auto'); crCommit('del'); CST.livs = CST.livs.filter(x => x.id !== lv.id); CST.cars.forEach(c => { if (c.livId === lv.id) c.livId = ''; }); crSave('Lackierung gelöscht'); CRE.liv = null; sCLiv(b); });
  $('#lvExp', b).onclick = () => { const t = $('#lvJson', b); t.hidden = false; t.value = JSON.stringify(lv); t.select(); };
  $('#lvImp', b).onchange = e => { const f = e.target.files[0]; if (!f) return; if (f.size > 600 * 1024) return admToast('too large'); const fr = new FileReader(); fr.onload = () => { try { const o = JSON.parse(fr.result), n = Object.assign(crLiveryNew(), livNorm(o)); n.logo = typeof o.logo === 'string' && o.logo.indexOf('data:image/png;base64,') === 0 && o.logo.length < 120000 ? o.logo : ''; n.name = String(o.name || 'Import').slice(0, 40); n.stk = Array.isArray(o.stk) ? o.stk.slice(0, 4).map(s => ({ t: String(s.t || '').slice(0, 8), x: crClamp(s.x, 0, 1, 0.5), y: crClamp(s.y, 0, 1, 0.5), s: crClamp(s.s, 6, 30, 14), c: hx(s.c, '#ffffff') })) : []; ['lx', 'ly', 'ls', 'nx', 'ny'].forEach(k => { n[k] = crClamp(o[k], 0, 1, n[k]); }); CRE.liv = n; sCLiv(b); admToast(crX('Importiert – bitte speichern', 'Imported – please save')); } catch (x) { admToast(crX('Ungültige Datei', 'Invalid file')); } }; fr.readAsText(f); };
  b.querySelectorAll('[data-ed]').forEach(x => x.onclick = () => { CRE.liv = JSON.parse(JSON.stringify(CST.livs[+x.dataset.ed])); sCLiv(b); });
}

// ================================================================================================================================
// STRECKEN – Daten, Validierung, Registrierung im Spiel
// ================================================================================================================================
const crTrkNew = () => ({ id: crUid('ct_'), name: crX('Neue Strecke', 'New circuit'), country: crX('Eigene Strecke', 'Custom circuit'), city: 'Creator', km: 4.2, w: 112, startSeg: 0, env: 'green', tod: 'day', pub: false, pts: [[20, 60], [50, 80], [80, 60], [86, 36], [60, 20], [34, 28], [28, 44]], props: [], t: Date.now() });
function crTrkDef(t) { return { id: t.id, startSeg: t.startSeg | 0, country: t.country, circuit: t.name, city: t.city, km: t.km, turns: t.turns || 8, w: t.w, pts: t.pts.map(p => [p[0], p[1]]), custom: true }; }
function crSegX(a, b, c, d) { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); const d1 = o(a, b, c), d2 = o(a, b, d), d3 = o(c, d, a), d4 = o(c, d, b); return d1 * d2 < 0 && d3 * d4 < 0; }
function crTrkCheck(t) {
  const r = { ok: true, warn: [], err: [] }; if (t.pts.length < 6) r.err.push(crX('Mindestens 6 Punkte', 'At least 6 points')); if (t.pts.length > 60) r.err.push(crX('Höchstens 60 Punkte', 'At most 60 points'));
  if (r.err.length) { r.ok = false; return r; }
  let dense; try { dense = splineDense(t.pts, t.startSeg | 0); } catch (e) { r.err.push('Spline'); r.ok = false; return r; }
  const s = dense.filter((_, i) => i % 3 === 0), n = s.length; let hit = 0; for (let i = 0; i < n && !hit; i++) for (let j = i + 3; j < n; j++) { if (i === 0 && j >= n - 2) continue; if (crSegX(s[i], s[(i + 1) % n], s[j], s[(j + 1) % n])) { hit = 1; break; } }
  if (hit) r.err.push(crX('Die Strecke kreuzt sich selbst', 'The track crosses itself'));
  try { const trk = buildTrack(crTrkDef(t)); let kmax = 0, turns = 0, inC = false; for (let i = 0; i < trk.N; i++) { const a = Math.abs(trk.k[i]); kmax = Math.max(kmax, a); if (a > 0.0030) { if (!inC) { turns++; inC = true; } } else if (a < 0.0018) inC = false; } r.rmin = kmax > 0 ? 1 / kmax / UPM : 999; r.turns = turns; r.N = trk.N; r.trk = trk; try { r.zones = drsBuildZones(trk); r.drs = r.zones.length; } catch (e) { r.drs = 0; r.zones = []; }
    if (r.rmin < 11) r.err.push(crX('Eine Kurve ist zu eng (Radius < 11 m)', 'A corner is too tight (radius < 11 m)')); else if (r.rmin < 16) r.warn.push(crX('Sehr enge Kurve (Radius ' + r.rmin.toFixed(0) + ' m)', 'Very tight corner (radius ' + r.rmin.toFixed(0) + ' m)')); } catch (e) { r.err.push(crX('Strecke konnte nicht berechnet werden', 'Track could not be built')); }
  if (t.km < 1.5 || t.km > 9) r.err.push(crX('Länge muss 1,5–9 km sein', 'Length must be 1.5–9 km')); if (t.w < 80 || t.w > 150) r.err.push(crX('Breite 80–150', 'Width 80–150')); if (!String(t.name).trim()) r.err.push(crX('Name fehlt', 'Name missing'));
  r.ok = !r.err.length; return r;
}
// Eigene Strecken in TRACKS/ENVS/GEO eintragen (Index ≥ 24, bestehende Strecken bleiben unverändert)
function crApplyTracks() {
  if (typeof TRACKS === 'undefined') return; const want = CST.tracks.filter(t => t.pub); const keep = TRACKS.filter(t => !t.custom || want.some(w => w.id === t.id));
  const cur = state.trackIdx, curId = TRACKS[cur] && TRACKS[cur].id;
  want.forEach(w => { let d = keep.find(x => x.id === w.id); const base = crTrkDef(w); if (!d) { d = {}; keep.push(d); } Object.keys(d).forEach(k => { if (k !== 'idx') delete d[k]; }); Object.assign(d, base, { env: w.env, tod: w.tod, props: w.props || [] }); ENVS[w.id] = [w.env, w.tod]; if (typeof GEO !== 'undefined' && !GEO[w.id]) GEO[w.id] = [40 + (w.pts[0][0] % 10) * 0.5, 10 + (w.pts[0][1] % 10) * 0.5]; });
  const same = keep.length === TRACKS.length && keep.every((t, i) => t === TRACKS[i]); if (!same) { TRACKS.length = 0; keep.forEach(t => TRACKS.push(t)); } TRACKS.forEach((t, i) => { t.idx = i; });
  try { Object.keys(previewCache).forEach(k => delete previewCache[k]); } catch (e) { /* ui.js noch nicht geladen */ }
  const ni = TRACKS.findIndex(t => t.id === curId); if (ni >= 0) state.trackIdx = ni; else if (state.trackIdx >= TRACKS.length) state.trackIdx = 0;
}
function crApply() { try { crApplyTracks(); } catch (e) { console.warn('crApplyTracks', e); } try { if (typeof crApplyWorld === 'function') crApplyWorld(); } catch (e) { console.warn('crApplyWorld', e); } try { if (typeof crModeSync === 'function') crModeSync(); } catch (e) { /* */ } }

// ---- Streckenkulissen (Props) -------------------------------------------------------------------------------------------------------------
const CR_PROPS = {
  grand: { n: ['Tribüne', 'Grandstand'], ic: '🏟', w: 40, d: 12, h: 9, solid: true }, bldg: { n: ['Gebäude', 'Building'], ic: '🏢', w: 18, d: 18, h: 26, solid: true }, tree: { n: ['Baum', 'Tree'], ic: '🌳', w: 5, d: 5, h: 9 }, pine: { n: ['Tanne', 'Pine'], ic: '🌲', w: 4, d: 4, h: 12 },
  bill: { n: ['Werbetafel', 'Billboard'], ic: '🪧', w: 14, d: 0.6, h: 5 }, pit: { n: ['Boxengebäude', 'Pit building'], ic: '🏭', w: 60, d: 14, h: 6, solid: true }, mast: { n: ['Lichtmast', 'Light mast'], ic: '💡', w: 1, d: 1, h: 18 }, crowd: { n: ['Zuschauerbereich', 'Spectator area'], ic: '👥', w: 30, d: 12, h: 2 },
  house: { n: ['Haus', 'House'], ic: '🏠', w: 12, d: 10, h: 8, solid: true }, villa: { n: ['Villa', 'Villa'], ic: '🏰', w: 22, d: 16, h: 10, solid: true }, garage: { n: ['Garage', 'Garage'], ic: '🚗', w: 8, d: 7, h: 4, solid: true }, tower: { n: ['Hochhaus', 'Tower'], ic: '🏙', w: 20, d: 20, h: 60, solid: true },
  shop: { n: ['Laden', 'Shop'], ic: '🏬', w: 16, d: 12, h: 6, solid: true }, lamp: { n: ['Straßenlaterne', 'Street lamp'], ic: '🔆', w: 0.6, d: 0.6, h: 8 }, deco: { n: ['Deko-Kiste', 'Decoration crate'], ic: '📦', w: 3, d: 3, h: 3, solid: true }, road: { n: ['Straße (Stück)', 'Road (piece)'], ic: '🛣', w: 12, d: 40, h: 0.3 }, barrier: { n: ['Absperrung', 'Barrier'], ic: '🚧', w: 10, d: 0.8, h: 1.2 }
};
const CR_PM = new Map();
function crMat(col, o) { const k = col + (o || ''); let m = CR_PM.get(k); if (!m) { m = o === 'emi' ? new THREE.MeshBasicMaterial({ color: col }) : new THREE.MeshLambertMaterial({ color: col }); CR_PM.set(k, m); } return m; }
let CR_WIN = null; const crWinTex = () => CR_WIN || (CR_WIN = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#c9ced6'; g.fillRect(0, 0, 64, 128); g.fillStyle = '#31465e'; for (let y = 6; y < 124; y += 16) for (let x = 6; x < 60; x += 14) g.fillRect(x, y, 9, 9); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })());
// Mesh in METERN (Ursprung = Bodenmitte, Front zeigt +z). o = {col, sc, asset}
function crPropMesh(k, o) {
  o = o || {}; const P = CR_PROPS[k] || CR_PROPS.deco, g = new THREE.Group(), col = o.col || '#c9ced6';
  if (P.asset && typeof CRA !== 'undefined' && CRA.geo.has(P.asset)) { const ge = CRA.geo.get(P.asset), me = new THREE.Mesh(ge, new THREE.MeshLambertMaterial({ color: col === '#c9ced6' ? '#b8c4d6' : col })); me.scale.setScalar(ge.userData.k || 1); g.add(me); g.userData.k = k; return g; }
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); g.add(m); return m; };
  const wallMat = new THREE.MeshLambertMaterial({ color: col, map: ['bldg', 'tower', 'shop', 'house', 'villa'].includes(k) ? crWinTex() : null }); if (wallMat.map) { wallMat.map = wallMat.map.clone(); wallMat.map.needsUpdate = true; wallMat.map.repeat.set(Math.max(1, Math.round(P.w / 5)), Math.max(1, Math.round(P.h / 8))); }
  if (k === 'grand') { for (let i = 0; i < 6; i++) add(new THREE.BoxGeometry(P.w, 1.4, P.d - i * 1.8), crMat(i % 2 ? '#9aa3b2' : col), 0, 0.7 + i * 1.4, -i * 0.9); const cr = add(new THREE.BoxGeometry(P.w - 2, 1, P.d - 2), crMat('#' + ['e8002d', '2447c7', 'ffd60a', 'f1f4fb'][(Math.random() * 4) | 0], 'emi'), 0, 4.5, -2); cr.scale.y = 0.35; add(new THREE.BoxGeometry(P.w + 1, 0.4, P.d + 1), crMat('#2a2d34'), 0, 9, -2.5); }
  else if (['bldg', 'tower', 'shop', 'house', 'villa'].includes(k)) { add(new THREE.BoxGeometry(P.w, P.h, P.d), wallMat, 0, P.h / 2, 0); add(new THREE.BoxGeometry(P.w + 0.4, 0.5, P.d + 0.4), crMat(k === 'house' || k === 'villa' ? '#7a3a2a' : '#4a4f58'), 0, P.h + 0.25, 0); if (k === 'house' || k === 'villa') { const r = add(new THREE.ConeGeometry(Math.max(P.w, P.d) * 0.78, 4, 4), crMat('#7a3a2a'), 0, P.h + 2.2, 0); r.rotation.y = Math.PI / 4; r.scale.set(P.w / Math.max(P.w, P.d), 1, P.d / Math.max(P.w, P.d)); } }
  else if (k === 'garage') { add(new THREE.BoxGeometry(P.w, P.h, P.d), crMat(col), 0, P.h / 2, 0); add(new THREE.BoxGeometry(P.w * 0.72, P.h * 0.72, 0.2), crMat('#8a93a6'), 0, P.h * 0.4, P.d / 2 + 0.05); }
  else if (k === 'tree') { add(new THREE.CylinderGeometry(0.35, 0.5, 3.2, 6), crMat('#5a3d28'), 0, 1.6, 0); add(new THREE.SphereGeometry(2.8, 8, 6), crMat(col === '#c9ced6' ? '#3f7f3a' : col), 0, 5.6, 0); }
  else if (k === 'pine') { add(new THREE.CylinderGeometry(0.3, 0.45, 2.6, 6), crMat('#5a3d28'), 0, 1.3, 0); for (let i = 0; i < 3; i++) add(new THREE.ConeGeometry(2.6 - i * 0.6, 4.2, 7), crMat(col === '#c9ced6' ? '#2c6a3a' : col), 0, 4 + i * 2.6, 0); }
  else if (k === 'bill') { add(new THREE.CylinderGeometry(0.25, 0.25, 6, 6), crMat('#4a4f58'), -P.w / 3, 3, -0.2); add(new THREE.CylinderGeometry(0.25, 0.25, 6, 6), crMat('#4a4f58'), P.w / 3, 3, -0.2); const bm = add(new THREE.BoxGeometry(P.w, P.h, 0.5), new THREE.MeshBasicMaterial({ color: col === '#c9ced6' ? '#e8002d' : col }), 0, 6.5, 0); const url = o.img; if (url) { const im = crLogoImg(url); if (im) { const t = new THREE.Texture(im); t.needsUpdate = true; bm.material = new THREE.MeshBasicMaterial({ map: t }); } } else { const c = document.createElement('canvas'); c.width = 256; c.height = 90; const gg = c.getContext('2d'); gg.fillStyle = col === '#c9ced6' ? '#e8002d' : col; gg.fillRect(0, 0, 256, 90); gg.fillStyle = '#fff'; gg.font = '800 38px sans-serif'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText('FORMEL FRITTEN', 128, 46); bm.material = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) }); } }
  else if (k === 'pit') { add(new THREE.BoxGeometry(P.w, P.h, P.d), crMat(col), 0, P.h / 2, 0); for (let i = 0; i < 10; i++) add(new THREE.BoxGeometry(4.2, 4, 0.25), crMat('#1a1c22'), -P.w / 2 + 3.2 + i * 5.6, 2.2, P.d / 2 + 0.1); add(new THREE.BoxGeometry(P.w + 1, 0.5, P.d + 1.5), crMat('#2a2d34'), 0, P.h + 0.25, 0); }
  else if (k === 'mast') { add(new THREE.CylinderGeometry(0.28, 0.45, P.h, 6), crMat('#6a7080'), 0, P.h / 2, 0); add(new THREE.BoxGeometry(3.2, 0.8, 1.2), crMat('#ffffd0', 'emi'), 0, P.h + 0.4, 0); }
  else if (k === 'lamp') { add(new THREE.CylinderGeometry(0.1, 0.16, P.h, 6), crMat('#6a7080'), 0, P.h / 2, 0); add(new THREE.SphereGeometry(0.4, 8, 6), crMat('#fff2b0', 'emi'), 0, P.h + 0.2, 0); }
  else if (k === 'crowd') { add(new THREE.BoxGeometry(P.w, 0.5, P.d), crMat('#3a3f48'), 0, 0.25, 0); const cols = ['#e8002d', '#2447c7', '#ffd60a', '#f1f4fb', '#ff8000', '#0a6b4a']; for (let i = 0; i < 90; i++) add(new THREE.BoxGeometry(0.7, 1.4, 0.7), crMat(cols[i % cols.length]), (Math.random() - 0.5) * (P.w - 1), 1.2, (Math.random() - 0.5) * (P.d - 1)); }
  else if (k === 'road') add(new THREE.BoxGeometry(P.w, 0.3, P.d), crMat('#34363b'), 0, 0.15, 0);
  else if (k === 'barrier') add(new THREE.BoxGeometry(P.w, P.h, P.d), crMat('#e8e8e8'), 0, P.h / 2, 0);
  else add(new THREE.BoxGeometry(P.w, P.h, P.d), crMat(col), 0, P.h / 2, 0);
  g.userData.k = k; return g;
}
// eigene Kulissen in der Rennszene (scene.js: buildWorld → SC.W.group)
{ const bw = buildWorld; buildWorld = function (trk, tdef) { bw.apply(this, arguments); try { if (tdef && tdef.props && tdef.props.length && SC.W) crTrackProps(trk, tdef.props, SC.W.group); } catch (e) { console.warn('props', e); } }; }
function crPropPos(trk, p) { const i = ((Math.floor(p.s * trk.N) % trk.N) + trk.N) % trk.N; return [trk.x[i] + trk.nx[i] * p.off, trk.y[i] + trk.ny[i] * p.off, trk.th[i]]; }
function crTrackProps(trk, props, parent) {
  props.forEach(p => { const m = crPropMesh(p.k, p); const q = crPropPos(trk, p); m.scale.setScalar(UPM * (p.sc || 1)); m.position.set(q[0], (p.h || 0) * UPM, q[1]); m.rotation.y = p.ry || 0; m.traverse(o => { if (o.isMesh) o.frustumCulled = true; }); parent.add(m); });
}

// ================================================================================================================================
// TRACK CREATOR (2D-Layout-Editor)
// ================================================================================================================================
const CR_ENVS = ['green', 'desert', 'snow', 'city', 'coast', 'night', 'mountain'];
const crTplList = () => ({
  oval: [[18, 50], [30, 24], [70, 24], [84, 50], [70, 76], [30, 76]],
  kidney: [[20, 62], [48, 82], [80, 66], [86, 40], [62, 22], [40, 38], [24, 36]],
  tech: [[14, 70], [34, 84], [58, 74], [82, 82], [90, 58], [70, 46], [86, 28], [58, 14], [38, 28], [48, 46], [24, 50]],
  speed: [[12, 46], [40, 18], [76, 18], [90, 38], [84, 60], [60, 54], [44, 80], [20, 78]],
  stadium: [[16, 40], [36, 22], [64, 22], [84, 40], [84, 62], [66, 78], [34, 78], [16, 62]]
});
function crTrkStats(t, r) { return `<table class="tbl crstat"><tbody><tr><td>${crX('Länge', 'Length')}</td><td>${t.km.toFixed(2)} km</td></tr><tr><td>${crX('Punkte', 'Points')}</td><td>${t.pts.length}</td></tr><tr><td>${crX('Kurven (berechnet)', 'Corners (computed)')}</td><td>${r.turns != null ? r.turns : '–'}</td></tr><tr><td>${crX('Engster Radius', 'Tightest radius')}</td><td>${r.rmin != null ? Math.round(r.rmin) + ' m' : '–'}</td></tr><tr><td>DRS</td><td>${r.drs != null ? r.drs + ' ' + crX('Zonen (automatisch auf den Geraden)', 'zones (auto on straights)') : '–'}</td></tr><tr><td>${crX('Start/Ziel', 'Start/finish')}</td><td>${crX('Punkt', 'Point')} ${t.startSeg}</td></tr><tr><td>${crX('Boxengasse', 'Pit lane')}</td><td>${crX('Start/Ziel-Gerade (automatisch)', 'on the main straight (automatic)')}</td></tr><tr><td>${crX('Startaufstellung', 'Grid')}</td><td>${crX('vor Start/Ziel (automatisch)', 'before start/finish (automatic)')}</td></tr><tr><td>Checkpoints</td><td>${crX('Sektoren 1/3 · 2/3 (automatisch)', 'sectors 1/3 · 2/3 (automatic)')}</td></tr><tr><td>${crX('Auslaufzonen', 'Run-off')}</td><td>${crX('Kies/Gras je nach Umgebung (automatisch)', 'gravel/grass by environment (automatic)')}</td></tr></tbody></table>${r.err.map(e => `<p class="crerr">✖ ${crEsc(e)}</p>`).join('')}${r.warn.map(e => `<p class="crwarn">⚠ ${crEsc(e)}</p>`).join('')}${r.ok ? `<p class="crok">✔ ${crX('Strecke ist gültig und kann veröffentlicht werden', 'Track is valid and can be published')}</p>` : ''}`; }
function sCTrk(b) {
  const list = CST.tracks; if (!CRE.trk) CRE.trk = list[0] ? JSON.parse(JSON.stringify(list[0])) : crTrkNew(); const t = CRE.trk; let sel = Math.min(CRE.sel || 0, t.pts.length - 1), chk = null;
  b.innerHTML = `${crBar()}<div class="crgrid"><div><canvas id="ctCv" width="560" height="560" class="crcv"></canvas><p class="mute">${crX('Klick auf die Strecke = Punkt einfügen · Punkt ziehen = verschieben · Rechtsklick/„Punkt löschen“ = entfernen', 'Click the track = insert point · drag a point = move · right-click / “Delete point” = remove')}</p></div>
  <div class="crform"><div class="admrow">${crIn('name', 'Name')}${crIn('country', crX('Land/Bezeichnung', 'Country/label'))}${crIn('city', crX('Ort', 'City'))}</div><div class="admrow">${crSl('km', crX('Streckenlänge', 'Length'), 1.5, 9, 0.05, ' km')}${crSl('w', crX('Streckenbreite', 'Width'), 80, 150, 1)}</div>
  <div class="admrow">${crSe('env', crX('Umgebung', 'Environment'), CR_ENVS)}${crSe('tod', crX('Tageszeit', 'Time of day'), [['day', crX('Tag', 'Day')], ['dusk', crX('Dämmerung', 'Dusk')], ['night', crX('Nacht', 'Night')]])}</div>
  <h4>${crX('Bauteile einfügen (nach gewähltem Punkt)', 'Insert parts (after selected point)')}</h4><div class="admrow crbtn"><button class="btn" data-op="straight" type="button">━ ${crX('Gerade', 'Straight')}</button><button class="btn" data-op="curve" type="button">⤴ ${crX('Kurve', 'Curve')}</button><button class="btn" data-op="hair" type="button">⮌ ${crX('Haarnadel', 'Hairpin')}</button><button class="btn" data-op="chic" type="button">〰 ${crX('Schikane', 'Chicane')}</button><button class="btn danger" data-op="del" type="button">✖ ${crX('Punkt löschen', 'Delete point')}</button><button class="btn" data-op="start" type="button">🏁 ${crX('Start/Ziel hier setzen', 'Set start/finish here')}</button></div>
  <h4>${crX('Vorlagen', 'Templates')}</h4><div class="admrow crbtn">${Object.keys(crTplList()).map(k => `<button class="btn" data-tpl="${k}" type="button">${{ oval: 'Oval', kidney: crX('Bohne', 'Kidney'), tech: crX('Technisch', 'Technical'), speed: crX('Schnell', 'Fast'), stadium: crX('Stadion', 'Stadium') }[k]}</button>`).join('')}</div>
  <div id="ctStat"></div></div></div>
  <div class="admrow crbtn"><button class="btn pri" id="ctSave" type="button">💾 ${crX('Speichern', 'Save')}</button><button class="btn" id="ctPub" type="button"></button><button class="btn" id="ctDup" type="button">⧉ ${crX('Duplizieren', 'Duplicate')}</button><button class="btn" id="ctNew" type="button">＋ ${crX('Neue Strecke', 'New track')}</button><button class="btn" id="ct3d" type="button">🏗 ${crX('3D-Editor (Kulissen)', '3D editor (scenery)')}</button><button class="btn" id="ctTT" type="button">⏱ Time Trial</button><button class="btn" id="ctQ" type="button">🏁 Quick Race</button><button class="btn danger" id="ctDel" type="button">🗑 ${crX('Löschen', 'Delete')}</button></div>
  <h4>${crX('Gespeicherte Strecken', 'Saved tracks')}</h4>${ocTable([crX('Name', 'Name'), crX('Länge', 'Length'), crX('Kurven', 'Corners'), crX('Status', 'Status'), ''], list.map((c, i) => `<tr><td>${crEsc(c.name)}</td><td>${c.km.toFixed(2)} km</td><td>${c.turns || '–'}</td><td>${c.pub ? '✔ ' + crX('veröffentlicht', 'published') : '○ ' + crX('Entwurf', 'draft')}</td><td><button class="btn" data-ed="${i}" type="button">${crX('Bearbeiten', 'Edit')}</button></td></tr>`))}`;
  crBarWire(b, () => { CRE.trk = null; sCTrk(b); });
  const cv = $('#ctCv', b), g = cv.getContext('2d'), PAD = 24, SC = (cv.width - PAD * 2) / 100, px = p => [PAD + p[0] * SC, PAD + p[1] * SC], un = (x, y) => [(x - PAD) / SC, (y - PAD) / SC];
  const upd = () => { chk = crTrkCheck(t); t.turns = chk.turns || t.turns; $('#ctStat', b).innerHTML = crTrkStats(t, chk); draw(); const sv = CST.tracks.find(x => x.id === t.id); $('#ctPub', b).textContent = sv && sv.pub ? '⏸ ' + crX('Deaktivieren', 'Deactivate') : '🚀 ' + crX('Veröffentlichen', 'Publish'); };
  function draw() {
    g.clearRect(0, 0, cv.width, cv.height); g.fillStyle = '#12151b'; g.fillRect(0, 0, cv.width, cv.height); g.strokeStyle = '#1d222b'; g.lineWidth = 1; for (let i = 0; i <= 10; i++) { g.beginPath(); g.moveTo(PAD + i * 10 * SC, PAD); g.lineTo(PAD + i * 10 * SC, PAD + 100 * SC); g.moveTo(PAD, PAD + i * 10 * SC); g.lineTo(PAD + 100 * SC, PAD + i * 10 * SC); g.stroke(); }
    let dn = null; try { dn = splineDense(t.pts, t.startSeg | 0); } catch (e) { dn = null; } if (!dn || dn.some(p => !Number.isFinite(p[0]))) return;
    g.lineJoin = 'round'; g.lineWidth = 11; g.strokeStyle = '#2b303a'; g.beginPath(); dn.forEach((p, i) => { const q = px(p); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.closePath(); g.stroke(); g.lineWidth = 2; g.strokeStyle = '#8b93a3'; g.stroke();
    if (chk && chk.zones && chk.trk) { g.lineWidth = 5; g.strokeStyle = '#17d97a'; chk.zones.forEach(z => { const a = Math.floor(z.s0 / chk.N * dn.length) % dn.length, b2 = Math.floor(z.s1 / chk.N * dn.length) % dn.length; g.beginPath(); for (let i = a, c = 0; c < 400; c++, i = (i + 1) % dn.length) { const q = px(dn[i]); c ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); if (i === b2) break; } g.stroke(); }); }
    [1 / 3, 2 / 3].forEach((f, i) => { const q = px(dn[Math.floor(f * dn.length)]); g.fillStyle = '#ffb703'; g.fillRect(q[0] - 7, q[1] - 2, 14, 4); g.font = '11px sans-serif'; g.fillText('S' + (i + 2), q[0] + 8, q[1] - 6); });
    const s0 = px(dn[0]), s1 = px(dn[2]); g.save(); g.translate(s0[0], s0[1]); g.rotate(Math.atan2(s1[1] - s0[1], s1[0] - s0[0]) + Math.PI / 2); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#fff' : '#111'; g.fillRect(-9 + i * 3, -2, 3, 4); } g.restore(); g.fillStyle = '#fff'; g.font = '700 11px sans-serif'; g.fillText(crX('START/ZIEL', 'START/FINISH'), s0[0] + 10, s0[1] + 16);
    t.pts.forEach((p, i) => { const q = px(p); g.beginPath(); g.arc(q[0], q[1], i === sel ? 8 : 6, 0, 7); g.fillStyle = i === sel ? '#e8002d' : (i === (t.startSeg | 0) ? '#ffd60a' : '#d7dbe3'); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 1.5; g.stroke(); g.fillStyle = '#9aa3b2'; g.font = '10px sans-serif'; g.fillText(i, q[0] + 9, q[1] - 7); });
  }
  const hit = (x, y) => { let bi = -1, bd = 14; t.pts.forEach((p, i) => { const q = px(p), d = Math.hypot(q[0] - x, q[1] - y); if (d < bd) { bd = d; bi = i; } }); return bi; };
  const segAt = (x, y) => { let dn; try { dn = splineDense(t.pts, t.startSeg | 0); } catch (e) { return -1; } let bi = -1, bd = 16; dn.forEach((p, i) => { const q = px(p), d = Math.hypot(q[0] - x, q[1] - y); if (d < bd) { bd = d; bi = i; } }); return bi < 0 ? -1 : (((t.startSeg | 0) + Math.floor(bi / SEG_SAMPLES)) % t.pts.length); };
  let drag = -1, moved = false, tm = 0; const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  const clampP = p => [Math.max(2, Math.min(98, p[0])), Math.max(2, Math.min(98, p[1]))];
  const tooClose = (p, skip) => t.pts.some((q, i) => i !== skip && Math.hypot(q[0] - p[0], q[1] - p[1]) < 2.2);
  cv.addEventListener('contextmenu', e => { e.preventDefault(); const [x, y] = pos(e), i = hit(x, y); if (i >= 0) del(i); });
  cv.addEventListener('pointerdown', e => { if (e.button === 2) return; const [x, y] = pos(e), i = hit(x, y); if (i >= 0) { sel = i; CRE.sel = i; drag = i; moved = false; crCommit('pt'); cv.setPointerCapture(e.pointerId); draw(); return; } const s = segAt(x, y); if (s >= 0) { const p = clampP(un(x, y)); if (tooClose(p, -1)) return; crCommit('pt+'); t.pts.splice(s + 1, 0, p); if ((t.startSeg | 0) > s) t.startSeg++; sel = s + 1; CRE.sel = sel; t._saved = false; upd(); } });
  cv.addEventListener('pointermove', e => { if (drag < 0) return; const [x, y] = pos(e), p = clampP(un(x, y)); if (tooClose(p, drag)) return; t.pts[drag] = p; moved = true; t._saved = false; draw(); clearTimeout(tm); tm = setTimeout(upd, 90); });
  cv.addEventListener('pointerup', () => { if (drag >= 0 && !moved) CRH.u.pop(); drag = -1; upd(); });
  function del(i) { if (t.pts.length <= 6) return admToast(crX('Mindestens 6 Punkte', 'At least 6 points')); crCommit('pt-'); t.pts.splice(i, 1); if ((t.startSeg | 0) >= t.pts.length || (t.startSeg | 0) > i) t.startSeg = Math.max(0, (t.startSeg | 0) - (i < (t.startSeg | 0) ? 1 : 0)); if (t.startSeg >= t.pts.length) t.startSeg = 0; sel = Math.min(sel, t.pts.length - 1); t._saved = false; upd(); }
  const vec = (a, c) => { const dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l, l]; };
  b.querySelectorAll('[data-op]').forEach(x => x.onclick = () => {
    const op = x.dataset.op; if (op === 'del') return del(sel); if (op === 'start') { crCommit('start'); t.startSeg = sel; t._saved = false; return upd(); }
    const n = t.pts.length; if (n >= 60) return admToast(crX('Maximal 60 Punkte', 'Max 60 points')); const a = t.pts[sel], c = t.pts[(sel + 1) % n], [dx, dy, L] = vec(a, c), nx = -dy, ny = dx, at = f => [a[0] + dx * L * f, a[1] + dy * L * f], off = (p, o) => clampP([p[0] + nx * o, p[1] + ny * o]); let add = [];
    if (L < 7) return admToast(crX('Segment zu kurz – erst Punkt verschieben', 'Segment too short – move a point first'));
    if (op === 'straight') add = [at(0.5)]; else if (op === 'curve') add = [off(at(0.5), Math.min(10, L * 0.4))]; else if (op === 'hair') add = [off(at(0.38), Math.min(5, L * 0.2)), off(at(0.5), Math.min(13, L * 0.5)), off(at(0.62), Math.min(5, L * 0.2))]; else if (op === 'chic') add = [off(at(0.33), Math.min(4.5, L * 0.18)), off(at(0.66), -Math.min(4.5, L * 0.18))];
    if (add.some(p => tooClose(p, -1))) return admToast(crX('Zu nah an einem anderen Punkt', 'Too close to another point')); crCommit('op'); t.pts.splice(sel + 1, 0, ...add); if ((t.startSeg | 0) > sel) t.startSeg += add.length; sel += 1; CRE.sel = sel; t._saved = false; upd();
  });
  b.querySelectorAll('[data-tpl]').forEach(x => x.onclick = () => { crCommit('tpl'); t.pts = crTplList()[x.dataset.tpl].map(p => p.slice()); t.startSeg = 0; sel = 0; t._saved = false; upd(); });
  crBind(b, t, () => { t._saved = false; clearTimeout(tm); tm = setTimeout(upd, 90); }); crFillOut(b, t); upd();
  const save = lbl => { const i = CST.tracks.findIndex(x => x.id === t.id), cp = JSON.parse(JSON.stringify(t)); delete cp._saved; cp.name = String(cp.name || '').slice(0, 40); cp.km = crClamp(cp.km, 1.5, 9, 4); cp.w = crClamp(cp.w, 80, 150, 112); crCommit(lbl); if (i >= 0) { cp.pub = CST.tracks[i].pub; CST.tracks[i] = cp; } else { cp.pub = false; CST.tracks.push(cp); } t._saved = true; return crSave(lbl + ': ' + cp.name); };
  $('#ctSave', b).onclick = () => { if (!String(t.name).trim()) return admToast(crX('Name fehlt', 'Name missing')); if (save(crX('Strecke gespeichert', 'Track saved'))) { admToast(crX('Gespeichert', 'Saved')); sCTrk(b); } };
  $('#ctPub', b).onclick = () => { const sv = CST.tracks.find(x => x.id === t.id); if (sv && sv.pub) { crCommit('unpub'); sv.pub = false; crSave('Strecke deaktiviert: ' + sv.name); return sCTrk(b); } chk = crTrkCheck(t); if (!chk.ok) return admToast(crX('Strecke ist ungültig – siehe Hinweise', 'Track invalid – see notes')); if (!save(crX('Strecke gespeichert', 'Track saved'))) return; crBackup('vor Veröffentlichung Strecke', 'auto'); const c = CST.tracks.find(x => x.id === t.id); crCommit('pub'); c.pub = true; crSave('Strecke veröffentlicht: ' + c.name); admToast(crX('Veröffentlicht – erscheint in Strecken-Auswahl, Time Trial, Quick Race', 'Published – appears in track select, Time Trial, Quick Race')); sCTrk(b); };
  $('#ctNew', b).onclick = () => { CRE.trk = crTrkNew(); CRE.sel = 0; sCTrk(b); };
  $('#ctDup', b).onclick = () => { const n = JSON.parse(JSON.stringify(t)); n.id = crUid('ct_'); n.name += ' (2)'; n.pub = false; crCommit('dup'); CST.tracks.push(n); crSave('Strecke dupliziert'); CRE.trk = n; sCTrk(b); };
  $('#ctDel', b).onclick = () => admConfirm(crX('Diese Strecke endgültig löschen? (Rückgängig/Backup möglich)', 'Delete this track? (undo/backup possible)'), () => { crBackup('vor Löschen Strecke', 'auto'); crCommit('del'); CST.tracks = CST.tracks.filter(x => x.id !== t.id); crSave('Strecke gelöscht: ' + t.name); CRE.trk = null; sCTrk(b); });
  const test = mode => { const sv = CST.tracks.find(x => x.id === t.id && x.pub); if (!sv) return admToast(crX('Erst speichern und veröffentlichen', 'Save and publish first')); const ti = TRACKS.findIndex(x => x.id === t.id); if (ti < 0) return admToast('Track not registered'); crTest(ti, mode); };
  $('#ctTT', b).onclick = () => test('tt'); $('#ctQ', b).onclick = () => test('quick');
  $('#ct3d', b).onclick = () => { if (typeof OC_EXT.t3d === 'function') { if (!CST.tracks.find(x => x.id === t.id)) { if (!save(crX('Strecke gespeichert', 'Track saved'))) return; } OC.sec = 't3d'; CRE.t3 = t.id; aCenter($('#ocSec').parentNode, false); } };
  b.querySelectorAll('[data-ed]').forEach(x => x.onclick = () => { CRE.trk = JSON.parse(JSON.stringify(CST.tracks[+x.dataset.ed])); CRE.sel = 0; sCTrk(b); });
}
// ---- Registrierung im Owner Control Center ------------------------------------------------------------------------------------------------
function crReg(key, ic, de, en, fn) { if (!OC_SECS.some(s => s[0] === key)) OC_SECS.push([key, ic, de, en, 'world', true]); OC_EXT[key] = fn; }
crReg('ccar', '🚗', 'Car Creator', 'Car Creator', sCCar); crReg('cliv', '🎨', 'Livery Creator', 'Livery Creator', sCLiv); crReg('ctrk', '🏁', 'Track Creator', 'Track Creator', sCTrk);
