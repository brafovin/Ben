# Manager-Modus ("F1 Empire") – Spezifikation (verbindlich für Modell- und UI-Agent)

Projekt: `/home/user/Ben/f1-racing`, Einzel-Build via `bash build.sh` (src/*.js in EINEM globalen Script-Scope → Namenskollisionen vermeiden:
**alle neuen globalen Namen beginnen mit `mgr`/`Mgr`/`MGR_`**; Funktionsdeklarationen sind gehoistet, `const/let` aus späteren Dateien sind beim Top-Level-Aufruf in TDZ).
Neue Dateien in build.sh NACH `arena.js chaos.js`, VOR `ui.js`: JS `mgr.js mgr2.js mgrui.js`, CSS `mgr.css` (nach chaos.css).
Sprachen: nur DE/EN via `MZ(de,en)` (meta.js). three.js r128, localStorage via `store.get/set` (Präfix `gp.`), `el(tag,cls,html)`, `$()` existieren.
Nicht ersetzen: 3D-Engine, Rennphysik, bestehende Modi/Shop/Admin (Code 1305)/Arena/Chaos/Meta. Referenzmuster zum Einhängen: `src/arena.js`
(`MODE_HANDLERS.<id>`, `MODE_LIST.splice`, `MODE_ICON`, I18N `m_<id>`/`m_<id>_d`, Wrapper von `startSession`/`histAdd`/`renderMain`/`leaveSession`, `session.opts.meta`).

## Was die Rennsimulation verwendet (NICHT ändern, nur füttern)
`TEAMS[i]` = `{id,name,short,color,accent,ui,pace(0.86..0.99),drivers:[{id?,num,first,last,tla,nat,skill(0.85..0.995)}]}`; Auto-Leistung `perf = team.pace*0.55 + drv.skill*0.45`
(`game.js` ~Z.89/144, `makeCar`→`k=clamp((perf-0.86)/0.13)`). Persönlichkeit: `PERSONA[tla]={agg,defP,err,pace,style}` (persona.js) – `err` Fehlerquote, `pace` %-Bonus.
Fahrerwechsel zwischen Teams existiert (universe.js `mktSwapSeat`, Overlay `mkt.drv`), Admin-Overlay `adm.team`. Manager-Modus schreibt seine Werte vor jedem Rennen in `TEAMS[].pace`,
`TEAMS[].drivers[]` (skill, Reihenfolge/Austausch, num/first/last/tla/nat) und `PERSONA[tla]` und stellt die Original-Werte beim Verlassen des Manager-Modus wieder her (Snapshot beim Betreten).

## Zustand (Store-Key `mgr`, JSON, kompakt halten – 20+ Saisons!)
`mgr()` → aktuelles State-Objekt oder `null`; `mgrSave()`; `mgrNew(opts)`; `mgrLoad(slot)`; `mgrSlots()`→[{id,name,t,desc}]; `mgrSaveSlot(name)`; `mgrDelSlot(id)`; `mgrExit()`.
```
M = { v:1, name:'Karriere', season:2026, round:0 /*0..23 nächster Lauf*/, calendar:[trackIdx×24], sprint:[roundIdx..], phase:'season'|'offseason',
  me: teamId, founded:bool, teams:{[tid]:T}, drivers:{[did]:D}, staff:{[sid]:S}, market:{sponsors:[Offer], drivers:[did], staff:[sid]},
  board:{trust:0..100, exp:{pos,budget}, goals:[Goal], warn:0, fired:false, investors:[{name,stake,..}], crisis:null|{..}},
  rules:{year, cap:€, engine:{..}, aero:{..}, votes:[{id,txt,yes,no,my:null|true|false,done}], log:[..]},
  fans:0..100 (Team-Feld), news:[{t:'season.round',cat,txt,tid?}] (max 150), 
  weekend:{round,stage:'brief'|'fp'|'setup'|'quali'|'race'|'review', brief:{[did]:'att'|'bal'|'con'}, setupQ:0..100, fpDone, orders:null|{..}, radioLog:[..]},
  hist:{seasons:[{year,champD,champT,drvTable:[[did,name,tid,pts,w,p]..top10],teamTable:[[tid,pts]..],results:[{r,trk,win:did,pole:did,fl:did}],me:{pos,pts,budget}}], 
        drv:{[did]:{career:[{y,tid,pts,pos,w,p}],wins,pods,poles,titles,races}}, teamsHist:{[tid]:{titles,wins,seasons:[[y,pos,pts]]}}, records:{...} },
  stats:{races,wins,pods,poles,titles,spent,earned}, ver:'..' }
