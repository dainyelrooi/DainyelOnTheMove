# Owner-approved companion guide production release

The owner says “ga live” after the complete staging demonstration. This authorises activating the tested prepared-guide feature and its minimal production owner storage boundary. No prose-generating AI API, paid service, new recurring clock, newsletter/test mail, new database, Auth change or campaign/schedule mutation is part of this release.

## Concrete release

- Enable the existing exact-public-blog guide gate in production and query only production private guide requests. Pending words remain outside all public export documents. The existing publication clock and snapshot change marker handle subsequent guide release; no admin/browser needs to remain open.
- Show the same reviewed-file import/status/disable controls in live admin. Keep owner identity, signed TOTP, exact saved draft revision/content hash, immutable entry binding, optimistic revision updates and the absence of visitor/list/delete permissions.
- Append only the new production guide match to the active named policy, reusing the already-reviewed staging validator. The previous named policy is preserved byte-for-byte outside that addition. Require the observed source SHA, save an immutable private backup, test and read back the exact release.
- Keep all existing public guide URLs and their14authored pages. Do not transfer the disabled staging fixture or any other staging content. The production preflight records61existing public CMS entries and their exact content hashes outside Git.

## Verification correction

The earlier check started the emulator with the preserved active-policy candidate, but its test initializer read the repository prototype unless `RULES_TEST_SOURCE` was explicitly set. This release sets that variable in the active-policy check and tests staging and production cases separately. The earlier actual signed-owner staging UI acceptance remains valid; this correction makes the policy-specific automated evidence accurate as well.

## Release checks

Focused local pairing, private-snapshot and Rules-overlay tests pass. Production Rules access is additionally exercised in isolated CI against both the prototype and the actual additive active-policy candidate before activation. Record final PR, named Rules and Hosting receipts outside Git at Documents/Codex/paired-guide-live-20261214. The pre-change archive and public baseline are retained there; recovery branch is backup/paired-guides-pre-live-20261214 at d65744519d662d087bf1231e3095479fa7072a14.

## Confirmed production release

- PR31 stages the production switch at eeda4c9a13f7521b5c46ac9cfed16788fe238c5a. Active-policy run49460845431/job152257230481 passes both actual staging and production guide boundaries with the explicitly selected candidate file. The unrelated source is preserved; named Rules readback confirms81e6ee0fc9cd3bf55f1ba16348e3764f89df0546b0e037d3ff7750184a2a41e2.
- All PR32 checks pass, including full regression and all three CodeQL analyses. Production merges as4e3b36c44c9835fae2e05568cc241b1b410ad90a; Hosting49461150086 succeeds. A subsequent normal Postcards/video refresh dc24200acc8a6b03805cc83a5dade82cceed2daa retains that release; no second feature deployment is needed.
- The final public audit finds every original61CMS entry present with identical complete entry content hashes, all original27Postcards retained, and all14guide pages valid with photographs, canonical metadata, unique search/sitemap entries and indexable public pages. Normal subsequent publication increases totals to62entries and28Postcards. No staging fixture appears in production, private guide payloads remain absent from the CMS export, and excluded report paths return404.
- The refreshed existing live-owner session opens the new guide controls and reads the expected **No guide is prepared for this saved blog** status on an existing saved Lima blog. No live draft, guide, schedule or campaign is written by this check; no browser errors are observed. This verifies production owner read access. Save/read/disable were exercised on staging, with production writes additionally tested in the active-policy emulator.
- The production guide registry correctly contains zero releases because no real production guide binding was prepared by this feature rollout. The existing14authored guides remain. Do not claim a new real destination guide was published merely because this feature went live.
- The one-time production Rules setup workflow is retired from staging after successful activation. Existing recurring tasks and all provider/consent/security protections remain in place; no extra subscriber email, AI API, paid service or timer is added. Final public, Rules, UI and recovery receipts remain outside Git in Documents/Codex/paired-guide-live-20261214.

## Release completion criteria

Do not call the production feature released before the approved private match is confirmed, the exact reviewed source is merged to main, Hosting succeeds and actual public/admin pages plus the retained public content have been checked. Never claim an additional real guide was published when no reviewed production guide has been prepared.
