// ---- Update 5.0 · Teil 2: Möbel-Katalog, Sim-Rig, Menüs, Einrichtungsmodus, Simulator, Garage, Frame-Logik ---------------------------------------
const OWHF = {}; const owhCATS = [['sofa', '🛋', 'Sofas', 'Sofas'], ['tv', '📺', 'TV & Medien', 'TV & media'], ['bed', '🛏', 'Betten', 'Beds'], ['desk', '🖥', 'Schreibtische', 'Desks'], ['light', '💡', 'Beleuchtung', 'Lighting'], ['pic', '🖼', 'Bilder', 'Pictures'], ['rug', '🟫', 'Teppiche', 'Rugs'], ['deco', '🪴', 'Dekoration', 'Decor'], ['kit', '🍽', 'Küche & Essen', 'Kitchen & dining'], ['sim', '🏎', 'Simracing', 'Simracing']];
function owhF(id, cat, de, en, p, col, pl, parts) { OWHF[id] = { id, cat, n: [de, en], p, col, pl, parts, tint: parts.some(q => ['c', 'cl', 'cd'].includes(q[0] === 'y' ? q[7] : q[6])) }; }
const owhTrophies = (n, y0, dx) => { const a = []; for (let i = 0; i < n; i++) { a.push(['y', 0.07, 0.04, 0.1, -dx + i * (2 * dx / Math.max(1, n - 1)), y0, 0.02, 'y']); a.push(['y', 0.025, 0.025, 0.14, -dx + i * (2 * dx / Math.max(1, n - 1)), y0 + 0.11, 0.02, 'y']); a.push(['y', 0.06, 0.03, 0.08, -dx + i * (2 * dx / Math.max(1, n - 1)), y0 + 0.22, 0.02, 'y']); } return a; };
owhF('s1', 'sofa', 'Sofa „Classic“', 'Sofa “Classic”', 2800, '#5b6b82', 'f', [[2.1, .42, .9, 0, .21, 0, 'c'], [2.1, .6, .22, 0, .72, -.34, 'c'], [.22, .28, .9, -.94, .56, 0, 'cd'], [.22, .28, .9, .94, .56, 0, 'cd'], [1.5, .14, .7, 0, .49, .07, 'cl']]);
owhF('s2', 'sofa', 'Ecksofa „Corner“', 'Corner sofa', 5200, '#3d4a5c', 'f', [[2.8, .42, .9, 0, .21, 0, 'c'], [.9, .42, 1.0, 0.95, .21, .95, 'c'], [2.8, .6, .22, 0, .72, -.34, 'c'], [.22, .5, 1.9, 1.35, .6, .45, 'cd'], [1.9, .14, .7, -.4, .49, .07, 'cl']]);
owhF('s3', 'sofa', 'Lounge-Sessel', 'Lounge chair', 1200, '#a0522d', 'f', [[.9, .4, .9, 0, .2, 0, 'c'], [.9, .6, .2, 0, .7, -.35, 'c'], [.2, .26, .9, -.4, .53, 0, 'cd'], [.2, .26, .9, .4, .53, 0, 'cd']]);
owhF('tv1', 'tv', 'TV 43″ mit Board', 'TV 43″ with board', 1500, '#8a6a45', 'f', [[1.6, .4, .45, 0, .2, 0, 'c'], [.3, .3, .2, 0, .55, 0, 'd'], [1.1, .65, .05, 0, .95, 0, 'd'], [1.02, .57, .02, 0, .95, .03, 's']]);
owhF('tv2', 'tv', 'TV 65″ mit Lowboard', 'TV 65″ with lowboard', 4200, '#222428', 'f', [[2.0, .45, .5, 0, .22, 0, 'c'], [.4, .3, .2, 0, .6, 0, 'd'], [1.5, .9, .05, 0, 1.1, 0, 'd'], [1.42, .82, .02, 0, 1.1, .03, 's']]);
owhF('tv3', 'tv', 'Heimkino-TV 85″ (Wand)', 'Home-cinema TV 85″ (wall)', 12000, '#222428', 'w', [[2.0, 1.15, .07, 0, 0, 0, 'd'], [1.92, 1.07, .02, 0, 0, .045, 's']]);
owhF('b1', 'bed', 'Einzelbett', 'Single bed', 1800, '#4b86c4', 'f', [[1.0, .3, 2.1, 0, .15, 0, 'w'], [.95, .22, 1.95, 0, .41, 0, 'f'], [.6, .14, .35, 0, .58, -.78, 'c'], [.95, .08, 1.2, 0, .55, .3, 'c']]);
owhF('b2', 'bed', 'Doppelbett', 'Double bed', 3600, '#8e4b6b', 'f', [[1.7, .3, 2.1, 0, .15, 0, 'w'], [1.65, .24, 1.95, 0, .42, 0, 'f'], [.7, .14, .35, -.4, .6, -.78, 'c'], [.7, .14, .35, .4, .6, -.78, 'c'], [1.65, .08, 1.2, 0, .57, .3, 'c'], [1.8, .8, .1, 0, .7, -1.05, 'w']]);
owhF('b3', 'bed', 'Luxus-Bett „King“', 'Luxury “King” bed', 9000, '#1d2433', 'f', [[2.1, .34, 2.2, 0, .17, 0, 'cd'], [2.0, .28, 2.05, 0, .48, 0, 'f'], [.8, .16, .4, -.5, .66, -.8, 'cl'], [.8, .16, .4, .5, .66, -.8, 'cl'], [2.0, .1, 1.3, 0, .64, .3, 'c'], [2.2, 1.2, .12, 0, .8, -1.1, 'cd'], ['y', 0.06, 0.06, 0.06, -1.1, 1.45, -1.1, 'y'], ['y', 0.06, 0.06, 0.06, 1.1, 1.45, -1.1, 'y']]);
owhF('d1', 'desk', 'Schreibtisch', 'Desk', 900, '#8a6a45', 'f', [[1.4, .05, .7, 0, .74, 0, 'c'], [.05, .72, .05, -.65, .36, -.3, 'm'], [.05, .72, .05, .65, .36, -.3, 'm'], [.05, .72, .05, -.65, .36, .3, 'm'], [.05, .72, .05, .65, .36, .3, 'm']]);
owhF('d2', 'desk', 'Gaming-Tisch (RGB)', 'Gaming desk (RGB)', 2400, '#16181d', 'f', [[1.6, .05, .75, 0, .74, 0, 'c'], [.06, .72, .7, -.72, .36, 0, 'cd'], [.06, .72, .7, .72, .36, 0, 'cd'], [1.6, .02, .03, 0, .71, .38, 'r']]);
owhF('d3', 'desk', 'Chef-Schreibtisch', 'Executive desk', 6500, '#3a2a20', 'f', [[2.0, .07, .9, 0, .76, 0, 'c'], [.08, .72, .8, -.9, .36, 0, 'cd'], [.08, .72, .8, .9, .36, 0, 'cd'], [1.8, .5, .04, 0, .45, -.38, 'cd'], [.55, .12, .5, 0, .46, 1.3, 'k'], [.55, .55, .08, 0, .9, 1.52, 'k']]);
owhF('l1', 'light', 'Stehlampe', 'Floor lamp', 600, '#e8e8e8', 'f', [['y', .2, .22, .04, 0, .02, 0, 'm'], ['y', .025, .025, 1.5, 0, .78, 0, 'm'], ['y', .28, .2, .32, 0, 1.6, 0, 'l']]);
owhF('l2', 'light', 'Deckenlampe', 'Ceiling lamp', 900, '#e8e8e8', 'c', [[.02, .5, .02, 0, -.25, 0, 'k'], ['y', .1, .38, .3, 0, -.65, 0, 'l']]);
owhF('l3', 'light', 'LED-Leiste RGB (Wand)', 'RGB LED bar (wall)', 750, '#e8e8e8', 'w', [[1.6, .05, .05, 0, 0, 0, 'r']]);
owhF('l4', 'light', 'Kronleuchter', 'Chandelier', 4800, '#e0b422', 'c', [[.02, .5, .02, 0, -.25, 0, 'k'], ['y', .55, .55, .05, 0, -.62, 0, 'y'], ['y', .04, .04, .2, .5, -.5, 0, 'l'], ['y', .04, .04, .2, -.5, -.5, 0, 'l'], ['y', .04, .04, .2, 0, -.5, .5, 'l'], ['y', .04, .04, .2, 0, -.5, -.5, 'l'], ['y', .07, .07, .2, 0, -.5, 0, 'l']]);
owhF('p1', 'pic', 'Bild „Rennstrecke“', 'Picture “Circuit”', 500, '#e8e8e8', 'w', [[1.2, .8, .05, 0, 0, 0, 'd'], [1.1, .7, .02, 0, 0, .03, 's']]);
owhF('p2', 'pic', 'Poster Boxengasse', 'Pit lane poster', 700, '#e8002d', 'w', [[.7, 1.0, .03, 0, 0, 0, 'f'], [.7, .22, .04, 0, .3, .01, 'c'], [.7, .22, .04, 0, -.3, .01, 'c']]);
owhF('p3', 'pic', 'Gemälde „Abstrakt“', 'Painting “Abstract”', 1500, '#2d4a6b', 'w', [[1.2, 1.2, .06, 0, 0, 0, 'y'], [1.1, 1.1, .05, 0, 0, .01, 'c'], [.5, .5, .06, .2, .15, .02, 'cl'], [.3, .6, .06, -.25, -.15, .02, 'cd']]);
owhF('p4', 'pic', 'Pokal-Fotowand', 'Trophy photo wall', 2600, '#e8e8e8', 'w', [[.5, .4, .04, -.65, .3, 0, 'd'], [.5, .4, .04, 0, .3, 0, 'd'], [.5, .4, .04, .65, .3, 0, 'd'], [.9, .5, .04, -.35, -.3, 0, 'd'], [.9, .5, .04, .6, -.3, 0, 'd'], [.45, .33, .02, -.65, .3, .03, 's'], [.45, .33, .02, 0, .3, .03, 's'], [.45, .33, .02, .65, .3, .03, 's']]);
owhF('r1', 'rug', 'Teppich rund', 'Round rug', 800, '#8e2b2b', 'f', [['y', 1.2, 1.2, .03, 0, .02, 0, 'c'], ['y', .8, .8, .035, 0, .025, 0, 'cl']]);
owhF('r2', 'rug', 'Teppich rechteckig', 'Rectangular rug', 1100, '#2d4a6b', 'f', [[2.4, .03, 1.6, 0, .02, 0, 'c'], [2.1, .035, 1.3, 0, .025, 0, 'cl']]);
{ const a = []; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) a.push([.4, .03, .4, -1 + i * .4 + .2, .02, -.6 + j * .4 + .2, (i + j) % 2 ? 'f' : 'k']); owhF('r3', 'rug', 'Zielflaggen-Teppich', 'Chequered rug', 1800, '#ffffff', 'f', a); }
owhF('dc1', 'deco', 'Zimmerpflanze', 'House plant', 450, '#8a6a45', 'f', [['y', .22, .16, .36, 0, .18, 0, 'c'], ['y', .06, .34, .7, 0, .72, 0, 't'], ['y', .04, .24, .5, .12, 1.0, .05, 't']]);
owhF('dc2', 'deco', 'Vase', 'Vase', 300, '#e8e6e0', 'f', [['y', .1, .06, .42, 0, .21, 0, 'c'], ['y', .05, .08, .1, 0, .46, 0, 'c']]);
owhF('dc3', 'deco', 'Bücherregal', 'Bookshelf', 1700, '#8a6a45', 'f', [[1.0, 2.0, .35, 0, 1.0, 0, 'c'], [.9, .04, .3, 0, .5, .02, 'cd'], [.9, .04, .3, 0, 1.0, .02, 'cd'], [.9, .04, .3, 0, 1.5, .02, 'cd'], [.12, .35, .22, -.3, .7, .03, 'm'], [.1, .3, .22, -.15, .68, .03, 'cd'], [.14, .38, .22, .1, .72, .03, 'y'], [.12, .32, .22, .3, .7, .03, 'cl']]);
owhF('dc4', 'deco', 'Statue „Rennwagen“', 'Statue “Race car”', 5200, '#e8002d', 'f', [[.5, .5, .5, 0, .25, 0, 'cf'], [.8, .1, .22, 0, .58, 0, 'c'], [.4, .12, .15, .1, .68, 0, 'c'], [.12, .06, .4, .3, .56, 0, 'c'], ['y', .06, .06, .1, -.28, .57, .14, 'k'], ['y', .06, .06, .1, -.28, .57, -.14, 'k'], ['y', .06, .06, .1, .26, .57, .14, 'k'], ['y', .06, .06, .1, .26, .57, -.14, 'k']]);
owhF('dc5', 'deco', 'Aquarium', 'Aquarium', 3400, '#2a7fff', 'f', [[1.2, .7, .5, 0, .35, 0, 'w'], [1.1, .6, .45, 0, 1.0, 0, 'g'], [1.0, .48, .38, 0, 1.0, 0, 'c'], [.12, .06, .1, .2, .8, 0, 'y']]);
owhF('k1', 'kit', 'Esstisch mit 4 Stühlen', 'Dining table, 4 chairs', 2200, '#8a6a45', 'f', [[1.5, .05, .9, 0, .75, 0, 'c'], [.06, .72, .06, -.7, .36, -.4, 'm'], [.06, .72, .06, .7, .36, -.4, 'm'], [.06, .72, .06, -.7, .36, .4, 'm'], [.06, .72, .06, .7, .36, .4, 'm'], [.4, .05, .4, -.4, .45, -.75, 'cd'], [.4, .05, .4, .4, .45, -.75, 'cd'], [.4, .05, .4, -.4, .45, .75, 'cd'], [.4, .05, .4, .4, .45, .75, 'cd']]);
owhF('k2', 'kit', 'Kühlschrank', 'Fridge', 1800, '#aab2bd', 'f', [[.7, 1.8, .7, 0, .9, 0, 'c'], [.02, .5, .03, .3, 1.2, .36, 'k'], [.02, .3, .03, .3, .5, .36, 'k']]);
owhF('k3', 'kit', 'Küchenzeile', 'Kitchen unit', 4200, '#2f3640', 'f', [[2.2, .9, .62, 0, .45, 0, 'c'], [2.2, .06, .66, 0, .93, 0, 'm'], [.5, .02, .4, -.5, .96, 0, 'k'], [.5, .02, .4, .5, .96, 0, 'k']]);
owhF('sm1', 'sim', 'Rennsitz (Schalensitz)', 'Race seat (bucket)', 1400, '#e8002d', 'f', [[.55, .1, .55, 0, .38, 0, 'cd'], [.55, .75, .1, 0, .78, -.24, 'c'], [.1, .42, .5, -.3, .55, 0, 'cd'], [.1, .42, .5, .3, .55, 0, 'cd'], [.5, .3, .6, 0, .15, .05, 'k']]);
owhF('sm2', 'sim', 'Simracing-Cockpit (Alu)', 'Simracing cockpit (alu)', 4800, '#e8002d', 'f', [[.06, .06, 2.0, -.32, .2, 0, 'm'], [.06, .06, 2.0, .32, .2, 0, 'm'], [.7, .06, .06, 0, .2, .95, 'm'], [.7, .06, .06, 0, .2, -.95, 'm'], [.06, .6, .06, -.32, .5, -.7, 'm'], [.06, .6, .06, .32, .5, -.7, 'm'], [.7, .06, .06, 0, .8, -.7, 'm'], [.55, .1, .55, 0, .4, .3, 'c'], [.55, .7, .1, 0, .75, .06, 'c']]);
owhF('sm3', 'sim', 'Lenkrad (Direct Drive)', 'Steering wheel (direct drive)', 2400, '#1b1d22', 'f', [[.3, .5, .25, 0, .45, 0, 'd'], [.34, .04, .04, 0, 1.02, .18, 'd'], [.34, .04, .04, 0, .8, .18, 'd'], [.04, .26, .04, -.17, .91, .18, 'd'], [.04, .26, .04, .17, .91, .18, 'd'], [.1, .08, .05, 0, .91, .19, 'r']]);
owhF('sm4', 'sim', 'Pedale (Load Cell)', 'Pedals (load cell)', 1600, '#1b1d22', 'f', [[.52, .04, .36, 0, .03, 0, 'd'], [.08, .2, .04, -.15, .15, -.08, 'm'], [.08, .2, .04, 0, .15, -.08, 'm'], [.1, .24, .04, .16, .17, -.08, 'm']]);
owhF('sm5', 'sim', 'Schalthebel (H-Schaltung)', 'Shifter (H-pattern)', 900, '#1b1d22', 'f', [[.14, .22, .22, 0, .11, 0, 'd'], ['y', .015, .015, .3, 0, .36, 0, 'm'], ['y', .04, .04, .06, 0, .54, 0, 'cf']]);
owhF('sm6', 'sim', 'Monitor 27″', 'Monitor 27″', 1100, '#1b1d22', 'f', [['y', .12, .15, .03, 0, .02, 0, 'd'], ['y', .03, .03, .4, 0, .22, 0, 'm'], [.62, .37, .03, 0, .6, 0, 'd'], [.58, .33, .02, 0, .6, .02, 's']]);
owhF('sm7', 'sim', 'Triple-Monitor', 'Triple monitors', 3800, '#1b1d22', 'f', [[.62, .37, .03, -.64, .6, .12, 'd', .55], [.58, .33, .02, -.64, .6, .14, 's', .55], [.62, .37, .03, 0, .6, 0, 'd'], [.58, .33, .02, 0, .6, .02, 's'], [.62, .37, .03, .64, .6, .12, 'd', -.55], [.58, .33, .02, .64, .6, .14, 's', -.55], ['y', .03, .03, .4, 0, .2, 0, 'm']]);
owhF('sm8', 'sim', 'Ultrawide 49″', 'Ultrawide 49″', 3200, '#1b1d22', 'f', [['y', .03, .03, .4, 0, .2, 0, 'm'], [1.25, .38, .04, 0, .62, 0, 'd'], [1.2, .34, .02, 0, .62, .025, 's']]);
owhF('sm9', 'sim', 'Gaming-PC (RGB)', 'Gaming PC (RGB)', 2800, '#15171b', 'f', [[.22, .5, .45, 0, .25, 0, 'cf'], [.02, .42, .02, .1, .25, .23, 'r'], [.01, .4, .4, .115, .25, 0, 'g']]);
owhF('sm10', 'sim', 'RGB-Lichtwand', 'RGB light wall', 700, '#e8e8e8', 'w', [[1.4, .1, .05, 0, .3, 0, 'r'], [1.4, .1, .05, 0, -.3, 0, 'r'], [.1, .7, .05, -.65, 0, 0, 'r'], [.1, .7, .05, .65, 0, 0, 'r']]);
owhF('sm11', 'sim', 'Gaming-Headset', 'Gaming headset', 500, '#1b1d22', 'f', [['y', .02, .02, .3, 0, .15, 0, 'm'], [.08, .12, .09, -.08, .33, 0, 'd'], [.08, .12, .09, .08, .33, 0, 'd'], [.2, .02, .06, 0, .42, 0, 'd']]);
owhF('sm12', 'sim', 'Lautsprechersystem 5.1', 'Speaker system 5.1', 1900, '#1b1d22', 'f', [[.22, .42, .22, -.8, .21, 0, 'd'], [.22, .42, .22, .8, .21, 0, 'd'], [.45, .45, .45, 1.4, .22, .1, 'd'], ['y', .07, .07, .02, -.8, .34, .12, 'm'], ['y', .07, .07, .02, .8, .34, .12, 'm']]);
owhF('sm13', 'sim', 'Pokalregal', 'Trophy shelf', 2100, '#8a6a45', 'f', [[1.6, 1.9, .35, 0, .95, 0, 'c'], [1.5, .04, .3, 0, .5, .02, 'cd'], [1.5, .04, .3, 0, 1.0, .02, 'cd'], [1.5, .04, .3, 0, 1.5, .02, 'cd']].concat(owhTrophies(4, .55, .55), owhTrophies(4, 1.05, .55), owhTrophies(3, 1.55, .5)));
owhF('sm14', 'sim', 'Deko: Reifenstapel', 'Decor: tyre stack', 650, '#e8002d', 'f', [['y', .33, .33, .22, 0, .11, 0, 'k'], ['y', .33, .33, .22, 0, .33, 0, 'k'], ['y', .33, .33, .22, 0, .55, 0, 'k'], ['y', .335, .335, .03, 0, .34, 0, 'c'], ['y', .335, .335, .03, 0, .12, 0, 'c']]);
const owhFurnMesh = (it, col) => { const g = owhParts(it.parts, col || it.col); g.userData.it = it.id; return g; };

