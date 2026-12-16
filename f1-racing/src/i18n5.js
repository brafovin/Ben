// Update 5 – Texte (Deutsch + Englisch). Fehlende Sprachen fallen auf Englisch zurück.
Object.assign(I18N.de, {
  drs_ready: 'DRS bereit – in der Zone aktivieren', drs_open: 'DRS offen', drs_closed: 'DRS geschlossen', drs_notyet: 'DRS nicht verfügbar – näher als 1,0 s ranfahren',
  drs_off: 'DRS ist nur im Rennen aktiv', drs_sc: 'DRS gesperrt (Safety Car / Flaggen)', drs_wet: 'DRS gesperrt (Nässe)', drs_early: 'DRS erst ab Runde 3',
  act_drs: 'DRS', k_drs: 'DRS',
});
Object.assign(I18N.en, {
  drs_ready: 'DRS ready – open it in the zone', drs_open: 'DRS open', drs_closed: 'DRS closed', drs_notyet: 'DRS not available – get within 1.0 s',
  drs_off: 'DRS is only active in races', drs_sc: 'DRS disabled (safety car / flags)', drs_wet: 'DRS disabled (wet track)', drs_early: 'DRS from lap 3',
  act_drs: 'DRS', k_drs: 'DRS',
});

Object.assign(I18N.de, {
  m_qpro: 'Qualifying Q1–Q3', m_qpro_d: 'Drei Abschnitte mit Countdown, Live-Zeiten und Ausscheiden. Das Ergebnis ist deine Startaufstellung.',
  qs_time_up: 'Zeit abgelaufen', qs_finish_lap: 'Beende deine laufende Runde', qs_flag: 'ZIELFLAGGE', qs_keep: 'Top {n} kommen weiter', qs_cutline: '— Ausgeschieden —',
  qs_you_out_sim: 'Du bist raus – so endet die Qualifikation', qs_through: 'Weiter in Q{s} – Platz {p}', qs_out: 'Ausgeschieden in Q{s} – Platz {p}',
  qs_next: 'Weiter zu Q{s}', qs_skip: 'Rest der Qualifikation ansehen', qs_grid: 'Startaufstellung ansehen', qs_grid_t: 'Startaufstellung',
  r_qs_end: 'Die Zeit ist um. Beende diese Runde, dann bist du fertig.',
});
Object.assign(I18N.en, {
  m_qpro: 'Qualifying Q1–Q3', m_qpro_d: 'Three sessions with countdown, live times and knock-outs. The result is your starting grid.',
  qs_time_up: 'Time is up', qs_finish_lap: 'Finish your current lap', qs_flag: 'CHEQUERED', qs_keep: 'Top {n} advance', qs_cutline: '— Eliminated —',
  qs_you_out_sim: 'You are out – this is how qualifying ends', qs_through: 'Through to Q{s} – P{p}', qs_out: 'Knocked out in Q{s} – P{p}',
  qs_next: 'On to Q{s}', qs_skip: 'Watch the rest of qualifying', qs_grid: 'View starting grid', qs_grid_t: 'Starting grid',
  r_qs_end: 'Time is up. Finish this lap and you are done.',
});

Object.assign(I18N.de, {
  cs_title: 'Auto-Setup', cs_wx: 'Wetter', cs_fw: 'Frontflügel', cs_rw: 'Heckflügel', cs_rec: 'Empfehlung', cs_reset: 'Zurücksetzen', cs_go: 'Weiter zum Rennen', cs_effect: 'Wirkung',
  cs_e_down: 'Abtrieb', cs_e_top: 'Höchstgeschwindigkeit', cs_e_turn: 'Einlenken', cs_e_rear: 'Heck-Grip', cs_e_brake: 'Bremsstabilität', cs_e_trac: 'Traktion',
  cs_hint: 'Mehr Flügel = mehr Abtrieb und Kurventempo, aber weniger Höchstgeschwindigkeit. Bremsbalance nach hinten: Hinterräder blockieren früher. Weniger Heckflügel: Heck bricht beim Gasgeben eher aus.',
  set_wing_d: 'Vorne mehr Flügel: besseres Einlenken. Hinten mehr Flügel: mehr Grip und Traktion, aber weniger Höchstgeschwindigkeit.',
});
Object.assign(I18N.en, {
  cs_title: 'Car setup', cs_wx: 'Weather', cs_fw: 'Front wing', cs_rw: 'Rear wing', cs_rec: 'Recommended', cs_reset: 'Reset', cs_go: 'Continue to race', cs_effect: 'Effect',
  cs_e_down: 'Downforce', cs_e_top: 'Top speed', cs_e_turn: 'Turn-in', cs_e_rear: 'Rear grip', cs_e_brake: 'Braking stability', cs_e_trac: 'Traction',
  cs_hint: 'More wing = more downforce and cornering speed, but less top speed. Brake balance rearwards: rear wheels lock sooner. Less rear wing: the rear steps out sooner on throttle.',
  set_wing_d: 'More front wing: better turn-in. More rear wing: more grip and traction, but less top speed.',
});