T = { id,name,short,color,accent,ui,logo:{shape:0..5,glyph:'F',c1,c2}, cash:€, debt:€, rep:0..100, fansT:0..100,
  car:{aero,engine,chassis,susp,tyres}  /*je Float 0..100 = aktuelle Bewertung*/, parts:[{id,area,name,gain,visual:'fw|rw|side|floor|nose|halo|diff',round,ok:true|false}],
  proj:[{id,area,name,cost,left /*Rennen bis fertig*/,total,gain,risk,staffMul,delayed:bool}], 
  fac:{hq,wind,sim,rnd,prod,qual} /*Stufen 1..5*/, facBuild:null|{k,left,cost}, prodCap:0..100 /*Teile-Kapazität*/, reliab:0..100,
  staff:{prin:sid, tech:sid, chief:sid, eng:[sid..], mech:[sid..], aero:[sid..]}, drivers:[did,did], reserve:did|null, academy:[did..],
  sponsors:[{id,name,tier:1..4,perRace:€,bonus:{kind:'pos|win|pod|champ|pts',val:€,thr},until:year,sat:0..100,sector}], merch:{lvl,perRace}, campaign:null|{k,left,cost,fansGain},
  ledger:{year,inc:{prize,sponsor,merch,bonus,invest},exp:{drivers,staff,dev,fac,prod,race,debt}} /*laufende Saison*/, ledHist:[{y,inc,exp,net,cash}] (max 25),
  ai:{style:'aggr'|'bal'|'cons',patience:1..5,fireAt:int}, season:{pts,w,p,pos}, rivalTid:tid|null }
D = { id,first,last,tla,nat,num,age, attr:{speed,cons,exp,wet,iq}/*0..100*/, pot:0..100, morale:0..100, pers:{kind:'leader|calm|hot|team|diva|rookie',ego:0..100,loyal:0..100},
  team:tid|null, role:'main|reserve|academy|free|retired', contract:{salary:€/Jahr,until:year,clause:{..}}|null, wants:{salary,years}, rival:did|null, form:[last5 pos],
  slot:{ti,di}|null /*Position im TEAMS-Array während der Saison*/, stats:{} }