// ---- Sim-Rig (fest installiertes Setup, 4 Stufen) ----------------------------------------------------------------------------------------
function owhRig(g, t) {
  const P = [], add = a => a.forEach(x => P.push(x));
  add([[2.6, .02, 3.4, 0, .02, -.2, 'k']]); // Bodenmatte
  if (t === 1) add([[1.5, .05, .75, 0, .74, -1.2, 'w'], [.05, .72, .05, -.68, .36, -1.5, 'm'], [.05, .72, .05, .68, .36, -1.5, 'm'], [.05, .72, .05, -.68, .36, -.9, 'm'], [.05, .72, .05, .68, .36, -.9, 'm'], [.55, .1, .55, 0, .38, .75, 'cd'], [.55, .75, .1, 0, .78, .52, 'c'], [.1, .42, .5, -.3, .55, .75, 'cd'], [.1, .42, .5, .3, .55, .75, 'cd'],
    [.3, .1, .18, 0, .8, -.88, 'd'], [.3, .04, .04, 0, 1.0, -.76, 'd'], [.3, .04, .04, 0, .82, -.76, 'd'], [.04, .22, .04, -.15, .91, -.76, 'd'], [.04, .22, .04, .15, .91, -.76, 'd'], [.52, .04, .36, 0, .03, -.45, 'd'], [.08, .18, .04, -.1, .14, -.5, 'm'], [.08, .18, .04, .1, .14, -.5, 'm'], ['y', .03, .03, .35, 0, .92, -1.4, 'm'], [.62, .37, .03, 0, 1.15, -1.45, 'd'], [.58, .33, .02, 0, 1.15, -1.43, 's']]);
  if (t >= 2) add([[1.6, .05, .75, 0, .74, -1.2, t >= 3 ? 'd' : 'w'], [.06, .72, .7, -.74, .36, -1.2, 'd'], [.06, .72, .7, .74, .36, -1.2, 'd'], [1.6, .02, .03, 0, .71, -.84, 'r'],
    [.62, .37, .03, 0, 1.15, -1.5, 'd'], [.58, .33, .02, 0, 1.15, -1.48, 's'], [.62, .37, .03, -.64, 1.15, -1.38, 'd', .55], [.58, .33, .02, -.64, 1.15, -1.36, 's', .55], [.62, .37, .03, .64, 1.15, -1.38, 'd', -.55], [.58, .33, .02, .64, 1.15, -1.36, 's', -.55], ['y', .03, .03, .4, 0, .95, -1.5, 'm'],
    [.22, .5, .45, 1.3, .25, -1.3, 'cf'], [.02, .42, .02, 1.19, .25, -1.08, 'r'], [.08, .12, .09, -.75, .83, -1.2, 'd'], [.08, .12, .09, -.6, .83, -1.2, 'd']]);
  if (t === 2) add([[.55, .1, .55, 0, .38, .75, 'cd'], [.55, .75, .1, 0, .78, .52, 'c'], [.1, .42, .5, -.3, .55, .75, 'cd'], [.1, .42, .5, .3, .55, .75, 'cd'], [.32, .1, .22, 0, .8, -.85, 'd'], [.34, .04, .04, 0, 1.02, -.74, 'd'], [.34, .04, .04, 0, .8, -.74, 'd'], [.04, .26, .04, -.17, .91, -.74, 'd'], [.04, .26, .04, .17, .91, -.74, 'd'], [.1, .07, .05, 0, .91, -.73, 'r'], [.52, .04, .36, 0, .03, -.45, 'd'], [.08, .2, .04, -.15, .15, -.5, 'm'], [.08, .2, .04, 0, .15, -.5, 'm'], [.1, .24, .04, .16, .17, -.5, 'm']]);
  if (t >= 3) { add([[.06, .06, 2.3, -.34, .2, .05, 'm'], [.06, .06, 2.3, .34, .2, .05, 'm'], [.74, .06, .06, 0, .2, 1.15, 'm'], [.74, .06, .06, 0, .2, -.9, 'm'], [.06, .62, .06, -.34, .5, -.55, 'm'], [.06, .62, .06, .34, .5, -.55, 'm'], [.74, .06, .06, 0, .82, -.55, 'm'], [.06, .5, .06, -.34, .3, .7, 'm'], [.06, .5, .06, .34, .3, .7, 'm'],
    [.55, .1, .55, 0, .4, .62, 'c'], [.55, .78, .1, 0, .82, .38, 'c'], [.1, .44, .5, -.3, .58, .62, 'cd'], [.1, .44, .5, .3, .58, .62, 'cd'], [.3, .5, .25, 0, .55, -.7, 'd'], [.36, .04, .04, 0, 1.06, -.56, 'd'], [.36, .04, .04, 0, .83, -.56, 'd'], [.04, .27, .04, -.18, .95, -.56, 'd'], [.04, .27, .04, .18, .95, -.56, 'd'], [.1, .08, .05, 0, .95, -.55, 'r'],
    [.55, .04, .38, 0, .26, -.2, 'd'], [.08, .2, .04, -.15, .38, -.28, 'm'], [.08, .2, .04, 0, .38, -.28, 'm'], [.1, .24, .04, .16, .4, -.28, 'm'], [.14, .22, .22, .52, .5, .3, 'd'], ['y', .015, .015, .3, .52, .74, .3, 'm'], [.22, .42, .22, -1.4, .21, -1.5, 'd'], [.22, .42, .22, 1.4, .21, -1.5, 'd']]); }
  if (t === 4) { P.length = 0; add([[2.8, .02, 3.6, 0, .02, -.2, 'cf'], [1.3, .18, 2.8, 0, .09, .0, 'cf'], ['y', .05, .05, .3, -.55, .02, .9, 'm'], ['y', .05, .05, .3, .55, .02, .9, 'm'], ['y', .05, .05, .3, -.55, .02, -.9, 'm'], ['y', .05, .05, .3, .55, .02, -.9, 'm'],
    [.08, .08, 2.6, -.38, .3, .0, 'y'], [.08, .08, 2.6, .38, .3, .0, 'y'], [.84, .08, .08, 0, .3, 1.2, 'y'], [.84, .08, .08, 0, .3, -1.2, 'y'], [.08, .72, .08, -.38, .64, -.7, 'y'], [.08, .72, .08, .38, .64, -.7, 'y'], [.84, .08, .08, 0, 1.0, -.7, 'y'],
    [.58, .1, .6, 0, .5, .7, 'cf'], [.58, .85, .1, 0, .95, .44, 'cf'], [.12, .5, .55, -.32, .7, .7, 'c'], [.12, .5, .55, .32, .7, .7, 'c'], [.3, .5, .25, 0, .66, -.75, 'cf'], [.4, .04, .04, 0, 1.18, -.6, 'cf'], [.4, .04, .04, 0, .92, -.6, 'cf'], [.04, .3, .04, -.2, 1.05, -.6, 'cf'], [.04, .3, .04, .2, 1.05, -.6, 'cf'], [.14, .1, .05, 0, 1.05, -.58, 'r'],
    [.6, .04, .4, 0, .32, -.25, 'cf'], [.08, .22, .04, -.17, .45, -.33, 'y'], [.08, .22, .04, 0, .45, -.33, 'y'], [.1, .26, .04, .17, .47, -.33, 'y'], [.15, .24, .24, .56, .55, .35, 'cf'], ['y', .015, .015, .3, .56, .8, .35, 'y'],
    [2.2, .6, .05, 0, 1.45, -1.9, 'd'], [2.12, .52, .02, 0, 1.45, -1.87, 's'], [.6, .55, .5, 1.6, .28, -1.7, 'd'], [.22, .42, .22, -1.5, .21, -1.7, 'd'], [.22, .42, .22, 2.0, .21, -1.7, 'd'], [.24, .55, .5, -2.0, .28, -1.2, 'cf'], [.02, .46, .02, -1.89, .28, -1.0, 'r'],
    [3.4, .06, .05, 0, 2.7, -2.95, 'r'], [3.4, .06, .05, 0, .2, -2.95, 'r'], [.06, 2.5, .05, -1.7, 1.45, -2.95, 'r'], [.06, 2.5, .05, 1.7, 1.45, -2.95, 'r']].concat(
    [[1.6, 1.9, .35, -2.6, .95, -2.8, 'cf'], [1.5, .04, .3, -2.6, .5, -2.78, 'y'], [1.5, .04, .3, -2.6, 1.0, -2.78, 'y'], [1.5, .04, .3, -2.6, 1.5, -2.78, 'y']], owhTrophies(4, .55, .55).map(q => { const r = q.slice(); r[4] -= 2.6; r[6] = -2.7; return r; }), owhTrophies(4, 1.05, .55).map(q => { const r = q.slice(); r[4] -= 2.6; r[6] = -2.7; return r; }))); }
  owhParts(P, '#e8002d', g);
}

