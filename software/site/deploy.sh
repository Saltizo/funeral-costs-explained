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

# Record hashes for the whole build before the orphan-branch cleanup
# removes site/, so the post-deploy check can verify the CDN is serving
# the new build for every file, not just the index (status codes alone
# miss stale caches, and Pages propagates per-URL: the index can be
# fresh while article pages still serve the old build).
manifest=$(mktemp)
( cd site && find . -type f | sort | xargs sha256sum ) > "$manifest"

# Remember the page list for the IndexNow ping at the end (site/ gets
# removed by the orphan-branch flow below).
html_list=$(mktemp)
( cd site && find . -name '*.html' | sed 's|^\./||' | sort ) > "$html_list"

git branch -D gh-pages-deploy 2>/dev/null || true
git checkout -q --orphan gh-pages-deploy
git rm -rf . --quiet
# The orphan checkout removes the working-tree .gitignore (git rm above),
# which would let `git add -A` stage untracked credentials (.secrets/).
# Restore the ignore rules so they are never staged. (2026-12-09: without
# this, .secrets/accounts.txt slipped into a public deploy commit.)
git show main:.gitignore > .gitignore
cp -r site/. .
rm -rf site
git add -A
# Safety net: refuse to publish if any credential path got staged anyway.
if git diff --cached --name-only | grep -qE '(^|/)\.secrets(/|$)'; then
  echo "Refusing to deploy: .secrets is staged; ignore rules failed." >&2
  git rm -rf . --quiet
  exit 1
fi
git commit -q -m "Deploy: $(date -u +%Y-%m-%d) site build"
git push -q origin HEAD:gh-pages --force
git checkout -q main
git clean -fq

URL=$(node -e "process.stdout.write(require('./software/site/config.json').url)")
echo "Deployed. Live at: ${URL}/"

# Post-deploy verification (soft): CDN propagation can take a minute or
# two per URL. Wait until every live file byte-matches the build we just
# pushed, not just the index.
ok=0
for attempt in 1 2 3 4 5 6 7 8; do
  sleep 12
  mismatch=0
  while read -r hash path; do
    live=$({ curl -s --max-time 10 "${URL}/${path#./}" || true; } | sha256sum | cut -d " " -f 1)
    [ "$live" = "$hash" ] || mismatch=$((mismatch + 1))
  done < "$manifest"
  if [ "$mismatch" = "0" ]; then ok=1; break; fi
  echo "  waiting for Pages to serve the new build (attempt ${attempt}: ${mismatch} file(s) stale)..."
done
rm -f "$manifest"
if [ "$ok" != "1" ]; then
  echo "WARN: live files did not match the pushed build after retries. Check ${URL}/ manually." >&2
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

# IndexNow ping (soft): tells participating search engines (Bing and
# others) that this site's URLs changed, so they recrawl without
# waiting for their own schedule. Key file lives at software/site/
# <key>.txt and build.js copies it to the site root; the engine must
# be able to fetch it, hence the keyLocation hint. Non-fatal on
# failure: a missing or unverifiable key just means engines ignore
# the ping.
shopt -s nullglob
keys=(software/site/[0-9a-f]*.txt)
shopt -u nullglob
if [ ${#keys[@]} -gt 0 ] && [ "$ok" = "1" ]; then
  key=$(basename "${keys[0]}" .txt)
  payload=$(URL="$URL" KEY="$key" URLS_FILE="$html_list" node -e '
    const fs = require("fs");
    const url = process.env.URL.replace(/\/+$/, "");
    const key = process.env.KEY;
    const host = new URL(url).host;
    const files = fs.readFileSync(process.env.URLS_FILE, "utf8")
      .trim().split("\n").filter(Boolean);
    const body = {
      host,
      key,
      keyLocation: url + "/" + key + ".txt",
      urlList: files.map((f) => url + "/" + f),
    };
    process.stdout.write(JSON.stringify(body));
  ')
  code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 15 \
    -X POST "https://api.indexnow.org/IndexNow" \
    -H "Content-Type: application/json; charset=utf-8" \
    -d "$payload" || echo 000)
  case "$code" in
    2*) echo "IndexNow: ping accepted (${code}); pages queued for re-crawl." ;;
    *) echo "WARN: IndexNow ping returned ${code}; engines may not fetch the key at ${URL}/${key}.txt (non-fatal)." >&2 ;;
  esac
fi
rm -f "$html_list"