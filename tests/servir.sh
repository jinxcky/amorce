#!/bin/sh
# Lance le site construit le temps d'une ou plusieurs commandes, puis l'arrête. Usage : sh tests/servir.sh "commande 1" "commande 2"
node node_modules/vite/bin/vite.js preview --port 4173 --strictPort > /dev/null 2>&1 & S=$!
trap 'kill $S' EXIT; sleep 2; P=""
for c in "$@"; do sh -c "$c" & P="$P $!"; done
for x in $P; do wait $x; done
