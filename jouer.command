#!/bin/zsh
# Double-clique pour jouer sur le Mac. Laisse cette fenêtre ouverte pendant la partie.
cd "$(dirname "$0")"
(sleep 1; open "http://127.0.0.1:4173/") &
curl -s -m 1 http://127.0.0.1:4173/ | grep -q "Étoile" || exec python3 -m http.server 4173 --bind 127.0.0.1
