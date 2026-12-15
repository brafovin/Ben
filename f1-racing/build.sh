#!/bin/bash
# Baut index.html aus src/
set -e
cd "$(dirname "$0")"
{
cat <<'EOF'
<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Formel 1 Rennspiel</title>
<meta name="claude:search" content="Ein Formel-1-Rennspiel in der Vogelperspektive. Man wählt eines von 11 Teams mit 22 Fahrern und eine von 24 Strecken, startet an der Ampel und fährt gegen 21 KI-Gegner um den Sieg. Dunkles Timing-Screen-Design mit Rundenzeiten, Tower, Minimap und Ergebnistafel; ähnlich wie ein Arcade-Racer oder Top-Down-Racing-Game.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@700;800;900&family=IBM+Plex+Mono:wght@400;500;600&display=swap" rel="stylesheet">
<style>
EOF
cat src/style.css
echo '</style>'
echo '</head>'
echo '<body>'
cat src/body.html
echo '<script>'
cat src/data.js src/track.js src/sim.js src/game.js
echo '</script>'
echo '</body>'
echo '</html>'
} > index.html
cp index.html ../index.html
echo "index.html: $(wc -c < index.html) bytes"