// ---- Fenster, Texte, Ask-Dialog ----------------------------------------------------------------------------------------------------------
const owhE = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function owhWin(html) {
  let m = OWH.win; if (!m || !m.isConnected || OW.modals[OW.modals.length - 1] !== m) { m = owModal('<div id="owhB"></div>', 'owhw'); OWH.win = m; m.querySelector('.ow-mbox').classList.add('owh-box'); }
  const b = m.querySelector('#owhB'); b.innerHTML = html; return b;
}
function owhAsk(text, yes) { const m = owModal(`<h3>${MZ('Bist du sicher?', 'Are you sure?')}</h3><div class="ow-body">${text}</div><div class="ow-btns"><button class="btn" data-n type="button">${MZ('Abbrechen', 'Cancel')}</button><button class="btn gold" data-y type="button">${MZ('Bestätigen', 'Confirm')}</button></div>`); m.querySelector('[data-n]').onclick = owModalClose; m.querySelector('[data-y]').onclick = () => { owModalClose(); yes(); }; }
const owhBalLine = () => `<div class="owh-bal">🪙 ${owhFmt(owBal())}</div>`;

// ---- Immobilien-Katalog & Kauf --------------------------------------------------------------------------------------------------------------
function owhCatalog() {
  const h = owhS(), b = owhWin(`<h3>🏡 ${MZ('Immobilien', 'Real estate')}</h3>${owhBalLine()}<div class="ow-list">${owhPR.map(p => { const st = h.own[p.id] ? '✅ ' + MZ('Dein Eigentum', 'Owned') : OWH.vis[p.id] ? '👁 ' + MZ('Besichtigung', 'Viewing') : '🔒 ' + MZ('Zu verkaufen', 'For sale'); return `<div class="ow-row owh-prop"><i>${p.ic}</i><span><b>${owhE(owhName(p))}</b><br><small>${owhE(owhD(p))}<br>${st} · ${owhFmt(p.price)} 🪙</small></span><button class="btn" data-wp="${p.id}" type="button">📍</button><button class="btn ${h.own[p.id] ? '' : 'pri'}" data-pv="${p.id}" type="button">${h.own[p.id] ? MZ('Öffnen', 'Open') : MZ('Details', 'Details')}</button></div>`; }).join('')}</div><div class="ow-btns"><button class="btn" data-x type="button">${MZ('Schließen', 'Close')}</button></div>`);
  b.querySelector('[data-x]').onclick = owModalClose;
  b.querySelectorAll('[data-wp]').forEach(x => x.onclick = () => { const p = owhP(x.dataset.wp), P = owPoi(p.est); OW.wp = { x: P.x, z: P.z + p.row + p.d / 2 + 6, label: owhName(p) }; owToast('📍 ' + MZ('Wegpunkt gesetzt: ', 'Waypoint set: ') + owhName(p)); });
  b.querySelectorAll('[data-pv]').forEach(x => x.onclick = () => owhPropView(owhP(x.dataset.pv)));
}
const owhPropMenu = hh => owhPropView(hh.pr);
function owhPropView(pr) {
  const h = owhS(), own = !!h.own[pr.id], hh = OWH.list.find(x => x.pr === pr), garN = pr.gar;
  const feat = [`🛋 ${pr.rooms.map(r => owT({ de: r[0], en: r[1] })).join(' · ')}`, `🏎 ${MZ('Eigener Simracing-Raum (4 Ausbaustufen)', 'Own simracing room (4 upgrade levels)')}`, garN ? `🚗 ${MZ('Garage für ' + garN + ' Fahrzeuge (ausbaubar auf ' + pr.gmax + ')', 'Garage for ' + garN + ' vehicles (expandable to ' + pr.gmax + ')')}` : `🚗 ${MZ('Keine eigene Garage', 'No private garage')}`, `🪑 ${MZ('Frei einrichtbar', 'Freely furnishable')}`];
  const b = owhWin(`<h3>${pr.ic} ${owhE(owhName(pr))}</h3>${owhBalLine()}<p>${owhE(owhD(pr))}</p><ul class="owh-ul">${feat.map(f => `<li>${owhE(f)}</li>`).join('')}</ul><div class="owh-price">${owhFmt(pr.price)} 🪙</div><div class="ow-btns"><button class="btn" data-back type="button">← ${MZ('Katalog', 'Catalogue')}</button>${own ? `<button class="btn pri" data-open type="button">${MZ('Haus-Menü', 'House menu')}</button>` : `<button class="btn" data-view type="button">👁 ${MZ('Besichtigen (gratis)', 'Viewing (free)')}</button><button class="btn gold" data-buy type="button">🔑 ${MZ('Kaufen', 'Buy')}</button>`}</div>`);
  b.querySelector('[data-back]').onclick = owhCatalog;
  if (own) b.querySelector('[data-open]').onclick = () => { if (hh) owhHouseMenu(hh); else owToast(MZ('Geh zum Haus, um das Menü zu öffnen.', 'Walk to the house to open the menu.')); };
  else {
    b.querySelector('[data-view]').onclick = () => { OWH.vis[pr.id] = true; owToast('👁 ' + MZ('Besichtigung freigeschaltet – die Tür öffnet sich.', 'Viewing unlocked – the door opens.')); owhPropView(pr); };
    b.querySelector('[data-buy]').onclick = () => owhAsk(`${owhE(owhName(pr))}<br><b>${owhFmt(pr.price)} 🪙</b>`, () => { if (!owhPay(pr.price, MZ('Kauf: ', 'Purchase: ') + owhName(pr))) return; h.own[pr.id] = Date.now(); owhLog(MZ('Schlüssel erhalten: ', 'Keys received: ') + owhName(pr), 0); if (hh) owhApply(hh); owSaveNow(); owToast('🔑 ' + MZ('Glückwunsch! Schlüssel für ', 'Congratulations! Keys for ') + owhName(pr)); try { owLifeMission && 0; } catch (e) { /* */ } owhPropView(pr); });
  }
}