S = { id,name,role:'prin|tech|chief|eng|mech|aero',skill:0..100,exp:0..100,salary:€,age,team:tid|null,until:year }
```
Eigenes Team: `T=M.teams[M.me]`. Alle Teams (auch KI!) nutzen DIESELBEN Regeln/Funktionen (Budget, Gehälter, Entwicklung, Verträge) – nur Entscheidungen kommen von `mgrAI*`.

## Öffentliche API (Modell-Agent liefert, UI-Agent verwendet – Signaturen fix; Rückgabe `{ok:true,...}` oder `{ok:false,err:'Text (MZ)'}` bei Aktionen)
Start/Verwaltung
- `mgrNew({mode:'take'|'found', teamId?, name?, short?, color?, accent?, logo?, replaceId?, difficulty:1..3, seed?})` – takeover: bestehendes Team; found: `replaceId` = Teamslot der ersetzt wird (neues Team: kleines Budget, junge Fahrer, Rep niedrig). Setzt `state.teamIdx/drvIdx`, Snapshot, speichert.
- `mgrActive()` bool; `mgrEnter()`/`mgrExit()` (Original-TEAMS-Snapshot wiederherstellen); `mgrReset()` löscht Karriere (mit Bestätigung im UI).
- `mgrTeam(tid?)`, `mgrDrv(did)`, `mgrStaff(sid)`, `mgrMyTeamIdx()` (Index in TEAMS), `mgrRatings(tid)`→`{pace, power, aero, chassis, susp, tyres, reliab, drv:[{did,skill,eff,morale}]}` (die Werte, die in die Simulation gehen).
- `mgrMoney(n)` → formatiert („12,4 Mio. €“); `mgrDate()` → `{season,round,label}`.
Fahrer
- `mgrFreeAgents()` ([D]), `mgrOffer(did,{salary,years})`→`{ok,accepted,counter?:{salary,years},msg}` (Persönlichkeit, Moral, Teamstärke, Rep, Ego beeinflussen), `mgrSign(did,{salary,years},slot:0|1|'reserve'|'academy')`, `mgrFire(did)` (Abfindung), `mgrRenew(did,{salary,years})`, `mgrPromote(did)` (Academy→Hauptteam, ersetzt Slot), `mgrAcademySign(did)`, `mgrAcademyTrain(did,focus)`, `mgrGenTalents()` (neuer Jahrgang), `mgrJuniorSeries()` (Ergebnis Junior-Serie pro Talent), `mgrReserveTest(did)`.
- `mgrDriverPublic(did,kind)`/`mgrInterview(did,'praise|neutral|critic')` (öffentliche Aussagen/Interviews: Moral, Fans, Sponsoren, Teamkollegen-Konflikt), `mgrDispute(a,b)` Streitigkeiten, `mgrTeamOrder(kind)`.
Personal
- `mgrStaffPool(role?)`, `mgrHire(sid,{salary,years})`, `mgrFireStaff(sid)`, `mgrStaffBonus(tid)`→{dev,aero,eng,pit,strategy,quality,..} (Effekte auf Entwicklungsgeschwindigkeit, Boxenstopps, Strategie, Setup).
Entwicklung / Fabrik / Produktion
- `mgrDevOptions(area)`→[{id,name,cost,races,gain,risk}] (Windkanal/Simulator/Personal ändern Dauer, Gewinn, Risiko), `mgrStartProject(area,optId)`, `mgrCancelProject(id)`, `mgrDevTree()`→Entwicklungsbaum-Daten {areas:[{area,nodes:[{id,name,state:'done|active|open|locked',needs:[id],gain}]}]}.
- `mgrFacInfo()`→Stufen/Kosten/Effekte, `mgrBuild(kind)` (hq,wind,sim,rnd,prod,qual), `mgrSetProdPriority(..)`, Qualität → Ausfallrate/Teilefehler, Produktionskapazität → wie viele Teile pro Rennen, Verzögerungen (`delayed`).
Finanzen / Sponsoren / Marketing
- `mgrFinance()`→{cash,debt,cap,capUsed,inc,exp,net,forecast,ledger,ledHist}, `mgrEmergencyFunding(kind:'loan'|'investor'|'sellshare')`, `mgrSetBudget({dev,fac,race})` Verteilung.
- `mgrSponsorOffers()`→[Offer], `mgrSignSponsor(offerId)`, `mgrDropSponsor(id)`, `mgrMerch(lvl)`, `mgrCampaign(kind)` (Marketingkampagnen), Sponsorenzufriedenheit/-kündigung.
Board / Welt / Regeln
- `mgrBoard()`→{trust,goals,warn,fired,expect,investors,crisis}, `mgrTakeover(tid)` (Übernahmeangebot KI-Team falls Krise), `mgrVote(ruleId,bool)`, `mgrRules()`→aktuelle Regeln (Budgetobergrenze, Motorenregeln, Aero-Regeln, nächste Änderungen), Regeländerungen wirken auf `car`-Ratings/Kosten (Offseason: „Reset“ Aero/Engine anteilig).
- `mgrNews(n,filter)`, `mgrCalendar()`→[{round,trk,date,sprint,done,result}], `mgrStandings()`→{drivers:[..],teams:[..]}, `mgrHistory()`, `mgrRecords()`, `mgrDriverCareer(did)`.
Rennwochenende
- `mgrWeekend()`→Zustand, `mgrBrief(did,'att|bal|con')`, `mgrFP(mode:'play'|'sim')`→Setup-/Reifenwissen (`setupQ`), `mgrQualiPlan({tyre,runs})`, `mgrStartRace(opts)` → startet 3D-Rennen mit `startSession` (Spieler fährt `drivers[drvIdx]`; Teamkollege KI mit Anweisung/Persönlichkeit), `mgrQuickSim()` → Ergebnis ohne 3D (statistisches Rennmodell: perf, Zuverlässigkeit, Strategie, Wetter, Streckenfaktor, Rauschen; für alle 22 Autos), `mgrRaceDone(rk,info)` (Ergebnis → Punkte, Preisgeld, Boni, Sponsoren, Moral, Board, News, Historie), `mgrRaceReview()` Analyse.
- Live im 3D-Rennen: `mgrLiveOrder(kind:'swap|hold|push|save|pit')`, Teamfunk-Texte (Radio-System existiert: `broadcast.js`), Sichtbare Update-Teile (Visual-Hook in `makeCarModel`-Nachlauf).
Saisonablauf / Welt
- `mgrAdvance()` – nach jedem Lauf (3D oder Sim): KI-Teams entwickeln/verpflichten/entlassen/finanzieren, Moral/Verträge/News, Board-Update. `mgrSimSeasonRest()` (Rest der Saison simulieren, für Tests/Performance), `mgrEndSeason()` → Offseason (Verträge laufen aus, Fahrermarkt dynamisch, Alterung/Entwicklung, Rücktritte, Regeländerungen+Abstimmung, Übernahmen/Insolvenzen/Investoren, neue Saison), `mgrNextSeason()`.
- KI-Teams: Entscheidungen über `mgrAIRound(T)` / `mgrAIOffseason(T)`; Fahrer verpflichten/Verträge verlängern/entlassen bei schlechter Leistung, Personal tauschen, Sponsoren suchen, Entwicklung nach Budget, Reaktion auf Saisonergebnis.

## Verbindung zur Simulation (Integrations-Pflichten, Modell-Agent)
1. `mgrApplyToSim()` vor jedem 3D-Rennen/Quali: schreibt `TEAMS[i].pace` (aus Aero/Motor/Chassis/Aufhängung/Reifen + Staff + Fabrik + Setup-Qualität + Streckenpassung), `drivers[].skill` (aus speed/cons/exp/Moral), `PERSONA[tla].err/pace` (consistency/Moral), Wetter-Skill (`wet` → bei Regen skill-Abzug/-Bonus), Moral<35 → Leistungseinbußen/Fehler, Teamkollegen-Reihenfolge, Namen/Farben/Logo des eigenen Teams.
2. Aufrüstteile sind im Rennen sichtbar (Mesh-Marker in Teamfarbe/Akzent am Auto der Teams mit installierten Teilen, Toast „Update: …“ bei neuem Teil) und wirksam (Werte oben).
3. Reale Rennergebnisse (`histAdd` / `raceResults`) → `mgrRaceDone`. Nicht-3D-Läufe → `mgrQuickSim` (gleiche Wertebasis!). Qualifying/Training: optional per 3D (bestehende Sessions) oder simuliert.
4. Bestehende `career`/Arena/Meta-Logik unberührt lassen; Meta-XP/Quests dürfen `metaEvent('race',…)` weiter bekommen (nur wenn 3D gespielt).
5. Speicherstand: Key `mgr` + eigene Slots (`mgr.slots`) UND automatisch Teil des vorhandenen Spielstand-Managers (alle `gp.*`-Keys werden dort gesichert → `mgr` muss JSON-kompakt bleiben; Historie komprimieren, Nachrichten max. 150, ledHist max. 25).
6. Performance: `mgrSimSeasonRest` für 24 Rennen < 300 ms; 20 Saisons < 15 s (Playwright-Test); State < 1.5 MB nach 20 Saisons.

## UI (UI-Agent) – Haupteintrag `MODE_HANDLERS.mgr` (Icon 📊), Overlay `#mgrOv` Vollbild, linke Navigation, Tabs:
Dashboard · Fahrer · Personal · Fahrzeugentwicklung (inkl. Entwicklungsbaum) · Finanzen (Tabellen+Diagramme) · Sponsoren & Marketing · Transfermarkt · Forschung · Fabrik · Akademie · Vorstand (Boardroom) · Rennkalender · Nachrichten · Statistiken/Historie (Saisonarchiv, Rekorde, Karriereverläufe) · Regeln & Abstimmungen · Rennwochenende (Briefing → Training → Setup → Quali → Rennen → Analyse; Live-Teamorders/Funk im Rennen als kleines Overlay) · Spielstand (Slots, Neu, Laden, Export).
Start-Assistent: „Bestehendes Team übernehmen“ (11 Teams mit Stärke/Budget/Fahrern) oder „Neues Team gründen“ (Name, Kürzel, Farben, Logo-Editor mit Canvas-Vorschau, Lackierungsvorschau, zu ersetzender Slot, Schwierigkeit). Animierte Dashboards (Zahlenzähler, Balken), Diagramme (Canvas/SVG: Budgetverlauf, Punkteverlauf, Leistungsentwicklung), Verträge-Übersicht, Fahrerprofile (Attribute-Radar, Moral, Persönlichkeit, Vertrag), mobil nutzbar (≤800px).
Alle Buttons müssen echte API-Aktionen auslösen; Fehler (`ok:false`) als Toast; Bestätigung bei kritischen Aktionen (Entlassen, Reset).

