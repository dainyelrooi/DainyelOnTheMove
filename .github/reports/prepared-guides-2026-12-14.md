# Prepared destination guides: staging candidate

The owner requests automatic release of an already-reviewed companion guide when its exact blog becomes public. This adds no paid AI generation, provider, recurring clock, email, new database or billing change. Production is deliberately disabled in `ENABLED_SPACES`.

## Publication contract

- Keep pending copy private in staging Firestore guideReleases. An immutable entry/content-hash key permits later prepared revisions without replacing the currently published guide.
- Match displayed content, not mutable scheduling/publication timestamps. Changed text waits for renewed guide review. The original entry, URL, text, publication date, schedules and campaigns are not rewritten.
- Use the existing already-public CMS snapshot and rendered article as the release gate. Resolve the actual blog cover, then compose the guide, hub, Atlas metadata, search, canonical/social metadata, sitemap and reciprocal blog link in one Hosting release.
- Repeated refreshes retain the exact eligible guide without duplicates. Withdrawing the only source removes an ephemeral new guide or restores the original authored guide at the same URL. Preparing another version does not withdraw its predecessor.
- The staging admin imports a reviewed guide file under its blog. It requires a saved, unchanged blog and explicit guide review. Disable applies to that saved version. No raw private guide listing or visitor access is provided.
- Guide binding uses at most100 private records per staging scan, import45KB, at most10 activities, existing bounded source/snapshot/media limits. A limit or invalid source fails safely; this is not an unlimited content service.

## Verified so far

- PR28: all three checks pass; merged into staging as eb678812995fc6879b6159c933f6ef9038af0d38. No main merge.
- Source regression: 286 Python and377 JavaScript tests pass, including10 paired-guide tests. Four additional tests verify byte-preserved additive policy, idempotence and rejection of an altered extension/unknown layout.
- Firebase syntax validation passes. Check49455796293 tests the new private boundary against the preserved active named policy; authorised owner/TOTP succeeds, visitors/unverified owners/production/extra fields/wrong bindings fail. The check does not itself activate Rules.
- Owner approved the additive staging-only Rules release after that check. It is separate from any future production release.
- Actual staging HTTP before test-blog publication: guide404, public guide registry empty, metadata14base guides, no test copy in hub/search. Private fixture was already saved. Initial staging Hosting49455796134 and reading-copy49455796139 succeed.

## Acceptance still in progress

Finish the owner-approved named Rules activation, verify the temporary test blog's companion public page/photo/links and its hub/search/sitemap/Atlas metadata, repeat a refresh and remove the clearly marked test publication. Do not describe the end-to-end publication or browser owner import as verified until the actual deployed pages and admin have been checked. Staging refresh is an explicit existing snapshot run/push; it does not introduce or claim a staging cron. The eventual production path will reuse its existing background clock after a separately approved release.

The marked test fixture and pre-change backups live outside Git and OneDrive Photos under Documents/Codex. No real journey, new destination, campaign or subscriber message is used for this test.
