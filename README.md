# UKMC — UKM Confessions 3.1.1 beta

Production: `https://ukmc-5m1.pages.dev/`. Cloudflare Pages + existing D1 database `ukmc-db`. **Confession biasa adalah teks sahaja. R2 tidak diperlukan atau diaktifkan.**

## Deployment
- GitHub repository and main branch are connected to Cloudflare Pages.
- Build command: `npm run check`; output: `public`.
- Production D1 binding: `DB` matched to `ukmc-db`. Keep the existing encrypted secrets and Turnstile environment variables. Do not expose secrets in code or screenshots.
- Required variables: `SESSION_SECRET` (at least 32 characters), `ADMIN_PASSWORD` (at least 20 characters), `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET`, `BETA_OPEN`.
- Additive D1 migrations are idempotent. Do not delete or recreate the production database. Existing confession text and records remain intact; old photo tables are not deleted. New confession uploads reject all multipart file fields and legacy confession media endpoints no longer display images.
- Do not configure R2 or add payment information to Cloudflare for this version. Images for UKMC Ads use the existing D1 database. The database's free limits are separate from this app's quota.

## Community and moderation
- Text confessions (10–1500 characters) and moderated text comments, topics, likes, polls, bookmarks and reports. No public user image picker, image upload endpoint or image attachment gallery.
- Profile only contains saved confessions, theme and community guidelines. Rejected or removed confessions/comments are excluded from user activity; moderation records remain.
- Admin entry is hidden from public navigation and requires the existing admin password and Turnstile. Hidden navigation alone is not security. Admin session lasts six hours.
- Anonymous session uses signed cookies. Server-side permissions and rate limits; rotating hash for IP rate limiting only, no new raw-IP tracking.

## UKMC Ads
- Secure per-ticket private chat (session plus recoverable ID/access code), poster, QR company bank and receipt/reference. An optional poster can be selected in the initial ad form and is saved atomically with the ad request; the chat remains available for later attachment if omitted. Admin uploads company QR using Settings. Payment is verified manually against the actual bank transaction; there is no payment gateway. No personal WhatsApp number is required.
- Initial editable packages: RM15/3-day sponsored post, RM30/7-day banner, RM60/14-day campaign. Server prevents overlapping placements. Approve, confirm payment, schedule and terminate from Ads Manager. Only an approved, scheduled, paid advert can publish its poster. Receipts and QR remain private.
- JPEG/PNG/WebP files selected in ads chat are re-encoded as JPEG, metadata stripped. Max 1080px and 600KB per image (poster target 200KB; receipts and QR allow 600KB for legibility). Verify QR scan yourself before requesting payment.
- Ads image data is stored as base64 text in dedicated D1 rows, with database triggers enforcing an atomic **25MB encoded-data cap** (including base64 overhead). Alerts at 20 MB and 23 MB; upload stops at the cap or admin lock. Existing receipts, QR and messages remain accessible; no automatic permanent deletion of payment evidence. App quota is not full D1 database usage. Keep account Free and monitor D1/Workers daily quotas and total storage.
- Ads data and images private except the poster of a currently live approved advert. Public metrics are approximate unique daily session impressions/clicks, not individual tracking.

## Safety Centre
- Keyword-based risk flags in Malay/English with manual moderator review and optional manual flag. Private case chat and voluntary location/contact sharing, including GPS only with explicit user action and consent.
- UKMC is not an emergency service and not continuously monitored. No automatic identity tracing, no silent geolocation, no external push or SMS notification. Dashboard warns about open safety cases. Human escalation procedure and appropriate retention policy remain the operator's responsibility.
- Audit records admin access to private case/chat/assets and case actions.

## Tests
```sh
npm run check
npm test
```
Setempat: Node 24, SQLite D1 adapter, simulated Turnstile. No R2 needed. Production should be tested before processing real payment proofs and company QR.

Cloudflare reference: https://developers.cloudflare.com/d1/platform/limits/ and https://developers.cloudflare.com/d1/platform/pricing/
