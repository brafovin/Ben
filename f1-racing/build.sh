#!/bin/bash
# Baut index.html aus src/ (und kopiert sie ins Repo-Hauptverzeichnis für Hosting)
set -e
cd "$(dirname "$0")"
{
cat <<'HEAD'
<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Formel 1 Rennspiel</title>
<meta name="claude:search" content="Ein 3D-Formel-1-Rennspiel im Browser. Man wählt Sprache (Deutsch oder Englisch), Team, Fahrer und Strecke und fährt Schnelles Rennen, Qualifikation oder eine Karriere-Saison mit Boxenstopps und Funksprüchen. Kameras: Außenansicht, Cockpit, Frontflügel, Heckflügel. Dunkles Timing-Screen-Design; ähnlich wie ein Arcade-Racer.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@700;800;900&family=IBM+Plex+Mono:wght@400;500;600&display=swap" rel="stylesheet">
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
<style>
HEAD
cat src/style.css src/style2.css src/style3.css src/style4.css src/chaos.css src/mgr.css src/landing.css src/chess.css src/cases.css src/build2.css src/studio2.css src/ow.css src/owner.css src/menu25.css src/ow_life.css src/creator.css
echo '</style>'
echo '</head>'
echo '<body>'
cat src/body.html
echo '<script>'
cat src/i18n.js src/i18n2.js src/i18n3.js src/i18n4.js src/i18n5.js src/i18n6.js src/i18n_fr.js src/i18n_es.js src/i18n_it.js src/i18n_nl.js src/i18n_pt.js src/i18n_br.js $(ls src/i18n4_*.js 2>/dev/null) src/data.js src/persona.js src/track.js src/sim.js src/rc.js src/drs.js src/scene.js src/scene2.js src/design.js src/showroom.js src/audio.js src/broadcast.js src/shop.js src/shop2.js src/shopui.js src/garage.js src/world.js src/admin.js src/universe.js src/meta.js src/meta2.js src/pay.js src/meta3.js src/driverkit.js src/profile.js src/opts.js src/theme.js src/qualq.js src/carsetup.js src/game.js src/game2.js src/lessons.js src/modes.js src/modes2.js src/arena.js src/chaos.js src/mgr.js src/mgr2.js src/mgrui.js src/landing.js src/chess.js src/chessui.js src/ow_world.js src/ow_poi.js src/ow_ent.js src/ow_game.js src/ow_ui.js src/ow_life.js src/ow_life2.js src/ow_life3.js src/ow_home.js src/ow_home2.js src/owner.js src/site.js src/preorder.js src/creator.js src/creator2.js src/creator3.js website/videos.js src/vidmgr.js src/build2.js src/cases.js src/studio2.js src/gfx.js src/gfxfx.js src/hub8.js src/studio3.js src/studio3b.js src/studio4.js src/studio4b.js src/menu25.js src/menu25b.js src/menu25c.js src/ui.js
echo '</script>'
echo '</body>'
echo '</html>'
} > index.html
cp index.html ../index.html
rm -rf ../website && cp -r website ../website
echo "index.html: $(wc -c < index.html) bytes"
