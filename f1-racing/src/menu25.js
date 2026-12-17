// ---- Hauptmenü 2.0: Filmszene mit Fahrern, Navigation links, Top-Bar rechts, Pausenmenü im selben Stil -------------------------------
// Umhüllt renderMain(): das alte Menü bleibt im DOM (unsichtbar) und liefert alle Funktionen; jeder Eintrag ruft die echten Handler auf.
const M25T = {
  de: { d_garage: "Lackierung, Helm, Rennanzug und Auto-Setup an einem Ort.", d_profile: "Dein Fahrer mit Level, Erfolgen und Karrierestand.", d_stats: "Siege, Podien, Rennen und Rekorde auf einen Blick.", d_settings: "Audio, Grafik, Steuerung, Fahrhilfen und Menüfarben.", more: 'Weitere Modi', web: 'Offizielle Website', back: 'Zurück', hint: '↑↓ / W S wählen · Enter öffnen · Esc zurück', cont: 'Karriere fortsetzen', daily: 'Tägliche Belohnung wartet', tip: 'Tipp', tips: ['Mit P pausierst du jederzeit – dort stellst du Audio, Grafik und Steuerung ein.', 'Im Qualifying entscheidet die Reifenwahl über deine Startposition.', 'DRS öffnest du auf den markierten Geraden, wenn du unter 1 s hinter dem Vordermann bist.'], lang: 'Sprache wählen', web_d: 'Spielinfos, Galerie und Countdown zum Launch.', notif: 'Benachrichtigungen', prof: 'Fahrerprofil' },
  en: { d_garage: "Livery, helmet, race suit and car setup in one place.", d_profile: "Your driver with level, achievements and career record.", d_stats: "Wins, podiums, races and records at a glance.", d_settings: "Audio, graphics, controls, driver aids and menu colours.", more: 'More modes', web: 'Official Website', back: 'Back', hint: '↑↓ / W S select · Enter open · Esc back', cont: 'Continue career', daily: 'Daily reward waiting', tip: 'Tip', tips: ['Press P to pause any time – audio, graphics and controls live there.', 'In qualifying your tyre choice decides your grid slot.', 'Open DRS on the marked straights when you are within 1 s of the car ahead.'], lang: 'Choose language', web_d: 'Game info, gallery and the launch countdown.', notif: 'Notifications', prof: 'Driver profile' },
  fr: { d_garage: "Livrée, casque, combinaison et réglages de la voiture au même endroit.", d_profile: "Ton pilote avec niveau, succès et carrière.", d_stats: "Victoires, podiums, courses et records en un coup d’œil.", d_settings: "Audio, graphismes, commandes, aides à la conduite et couleurs du menu.", more: 'Autres modes', web: 'Site officiel', back: 'Retour', hint: '↑↓ / W S choisir · Entrée ouvrir · Échap retour', cont: 'Continuer la carrière', daily: 'Récompense quotidienne', tip: 'Astuce', tips: ['Appuie sur P pour faire pause : audio, graphismes et commandes y sont.', 'En qualifs, le choix des pneus décide de ta place sur la grille.', 'Ouvre le DRS dans les lignes droites marquées à moins d’1 s de la voiture devant.'], lang: 'Choisir la langue', web_d: 'Infos du jeu, galerie et compte à rebours.', notif: 'Notifications', prof: 'Profil pilote' },
  es: { d_garage: "Librea, casco, mono y puesta a punto del coche en un solo lugar.", d_profile: "Tu piloto con nivel, logros y trayectoria.", d_stats: "Victorias, podios, carreras y récords de un vistazo.", d_settings: "Audio, gráficos, controles, ayudas a la conducción y colores del menú.", more: 'Más modos', web: 'Sitio oficial', back: 'Atrás', hint: '↑↓ / W S elegir · Intro abrir · Esc atrás', cont: 'Continuar carrera', daily: 'Recompensa diaria', tip: 'Consejo', tips: ['Pulsa P para pausar: ahí están audio, gráficos y controles.', 'En la clasificación, el neumático decide tu posición de salida.', 'Abre el DRS en las rectas marcadas a menos de 1 s del coche de delante.'], lang: 'Elegir idioma', web_d: 'Información del juego, galería y cuenta atrás.', notif: 'Notificaciones', prof: 'Perfil de piloto' },
  it: { d_garage: "Livrea, casco, tuta e assetto dell’auto in un unico posto.", d_profile: "Il tuo pilota con livello, successi e carriera.", d_stats: "Vittorie, podi, gare e record a colpo d’occhio.", d_settings: "Audio, grafica, comandi, aiuti alla guida e colori del menu.", more: 'Altre modalità', web: 'Sito ufficiale', back: 'Indietro', hint: '↑↓ / W S scegli · Invio apri · Esc indietro', cont: 'Continua la carriera', daily: 'Premio giornaliero', tip: 'Consiglio', tips: ['Premi P per la pausa: lì trovi audio, grafica e comandi.', 'In qualifica la scelta gomme decide la posizione in griglia.', 'Apri il DRS nei rettilinei segnati entro 1 s dall’auto davanti.'], lang: 'Scegli la lingua', web_d: 'Info sul gioco, galleria e conto alla rovescia.', notif: 'Notifiche', prof: 'Profilo pilota' },
  nl: { d_garage: "Kleurstelling, helm, racepak en auto-setup op één plek.", d_profile: "Je coureur met level, prestaties en carrière.", d_stats: "Zeges, podia, races en records in één oogopslag.", d_settings: "Audio, grafiek, besturing, rijhulpen en menukleuren.", more: 'Meer modi', web: 'Officiële website', back: 'Terug', hint: '↑↓ / W S kiezen · Enter openen · Esc terug', cont: 'Carrière hervatten', daily: 'Dagelijkse beloning', tip: 'Tip', tips: ['Druk op P om te pauzeren: audio, grafiek en besturing staan daar.', 'In de kwalificatie bepaalt je bandenkeuze je startplek.', 'Open DRS op de gemarkeerde rechte stukken binnen 1 s van de auto voor je.'], lang: 'Taal kiezen', web_d: 'Spelinfo, galerij en lancering-aftelling.', notif: 'Meldingen', prof: 'Coureursprofiel' },
  pt: { d_garage: "Pintura, capacete, fato e afinação do carro num só sítio.", d_profile: "O seu piloto com nível, conquistas e carreira.", d_stats: "Vitórias, pódios, corridas e recordes num relance.", d_settings: "Áudio, gráficos, comandos, ajudas à condução e cores do menu.", more: 'Mais modos', web: 'Site oficial', back: 'Voltar', hint: '↑↓ / W S escolher · Enter abrir · Esc voltar', cont: 'Continuar carreira', daily: 'Recompensa diária', tip: 'Dica', tips: ['Prima P para pausar: áudio, gráficos e comandos estão lá.', 'Na qualificação, a escolha dos pneus decide a sua posição.', 'Abra o DRS nas retas marcadas a menos de 1 s do carro da frente.'], lang: 'Escolher idioma', web_d: 'Informações do jogo, galeria e contagem decrescente.', notif: 'Notificações', prof: 'Perfil do piloto' },
};
M25T.br = Object.assign({}, M25T.pt, { d_garage: "Pintura, capacete, macacão e acerto do carro em um só lugar.", d_profile: "Seu piloto com nível, conquistas e carreira.", d_stats: "Vitórias, pódios, corridas e recordes num relance.", d_settings: "Áudio, gráficos, controles, assistências e cores do menu.", more: 'Mais modos', web: 'Site oficial', cont: 'Continuar carreira', tips: ['Aperte P para pausar: áudio, gráficos e controles ficam lá.', 'No classificatório, a escolha dos pneus decide seu grid.', 'Abra o DRS nas retas marcadas a menos de 1 s do carro da frente.'] });
function m25t(k) { const d = M25T[LANG] || M25T.en; return d[k] != null ? d[k] : M25T.en[k]; }

