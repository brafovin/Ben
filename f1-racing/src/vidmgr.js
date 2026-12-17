// ===== VIDEO & SNEAK-PEEK-MANAGER (Owner Panel) =====
// Verwaltet Trailer und Sneak-Peek-Clips der offiziellen Website. Daten: website/videos.js (FFV).
// Videodateien liegen in IndexedDB, Texte/Reihenfolge/Status in localStorage "ff_vid" – die Website
// liest dieselben Daten und aktualisiert sich automatisch.
FFV.root.v = 'website/';
const vm$$ = (s, r) => [...(r || document).querySelectorAll(s)];
const VMG = { kind: 'peek', cat: 'track', msg: '', ok: true, busy: false };
const vmE = x => String(x == null ? '' : x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const VM_MAX_VID = 150 * 1024 * 1024, VM_MAX_IMG = 5 * 1024 * 1024, VM_MAX_DUR = 900;

function vmCheckVideo(f) {
  if (!f) return MZ('Keine Datei gewählt.', 'No file chosen.');
  const okType = /^video\/(mp4|webm|quicktime)$/.test(f.type) || /\.(mp4|webm|mov)$/i.test(f.name);
  if (!okType) return MZ('Nur MP4, WebM oder MOV erlaubt.', 'Only MP4, WebM or MOV allowed.');
  if (/\.(exe|js|html?|bat|sh|svg)$/i.test(f.name)) return MZ('Ausführbare Dateien sind nicht erlaubt.', 'Executable files are not allowed.');
  if (f.size > VM_MAX_VID) return MZ('Datei zu groß (max. 150 MB).', 'File too large (max 150 MB).');
  if (f.size < 2048) return MZ('Datei ist zu klein, um ein Video zu sein.', 'File is too small to be a video.');
  return '';
}
function vmCheckImg(f) {
  if (!f) return '';
  if (!/^image\/(png|jpeg|webp)$/.test(f.type)) return MZ('Vorschaubild: nur PNG, JPG oder WebP.', 'Thumbnail: PNG, JPG or WebP only.');
  if (f.size > VM_MAX_IMG) return MZ('Vorschaubild zu groß (max. 5 MB).', 'Thumbnail too large (max 5 MB).');
  return '';
}
function vmMeta(file) {
  return new Promise((res, rej) => {
    const u = URL.createObjectURL(file), v = document.createElement('video'); let done = false;
    const end = (fn, a) => { if (done) return; done = true; URL.revokeObjectURL(u); fn(a); };
    v.preload = 'metadata'; v.muted = true;
    v.onloadedmetadata = () => end(res, { dur: v.duration, w: v.videoWidth, h: v.videoHeight });
    v.onerror = () => end(rej, new Error(MZ('Das Video lässt sich nicht lesen (Format/Codec).', 'The video cannot be read (format/codec).')));
    setTimeout(() => end(rej, new Error(MZ('Zeitüberschreitung beim Lesen des Videos.', 'Timed out reading the video.'))), 15000); v.src = u;
  });
}
function vmFrame(file, at) {
  return new Promise((res, rej) => {
    const u = URL.createObjectURL(file), v = document.createElement('video'); let done = false;
    const end = (fn, a) => { if (done) return; done = true; URL.revokeObjectURL(u); fn(a); };
    v.muted = true; v.preload = 'auto'; v.playsInline = true;
    v.onloadeddata = () => { try { v.currentTime = Math.min(at, (v.duration || 2) / 2); } catch (e) { end(rej, e); } };
    v.onseeked = () => { const c = document.createElement('canvas'); c.width = 640; c.height = 360; c.getContext('2d').drawImage(v, 0, 0, 640, 360); c.toBlob(b => b ? end(res, b) : end(rej, new Error('Frame')), 'image/jpeg', 0.82); };
    v.onerror = () => end(rej, new Error('Frame')); setTimeout(() => end(rej, new Error('Frame timeout')), 15000); v.src = u;
  });
}
function vmPoster(file) {
  return new Promise((res, rej) => {
    const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => { const c = document.createElement('canvas'); c.width = 640; c.height = 360; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 640, 360); const k = Math.max(640 / im.width, 360 / im.height); g.drawImage(im, (640 - im.width * k) / 2, (360 - im.height * k) / 2, im.width * k, im.height * k); URL.revokeObjectURL(u); c.toBlob(b => b ? res(b) : rej(new Error('img')), 'image/jpeg', 0.85); };
    im.onerror = () => { URL.revokeObjectURL(u); rej(new Error(MZ('Das Vorschaubild ist kein gültiges Bild.', 'The thumbnail is not a valid image.'))); }; im.src = u;
  });
}
function vmDropBlob(src) { if (/^idb:/.test(src || '')) FFV.delBlob(src.slice(4)); }