## Abweichungen / Ergänzungen (Modell-Agent, Stand der Umsetzung in src/mgr.js + src/mgr2.js)
Alle Aktionen liefern `{ok:true,..}` / `{ok:false,err}`. Zusätzlich zur Spezifikation existieren:
- **Kalender**: 24 Runden (= `TRACKS.length`). Immer `M.calendar.length` benutzen. Sprint-Runden in `M.sprint` (Standard 6, per Abstimmung änderbar). Der Sprint wird nur punktemäßig simuliert (Ergebnis in `M.last.sprint`), nie in 3D.
- **mgrRaceDone(rk,info)** akzeptiert entweder Auto-Objekte (3D) oder Zeilen `{did,tid,pos,dnf,grid,fl}` und ruft **selbst `mgrAdvance()`** auf. `mgrAdvance()` ist idempotent (`{ok:true,noop:true}`, wenn nichts offen ist) – nach `mgrQuickSim()` also nicht zusätzlich nötig, aber harmlos. `mgrQuickSim()` gibt `{ok,rows:[{pos,did,tid,grid,dnf,fl,pole,pts}],pos:[..eigene Plätze],pts,win}` zurück. Das Ergebnis des letzten Rennens steht in `M.last`.
- **Saisonende**: Nach dem letzten Rennen ist `M.round===calendar.length` und `M.phase==='season'` → `mgrEndSeason()` (→ `phase:'offseason'`, gibt `{ok,champ:{did,name,tid},champT,myPos,rows:mgrStandings()}`), dann in der Winterpause Verträge/Markt/Abstimmung, dann `mgrNextSeason()`. Vertragsende: `contract.until` = letztes Saisonjahr; nicht verlängerte Fahrer/Personal des eigenen Teams gehen erst in `mgrNextSeason()`. KI-Teams verlängern/entlassen schon in `mgrEndSeason()` (Spieler hat so Vorkaufsrecht auf den Markt) und füllen ihre Plätze in `mgrNextSeason()`.
- **Zusatzfunktionen**: `mgrTeamInfo(tid)` (Start-Assistent), `mgrLiveActive()`, `mgrStartPractice()`, `mgrStartQuali()` (3D-Quali, danach „Rennen“-Button des Standard-Ergebnisbildschirms), `mgrWeekendStage(s)`, `mgrBackToUI()`, `mgrSetPlayerDriver(0|1)`, `mgrCampaigns()`, `mgrExport()/mgrImport(str)`, `mgrOvr(did|D)`, `mgrSectorName(s)`, `mgrAreaName(a)`, `mgrRoleName(r)`, `mgrStaffOf(T,role)`, `mgrFund`. `mgrSlots()` liefert `{id,name,t,desc}`; Slots liegen komprimiert (LZW) in `gp.mgr.slots` (max. 6).
- **Staff-Bonus** `mgrStaffBonus(tid)` → Brüche (0.12 = +12 %): `dev` (Entwicklungsgeschwindigkeit), `aero` (Aero-Gewinn), `eng` (Setup), `pit`, `strategy`, `quality` (Teilefehler/Zuverlässigkeit), `mgmt` (Sponsoren/Streit), `raw` (Mittelwerte der Rollen).
- **Entwicklungsoptionen**: `mgrDevOptions(area)` liefert nur die *offenen* Knoten des Baums (`id:'aero:a1'`…, Tier 1–4, Felder `cost,races,gain,risk,tier,prod,visual`). `risk` ist 0..1. Der Baum setzt sich jede Saison zurück (neue Generation). Projekt-Slots hängen an der Entwicklungsabteilung (1/2/2/3/4); nach Entwicklungsende folgt Produktion (`prodLeft`, Kapazität `fac.prod`), Verzögerungen setzen `delayed:true`. Teile mit `ok:false` sind Fehlschläge (kein Gewinn, Zuverlässigkeit sinkt).
- **Fahrer**: `mgrSign(did,{salary,years},slot)` verlangt vorher eine annehmbare Offerte (prüft `mgrOffer`-Logik selbst), Handgeld 20 % des Jahresgehalts. Ein besetzter Stammplatz schiebt den bisherigen Fahrer in den (freien) Reserveplatz, sonst Fehlermeldung. Superlizenz ab 18 (Akademie ab 21 nicht mehr aufnehmbar). Fahrer ohne Zweisitzer-Besetzung werden automatisch ersetzt (`mgrEnsureLineup`).
- **Stallorder** (`mgrTeamOrder`): `'free'|'fav0'|'fav1'|'hold'`.
- **Wetter**: `M.weekend.wx` ('dry'|'rain') und `rainP` (Vorhersage). Regen-Fähigkeit wirkt in Schnellsim und im 3D-Rennen (Intervall in mgr2.js).
- **Finanz-Kategorien** in `ledger.exp.debt` enthalten Zinsen und Investoren-Dividenden; `ledger.exp.race` enthält Betriebskosten, Kampagnen, Merch-Ausbau und Unfallreparaturen. Die Obergrenze zählt `staff+dev+fac+prod+race` (nicht Fahrer/Schulden).
- **Board**: `mgrBoard().takeovers` liefert Übernahme-Kandidaten (Winterpause + Krisenteam, oder nach Entlassung kostenlos). Nach `fired:true` bleibt die Simulation nutzbar (Übernahme eines Teams setzt den Vorstand zurück).
- **Verlassen**: `mgrExit()` stellt TEAMS/PERSONA/`DRV_ORIG`/`state.teamIdx` wieder her. Die UI muss `mgrExit()` beim Verlassen des Overlays ins Hauptmenü aufrufen (macht `mgrClose()` schon); als Netz fängt ein `renderMain`-Wrapper ab. Eigene 3D-Rennen starten über `mgrStartRace(opts)` (`opts.laps` Standard 5, `opts.weather`), die Ergebnisseite zeigt statt „Nochmal/Weiter“ den Button „Zurück zum Manager“ und öffnet `mgrOpen('wk')`.
- **Hooks in bestehende Dateien**: keine Änderung an bestehenden Dateien; einzig `SAVE_SKIP.push('gp.mgr.slots')` zur Laufzeit (Spielstand-Manager soll die Manager-Slots nicht mitkopieren).

