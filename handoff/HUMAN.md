# Pending Human Actions

Batched per AGENTS.md §4: ask once, not repeatedly. Nothing here blocks
agent work except where noted.

## SECURITY INCIDENT (2026-12-09): credentials leaked to a public branch, now rotated

During account setup, a deploy-script bug committed the local credential file
`.secrets/accounts.txt` (the MailerLite, Gumroad, and GoatCounter passwords for
xensiv@gmail.com) to the **public** `gh-pages` branch as commit `034776f`. Root cause:
the deploy flow's orphan-branch step removed the working-tree `.gitignore`, so
`git add -A` no longer ignored `.secrets/` and staged it. The live URL never served the
file (GitHub Pages does not serve dot-directories, it returns 404), but the commit was
public in the repository history.

What the agent already did (no owner action needed for these):

- Fixed the root cause in `software/site/deploy.sh`: it now restores `.gitignore` on the
  orphan branch and refuses to publish if any `.secrets` path is staged.
- Rotated all three leaked passwords to new unique values (change confirmed on each
  service). The new passwords are in `.secrets/accounts.txt`; the old ones are dead.
- Redeployed a clean `gh-pages` commit (`c93bfdc`). The old commit `034776f` is now
  orphaned from the branch tip.
- Follow-up 2026-12-09: the rotated Gumroad password in `.secrets/accounts.txt` no
  longer authenticates (owner's account now logs in via Google OAuth). Treat that
  vault entry as dead; the leaked value remains rotated/invalid either way.

What the owner must do:

- [ ] **Purge the old commit from GitHub's network.** Although orphaned from the branch,
      commit `034776f` stays reachable by its raw SHA on GitHub until their garbage
      collection runs. Open a GitHub Support ticket (github.com/contact) asking them to
      remove the cached view / sensitive data for commit `034776f` in the public repo.
      This needs the owner's GitHub account. The leaked passwords are already rotated, so
      this is defense-in-depth rather than an active exposure.
- [ ] **Rotate the xensiv@gmail.com account password** (still owed from the earlier chat
      paste; see the Search Console note below).
- [ ] Review `.secrets/accounts.txt` and consider moving credentials into a password
      manager.

## Blocking

- [x] **Pick a lane**: RESOLVED 2026-12-09: **lane-a** (cost & planning content).
  No blocking items remain. Everything below is pre-revenue only.

## Non-blocking (needed before first sale, not before first build)

- [x] Site name: RESOLVED 2026-12-09: owner approved **"Funeral Costs Explained"** at deploy. Rename later = edit software/site/config.json + `bash software/site/deploy.sh`.
- [x] Google Search Console: RESOLVED 2026-12-09: property `https://saltizo.github.io/funeral-costs-explained/` verified via HTML tag on the owner's Google account, with the owner watching while the agent drove the authenticated Camoufox session. Verification meta tag lives in software/site/config.json; do not remove it. Traffic data starts accumulating now and can be read from that session for §7 metrics. SECURITY FOLLOW-UP: the owner pasted the account password in chat on 2026-12-09; owner should rotate it (agent does not store or repeat it).
- [x] Analytics: RESOLVED 2026-12-09: agent created a free **GoatCounter** account (privacy-friendly, no personal-data tracking, fits §2 data-minimization). Subdomain `funeralcosts.goatcounter.com`, email xensiv@gmail.com verified. Tracking script is injected into every page by build.js via config.json `analytics.goatcounterCode`. No owner action needed. First pageviews should appear in the dashboard shortly after the next deploy.

## Accounts the agent created (2026-12-09, via authenticated Camoufox session)

All three use **xensiv@gmail.com**. Each service got a unique strong password; all are
stored in `.secrets/accounts.txt` (chmod 600, gitignored, never committed). The owner
should review this file and may want to move credentials into a password manager.

- [x] **MailerLite** (email marketing / ESP, free plan): account created, logged in.
  Onboarding survey completed (industry: Publishing). **BLOCKER:** the final onboarding
  step requires a real physical mailing address for CAN-SPAM compliance; the agent did
  not invent one. See the owner action below.
- [x] **Gumroad** (digital-product storefront, free plan): account created and email
  confirmed. Owner connected a payout method 2026-12-09 (Canadian bank account, CAD
  payouts, $100 threshold). **RESOLVED:** product 001 published live at CAD$9,
  https://xensiv.gumroad.com/l/funeral-preplanning-checklist (name, description,
  cover, thumbnail, PDF all verified on the live page). Note: the Gumroad password
  in `.secrets/accounts.txt` no longer works (login now goes through the owner's
  Google OAuth connection, which persists in the Camoufox profile); the vault entry
  is stale but harmless.
- [x] **GoatCounter** (analytics, free): account created, email verified, script live.
  No owner action needed.
- [x] **GitHub repo `Saltizo/saltizo.github.io`** (created by agent 2026-12-09, public,
  free): serves only the IndexNow key file at the host root so search engines can
  verify domain ownership for pings. No site content, no code, nothing sensitive.
  Safe to delete if unwanted (pings would then rely on the project-path key only).

## Owner actions still required

- [ ] **MailerLite physical address**: provide a real mailing address so the agent can
  finish MailerLite onboarding (required for CAN-SPAM-compliant sending). Until then the
  ESP account exists but cannot send.
- [x] **Payment rails + Gumroad payout**: RESOLVED 2026-12-09. Owner connected a
  Canadian bank account payout in Gumroad (Settings → Payments; payouts in CAD,
  $100 minimum threshold). First sale can now happen; product 001 is live.
- [ ] (Optional) **Clean up the stale Gumroad password entry** in
  `.secrets/accounts.txt`: the password there predates the owner's account changes
  and no longer authenticates. Deleting the line prevents future confusion. The
  account itself is secure via Google OAuth.
- [ ] (Optional) **Bing Webmaster Tools**: sign in at bing.com/webmasters with a
  Microsoft account (sign-up needs a real name + date of birth, so this is owner-gated).
  Then the agent can submit the sitemap there too. Not blocking: IndexNow pings
  (wired into deploy.sh 2026-12-09) already cover Bing's index, which also powers
  DuckDuckGo and Ecosia.
- [ ] Domain (~$10/yr): deferred by policy until traffic validates niche; launch on free subdomain
- [ ] Affiliate program signups requiring identity/age
- [ ] Entity formation & taxes (sole proprietor to start; LLC from revenue)
- [ ] Final approval of any customer-facing copy touching a real bereaved person's situation

## Standing rules for the agent

- Do not re-ask items already checked off here.
- Items marked "blocked on lane" unblock automatically once the lane is chosen.