function vmgSec(b) {
  const all = FFV.list(true), S = FFV.state(), tr = FFV.trailer(), pubN = all.filter(c => c.st === 'pub' && !c.del && c.kind === 'peek').length;
  const cnt = k => all.filter(c => !c.del && c.cat === k && c.st === 'pub').length;
  const trLine = tr.type === 'main' ? MZ('Hauptvideo: ', 'Main video: ') + vmE(FFV.title(tr.clip, 'de')) : tr.type === 'montage' ? MZ('Automatischer Schnitt aus ', 'Automatic cut from ') + tr.clips.length + MZ(' Clips', ' clips') : MZ('Kein Trailer (keine veröffentlichten Clips)', 'No trailer (no published clips)');
  const cat = sel => FFV.CATS.map(c => `<option value="${c[0]}" ${c[0] === sel ? 'selected' : ''}>${vmE(MZ(c[1], c[2]))}</option>`).join('');
  b.innerHTML = `<h4>🎬 ${MZ('VIDEO & SNEAK-PEEK-MANAGER', 'VIDEO & SNEAK PEEK MANAGER')}</h4>
  <p class="crnote">${MZ('Verwaltet Trailer und Sneak Peeks der offiziellen Website. Änderungen erscheinen dort automatisch (gleicher Browser/gleiche Domain). <b>Es dürfen nur echte Aufnahmen aus deinem Spiel hochgeladen werden</b> – keine Stockvideos, keine fremden Spiele, keine KI-Szenen.', 'Manages the trailer and sneak peeks of the official website. Changes appear there automatically (same browser/domain). <b>Only upload real footage from your own game</b> – no stock video, no other games, no AI scenes.')}</p>
  <div class="crdash"><div class="crc"><small>${MZ('Trailer', 'Trailer')}</small><b>${tr.type === 'none' ? '—' : tr.type === 'main' ? '1×' : tr.clips.length + '×'}</b><span>${trLine}</span></div><div class="crc"><small>${MZ('Sneak Peeks', 'Sneak peeks')}</small><b>${pubN}</b><span>${MZ('veröffentlicht', 'published')}</span></div><div class="crc"><small>${MZ('Clips gesamt', 'Total clips')}</small><b>${all.filter(c => !c.del).length}</b><span>${all.filter(c => !c.del && c.st !== 'pub').length} ${MZ('deaktiviert', 'disabled')}</span></div></div>
  <h4>🎞 ${MZ('Trailer festlegen', 'Set trailer')}</h4>
  <div class="admrow"><label class="chk"><input type="radio" name="vmMode" value="montage" ${S.mode !== 'main' ? 'checked' : ''}> ${MZ('Automatischer Schnitt aus allen veröffentlichten Sneak Peeks (mit Musik & Soundeffekten)', 'Automatic cut from all published sneak peeks (with music & sound effects)')}</label></div>
  <div class="admrow"><label class="chk"><input type="radio" name="vmMode" value="main" ${S.mode === 'main' ? 'checked' : ''}> ${MZ('Ein Hauptvideo als Trailer abspielen:', 'Play one main video as the trailer:')}</label>
  <select id="vmMain"><option value="">—</option>${all.filter(c => !c.del && c.st === 'pub').map(c => `<option value="${vmE(c.id)}" ${S.main === c.id ? 'selected' : ''}>${vmE(FFV.title(c, 'de'))}${c.kind === 'trailer' ? ' (Trailer)' : ''}</option>`).join('')}</select></div>
  <h4>⬆ ${MZ('Neues Video hochladen', 'Upload a new video')}</h4>
  <div class="admrow"><label>${MZ('Art', 'Type')}<select id="vmKind"><option value="peek" ${VMG.kind === 'peek' ? 'selected' : ''}>${MZ('Sneak Peek', 'Sneak peek')}</option><option value="trailer" ${VMG.kind === 'trailer' ? 'selected' : ''}>${MZ('Trailer (Hauptvideo)', 'Trailer (main video)')}</option></select></label>
  <label>${MZ('Kategorie', 'Category')}<select id="vmCat">${cat(VMG.cat)}</select></label>
  <label>${MZ('Video (MP4/WebM/MOV, max. 150 MB)', 'Video (MP4/WebM/MOV, max 150 MB)')}<input id="vmFile" type="file" accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"></label>
  <label>${MZ('Vorschaubild (optional)', 'Thumbnail (optional)')}<input id="vmPost" type="file" accept="image/png,image/jpeg,image/webp"></label></div>
  <div class="admrow"><label>${MZ('Titel (Deutsch)', 'Title (German)')}<input id="vmTd" maxlength="60"></label><label>${MZ('Titel (English)', 'Title (English)')}<input id="vmTe" maxlength="60"></label>
  <label>${MZ('Beschreibung (Deutsch)', 'Description (German)')}<input id="vmDd" maxlength="160"></label><label>${MZ('Beschreibung (English)', 'Description (English)')}<input id="vmDe" maxlength="160"></label></div>
  <div class="admrow"><label class="chk"><input id="vmReal" type="checkbox"> ${MZ('Ich bestätige: Das ist eine <b>echte Aufnahme aus meinem eigenen Spiel</b> (kein Stockvideo, kein fremdes Spiel, keine KI-Szene).', 'I confirm: this is <b>real footage from my own game</b> (no stock video, no other game, no AI scene).')}</label>
  <label class="chk"><input id="vmPub" type="checkbox" checked> ${MZ('Sofort veröffentlichen', 'Publish immediately')}</label></div>
  <div class="admrow crbtn"><button class="btn pri" id="vmAdd" type="button" ${VMG.busy ? 'disabled' : ''}>${VMG.busy ? '…' : '⬆ ' + MZ('Hochladen', 'Upload')}</button></div>
  <div id="vmMsg" class="${VMG.ok ? 'crok' : 'crerr'}">${vmE(VMG.msg)}</div>
  <h4>📋 ${MZ('Clips & Reihenfolge', 'Clips & order')}</h4>
  <div class="vmgl">${all.filter(c => !c.del).map((c, i, a) => `<div class="vmgr ${c.st === 'pub' ? '' : 'off'}" data-id="${vmE(c.id)}">
    <img class="vmgp" alt="" data-p="${vmE(c.poster)}">
    <div class="vmgf"><div class="vmgt"><input data-f="td" value="${vmE(c.t[0])}" maxlength="60" placeholder="Titel DE"><input data-f="te" value="${vmE(c.t[1] || c.t[0])}" maxlength="60" placeholder="Title EN"><select data-f="cat">${cat(c.cat)}</select></div>
    <div class="vmgt"><input data-f="dd" value="${vmE(c.d[0])}" maxlength="160" placeholder="Beschreibung DE"><input data-f="de" value="${vmE(c.d[1] || c.d[0])}" maxlength="160" placeholder="Description EN"></div>
    <div class="vmgb"><span class="vmgs ${c.st === 'pub' ? 'on' : ''}">${c.st === 'pub' ? '● ' + MZ('veröffentlicht', 'published') : '○ ' + MZ('deaktiviert', 'disabled')}</span><span class="vmgs">${c.kind === 'trailer' ? '🎞 Trailer' : '🎬 Sneak Peek'}${c.def ? ' · ' + MZ('Standard', 'default') : ''}${c.main ? ' · ⭐ ' + MZ('Hauptvideo', 'main video') : ''}</span><span class="vmgs">${Math.round(c.dur)}s</span>
    <button class="btn sm" data-a="pub" type="button">${c.st === 'pub' ? MZ('Deaktivieren', 'Disable') : MZ('Veröffentlichen', 'Publish')}</button>
    <button class="btn sm" data-a="main" type="button">⭐ ${MZ('Als Hauptvideo', 'Set as main')}</button>
    <button class="btn sm" data-a="up" type="button" ${i === 0 ? 'disabled' : ''}>▲</button><button class="btn sm" data-a="dn" type="button" ${i === a.length - 1 ? 'disabled' : ''}>▼</button>
    <button class="btn sm" data-a="play" type="button">▶ ${MZ('Ansehen', 'Watch')}</button>
    <label class="btn sm vmgfile">🔁 ${MZ('Video tauschen', 'Replace video')}<input data-a="repv" type="file" accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov" hidden></label>
    <label class="btn sm vmgfile">🖼 ${MZ('Vorschaubild', 'Thumbnail')}<input data-a="repp" type="file" accept="image/png,image/jpeg,image/webp" hidden></label>
    <button class="btn sm danger" data-a="del" type="button">🗑</button></div></div></div>`).join('') || `<p>${MZ('Keine Clips vorhanden.', 'No clips.')}</p>`}</div>
  ${all.some(c => c.del) ? `<div class="admrow crbtn"><button class="btn" id="vmRest" type="button">↺ ${MZ('Gelöschte Standard-Clips wiederherstellen', 'Restore deleted default clips')}</button></div>` : ''}
  <h4>✅ ${MZ('Abdeckung der gewünschten Szenen', 'Coverage of the wanted scenes')}</h4>
  <div class="vmgc">${FFV.CATS.filter(c => c[0] !== 'other').map(c => { const n = cnt(c[0]); return `<div class="${n ? 'ok' : 'miss'}" data-c="${c[0]}"><b>${n ? '✔' : '✖'}</b> ${vmE(MZ(c[1], c[2]))}<small>${n ? n + ' ' + MZ('Clip(s) veröffentlicht', 'clip(s) published') : MZ('fehlt – echten Clip hochladen', 'missing – upload a real clip')}</small></div>`; }).join('')}</div>
  <p class="crnote">${MZ('<b>Woher kommen die Standard-Clips?</b> Sie wurden direkt aus deinem Spiel aufgenommen (Rennen, Siegerehrung, Startbildschirm), in einem Headless-Browser mit Software-Rendering – daher sind sie flüssig geschnitten, aber nicht in Top-Bildrate. Für Open World, Häuser, Simracing, Garagen und eigene Teams gibt es noch keine brauchbaren Aufnahmen: nimm sie selbst im Spiel auf (z. B. mit OBS) und lade sie oben hoch.', '<b>Where do the default clips come from?</b> They were recorded directly from your game (races, podium, start screen) in a headless browser with software rendering – so they are cut smoothly but not at a top frame rate. There are no usable recordings yet for open world, houses, simracing, garages and own teams: record them yourself in the game (e.g. with OBS) and upload them above.')}</p>
  <p class="crnote">${MZ('<b>Speicherort:</b> Hochgeladene Videos liegen in diesem Browser (IndexedDB) und erscheinen auf der Website im selben Browser/derselben Domain. Für alle Besucher müssen Videodateien in <code>website/videos/</code> liegen und in <code>website/videos.js</code> eingetragen werden – ohne Server gibt es keinen echten Upload für alle.', '<b>Storage:</b> Uploaded videos live in this browser (IndexedDB) and show on the website in the same browser/domain. For all visitors, video files must sit in <code>website/videos/</code> and be listed in <code>website/videos.js</code> – without a server there is no real upload for everyone.')}</p>`;
  const re = () => vmgSec(b), msg = (t, ok) => { VMG.msg = t; VMG.ok = ok !== false; };
  vm$$('img[data-p]', b).forEach(im => FFV.url(im.dataset.p).then(u => { im.src = u; }));
  vm$$('input[name=vmMode]', b).forEach(r => r.onchange = () => { FFV.update(s => { s.mode = r.value; }); ocLog('Video: Trailer-Modus ' + r.value); re(); });
  $('#vmMain', b).onchange = e => { FFV.update(s => { s.main = e.target.value; if (e.target.value) s.mode = 'main'; }); ocLog('Video: Hauptvideo ' + e.target.value); re(); };
  $('#vmKind', b).onchange = e => { VMG.kind = e.target.value; }; $('#vmCat', b).onchange = e => { VMG.cat = e.target.value; };
  vm$$('.vmgc [data-c]', b).forEach(d => d.onclick = () => { VMG.cat = d.dataset.c; $('#vmCat', b).value = d.dataset.c; $('#vmFile', b).scrollIntoView({ block: 'center' }); });
  if ($('#vmRest', b)) $('#vmRest', b).onclick = () => { FFV.restoreDefaults(); ocLog('Video: Standard-Clips wiederhergestellt'); re(); };
  $('#vmAdd', b).onclick = async () => {
    const f = $('#vmFile', b).files[0], pf = $('#vmPost', b).files[0], td = $('#vmTd', b).value.trim(), te = $('#vmTe', b).value.trim(), dd = $('#vmDd', b).value.trim(), de = $('#vmDe', b).value.trim();
    let err = vmCheckVideo(f) || vmCheckImg(pf); if (!err && !td) err = MZ('Bitte einen Titel eingeben.', 'Please enter a title.'); if (!err && !$('#vmReal', b).checked) err = MZ('Bitte bestätige, dass es eine echte Aufnahme aus deinem Spiel ist.', 'Please confirm this is real footage from your game.');
    if (err) { msg(err, false); return re(); }
    VMG.busy = true; msg(MZ('Wird geprüft und gespeichert …', 'Checking and saving …')); re();
    try {
      const meta = await vmMeta(f); if (!(meta.dur > 0.5) || !meta.w) throw new Error(MZ('Kein gültiges Video.', 'Not a valid video.')); if (meta.dur > VM_MAX_DUR) throw new Error(MZ('Video länger als 15 Minuten.', 'Video longer than 15 minutes.'));
      const pb = pf ? await vmPoster(pf) : await vmFrame(f, 1.2), vid = await FFV.putBlob(f), pid = await FFV.putBlob(pb), id = 'u' + Date.now().toString(36), kind = $('#vmKind', b).value, pub = $('#vmPub', b).checked;
      FFV.addClip({ id, kind, cat: $('#vmCat', b).value, t: [td, te || td], d: [dd || td, de || dd || te || td], src: 'idb:' + vid, poster: 'idb:' + pid, dur: meta.dur, st: pub ? 'pub' : 'off', real: true });
      if (kind === 'trailer' && pub) FFV.update(s => { s.main = id; s.mode = 'main'; });
      ocLog('Video hochgeladen: ' + td + ' (' + kind + ')'); msg(MZ('✔ Gespeichert: ', '✔ Saved: ') + td + (pub ? MZ(' – ist jetzt auf der Website.', ' – is now on the website.') : MZ(' – als Entwurf (deaktiviert).', ' – as a draft (disabled).')));
    } catch (e) { msg((e && e.message) || String(e), false); }
    VMG.busy = false; re();
  };
  vm$$('.vmgr', b).forEach(row => {
    const id = row.dataset.id;
    vm$$('[data-f]', row).forEach(inp => inp.onchange = () => {
      const c = FFV.list(true).find(x => x.id === id), f = inp.dataset.f, v = inp.value.trim() || '—';
      if (f === 'td') FFV.patch(id, { t: [v, c.t[1]] }); else if (f === 'te') FFV.patch(id, { t: [c.t[0], v] }); else if (f === 'dd') FFV.patch(id, { d: [v, c.d[1]] }); else if (f === 'de') FFV.patch(id, { d: [c.d[0], v] }); else if (f === 'cat') FFV.patch(id, { cat: v });
      ocLog('Video bearbeitet: ' + id + ' (' + f + ')'); re();
    });
    vm$$('button[data-a]', row).forEach(btn => btn.onclick = () => {
      const a = btn.dataset.a, c = FFV.list(true).find(x => x.id === id);
      if (a === 'pub') { FFV.patch(id, { st: c.st === 'pub' ? 'off' : 'pub' }); ocLog('Video ' + (c.st === 'pub' ? 'deaktiviert' : 'veröffentlicht') + ': ' + id); re(); }
      else if (a === 'main') { if (c.st !== 'pub') FFV.patch(id, { st: 'pub' }); FFV.update(s => { s.main = id; s.mode = 'main'; }); ocLog('Video: Hauptvideo = ' + id); re(); }
      else if (a === 'up' || a === 'dn') { FFV.move(id, a === 'up' ? -1 : 1); re(); }
      else if (a === 'play') vmgPlay(c);
      else if (a === 'del') admConfirm(MZ('Clip „' + vmE(c.t[0]) + '“ wirklich löschen?' + (c.def ? ' (Standard-Clips lassen sich wiederherstellen.)' : ' Das Video wird aus dem Speicher entfernt.'), 'Really delete clip “' + vmE(c.t[1] || c.t[0]) + '”?' + (c.def ? ' (Default clips can be restored.)' : ' The video is removed from storage.')), () => { FFV.remove(id); ocLog('Video gelöscht: ' + id); re(); });
    });
    $('[data-a=repv]', row).onchange = async e => {
      const f = e.target.files[0], er = vmCheckVideo(f); if (er) { msg(er, false); return re(); }
      admConfirm(MZ('Neues Video für diesen Clip verwenden? Bitte nur echte Aufnahmen aus deinem Spiel.', 'Use a new video for this clip? Only real footage from your game, please.'), async () => {
        try { const meta = await vmMeta(f), c = FFV.list(true).find(x => x.id === id); if (!(meta.dur > 0.5)) throw new Error(MZ('Kein gültiges Video.', 'Not a valid video.')); const nid = await FFV.putBlob(f); vmDropBlob(c.src); FFV.patch(id, { src: 'idb:' + nid, dur: meta.dur }); ocLog('Video getauscht: ' + id); msg(MZ('✔ Video getauscht.', '✔ Video replaced.')); } catch (x) { msg(x.message, false); } re();
      });
    };
    $('[data-a=repp]', row).onchange = async e => {
      const f = e.target.files[0], er = vmCheckImg(f); if (er || !f) { msg(er || MZ('Keine Datei.', 'No file.'), false); return re(); }
      try { const pb = await vmPoster(f), pid = await FFV.putBlob(pb), c = FFV.list(true).find(x => x.id === id); vmDropBlob(c.poster); FFV.patch(id, { poster: 'idb:' + pid }); ocLog('Vorschaubild getauscht: ' + id); msg(MZ('✔ Vorschaubild getauscht.', '✔ Thumbnail replaced.')); } catch (x) { msg(x.message, false); } re();
    };
  });
}
function vmgPlay(c) {
  const o = el('div', 'ov'); o.style.zIndex = 600; o.innerHTML = `<div style="width:min(900px,94vw)"><video controls autoplay playsinline style="width:100%;border-radius:8px;background:#000"></video><div class="admrow crbtn"><button class="btn" type="button">✕ ${MZ('Schließen', 'Close')}</button></div></div>`;
  document.body.appendChild(o); const v = $('video', o); FFV.url(c.src).then(u => { v.src = u; }); const x = () => { v.pause(); o.remove(); }; $('button', o).onclick = x; o.onclick = e => { if (e.target === o) x(); };
}
crReg('vidmgr', '🎬', 'Video & Sneak-Peek-Manager', 'Video & Sneak Peek Manager', vmgSec);
