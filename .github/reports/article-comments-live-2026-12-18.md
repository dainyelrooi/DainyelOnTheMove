# Owner-approved article comments production release — 18 December 2026

The owner said “Ga live” after the staged visitor and secured owner acceptance. This release uses fresh production main71b866843f34506ddaad5196577d570c7d8fd1b6 and only the reviewed comment commits47f433a,689a870,24ddf96,6156043. Generated pages were recomposed from current production templates. Unrelated staging work is not merged.

Comments on Stories and Field Notes post directly after App Check, explicit public-posting choice and a verified public parent. The owner can answer, hide/show, remove/restore and erase an archived comment. Existing Q&A moderation, Google/TOTP, exact origins, revisions, immutable retries and tombstones are preserved. Private drafts, facts and tips cannot receive story comments. Initial reader pagination is three comments. No visitor account/email is requested.

## Pre-release verification

- 383 Node checks and 310 Python checks pass locally. Production-specific tests verify live initialization, private-preview/unsupported-host exclusion, pinned production public-parent lookup, refused staging origins and unchanged staged topic-preference gates.
- The public source-content and existing editor catalogue baseline is unchanged; only the derived search file was regenerated. Actual public CMS entry fingerprints were captured separately outside Git for post-release comparison.
- The existing EU production D1 matches the original Worker binding and differs from staging. Existing schema definitions and Worker version/settings metadata were backed up outside Git. The new comments table was absent before release.
- Current production Worker health returned200 with production/enabled:true before activation. No real message, test comment, newsletter or campaign operation is part of the production smoke test.

## Deployment plan and boundaries

Add only `.github/cloudflare/article-comments.sql` to the existing production D1. Deploy the reviewed Worker with the one comments switch and `keep_vars:true`, retaining every original binding/variable. Leave Cron configuration undefined so the existing triggers are retained, as documented in [Cloudflare Cron configuration](https://developers.cloudflare.com/workers/configuration/cron-triggers/#via-the-wrangler-configuration-file). No billing, new service, Firebase Rules/Auth, clock, Brevo, campaign, photo, destination or source-content change is authorised or included.

Use the existing main Hosting workflow and verified current-public-copy retention. Read back the actual public static and CMS pages, endpoint responses, module hashes and excluded harmless internal report URL. Do not treat workflow success as publication proof.

The staged visitor and protected owner workflows were exercised end to end; their labelled fixture and answer were erased with the opaque tombstone retained. See `article-comments-staging-2026-12-18.md`. A new production owner session/submission is not claimed unless actually performed. CMS parent verification uses the existing coordinated public reserve's 24-hour maximum freshness and a 15-second Worker cache; a confirmed withdrawal removes the open reader's widget. This is not instantaneous server revocation before a withdrawal reaches the reserve.

## Production activation receipts

- PR46 candidate0173582d3fb0d053be669318b264ee7974844aa5 passed both regression50405793534 and Hosting preview50405793465, including the disposable access-rule emulator. PR46 merged as c6128ee283fffd8c17e0056aa0c3fdcc89688921 after backend verification.
- The additive migration in the existing EU production D1 succeeded. Readback confirms all original schema definitions unchanged and exactly six added objects: the comments table, two indexes and three shared-capacity triggers. The new table contains zero comments; no synthetic production contribution was inserted.
- Production Worker versionbc3f2d3a-8d74-4338-b06d-dc7827d0b625 is deployed. Exact configuration readback preserves DB and INBOX_CONFIG and the existing runtime; the only added binding is ARTICLE_COMMENTS_ENABLED=true. Cron configuration was omitted. Recovery version9c828817-84de-40dd-a57d-63c459b6a44f is saved privately.
- Actual production HTTP checks: health200; static Story, public CMS Story and Field Note conversations200 with the correct parent and empty item lists; fact, tip and unknown-parent requests409; staging Origin403; posting without App Check401; owner-inbox access without credentials401. The original public Q&A/community projection remains200 with its original three top-level collections. These checks did not authenticate or create a live contribution.

Production Hosting50406302013 completed successfully through the normal main deployment, including public-copy retention and stale-source refusal. Actual canonical static Story and legacy Field Note pages and two public CMS entry routes return200 with the comments assets; static pages include their bound comment container. The five served comments/owner/reader assets match the reviewed source hashes. The actual admin HTML matches source and includes the Story comments filter and the existing admin module, which imports the protected inbox. Privacy returns200 with the new explanation. The harmless internal report URL returns404.

All63public CMS entries have identical IDs and normalized full-entry hashes before and after release: zero missing, zero changed. No production test comment or email was sent. Real visitor/owner interactive acceptance was performed on staging, not repeated as a live write; production acceptance here consists of served-page/module verification, the read-only parent API checks and rejection of unauthenticated mutations. The local release verifier initially expected a direct inbox-module tag in admin HTML; this assertion was corrected to the existing admin-live module/import architecture. The actual page already matched reviewed source, so no site code change was needed.

Private receipts/backups and the repeatable HTTP verification script are in `C:/Users/dainy/Documents/Codex/article-comments-live-20261218`, outside Git and OneDrive. This receipt-only follow-up records the completed release without triggering another website rollout.