// ---- Haus-Menü ------------------------------------------------------------------------------------------------------------------------------
function owhHouseMenu(hh) { OWH.hh = hh; owhRender(); }
function owhRender() {
  const hh = OWH.hh, pr = hh.pr, h = owhS(), cfg = owhCfg(pr.id), id = pr.id;
  const tabs = [['ov', '🏠', 'Übersicht', 'Overview'], ['shop', '🛒', 'Möbel', 'Furniture'], ['fur', '🛋', 'Einrichten', 'Furnish'], ['look', '🎨', 'Farben & Licht', 'Colours & light'], ['sim', '🏎', 'Sim-Setup', 'Sim setup'], ['gar', '🚗', 'Garage', 'Garage'], ['imp', '🔧', 'Verbessern', 'Upgrade'], ['fin', '💶', 'Finanzen', 'Finances']].filter(t => t[0] !== 'gar' || pr.gmax);
  if (!tabs.find(t => t[0] === OWH.tab)) OWH.tab = 'ov';
  let body = '';
  const placed = h.pl[id] || [];
  if (OWH.tab === 'ov') {
    const fv = placed.reduce((s, f) => s + (OWHF[f.i] ? OWHF[f.i].p : 0), 0), sv = (h.sim[id] || 0) ? owhTIERS.slice(0, h.sim[id]).reduce((s, t) => s + t.p, 0) : 0;
    body = `<p>${owhE(owhD(pr))}</p><div class="owh-grid"><div><small>${MZ('Immobilienwert', 'Property value')}</small><b>${owhFmt(owhValue(id))} 🪙</b></div><div><small>${MZ('Möbel platziert', 'Furniture placed')}</small><b>${placed.length}</b></div><div><small>${MZ('Sim-Setup', 'Sim setup')}</small><b>${(h.sim[id] || 0) ? owT({ de: owhTIERS[h.sim[id] - 1].n[0], en: owhTIERS[h.sim[id] - 1].n[1] }) : '–'}</b></div><div><small>${MZ('Garage', 'Garage')}</small><b>${pr.gmax ? owhSlots(hh) + '/' + hh.slots.length : '–'}</b></div></div><p class="mute">${MZ('Tasten: [B] Haus-Menü · [E] am Sim-Platz hinsetzen · im Einrichtungsmodus: [R] drehen, [E] platzieren, [C] Farbe, [G] greifen, [Z] aufnehmen, [X]/Esc beenden.', 'Keys: [B] house menu · [E] sit at the sim · furnish mode: [R] rotate, [E] place, [C] colour, [G] grab, [Z] pick up, [X]/Esc exit.')}</p><div class="ow-btns"><button class="btn" data-sell type="button">💸 ${MZ('Immobilie verkaufen (70 %)', 'Sell property (70%)')}</button></div>`;
  } else if (OWH.tab === 'shop') {
    const cat = OWH.cat; body = `<div class="owh-chips">${owhCATS.map(c => `<button class="pill${cat === c[0] ? ' on' : ''}" data-cat="${c[0]}" type="button">${c[1]} ${MZ(c[2], c[3])}</button>`).join('')}</div><div class="ow-list">${Object.values(OWHF).filter(f => f.cat === cat).map(f => `<div class="ow-row"><i>${owhCATS.find(c => c[0] === cat)[1]}</i><span><b>${owhE(owT({ de: f.n[0], en: f.n[1] }))}</b> <small>${MZ('im Besitz: ', 'owned: ')}${h.inv[f.id] || 0}</small><br><small>${owhFmt(f.p)} 🪙${f.pl === 'w' ? ' · ' + MZ('Wand', 'wall') : f.pl === 'c' ? ' · ' + MZ('Decke', 'ceiling') : ''}</small></span><button class="btn" data-buy="${f.id}" type="button">${MZ('Kaufen', 'Buy')}</button><button class="btn pri" data-bp="${f.id}" type="button">${MZ('Kaufen & platzieren', 'Buy & place')}</button></div>`).join('')}</div>`;
  } else if (OWH.tab === 'fur') {
    const inv = Object.keys(h.inv).filter(k => h.inv[k] > 0 && OWHF[k]);
    body = `<div class="ow-btns" style="justify-content:flex-start"><button class="btn pri" data-edit type="button">🛋 ${MZ('Einrichtungsmodus starten', 'Start furnish mode')}</button></div><h4>${MZ('Inventar (nicht platziert)', 'Inventory (unplaced)')}</h4><div class="ow-list">${inv.map(k => `<div class="ow-row"><i>📦</i><span><b>${owhE(owT({ de: OWHF[k].n[0], en: OWHF[k].n[1] }))}</b> ×${h.inv[k]}</span><button class="btn" data-sellinv="${k}" type="button">💸 ${MZ('Verkaufen', 'Sell')}</button><button class="btn pri" data-place="${k}" type="button">${MZ('Platzieren', 'Place')}</button></div>`).join('') || `<p class="mute">${MZ('Leer – kaufe Möbel im Möbel-Tab.', 'Empty – buy furniture in the Furniture tab.')}</p>`}</div><h4>${MZ('In diesem Haus', 'In this house')} (${placed.length})</h4><div class="ow-list">${placed.map((f, k) => OWHF[f.i] ? `<div class="ow-row"><i>🪑</i><span><b>${owhE(owT({ de: OWHF[f.i].n[0], en: OWHF[f.i].n[1] }))}</b> <small>${owT({ de: owhRoomOf(hh, f.x).n[0], en: owhRoomOf(hh, f.x).n[1] })}</small></span><button class="btn" data-up="${k}" type="button">📦 ${MZ('Aufnehmen', 'Pick up')}</button><button class="btn" data-mv="${k}" type="button">✋ ${MZ('Verschieben', 'Move')}</button></div>` : '').join('')}</div>`;
  } else if (OWH.tab === 'look') {
    const lb = cfg.lb == null ? 1 : cfg.lb;
    body = `<h4>${MZ('Wandfarbe', 'Wall colour')}</h4><div class="owh-sw">${owhWALL.map(c => `<button class="sw${(cfg.wall || owhWALL[0]) === c ? ' on' : ''}" data-wall="${c}" style="background:${c}" type="button"></button>`).join('')}</div><h4>${MZ('Boden', 'Floor')}</h4><div class="owh-chips">${owhFLOOR.map((f, i) => `<button class="pill${cfg.floor === i ? ' on' : ''}" data-floor="${i}" type="button">${MZ(f[0], f[1])}</button>`).join('')}</div><h4>${MZ('Beleuchtung', 'Lighting')}</h4><div class="owh-chips">${owhLIGHT.map((l, i) => `<button class="pill${cfg.lc === i ? ' on' : ''}" data-lc="${i}" type="button">${l[2] ? `<span class="dot" style="background:${l[2]}"></span>` : '🌈 '}${MZ(l[0], l[1])}</button>`).join('')}</div><label class="owh-rng">${MZ('Helligkeit', 'Brightness')} <input type="range" min="0.2" max="1.8" step="0.1" value="${lb}" data-lb></label>`;
  } else if (OWH.tab === 'sim') {
    const cur = h.sim[id] || 0;
    body = `<p>${MZ('Das Setup wird fest im Sim-Raum aufgebaut und macht den Simulator fahrbar. Zubehör (zusätzliche Monitore, Pokale, Beleuchtung …) kaufst du im Möbel-Tab unter „Simracing“.', 'The setup is installed in the sim room and makes the simulator drivable. Extras (more monitors, trophies, lighting …) are in the Furniture tab under “Simracing”.')}</p><div class="ow-list">${owhTIERS.map(t => `<div class="ow-row"><i>${cur >= t.id ? '✅' : '🏎'}</i><span><b>${owT({ de: t.n[0], en: t.n[1] })}</b><br><small>${owhE(owT({ de: t.ds[0], en: t.ds[1] }))}<br>${owhFmt(t.p)} 🪙</small></span>${cur >= t.id ? `<span class="mute">${MZ('aktiv', 'active')}</span>` : t.id === cur + 1 ? `<button class="btn gold" data-tier="${t.id}" type="button">${MZ('Kaufen', 'Buy')}</button>` : `<span class="mute">🔒 ${MZ('Vorstufe nötig', 'needs previous')}</span>`}</div>`).join('')}</div>${cur > 0 ? `<div class="ow-btns"><button class="btn pri" data-sit type="button">🏎 ${MZ('Jetzt am Simulator fahren', 'Drive the simulator now')}</button></div>` : ''}`;
  } else if (OWH.tab === 'gar') {
    const n = owhSlots(hh), arr = h.gar[id] || [], extra = h.gx[id] || 0, can = pr.gar + extra < Math.min(hh.slots.length, pr.gmax), cost = 250000 * (extra + 1);
    body = `<div class="ow-list">${hh.slots.slice(0, n).map(s => { const e = arr[s.i]; return `<div class="ow-row"><i>🚗</i><span><b>${MZ('Platz ', 'Bay ')}${s.i + 1}</b> <small>${e ? owT(OW.VEH[e.t].n) : MZ('leer', 'empty')}</small></span><button class="btn" data-gs="${s.i}" type="button">${MZ('Verwalten', 'Manage')}</button></div>`; }).join('')}</div>${can ? `<div class="ow-btns"><button class="btn gold" data-gx type="button">➕ ${MZ('Garage erweitern', 'Expand garage')} · ${owhFmt(cost)} 🪙</button></div>` : `<p class="mute">${MZ('Maximale Garagengröße erreicht.', 'Maximum garage size reached.')}</p>`}`;
  } else if (OWH.tab === 'imp') {
    const ren = h.ren[id] || 0, rc = [0.1, 0.18, 0.3].map(x => Math.round(pr.price * x));
    body = `<div class="ow-list"><div class="ow-row"><i>🧱</i><span><b>${MZ('Renovierung', 'Renovation')} ${ren}/3</b><br><small>${MZ('Hellere Fassade und +15 % Immobilienwert je Stufe.', 'Brighter facade and +15% property value per level.')}</small></span>${ren < 3 ? `<button class="btn gold" data-ren type="button">${owhFmt(rc[ren])} 🪙</button>` : `<span class="mute">MAX</span>`}</div></div>`;
  } else if (OWH.tab === 'fin') {
    const vals = owhPR.filter(p => h.own[p.id]).reduce((s, p) => s + owhValue(p.id), 0), fv = owhPR.reduce((s, p) => s + (h.pl[p.id] || []).reduce((q, f) => q + (OWHF[f.i] ? OWHF[f.i].p : 0), 0), 0), iv = Object.keys(h.inv).reduce((s, k) => s + (OWHF[k] ? OWHF[k].p * h.inv[k] : 0), 0);
    body = `<div class="owh-grid"><div><small>${MZ('Kontostand', 'Balance')}</small><b>${owhFmt(owBal())} 🪙</b></div><div><small>${MZ('Immobilien (inkl. Sim/Garage)', 'Property (incl. sim/garage)')}</small><b>${owhFmt(vals)} 🪙</b></div><div><small>${MZ('Möbelwert', 'Furniture value')}</small><b>${owhFmt(fv + iv)} 🪙</b></div><div><small>${MZ('Gesamtvermögen', 'Net worth')}</small><b>${owhFmt(owBal() + vals + fv + iv)} 🪙</b></div></div><h4>${MZ('Kontoverlauf Immobilien', 'Property transactions')}</h4><div class="tblwrap"><table class="tbl"><tbody>${h.log.slice(0, 20).map(l => `<tr><td>${new Date(l.t).toLocaleString()}</td><td>${owhE(l.x)}</td><td style="text-align:right;color:${l.a < 0 ? '#ff6b6b' : '#6bff8f'}">${l.a ? (l.a > 0 ? '+' : '') + owhFmt(l.a) : '–'}</td></tr>`).join('') || `<tr><td>${MZ('Noch keine Buchungen', 'No transactions yet')}</td></tr>`}</tbody></table></div>`;
  }
  const b = owhWin(`<h3>${pr.ic} ${owhE(owhName(pr))}</h3>${owhBalLine()}<div class="owh-tabs">${tabs.map(t => `<button class="pill${OWH.tab === t[0] ? ' on' : ''}" data-tab="${t[0]}" type="button">${t[1]} ${MZ(t[2], t[3])}</button>`).join('')}</div><div class="owh-body">${body}</div><div class="ow-btns"><button class="btn" data-x type="button">${MZ('Schließen', 'Close')}</button></div>`);
  const R = () => owhRender(), q = (s, f) => b.querySelectorAll(s).forEach(f);
  b.querySelector('[data-x]').onclick = owModalClose; q('[data-tab]', x => x.onclick = () => { OWH.tab = x.dataset.tab; R(); }); q('[data-cat]', x => x.onclick = () => { OWH.cat = x.dataset.cat; R(); });
  q('[data-sell]', x => x.onclick = () => owhAsk(MZ('Immobilie für ', 'Sell property for ') + '<b>' + owhFmt(owhValue(id) * 0.7) + ' 🪙</b>?<br><small>' + MZ('Möbel kommen ins Inventar, Fahrzeuge bleiben dein.', 'Furniture goes to inventory, vehicles stay yours.') + '</small>', () => { const v = Math.round(owhValue(id) * 0.7); (h.pl[id] || []).forEach(f => h.inv[f.i] = (h.inv[f.i] || 0) + 1); delete h.pl[id]; delete h.own[id]; delete h.sim[id]; delete h.gar[id]; delete h.gx[id]; delete h.ren[id]; owhGain(v, MZ('Verkauf: ', 'Sale: ') + owhName(pr)); owhApply(hh); owModalClose(); owToast('💸 +' + owhFmt(v) + ' 🪙'); }));
  q('[data-buy]', x => x.onclick = () => { const f = OWHF[x.dataset.buy]; if (owhPay(f.p, owT({ de: f.n[0], en: f.n[1] }))) { h.inv[f.id] = (h.inv[f.id] || 0) + 1; owToast('🛒 ' + owT({ de: f.n[0], en: f.n[1] })); R(); } });
  q('[data-bp]', x => x.onclick = () => { const f = OWHF[x.dataset.bp]; if (owhPay(f.p, owT({ de: f.n[0], en: f.n[1] }))) { h.inv[f.id] = (h.inv[f.id] || 0) + 1; owhEditStart(hh, f.id); } });
  q('[data-edit]', x => x.onclick = () => { const k = Object.keys(h.inv).find(k => h.inv[k] > 0 && OWHF[k]); if (!k) return owToast(MZ('Kein Möbelstück im Inventar.', 'No furniture in inventory.'), true); owhEditStart(hh, k); });
  q('[data-place]', x => x.onclick = () => owhEditStart(hh, x.dataset.place));
  q('[data-sellinv]', x => x.onclick = () => { const f = OWHF[x.dataset.sellinv]; h.inv[f.id]--; if (!h.inv[f.id]) delete h.inv[f.id]; owhGain(Math.round(f.p * 0.5), MZ('Möbel verkauft', 'Furniture sold')); R(); });
  q('[data-up]', x => x.onclick = () => { const f = placed.splice(+x.dataset.up, 1)[0]; h.inv[f.i] = (h.inv[f.i] || 0) + 1; owhApply(hh); owSaveNow(); R(); });
  q('[data-mv]', x => x.onclick = () => owhEditStart(hh, null, +x.dataset.mv));
  q('[data-wall]', x => x.onclick = () => { cfg.wall = x.dataset.wall; owhApply(hh); owSaveNow(); R(); }); q('[data-floor]', x => x.onclick = () => { cfg.floor = +x.dataset.floor; owhApply(hh); owSaveNow(); R(); }); q('[data-lc]', x => x.onclick = () => { cfg.lc = +x.dataset.lc; owSaveNow(); R(); }); q('[data-lb]', x => x.oninput = () => { cfg.lb = +x.value; });
  q('[data-tier]', x => x.onclick = () => { const t = owhTIERS[+x.dataset.tier - 1]; if (owhPay(t.p, owT({ de: t.n[0], en: t.n[1] }))) { h.sim[id] = t.id; owhApply(hh); owToast('🏎 ' + owT({ de: t.n[0], en: t.n[1] }) + ' ✔'); R(); } });
  q('[data-sit]', x => x.onclick = () => { owModalClose(); owhSit(hh); });
  q('[data-gs]', x => x.onclick = () => owhGarageSlot(hh, +x.dataset.gs)); q('[data-gx]', x => x.onclick = () => { const extra = h.gx[id] || 0, cost = 250000 * (extra + 1); if (owhPay(cost, MZ('Garage erweitert', 'Garage expanded'))) { h.gx[id] = extra + 1; owhApply(hh); R(); } });
  q('[data-ren]', x => x.onclick = () => { const ren = h.ren[id] || 0, c = Math.round(pr.price * [0.1, 0.18, 0.3][ren]); if (owhPay(c, MZ('Renovierung', 'Renovation'))) { h.ren[id] = ren + 1; hh.mats.ext.color.set(new THREE.Color(pr.wall).lerp(new THREE.Color(['#ffffff', '#f4ead0', '#dfe9f2', '#e8d5b0'][ren + 1]), 0.25)); R(); } });
}

