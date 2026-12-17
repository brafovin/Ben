/* ============================================================================
   Formel Fritten – gemeinsame Video-Verwaltung (Website + Owner-Panel)
   - Standard-Clips: echte Aufnahmen aus dem Spiel (website/videos/*.mp4)
   - Eigene Clips: im Owner Panel hochgeladen, Videodateien liegen in IndexedDB,
     die Verwaltung (Titel, Reihenfolge, Status ...) in localStorage "ff_vid".
   Website und Spiel teilen sich dadurch dieselben Daten (gleicher Browser, gleiche Domain).
   ========================================================================== */
const FFV = (function () {
  const KEY = 'ff_vid', DB = 'ffvid', STORE = 'b';
  const CATS = [
    ['track', 'Fahrzeuge auf der Rennstrecke', 'Cars on track'],
    ['race', 'Verschiedene Rennszenen', 'Race scenes'],
    ['podium', 'Podium & Siegerehrung', 'Podium & ceremony'],
    ['world', 'Open World & Paddock', 'Open world & paddock'],
    ['house', 'Häuser erkunden', 'Exploring houses'],
    ['sim', 'Simracing im eigenen Haus', 'Simracing at home'],
    ['garage', 'Teamgaragen', 'Team garages'],
    ['present', 'Fahrzeugpräsentation', 'Car presentation'],
    ['team', 'Eigene Rennteams', 'Own race teams'],
    ['other', 'Sonstiges', 'Other'],
  ];
  /* Echte Standard-Clips: mit dem Spiel selbst aufgenommen (Headless-Browser, Software-Rendering). */
  const DEFAULTS = [
    { id: 'start', f: 'videos/start.mp4', p: 'videos/start.jpg', dur: 20, cat: 'race', t: ['Rennstart', 'Race Start'], d: ['Startaufstellung in Monte-Carlo: fünf Ampeln, dann geht es los.', 'Grid in Monte-Carlo: five lights, then lights out.'] },
    { id: 'speed', f: 'videos/speed.mp4', p: 'videos/speed.jpg', dur: 17, cat: 'track', t: ['Volle Fahrt', 'Full Speed'], d: ['Beschleunigung auf der Startgeraden, Kamerawechsel ins Cockpit.', 'Acceleration down the straight, switching to the cockpit camera.'] },
    { id: 'rain', f: 'videos/rain.mp4', p: 'videos/rain.jpg', dur: 14, cat: 'track', t: ['Starkregen', 'Heavy Rain'], d: ['Nasse Strecke, Regen und Gischt – die Reifenwahl entscheidet.', 'Wet track, rain and spray – tyre choice decides.'] },
    { id: 'night', f: 'videos/night.mp4', p: 'videos/night.jpg', dur: 15, cat: 'race', t: ['Nachtrennen', 'Night Race'], d: ['Nachtrennen in Singapur unter Flutlicht.', 'Night race in Singapore under floodlights.'] },
    { id: 'podium', f: 'videos/podium.mp4', p: 'videos/podium.jpg', dur: 14, cat: 'podium', t: ['Siegerehrung', 'Podium Ceremony'], d: ['Konfetti, Podium und Pokal nach dem Rennen.', 'Confetti, podium and trophy after the race.'] },
    { id: 'showroom', f: 'videos/showroom.mp4', p: 'videos/showroom.jpg', dur: 9.5, cat: 'present', t: ['Boxencrew & Showroom', 'Pit Crew & Showroom'], d: ['Der Rennwagen in der Garage mit der Boxencrew (Startbildschirm des Spiels).', 'The race car in the garage with its pit crew (the game’s start screen).'] },
  ];
  const root = { v: '' };            // Pfad-Präfix: Website '' – Spiel 'website/'
  let cache = null;
  const blobUrls = {};

  function blank() { return { v: 1, mode: 'montage', main: '', order: [], ov: {}, add: [] }; }
  function read() { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.v === 1) { s.ov = s.ov || {}; s.add = s.add || []; s.order = s.order || []; return s; } } catch (e) { /* */ } return blank(); }
  function state() { return cache || (cache = read()); }
  function save(s) { cache = s; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { return false; } try { new BroadcastChannel('ffvid').postMessage(1); } catch (e) { /* */ } return true; }
  window.addEventListener('storage', e => { if (e.key === KEY) { cache = null; FFV.onChange && FFV.onChange(); } });
  try { const bc = new BroadcastChannel('ffvid'); bc.onmessage = () => { cache = null; FFV.onChange && FFV.onChange(); }; } catch (e) { /* */ }

  /* Zusammengeführte Clip-Liste (sortiert). all=true: auch deaktivierte/gelöschte Standard-Clips. */
  function list(all) {
    const s = state(), out = [];
    DEFAULTS.forEach(d => { const o = s.ov[d.id] || {}; if (o.del && !all) return; out.push({ id: d.id, kind: 'peek', def: true, cat: o.cat || d.cat, t: o.t || d.t, d: o.d || d.d, st: o.st || 'pub', del: !!o.del, src: o.src || d.f, poster: o.poster || d.p, dur: o.dur || d.dur, real: true }); });
    s.add.forEach(a => out.push({ id: a.id, kind: a.kind || 'peek', def: false, cat: a.cat || 'other', t: a.t, d: a.d, st: a.st || 'off', del: false, src: a.src, poster: a.poster, dur: a.dur || 10, real: !!a.real }));
    const pos = id => { const i = s.order.indexOf(id); return i < 0 ? 999 + out.findIndex(x => x.id === id) : i; };
    out.sort((a, b) => pos(a.id) - pos(b.id));
    out.forEach(c => { c.main = s.main === c.id; });
    return all ? out : out.filter(c => !c.del);
  }
  function published(kind) { return list().filter(c => c.st === 'pub' && (!kind || c.kind === kind)); }
  function trailer() {   // { type:'main', clip } | { type:'montage', clips } | { type:'none' }
    const s = state(), all = list();
    const m = all.find(c => c.id === s.main && c.st === 'pub');
    if (m && s.mode !== 'montage') return { type: 'main', clip: m };
    const peeks = all.filter(c => c.st === 'pub' && c.kind === 'peek');
    if (m && !peeks.length) return { type: 'main', clip: m };
    if (peeks.length) return { type: 'montage', clips: peeks };
    return { type: 'none' };
  }
  function update(fn) { const s = state(); fn(s); return save(s); }
  function patch(id, p) {
    return update(s => {
      const a = s.add.find(x => x.id === id);
      if (a) Object.assign(a, p); else { const o = s.ov[id] || (s.ov[id] = {}); Object.assign(o, p); }
    });
  }
  function move(id, dir) {
    return update(s => {
      const ids = list(true).map(c => c.id); const i = ids.indexOf(id), j = i + dir; if (i < 0 || j < 0 || j >= ids.length) return;
      [ids[i], ids[j]] = [ids[j], ids[i]]; s.order = ids;
    });
  }
  function addClip(c) { return update(s => { s.add.push(c); s.order = list(true).map(x => x.id); }); }
  function remove(id) {
    return update(s => {
      const a = s.add.findIndex(x => x.id === id);
      if (a >= 0) { const x = s.add[a]; s.add.splice(a, 1); [x.src, x.poster].forEach(u => { if (/^idb:/.test(u || '')) delBlob(u.slice(4)); }); }
      else { (s.ov[id] || (s.ov[id] = {})).del = true; }
      if (s.main === id) s.main = ''; s.order = s.order.filter(x => x !== id);
    });
  }
  function restoreDefaults() { return update(s => { s.ov = {}; }); }

  /* ---- Blob-Speicher (IndexedDB) ---- */
  function db() { return new Promise((res, rej) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(STORE); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
  function putBlob(blob) { const id = 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); return db().then(d => new Promise((res, rej) => { const t = d.transaction(STORE, 'readwrite'); t.objectStore(STORE).put(blob, id); t.oncomplete = () => res(id); t.onerror = () => rej(t.error); })); }
  function getBlob(id) { return db().then(d => new Promise((res, rej) => { const r = d.transaction(STORE).objectStore(STORE).get(id); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); })); }
  function delBlob(id) { delete blobUrls[id]; return db().then(d => { d.transaction(STORE, 'readwrite').objectStore(STORE).delete(id); }).catch(() => { }); }
  /* Auflösen: relative Datei, data:-URL oder idb:<id> → nutzbare URL (Promise) */
  function url(src) {
    if (!src) return Promise.resolve('');
    if (/^idb:/.test(src)) { const id = src.slice(4); if (blobUrls[id]) return Promise.resolve(blobUrls[id]); return getBlob(id).then(b => b ? (blobUrls[id] = URL.createObjectURL(b)) : ''); }
    if (/^(data:|blob:|https?:)/.test(src)) return Promise.resolve(src);
    return Promise.resolve(root.v + src);
  }
  function title(c, lang) { return c.t[lang === 'en' ? 1 : 0] || c.t[0]; }
  function desc(c, lang) { return c.d[lang === 'en' ? 1 : 0] || c.d[0]; }
  function catName(k, lang) { const c = CATS.find(x => x[0] === k) || CATS[CATS.length - 1]; return lang === 'en' ? c[2] : c[1]; }

  return { KEY, CATS, DEFAULTS, root, state, save, list, published, trailer, update, patch, move, addClip, remove, restoreDefaults, putBlob, getBlob, delBlob, url, title, desc, catName, onChange: null };
})();
