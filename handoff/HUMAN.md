# Pending Human Actions

Batched per AGENTS.md §4: ask once, not repeatedly. Nothing here blocks
agent work except where noted.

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
  confirmed. Product listings can be drafted. **BLOCKER for first sale:** no payout
  method connected (needs owner bank/PayPal + identity), so products cannot be published
  yet. See the owner action below.
- [x] **GoatCounter** (analytics, free): account created, email verified, script live.
  No owner action needed.

## Owner actions still required

- [ ] **MailerLite physical address**: provide a real mailing address so the agent can
  finish MailerLite onboarding (required for CAN-SPAM-compliant sending). Until then the
  ESP account exists but cannot send.
- [ ] **Payment rails + Gumroad payout**: connect a payout method in Gumroad
  (Settings → Payments) and/or set up Stripe/PayPal/Ko-fi. Identity verification required;
  agent cannot do this. Blocks the first sale and product publishing.
- [ ] Domain (~$10/yr): deferred by policy until traffic validates niche; launch on free subdomain
- [ ] Affiliate program signups requiring identity/age
- [ ] Entity formation & taxes (sole proprietor to start; LLC from revenue)
- [ ] Final approval of any customer-facing copy touching a real bereaved person's situation

## Standing rules for the agent

- Do not re-ask items already checked off here.
- Items marked "blocked on lane" unblock automatically once the lane is chosen.