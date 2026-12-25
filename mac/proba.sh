#!/bin/sh
# Odpala zbudowana aplikacje, przechodzi z menu do skoku i robi zdjecia ekranu: mac/proba.sh katalog. Dla maszyny w chmurze.
cd "$(dirname "$0")/.."
cel="${1:-proba}"; mkdir -p "$cel"
klawisz() { osascript -e "tell application \"System Events\" to $1" 2>&1 || true; }
zdjecie() { screencapture -x "$cel/$1.png" 2>&1 || true; }
open mac/Halny.app
sleep 12; zdjecie 1-start
sleep 25; zdjecie 2-menu
klawisz 'key code 36'; sleep 8; zdjecie 3-belka
klawisz 'key down space'; sleep 3; zdjecie 4-rozbieg; sleep 1; klawisz 'key up space'; sleep 1; zdjecie 5-lot; sleep 8; zdjecie 6-koniec
ps -axo pid,%cpu,rss,command | grep -i -E 'halny|WebKit' | grep -v grep > "$cel/procesy.txt"
log show --last 3m --style compact --predicate 'process == "Halny" OR process CONTAINS "WebKit"' 2>/dev/null | grep -i -E 'error|fault|crash|halny' | tail -n 200 > "$cel/dziennik.txt"
system_profiler SPDisplaysDataType > "$cel/karta.txt"
cp ~/Library/Logs/DiagnosticReports/*alny* "$cel/" 2>/dev/null
pgrep -x Halny > /dev/null || { echo "Aplikacja nie dziala po probie"; exit 1; }
echo "Aplikacja dziala"