// ---- Garage ---------------------------------------------------------------------------------------------------------------------------------
function owhGarageSlot(hh, i) {
  const h = owhS(), id = hh.pr.id, arr = h.gar[id] || (h.gar[id] = []), e = arr[i], owned = OW.VKEYS.filter(k => OW.save.owned[k] || k === 'f1' || k === 'sport');
  const b = owhWin(`<h3>🚗 ${MZ('Garagenplatz ', 'Garage bay ')}${i + 1}</h3><p>${e ? owT(OW.VEH[e.t].n) : MZ('Leer', 'Empty')}</p><h4>${MZ('Fahrzeug ausstellen', 'Display vehicle')}</h4><div class="owh-chips">${owned.map(k => `<button class="pill${e && e.t === k ? ' on' : ''}" data-car="${k}" type="button">${OW.VEH[k].ic} ${owT(OW.VEH[k].n)}</button>`).join('')}</div>${e ? `<h4>${MZ('Farbe', 'Colour')}</h4><div class="owh-sw">${OW.PAL.map(c => `<button class="sw${e.c === c ? ' on' : ''}" data-col="${c}" style="background:${c}" type="button"></button>`).join('')}</div>` : ''}<div class="ow-btns"><button class="btn" data-back type="button">← ${MZ('Zurück', 'Back')}</button>${e ? `<button class="btn" data-clr type="button">${MZ('Leeren', 'Clear')}</button><button class="btn pri" data-drive type="button">🚗 ${MZ('Mitnehmen & losfahren', 'Take out & drive')}</button>` : ''}</div>`);
  b.querySelector('[data-back]').onclick = () => { OWH.tab = 'gar'; owhHouseMenu(hh); };
  b.querySelectorAll('[data-car]').forEach(x => x.onclick = () => { arr[i] = { t: x.dataset.car, c: (e && e.c) || OW.save.veh[x.dataset.car] && OW.save.veh[x.dataset.car].col || OW.PAL[0] }; owhApply(hh); owSaveNow(); owhGarageSlot(hh, i); });
  b.querySelectorAll('[data-col]').forEach(x => x.onclick = () => { e.c = x.dataset.col; if (OW.save.veh[e.t]) OW.save.veh[e.t].col = e.c; owhApply(hh); owSaveNow(); owhGarageSlot(hh, i); });
  const clr = b.querySelector('[data-clr]'); if (clr) clr.onclick = () => { arr[i] = null; owhApply(hh); owSaveNow(); owhGarageSlot(hh, i); };
  const dr = b.querySelector('[data-drive]'); if (dr) dr.onclick = () => { owModalClose(); const gd = hh.gdoor; owSpawnVeh(e.t, gd.x, gd.z + 8, 0); OW.pl.x = gd.x + 3; OW.pl.z = gd.z + 5; owToast('🚗 ' + MZ('Fahrzeug steht vor der Garage. [E] zum Einsteigen.', 'Vehicle is outside the garage. [E] to enter.')); };
}

