# Weekly Metrics

## Status

- **Phase:** 0 → 1 transition (site live)
- **Lane:** lane-a: cost & planning content (chosen by owner 2026-12-09)
- **Site:** https://saltizo.github.io/funeral-costs-explained/ (deployed 2026-12-09)
- **Week starting:** 2026-12-09
- **Revenue to date:** $0

## This week

- [x] Repo initialized, AGENTS.md committed
- [x] Repo scaffolding created (content/, products/, services/, software/, metrics/, pipeline/, handoff/)
- [x] Owner picks lane → **lane-a** (cost & planning content)
- [x] Search tooling working (SearXNG MCP; built-in websearch 402s without API key)
- [x] Free stack: **hosting done** (GitHub Pages, live 2026-12-09, all pages 200). ESP/storefront accounts still need owner (§4)
- [x] First 5 content assets shipped (Phase 0 step 3): content/001-005, researched + sourced per §6.4, **published on site**
- [x] Static site generator built (software/site/, zero deps) + deploy.sh SOP; gitignore anchoring bug fixed (63c57e7)
- [x] Phase 1 content velocity: 3 new long-tail articles (006 what-to-say, 007 direct cremation, 008 veteran benefits): researched via SearXNG, va.gov amounts verified directly
- [x] Content compliance linter (software/site/check.js): enforces §2 disclaimer, §9 banned phrases/exclamation marks/em-dashes/en-dashes, front-matter, dated sources, internal links; also lints products/ (dashes, banned phrases, exclamation marks); wired as deploy gate + post-deploy link check
- [x] Fixed 003 disclaimer (was missing "medical/financial" per §2 wording; caught by new linter)
- [x] Full page audit + fixes: em-dash rule added to AGENTS.md §9 (owner directive 2026-12-09) and enforced in linter; all em/en-dashes scrubbed from content, products, internal docs, and site template
- [x] Audit fix: unique meta description per page (description front-matter + build.js support; was title+tagline duplicates); Open Graph tags added (og:title/description/type/url/site_name)
- [x] Audit fix: duplicate h1 on every article page (markdown "# Title" duplicated the template h1); build.js now strips the leading markdown H1. Verified: 1 h1 per page, all cross-links resolve, li counts match sources, sitemap (9 URLs) + robots healthy
- [x] Live audit passed (2026-12-09): all 9 pages 200, zero dashes, unique descriptions, OG tags everywhere, hash-verified fresh build serving
- [x] deploy.sh hardened: post-deploy check now waits for the live index to byte-match the pushed build (sha256), not just return 200. The old status-only check passed while the CDN served a stale build
- [x] State-level cost cluster started: 3 new articles (009 50-state comparison hub with full Kiplinger 2026 index table, 010 Texas guide with TFSC/agency routing, 011 Florida guide with Chapter 497 disclosure law). Researched via SearXNG, tfsc.texas.gov + flsenate.gov verified directly
- [x] Table rendering: build.js wraps tables in a scrollable .table-wrap div; CSS added for mobile overflow. 51-row state table verified rendering (header + 50 states)
- [x] First digital product drafted: products/001-preplanning-checklist (fillable checklist + Gumroad listing draft). Asset buildable agent-side; storefront + price approval still owner-gated (§4)

## Channels

| Channel | Impressions | Clicks | Subs | Sales | Revenue | Notes |
|---------|------------|--------|------|-------|---------|-------|
| website | - | - | - | - | $0 | live 2026-12-09; Search Console not yet verified |

## Kill-criteria watch

Nothing live yet. Re-check weekly per AGENTS.md §7.

## Next session should

1. First digital product: convert products/001 checklist.md → PDF and
   publish once owner creates the storefront account + approves price
   ($9 suggested; see listing.md checklist).
2. Content cluster expansion: state guides for Texas + Florida shipped
   (009/010/011). Next: Ohio, California, New York (high volume + high
   cost states), then a "how to pay for a funeral" cluster.
3. SEO: JSON-LD (Article/FAQ) schema on article pages; related-links section.
4. Google Search Console: owner adds property (needs their Google account);
   agent adds verification meta tag + redeploys.
5. Email capture: enable config.json emailCapture once ESP endpoint exists.
6. Redeploy after content changes: `bash software/site/deploy.sh` (lint gate
   + link check built in).