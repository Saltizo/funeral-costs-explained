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
- [x] State cluster expanded: 012 Ohio, 013 California, 014 New York guides shipped (ranked 29th, 3rd, 2nd by cost). Regulators verified: Ohio Board of Embalmers and Funeral Directors ( Dept of Commerce), CA Cemetery and Funeral Bureau (cfb.ca.gov, 1-800-952-5210), NY Bureau of Funeral Directing ( Dept of Health) + Division of Cemeteries ( Dept of State). NYC DCA price-list rights read directly
- [x] SEO: JSON-LD structured data live on all 15 pages (Article schema on 14 guides, WebSite on index), JSON validated at build time
- [x] State cluster round 2: 015 Georgia, 016 Illinois, 017 Pennsylvania guides shipped (ranks 30th, 13th, 14th by cost). Regulators verified: GA State Board of Funeral Service (SOS), IL IDFPR Division of Professional Regulation, PA State Board of Funeral Directors (DOS)
- [x] "How to pay" cluster opened: 018 assistance guide shipped (SSA $255 rules, county indigent burial programs, VA, crime victim compensation, charities, payment plans, estate liability). Sources: getmemorial.com Oct 2026 + funerals.org read directly
- [x] State cluster round 3 (drafts): 019 North Carolina (rank 28, NCBFS licensee lookup + complaint form) and 020 Michigan (rank 24, LARA Board of Examiners in Mortuary Science, complaints via MiCLEAR) written and linted
- [x] Layout overhaul shipped: topic-grouped home page with description cards, per-article table of contents, breadcrumbs, reading time, auto "Keep reading" related block (deduped when an article has its own related section), RSS feed, noindex 404 page, dark mode, print styles, skip link + focus-visible styles, zebra tables with sticky header and sticky first column on the 50-state table. Verified with headless-browser screenshots at desktop and 390px mobile widths
- [x] Google Search Console property verified (HTML tag method, owner's account, agent-driven authenticated session). §7 traffic metrics unblocked; data accumulation starts 2026-12-09, first readable window in 1-3 days
- [x] State cluster round 4: 021 Tennessee (rank 41, Board of Funeral Directors and Embalmers/Burial Services under Dept of Commerce and Insurance, online license verification + complaint portal) and 022 Washington (rank 11, Dept of Licensing + seven-member Funeral and Cemetery Board, dfccompliance@dol.wa.gov complaints) published
- [x] Content gap closed: 002 cremation-vs-burial had zero internal links; related-guides section added (6 links). All 22 articles now internally cross-linked
- [x] Sources made clickable: build.js auto-links bare domains/paths in the Sources section; missing publisher URLs added to front-matter (Kiplinger, CNBC, GetMemorial, Funeralocity, EndOfLifeTools, Eulogy Expert). Sweep verified: zero unlinked source lines across all 22 articles
- [x] deploy.sh hardening: post-deploy check now hash-verifies every built file (index, all articles, feed, sitemap, 404, css), not just index.html. Closes the gap where Pages propagated the index but article pages lagged stale
- [x] Account setup (agent-driven, xensiv@gmail.com, via authenticated Camoufox session): **MailerLite** ESP created (onboarding blocked on owner physical address for CAN-SPAM); **Gumroad** storefront created + email confirmed (payout method still owner-gated); **GoatCounter** analytics created + email verified, tracking script wired into build.js and live on all pages. Unique passwords stored in gitignored .secrets/accounts.txt. Full status in handoff/HUMAN.md
- [x] SECURITY INCIDENT handled (2026-12-09): a deploy-script bug committed .secrets/accounts.txt to the public gh-pages branch (commit 034776f). Root cause fixed in deploy.sh (restores .gitignore on the orphan branch + refuses to publish any staged .secrets path). All three leaked passwords rotated to new unique values (confirmed changed on each service). Clean gh-pages redeployed (c93bfdc); old commit orphaned from the branch. Owner still needs a GitHub Support ticket to purge the orphaned commit from GitHub's network (defense-in-depth; passwords already dead). Details in handoff/HUMAN.md
- [x] First product artifact: reusable markdown-to-PDF generator (software/products/make_product_pdf.py, reportlab + DejaVuSerif, site palette) + 4-page printable Funeral Pre-Planning Checklist PDF. Visually QA'd page by page (fixed continuation-line parsing bug and orphaned headings). Gumroad upload still owner-gated on payout + price
- [x] FAQPage schema: visible "Frequently asked questions" section (5 Q&As, figures consistent with the article) added to the cost pillar; build.js auto-emits matching FAQPage JSON-LD only on pages with the section. Live-verified
- [x] Search Console sitemap submitted (sitemap.xml, confirmed via success banner in the authenticated session). Baseline as of 2026-12-09: GSC still "Processing data", expected empty for 1-3 days
- [x] GoatCounter baseline checked 2026-12-09: 0 organic visits. Counter verified end-to-end: site code "funeralcosts" matches the embedded tracker (byte-identical to docs), endpoint records hits (one synthetic test row "/nav-test-1" to ignore/filter; no delete-path UI). Note: the agent test browser blocks in-page tracker beacons, which does not affect real visitors
- [x] Product listing honesty fix 2026-12-09: name/cover now say "Printable PDF" (flat version with checkboxes and write-in blanks); fillable digital-field version explicitly marked as a planned upgrade, matching what the generator ships
- [x] Product cover artifact: cover.png (1280x768, site palette) via software/products/make_cover.py. Product bundle (PDF + cover + listing copy) is now upload-ready; only owner payout + price gate remain
- [x] Article 023 "What to Do If You Cannot Afford a Funeral" (shipped 2026-12-09): decision-first crisis guide built from searxng autocomplete demand ("no money to pay for funeral costs" cluster). Statute-level citations verified for CA (W&I 17009, H&S 7104), TX (HS ch. 694), IL (55 ILCS 5/5-27), NYC HRA; cross-linked from 018. Site now 23 articles / 24 pages
- [x] Article 024 "Can You Get a Funeral Loan with Bad Credit?" (shipped 2026-12-09): demand-verified ("funeral loans bad credit" autocomplete). Cost-ranked options with CFPB 2014 rollover stat; cross-linked from 018 and 023. Site now 24 articles / 25 pages
- [x] Article 025 "Funeral insurance vs prepaid plans vs life insurance" (shipped 2026-12-09): product comparison sourced from NY DFS consumer guidance (graded death benefit, $25k max, free look) and FCA pre-planning advice (trust protections, NY 100% trust rule, Medicaid angle, POD alternative). Cross-linked from 018. Site now 25 articles / 26 pages
- [x] Free tool shipped 2026-12-09: funeral cost estimator page (funeral-cost-estimator.html). 50-state averages parsed from article 009's table at build time so tool and table cannot drift. Browser-verified: state select, three disposition types, plot add-on, plot disabled for cremation, totals match 009 (TX $7,200 / +$3,400 plot / $1,700 direct cremation). In nav, index, sitemap; linked from 009. Site now 27 pages
- [x] FIRST PRODUCT LIVE 2026-12-09: Gumroad payout connected by owner (CAD bank account, $100 threshold), then agent published product 001 via the authenticated session: https://xensiv.gumroad.com/l/funeral-preplanning-checklist at CAD$9 (owner approved $9). Name, description, cover, thumbnail, PDF verified on the live page. Revenue gate cleared: the only remaining blocker to first dollar is traffic/outreach. Note: Gumroad vault password stale (account now on Google OAuth); cleanup listed in handoff/HUMAN.md
- [x] Article 026 "VA Burial Allowance: What You Can Get and How to Claim It" (shipped 2026-12-09): demand-verified ("va burial allowance 2026/rates/eligibility" autocomplete cluster). Rates from va.gov page last updated 2026-10-30 ($2,000 service-connected; $1,032 burial + $1,032 plot for deaths on/after Oct 1 2026; $420 headstone), eligibility, 2-year deadline + exceptions, spouse auto-pay, 21P-530EZ steps. Cross-linked from 008. Site now 26 articles / 28 pages
- [x] GSC check 2026-12-09 (late session): still "Processing data, please check again in a day or so", last update 3.5h prior. Re-check next session
- [x] Article 027 "How to Write a Eulogy: Length, Structure, and Delivery" (shipped 2026-12-09): demand-verified ("how to write a eulogy mom/dad/template" + "typical length of a eulogy" autocomplete clusters). Sourced from Bethel Funerals (Melbourne) dos/don'ts (5-10 min solo, ~3 min each shared, large-font double-spaced printing, the 4 do's / 4 don'ts). FAQ section added (auto FAQPage schema). Cross-linked from 006. Site now 27 articles / 29 pages
- [x] TRAFFIC GEN phase opened (owner directive 2026-12-09): IndexNow wired end-to-end. Key file software/site/<key>.txt, copied to site root by build.js; deploy.sh pings api.indexnow.org after hash verification (soft-fail). First ping accepted 202 with 29 URLs. Key also served at project path (200) and at host root via new public repo Saltizo/saltizo.github.io (user site, key file only) so engines that ignore keyLocation can still verify. Bing Webmaster Tools blocked: needs Microsoft account sign-up (name/DOB = owner-gated, listed in handoff). DuckDuckGo/Ecosia ride on Bing's index, so IndexNow covers them too
- [x] Article 028 "What to Wear to a Funeral: A Simple Dress Code Guide" (shipped 2026-12-09): demand-verified ("what to wear to a funeral men/women/2026/hot weather" clusters). Sourced from Farewelling's 2026 dress-code guide (men/women/children, seasons, Catholic/Jewish/Muslim/Hindu expectations, celebrations of life, colors, not-to-wear list). FAQ section (6 Q&As, auto schema). Cross-linked from 006. Second IndexNow ping accepted (200). Site now 28 articles / 30 pages
- [x] Article 029 "Funeral vs Memorial Service: What's the Difference?" (shipped 2026-12-09): demand-verified ("funeral vs memorial service difference" cluster). Sourced from Farewelling comparison (body present/absent, timing, cost, both-options pattern, viewings optional, decision questions led by the person's own wishes). FAQ section. Cross-linked from 002 and 007. Registered in Planning topic. Lint caught a broken link (011 vs 003 for FTC guide), fixed same session. Site now 29 articles / 31 pages
- [x] Estimator visibility push (owner request, 2026-12-09): estimator was only reachable via nav + one plain home card + links from 009/029. Now: highlighted tool-card (accent border, "Free tool" badge, soft background) at top of home page, "Cost estimator" link in the site footer on every page, inline CTA near the top of the cost pillar 001 (also feeds its Keep-reading block), related-guide links on 001 and 002
- [x] Estimator visibility round 2 (owner: "still hard to see visually"): hero CTA button ("Estimate what a funeral costs in your state", accent bg) directly under the home-page tagline, Estimator nav item restyled as an accent pill button on every page, new blockquote support in the renderer styled as an accent callout box, cost pillar 001 now opens its cost section with a callout box linking the estimator. All three verified via computed styles in a real browser (hero button bg #5b6e5a, nav pill radius 999px, callout bg #eef1ec + 4px accent border)
- [x] Estimator dark-mode fix (owner: result "in a whitebox... out of theme"): the estimator page's inline styles hardcoded light-mode colors (#faf9f7 box, #e5e1da border, #6b675f note), so dark mode showed a white box with light text. All replaced with palette variables (var(--card), var(--border), var(--muted), var(--accent) total), selects themed to site card style, checkbox accent-color, and color-scheme: light dark added to :root so native controls (dropdowns, checkboxes, scrollbars) adapt. Verified in browser: light mode = white card + accent total; simulated dark = #292725 box, #9db59a total, themed selects

## Channels

| Channel | Impressions | Clicks | Subs | Sales | Revenue | Notes |
|---------|------------|--------|------|-------|---------|-------|
| website | - | - | - | - | $0 | live 2026-12-09; Search Console verified 2026-12-09, data accumulating |

## Kill-criteria watch

Nothing live yet. Re-check weekly per AGENTS.md §7.

## Next session should

1. First digital product: DONE 2026-12-09. Published live at CAD$9:
   https://xensiv.gumroad.com/l/funeral-preplanning-checklist (owner
   approved $9; payout = Canadian bank account, $100 threshold).
   Remaining: site footer/product link once traffic justifies; first
   sale tracking in Gumroad Sales + metrics.
2. Content cluster expansion: state guides shipped for 12 states
   (TX, FL, OH, CA, NY, GA, IL, PA, NC, MI, TN, WA) + 50-state hub.
   Remaining 38 states: pick by search demand once Search Console data
   arrives, not by coverage for its own sake.
   Payment/benefits cluster: 018 + 023 + 024 + 025 + 026 (VA burial
   allowance, shipped 2026-12-09). Remaining candidates from searxng
   autocomplete: "free burial for veterans" / "do veterans get free
   burial" (national-cemetery eligibility angle; overlaps 008 and 026,
   ship only as a distinct eligibility-focused piece), "cost of green
   burial vs cremation" / "how much does a green burial cost" (005/002
   overlap; ship as a cost-focused comparison if demand holds after
   GSC data). Estimator tool answers "average funeral costs by state".
3. SEO: JSON-LD Article + WebSite + FAQPage shipped. build.js auto-extracts
   FAQPage JSON-LD from any article carrying a visible "Frequently asked
   questions" section, so schema always matches content (001 ships 5).
   Extend FAQ sections to other pages only where search demand justifies.
4. Google Search Console: DONE 2026-12-09 (property verified, HTML tag,
   sitemap.xml submitted). Next: read impressions/clicks and the Pages
   index report from the authenticated session in the weekly review;
   expect empty or partial data for the first 1-3 days.
5. Email capture: MailerLite account created 2026-12-09. Once the owner
   supplies a physical address (CAN-SPAM), finish onboarding, build a
   signup form, and enable config.json emailCapture with the ESP endpoint.
   Analytics: GoatCounter live (funeralcosts.goatcounter.com); read the
   dashboard in the weekly review for pageviews.
6. Redeploy after content changes: `bash software/site/deploy.sh` (lint gate
   + link check built in).