Object.assign(I18N.de, {
  m_driver: 'Fahrer', kit_on: 'Eigenen Fahrer verwenden (ersetzt den gewählten Sitz)', kit_first: 'Vorname', kit_last: 'Nachname', kit_tla: 'Kürzel', kit_num: 'Startnummer',
  kit_num_clash: 'Hinweis: Die Nummer fährt auch {n}.', kit_team: 'Team & Sitz', kit_seat: 'Sitz {n}', kit_portrait: 'Porträt', kit_skin: 'Hautton', kit_hair: 'Frisur', kit_haircol: 'Haarfarbe', kit_eyes: 'Augenfarbe', kit_beard: 'Bart', kit_glasses: 'Brille',
  kit_look: 'Aussehen', kit_helm_main: 'Helm Grundfarbe', kit_helm_acc: 'Helm Akzentfarbe', kit_helm_pat: 'Helm Design', kit_suit_main: 'Anzug Hauptfarbe', kit_suit_sec: 'Anzug Zweitfarbe', kit_glove: 'Handschuhe',
  kit_car: 'Auto', kit_sponsor: 'Sponsor-Schriftzug', kit_sponsor_ph: 'z. B. NOVA', kit_sponsor_col: 'Sponsor-Farbe', kit_car_note: 'Der Schriftzug erscheint seitlich auf dem Auto. Weitere Sponsoren schaltest du unter „Sponsoren“ frei.',
  hair_short: 'Kurz', hair_long: 'Lang', hair_curly: 'Locken', hair_bun: 'Dutt', hair_mohawk: 'Irokese', hair_bald: 'Glatze', beard_none: 'Kein', beard_stubble: 'Stoppeln', beard_full: 'Vollbart', beard_goatee: 'Ziegenbart',
});
Object.assign(I18N.en, {
  m_driver: 'Driver', kit_on: 'Use my own driver (replaces the chosen seat)', kit_first: 'First name', kit_last: 'Last name', kit_tla: 'Code', kit_num: 'Race number',
  kit_num_clash: 'Note: {n} also races with this number.', kit_team: 'Team & seat', kit_seat: 'Seat {n}', kit_portrait: 'Portrait', kit_skin: 'Skin tone', kit_hair: 'Hairstyle', kit_haircol: 'Hair colour', kit_eyes: 'Eye colour', kit_beard: 'Beard', kit_glasses: 'Glasses',
  kit_look: 'Appearance', kit_helm_main: 'Helmet base colour', kit_helm_acc: 'Helmet accent colour', kit_helm_pat: 'Helmet design', kit_suit_main: 'Suit main colour', kit_suit_sec: 'Suit second colour', kit_glove: 'Gloves',
  kit_car: 'Car', kit_sponsor: 'Sponsor lettering', kit_sponsor_ph: 'e.g. NOVA', kit_sponsor_col: 'Sponsor colour', kit_car_note: 'The lettering appears on the side of the car. Unlock more sponsors under “Sponsors”.',
  hair_short: 'Short', hair_long: 'Long', hair_curly: 'Curly', hair_bun: 'Bun', hair_mohawk: 'Mohawk', hair_bald: 'Bald', beard_none: 'None', beard_stubble: 'Stubble', beard_full: 'Full', beard_goatee: 'Goatee',
});
Object.assign(I18N.de, {
  pm_s_design: 'Design', dsg_scheme: 'Farbschema', dsg_accent: 'Akzentfarbe', dsg_auto: 'Standard', dsg_bg: 'Hintergrund', dsg_upload: 'Eigenes Bild', dsg_upload_d: 'Wird verkleinert und nur auf diesem Gerät gespeichert.', dsg_anim: 'Menü-Animationen',
  th_signal: 'Signal', th_neon: 'Neon', th_emerald: 'Smaragd', th_sunset: 'Sonnenuntergang', th_ice: 'Eis', th_violet: 'Violett', th_mono: 'Mono',
  mbg_show: 'Garage', mbg_grid: 'Raster', mbg_night: 'Nachtstadt', mbg_carbon: 'Carbon', mbg_dusk: 'Dämmerung', mbg_image: 'Eigenes Bild',
});
Object.assign(I18N.en, {
  pm_s_design: 'Design', dsg_scheme: 'Colour scheme', dsg_accent: 'Accent colour', dsg_auto: 'Default', dsg_bg: 'Background', dsg_upload: 'Your own image', dsg_upload_d: 'Downscaled and stored on this device only.', dsg_anim: 'Menu animations',
  th_signal: 'Signal', th_neon: 'Neon', th_emerald: 'Emerald', th_sunset: 'Sunset', th_ice: 'Ice', th_violet: 'Violet', th_mono: 'Mono',
  mbg_show: 'Garage', mbg_grid: 'Grid', mbg_night: 'Night city', mbg_carbon: 'Carbon', mbg_dusk: 'Dusk', mbg_image: 'Own image',
});
