// ---- MEGA-Update: neuer Katalog (Skins, Outfits, Haustiere, Begleiter, Emotes, Effekte, VIP, Limited, Secret) + Zeichner ---------------------
// Alles wird prozedural mit Canvas gezeichnet (kein externes Bild). Preise folgen den bestehenden Stufen aus shop2.js (RARS).
const META_ITEMS = [];
const VIP_COL = ['#cd7f32', '#c9d1dc', '#ffd24a', '#7ee8ff'];
RARITY.limited = '#ff9d00'; if (!RAR_ORDER.includes('limited')) RAR_ORDER.push('limited'); if (!RARS.find(r => r.id === 'limited')) RARS.push({ id: 'limited', w: 0, lo: 800000, hi: 3000000 });
const NEWCATS = { skin: ['🧑', 'Skins', 'Skins'], outfit: ['🥼', 'Charakter-Outfits', 'Character outfits'], pet: ['🐾', 'Haustiere', 'Pets'], comp: ['🛸', 'Begleiter', 'Companions'], emote: ['💬', 'Emotes', 'Emotes'], fx: ['✨', 'Spezialeffekte', 'Special effects'] };
Object.keys(NEWCATS).forEach(c => { CAT_ICON[c] = NEWCATS[c][0]; });
Object.assign(SECTIONS, { skins: ['skin', 'outfit'], pets: ['pet', 'comp'], fun: ['emote', 'fx'] });
Object.assign(CAT_SLOTS, { skin: 4, outfit: 4, pet: 3, comp: 3, emote: 3, fx: 3 });
const PALS = [['Crimson', 'Karmesin', '#e8002d', '#15161a', '#ffffff'], ['Cobalt', 'Kobalt', '#2b6fff', '#0e1a3a', '#9ad1ff'], ['Emerald', 'Smaragd', '#14c06a', '#0b2a1b', '#c8ffd9'], ['Solar', 'Solar', '#ffb800', '#2a1a00', '#fff2b0'],
  ['Violet', 'Violett', '#a15cff', '#1d0f3a', '#ffd6ff'], ['Arctic', 'Arktis', '#7ee8ff', '#10303a', '#ffffff'], ['Onyx', 'Onyx', '#23252b', '#e8002d', '#c9ced6'], ['Coral', 'Koralle', '#ff6b6b', '#3a1620', '#ffe0cc'],
  ['Jade', 'Jade', '#27d3b0', '#0a2b26', '#e0fff7'], ['Magma', 'Magma', '#ff5a1f', '#2a0a00', '#ffd23a'], ['Ivory', 'Elfenbein', '#f1ead6', '#3a3326', '#c9a45a'], ['Neon', 'Neon', '#ff2fd0', '#0d0f24', '#27f4d2']];
