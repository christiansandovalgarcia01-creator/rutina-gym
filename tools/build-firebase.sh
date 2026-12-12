#!/usr/bin/env sh
# Regenera vendor/firebase.js (Firebase empaquetado, servido desde el propio sitio para que funcione sin conexión).
set -e
cd "$(dirname "$0")"
tmp=$(mktemp -d)
cp firebase-entry.js "$tmp/entry.js"
cd "$tmp" && npm init -y >/dev/null && npm i firebase@13.5.0 esbuild --silent
npx esbuild entry.js --bundle --format=esm --minify --target=es2020 --legal-comments=eof --outfile="$OLDPWD/../vendor/firebase.js"
