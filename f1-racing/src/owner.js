// ---- UPDATE 6.0/7.0: Wirtschaft (Limit ~1 Billiarde), Admin 2.0, Item-Universum, Owner-Freischaltung -------------------------------
// EHRLICHER HINWEIS: Das Spiel läuft komplett im Browser, es gibt keinen Server. Alles hier ist eine Sperre auf dem Gerät:
// Wer den Quelltext liest oder den lokalen Speicher bearbeitet, kann sie umgehen. Echte serverseitige Prüfung braucht ein Backend.
const MONEY_MAX = 999999999999999;                       // 999.999.999.999.999 – bleibt unter 2^53, daher exakt als Ganzzahl
const OC_SALT = 'ff1.owner.v1:', OC_HASH = '4aeb94639bb3ea2412e4730880773a4a0d733e400c22c7980a32033c44dc0f73';
const OC = { unlocked: false, role: 'administrator', sec: 'prof' };
// ---- SHA-256 (synchron, rein lokal) ----
function ocSha(s) {
  const K = []; for (let i = 2, n = 0; n < 64; i++) { let p = true; for (let j = 2; j * j <= i; j++) if (i % j === 0) { p = false; break; } if (p) { K[n] = (Math.pow(i, 1 / 3) % 1 * 4294967296) | 0; n++; } }
  const H = []; for (let i = 2, n = 0; n < 8; i++) { let p = true; for (let j = 2; j * j <= i; j++) if (i % j === 0) { p = false; break; } if (p) { H[n] = (Math.pow(i, 0.5) % 1 * 4294967296) | 0; n++; } }
  const b = unescape(encodeURIComponent(s)), l = b.length, w = new Array((((l + 8) >> 6) + 1) * 16).fill(0); for (let i = 0; i < l; i++) w[i >> 2] |= b.charCodeAt(i) << (24 - (i % 4) * 8);
  w[l >> 2] |= 0x80 << (24 - (l % 4) * 8); w[(((l + 8) >> 6) + 1) * 16 - 1] = l * 8;
  const rr = (x, n) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < w.length; o += 16) {
    const x = w.slice(o, o + 16); for (let i = 16; i < 64; i++) { const a = x[i - 15], c = x[i - 2]; x[i] = (x[i - 16] + (rr(a, 7) ^ rr(a, 18) ^ (a >>> 3)) + x[i - 7] + (rr(c, 17) ^ rr(c, 19) ^ (c >>> 10))) | 0; }
    let [a, bb, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) { const t1 = (h + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + x[i]) | 0, t2 = ((rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & bb) ^ (a & c) ^ (bb & c))) | 0; h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = bb; bb = a; a = (t1 + t2) | 0; }
    [a, bb, c, d, e, f, g, h].forEach((v, i) => { H[i] = (H[i] + v) | 0; });
  }
  return H.map(v => ('00000000' + (v >>> 0).toString(16)).slice(-8)).join('');
}
// ---- Geld: sichere Ganzzahlen, Bargeld + Bank, Hauptbuch, Verdacht ----
const ocInt = n => { n = Math.round(Number(n)); return Number.isFinite(n) ? Math.max(-MONEY_MAX, Math.min(MONEY_MAX, n)) : 0; };
const ocFmt = n => { n = Math.round(n); return (n < 0 ? '-' : '') + Math.abs(n).toLocaleString(langInfo().loc) + ' €'; };
const OC_EV_KEYS = ['eco_race', 'eco_pole', 'eco_fl', 'eco_ot', 'eco_clean', 'eco_comeback'];
OC.evMul = 1;
function ocLedger(a, k, x, prev, next, by) {
  const l = admGet('own.ledger', []); const row = { t: Date.now(), a, k: k || '', x: x || '', p: prev, b: next, by: by || '' };
  const recent = l.filter(r => row.t - r.t < 10000).length;
  if (Math.abs(a) >= 50000000 && !by || recent >= 6) row.sus = Math.abs(a) >= 50000000 && !by ? 'big' : 'burst';
  l.unshift(row); if (l.length > 600) l.length = 600; admSet('own.ledger', l);
}
(function () {
  const base = ecoAdd;
  ecoAdd = function (a, k, x) {
    if (OC.evMul !== 1 && a > 0 && OC_EV_KEYS.includes(k)) a = Math.round(a * OC.evMul);
    a = ocInt(a); const d = eco(), prev = d.bal; base(a, k, x);
    d.bal = ocInt(d.bal); if (d.bal > MONEY_MAX) d.bal = MONEY_MAX;
    if (admGet('adm.inf', false)) d.bal = MONEY_MAX;
    ecoSave(); ocLedger(a, k, x, prev, d.bal, '');
  };
  admMoney = function (newBal, action) {
    const d = eco(), prev = d.bal; newBal = clamp(Math.round(newBal), -MONEY_MAX, MONEY_MAX); d.bal = newBal;
    d.hist.unshift({ t: Date.now(), k: 'eco_admin', x: action, a: newBal - prev, b: newBal }); if (d.hist.length > 80) d.hist.length = 80; ecoSave();
    admLog(action, { prev, next: newBal, delta: newBal - prev }); ocLedger(newBal - prev, 'admin', action, prev, newBal, OC.unlocked ? 'owner' : 'admin');
    if (typeof refreshBal === 'function') refreshBal(); renderAdmin();
  };
})();
// Migration: alte Konten (inkl. alter 1-Mrd-Grenzen) prüfen, Bank/Team-Konto ergänzen
(function () { const d = eco(); d.bal = ocInt(d.bal); d.bank = ocInt(d.bank || 0); d.team = ocInt(d.team || 0); ecoSave(); if (!admGet('own.mig', 0)) { admSet('own.mig', 1); admLog('Migration 6.0: Limit ' + MONEY_MAX.toLocaleString('de-DE')); } })();
// ---- Rollen & Rechte ----
const OC_PERMS = [['money', 'Geld', 'Money'], ['items', 'Items', 'Items'], ['vehicles', 'Fahrzeuge', 'Vehicles'], ['shop', 'Shop', 'Shop'], ['property', 'Immobilien', 'Property'], ['world', 'Welt-Editor', 'World editor'], ['npc', 'NPCs', 'NPCs'], ['races', 'Rennen', 'Races'], ['events', 'Events', 'Events'], ['weather', 'Wetter', 'Weather'], ['sponsors', 'Sponsoren', 'Sponsors'], ['inventory', 'Inventar', 'Inventory'], ['players', 'Spieler', 'Players'], ['logs', 'Logs', 'Logs'], ['settings', 'Einstellungen', 'Settings'], ['perms', 'Berechtigungen', 'Permissions'], ['backup', 'Backup', 'Backup']];
const OC_ROLES = [['owner', 'Owner / Creator'], ['superadmin', 'Superadmin'], ['administrator', 'Administrator'], ['moderator', 'Moderator'], ['support', 'Support'], ['eventmanager', 'Eventmanager']];
const OC_DEF = {
  owner: OC_PERMS.map(p => p[0]), superadmin: OC_PERMS.map(p => p[0]).filter(p => p !== 'perms'),
  administrator: ['money', 'items', 'vehicles', 'shop', 'property', 'npc', 'races', 'events', 'weather', 'sponsors', 'inventory', 'players', 'logs'],
  moderator: ['players', 'inventory', 'logs', 'weather', 'races'], support: ['players', 'inventory', 'logs'], eventmanager: ['events', 'weather', 'sponsors', 'races', 'logs'],
};
const ocRoleMap = () => { const o = admGet('own.roles', null) || {}; const m = {}; OC_ROLES.forEach(r => { m[r[0]] = r[0] === 'owner' ? OC_DEF.owner : (o[r[0]] || OC_DEF[r[0]]); }); return m; };
const ocCan = p => { if (OC.unlocked && OC.role === 'owner') return true; return (ocRoleMap()[OC.role] || []).includes(p); };
const ocLog = (a, ok, extra) => admLog('[' + (OC.unlocked ? 'OWNER' : OC.role.toUpperCase()) + '] ' + a + ' → ' + (ok === false ? 'ABGELEHNT' : 'OK'), extra);
// Sitzung: signierte Markierung (überlebt Neustarts auf diesem Gerät)
const ocIid = () => { let i = admGet('own.iid', null); if (!i) { i = ocSha(String(Math.random()) + Date.now()).slice(0, 24); admSet('own.iid', i); } return i; };
const ocSig = () => ocSha(OC_SALT + 'sess:' + ocIid() + ':' + (admGet('own.cfg', {}).hash || OC_HASH));
(function () { try { if (admGet('own.sess', '') === ocSig()) { OC.unlocked = true; OC.role = 'owner'; } } catch (e) { /* gesperrt */ } })();
function ocUnlock(code) {
  const c = admGet('own.cfg', {}), lock = admGet('own.lock', { n: 0, until: 0 });
  if (Date.now() < lock.until) return { ok: false, msg: AD('Gesperrt. Warte ' + Math.ceil((lock.until - Date.now()) / 1000) + ' s.', 'Locked. Wait ' + Math.ceil((lock.until - Date.now()) / 1000) + ' s.') };
  if (ocSha(OC_SALT + code) === (c.hash || OC_HASH)) {
    OC.unlocked = true; OC.role = 'owner'; admSet('own.lock', { n: 0, until: 0 }); admSet('own.sess', ocSig()); ocLog(AD('Owner freigeschaltet', 'Owner unlocked'));
    let rec = null; if (!c.rec) { rec = ocSha(String(Math.random()) + Date.now()).slice(0, 16).toUpperCase(); c.rec = ocSha(OC_SALT + 'rec:' + rec); c.hash = c.hash || OC_HASH; admSet('own.cfg', c); }
    return { ok: true, rec };
  }
  lock.n++; if (lock.n >= 5) { lock.until = Date.now() + 30000 * Math.pow(2, Math.min(6, lock.n - 5)); } admSet('own.lock', lock); ocLog(AD('Falscher Owner-Code', 'Wrong owner code'), false);
  return { ok: false, msg: AD('Falscher Code', 'Wrong code') + (lock.n >= 5 ? ' · ' + AD('Sperre aktiv', 'locked out') : ' (' + lock.n + '/5)') };
}
const ocLock = () => { OC.unlocked = false; OC.role = 'administrator'; admSet('own.sess', ''); };
// ---- Item-Universum (jedes Item = eigenes Datenobjekt) ----
const OC_CATS = [['clothes', '👕', 'Kleidung', 'Clothes'], ['helmet', '🪖', 'Helme', 'Helmets'], ['accessory', '🕶', 'Accessoires', 'Accessories'], ['vehicle', '🚗', 'Fahrzeuge', 'Vehicles'], ['part', '🔧', 'Fahrzeugteile', 'Car parts'], ['paint', '🎨', 'Lackierungen', 'Paints'], ['garage', '🏠', 'Garagen', 'Garages'], ['property', '🏢', 'Immobilien', 'Property'], ['furniture', '🛋', 'Möbel', 'Furniture'], ['decor', '🏆', 'Dekorationen', 'Decor'], ['team', '🏁', 'Teamartikel', 'Team gear'], ['collectible', '💎', 'Sammlerstücke', 'Collectibles']];
const OC_RAR = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic', 'collector'];
const OC_RARN = { common: ['Gewöhnlich', 'Common'], uncommon: ['Ungewöhnlich', 'Uncommon'], rare: ['Selten', 'Rare'], epic: ['Episch', 'Epic'], legendary: ['Legendär', 'Legendary'], mythic: ['Mythisch', 'Mythic'], collector: ['Sammlerstück', 'Collector'] };
const OC_RARC = { common: '#9aa3b2', uncommon: '#4cd964', rare: '#3b82f6', epic: '#a855f7', legendary: '#ffb300', mythic: '#ff3b6b', collector: '#ffd60a' };
const OC_PRICE = { common: [5000, 25000], uncommon: [25000, 75000], rare: [75000, 200000], epic: [200000, 500000], legendary: [500000, 1500000], mythic: [1500000, 5000000], collector: [5000000, 25000000] };
const OC_MODELS = ['box', 'sphere', 'cylinder', 'cone', 'torus', 'helmet', 'car', 'house', 'trophy', 'chair'];
const OC_SHOPS = ['main', 'garage', 'estate', 'team'];
const ocItems = () => admGet('own.items', null) || (ocSeed(), admGet('own.items', []));
const ocSaveItems = l => admSet('own.items', l);
const ocUid = p => p + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
function ocSeed() {
  const A = ['Apex', 'Nova', 'Zenit', 'Vortex', 'Aurora', 'Pulsar', 'Titan', 'Orbit', 'Fenix', 'Delta'], B = { clothes: ['Jacke', 'Hoodie', 'Cap', 'Overall', 'Handschuhe'], helmet: ['Helm', 'Visier-Helm', 'Carbon-Helm'], accessory: ['Brille', 'Uhr', 'Kette', 'Armband'], vehicle: ['Roadster', 'Tourer', 'Coupé', 'Buggy'], part: ['Turbo', 'Bremsanlage', 'Fahrwerk', 'Spoiler'], paint: ['Metallic', 'Matt', 'Perlmutt', 'Carbon-Lack'], garage: ['Garage S', 'Garage M', 'Garage XL'], property: ['Apartment', 'Villa', 'Loft', 'Penthouse'], furniture: ['Sofa', 'Tisch', 'Regal', 'Lampe'], decor: ['Pokal-Vitrine', 'Wandbild', 'Fahne', 'Modellauto'], team: ['Teamcap', 'Teamschal', 'Teamflagge', 'Pit-Board'], collectible: ['Goldmünze', 'Siegerkranz', 'Lenkrad-Replik', 'Reifen-Relikt'] };
  const col = ['#e8002d', '#ff8000', '#ffd60a', '#36d17a', '#27f4d2', '#0090ff', '#7a3cff', '#ff4fa3', '#f4f4f6'], mod = { clothes: 'box', helmet: 'helmet', accessory: 'torus', vehicle: 'car', part: 'cylinder', paint: 'sphere', garage: 'house', property: 'house', furniture: 'chair', decor: 'trophy', team: 'cone', collectible: 'trophy' };
  const out = []; let n = 0; OC_CATS.forEach(c => B[c[0]].forEach((b, bi) => { for (let k = 0; k < 3; k++) { n++; const ri = Math.min(6, Math.floor(((n * 7 + bi * 3 + k * 5) % 100) < 45 ? 0 : ((n * 13) % 100) < 70 ? 1 : ((n * 11) % 100) < 86 ? 2 : ((n * 17) % 100) < 94 ? 3 : ((n * 19) % 100) < 98 ? 4 : ((n * 23) % 100) < 99.5 ? 5 : 6)), r = OC_RAR[ri], pr = OC_PRICE[r], p = Math.round((pr[0] + (pr[1] - pr[0]) * (((n * 37) % 100) / 100)) / 500) * 500;
    out.push({ id: 'x' + String(n).padStart(3, '0'), name: A[(n * 3) % 10] + ' ' + b, desc: 'Original-Item der Kategorie ' + c[2] + '.', icon: c[1], model: mod[c[0]], color: col[n % col.length], cat: c[0], price: p, sell: Math.round(p * 0.4), rar: r, limit: r === 'common' ? 10 : r === 'uncommon' ? 5 : r === 'collector' ? 1 : 3, avail: true, shop: c[0] === 'garage' ? 'garage' : (c[0] === 'property' ? 'estate' : c[0] === 'team' ? 'team' : 'main'), en: true, seed: true }); } }));
  ocSaveItems(out);
}
const ocInv = () => admGet('own.inv', {});
const ocPriceMul = () => admGet('own.econ', { mul: 1 }).mul || 1;
const ocVehItems = () => admGet('own.veh', []).map(v => ({ id: 'v:' + v.key, name: v.name, desc: v.desc || '', icon: v.ic || '🚗', model: 'car', color: v.color, cat: 'vehicle', price: v.price, sell: Math.round(v.price * 0.4), rar: v.rar || 'rare', limit: 1, avail: v.shop !== false, shop: 'garage', en: true, vk: v.key }));
const ocAll = () => ocItems().concat(ocVehItems());
function ocPrice(it) { return Math.max(0, ocInt(it.price * ocPriceMul())); }
// 3D-Vorschau (ein gemeinsamer Offscreen-Renderer)
const ocThumbCache = {}; let ocRen = null;
function ocThumb(it, px) {
  px = px || 96; const key = it.model + it.color + px; if (ocThumbCache[key]) return ocThumbCache[key];
  try {
    if (!ocRen) { ocRen = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); ocRen.setPixelRatio(1); }
    ocRen.setSize(px, px); const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 0.1, 50); cam.position.set(2.6, 2, 3.2); cam.lookAt(0, 0.45, 0);
    s.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.1)); const dl = new THREE.DirectionalLight(0xffffff, 1.1); dl.position.set(3, 5, 4); s.add(dl);
    const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(it.color || '#e8002d'), roughness: 0.35, metalness: 0.5 }), dk = new THREE.MeshStandardMaterial({ color: 0x20242c, roughness: 0.6 }), g = new THREE.Group(), add = (geo, mat, x, y, z) => { const q = new THREE.Mesh(geo, mat); q.position.set(x || 0, y || 0, z || 0); g.add(q); return q; };
    switch (it.model) {
      case 'sphere': add(new THREE.SphereGeometry(0.7, 24, 16), m, 0, 0.7); break; case 'cylinder': add(new THREE.CylinderGeometry(0.5, 0.5, 1.2, 20), m, 0, 0.6); break; case 'cone': add(new THREE.ConeGeometry(0.7, 1.4, 20), m, 0, 0.7); break;
      case 'torus': add(new THREE.TorusGeometry(0.55, 0.18, 12, 28), m, 0, 0.7).rotation.x = 1.2; break; case 'helmet': add(new THREE.SphereGeometry(0.65, 24, 16), m, 0, 0.7); add(new THREE.BoxGeometry(0.9, 0.3, 0.5), dk, 0, 0.7, 0.45); break;
      case 'car': add(new THREE.BoxGeometry(1.9, 0.4, 0.9), m, 0, 0.35); add(new THREE.BoxGeometry(0.9, 0.35, 0.8), dk, -0.1, 0.72); [[-0.6, 0.45], [0.6, 0.45], [-0.6, -0.45], [0.6, -0.45]].forEach(w => add(new THREE.CylinderGeometry(0.22, 0.22, 0.2, 14), dk, w[0], 0.22, w[1]).rotation.x = Math.PI / 2); break;
      case 'house': add(new THREE.BoxGeometry(1.4, 0.9, 1.1), m, 0, 0.45); add(new THREE.ConeGeometry(1.1, 0.6, 4), dk, 0, 1.2).rotation.y = Math.PI / 4; break;
      case 'trophy': add(new THREE.CylinderGeometry(0.5, 0.2, 0.7, 16), m, 0, 1.0); add(new THREE.CylinderGeometry(0.08, 0.08, 0.5, 8), m, 0, 0.5); add(new THREE.BoxGeometry(0.7, 0.15, 0.7), dk, 0, 0.08); break;
      case 'chair': add(new THREE.BoxGeometry(0.9, 0.2, 0.9), m, 0, 0.5); add(new THREE.BoxGeometry(0.9, 0.9, 0.15), m, 0, 0.95, -0.38); [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]].forEach(p => add(new THREE.BoxGeometry(0.1, 0.5, 0.1), dk, p[0], 0.25, p[1])); break;
      default: add(new THREE.BoxGeometry(1.1, 1.1, 1.1), m, 0, 0.55);
    }
    g.rotation.y = 0.5; s.add(g); ocRen.render(s, cam); const url = ocRen.domElement.toDataURL('image/png'); ocThumbCache[key] = url; return url;
  } catch (e) { return ''; }
}
const ocImg = (it, px) => { const u = ocThumb(it, px); return u ? `<img src="${u}" width="${px}" height="${px}" alt="">` : `<span class="ocico">${it.icon || '❔'}</span>`; };
function ocBuy(it) {
  const d = eco(), inv = ocInv(), have = inv[it.id] || 0, pr = ocPrice(it);
  if (!it.avail || it.en === false) return AD('Nicht verfügbar', 'Unavailable'); if (have >= (it.limit || 99)) return AD('Inventarlimit erreicht', 'Inventory limit reached'); if (d.bal < pr) return AD('Zu wenig Geld', 'Not enough money');
  ecoAdd(-pr, 'eco_buy', it.name); inv[it.id] = have + 1; admSet('own.inv', inv);
  if (it.vk) ocGiveVeh(it.vk); if (typeof refreshBal === 'function') refreshBal(); return null;
}
function ocSell(it) { const inv = ocInv(); if (!(inv[it.id] > 0)) return AD('Nicht im Besitz', 'Not owned'); inv[it.id]--; if (!inv[it.id]) delete inv[it.id]; admSet('own.inv', inv); ecoAdd(ocInt(it.sell), 'eco_sell', it.name); return null; }
// Fahrzeuge an die Open World koppeln
function ocApplyVehicles() {
  if (typeof OW === 'undefined' || !OW.VEH) return;
  admGet('own.veh', []).forEach(v => { const b = OW.VEH[v.base] || OW.VEH.sport; OW.VEH[v.key] = Object.assign({}, b, { n: owName(v.name, v.name), top: v.top, acc: v.acc, brk: v.brk, grip: v.grip, steer: v.steer, price: v.price, ic: v.ic || '🚗', base: v.base, custom: true }); if (!OW.VKEYS.includes(v.key)) OW.VKEYS.push(v.key); });
  OW.VKEYS = OW.VKEYS.filter(k => OW.VEH[k]);
}
function ocOwSave(fn) { let s = null; if (typeof OW !== 'undefined' && OW.save) s = OW.save; else { try { s = JSON.parse(store.get('ow', 'null')); } catch (e) { s = null; } } if (!s) s = typeof owLoadSave === 'function' ? owLoadSave() : null; if (!s) return false; fn(s); try { store.set('ow', JSON.stringify(s)); } catch (e) { return false; } return true; }
function ocGiveVeh(k) { ocApplyVehicles(); return ocOwSave(s => { s.owned = s.owned || {}; s.owned[k] = 1; s.veh = s.veh || {}; if (!s.veh[k]) s.veh[k] = { col: null, tune: [0, 0, 0, 0], dmg: 0 }; }); }
function ocTakeVeh(k) { return ocOwSave(s => { if (s.owned) delete s.owned[k]; if (s.cur === k) s.cur = 'sport'; }); }
// Events: Prämien-Multiplikator
const ocEvents = () => admGet('own.events', []);
function ocEvTick() { const n = Date.now(); let m = 1; ocEvents().forEach(e => { if (e.on && n >= e.t0 && n <= e.t1) m *= e.mul || 1; }); OC.evMul = m; }
setInterval(ocEvTick, 5000); ocEvTick();
// ---- Open-World-Editor: platzierte Objekte ----
const ocWorld = () => admGet('own.world', []);
function ocWorldApply() {
  if (typeof OW === 'undefined' || !OW.S) return; ocApplyVehicles();
  if (OW.edG) { OW.S.remove(OW.edG); (OW.edG.userData.cols || []).forEach(c => { const i = OW.colliders.indexOf(c); if (i >= 0) OW.colliders.splice(i, 1); }); (OW.edInter || []).forEach(o => { const i = OW.inter.indexOf(o); if (i >= 0) OW.inter.splice(i, 1); }); }
  const g = new THREE.Group(); g.userData.ox = 0; g.userData.oz = 0; OW.edG = g; OW.edInter = []; OW.S.add(g); const M = owMats();
  ocWorld().filter(o => o.pub).forEach(o => {
    const y = owH(o.x, o.z), col = M.col(o.color || '#8a93a6');
    if (o.type === 'building') { const m = owBox(g, o.w || 12, o.h || 10, o.d || 12, o.x, y + (o.h || 10) / 2, o.z, col, true); m.rotation.y = o.rot || 0; }
    else if (o.type === 'tree') { owMesh(new THREE.CylinderGeometry(0.3, 0.4, 3, 8), M.col('#6b4a2b'), o.x, y + 1.5, o.z, g); owMesh(new THREE.SphereGeometry(2, 12, 10), M.col('#2f7d3a'), o.x, y + 4.2, o.z, g); }
    else if (o.type === 'crate') owBox(g, 1.6, 1.6, 1.6, o.x, y + 0.8, o.z, col, true);
    else if (o.type === 'npc') { OW.curOwner = { list: OW.edInter, npcs: [] }; owNpc(g, o.x, o.z, { name: o.label || 'NPC', col: o.color, lines: [{ de: o.text || 'Hallo!', en: o.text || 'Hello!' }].map(l => owName(l.de, l.en)), ry: o.rot || 0 }); OW.curOwner = null; }
    else if (o.type === 'shop') { owBox(g, 4, 3, 3, o.x, y + 1.5, o.z, col, true); owSign(g, o.label || 'SHOP', 3.6, 0.9, o.x, y + 3.4, o.z + 1.6, 0, '#1a1d24', '#ffd60a'); OW.edInter.push(owInter({ x: o.x, z: o.z + 3.2, r: 3.2, fl: 0, label: owName('Shop: ' + (o.label || 'Shop'), 'Shop: ' + (o.label || 'Shop')), act: () => ocOpenItemShop(o.shop || 'main') })); }
    else if (o.type === 'point') { owMesh(new THREE.CylinderGeometry(0.5, 0.5, 0.15, 16), new THREE.MeshBasicMaterial({ color: o.color || '#ffd60a' }), o.x, y + 0.1, o.z, g, false); OW.edInter.push(owInter({ x: o.x, z: o.z, r: 2.4, fl: 0, label: owName(o.label || 'Interaktion', o.label || 'Interact'), act: () => owInfo(o.label || 'Info', '<p>' + (o.text || '') + '</p>') })); }
  });
}
(function () { const s = owStart; owStart = function () { s.apply(this, arguments); try { ocWorldApply(); const sp = ocWorld().find(o => o.type === 'spawn' && o.pub); if (sp && !OW.save.spawned) { OW.save.spawned = 1; owTeleport(sp.x, sp.z); } } catch (e) { console.warn('OC world', e); } }; })();
ocApplyVehicles();
// ======================= OBERFLÄCHE =======================
const OCX = (d, e) => (LANG === 'de' ? d : e);
const ocEsc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ocCatN = c => { const x = OC_CATS.find(q => q[0] === c); return x ? x[1] + ' ' + OCX(x[2], x[3]) : c; };
const ocRarN = r => OCX(OC_RARN[r][0], OC_RARN[r][1]);
const ocDate = t => new Date(t).toLocaleString(langInfo().loc);
function ocDeny(p) { ocLog(OCX('Aktion ohne Recht: ', 'Action without permission: ') + p, false); return `<div class="admcard"><small>${OCX('Kein Zugriff', 'No access')}</small><b>🔒</b><em>${OCX('Dir fehlt das Recht „', 'Missing permission “') + p + OCX('“ (Rolle: ', '” (role: ') + OC.role + ')'}</em></div>`; }
// Admin-Zugang: der Owner-Code öffnet das Panel direkt als OWNER
function ocGate(v) {
  if (ocSha(OC_SALT + v) !== ((admGet('own.cfg', {}).hash) || OC_HASH) && !(OC.unlocked && false)) return false;
  const res = ocUnlock(v); if (!res.ok) { $('#admErr').textContent = res.msg; return true; }
  admOk = true; admTab = 'owner'; OC.pendRec = res.rec || null; admLog(AD('Admin-Zugang als Owner', 'Admin login as owner')); openAdmin('owner'); return true;
}
// ---- Owner-Unlock-Fenster ----
function aOwner(r) {
  if (OC.unlocked && OC.pendRec) { const k = OC.pendRec; OC.pendRec = null; r.innerHTML = `<div class="ocgate"><div class="occrown">👑</div><h2>${OCX('Du bist jetzt OWNER', 'You are now OWNER')}</h2><p>${OCX('Dein Wiederherstellungsschlüssel – nur EINMAL sichtbar. Notiere ihn:', 'Your recovery key – shown ONCE. Write it down:')}</p><p class="occode">${k}</p><button class="btn pri" id="ocRecOk" type="button">${OCX('Weiter', 'Continue')}</button></div>`; $('#ocRecOk').onclick = () => renderAdmin(); return; }
  if (OC.unlocked) { aCenter(r); return; }
  r.innerHTML = `<div class="ocgate"><div class="occrown">👑</div><h2>${OCX('Owner freischalten', 'Unlock owner')}</h2><p class="mute">${OCX('Gib den Freischaltcode ein, um das OWNER CONTROL CENTER zu öffnen.', 'Enter the unlock code to open the OWNER CONTROL CENTER.')}</p>
    <input id="ocCode" type="password" inputmode="numeric" autocomplete="off" maxlength="16" placeholder="••••"><p id="ocSt" class="admerr" aria-live="polite"></p>
    <div class="btns"><button class="btn pri" id="ocGo" type="button">${OCX('Freischalten', 'Unlock')}</button><button class="btn" id="ocForgot" type="button">${OCX('Code vergessen?', 'Forgot code?')}</button></div>
    <p class="mute small">${OCX('Status: gesperrt · Der Code wird nur als Hash gespeichert. Hinweis: Das Spiel hat keinen Server – diese Sperre gilt nur auf diesem Gerät.', 'Status: locked · The code is stored as a hash only. Note: the game has no server – this lock only applies on this device.')}</p><div id="ocRecBox"></div></div>`;
  const go = () => { const res = ocUnlock($('#ocCode').value); if (res.ok) { if (res.rec) { r.innerHTML = `<div class="ocgate"><div class="occrown">👑</div><h2>${OCX('Freigeschaltet', 'Unlocked')}</h2><p>${OCX('Dein Wiederherstellungsschlüssel – wird nur EINMAL angezeigt. Notiere ihn:', 'Your recovery key – shown ONCE only. Write it down:')}</p><p class="occode">${res.rec}</p><button class="btn pri" id="ocRecOk" type="button">${OCX('Weiter', 'Continue')}</button></div>`; $('#ocRecOk').onclick = () => renderAdmin(); } else renderAdmin(); } else { $('#ocSt').textContent = res.msg; $('#ocCode').value = ''; } };
  $('#ocGo').onclick = go; $('#ocCode').onkeydown = e => { if (e.key === 'Enter') go(); }; setTimeout(() => $('#ocCode') && $('#ocCode').focus(), 30);
  $('#ocForgot').onclick = () => {
    $('#ocRecBox').innerHTML = `<div class="admrow"><label>${OCX('Wiederherstellungsschlüssel', 'Recovery key')}<input id="rcK" autocomplete="off"></label><label>${OCX('Neuer Code (mind. 4 Ziffern)', 'New code (min. 4 digits)')}<input id="rcN" type="password" inputmode="numeric" maxlength="16"></label><button class="btn pri" id="rcGo" type="button">${OCX('Zurücksetzen', 'Reset')}</button></div>`;
    $('#rcGo').onclick = () => { const c = admGet('own.cfg', {}), k = $('#rcK').value.trim().toUpperCase(), n = $('#rcN').value.trim(); if (!c.rec || ocSha(OC_SALT + 'rec:' + k) !== c.rec) { ocLog(OCX('Wiederherstellung fehlgeschlagen', 'Recovery failed'), false); $('#ocSt').textContent = OCX('Schlüssel falsch', 'Wrong key'); return; } if (!/^\d{4,16}$/.test(n)) { $('#ocSt').textContent = OCX('Code: 4–16 Ziffern', 'Code: 4–16 digits'); return; } c.hash = ocSha(OC_SALT + n); admSet('own.cfg', c); admSet('own.lock', { n: 0, until: 0 }); ocLog(OCX('Owner-Code per Schlüssel zurückgesetzt', 'Owner code reset via key')); $('#ocSt').textContent = OCX('Neuer Code gesetzt. Jetzt freischalten.', 'New code set. Unlock now.'); };
  };
}
// ---- Control Center / Admin 2.0 (gemeinsame Abschnitte) ----
const OC_EXT = {};
const OC_SECS = [
  ['prof', '👑', 'Owner-Profil', 'Owner profile', null, true], ['perm', '🛡', 'Berechtigungen', 'Permissions', 'perms', true], ['econ', '💶', 'Wirtschaft', 'Economy', 'money', false], ['items', '📦', 'Item-Creator', 'Item creator', 'items', false],
  ['shopm', '🛒', 'Shopverwaltung', 'Shop admin', 'shop', false], ['veh', '🏎', 'Fahrzeug-Editor', 'Vehicle editor', 'vehicles', false], ['prop', '🏢', 'Immobilien', 'Property', 'property', false], ['world', '🌍', 'Welt-Editor', 'World editor', 'world', false],
  ['npc', '🧑‍🤝‍🧑', 'NPCs', 'NPCs', 'npc', false], ['events', '🎉', 'Events', 'Events', 'events', false], ['spons', '🏷', 'Sponsoren', 'Sponsors', 'sponsors', false], ['inv', '🎒', 'Inventar', 'Inventory', 'inventory', false],
  ['ply', '👥', 'Spieler', 'Players', 'players', false], ['sys', '⚙️', 'Server & System', 'Server & system', 'settings', true], ['bak', '💾', 'Backup', 'Backup', 'backup', true], ['alog', '📜', 'Admin-Log', 'Admin log', 'logs', false],
];
function aCenter(r, onlyAdmin) {
  const secs = OC_SECS.filter(s => (onlyAdmin ? !s[5] : true)), cur = secs.find(s => s[0] === OC.sec) ? OC.sec : secs[0][0]; OC.sec = cur;
  const roleSel = OC.unlocked ? `<label class="occrole">${OCX('Ansicht als', 'View as')} <select id="ocRole">${OC_ROLES.map(x => `<option value="${x[0]}"${OC.role === x[0] ? ' selected' : ''}>${x[1]}</option>`).join('')}</select></label>` : '';
  r.innerHTML = `<h2>${OC.unlocked ? '👑 OWNER CONTROL CENTER' : '🛠 Admin 2.0'}</h2>${roleSel}<div class="occnav">${secs.map(s => `<button class="pill${cur === s[0] ? ' on' : ''}" data-s="${s[0]}" type="button">${s[1]} ${OCX(s[2], s[3])}</button>`).join('')}${OC.unlocked ? `<button class="pill" id="ocOut" type="button">🔒 ${OCX('Sperren', 'Lock')}</button>` : ''}</div><div id="ocSec" class="ocsec"></div>`;
  r.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { OC.sec = b.dataset.s; aCenter(r, onlyAdmin); });
  if ($('#ocRole')) $('#ocRole').onchange = e => { OC.role = e.target.value; ocLog(OCX('Rollenansicht: ', 'Role view: ') + OC.role); aCenter(r, onlyAdmin); };
  if ($('#ocOut')) $('#ocOut').onclick = () => { ocLock(); ocLog(OCX('Owner gesperrt', 'Owner locked')); renderAdmin(); };
  const S = secs.find(s => s[0] === cur), box = $('#ocSec'); if (S[4] && !ocCan(S[4])) { box.innerHTML = ocDeny(S[4]); return; } if (S[5] && !OC.unlocked) { box.innerHTML = ocDeny('owner'); return; }
  ({ prof: sProf, perm: sPerm, econ: sEcon, items: sItems, shopm: sShopM, veh: sVeh, prop: sProp, world: sWorld, npc: sNpc, events: sEvents, spons: sSpons, inv: sInv, ply: sPly, sys: sSys, bak: sBak, alog: sALog, pre: sPre })[cur] ? ({ prof: sProf, perm: sPerm, econ: sEcon, items: sItems, shopm: sShopM, veh: sVeh, prop: sProp, world: sWorld, npc: sNpc, events: sEvents, spons: sSpons, inv: sInv, ply: sPly, sys: sSys, bak: sBak, alog: sALog, pre: sPre })[cur](box) : OC_EXT[cur](box);
}
const aAdm2 = r => aCenter(r, true);
const ocField = (id, label, val, type) => `<label>${label}<input id="${id}" ${type ? 'type="' + type + '" ' : ''}value="${ocEsc(val)}" autocomplete="off"></label>`;
const ocSel = (id, label, opts, val) => `<label>${label}<select id="${id}">${opts.map(o => `<option value="${o[0]}"${String(o[0]) === String(val) ? ' selected' : ''}>${o[1]}</option>`).join('')}</select></label>`;
function ocTable(cols, rows) { return `<div class="tblwrap"><table class="tbl"><thead><tr>${cols.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.join('') || `<tr><td colspan="${cols.length}" class="mute">–</td></tr>`}</tbody></table></div>`; }
function sProf(b) {
  const c = admGet('own.cfg', {}), cm = admGet('own.creator', false), d = eco();
  b.innerHTML = `<div class="admgrid">${card(OCX('Rolle', 'Role'), 'OWNER / CREATOR', OCX('alle Rechte', 'all permissions'))}${card(OCX('Kontostand', 'Balance'), ocFmt(d.bal))}${card(OCX('Geldlimit', 'Money cap'), ocFmt(MONEY_MAX))}${card(OCX('Items', 'Items'), ocItems().length + ocVehItems().length)}${card('Log', admGet('adm.log', []).length)}</div>
  <label class="chk"><input type="checkbox" id="ocCr"${cm ? ' checked' : ''}> ${OCX('Creator-Modus (Unbegrenztes Spielgeld, alle Strecken/Items offen)', 'Creator mode (unlimited coins, everything unlocked)')}</label>
  <h3>${OCX('Freischaltcode ändern', 'Change unlock code')}</h3><div class="admrow">${ocField('ncO', OCX('Aktueller Code', 'Current code'), '', 'password')}${ocField('ncN', OCX('Neuer Code (4–16 Ziffern)', 'New code (4–16 digits)'), '', 'password')}<button class="btn pri" id="ncGo" type="button">${OCX('Ändern', 'Change')}</button></div>
  <div class="admrow"><button class="btn" id="ncRec" type="button">${OCX('Neuen Wiederherstellungsschlüssel erzeugen', 'Generate new recovery key')}</button></div><p id="ncMsg" class="mute"></p>`;
  $('#ocCr').onchange = e => { admSet('own.creator', e.target.checked); admSet('adm.inf', e.target.checked); if (e.target.checked) { const d2 = eco(); d2.bal = MONEY_MAX; ecoSave(); } ocLog('Creator-Modus ' + (e.target.checked ? 'an' : 'aus')); if (typeof refreshBal === 'function') refreshBal(); renderAdmin(); };
  $('#ncGo').onclick = () => { const cf = admGet('own.cfg', {}), o = $('#ncO').value, n = $('#ncN').value; if (ocSha(OC_SALT + o) !== (cf.hash || OC_HASH)) { ocLog('Codeänderung', false); $('#ncMsg').textContent = OCX('Aktueller Code falsch', 'Current code wrong'); return; } if (!/^\d{4,16}$/.test(n)) { $('#ncMsg').textContent = OCX('Neuer Code: 4–16 Ziffern', 'New code: 4–16 digits'); return; } cf.hash = ocSha(OC_SALT + n); admSet('own.cfg', cf); admSet('own.sess', ocSig()); ocLog('Owner-Code geändert'); $('#ncMsg').textContent = OCX('Gespeichert.', 'Saved.'); };
  $('#ncRec').onclick = () => admConfirm(OCX('Neuen Schlüssel erzeugen? Der alte wird ungültig.', 'Generate a new key? The old one becomes invalid.'), () => { const cf = admGet('own.cfg', {}), rec = ocSha(String(Math.random()) + Date.now()).slice(0, 16).toUpperCase(); cf.rec = ocSha(OC_SALT + 'rec:' + rec); cf.hash = cf.hash || OC_HASH; admSet('own.cfg', cf); ocLog('Neuer Wiederherstellungsschlüssel'); $('#ncMsg').innerHTML = OCX('Neuer Schlüssel (nur jetzt sichtbar): ', 'New key (visible now only): ') + '<b class="occode">' + rec + '</b>'; });
}
function sPerm(b) {
  const m = ocRoleMap(), acc = admGet('own.acc', []);
  b.innerHTML = `<h3>${OCX('Rollen & Rechte', 'Roles & permissions')}</h3><div class="tblwrap"><table class="tbl"><thead><tr><th></th>${OC_ROLES.map(r => `<th>${r[1]}</th>`).join('')}</tr></thead><tbody>${OC_PERMS.map(p => `<tr><td>${OCX(p[1], p[2])}</td>${OC_ROLES.map(r => `<td><input type="checkbox" data-r="${r[0]}" data-p="${p[0]}"${m[r[0]].includes(p[0]) ? ' checked' : ''}${r[0] === 'owner' ? ' disabled' : ''}></td>`).join('')}</tr>`).join('')}</tbody></table></div>
  <div class="admrow"><button class="btn" id="pRes" type="button">${OCX('Standard wiederherstellen', 'Restore defaults')}</button></div>
  <h3>${OCX('Admin-Konten', 'Admin accounts')}</h3>${ocTable([OCX('Name', 'Name'), OCX('Rolle', 'Role'), ''], acc.map((a, i) => `<tr><td>${ocEsc(a.name)}</td><td>${OC_ROLES.find(r => r[0] === a.role)[1]}</td><td><button class="btn danger" data-rm="${i}" type="button">${OCX('Entziehen', 'Revoke')}</button></td></tr>`))}
  <div class="admrow">${ocField('aN', OCX('Name', 'Name'), '')}${ocSel('aR', OCX('Rolle', 'Role'), OC_ROLES.filter(r => r[0] !== 'owner').map(r => [r[0], r[1]]), 'administrator')}<button class="btn pri" id="aAdd" type="button">${OCX('Admin ernennen', 'Appoint admin')}</button></div>`;
  b.querySelectorAll('[data-p]').forEach(i => i.onchange = () => { const o = admGet('own.roles', null) || {}, r = i.dataset.r, cur = (o[r] || OC_DEF[r]).slice(), p = i.dataset.p; if (i.checked) { if (!cur.includes(p)) cur.push(p); } else { const x = cur.indexOf(p); if (x >= 0) cur.splice(x, 1); } o[r] = cur; admSet('own.roles', o); ocLog('Recht ' + r + '/' + p + ' = ' + i.checked); });
  $('#pRes').onclick = () => admConfirm(OCX('Alle Rollenrechte zurücksetzen?', 'Reset all role permissions?'), () => { admSet('own.roles', null); ocLog('Rechte zurückgesetzt'); sPerm(b); });
  $('#aAdd').onclick = () => { const n = $('#aN').value.trim(); if (!n) return admToast(OCX('Name fehlt', 'Name missing')); const a = admGet('own.acc', []); a.push({ name: n, role: $('#aR').value, t: Date.now() }); admSet('own.acc', a); ocLog('Admin ernannt: ' + n + ' (' + $('#aR').value + ')'); sPerm(b); };
  b.querySelectorAll('[data-rm]').forEach(x => x.onclick = () => admConfirm(OCX('Adminrechte entziehen?', 'Revoke admin rights?'), () => { const a = admGet('own.acc', []); const g = a.splice(+x.dataset.rm, 1)[0]; admSet('own.acc', a); ocLog('Admin entzogen: ' + (g && g.name)); sPerm(b); }));
}
function sEcon(b) {
  const d = eco(), l = admGet('own.ledger', []), e = admGet('own.econ', { mul: 1 }), inc = l.filter(x => x.a > 0).reduce((s, x) => s + x.a, 0), out = l.filter(x => x.a < 0).reduce((s, x) => s + x.a, 0), sus = l.filter(x => x.sus);
  b.innerHTML = `<div class="admgrid">${card(OCX('Bargeld', 'Cash'), ocFmt(d.bal))}${card(OCX('Bankkonto', 'Bank'), ocFmt(d.bank))}${card(OCX('Teamvermögen', 'Team wealth'), ocFmt(d.team))}${card(OCX('Gesamt (privat)', 'Total (private)'), ocFmt(d.bal + d.bank))}${card(OCX('Einnahmen', 'Income'), ocFmt(inc), OCX('im Hauptbuch', 'in ledger'))}${card(OCX('Ausgaben', 'Expenses'), ocFmt(out))}${card(OCX('Verdächtig', 'Suspicious'), sus.length)}</div>
  <div class="admrow">${ocField('eA', OCX('Betrag', 'Amount'), '1.000.000')}<button class="btn pri" id="eAdd" type="button">＋ ${OCX('Bargeld', 'Cash')}</button><button class="btn" id="eSub" type="button">－ ${OCX('Bargeld', 'Cash')}</button><button class="btn" id="eDep" type="button">→ ${OCX('Auf Bank', 'To bank')}</button><button class="btn" id="eWd" type="button">← ${OCX('Von Bank', 'From bank')}</button><button class="btn" id="eTm" type="button">→ ${OCX('Teamkonto', 'Team acct')}</button><button class="btn" id="eMax" type="button">${OCX('Max setzen', 'Set max')}</button></div>
  <div class="admrow">${ocField('eM', OCX('Globaler Shoppreis-Faktor', 'Global shop price factor'), e.mul)}<button class="btn pri" id="eMs" type="button">${OCX('Speichern', 'Save')}</button></div>
  <h3>${OCX('Verdächtige Transaktionen', 'Suspicious transactions')}</h3>${ocTable([OCX('Zeit', 'Time'), OCX('Art', 'Kind'), OCX('Betrag', 'Amount'), OCX('Grund', 'Reason')], sus.slice(0, 12).map(x => `<tr><td>${ocDate(x.t)}</td><td>${ocEsc(x.x || x.k)}</td><td>${ocFmt(x.a)}</td><td>${x.sus === 'big' ? OCX('sehr hoher Betrag', 'very large amount') : OCX('viele Buchungen in kurzer Zeit', 'many bookings quickly')}</td></tr>`))}
  <h3>${OCX('Hauptbuch (letzte 15)', 'Ledger (last 15)')}</h3>${ocTable([OCX('Zeit', 'Time'), OCX('Art', 'Kind'), OCX('Betrag', 'Amount'), OCX('Vorher', 'Before'), OCX('Nachher', 'After')], l.slice(0, 15).map(x => `<tr><td>${ocDate(x.t)}</td><td>${ocEsc(x.x || x.k)}</td><td>${x.a >= 0 ? '+' : ''}${ocFmt(x.a)}</td><td>${ocFmt(x.p)}</td><td>${ocFmt(x.b)}</td></tr>`))}`;
  const amt = () => { const a = Math.abs(admAmt($('#eA').value, NaN)); if (!Number.isFinite(a) || a > MONEY_MAX) { admToast(OCX('Ungültiger Betrag', 'Invalid amount')); return null; } return a; };
  const mv = (from, to, label) => { const a = amt(); if (a == null) return; const dd = eco(); if (dd[from] < a) return admToast(OCX('Zu wenig Guthaben', 'Not enough funds')); if (dd[to] + a > MONEY_MAX) return admToast(OCX('Limit überschritten', 'Cap exceeded')); dd[from] -= a; dd[to] += a; ecoSave(); ocLog(label + ' ' + a); ocLedger(0, 'transfer', label + ' ' + ocFmt(a), dd.bal, dd.bal, 'admin'); if (typeof refreshBal === 'function') refreshBal(); renderAdmin(); };
  $('#eAdd').onclick = () => { const a = amt(); if (a != null) admMoney(d.bal + a, OCX('Geld vergeben', 'Money granted')); };
  $('#eSub').onclick = () => { const a = amt(); if (a != null) admConfirm(OCX('Wirklich abziehen?', 'Really subtract?'), () => admMoney(d.bal - a, OCX('Geld abgezogen', 'Money removed'))); };
  $('#eDep').onclick = () => mv('bal', 'bank', 'Einzahlung'); $('#eWd').onclick = () => mv('bank', 'bal', 'Abhebung'); $('#eTm').onclick = () => mv('bal', 'team', 'Teamkonto');
  $('#eMax').onclick = () => admConfirm(OCX('Kontostand auf das Maximum setzen?', 'Set balance to the maximum?'), () => admMoney(MONEY_MAX, OCX('Maximum gesetzt', 'Max set')));
  $('#eMs').onclick = () => { const v = clamp(admNum($('#eM').value, 1), 0.1, 100); admSet('own.econ', { mul: v }); ocLog('Preisfaktor ' + v); admToast(OCX('Gespeichert', 'Saved')); };
}
function ocItemForm(it) {
  const n = !it.id;
  return `<div class="admrow">${ocField('iN', 'Name', it.name || '')}${ocField('iIc', 'Icon', it.icon || '📦')}${ocSel('iC', OCX('Kategorie', 'Category'), OC_CATS.map(c => [c[0], c[1] + ' ' + OCX(c[2], c[3])]), it.cat || 'clothes')}${ocSel('iR', OCX('Seltenheit', 'Rarity'), OC_RAR.map(r => [r, ocRarN(r)]), it.rar || 'common')}</div>
  <div class="admrow">${ocField('iP', OCX('Preis', 'Price'), it.price != null ? it.price : 10000)}${ocField('iS', OCX('Verkaufspreis', 'Sell price'), it.sell != null ? it.sell : 4000)}${ocField('iL', OCX('Inventarlimit', 'Inventory limit'), it.limit || 5)}${ocSel('iM', OCX('3D-Modell', '3D model'), OC_MODELS.map(m => [m, m]), it.model || 'box')}<label>${OCX('Farbe', 'Color')}<input id="iCo" type="color" value="${it.color || '#e8002d'}"></label>${ocSel('iSh', OCX('Shop', 'Shop'), OC_SHOPS.map(s => [s, s]), it.shop || 'main')}</div>
  <div class="admrow">${ocField('iD', OCX('Beschreibung', 'Description'), it.desc || '')}<label class="chk"><input type="checkbox" id="iAv"${it.avail !== false ? ' checked' : ''}> ${OCX('Verfügbar im Shop', 'Available in shop')}</label><label class="chk"><input type="checkbox" id="iEn"${it.en !== false ? ' checked' : ''}> ${OCX('Aktiv', 'Active')}</label></div>`;
}
const ocReadItem = base => ({ id: base.id || ocUid('x'), name: $('#iN').value.trim() || 'Item', icon: $('#iIc').value || '📦', cat: $('#iC').value, rar: $('#iR').value, price: Math.max(0, ocInt(admAmt($('#iP').value, 0))), sell: Math.max(0, ocInt(admAmt($('#iS').value, 0))), limit: clamp(Math.round(admNum($('#iL').value, 5)), 1, 9999), model: $('#iM').value, color: $('#iCo').value, shop: $('#iSh').value, desc: $('#iD').value, avail: $('#iAv').checked, en: $('#iEn').checked });
const OC_SEL = new Set(); let ocQ = '', ocCF = '', ocSort = 'name';
function sItems(b) {
  let l = ocItems().slice(); const q = ocQ.toLowerCase(); if (q) l = l.filter(i => (i.name + i.desc + i.id).toLowerCase().includes(q)); if (ocCF) l = l.filter(i => i.cat === ocCF);
  l.sort((a, c) => ocSort === 'price' ? c.price - a.price : ocSort === 'rar' ? OC_RAR.indexOf(c.rar) - OC_RAR.indexOf(a.rar) : a.name.localeCompare(c.name));
  b.innerHTML = `<div class="admrow">${ocField('qI', OCX('Suche', 'Search'), ocQ)}${ocSel('cF', OCX('Kategorie', 'Category'), [['', OCX('Alle', 'All')]].concat(OC_CATS.map(c => [c[0], c[1] + ' ' + OCX(c[2], c[3])])), ocCF)}${ocSel('sO', OCX('Sortierung', 'Sort'), [['name', 'Name'], ['price', OCX('Preis', 'Price')], ['rar', OCX('Seltenheit', 'Rarity')]], ocSort)}<button class="btn pri" id="iNew" type="button">＋ ${OCX('Neues Item', 'New item')}</button></div>
  <p class="mute">${l.length} ${OCX('Items', 'items')} · ${OC_SEL.size} ${OCX('ausgewählt', 'selected')}</p>
  <div class="admrow"><button class="btn" id="bOn" type="button">${OCX('Auswahl aktivieren', 'Enable selected')}</button><button class="btn" id="bOff" type="button">${OCX('Auswahl deaktivieren', 'Disable selected')}</button><button class="btn" id="bPr" type="button">${OCX('Preise ×', 'Prices ×')}</button><input id="bPf" value="1.5" style="width:70px"><button class="btn danger" id="bDel" type="button">${OCX('Auswahl löschen', 'Delete selected')}</button></div>
  ${ocTable(['', '', 'ID', 'Name', OCX('Kategorie', 'Category'), OCX('Seltenheit', 'Rarity'), OCX('Preis', 'Price'), OCX('Aktiv', 'On'), ''], l.slice(0, 80).map(i => `<tr><td><input type="checkbox" data-sel="${i.id}"${OC_SEL.has(i.id) ? ' checked' : ''}></td><td>${ocImg(i, 34)}</td><td>${i.id}</td><td>${ocEsc(i.name)}</td><td>${ocCatN(i.cat)}</td><td style="color:${OC_RARC[i.rar]}">${ocRarN(i.rar)}</td><td>${ocFmt(i.price)}</td><td>${i.en === false ? '✖' : '✔'}</td><td><button class="btn" data-ed="${i.id}" type="button">✎</button><button class="btn" data-du="${i.id}" type="button">⧉</button><button class="btn danger" data-de="${i.id}" type="button">🗑</button><button class="btn" data-gv="${i.id}" type="button">🎁</button></td></tr>`))}${l.length > 80 ? `<p class="mute">${OCX('Erste 80 – Suche verwenden.', 'First 80 – use search.')}</p>` : ''}`;
  $('#qI').oninput = e => { ocQ = e.target.value; clearTimeout(sItems.t); sItems.t = setTimeout(() => { sItems(b); const q2 = $('#qI'); q2.focus(); q2.setSelectionRange(99, 99); }, 250); };
  $('#cF').onchange = e => { ocCF = e.target.value; sItems(b); }; $('#sO').onchange = e => { ocSort = e.target.value; sItems(b); };
  b.querySelectorAll('[data-sel]').forEach(c => c.onchange = () => { c.checked ? OC_SEL.add(c.dataset.sel) : OC_SEL.delete(c.dataset.sel); });
  const mass = fn => { const all = ocItems(); all.forEach(i => { if (OC_SEL.has(i.id)) fn(i); }); ocSaveItems(all); };
  $('#bOn').onclick = () => { mass(i => { i.en = true; }); ocLog('Massenbearbeitung aktiv ' + OC_SEL.size); sItems(b); }; $('#bOff').onclick = () => { mass(i => { i.en = false; }); ocLog('Massenbearbeitung inaktiv ' + OC_SEL.size); sItems(b); };
  $('#bPr').onclick = () => { const f = clamp(admNum($('#bPf').value, 1), 0.01, 1000); mass(i => { i.price = ocInt(i.price * f); i.sell = ocInt(i.sell * f); }); ocLog('Massenpreis ×' + f); sItems(b); };
  $('#bDel').onclick = () => { if (!OC_SEL.size) return; admConfirm(OCX('Ausgewählte Items löschen?', 'Delete selected items?'), () => { ocSaveItems(ocItems().filter(i => !OC_SEL.has(i.id))); ocLog('Items gelöscht ' + OC_SEL.size); OC_SEL.clear(); sItems(b); }); };
  const edit = it => { b.innerHTML = `<h3>${it.id ? OCX('Item bearbeiten', 'Edit item') : OCX('Neues Item', 'New item')}</h3><div class="ocprev">${it.id ? ocImg(it, 120) : ''}</div>${ocItemForm(it)}<div class="btns"><button class="btn pri" id="iSv" type="button">${OCX('Speichern', 'Save')}</button><button class="btn" id="iBk" type="button">${tr('btn_back')}</button></div>`; $('#iBk').onclick = () => sItems(b); $('#iSv').onclick = () => { const o = ocReadItem(it), a = ocItems(), i = a.findIndex(x => x.id === o.id); if (i >= 0) a[i] = o; else a.push(o); ocSaveItems(a); ocLog((i >= 0 ? 'Item bearbeitet: ' : 'Item erstellt: ') + o.name); sItems(b); }; };
  $('#iNew').onclick = () => edit({});
  b.querySelectorAll('[data-ed]').forEach(x => x.onclick = () => edit(ocItems().find(i => i.id === x.dataset.ed)));
  b.querySelectorAll('[data-du]').forEach(x => x.onclick = () => { const a = ocItems(), s = a.find(i => i.id === x.dataset.du); if (s) { a.push(Object.assign({}, s, { id: ocUid('x'), name: s.name + ' (Kopie)', seed: false })); ocSaveItems(a); ocLog('Item dupliziert: ' + s.name); sItems(b); } });
  b.querySelectorAll('[data-de]').forEach(x => x.onclick = () => admConfirm(OCX('Item löschen?', 'Delete item?'), () => { ocSaveItems(ocItems().filter(i => i.id !== x.dataset.de)); ocLog('Item gelöscht ' + x.dataset.de); sItems(b); }));
  b.querySelectorAll('[data-gv]').forEach(x => x.onclick = () => { const inv = ocInv(), it = ocItems().find(i => i.id === x.dataset.gv); inv[it.id] = (inv[it.id] || 0) + 1; admSet('own.inv', inv); ocLog('Item vergeben: ' + it.name); admToast(OCX('Item im Inventar', 'Item added')); });
}
function sShopM(b) {
  const l = ocAll(), e = admGet('own.econ', { mul: 1 });
  b.innerHTML = `<div class="admgrid">${OC_SHOPS.map(s => card('Shop: ' + s, l.filter(i => i.shop === s && i.en !== false).length, OCX('Items aktiv', 'items active'))).join('')}${card(OCX('Preisfaktor', 'Price factor'), '×' + e.mul)}</div>
  <div class="admrow"><button class="btn pri" id="shOpen" type="button">🛒 ${OCX('Item-Shop öffnen', 'Open item shop')}</button><button class="btn" id="shAll" type="button">${OCX('Alle Items verfügbar', 'Make all available')}</button></div>
  <p class="mute">${OCX('Zuordnung der Items zu Shops, Preise und Verfügbarkeit änderst du im Item-Creator; den globalen Preisfaktor unter Wirtschaft.', 'Assign items to shops, set prices and availability in the Item creator; the global price factor is under Economy.')}</p>`;
  $('#shOpen').onclick = () => { admClose(); ocOpenItemShop('all'); }; $('#shAll').onclick = () => { const a = ocItems(); a.forEach(i => { i.avail = true; i.en = true; }); ocSaveItems(a); ocLog('Alle Items verfügbar'); sShopM(b); };
}
function sVeh(b) {
  const v = admGet('own.veh', []);
  b.innerHTML = `${ocTable([OCX('Name', 'Name'), 'Basis', 'Top', OCX('Preis', 'Price'), OCX('Seltenheit', 'Rarity'), 'Shop', ''], v.map((x, i) => `<tr><td>${x.ic || ''} ${ocEsc(x.name)}</td><td>${x.base}</td><td>${Math.round(x.top * 3.6)} km/h</td><td>${ocFmt(x.price)}</td><td>${ocRarN(x.rar || 'rare')}</td><td>${x.shop === false ? '✖' : '✔'}</td><td><button class="btn" data-vg="${i}" type="button">${OCX('Mir geben', 'Give me')}</button><button class="btn" data-vt="${i}" type="button">${OCX('Entziehen', 'Remove')}</button><button class="btn" data-ve="${i}" type="button">✎</button><button class="btn danger" data-vd="${i}" type="button">🗑</button></td></tr>`))}
  <h3>${OCX('Fahrzeug erstellen / bearbeiten', 'Create / edit vehicle')}</h3><div class="admrow">${ocField('vN', 'Name', '')}${ocSel('vB', OCX('Modell (Basis)', 'Model (base)'), [['sport', 'Sport'], ['suv', 'SUV'], ['classic', 'Classic'], ['hyper', 'Hyper'], ['f1', 'F1']], 'sport')}<label>${OCX('Farbe', 'Color')}<input id="vC" type="color" value="#1f6feb"></label>${ocField('vIc', 'Icon', '🚗')}${ocSel('vR', OCX('Seltenheit', 'Rarity'), OC_RAR.map(r => [r, ocRarN(r)]), 'rare')}</div>
  <div class="admrow">${ocField('vT', 'Top (km/h)', 220)}${ocField('vA', OCX('Beschleunigung', 'Accel'), 22)}${ocField('vBr', OCX('Bremsen', 'Brakes'), 34)}${ocField('vGr', 'Grip', 8.5)}${ocField('vSt', OCX('Lenkung', 'Steer'), 1.7)}${ocField('vP', OCX('Preis', 'Price'), 250000)}<label class="chk"><input type="checkbox" id="vSh" checked> ${OCX('Im Shop', 'In shop')}</label><button class="btn pri" id="vAdd" type="button">${OCX('Speichern', 'Save')}</button></div><p class="mute">${OCX('Fahrzeuge erscheinen sofort in der Open World (Fahrzeugmenü) und im Item-Shop.', 'Vehicles appear immediately in the Open World (vehicle menu) and the item shop.')}</p>`;
  let editKey = null;
  $('#vAdd').onclick = () => { const n = $('#vN').value.trim(); if (!n) return admToast(OCX('Name fehlt', 'Name missing')); const a = admGet('own.veh', []), key = editKey || ('cv_' + ocUid('').slice(-6)), o = { key, name: n, base: $('#vB').value, color: $('#vC').value, ic: $('#vIc').value, rar: $('#vR').value, top: clamp(admNum($('#vT').value, 200), 60, 450) / 3.6, acc: clamp(admNum($('#vA').value, 22), 5, 80), brk: clamp(admNum($('#vBr').value, 34), 10, 120), grip: clamp(admNum($('#vGr').value, 8.5), 3, 20), steer: clamp(admNum($('#vSt').value, 1.7), 0.8, 3), price: Math.max(0, ocInt(admAmt($('#vP').value, 0))), shop: $('#vSh').checked }, i = a.findIndex(x => x.key === key); if (i >= 0) a[i] = o; else a.push(o); admSet('own.veh', a); ocApplyVehicles(); ocLog('Fahrzeug gespeichert: ' + n); sVeh(b); };
  b.querySelectorAll('[data-vg]').forEach(x => x.onclick = () => { const k = admGet('own.veh', [])[+x.dataset.vg].key; ocLog('Fahrzeug vergeben: ' + k, ocGiveVeh(k)); admToast(OCX('Fahrzeug vergeben', 'Vehicle granted')); });
  b.querySelectorAll('[data-vt]').forEach(x => x.onclick = () => admConfirm(OCX('Fahrzeug dem Spieler entziehen?', 'Remove vehicle from player?'), () => { const k = admGet('own.veh', [])[+x.dataset.vt].key; ocLog('Fahrzeug entzogen: ' + k, ocTakeVeh(k)); admToast(OCX('Entzogen', 'Removed')); }));
  b.querySelectorAll('[data-vd]').forEach(x => x.onclick = () => admConfirm(OCX('Fahrzeug löschen?', 'Delete vehicle?'), () => { const a = admGet('own.veh', []), g = a.splice(+x.dataset.vd, 1)[0]; admSet('own.veh', a); if (g) { ocTakeVeh(g.key); if (typeof OW !== 'undefined') { delete OW.VEH[g.key]; OW.VKEYS = OW.VKEYS.filter(k => k !== g.key); } } ocLog('Fahrzeug gelöscht'); sVeh(b); }));
  b.querySelectorAll('[data-ve]').forEach(x => x.onclick = () => { const g = admGet('own.veh', [])[+x.dataset.ve]; editKey = g.key; $('#vN').value = g.name; $('#vB').value = g.base; $('#vC').value = g.color; $('#vIc').value = g.ic || ''; $('#vR').value = g.rar || 'rare'; $('#vT').value = Math.round(g.top * 3.6); $('#vA').value = g.acc; $('#vBr').value = g.brk; $('#vGr').value = g.grip; $('#vSt').value = g.steer; $('#vP').value = g.price; $('#vSh').checked = g.shop !== false; });
}
function sProp(b) {
  const l = ocItems().filter(i => i.cat === 'property' || i.cat === 'garage'), inv = ocInv();
  b.innerHTML = ocTable(['', 'Name', OCX('Typ', 'Type'), OCX('Preis', 'Price'), OCX('Im Besitz', 'Owned'), ''], l.map(i => `<tr><td>${ocImg(i, 34)}</td><td>${ocEsc(i.name)}</td><td>${ocCatN(i.cat)}</td><td>${ocFmt(i.price)}</td><td>${inv[i.id] || 0}</td><td><button class="btn" data-g="${i.id}" type="button">${OCX('Vergeben', 'Grant')}</button><button class="btn" data-t="${i.id}" type="button">${OCX('Entziehen', 'Revoke')}</button></td></tr>`)) + `<p class="mute">${OCX('Neue Immobilien legst du im Item-Creator mit Kategorie „Immobilien“ oder „Garagen“ an.', 'Create new property in the Item creator with category “Property” or “Garages”.')}</p>`;
  b.querySelectorAll('[data-g]').forEach(x => x.onclick = () => { const v = ocInv(); v[x.dataset.g] = (v[x.dataset.g] || 0) + 1; admSet('own.inv', v); ocLog('Immobilie vergeben ' + x.dataset.g); sProp(b); });
  b.querySelectorAll('[data-t]').forEach(x => x.onclick = () => { const v = ocInv(); if (v[x.dataset.t]) { v[x.dataset.t]--; if (!v[x.dataset.t]) delete v[x.dataset.t]; } admSet('own.inv', v); ocLog('Immobilie entzogen ' + x.dataset.t); sProp(b); });
}
function ocWorldPos() { if (typeof OW !== 'undefined' && OW.on && OW.pl) return [Math.round(OW.pl.x), Math.round(OW.pl.z)]; const s = (() => { try { return JSON.parse(store.get('ow', 'null')); } catch (e) { return null; } })(); return s ? [Math.round(s.x), Math.round(s.z)] : [60, 96]; }
const OC_WTYPES = ['building', 'tree', 'crate', 'npc', 'shop', 'point', 'spawn'];
function sWorld(b, only) {
  const w = ocWorld().filter(o => !only || o.type === only), p = ocWorldPos(), drafts = ocWorld().filter(o => !o.pub).length;
  b.innerHTML = `<p class="mute">${OCX('Objekte werden in der Open World an der angegebenen Position gebaut, sobald du sie veröffentlichst. Aktuelle Position: ', 'Objects are built in the Open World once published. Current position: ')}${p[0]} / ${p[1]}</p>
  <div class="admrow">${ocSel('wT', OCX('Typ', 'Type'), (only ? [only] : OC_WTYPES).map(t => [t, t]), only || 'building')}${ocField('wX', 'X', p[0])}${ocField('wZ', 'Z', p[1])}${ocField('wRo', OCX('Drehung (°)', 'Rotation (°)'), 0)}${ocField('wW', OCX('Breite', 'Width'), 12)}${ocField('wH', OCX('Höhe', 'Height'), 10)}${ocField('wD', OCX('Tiefe', 'Depth'), 12)}<label>${OCX('Farbe', 'Color')}<input id="wC" type="color" value="#8a93a6"></label></div>
  <div class="admrow">${ocField('wL', OCX('Name / Beschriftung', 'Label'), '')}${ocField('wTx', OCX('Text / Dialog', 'Text / dialogue'), '')}<button class="btn pri" id="wAdd" type="button">＋ ${OCX('Platzieren (Entwurf)', 'Place (draft)')}</button><button class="btn" id="wHere" type="button">📍 ${OCX('Meine Position', 'My position')}</button><button class="btn pri" id="wPub" type="button">🚀 ${OCX('Veröffentlichen', 'Publish')} (${drafts})</button></div>
  ${ocTable([OCX('Typ', 'Type'), 'X', 'Z', OCX('Name', 'Label'), OCX('Status', 'State'), ''], w.map(o => `<tr><td>${o.type}</td><td>${o.x}</td><td>${o.z}</td><td>${ocEsc(o.label || '')}</td><td>${o.pub ? '✔ ' + OCX('live', 'live') : '✎ ' + OCX('Entwurf', 'draft')}</td><td><button class="btn" data-mv="${o.id}" type="button">${OCX('Hierher', 'Move here')}</button><button class="btn danger" data-wd="${o.id}" type="button">🗑</button></td></tr>`))}`;
  const num = (id, d) => admNum($('#' + id).value, d);
  $('#wHere').onclick = () => { const q = ocWorldPos(); $('#wX').value = q[0]; $('#wZ').value = q[1]; };
  $('#wAdd').onclick = () => { const a = ocWorld(); a.push({ id: ocUid('w'), type: $('#wT').value, x: Math.round(num('wX', 0)), z: Math.round(num('wZ', 0)), rot: num('wRo', 0) * Math.PI / 180, w: clamp(num('wW', 12), 1, 200), h: clamp(num('wH', 10), 1, 200), d: clamp(num('wD', 12), 1, 200), color: $('#wC').value, label: $('#wL').value, text: $('#wTx').value, pub: false }); admSet('own.world', a); ocLog('Welt-Objekt platziert: ' + $('#wT').value); sWorld(b, only); };
  $('#wPub').onclick = () => { const a = ocWorld(); a.forEach(o => { o.pub = true; }); admSet('own.world', a); ocWorldApply(); ocLog('Welt veröffentlicht (' + a.length + ')'); admToast(OCX('Veröffentlicht', 'Published')); sWorld(b, only); };
  b.querySelectorAll('[data-wd]').forEach(x => x.onclick = () => admConfirm(OCX('Objekt löschen?', 'Delete object?'), () => { admSet('own.world', ocWorld().filter(o => o.id !== x.dataset.wd)); ocWorldApply(); ocLog('Welt-Objekt gelöscht'); sWorld(b, only); }));
  b.querySelectorAll('[data-mv]').forEach(x => x.onclick = () => { const a = ocWorld(), o = a.find(q => q.id === x.dataset.mv), q = ocWorldPos(); if (o) { o.x = q[0]; o.z = q[1]; o.pub = false; } admSet('own.world', a); ocLog('Welt-Objekt verschoben'); sWorld(b, only); });
}
const sNpc = b => sWorld(b, 'npc');
function sEvents(b) {
  const l = ocEvents(), now = Date.now();
  b.innerHTML = `<p class="mute">${OCX('Events erhöhen die Rennprämien (Faktor) im gewählten Zeitraum – automatischer Start/Ende.', 'Events multiply race rewards (factor) in the chosen time window – start/end are automatic.')} ${OCX('Aktiver Faktor jetzt', 'Active factor now')}: ×${OC.evMul}</p>
  ${ocTable([OCX('Name', 'Name'), OCX('Von', 'From'), OCX('Bis', 'To'), OCX('Faktor', 'Factor'), OCX('Status', 'State'), ''], l.map((e, i) => `<tr><td>${ocEsc(e.name)}</td><td>${ocDate(e.t0)}</td><td>${ocDate(e.t1)}</td><td>×${e.mul}</td><td>${!e.on ? OCX('aus', 'off') : now < e.t0 ? OCX('geplant', 'scheduled') : now > e.t1 ? OCX('beendet', 'ended') : '🟢 ' + OCX('läuft', 'running')}</td><td><button class="btn" data-t="${i}" type="button">${e.on ? OCX('Aus', 'Off') : OCX('An', 'On')}</button><button class="btn danger" data-d="${i}" type="button">🗑</button></td></tr>`))}
  <div class="admrow">${ocField('evN', 'Name', 'Doppelte Prämien')}${ocField('evM', OCX('Faktor', 'Factor'), 2)}${ocField('evH', OCX('Dauer (Stunden)', 'Duration (hours)'), 24)}<button class="btn pri" id="evAdd" type="button">${OCX('Event starten', 'Start event')}</button></div>`;
  $('#evAdd').onclick = () => { const a = ocEvents(), h = clamp(admNum($('#evH').value, 24), 0.1, 24 * 365); a.push({ name: $('#evN').value || 'Event', mul: clamp(admNum($('#evM').value, 2), 0.1, 100), t0: Date.now(), t1: Date.now() + h * 3600000, on: true }); admSet('own.events', a); ocEvTick(); ocLog('Event gestartet: ' + $('#evN').value); sEvents(b); };
  b.querySelectorAll('[data-t]').forEach(x => x.onclick = () => { const a = ocEvents(); a[+x.dataset.t].on = !a[+x.dataset.t].on; admSet('own.events', a); ocEvTick(); sEvents(b); });
  b.querySelectorAll('[data-d]').forEach(x => x.onclick = () => { const a = ocEvents(); a.splice(+x.dataset.d, 1); admSet('own.events', a); ocEvTick(); sEvents(b); });
}
function sSpons(b) {
  const l = admGet('own.spons', []);
  b.innerHTML = `${ocTable([OCX('Sponsor', 'Sponsor'), OCX('Budget', 'Budget'), OCX('Pro Rennen', 'Per race'), OCX('Zufriedenheit', 'Mood'), ''], l.map((s, i) => `<tr><td>${ocEsc(s.name)}</td><td>${ocFmt(s.budget)}</td><td>${ocFmt(s.race)}</td><td>${s.mood}%</td><td><button class="btn" data-p="${i}" type="button">${OCX('Auszahlen', 'Pay out')}</button><button class="btn danger" data-d="${i}" type="button">🗑</button></td></tr>`))}
  <div class="admrow">${ocField('spN', OCX('Name', 'Name'), 'Apex Fuels')}${ocField('spB', OCX('Budget', 'Budget'), 5000000)}${ocField('spR', OCX('Pro Rennen', 'Per race'), 100000)}<button class="btn pri" id="spAdd" type="button">${OCX('Sponsor anlegen', 'Add sponsor')}</button></div><p class="mute">${OCX('„Auszahlen“ bucht eine Rate aus dem Sponsorbudget auf dein Konto; „Pro Rennen“ wird nach jedem Rennen automatisch gutgeschrieben, solange Budget da ist.', '“Pay out” books one instalment from the sponsor budget; “Per race” is credited automatically after each race while budget lasts.')}</p>`;
  $('#spAdd').onclick = () => { const a = admGet('own.spons', []); a.push({ name: $('#spN').value || 'Sponsor', budget: Math.max(0, ocInt(admAmt($('#spB').value, 0))), race: Math.max(0, ocInt(admAmt($('#spR').value, 0))), mood: 80 }); admSet('own.spons', a); ocLog('Sponsor angelegt'); sSpons(b); };
  b.querySelectorAll('[data-p]').forEach(x => x.onclick = () => { const a = admGet('own.spons', []), s = a[+x.dataset.p], p = Math.min(s.race, s.budget); if (p <= 0) return admToast(OCX('Budget leer', 'Budget empty')); s.budget -= p; admSet('own.spons', a); ecoAdd(p, 'eco_spons', s.name); ocLog('Sponsor-Auszahlung ' + s.name); sSpons(b); });
  b.querySelectorAll('[data-d]').forEach(x => x.onclick = () => { const a = admGet('own.spons', []); a.splice(+x.dataset.d, 1); admSet('own.spons', a); sSpons(b); });
}
(function () { const base = ecoRaceReward; ecoRaceReward = function (o) { const rows = base(o); try { const a = admGet('own.spons', []); let ch = false; a.forEach(s => { const p = Math.min(s.race, s.budget); if (p > 0) { s.budget -= p; s.mood = Math.min(100, s.mood + 2); ecoAdd(p, 'eco_spons', s.name); rows.push(['eco_spons', p, s.name]); ch = true; } }); if (ch) admSet('own.spons', a); } catch (e) { /* ok */ } return rows; }; })();
function sInv(b) {
  const inv = ocInv(), all = ocAll(), rows = Object.keys(inv).map(id => { const it = all.find(i => i.id === id); return it ? `<tr><td>${ocImg(it, 30)}</td><td>${ocEsc(it.name)}</td><td>${inv[id]}</td><td><button class="btn" data-a="${id}" type="button">+1</button><button class="btn" data-r="${id}" type="button">−1</button><button class="btn danger" data-c="${id}" type="button">${OCX('Alle weg', 'Clear')}</button></td></tr>` : ''; });
  b.innerHTML = ocTable(['', 'Item', OCX('Anzahl', 'Count'), ''], rows) + `<div class="admrow">${ocSel('gI', 'Item', all.slice(0, 400).map(i => [i.id, i.name]), '')}${ocField('gN', OCX('Anzahl', 'Count'), 1)}<button class="btn pri" id="gGo" type="button">${OCX('Item vergeben', 'Grant item')}</button></div>`;
  $('#gGo').onclick = () => { const v = ocInv(), id = $('#gI').value; v[id] = (v[id] || 0) + clamp(Math.round(admNum($('#gN').value, 1)), 1, 9999); admSet('own.inv', v); const it = all.find(i => i.id === id); if (it && it.vk) ocGiveVeh(it.vk); ocLog('Item vergeben ' + id); sInv(b); };
  b.querySelectorAll('[data-a]').forEach(x => x.onclick = () => { const v = ocInv(); v[x.dataset.a]++; admSet('own.inv', v); sInv(b); });
  b.querySelectorAll('[data-r]').forEach(x => x.onclick = () => { const v = ocInv(); v[x.dataset.r]--; if (v[x.dataset.r] <= 0) delete v[x.dataset.r]; admSet('own.inv', v); sInv(b); });
  b.querySelectorAll('[data-c]').forEach(x => x.onclick = () => { const v = ocInv(); delete v[x.dataset.c]; admSet('own.inv', v); ocLog('Item entfernt ' + x.dataset.c); sInv(b); });
}
function sPly(b) {
  const d = eco(), t = TEAMS[state.teamIdx], dr = t.drivers[state.drvIdx], acc = admGet('own.acc', []);
  b.innerHTML = `<p class="mute">${OCX('Das Spiel kennt ein lokales Spielerprofil (kein Server, kein Mehrspieler). Hier verwaltest du dieses Profil.', 'The game has one local player profile (no server, no multiplayer). Manage that profile here.')}</p>${ocTable([OCX('Spieler', 'Player'), OCX('Team', 'Team'), OCX('Bargeld', 'Cash'), OCX('Bank', 'Bank'), OCX('Rennen', 'Races'), OCX('Siege', 'Wins'), OCX('Items', 'Items')], [`<tr><td>#${dr.num} ${ocEsc(dr.first + ' ' + dr.last)}</td><td>${ocEsc(t.name)}</td><td>${ocFmt(d.bal)}</td><td>${ocFmt(d.bank)}</td><td>${d.stats.races}</td><td>${d.stats.wins}</td><td>${Object.values(ocInv()).reduce((s, v) => s + v, 0)}</td></tr>`])}
  <h3>${OCX('Admin-Konten', 'Admin accounts')}</h3>${ocTable([OCX('Name', 'Name'), OCX('Rolle', 'Role')], acc.map(a => `<tr><td>${ocEsc(a.name)}</td><td>${a.role}</td></tr>`))}`;
}
function sSys(b) {
  const keys = Object.keys(localStorage).filter(k => k.indexOf('gp.') === 0), size = keys.reduce((s, k) => s + (localStorage.getItem(k) || '').length, 0);
  b.innerHTML = `<div class="admgrid">${card(OCX('Version', 'Version'), '7.0')}${card(OCX('Speicher', 'Storage'), (size / 1024).toFixed(0) + ' KB', keys.length + ' ' + OCX('Einträge', 'keys'))}${card(OCX('Geldlimit', 'Money cap'), ocFmt(MONEY_MAX))}${card(OCX('Betrieb', 'Mode'), OCX('Lokal (kein Server)', 'Local (no server)'))}${card('3D', has3D() ? 'WebGL ✔' : '✖')}${card(OCX('Sprache', 'Language'), LANG)}</div>
  <h3>${OCX('Server-Einstellungen (lokal)', 'Server settings (local)')}</h3><label class="chk"><input type="checkbox" id="sInf"${admGet('adm.inf', false) ? ' checked' : ''}> ${OCX('Unbegrenztes Spielgeld (hält das Limit)', 'Unlimited coins (holds the cap)')}</label>
  <p class="mute small">${OCX('Ehrlich: Es gibt keinen Server. Die Owner-Prüfung (Hash, Sperre, Wiederherstellungsschlüssel) läuft im Browser und schützt nur vor Gelegenheitszugriff. Für echte Sicherheit müsste ein Backend den Code prüfen und Geld buchen.', 'Honest note: there is no server. The owner check (hash, lock-out, recovery key) runs in the browser and only guards against casual access. Real security would need a backend verifying the code and booking money.')}</p>`;
  $('#sInf').onchange = e => { admSet('adm.inf', e.target.checked); ocLog('Unendlich-Geld ' + e.target.checked); };
}
const OC_BK = ['eco', 'adm.log', 'adm.drv', 'adm.team', 'adm.trk', 'own.items', 'own.inv', 'own.veh', 'own.world', 'own.events', 'own.spons', 'own.econ', 'own.ledger', 'own.roles', 'own.acc', 'ow', 'career', 'opts'];
function ocSnap() { const o = { v: 7, t: Date.now(), d: {} }; Object.keys(localStorage).filter(k => k.indexOf('gp.') === 0).forEach(k => { const n = k.slice(3); if (n !== 'own.cfg' && n !== 'own.sess' && n !== 'own.lock' && n !== 'own.iid') o.d[n] = localStorage.getItem(k); }); return o; }
function sBak(b) {
  const sn = admGet('own.snaps', []);
  b.innerHTML = `<div class="admrow"><button class="btn pri" id="bkNew" type="button">💾 ${OCX('Snapshot erstellen', 'Create snapshot')}</button><button class="btn" id="bkExp" type="button">⬇ ${OCX('Als Datei exportieren', 'Export file')}</button><label class="btn">⬆ ${OCX('Datei importieren', 'Import file')}<input id="bkImp" type="file" accept=".json" hidden></label></div>
  ${ocTable([OCX('Zeit', 'Time'), OCX('Größe', 'Size'), ''], sn.map((s, i) => `<tr><td>${ocDate(s.t)}</td><td>${(JSON.stringify(s).length / 1024).toFixed(0)} KB</td><td><button class="btn" data-r="${i}" type="button">${OCX('Wiederherstellen', 'Restore')}</button><button class="btn danger" data-d="${i}" type="button">🗑</button></td></tr>`))}<p class="mute">${OCX('Der Owner-Code und die Sitzung sind nicht im Backup enthalten.', 'The owner code and session are not part of backups.')}</p>`;
  const restore = o => { Object.keys(o.d || {}).forEach(k => localStorage.setItem('gp.' + k, o.d[k])); ocLog('Backup wiederhergestellt'); location.reload(); };
  $('#bkNew').onclick = () => { const a = admGet('own.snaps', []); a.unshift(ocSnap()); if (a.length > 3) a.length = 3; try { admSet('own.snaps', a); ocLog('Snapshot erstellt'); } catch (e) { admToast(OCX('Speicher voll', 'Storage full')); } sBak(b); };
  $('#bkExp').onclick = () => { try { const blob = new Blob([JSON.stringify(ocSnap())], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'f1-backup-' + new Date().toISOString().slice(0, 10) + '.json'; document.body.appendChild(a); a.click(); a.remove(); ocLog('Export'); } catch (e) { admToast('Export nicht möglich'); } };
  $('#bkImp').onchange = e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { try { const o = JSON.parse(r.result); if (!o || !o.d) throw 0; admConfirm(OCX('Backup einspielen? Aktueller Stand wird überschrieben.', 'Import backup? Current state will be overwritten.'), () => restore(o)); } catch (x) { admToast(OCX('Ungültige Datei', 'Invalid file')); } }; r.readAsText(f); };
  b.querySelectorAll('[data-r]').forEach(x => x.onclick = () => admConfirm(OCX('Snapshot wiederherstellen?', 'Restore snapshot?'), () => restore(admGet('own.snaps', [])[+x.dataset.r])));
  b.querySelectorAll('[data-d]').forEach(x => x.onclick = () => { const a = admGet('own.snaps', []); a.splice(+x.dataset.d, 1); admSet('own.snaps', a); sBak(b); });
}
function sALog(b) { const l = admGet('adm.log', []); b.innerHTML = ocTable([OCX('Zeit', 'Time'), OCX('Aktion (Benutzer · Ergebnis)', 'Action (user · result)'), OCX('Details', 'Details')], l.slice(0, 100).map(x => `<tr><td>${ocDate(x.t)}</td><td>${ocEsc(x.a)}</td><td>${x.delta != null ? ocFmt(x.prev) + ' → ' + ocFmt(x.next) : ''}</td></tr>`)); }
// ---- Item-Shop (Spieleransicht) ----
function ocOpenItemShop(shop) {
  const ov = el('div', 'ov ocshop'); ov.id = 'ocShop'; document.body.appendChild(ov); let cat = '', q = '', sort = 'rar';
  const draw = () => {
    const d = eco(), inv = ocInv(); let l = ocAll().filter(i => i.en !== false && i.avail !== false && (shop === 'all' || !shop || i.shop === shop || i.shop === 'main')); if (cat) l = l.filter(i => i.cat === cat); if (q) l = l.filter(i => i.name.toLowerCase().includes(q.toLowerCase()));
    l.sort((a, c) => sort === 'price' ? a.price - c.price : sort === 'name' ? a.name.localeCompare(c.name) : OC_RAR.indexOf(c.rar) - OC_RAR.indexOf(a.rar) || a.price - c.price);
    ov.innerHTML = `<div class="ocshopbox"><header><h2>🛒 ${OCX('Item-Shop', 'Item shop')}</h2><b class="ocbal">${ocFmt(d.bal)}</b><button class="btn" id="osX" type="button">✕</button></header>
      <div class="occnav"><button class="pill${cat === '' ? ' on' : ''}" data-c="" type="button">${OCX('Alle', 'All')}</button>${OC_CATS.map(c => `<button class="pill${cat === c[0] ? ' on' : ''}" data-c="${c[0]}" type="button">${c[1]} ${OCX(c[2], c[3])}</button>`).join('')}</div>
      <div class="admrow"><input id="osQ" placeholder="${OCX('Suchen…', 'Search…')}" value="${ocEsc(q)}"><select id="osS"><option value="rar"${sort === 'rar' ? ' selected' : ''}>${OCX('Seltenheit', 'Rarity')}</option><option value="price"${sort === 'price' ? ' selected' : ''}>${OCX('Preis', 'Price')}</option><option value="name"${sort === 'name' ? ' selected' : ''}>Name</option></select><span class="mute">${l.length} Items</span></div>
      <div class="ocgrid">${l.slice(0, 120).map(i => { const have = inv[i.id] || 0; return `<div class="occard" style="--rc:${OC_RARC[i.rar]}"><div class="ocimg">${ocImg(i, 96)}</div><b>${ocEsc(i.name)}</b><small style="color:${OC_RARC[i.rar]}">${ocRarN(i.rar)} · ${ocCatN(i.cat)}</small><p>${ocEsc(i.desc)}</p><div class="ocrow"><span>${ocFmt(ocPrice(i))}</span><span class="mute">${have}/${i.limit}</span></div><div class="ocrow"><button class="btn pri" data-b="${i.id}" type="button">${OCX('Kaufen', 'Buy')}</button>${have ? `<button class="btn" data-s="${i.id}" type="button">${OCX('Verkaufen', 'Sell')} ${ocFmt(i.sell)}</button>` : ''}</div></div>`; }).join('')}</div></div>`;
    $('#osX').onclick = () => { ov.remove(); }; ov.querySelectorAll('[data-c]').forEach(x => x.onclick = () => { cat = x.dataset.c; draw(); });
    $('#osQ').onchange = e => { q = e.target.value; draw(); }; $('#osS').onchange = e => { sort = e.target.value; draw(); };
    const all = ocAll(); ov.querySelectorAll('[data-b]').forEach(x => x.onclick = () => { const it = all.find(i => i.id === x.dataset.b), m = ocBuy(it); if (m) admToast(m); else { admToast('✔ ' + it.name); try { Aud.ui('confirm'); } catch (e) { /* stumm */ } } draw(); });
    ov.querySelectorAll('[data-s]').forEach(x => x.onclick = () => { const it = all.find(i => i.id === x.dataset.s), m = ocSell(it); if (m) admToast(m); draw(); });
  };
  draw();
}
// ---- Registrierung: Admin-Tabs, Hauptmenü-Modus ----
(function () {
  ADM_TABS.push(['owner', '👑', 'OWNER UNLOCK', 'OWNER UNLOCK'], ['adm2', '🛠', 'Admin 2.0', 'Admin 2.0']);
  ADM_EXT.owner = aOwner; ADM_EXT.adm2 = aAdm2;
  try {
    I18N.de.m_ishop = 'Item-Shop'; I18N.en.m_ishop = 'Item shop'; I18N.de.m_ishop_d = 'Kleidung, Helme, Fahrzeuge, Immobilien, Möbel und Sammlerstücke – alles mit Spielgeld kaufen und verkaufen.'; I18N.en.m_ishop_d = 'Clothes, helmets, vehicles, property, furniture and collectibles – buy and sell with game money.'; I18N.de.eco_sell = 'Verkauf'; I18N.en.eco_sell = 'Sale'; I18N.de.eco_spons = 'Sponsor'; I18N.en.eco_spons = 'Sponsor';
    if (typeof MODE_LIST !== 'undefined' && MODE_LIST.indexOf('ishop') < 0) { MODE_LIST.splice(Math.max(0, MODE_LIST.indexOf('tut')), 0, 'ishop'); MODE_ICON.ishop = '🛒'; MODE_HANDLERS.ishop = () => ocOpenItemShop('all'); }
  } catch (e) { /* später */ }
})();