// Hauptpunkte: [Schlüssel, Icon, Titelschlüssel, Beschreibungsschlüssel, Bühne, Aktion]
const M25_MAIN = [
  ['quick', 'm_quick', 'm_quick_d', 'track'], ['career', 'm_career', 'm_career_d', 'box'], ['champ', 'm_champ', 'm_champ_d', 'trophy'],
  ['gp', 'm_gp', 'm_gp_d', 'track'], ['tt', 'm_tt', 'm_tt_d', 'track'], ['garage', 'm_garage', 'm_garage_d', 'garage'],
  ['profile', 'm_profile', 'm_profile_d', 'hero'], ['stats', 'm_stats', 'm_stats_d', 'tech'], ['settings', 'm_settings', 'm_settings_d', 'tech'],
  ['lang', 'opt_lang', null, 'hero'], ['web', null, null, 'hero'],
];
const M25 = { cur: 0, stage: 'hero', R: null, on: false, raf: 0, t0: 0, pad: { u: 0, d: 0, a: 0, b: 0 }, mx: 0, my: 0, more: false, lang: false };

// ---- Hilfen ---------------------------------------------------------------------------------------------------------------------------
function m25hash(s) { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
function m25ctex(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; }
function m25limb(a, b, r1, r2, mat) {
  const d = new THREE.Vector3().subVectors(b, a), len = d.length(), m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, len, 12), mat);
  m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); return m;
}
function m25helmet(base, acc) {
  const g = new THREE.Group(), mb = new THREE.MeshStandardMaterial({ color: base, roughness: 0.25, metalness: 0.35 });
  const s = new THREE.Mesh(new THREE.SphereGeometry(0.155, 24, 18), mb); s.scale.set(1, 1.04, 1.18); g.add(s);
  const vis = new THREE.Mesh(new THREE.SphereGeometry(0.159, 24, 14, -0.9, 1.8, 1.0, 0.7), new THREE.MeshStandardMaterial({ color: 0x0c0d12, roughness: 0.05, metalness: 0.9 })); vis.scale.set(1, 1.04, 1.19); vis.rotation.y = Math.PI / 2; vis.position.y = 0.01; g.add(vis);
  const st = new THREE.Mesh(new THREE.TorusGeometry(0.152, 0.012, 8, 36), new THREE.MeshStandardMaterial({ color: acc, roughness: 0.4 })); st.rotation.y = Math.PI / 2; st.scale.set(1.15, 1.04, 1); g.add(st);
  return g;
}
// Fahrerfigur: Anzug mit Teamfarben, Aufnähern, Kopf mit Haaren; Posen über Gelenkpunkte
function m25driver(o) {
  const g = new THREE.Group(), H = m25hash(o.name || 'x');
  const skinC = o.skin || ['#e8b794', '#d39b73', '#b97a52', '#8a5636', '#6b4029', '#dba983'][H % 6], hairC = o.hair || ['#17120e', '#2c1d13', '#4a3220', '#6a4a2a', '#2a2a2e', '#5b3a21'][(H >>> 3) % 6];
  const M = (c, r, m) => new THREE.MeshStandardMaterial({ color: c, roughness: r == null ? 0.6 : r, metalness: m || 0 });
  const suit = M(o.suit, 0.58), sec = M(o.sec, 0.55), skin = M(skinC, 0.55), dark = M(0x16171c, 0.8), white = M(0xf2f3f6, 0.5), hair = M(hairC, 0.75);
  for (const sx of [-1, 1]) { // Beine + Stiefel
    g.add(m25limb(new THREE.Vector3(sx * 0.1, 0.1, 0), new THREE.Vector3(sx * 0.115, 0.95, 0), 0.09, 0.135, suit));
    const bt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.27), dark); bt.position.set(sx * 0.1, 0.05, 0.06); g.add(bt);
  }
  const pts = [[0.001, 0], [0.2, 0], [0.225, 0.1], [0.205, 0.28], [0.235, 0.46], [0.262, 0.6], [0.23, 0.68], [0.1, 0.72]].map(p => new THREE.Vector2(p[0], p[1]));
  const torso = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), suit); torso.position.y = 0.92; torso.scale.set(1.1, 1, 0.78); g.add(torso);
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.018, 8, 28), white); belt.rotation.x = Math.PI / 2; belt.position.y = 0.97; belt.scale.y = 0.72; g.add(belt);
  const mkDecal = (w, h, fn, x, y, z, ry) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: m25ctex(256, Math.round(256 * h / w), fn), roughness: 0.7, transparent: true })); p.position.set(x, y, z); p.rotation.y = ry || 0; g.add(p); };
  const team = (o.team || 'F').toUpperCase().slice(0, 9);
  mkDecal(0.2, 0.1, (c, w, h) => { c.fillStyle = 'rgba(255,255,255,.96)'; c.fillRect(0, 0, w, h); c.fillStyle = o.suit; c.font = '900 ' + Math.floor(h * 0.62) + 'px "Big Shoulders Display", Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(team, w / 2, h / 2 + 2); }, -0.1, 1.43, 0.19, -0.18);
  mkDecal(0.16, 0.1, (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#e8e8ee'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = '#e8002d'; c.fillRect(0, 0, w * 0.18, h); c.fillStyle = '#16171c'; c.font = '900 ' + Math.floor(h * 0.5) + 'px "Big Shoulders Display", Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('FRITTEN', w * 0.6, h / 2 + 2); }, 0.1, 1.45, 0.19, 0.18);
  mkDecal(0.12, 0.07, (c, w, h) => { c.fillStyle = '#16171c'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd60a'; c.font = '900 ' + Math.floor(h * 0.6) + 'px "Big Shoulders Display", Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('NOVA', w / 2, h / 2 + 2); }, 0.0, 1.2, 0.17, 0);
  // Ärmel + Hände
  const S = sx => new THREE.Vector3(sx * 0.275, 1.54, 0);
  for (const sx of [-1, 1]) { const sh = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), suit); sh.position.copy(S(sx)); g.add(sh); }
  const pose = o.pose || 'cross', pj = {};
  if (pose === 'cross') { pj[-1] = [[-0.34, 1.3, 0.12], [0.07, 1.34, 0.3]]; pj[1] = [[0.34, 1.3, 0.1], [-0.07, 1.4, 0.255]]; }
  else if (pose === 'hips') { pj[-1] = [[-0.43, 1.32, -0.02], [-0.27, 1.1, 0.02]]; pj[1] = [[0.43, 1.32, -0.02], [0.27, 1.1, 0.02]]; }
  else if (pose === 'cup') { pj[-1] = [[-0.3, 1.27, 0.06], [-0.27, 1.02, 0.09]]; pj[1] = [[0.4, 1.4, 0.2], [0.34, 1.62, 0.34]]; }
  else { pj[-1] = [[-0.31, 1.27, 0.05], [-0.28, 1.0, 0.1]]; pj[1] = [[0.31, 1.27, 0.05], [0.28, 1.0, 0.1]]; } // sides
  for (const sx of [-1, 1]) {
    const e = new THREE.Vector3(...pj[sx][0]), w = new THREE.Vector3(...pj[sx][1]);
    g.add(m25limb(S(sx), e, 0.074, 0.066, suit)); g.add(m25limb(e, w, 0.064, 0.056, suit));
    const cuff = m25limb(w.clone().lerp(e, 0.12), w, 0.06, 0.06, sec); g.add(cuff);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), dark); hd.position.copy(w).add(new THREE.Vector3(0, -0.01, 0.01)); g.add(hd);
    const el = new THREE.Mesh(new THREE.SphereGeometry(0.066, 10, 8), suit); el.position.copy(e); g.add(el);
  }
  // Hals, Kragen, Kopf
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.1, 12), skin); neck.position.y = 1.68; g.add(neck);
  const col = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.03, 10, 24), sec); col.rotation.x = Math.PI / 2; col.position.y = 1.64; col.scale.y = 0.8; g.add(col);
  const head = new THREE.Group(); head.position.y = 1.86; head.scale.setScalar(1.22); g.add(head); g.userData.head = head;
  const sk = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 18), skin); sk.scale.set(0.95, 1.18, 1.05); head.add(sk);
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.085, 18, 12), skin); jaw.position.set(0, -0.07, 0.02); jaw.scale.set(0.95, 0.9, 1); head.add(jaw);
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), skin); ear.position.set(sx * 0.098, -0.005, 0); ear.scale.set(0.5, 1, 0.8); head.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), M(0x1a1410, 0.2)); eye.position.set(sx * 0.037, 0.018, 0.092); head.add(eye);
    const wh = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), white); wh.position.set(sx * 0.037, 0.018, 0.085); wh.scale.set(1.2, 0.7, 0.6); head.add(wh);
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.006, 0.01), hair); br.position.set(sx * 0.038, 0.05, 0.094); br.rotation.z = sx * -0.12; head.add(br);
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.05, 8), skin); nose.position.set(0, -0.008, 0.108); nose.rotation.x = Math.PI / 2 - 0.25; head.add(nose);
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.007, 0.01), M(0x6b3a36, 0.6)); mouth.position.set(0, -0.058, 0.098); head.add(mouth);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.106, 24, 14, 0, Math.PI * 2, 0, Math.PI * (o.bald ? 0.34 : 0.56)), hair); cap.scale.set(0.97, 1.2, 1.08); cap.position.y = 0.006; cap.rotation.x = -0.18; head.add(cap);
  if (o.beard) { const bd = new THREE.Mesh(new THREE.SphereGeometry(0.09, 18, 12, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45), M(hairC, 0.9)); bd.scale.set(1, 1.2, 1.1); bd.position.set(0, -0.012, 0.012); head.add(bd); }
  if (o.helm) { const h = m25helmet(o.helm.base, o.helm.acc); h.position.set(pose === 'cup' ? 0.34 : 0.3, pose === 'cup' ? 1.78 : 1.0, 0.16); h.rotation.y = -0.5; g.add(h); }
  const sh = new THREE.Mesh(new THREE.CircleGeometry(0.55, 24), new THREE.MeshBasicMaterial({ map: m25ctex(64, 64, (c, w, h) => { const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,.65)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }), transparent: true, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.01; g.add(sh);
  g.userData.base = g.position.clone(); return g;
}
