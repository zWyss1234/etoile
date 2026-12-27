#!/bin/zsh
# Met le jeu en ligne : seulement les fichiers utiles au joueur, sur la branche gh-pages.
# À lancer seulement avec l'accord du propriétaire. Penser à changer VERSION dans sw.js.
set -e
cd "$(dirname "$0")/.."
[[ -z "$(git status --porcelain)" ]] || { echo "Des changements ne sont pas enregistrés."; exit 1; }
npm test >/dev/null
T=$(mktemp -d); export GIT_INDEX_FILE="$T/index"
git read-tree --empty
touch "$T/vide"
git update-index --add --cacheinfo "100644,$(git hash-object -w "$T/vide"),.nojekyll"
git ls-tree -r main -- index.html style.css sw.js manifest.webmanifest js data icones | git update-index --index-info
ARBRE=$(git write-tree)
PARENT=$(git rev-parse -q --verify refs/heads/gh-pages || true)
SUITE=(); [[ -n "$PARENT" ]] && SUITE=(-p "$PARENT")
C=$(git commit-tree "$ARBRE" $SUITE -m "Publication $(git rev-parse --short main)")
git update-ref refs/heads/gh-pages "$C"
git push origin main gh-pages
