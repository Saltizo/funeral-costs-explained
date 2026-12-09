#!/usr/bin/env bash
# Redeploy the site to GitHub Pages (gh-pages branch).
# Usage: bash software/site/deploy.sh
# Flow: build site/ -> push contents to gh-pages via a temp orphan branch.
set -euo pipefail
cd "$(dirname "$0")/../.."

# Guard: the orphan-branch flow below destroys uncommitted changes on main.
# Refuse to run from a dirty tree (AGENTS.md §6.1: git everything).
if ! git diff-index --quiet HEAD -- || [ -n "$(git ls-files --others --exclude-standard)" ]; then
  echo "Refusing to deploy: uncommitted changes on main. Commit them first." >&2
  exit 1
fi

# Compliance gate: AGENTS.md §1/§2/§9 rules on all content (aborts on errors).
node software/site/check.js

node software/site/build.js

git branch -D gh-pages-deploy 2>/dev/null || true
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

# Post-deploy verification (soft): CDN propagation can take ~1 minute.
ok=0
for attempt in 1 2 3 4 5 6; do
  sleep 12
  status=$(curl -s -o /dev/null -w "%{http_code}" --max-time 10 "${URL}/index.html" || echo 000)
  if [ "$status" = "200" ]; then ok=1; break; fi
  echo "  waiting for Pages build (attempt ${attempt}: ${status})..."
done
if [ "$ok" != "1" ]; then
  echo "WARN: index did not return 200 after retries — check ${URL}/ manually." >&2
  exit 0
fi

# Check every page linked from the index.
links=$(curl -s --max-time 10 "${URL}/index.html" | grep -oE 'href="[a-z0-9-]+\.html"' | sed 's/href="//;s/"//' | sort -u)
fail=0
count=0
for link in $links; do
  count=$((count + 1))
  code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 10 "${URL}/${link}" || echo 000)
  if [ "$code" != "200" ]; then
    echo "WARN: ${link} returned ${code}" >&2
    fail=1
  fi
done
if [ "$fail" = "0" ]; then
  echo "Link check: all ${count} pages returned 200."
else
  echo "WARN: one or more pages did not return 200 (may be propagation delay)." >&2
fi