#!/usr/bin/env bash
# Build the Astro site and publish its output at the repo root, where GitHub Pages serves it.
set -euo pipefail
cd "$(dirname "$0")"
if [ -f package-lock.json ]; then npm ci --no-audit --no-fund; else npm install --no-audit --no-fund; fi
npx astro build
cd ..
# Remove the previous build's files (listed in .generated), then copy the new build in.
if [ -f .generated ]; then while IFS= read -r f; do [ -n "$f" ] && rm -rf -- "./$f"; done < .generated; fi
(cd site/dist && find . -mindepth 1 -maxdepth 1 -printf '%P\n' | sort) > .generated
cp -R site/dist/. .
touch .nojekyll
echo "Built $(wc -l < .generated) top-level entries."
