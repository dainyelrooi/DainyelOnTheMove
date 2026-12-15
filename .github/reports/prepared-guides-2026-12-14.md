# Prepared destination guides: staging candidate

The owner requests automatic release of an already-reviewed companion guide when its exact blog becomes public. This adds no paid AI generation, provider, recurring clock, email, new database or billing change. Production is deliberately disabled in `ENABLED_SPACES`.

## Publication contract

- Keep pending copy private in staging Firestore guideReleases. An immutable entry/content-hash key permits later prepared revisions without replacing the currently published guide.
- Match displayed content, not mutable scheduling/publication timestamps. Changed text waits for renewed guide review. The original entry, URL, text, publication date, schedules and campaigns are not rewritten.
- Use the existing already-public CMS snapshot and rendered article as the release gate. Resolve the actual blog cover, then compose the guide, hub, Atlas metadata, search, canonical/social metadata, sitemap and reciprocal blog link in one Hosting release.
- Repeated refreshes retain the exact eligible guide without duplicates. Withdrawing the only source removes an ephemeral new guide or restores the original authored guide at the same URL. Preparing another version does not withdraw its predecessor.
- Multiple published blogs about the same destination keep one guide URL. The newest eligible blog's reviewed guide wins deterministically; earlier matching blogs retain reciprocal links. Preparing a future blog cannot replace it early. If that newer publication is withdrawn, the earlier reviewed guide is restored.
- The staging admin imports a reviewed guide file under its blog. It requires a saved, unchanged blog and explicit guide review. Disable applies to that saved version. No raw private guide listing or visitor access is provided.
- Guide binding uses at most100 private records per staging scan, import45KB, at most10 activities, existing bounded source/snapshot/media limits. A limit or invalid source fails safely; this is not an unlimited content service.

## Verified so far

- PR28: all three checks pass; merged into staging as eb678812995fc6879b6159c933f6ef9038af0d38. No main merge.
- Initial source regression: 286 Python and377 JavaScript tests pass. Additional tests now cover the preserved Rules overlay and compatible country/text metadata in the import, server gate and Atlas.
- Firebase syntax validation passes. Check49455796293 tests the new private boundary against the preserved active named policy; authorised owner/TOTP succeeds, visitors/unverified owners/production/extra fields/wrong bindings fail. The check does not itself activate Rules.
- Owner approved the additive staging-only Rules release after that check. Run49456793842 activates only that extension after another active-policy emulator check; exact named Rules readback succeeds. Baseline87ff3e718eff11c90611514be89c9498ac2e3855bbfa5e198b08c2d0c0e88893 becomes4f5ea7614c14e50dacd209d067b499022ae43222de345d7b98ccb684f8066a66. The full prototype Rules file is not deployed. This is separate from any future production release.
- Actual staging HTTP before test-blog publication: guide404, public guide registry empty, metadata14base guides, no test copy in hub/search. Private fixture was already saved. Initial staging Hosting49455796134 and reading-copy49455796139 succeed.

- PR29 merges to staging as db531eca0017dcf5f43c4a93535e8dadc589e157. Reading-copy49456793812 publishes the marked test blog and its companion. Actual HTTP verifies exact content hash,200guide/photo, reciprocal blog links, one hub/search/sitemap/Atlas metadata entry, canonical metadata and staging noindex. There are15guides during the test; no new real journey is asserted.
- Browser acceptance confirms the guide-to-blog navigation, visible reciprocal blog link and dynamically loaded guide link in the Peru Atlas selection, with no browser errors recorded there.
- Repeating only that existing read/deploy snapshot job succeeds. The generated guide HTML and Atlas metadata are byte-identical, with exactly one unchanged release row. No publication/email processor is run. A fresh export generation ID is expected and does not imply a duplicate guide.
- Anonymous REST reads of the private guide path return403 in both spaces; emulator tests, rather than this REST observation alone, prove the owner/TOTP client boundary.

## Acceptance still in progress

The test publication and its summary have been removed using exact fixture identity and update-time preconditions, retaining the private saved draft/history/media/guide for recovery and owner-import acceptance. A third successful snapshot attempt confirms guide404, empty release registry, all14original guides and no test entry in CMS/hub/search/sitemap. The one-time Rules apply workflow is retired.

The browser owner-import flow still needs a real staging owner sign-in; the staging admin currently shows its normal Google/Authenticator gate. Do not claim that browser save/re-read flow has been verified yet. Staging refresh is an explicit existing snapshot run/push; it does not introduce or claim a staging cron. The eventual production path will reuse its existing background clock after a separately approved release.

The marked test fixture and pre-change backups live outside Git and OneDrive Photos under Documents/Codex. No real journey, new destination, campaign or subscriber message is used for this test.
