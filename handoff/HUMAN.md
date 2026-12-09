# Pending Human Actions

Batched per AGENTS.md §4: ask once, not repeatedly. Nothing here blocks
agent work except where noted.

## Blocking

- [x] **Pick a lane**: RESOLVED 2026-12-09: **lane-a** (cost & planning content).
  No blocking items remain. Everything below is pre-revenue only.

## Non-blocking (needed before first sale, not before first build)

- [x] Site name: RESOLVED 2026-12-09: owner approved **"Funeral Costs Explained"** at deploy. Rename later = edit software/site/config.json + `bash software/site/deploy.sh`.
- [x] Google Search Console: RESOLVED 2026-12-09: property `https://saltizo.github.io/funeral-costs-explained/` verified via HTML tag on the owner's Google account, with the owner watching while the agent drove the authenticated Camoufox session. Verification meta tag lives in software/site/config.json; do not remove it. Traffic data starts accumulating now and can be read from that session for §7 metrics. SECURITY FOLLOW-UP: the owner pasted the account password in chat on 2026-12-09; owner should rotate it (agent does not store or repeat it).

- [ ] Payment rails: Stripe / PayPal / Ko-fi account (identity verification required)
- [ ] Business email (free tier: Zoho / Gmail)
- [ ] ESP account (free tier: MailerLite / Brevo): can be created by agent draft, owner clicks verify
- [ ] Domain (~$10/yr): deferred by policy until traffic validates niche; launch on free subdomain
- [ ] Affiliate program signups requiring identity/age
- [ ] Entity formation & taxes (sole proprietor to start; LLC from revenue)
- [ ] Final approval of any customer-facing copy touching a real bereaved person's situation

## Standing rules for the agent

- Do not re-ask items already checked off here.
- Items marked "blocked on lane" unblock automatically once the lane is chosen.