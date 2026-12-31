#!/bin/sh
# Comme servir.sh, avec le serveur Cloudflare local (mentor IA compris). Le site doit être construit avec CIBLE=cloudflare.
node "$(ls "$LOCALAPPDATA"/npm-cache/_npx/*/node_modules/wrangler/wrangler-dist/cli.js | head -1)" dev --test-scheduled --port 4173 --ip 127.0.0.1 > tests/_sortie/w 2>&1 & S=$!
trap 'kill $S' EXIT; for i in $(seq 25); do curl -s -o /dev/null http://127.0.0.1:4173/ && break; sleep 1; done; P=""
for c in "$@"; do sh -c "$c" & P="$P $!"; done
for x in $P; do wait $x; done