const STY = {
  skin: [['robot', 'Roboter', 'Robot'], ['astro', 'Astronaut', 'Astronaut'], ['ninja', 'Ninja', 'Ninja'], ['knight', 'Ritter', 'Knight'], ['alien', 'Alien', 'Alien'], ['ghost', 'Geist', 'Ghost'], ['cyber', 'Cyborg', 'Cyborg'], ['viking', 'Wikinger', 'Viking']],
  outfit: [['overall', 'Overall', 'Overall'], ['jacket', 'Bomberjacke', 'Bomber jacket'], ['hoodie', 'Kapuzenpulli', 'Hoodie'], ['armor', 'Rüstung', 'Armour'], ['tux', 'Smoking', 'Tuxedo'], ['space', 'Raumanzug', 'Space suit'], ['gi', 'Kampfsport-Anzug', 'Martial suit'], ['jersey', 'Trikot', 'Jersey']],
  pet: [['dog', 'Hund', 'Dog'], ['cat', 'Katze', 'Cat'], ['fox', 'Fuchs', 'Fox'], ['panda', 'Panda', 'Panda'], ['owl', 'Eule', 'Owl'], ['bunny', 'Hase', 'Bunny'], ['dragon', 'Drache', 'Dragon'], ['penguin', 'Pinguin', 'Penguin']],
  comp: [['drone', 'Drohne', 'Drone'], ['orb', 'Energiekugel', 'Energy orb'], ['minicar', 'Mini-Rennwagen', 'Mini racer'], ['rocket', 'Rakete', 'Rocket'], ['ghost', 'Geisterchen', 'Ghostie'], ['star', 'Sternchen', 'Starling'], ['ufo', 'UFO', 'UFO'], ['spirit', 'Flammengeist', 'Fire spirit']],
  emote: [['🏁', 'Zielflagge', 'Chequered flag'], ['🔥', 'Feuerball', 'Fireball'], ['🎉', 'Konfetti', 'Confetti'], ['😎', 'Coole Brille', 'Cool shades'], ['👏', 'Applaus', 'Applause'], ['💪', 'Muskelspiel', 'Flex'], ['🚀', 'Raketenstart', 'Rocket start'], ['👍', 'Daumen hoch', 'Thumbs up']],
  fx: [['sparks', 'Funkenflug', 'Sparks'], ['flames', 'Flammenmeer', 'Flames'], ['snow', 'Schneefall', 'Snowfall'], ['confetti', 'Konfettiregen', 'Confetti rain'], ['lightning', 'Blitzgewitter', 'Lightning'], ['stars', 'Sternenstaub', 'Stardust'], ['bubbles', 'Blasen', 'Bubbles'], ['petals', 'Blütenwirbel', 'Petal swirl']],
};
const EMO_TXT = { '🏁': 'GG!', '🔥': 'HOT!', '🎉': 'YES!', '😎': 'EASY', '👏': 'WOW', '💪': 'POWER', '🚀': 'GO!', '👍': 'NICE' };
const FIN_R = ['gloss', 'matte', 'metal', 'chrome', 'gold', 'holo'];
const RAR_LINE = [['Schlicht und stilvoll.', 'Simple and stylish.'], ['Mit mattem Finish.', 'With a matte finish.'], ['Metallic-Oberfläche und Glanzlichter.', 'Metallic surface with highlights.'], ['Chrom-Effekt, Funkeln und Aura.', 'Chrome effect, sparkle and aura.'], ['Goldene Akzente und Lichtspiel.', 'Golden accents and light play.'], ['Holografisch, mit leuchtender Aura.', 'Holographic with a glowing aura.']];
const CAT_DESC = {
  skin: ['Avatar-Skin im Stil „{s}“. Zu sehen im Profil, in der Garage und auf dem Ergebnisbildschirm.', 'Avatar skin in “{s}” style. Shown in your profile, garage and results screen.'],
  outfit: ['Charakter-Outfit „{s}“ für deinen Fahrer-Avatar. Rein kosmetisch.', 'Character outfit “{s}” for your driver avatar. Cosmetic only.'],
  pet: ['Dein Haustier ({s}) sitzt neben deinem Avatar im Profil und im Ergebnis.', 'Your pet ({s}) sits next to your avatar in profile and results.'],
  comp: ['Begleiter „{s}“ schwebt neben deinem Avatar und folgt dir überall im Menü.', 'Companion “{s}” floats beside your avatar.'],
  emote: ['Emote „{s}“. Zeige es nach dem Rennen und im Profil. Klicke es im Profil an, um es abzuspielen.', 'Emote “{s}”. Show it after a race and in your profile.'],
  fx: ['Spezialeffekt „{s}“ legt Partikel über deinen Avatar, dein Profil und den Ergebnisbildschirm.', 'Special effect “{s}” layers particles over your avatar, profile and results screen.'],
};
const mkDesc = (cat, sty, ri, extra) => ({ de: CAT_DESC[cat][0].replace('{s}', sty[1]) + ' ' + RAR_LINE[Math.min(5, ri)][0] + (extra ? ' ' + extra[0] : ''), en: CAT_DESC[cat][1].replace('{s}', sty[2]) + ' ' + RAR_LINE[Math.min(5, ri)][1] + (extra ? ' ' + extra[1] : '') });
const rr = (R, lo, hi) => { const st = lo < 100000 ? 500 : lo < 1000000 ? 5000 : 50000; return clamp(Math.round((lo + (hi - lo) * Math.pow(R(), 1.6)) / st) * st, lo, hi); };
function addMeta(it) { it.meta = 1; addItem(it); META_ITEMS.push(it); return it; }
(function buildMeta() {
  const COUNT = { skin: 56, outfit: 56, pet: 48, comp: 40, emote: 40, fx: 40 }, share = [0.34, 0.26, 0.19, 0.11, 0.06, 0.04];
  Object.keys(COUNT).forEach((cat, ci) => {
    const total = COUNT[cat], S = STY[cat], R = mkRng(7000 + ci * 131); let idx = 0;
    share.forEach((sh, ri) => {
      const n = ri === 5 ? total - idx : Math.round(total * sh), lo = RARS[ri].lo, hi = RARS[ri].hi;
      for (let k = 0; k < n && idx < total; k++, idx++) {
        const sty = S[idx % S.length], pal = PALS[(Math.floor(idx / S.length) * 5 + ci * 3 + idx) % PALS.length];
        // eindeutiger Name: Palette + Stil; bei Kollision zählt der Index mit
        const key = idx % S.length + '/' + (Math.floor(idx / S.length) % PALS.length);
        const d = { style: sty[0], pal: [pal[2], pal[3], pal[4]], fin: FIN_R[Math.min(5, ri)], pat: pick(R, ri < 1 ? ['none'] : ['none', 'stripe', 'dots', 'hex']), hi: ri };
        addMeta({ id: 'm_' + cat + '_' + idx, cat, r: RARS[ri].id, p: rr(R, lo, hi), n: { en: pal[0] + ' ' + sty[2], de: pal[1] + ' ' + sty[1] }, d, desc: mkDesc(cat, sty, ri) });
      }
    });
  });
  // Secret: handgefertigte Spitzenstücke (5–25 Mio.), rein kosmetisch
  [['skin', 'ghost', 'Phantom Champion', 'Phantom-Champion', 5500000, ['#e8f0ff', '#1a1f3a', '#7ee8ff'], 'holo'], ['skin', 'astro', 'Golden Astronaut', 'Goldener Astronaut', 9000000, ['#ffd24a', '#3a2a00', '#ffffff'], 'gold'],
    ['outfit', 'armor', 'Obsidian Emperor', 'Obsidian-Kaiser', 7500000, ['#14151a', '#e8002d', '#ffd24a'], 'chrome'], ['outfit', 'tux', 'Platinum Gala', 'Platin-Gala', 12000000, ['#dfe6f0', '#20242c', '#ffffff'], 'chrome'],
    ['pet', 'dragon', 'Aether Dragon', 'Äther-Drache', 15000000, ['#7ee8ff', '#2a0f5c', '#ffd24a'], 'holo'], ['pet', 'fox', 'Aurora Kitsune', 'Aurora-Kitsune', 8000000, ['#ff9df0', '#1d0f3a', '#7ee8ff'], 'holo'],
    ['comp', 'star', 'Supernova Companion', 'Supernova-Begleiter', 10000000, ['#ffd24a', '#2a0a00', '#ffffff'], 'gold'], ['comp', 'orb', 'Singularity Orb', 'Singularitäts-Kugel', 20000000, ['#a15cff', '#05060a', '#27f4d2'], 'holo'],
    ['fx', 'lightning', 'Storm Crown', 'Sturmkrone', 6500000, ['#9ad1ff', '#0a1030', '#ffffff'], 'holo'], ['fx', 'stars', 'Galaxy Trail', 'Galaxie-Spur', 25000000, ['#ff2fd0', '#0d0f24', '#27f4d2'], 'holo'],
    ['emote', '🏁', 'Champion Salute', 'Champions-Gruß', 5000000, ['#ffd24a', '#2a1a00', '#ffffff'], 'gold'], ['emote', '🚀', 'Hyperdrive', 'Hyperantrieb', 11000000, ['#27f4d2', '#0d0f24', '#ff2fd0'], 'holo']].forEach((s, i) => {
    const sty = STY[s[0]].find(x => x[0] === s[1]) || [s[1], s[3], s[2]];
    addMeta({ id: 'm_sec_' + i, cat: s[0], r: 'collector', p: s[4], n: { en: s[2], de: s[3] }, d: { style: s[1], pal: s[5], fin: s[6], pat: 'hex', hi: 6 }, desc: mkDesc(s[0], sty, 5, ['Ein Secret-Gegenstand: extrem selten und ausschließlich kosmetisch.', 'A secret item: extremely rare and cosmetic only.']) });
  });
  // Event-Gegenstände (Limited): nur während des Events kaufbar (Coins im Shop oder Event-Währung im Event-Shop)
  const HATS = { halloween: 'pumpkin', xmas: 'santa', summer: 'sun', easter: 'ears' }, KINDS = [['skin', 'robot'], ['outfit', 'hoodie'], ['pet', 'cat'], ['comp', 'ghost'], ['emote', '🎉'], ['fx', 'snow']];
  EVDEF.forEach((e, ei) => {
    const R = mkRng(9100 + ei * 17);
    KINDS.forEach((k, i) => {
      const fxk = e.id === 'halloween' ? 'sparks' : e.id === 'xmas' ? 'snow' : e.id === 'summer' ? 'bubbles' : 'petals', sty = k[0] === 'fx' ? STY.fx.find(x => x[0] === fxk) : STY[k[0]].find(x => x[0] === k[1]);
      const nm = [[e.en.replace(' event', '') + ' ' + sty[2], e.de.replace('-Event', '') + ' ' + sty[1]]][0];
      addMeta({ id: 'm_ev_' + e.id + '_' + i, cat: k[0], r: 'limited', p: rr(R, 800000, 3000000), tk: 150 + i * 60, ev: e.id, n: { en: nm[0], de: nm[1] }, d: { style: sty[0], pal: e.pal.slice(), fin: 'holo', pat: 'stripe', hi: 5, hat: HATS[e.id] }, desc: mkDesc(k[0], sty, 4, ['Limitiertes Event-Item, nur während „' + e.de + '“ erhältlich.', 'Limited event item, only available during “' + e.en + '”.']) });
    });
  });
  // Wochenbelohnungen (exklusiv über wöchentliche Missionen)
  for (let i = 0; i < 12; i++) { const cat = ['skin', 'outfit', 'pet', 'comp', 'emote', 'fx'][i % 6], S = STY[cat], sty = S[(i * 3 + 1) % S.length], pal = PALS[(i * 5 + 2) % PALS.length], R = mkRng(9500 + i);
    addMeta({ id: 'm_wk_' + i, cat, r: i % 3 === 0 ? 'legendary' : 'epic', p: rr(R, 500000, 1500000), weekly: 1, n: { en: 'Weekly ' + pal[0] + ' ' + sty[2], de: 'Wochen-' + pal[1] + ' ' + sty[1] }, d: { style: sty[0], pal: [pal[2], pal[3], pal[4]], fin: 'gold', pat: 'stripe', hi: 4 }, desc: mkDesc(cat, sty, 4, ['Exklusive Belohnung für abgeschlossene Wochenmissionen.', 'Exclusive reward for completing all weekly quests.']) }); }
  // VIP-Gegenstände: je Stufe sechs Stück; Kauf und Ausrüsten erst ab der jeweiligen VIP-Stufe
  [['bronze', 'Bronze', 1], ['silver', 'Silber', 2], ['gold', 'Gold', 3], ['diamond', 'Diamond', 4]].forEach((v, vi) => {
    const col = VIP_COL[vi], R = mkRng(9700 + vi);
    ['skin', 'pet', 'comp', 'emote', 'fx', 'outfit'].forEach((cat, i) => { const S = STY[cat], sty = S[(vi * 2 + i) % S.length], ri = Math.min(5, 2 + vi);
      addMeta({ id: 'm_vip_' + v[0] + '_' + i, cat, r: RARS[ri].id, p: rr(R, RARS[ri].lo, RARS[ri].hi), vip: v[2], daily: 1, n: { en: 'VIP ' + v[1] + ' ' + sty[2], de: 'VIP ' + v[1] + ' ' + sty[1] }, d: { style: sty[0], pal: [col, '#15161a', '#ffffff'], fin: vi > 1 ? 'gold' : 'chrome', pat: 'hex', hi: ri, aura: 1 }, desc: mkDesc(cat, sty, ri, ['Nur für Spieler ab ' + v[1].replace('Silber', 'Silber') + ' (VIP-Stufe ' + v[2] + ').', 'For players from VIP ' + v[1] + ' upwards.']) }); });
    addMeta({ id: 'm_vipf_' + v[0], cat: 'frame', r: RARS[Math.min(5, 2 + vi)].id, p: 200000 * (vi + 1), vip: v[2], n: { en: 'VIP ' + v[1] + ' frame', de: 'VIP-' + v[1] + '-Rahmen' }, d: { col, style: vi > 1 ? 'glow' : 'solid' }, desc: { de: 'Exklusiver Profilrahmen für VIP ' + v[1] + '.', en: 'Exclusive profile frame for VIP ' + v[1] + '.' } });
  });
})();
const itemDesc = it => (it.desc && (it.desc[LANG] || it.desc.en || it.desc.de)) || MZ('Kosmetischer Gegenstand ohne Spielvorteil.', 'Cosmetic item with no gameplay advantage.');
// ---- Zeichner -----------------------------------------------------------------------------------------------------------------------------------
const alpha = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
function finFill(g, x0, y0, x1, y1, c, fin, t) {
  if (fin === 'matte' || fin === 'gloss') { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, c); gr.addColorStop(1, fin === 'gloss' ? alpha('#000000', 0.35) : c); g.fillStyle = fin === 'gloss' ? c : c; return; }
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  if (fin === 'metal') { gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.35, c); gr.addColorStop(1, '#222'); }
  else if (fin === 'chrome') { gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.3, c); gr.addColorStop(0.5, '#111'); gr.addColorStop(0.7, c); gr.addColorStop(1, '#fff'); }
  else if (fin === 'gold') { gr.addColorStop(0, '#fff4b0'); gr.addColorStop(0.4, '#d4af37'); gr.addColorStop(0.7, c); gr.addColorStop(1, '#8a6a10'); }
  else { const h = ((t || 0) * 60) % 360; gr.addColorStop(0, `hsl(${h},90%,65%)`); gr.addColorStop(0.5, c); gr.addColorStop(1, `hsl(${(h + 120) % 360},90%,60%)`); }
  g.fillStyle = gr;
}
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function pattern(g, d, x, y, w, h, t) { if (!d.pat || d.pat === 'none') return; g.save(); g.globalAlpha = 0.35; g.fillStyle = d.pal[2]; if (d.pat === 'stripe') for (let i = 0; i < 5; i++) g.fillRect(x + w * 0.1 + i * w * 0.2, y, w * 0.07, h); else if (d.pat === 'dots') for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(x + w * (0.15 + i * 0.23), y + h * (0.15 + j * 0.23), w * 0.04, 0, 6.3); g.fill(); } else { g.strokeStyle = d.pal[2]; g.lineWidth = 1; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(x, y + i * h / 5); g.lineTo(x + w, y + i * h / 5 + h * 0.1); g.stroke(); } } g.restore(); }
function hatOf(g, kind, cx, ty, s) {
  if (kind === 'santa') { g.fillStyle = '#e8002d'; g.beginPath(); g.moveTo(cx - s * 0.3, ty); g.quadraticCurveTo(cx, ty - s * 0.55, cx + s * 0.3, ty - s * 0.05); g.lineTo(cx + s * 0.3, ty); g.fill(); g.fillStyle = '#fff'; g.fillRect(cx - s * 0.33, ty - s * 0.03, s * 0.66, s * 0.08); g.beginPath(); g.arc(cx + s * 0.3, ty - s * 0.06, s * 0.06, 0, 6.3); g.fill(); }
  else if (kind === 'pumpkin') { g.fillStyle = '#ff7a1a'; g.beginPath(); g.ellipse(cx, ty - s * 0.08, s * 0.22, s * 0.16, 0, 0, 6.3); g.fill(); g.fillStyle = '#2a7a1a'; g.fillRect(cx - 2, ty - s * 0.28, 4, s * 0.1); }
  else if (kind === 'sun') { g.fillStyle = '#ffd24a'; g.beginPath(); g.ellipse(cx, ty, s * 0.4, s * 0.07, 0, 0, 6.3); g.fill(); g.beginPath(); g.arc(cx, ty, s * 0.2, Math.PI, 0); g.fill(); }
  else if (kind === 'ears') { g.fillStyle = '#ffb3d9'; [-1, 1].forEach(sg => { g.beginPath(); g.ellipse(cx + sg * s * 0.12, ty - s * 0.2, s * 0.06, s * 0.2, sg * 0.2, 0, 6.3); g.fill(); }); }
}
function pSkin(g, cx, cy, s, it, t, helm) {
  const d = it ? it.d : { style: 'robot', pal: [helm.base || helm.main || '#e8002d', '#15161a', helm.acc || '#fff'], fin: 'gloss', pat: 'none', hi: 0 }, [c1, c2, c3] = d.pal;
  g.save(); g.translate(cx, cy);
  g.fillStyle = c2; g.beginPath(); g.ellipse(0, s * 0.46, s * 0.46, s * 0.26, 0, Math.PI, 0); g.fill();      // Schultern
  g.fillStyle = c3; g.fillRect(-s * 0.06, s * 0.28, s * 0.12, s * 0.12);
  const R = s * 0.34; finFill(g, -R, -R, R, R, c1, d.fin, t); g.beginPath(); g.arc(0, 0, R, 0, 6.3); g.fill();
  if (d.style === 'ghost') { g.fillStyle = alpha('#ffffff', 0.9); g.beginPath(); g.arc(0, -s * 0.02, R, Math.PI, 0); for (let i = 0; i <= 6; i++) g.lineTo(R - i * R / 3, s * 0.38 + (i % 2 ? s * 0.06 : 0)); g.fill(); g.fillStyle = '#111'; [-1, 1].forEach(sg => { g.beginPath(); g.ellipse(sg * R * 0.35, -s * 0.03, s * 0.05, s * 0.08, 0, 0, 6.3); g.fill(); }); g.restore(); return; }
  if (d.style === 'viking') { g.fillStyle = '#e8e0c8'; [-1, 1].forEach(sg => { g.beginPath(); g.moveTo(sg * R * 0.9, -R * 0.4); g.quadraticCurveTo(sg * R * 1.6, -R * 0.5, sg * R * 1.3, -R * 1.4); g.quadraticCurveTo(sg * R * 1.25, -R * 0.7, sg * R * 0.6, -R * 0.5); g.fill(); }); }
  if (d.style === 'knight') { g.fillStyle = c3; g.beginPath(); g.moveTo(0, -R); g.quadraticCurveTo(R * 0.6 + Math.sin(t * 4) * 3, -R * 1.5, R * 0.3, -R * 1.7); g.quadraticCurveTo(R * 0.1, -R * 1.3, -R * 0.1, -R); g.fill(); }
  if (d.style === 'robot' || d.style === 'cyber') { g.strokeStyle = c3; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -R); g.lineTo(0, -R * 1.45); g.stroke(); g.fillStyle = d.style === 'cyber' ? '#27f4d2' : '#ff4d6d'; g.beginPath(); g.arc(0, -R * 1.5, s * 0.05 + Math.sin(t * 6) * 1.5, 0, 6.3); g.fill(); }
  if (d.style === 'alien') { g.fillStyle = c1; [-1, 1].forEach(sg => { g.beginPath(); g.ellipse(sg * R * 0.45, -R * 1.1, s * 0.04, s * 0.14, sg * 0.4, 0, 6.3); g.fill(); }); }
  pattern(g, d, -R, -R, R * 2, R * 1.3, t);
  // Visier
  if (d.style === 'astro') { g.fillStyle = alpha('#0a0f1a', 0.92); g.beginPath(); g.ellipse(0, 0, R * 0.78, R * 0.6, 0, 0, 6.3); g.fill(); g.fillStyle = alpha('#ffffff', 0.22); g.beginPath(); g.ellipse(-R * 0.25, -R * 0.2, R * 0.28, R * 0.12, -0.5, 0, 6.3); g.fill(); }
  else if (d.style === 'ninja') { g.fillStyle = c2; g.fillRect(-R, -R * 0.05, R * 2, R * 0.55); g.fillStyle = '#f4d6b0'; g.fillRect(-R * 0.7, R * 0.02, R * 1.4, R * 0.18); g.fillStyle = '#111'; [-1, 1].forEach(sg => g.fillRect(sg * R * 0.32 - R * 0.14, R * 0.07, R * 0.28, R * 0.07)); g.fillStyle = c3; g.fillRect(-R, -R * 0.45, R * 2, R * 0.16); }
  else if (d.style === 'alien') { g.fillStyle = '#05060a'; [-1, 1].forEach(sg => { g.beginPath(); g.ellipse(sg * R * 0.38, 0, R * 0.3, R * 0.45, sg * 0.5, 0, 6.3); g.fill(); }); }
  else if (d.style === 'knight') { g.fillStyle = '#0a0a0e'; g.fillRect(-R * 0.6, -R * 0.1, R * 1.2, R * 0.1); g.fillRect(-R * 0.05, -R * 0.1, R * 0.1, R * 0.7); }
  else { g.fillStyle = d.style === 'cyber' ? alpha('#27f4d2', 0.85) : alpha('#0a0f1a', 0.92); rrect(g, -R * 0.78, -R * 0.28, R * 1.56, R * 0.5, R * 0.2); g.fill(); g.fillStyle = alpha('#fff', 0.25); g.fillRect(-R * 0.6, -R * 0.22, R * 0.5, R * 0.07); }
  if (d.hat) hatOf(g, d.hat, 0, -R * 0.85, s);
  g.restore();
}
function pOutfit(g, cx, cy, s, it, t, suit) {
  const d = it ? it.d : { style: 'overall', pal: [suit && suit.main || '#e8002d', suit && suit.sec || '#15161a', suit && suit.acc || '#fff'], fin: 'gloss', pat: 'none', hi: 0 }, [c1, c2, c3] = d.pal, st = d.style;
  g.save(); g.translate(cx, cy); const bob = Math.sin(t * 2) * s * 0.01;
  g.fillStyle = '#c9ced6'; g.beginPath(); g.arc(0, -s * 0.34 + bob, s * 0.11, 0, 6.3); g.fill();                                // Kopf (Helm)
  if (st === 'space') { g.strokeStyle = alpha('#fff', 0.7); g.lineWidth = 2; g.beginPath(); g.arc(0, -s * 0.34 + bob, s * 0.15, 0, 6.3); g.stroke(); }
  g.fillStyle = c2; [-1, 1].forEach(sg => rrect(g, sg * s * 0.1 - s * 0.055, s * 0.12, s * 0.11, s * 0.34, s * 0.04) || g.fill());      // Beine
  g.fillStyle = '#111'; [-1, 1].forEach(sg => g.fillRect(sg * s * 0.1 - s * 0.07, s * 0.44, s * 0.14, s * 0.06));
  finFill(g, -s * 0.2, -s * 0.2, s * 0.2, s * 0.2, c1, d.fin, t); rrect(g, -s * 0.2, -s * 0.22 + bob, s * 0.4, s * 0.38, s * 0.07); g.fill();      // Torso
  g.fillStyle = c2; [-1, 1].forEach(sg => { g.save(); g.translate(sg * s * 0.24, -s * 0.12 + bob); g.rotate(sg * (0.25 + Math.sin(t * 3) * 0.04)); rrect(g, -s * 0.05, 0, s * 0.1, s * 0.3, s * 0.04); g.fill(); g.fillStyle = c3; g.beginPath(); g.arc(0, s * 0.32, s * 0.05, 0, 6.3); g.fill(); g.fillStyle = c2; g.restore(); });
  g.fillStyle = c3; g.fillRect(-s * 0.2, s * 0.08, s * 0.4, s * 0.05);                                                                    // Gürtel
  if (st === 'hoodie') { g.fillStyle = c2; g.beginPath(); g.arc(0, -s * 0.22 + bob, s * 0.13, 0, Math.PI); g.fill(); } if (st === 'tux') { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -s * 0.2); g.lineTo(s * 0.07, s * 0.1); g.lineTo(-s * 0.07, s * 0.1); g.fill(); g.fillStyle = '#e8002d'; g.fillRect(-s * 0.04, -s * 0.2, s * 0.08, s * 0.04); }
  if (st === 'armor') { g.fillStyle = c3; [-1, 1].forEach(sg => { g.beginPath(); g.arc(sg * s * 0.22, -s * 0.18 + bob, s * 0.08, 0, 6.3); g.fill(); }); } if (st === 'jersey' || st === 'overall') { g.fillStyle = c3; g.font = '800 ' + Math.round(s * 0.16) + 'px "Big Shoulders Display",Impact,sans-serif'; g.textAlign = 'center'; g.fillText(st === 'jersey' ? '7' : '', 0, -s * 0.02); }
  pattern(g, d, -s * 0.2, -s * 0.2, s * 0.4, s * 0.38, t); g.restore();
}
const PET_COL = { dog: ['#c9a074', '#8a6a4a'], cat: ['#b3b8c4', '#6d7384'], fox: ['#ff8a2a', '#fff3e0'], panda: ['#f4f4f4', '#15161a'], owl: ['#a07a50', '#e8d6b0'], bunny: ['#f2ece4', '#ffb3c0'], dragon: ['#27c06a', '#ffd24a'], penguin: ['#1b2230', '#f4f4f4'] };
function pPet(g, cx, cy, s, it, t) {
  const d = it.d, sp = d.style, [c1, c2, c3] = d.pal, bp = PET_COL[sp] || PET_COL.dog, bob = Math.abs(Math.sin(t * 3)) * s * 0.03; g.save(); g.translate(cx, cy - bob);
  const body = d.hi >= 2 ? c1 : bp[0], belly = d.hi >= 2 ? c3 : bp[1];
  if (d.hi >= 4) { g.fillStyle = alpha(c3, 0.5); [-1, 1].forEach(sg => { g.beginPath(); g.moveTo(sg * s * 0.1, s * 0.0); g.quadraticCurveTo(sg * s * 0.55, -s * 0.35 + Math.sin(t * 6) * s * 0.04, sg * s * 0.45, s * 0.1); g.quadraticCurveTo(sg * s * 0.25, s * 0.08, sg * s * 0.1, s * 0.08); g.fill(); }); }
  g.fillStyle = body; g.beginPath(); g.ellipse(0, s * 0.18, s * 0.26, s * 0.22, 0, 0, 6.3); g.fill(); g.fillStyle = belly; g.beginPath(); g.ellipse(0, s * 0.22, s * 0.15, s * 0.14, 0, 0, 6.3); g.fill();
  g.fillStyle = body; g.beginPath(); g.arc(0, -s * 0.08, s * 0.22, 0, 6.3); g.fill();                                                               // Kopf
  const ear = (sg, h, w, fill) => { g.fillStyle = fill; g.beginPath(); g.ellipse(sg * s * 0.13, -s * 0.28, w, h, sg * 0.2, 0, 6.3); g.fill(); };
  if (sp === 'bunny') { ear(-1, s * 0.2, s * 0.05, body); ear(1, s * 0.2, s * 0.05, body); } else if (sp === 'cat' || sp === 'fox' || sp === 'dragon') [-1, 1].forEach(sg => { g.fillStyle = sp === 'fox' ? '#3a2410' : body; g.beginPath(); g.moveTo(sg * s * 0.06, -s * 0.24); g.lineTo(sg * s * 0.22, -s * 0.2); g.lineTo(sg * s * 0.17, -s * 0.4); g.fill(); });
  else if (sp === 'panda' || sp === 'dog') [-1, 1].forEach(sg => { g.fillStyle = bp[1]; g.beginPath(); g.ellipse(sg * s * 0.19, sp === 'dog' ? -s * 0.1 : -s * 0.26, s * 0.07, sp === 'dog' ? s * 0.13 : s * 0.07, 0, 0, 6.3); g.fill(); }); else if (sp === 'owl') [-1, 1].forEach(sg => { g.fillStyle = body; g.beginPath(); g.moveTo(sg * s * 0.05, -s * 0.28); g.lineTo(sg * s * 0.2, -s * 0.22); g.lineTo(sg * s * 0.2, -s * 0.38); g.fill(); });
  if (sp === 'panda') { g.fillStyle = '#15161a'; [-1, 1].forEach(sg => { g.beginPath(); g.ellipse(sg * s * 0.09, -s * 0.09, s * 0.06, s * 0.08, sg * 0.3, 0, 6.3); g.fill(); }); }
  g.fillStyle = '#fff'; [-1, 1].forEach(sg => { g.beginPath(); g.arc(sg * s * 0.08, -s * 0.1, s * 0.045, 0, 6.3); g.fill(); }); g.fillStyle = '#111'; [-1, 1].forEach(sg => { g.beginPath(); g.arc(sg * s * 0.08 + Math.sin(t) * 1.5, -s * 0.1, s * 0.022, 0, 6.3); g.fill(); });
  g.fillStyle = sp === 'penguin' || sp === 'owl' ? '#ffb020' : '#222'; g.beginPath(); if (sp === 'penguin' || sp === 'owl') { g.moveTo(-s * 0.04, -s * 0.03); g.lineTo(s * 0.04, -s * 0.03); g.lineTo(0, s * 0.03); g.fill(); } else { g.arc(0, -s * 0.02, s * 0.025, 0, 6.3); g.fill(); }
  g.strokeStyle = body; g.lineWidth = s * 0.07; g.lineCap = 'round'; g.beginPath(); g.moveTo(s * 0.22, s * 0.25); g.quadraticCurveTo(s * 0.38, s * 0.1 + Math.sin(t * 5) * s * 0.05, s * 0.3, -s * 0.02); g.stroke();   // Schwanz
  if (d.hi >= 1 && d.hi < 3) { g.fillStyle = c1; g.beginPath(); g.moveTo(0, s * 0.07); g.lineTo(-s * 0.1, s * 0.02); g.lineTo(-s * 0.1, s * 0.12); g.fill(); g.beginPath(); g.moveTo(0, s * 0.07); g.lineTo(s * 0.1, s * 0.02); g.lineTo(s * 0.1, s * 0.12); g.fill(); }
  if (d.hi >= 3) { g.fillStyle = '#ffd24a'; g.beginPath(); g.moveTo(-s * 0.12, -s * 0.28); g.lineTo(-s * 0.12, -s * 0.38); g.lineTo(-s * 0.06, -s * 0.32); g.lineTo(0, -s * 0.42); g.lineTo(s * 0.06, -s * 0.32); g.lineTo(s * 0.12, -s * 0.38); g.lineTo(s * 0.12, -s * 0.28); g.fill(); }
  if (d.hat) hatOf(g, d.hat, 0, -s * 0.3, s); g.restore();
}
function pComp(g, cx, cy, s, it, t) {
  const d = it.d, sp = d.style, [c1, c2, c3] = d.pal, y = cy + Math.sin(t * 2.4) * s * 0.05; g.save(); g.translate(cx, y);
  const glow = g.createRadialGradient(0, 0, 2, 0, 0, s * 0.4); glow.addColorStop(0, alpha(c1, 0.45)); glow.addColorStop(1, alpha(c1, 0)); g.fillStyle = glow; g.fillRect(-s * 0.4, -s * 0.4, s * 0.8, s * 0.8);
  finFill(g, -s * 0.2, -s * 0.2, s * 0.2, s * 0.2, c1, d.fin, t);
  if (sp === 'drone') { g.fillRect(-s * 0.16, -s * 0.05, s * 0.32, s * 0.1); [-1, 1].forEach(sg => { g.fillStyle = c3; g.fillRect(sg * s * 0.22 - s * 0.1, -s * 0.12, s * 0.2 * Math.abs(Math.cos(t * 30)) + 3, 3); g.fillStyle = c1; }); g.fillStyle = '#111'; g.beginPath(); g.arc(0, 0, s * 0.045, 0, 6.3); g.fill(); g.fillStyle = '#27f4d2'; g.beginPath(); g.arc(0, 0, s * 0.02, 0, 6.3); g.fill(); }
  else if (sp === 'orb') { g.beginPath(); g.arc(0, 0, s * 0.16, 0, 6.3); g.fill(); g.strokeStyle = c3; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 0, s * 0.24, s * 0.07, t * 2, 0, 6.3); g.stroke(); g.fillStyle = alpha('#fff', 0.5); g.beginPath(); g.arc(-s * 0.05, -s * 0.06, s * 0.04, 0, 6.3); g.fill(); }
  else if (sp === 'minicar') { rrect(g, -s * 0.2, -s * 0.04, s * 0.4, s * 0.1, s * 0.04); g.fill(); g.fillStyle = c3; g.fillRect(-s * 0.04, -s * 0.1, s * 0.1, s * 0.07); g.fillStyle = '#111'; [-1, 1].forEach(sg => { g.beginPath(); g.arc(sg * s * 0.12, s * 0.07, s * 0.045, 0, 6.3); g.fill(); }); }
  else if (sp === 'rocket') { g.save(); g.rotate(-0.6); g.beginPath(); g.ellipse(0, 0, s * 0.07, s * 0.18, 0, 0, 6.3); g.fill(); g.fillStyle = c3; g.beginPath(); g.moveTo(-s * 0.07, s * 0.08); g.lineTo(-s * 0.15, s * 0.18); g.lineTo(-s * 0.04, s * 0.14); g.fill(); g.beginPath(); g.moveTo(s * 0.07, s * 0.08); g.lineTo(s * 0.15, s * 0.18); g.lineTo(s * 0.04, s * 0.14); g.fill(); g.fillStyle = '#ffb020'; g.beginPath(); g.moveTo(-s * 0.04, s * 0.18); g.lineTo(0, s * 0.18 + s * 0.1 + Math.random() * s * 0.05); g.lineTo(s * 0.04, s * 0.18); g.fill(); g.restore(); }
  else if (sp === 'ghost') { g.fillStyle = alpha('#ffffff', 0.92); g.beginPath(); g.arc(0, -s * 0.02, s * 0.13, Math.PI, 0); for (let i = 0; i <= 4; i++) g.lineTo(s * 0.13 - i * s * 0.065, s * 0.13 + (i % 2 ? s * 0.04 : 0)); g.fill(); g.fillStyle = '#111'; [-1, 1].forEach(sg => { g.beginPath(); g.arc(sg * s * 0.05, -s * 0.03, s * 0.025, 0, 6.3); g.fill(); }); }
  else if (sp === 'star') { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? s * 0.08 : s * 0.19, a = i * Math.PI / 5 - Math.PI / 2 + t; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); }
  else if (sp === 'ufo') { g.beginPath(); g.ellipse(0, 0, s * 0.22, s * 0.07, 0, 0, 6.3); g.fill(); g.fillStyle = alpha(c3, 0.8); g.beginPath(); g.arc(0, -s * 0.03, s * 0.09, Math.PI, 0); g.fill(); g.fillStyle = '#ffd24a'; for (let i = -1; i <= 1; i++) { g.beginPath(); g.arc(i * s * 0.12, s * 0.02, 3, 0, 6.3); g.fill(); } }
  else { g.beginPath(); g.moveTo(0, -s * 0.22); g.quadraticCurveTo(s * 0.2, -s * 0.02, s * 0.1, s * 0.14); g.quadraticCurveTo(0, s * 0.2, -s * 0.1, s * 0.14); g.quadraticCurveTo(-s * 0.2, -s * 0.02, 0, -s * 0.22); g.fill(); g.fillStyle = c3; g.beginPath(); g.ellipse(0, s * 0.06, s * 0.05, s * 0.08, 0, 0, 6.3); g.fill(); g.fillStyle = '#111'; [-1, 1].forEach(sg => { g.beginPath(); g.arc(sg * s * 0.04, 0, s * 0.015, 0, 6.3); g.fill(); }); }
  if (d.hat) hatOf(g, d.hat, 0, -s * 0.2, s * 0.8); g.restore();
}
function pEmote(g, cx, cy, s, it, t, w) {
  const d = it.d, [c1, c2, c3] = d.pal, sc = 1 + Math.sin(t * 5) * 0.06; g.save(); g.translate(cx, cy); g.scale(sc, sc); g.rotate(Math.sin(t * 3) * 0.05);
  finFill(g, -s * 0.4, -s * 0.3, s * 0.4, s * 0.3, c1, d.fin === 'gloss' ? 'metal' : d.fin, t); rrect(g, -s * 0.38, -s * 0.28, s * 0.76, s * 0.5, s * 0.14); g.fill(); g.strokeStyle = c3; g.lineWidth = 3; g.stroke();
  g.beginPath(); g.moveTo(-s * 0.1, s * 0.22); g.lineTo(-s * 0.18, s * 0.34); g.lineTo(s * 0.02, s * 0.22); g.fillStyle = c1; g.fill();
  g.font = Math.round(s * 0.26) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(d.style, -s * 0.16, -s * 0.05); g.fillStyle = c2; g.font = '800 ' + Math.round(s * 0.17) + 'px "Big Shoulders Display",Impact,sans-serif'; g.fillText(EMO_TXT[d.style] || 'GG', s * 0.14, -s * 0.03); if (d.hat) hatOf(g, d.hat, -s * 0.2, -s * 0.28, s * 0.5); g.restore();
}
function pFx(g, w, h, d, t, n) {
  const k = d.style, [c1, c2, c3] = d.pal, cnt = n || 26 + (d.hi || 0) * 8; g.save();
  for (let i = 0; i < cnt; i++) {
    const R = mkRng(i * 977 + 13), sp = 0.4 + R() * 0.9, ph = R(), x0 = R() * w, tt = ((t * sp * 0.35 + ph) % 1), col = [c1, c2, c3][i % 3];
    if (k === 'snow' || k === 'bubbles' || k === 'petals') { const x = x0 + Math.sin(t * 2 + i) * w * 0.04, y = tt * h; g.fillStyle = k === 'bubbles' ? alpha(col, 0.35) : col; g.beginPath(); if (k === 'petals') g.ellipse(x, y, 4, 2, t * 3 + i, 0, 6.3); else g.arc(x, y, k === 'bubbles' ? 3 + R() * 6 : 1.5 + R() * 2.5, 0, 6.3); g.fill(); if (k === 'bubbles') { g.strokeStyle = alpha('#fff', 0.5); g.stroke(); } }
    else if (k === 'sparks' || k === 'flames') { const x = x0, y = h - tt * h * 0.9; g.fillStyle = alpha(k === 'flames' ? (i % 2 ? '#ff7a00' : '#ffd23a') : col, 1 - tt); g.beginPath(); g.arc(x + Math.sin(tt * 9 + i) * 6, y, (k === 'flames' ? 4 : 1.8) * (1 - tt) + 0.6, 0, 6.3); g.fill(); }
    else if (k === 'confetti') { const x = x0, y = tt * h; g.save(); g.translate(x, y); g.rotate(t * 4 + i); g.fillStyle = col; g.fillRect(-3, -1.5, 6, 3); g.restore(); }
    else if (k === 'stars') { const x = x0, y = R() * h, a = 0.5 + 0.5 * Math.sin(t * 4 + i); g.fillStyle = alpha(col, a); g.beginPath(); for (let j = 0; j < 8; j++) { const r = j % 2 ? 1 : 3.5; g.lineTo(x + Math.cos(j * Math.PI / 4) * r, y + Math.sin(j * Math.PI / 4) * r); } g.fill(); }
    else if (k === 'lightning' && i < 5 && Math.sin(t * 8 + i * 2.1) > 0.7) { g.strokeStyle = alpha(i % 2 ? c3 : c1, 0.9); g.lineWidth = 2; g.beginPath(); let x = x0, y = 0; g.moveTo(x, y); while (y < h) { x += (R() - 0.5) * 24; y += 16; g.lineTo(x, y); } g.stroke(); }
  }
  g.restore();
}
function pAura(g, w, h, col, hi, t) { if (hi < 3) return; const r = Math.min(w, h) * (0.42 + Math.sin(t * 3) * 0.015), gr = g.createRadialGradient(w / 2, h / 2, r * 0.5, w / 2, h / 2, r * 1.2); gr.addColorStop(0, alpha(col, 0)); gr.addColorStop(0.7, alpha(col, 0.18 + 0.04 * hi)); gr.addColorStop(1, alpha(col, 0)); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
function metaPaint(g, w, h, it, t) {
  const col = RARITY[it.r] || '#9aa3b2', hi = it.d.hi == null ? 0 : it.d.hi, s = Math.min(w, h * 1.15);
  const bg = g.createRadialGradient(w / 2, h * 0.55, 4, w / 2, h / 2, w * 0.75); bg.addColorStop(0, alpha(col, 0.3 + hi * 0.04)); bg.addColorStop(1, '#0d0f14'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  pAura(g, w, h, col, hi, t);
  const c = it.cat; if (c === 'skin') pSkin(g, w / 2, h * 0.5, s * 0.8, it, t); else if (c === 'outfit') pOutfit(g, w / 2, h * 0.5, s * 0.95, it, t); else if (c === 'pet') pPet(g, w / 2, h * 0.52, s * 0.85, it, t);
  else if (c === 'comp') pComp(g, w / 2, h * 0.5, s * 0.95, it, t); else if (c === 'emote') pEmote(g, w / 2, h * 0.5, s * 0.95, it, t); else if (c === 'fx') { pSkin(g, w / 2, h * 0.55, s * 0.5, null, t, eco().helm); pFx(g, w, h, it.d, t); }
}
function metaThumb(it, w, t) {
  w = w || 150; const h = Math.round(w * 0.8), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); metaPaint(g, w, h, it, t || 0.6); return c;
}
// animierte Vorschau: zeichnet, solange das Canvas im Dokument hängt
function metaAnimate(cv, it, fn) { const g = cv.getContext('2d'), t0 = performance.now(); const tick = now => { if (!cv.isConnected) return; const t = (now - t0) / 1000; g.clearRect(0, 0, cv.width, cv.height); (fn || ((g2, w, h, tt) => metaPaint(g2, w, h, it, tt)))(g, cv.width, cv.height, t); requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
// ---- Avatar-Karte: ausgerüstete Skins, Outfit, Haustier, Begleiter, Effekt, Rahmen --------------------------------------------------------------------
const eqIt = c => { const id = ecoX().eq[c]; return id && CAT[id] && owns(id) ? CAT[id] : null; };
function drawAvatar(g, w, h, t, o) {
  o = o || {}; const x = ecoX(), tier = vipTier(), s = Math.min(w, h * 1.2), skin = eqIt('skin'), out = eqIt('outfit'), pet = eqIt('pet'), comp = eqIt('comp'), fx = eqIt('fx'), fr = x.eq.frame && CAT[x.eq.frame] && owns(x.eq.frame) ? CAT[x.eq.frame] : null;
  const bg = g.createLinearGradient(0, 0, w, h); const bgs = [['#1a1d29', '#0d0f14'], ['#2a0f1a', '#0d0f14'], ['#0f2a2a', '#0d0f14'], ['#1d0f3a', '#0d0f14'], ['#2a2a0f', '#0d0f14']][meta().prof.bg % 5]; bg.addColorStop(0, bgs[0]); bg.addColorStop(1, bgs[1]); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  if (fx) pFx(g, w, h, fx.d, t, 18);
  const kit = (typeof eco === 'function' ? eco() : {}).helm || {};
  if (out) pOutfit(g, w * 0.5, h * 0.62, s * 0.8, out, t); else { const sc = ecoX().suit; pOutfit(g, w * 0.5, h * 0.62, s * 0.8, null, t, sc ? { main: sc.main, sec: sc.sec, acc: sc.acc } : null); }
  pSkin(g, w * 0.5, h * 0.3, s * 0.52, skin, t, kit);
  if (pet) pPet(g, w * 0.2, h * 0.76, s * 0.46, pet, t + 1); if (comp) pComp(g, w * 0.82, h * 0.28, s * 0.4, comp, t);
  if (fx) pFx(g, w, h, fx.d, t, 10);
  if (fr) { g.lineWidth = 6; g.strokeStyle = fr.d.col; if (fr.d.style === 'dashed') g.setLineDash([10, 6]); if (fr.d.style === 'glow') { g.shadowColor = fr.d.col; g.shadowBlur = 14; } g.strokeRect(3, 3, w - 6, h - 6); g.setLineDash([]); g.shadowBlur = 0; }
}
function avatarCanvas(w, h, animate) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); drawAvatar(g, w, h, 0.5); if (animate) metaAnimate(c, null, (g2, ww, hh, t) => drawAvatar(g2, ww, hh, t)); return c; }
const nameCol = () => { const t = vipTier(); return t ? VIP_T[t - 1].col : ''; };
