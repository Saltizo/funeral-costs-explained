#!/usr/bin/env bash
# Redeploy the site to GitHub Pages (gh-pages branch).
# Usage: bash software/site/deploy.sh
# Flow: build site/ -> push contents to gh-pages via a temp orphan branch.
set -euo pipefail
cd "$(dirname "$0")/../.."

node software/site/build.js

git checkout -q --orphan gh-pages-deploy
git rm -rf . --quiet
cp -r site/. .
rm -rf site
git add -A
git commit -q -m "Deploy: $(date -u +%Y-%m-%d) site build"
git push -q origin HEAD:gh-pages --force
git checkout -q main
git clean -fq

URL=$(node -e "process.stdout.write(require('./software/site/config.json').url)")
echo "Deployed. Live at: ${URL}/"