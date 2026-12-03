# STATUS: supportadvaita (Support My Work page)

**Frozen: 2026-12-03** (until March 2027)

## Current state
Support / donation page with UPI payment, live at https://support.advaitachandra.in (200 on 2026-12-03), deployed by Cloudflare Workers Builds (Worker `paytoadvaita`). Default branch is `master`; this checkout is on `audit/payment-compliance-a11y`, which is pushed.

## What works / what's broken
- Works: live page, deploy verification workflow (last green 2026-11-01).
- Left untracked, not committed: `public/upi-test.html` (a scratch page for testing which UPI link forms PhonePe accepts) and `public/apps/figma_cover.png` (2.5 MB). They are kept out of git on purpose: anything in `public/` gets deployed.
- A second clone, `D:\Code\hardening-work\supportadvaita` (branch `hardening/payment-unicode-and-deploy`), is clean and pushed.

## Remaining work
**Smallest shippable next step**
1. Check whether `audit/payment-compliance-a11y` (and the hardening branch, PR #2) are merged into `master`; merge or close them.

**Later**
- Record the UPI test result, then delete or move `public/upi-test.html` out of `public/`.

## Resume here
`gh pr list -R w1tneess/supportadvaita --state all --limit 5` to see where the audit and hardening branches stand.