// ---- Einrichtungsmodus -----------------------------------------------------------------------------------------------------------------------
function owhEditStart(hh, id, fromIdx) {
  while (OW.modals.length) owModalClose(); const h = owhS(), arr = h.pl[hh.pr.id] || (h.pl[hh.pr.id] = []); let held = null;
  if (fromIdx != null) { held = arr.splice(fromIdx, 1)[0]; id = held.i; owhApply(hh); }
  const it = OWHF[id]; if (!it) return; const ed = OWH.ed = { hh, id, it, c: held ? held.c : it.col, r: held ? held.r || 0 : 0, held, x: 0, z: 0, ghost: null };
  owhGhost(ed); const bar = document.createElement('div'); bar.id = 'owhBar'; bar.className = 'owh-bar'; $('#owOv').appendChild(bar); owhBar();
}
function owhGhost(ed) {
  if (ed.ghost) { ed.hh.g.remove(ed.ghost); } const g = owhFurnMesh(ed.it, ed.c); g.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.62; o.castShadow = false; } }); ed.hh.g.add(g); ed.ghost = g;
}
function owhBar() { const b = $('#owhBar'), ed = OWH.ed; if (!b || !ed) return; b.innerHTML = `<b>🛋 ${owhE(owT({ de: ed.it.n[0], en: ed.it.n[1] }))}</b> · <kbd>E</kbd> ${MZ('platzieren', 'place')} · <kbd>R</kbd> ${MZ('drehen', 'rotate')} · <kbd>C</kbd> ${MZ('Farbe', 'colour')}${ed.held ? '' : ' · <kbd>G</kbd> ' + MZ('greifen', 'grab') + ' · <kbd>Z</kbd> ' + MZ('aufnehmen', 'pick up')} · <kbd>X</kbd> ${MZ('beenden', 'finish')}`; }
function owhEditEnd(cancel) {
  const ed = OWH.ed; if (!ed) return; if (ed.held && !ed.donePlaced) { const arr = owhS().pl[ed.hh.pr.id]; arr.push(ed.held); } if (ed.ghost) ed.hh.g.remove(ed.ghost); OWH.ed = null; const b = $('#owhBar'); if (b) b.remove(); owhApply(ed.hh); owSaveNow();
}
function owhNearest(ed, maxD) { const arr = owhS().pl[ed.hh.pr.id] || []; let bi = -1, bd = maxD; arr.forEach((f, k) => { const d = Math.hypot(f.x - ed.x, f.z - ed.z); if (d < bd) { bd = d; bi = k; } }); return bi; }
function owhEditTick() {
  const ed = OWH.ed, p = OW.pl, hh = ed.hh, pr = hh.pr, hw = pr.w / 2, hd = pr.d / 2; let lx = p.x + Math.sin(p.yaw) * 2.3 - hh.wx, lz = p.z + Math.cos(p.yaw) * 2.3 - hh.wz;
  lx = Math.max(-hw + 0.55, Math.min(hw - 0.55, lx)); lz = Math.max(-hd + 0.55, Math.min(hd - 0.55, lz)); let ry = ed.r;
  if (ed.it.pl === 'w') { const dl = [lx + hw, hw - lx, lz + hd, hd - lz], m = Math.min(...dl), s = dl.indexOf(m); if (s === 0) { lx = -hw + 0.27; ry = Math.PI / 2; } else if (s === 1) { lx = hw - 0.27; ry = -Math.PI / 2; } else if (s === 2) { lz = -hd + 0.27; ry = 0; } else { lz = hd - 0.27; ry = Math.PI; } }
  ed.x = lx; ed.z = lz; ed.ry = ry; ed.ghost.position.set(lx, owhFY(ed.it), lz); ed.ghost.rotation.y = ry;
}
function owhEditPlace() {
  const ed = OWH.ed, h = owhS(), arr = h.pl[ed.hh.pr.id] || (h.pl[ed.hh.pr.id] = []);
  if (!ed.held) { if (!(h.inv[ed.id] > 0)) { owToast(MZ('Nicht mehr im Inventar.', 'Out of inventory.'), true); return owhEditEnd(); } h.inv[ed.id]--; if (!h.inv[ed.id]) delete h.inv[ed.id]; }
  arr.push({ i: ed.id, x: ed.x, z: ed.z, r: ed.ry, c: ed.c }); ed.donePlaced = true; owToast('✔ ' + MZ('Platziert', 'Placed')); owSaveNow();
  const hh = ed.hh, id = ed.id, c = ed.c; owhEditEnd(); if (h.inv[id] > 0) { owhEditStart(hh, id); if (OWH.ed) { OWH.ed.c = c; owhGhost(OWH.ed); } } else owhApply(hh);
}
function owHomeKey(c) {
  if (OW.modals.length || !OW.on) return false; const ed = OWH.ed;
  if (OWH.sit) { if (c === 'Escape' && OWH.sit.done) { owhStand(); return true; } if (c === 'KeyE' && OWH.sit.done) { owhSimMenu(); return true; } return c === 'Escape'; }
  if (ed) {
    if (c === 'Escape' || c === 'KeyX') { owhEditEnd(); return true; }
    if (c === 'KeyR') { ed.r += Math.PI / 2; return true; }
    if (c === 'KeyE') { owhEditPlace(); return true; }
    if (c === 'KeyC') { const list = [ed.it.col].concat(OW.PAL); if (ed.it.tint) { const i = list.indexOf(ed.c); ed.c = list[(i + 1) % list.length]; owhGhost(ed); } return true; }
    if (c === 'KeyG' && !ed.held) { const k = owhNearest(ed, 2.2); if (k < 0) { owToast(MZ('Nichts in Reichweite.', 'Nothing in reach.'), true); return true; } const hh = ed.hh, h = owhS(); const f = h.pl[hh.pr.id][k]; owhEditEnd(); owhEditStart(hh, null, h.pl[hh.pr.id].indexOf(f)); return true; }
    if (c === 'KeyZ' && !ed.held) { const k = owhNearest(ed, 2.2); if (k < 0) { owToast(MZ('Nichts in Reichweite.', 'Nothing in reach.'), true); return true; } const h = owhS(), arr = h.pl[ed.hh.pr.id], f = arr.splice(k, 1)[0]; h.inv[f.i] = (h.inv[f.i] || 0) + 1; owhApply(ed.hh); owToast('📦 ' + MZ('Aufgenommen', 'Picked up')); return true; }
    return false;
  }
  if (c === 'KeyB') { const hh = owhHouseAt(OW.pl, 0); if (hh && owhCan(hh)) owhHouseMenu(hh); else owhCatalog(); return true; }
  return false;
}

