# Weekly Metrics

## Status

- **Phase:** 0 → 1 transition (site live)
- **Lane:** lane-a — cost & planning content (chosen by owner 2026-12-09)
- **Site:** https://saltizo.github.io/funeral-costs-explained/ (deployed 2026-12-09)
- **Week starting:** 2026-12-09
- **Revenue to date:** $0

## This week

- [x] Repo initialized, AGENTS.md committed
- [x] Repo scaffolding created (content/, products/, services/, software/, metrics/, pipeline/, handoff/)
- [x] Owner picks lane → **lane-a** (cost & planning content)
- [x] Search tooling working (SearXNG MCP; built-in websearch 402s without API key)
- [x] Free stack: **hosting done** (GitHub Pages, live 2026-12-09, all pages 200) — ESP/storefront accounts still need owner (§4)
- [x] First 5 content assets shipped (Phase 0 step 3) — content/001–005, researched + sourced per §6.4, **published on site**
- [x] Static site generator built (software/site/, zero deps) + deploy.sh SOP; gitignore anchoring bug fixed (63c57e7)

## Channels

| Channel | Impressions | Clicks | Subs | Sales | Revenue | Notes |
|---------|------------|--------|------|-------|---------|-------|
| website | — | — | — | — | $0 | live 2026-12-09; Search Console not yet verified |

## Kill-criteria watch

Nothing live yet. Re-check weekly per AGENTS.md §7.

## Next session should

1. Google Search Console + Bing Webmaster: owner adds the property (needs
   their Google account), agent adds the verification meta tag + rebuilds.
2. Phase 1 content: 3–5 long-tail pieces this week (state-level cost angles,
   "what to say at a funeral", obituary-writing help cross-links).
3. First digital product: turn content/004 (pre-planning checklist) into a
   Gumroad-ready PDF once owner creates the storefront account (§4).
4. Email capture: enable software/site/config.json emailCapture once ESP
   endpoint exists.
5. Redeploy after content changes: `bash software/site/deploy.sh`.