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

Production activation and final receipts are pending at this candidate commit. Private receipts/backups are in `C:/Users/dainy/Documents/Codex/article-comments-live-20261218`, outside Git and OneDrive.
