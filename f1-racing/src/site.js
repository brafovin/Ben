// ---- Offizielle Website: Button oben rechts + eingebetteter Bereich (Spiel läuft im Hintergrund weiter, kein Neustart) ----
(function () {
  const SITE_URL = 'website/index.html';
  const btn = document.createElement('button'); btn.id = 'siteBtn'; btn.type = 'button'; btn.innerHTML = '<span>🌐</span> OFFICIAL WEBSITE'; btn.title = 'Official Website';
  document.body.appendChild(btn);
  function open(hash) {
    if (document.getElementById('siteOv')) { const f = document.querySelector('#siteOv iframe'); if (f && typeof hash === 'string' && hash) f.src = SITE_URL + '?embed=1&lang=' + (typeof LANG !== 'undefined' ? LANG : 'de') + hash; return; }
    const ov = document.createElement('div'); ov.id = 'siteOv';
    ov.innerHTML = `<div class="sitebar"><button type="button" id="siteBack" class="btn pri">← ${typeof LANG !== 'undefined' && LANG === 'de' ? 'Zurück zum Spiel' : 'Back to game'}</button><a class="btn" id="siteTab" href="${SITE_URL}" target="_blank" rel="noopener">↗ ${typeof LANG !== 'undefined' && LANG === 'de' ? 'In neuem Tab' : 'New tab'}</a></div><iframe title="Official Website" src="${SITE_URL}?embed=1&lang=${typeof LANG !== 'undefined' ? LANG : 'de'}${typeof hash === 'string' ? hash : ''}"></iframe>`;
    document.body.appendChild(ov); document.body.classList.add('siteopen');
    ov.querySelector('#siteBack').onclick = close;
  }
  function close() { const ov = document.getElementById('siteOv'); if (ov) ov.remove(); document.body.classList.remove('siteopen'); }
  btn.onclick = () => open();
  window.ffOpenSite = open;
  window.addEventListener('message', e => { if (e.data && e.data.type === 'f1site-close') close(); });
  window.addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('siteOv')) { close(); e.stopPropagation(); } }, true);
  // Nur auf Menüs/Landing zeigen – nicht im Rennen, in der Open World oder in anderen Vollbild-Modi
  function vis() { let show = true; try { if (typeof flow !== 'undefined' && flow !== 'none') show = false; if (typeof OW !== 'undefined' && OW.on) show = false; if (document.getElementById('chaosRoot') || document.querySelector('.chessov')) show = false; } catch (e) { /* zeigen */ } btn.style.display = show || document.getElementById('siteOv') ? '' : 'none'; }
  setInterval(vis, 400); vis();
})();