// ---- Simulator -------------------------------------------------------------------------------------------------------------------------------
function owhSit(hh) {
  if (OWH.sit) return; const p = OW.pl; if (OW.veh && p.mode === 'car') return; OWH.sit = { hh, t: 0, from: OW.cam.position.clone(), look0: new THREE.Vector3(p.x + Math.sin(p.yaw) * 5, hh.Y + 1.2, p.z + Math.cos(p.yaw) * 5), done: false };
}
function owhStand() {
  const s = OWH.sit; if (!s) return; const hh = s.hh, p = OW.pl; OWH.sit = null; if (p.fig) p.fig.visible = true; p.x = hh.wx + hh.simX; p.z = hh.wz + hh.simZ + 2.6; p.yaw = Math.PI; p.y = owGround(p.x, p.z, 0); const sm = $('#owhSim'); if (sm) sm.remove(); while (OW.modals.length) owModalClose();
}
function owhSimMenu() {
  const s = OWH.sit; const trk = (state && state.trackIdx) || 0;
  const b = owhWin(`<h3>🏎 ${MZ('Heim-Simulator', 'Home simulator')}</h3><p class="mute">${MZ('Verwendet die vollständige Rennphysik des Spiels. Nach dem Rennen kommst du zurück ins Haus.', 'Uses the game’s full race physics. After the session you return to your house.')}</p><label class="owh-rng">${MZ('Strecke', 'Track')} <select id="simTrk">${TRACKS.map((t, i) => `<option value="${i}"${i === trk ? ' selected' : ''}>${t.country} · ${t.circuit}</option>`).join('')}</select></label><div class="ow-menu"><button class="btn pri" data-m="tt" type="button">⏲ ${MZ('Zeitfahren (Time Trial)', 'Time Trial')}</button><button class="btn" data-m="quick" type="button">⚡ ${MZ('Schnelles Rennen', 'Quick Race')}</button><button class="btn" data-m="free" type="button">🔧 ${MZ('Training (Practice)', 'Practice')}</button><button class="btn" data-m="quali" type="button">⏱ ${MZ('Hotlap (Qualifying)', 'Hotlap (qualifying)')}</button><button class="btn" data-m="champ" type="button">🌍 ${MZ('Meisterschaft', 'Championship')}</button></div><div class="ow-btns"><button class="btn" data-up type="button">⬆ ${MZ('Aufstehen', 'Stand up')}</button></div>`);
  b.querySelector('[data-up]').onclick = () => { owModalClose(); owhStand(); };
  b.querySelectorAll('[data-m]').forEach(x => x.onclick = () => owhSimGo(x.dataset.m, +b.querySelector('#simTrk').value));
}
function owhSimGo(mode, ti) {
  owhStand(); owSaveNow(); state.trackIdx = ti; try { if (typeof saveState === 'function') saveState(); } catch (e) { /* */ }
  owExitTo(() => { OWH.ret = true; const t = document.createElement('div'); t.id = 'simTag'; t.className = 'sim-tag'; t.textContent = '🏠 HOME SIMULATOR'; document.body.appendChild(t); if (mode === 'champ' && MODE_HANDLERS.champ) MODE_HANDLERS.champ(); else launchMode(mode === 'champ' ? 'quick' : mode); });
}
{ const rm = renderMain; renderMain = function () { rm.apply(this, arguments); const t = document.getElementById('simTag'); if (OWH.ret && !(typeof OW !== 'undefined' && OW.on)) { OWH.ret = false; if (t) t.remove(); setTimeout(() => { try { openOW(); } catch (e) { console.warn(e); } }, 150); } else if (t && !OWH.ret) t.remove(); }; }