## UI-Anmerkungen (UI-Agent, src/mgrui.js + src/mgr.css)
- Öffentliche Einstiege: `mgrOpen(tab?)` (Tabs: dash, wk, drv, staff, dev, fac, fin, spon, mkt, acad, board, cal, news, stat, rules, save; ohne Karriere → Start-Assistent), `mgrClose()` (ruft `mgrExit()` und kehrt ins Hauptmenü zurück). Overlay `#mgrOv`; Esc schließt zuerst Dialoge, dann das Overlay.
- Nach einem 3D-Lauf (`mgrStartRace`/`mgrStartPractice`/`mgrStartQuali`) blendet die UI `#mgrOv` aus; `mgrBackToUI()` → `mgrOpen('wk')` öffnet danach direkt die Analyse (`mgrRaceReview()`), sofern die Runde fortgeschritten ist.
- Live-Overlay `#mgLive` (nur wenn `mgrLiveActive()` und `flow` run/countdown und Pause-Overlay verborgen): Buttons Platztausch/Halten/Pushen/Sparen/Boxenruf → `mgrLiveOrder`; Tasten F1 swap, F2 push, F3 save, F4 pit (nur solange das Overlay sichtbar ist).
- Verwendete API-Abweichungen/Annahmen: `mgrNew` bekommt `difficulty` und `diff`; Export = `JSON.stringify(mgr())`, Import akzeptiert JSON (wird per `mgrZip` in das `mgrImport`-Format gepackt) oder den komprimierten String; `mgrQualiPlan` nur Reifen `S`/`M`; `mgrDevOptions().risk` wird als 0..1 interpretiert (>1 → Prozent); Budgetverteilung wird als Prozent normiert an `mgrSetBudget({dev,fac,race})` gesendet.
- Bekannte Lücken: Es gibt keine API für Sprint-Rennen in 3D (nur Punkte-Sim, wird nicht gesondert angezeigt), keine Einzel-Entlassung von Akademiefahrern ohne `mgrFire`, kein Verlauf der Autowerte pro Saison (`Mehrjahresdiagramme` zeigt stattdessen Platz/Punkte/Budget/Einnahmen-Ausgaben).
