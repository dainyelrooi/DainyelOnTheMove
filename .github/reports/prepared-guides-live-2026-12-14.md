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

## Completion pending

Do not call the production feature released before the approved private match is confirmed, the exact reviewed source is merged to main, Hosting succeeds and actual public/admin pages plus the retained public content have been checked. Never claim an additional real guide was published when no reviewed production guide has been prepared.