// ---- Frame-Logik: Türen, Licht, Drehteller, Fenster, Kamera ------------------------------------------------------------------------------
function owhLights(dt) {
  const p = OW.pl, hh = owhHouseAt(p, -0.3);
  if (!OWH.lt || OWH.lt[0].parent !== OW.S) { OWH.lt = [0, 1].map(() => { const l = new THREE.PointLight(0xffd9a0, 0, 15, 1.7); OW.S.add(l); return l; }); }
  const cfg = hh ? owhCfg(hh.pr.id) : null; let goal = hh ? (cfg.lb == null ? 1 : cfg.lb) * 1.1 : 0;
  if (hh) { const pr = hh.pr, lc = owhLIGHT[cfg.lc || 0]; const rs = hh.rooms.slice().sort((a, b) => Math.abs(a.cx + hh.wx - p.x) - Math.abs(b.cx + hh.wx - p.x)); OWH.lt.forEach((l, i) => { const r = rs[Math.min(i, rs.length - 1)]; l.position.set(hh.wx + r.cx, hh.Y + 2.7, hh.wz + (i ? -1.5 : 1.5)); if (lc[2]) l.color.set(lc[2]); else l.color.setHSL((OW.clock * 0.08) % 1, 0.9, 0.6); }); OWH.last = hh; }
  OWH.lt.forEach(l => { l.intensity += (goal - l.intensity) * Math.min(1, dt * 5); });
}
function owhTick(dt) {
  const p = OW.pl; OWH.list = OWH.list.filter(hh => OW.poiLive.get(hh.ent.P.id) === hh.ent); if (!OWH.list.length && !OWH.sit && !OWH.ed) return;
  const t = OW.clock || 0; if (OWH.rgb) OWH.rgb.color.setHSL((t * 0.12) % 1, 1, 0.55);
  for (const hh of OWH.list) {
    const near = Math.hypot(p.x - hh.wx, p.z - hh.wz) < hh.pr.w; if (!near) continue; const can = owhCan(hh), d = hh.door;
    d.o += ((can && Math.hypot(p.x - d.x, p.z - d.z) < 5.2 ? 1 : 0) - d.o) * Math.min(1, dt * 4); d.pivot.rotation.y = -d.o * 1.5; d.col.off = d.o > 0.5;
    if (hh.gdoor) { const g = hh.gdoor; g.o += ((can && Math.hypot(p.x - g.x, p.z - g.z) < 9 ? 1 : 0) - g.o) * Math.min(1, dt * 3); g.gp.position.y = g.o * 3.05; g.col.off = g.o > 0.5; }
    hh.mats.win.emissiveIntensity = (OW.night || 0) * 0.9;
    hh.tt.forEach(gp => { const car = gp.children.find(c => c.userData.car); if (car) car.rotation.y += dt * (Math.hypot(p.x - (hh.wx + gp.position.x), p.z - (hh.wz + gp.position.z)) < 9 ? 0.6 : 0.12); });
  }
  owhLights(dt);
  if (OWH.ed) owhEditTick();
  const s = OWH.sit; if (s) {
    const hh = s.hh; s.t += dt; p.x = hh.wx + hh.simX; p.z = hh.wz + hh.simZ + 0.75; p.yaw = Math.PI; p.y = owGround(p.x, p.z, 0); p.walk = 0; if (p.fig) p.fig.visible = s.t < 0.5;
    if (s.t >= 1.3 && !s.done) { s.done = true; owhSimMenu(); }
  }
}
{ const wa = owWorldAnim; owWorldAnim = function (dt) { wa.apply(this, arguments); try { owhTick(dt); } catch (e) { if (!OWH.err) { OWH.err = 1; console.warn('owhTick', e); } } }; }
{ const oc = owCamera; owCamera = function (dt) {
  oc.apply(this, arguments); const s = OWH.sit, cam = OW.cam;
  if (s) { const hh = s.hh, k = Math.min(1, s.t / 1.2), e = k * k * (3 - 2 * k), eye = new THREE.Vector3(hh.wx + hh.simX, hh.Y + 1.2 + Math.sin(OW.clock * 1.3) * 0.004, hh.wz + hh.simZ + 0.5), tg = new THREE.Vector3(hh.wx + hh.simX, hh.Y + 1.1, hh.wz + hh.simZ - 3); cam.position.copy(s.from).lerp(eye, e); cam.lookAt(s.look0.clone().lerp(tg, e)); return; }
  const hh = owhHouseAt(OW.pl, -0.3); if (hh && OW.pl.mode === 'foot') { const hw = hh.pr.w / 2 - 0.35, hd = hh.pr.d / 2 - 0.35, cp = cam.position; cp.x = Math.max(hh.wx - hw, Math.min(hh.wx + hw, cp.x)); cp.z = Math.max(hh.wz - hd, Math.min(hh.wz + hd, cp.z)); cp.y = Math.min(cp.y, hh.Y + 3.1); cam.lookAt(OW.pl.x, OW.pl.y + 1.45, OW.pl.z); }
}; }
{ const cl = owClose; owClose = function () { OWH.ed = null; OWH.sit = null; OWH.list.length = 0; OWH.win = null; OWH.lt = null; cl.apply(this, arguments); }; }
