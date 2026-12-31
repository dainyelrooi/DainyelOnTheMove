# YouTube collection, creator kit and personal About candidate

Scope: owner reports missing YouTube films and a portrait/old-looking Home upload, then asks for My kit and About improvements after that repair. After the staged review, the owner explicitly says “ga maar live”, approving this combined production-based release.

## Confirmed findings

- Fresh public RSS and the channel's public Videos tab both identify `XDWRxAoOJ2A` (20 December) as the newest public long film. It is about 33 minutes, not a Short. No newer public film was confirmed. The Home CSS framed it in 9:16, cropping the actual landscape thumbnail.
- Films held five local films plus one generic YouTube card and Instagram. The generic YouTube card sat behind the first carousel page; there were no individual YouTube upload cards or format identities.
- The old refresh selected one RSS entry, swallowed collection errors with a successful exit and ran after Brevo in the same shell step. Its commit list omitted the rendered Home/Films pages. GitHub subsequently confirmed YouTube RSS HTTP503 responses that a local request did not encounter. This investigation does not establish that a newer public upload had been missed on 30 December.

## Changes

- A bounded public catalogue uses the free RSS plus public Videos/Shorts tabs of the exact owner's channel. Current snapshot: 15 uploads, 8 films and 7 Shorts. No paid API, account mutation or video/audio download.
- Static cards show actual titles, dates, format and known film runtime. Home features the newest verified long film in 16:9. Each card opens its exact video ID, using the existing explicit per-player YouTube consent and disposal path. Original generic deep links remain available. Fifteen local public thumbnail derivatives total about 1.23 MB.
- The existing hourly archive workflow gets a separate serial YouTube job, with a fresh checkout and `!cancelled()` dependency policy. A Brevo failure no longer skips YouTube. There is no new recurring timer. Source/head checks, existing activation gates, Hosting concurrency and verified public reading-copy retention remain. Updated catalogue data and rendered pages are committed together; published-state checks retry an interrupted Hosting release.
- Fetch/identity/thumbnail failures preserve the last complete snapshot and report failure rather than false success. Unknown future/live entries are not labelled as released films. Provider markup or feed availability can still delay refresh; the existing hourly schedule is not an instant-update guarantee.
- Temporary HTTP429/50x responses get at most two delayed retries; longer provider cooldowns are left to the next hourly run. A feed HTTP50x may use the exact public channel-format listings plus original known dates or verified public watch-page publication metadata. This reads metadata only, does not fetch media and never bypasses denied access. Wrong ownership, invalid times and unverifiable snapshots fail closed. A locally simulated feed outage with real public channel/watch responses verified the same15uploads/8films without writing files.
- My kit keeps its URL, all seven supplied photographs and the actual equipment. It has one introduction, category jumps, a compact 3/2/1-column grid, full product framing and the site's sand/teal/gold palette. Duplicate internal hero/introduction removed. Two old Kit editor groups retire normally (30 fields); private history is untouched and no override is silently remapped. The checked public website snapshot has no published overrides.
- About keeps all six earlier editor groups and adds one separately grouped, closed Amazon anecdote. The hammock, approximately eight litres of water, boat shop, ATM and mobile-data episode are all in the already-public Iquitos/slowboat originals, linked from the new copy. No private or future route material is used.
- Existing editor controls outside About/Kit remain unchanged. Current catalogue remains 810 fields overall. IDs, story content, URLs, dates, publication schedules and campaign relationships are not edited.

## Local verification

- 325 Python checks passed, including14new isolated collection tests: format detection, future exclusion, wrong-channel rejection, invalid poster refusal, read-only check, no-op sync, retained snapshot on failure, escaped rendering, bounded retries/cooldown and public-metadata fallback.
- 412 Node checks passed. These use mocked provider/store fixtures; no newsletter or real subscriber test was sent.
- Isolated Edge browser acceptance passed at 1280 and 390 px: real rendered card count, format filters, exact selected player, zero YouTube iframe before explicit choice, dialog cleanup, 16:9 Home image, seven decoded Kit photographs, category jump, closed/open About anecdote and no horizontal page overflow. External media/services were replaced by stubs; real playback, physical devices and signed owner editing are not claimed.
- Public structure/routes/assets/IDs/metadata/sitemap/exclusion checks and public-trip validation passed. YouTube adds anchor players, not new indexable page routes.
- GitHub's documented status-function behavior was consulted for the failed-dependency job condition: https://docs.github.com/en/actions/reference/workflows-and-actions/expressions#status-check-functions

## Release evidence

Staging PR54 merged as800b8a2. Hosting52889599995 succeeded, as did regression52889599952. Safe server-side diagnostics/backoff/fallback follow-ups are b7aaa84,7c1de97,e596b0e on staging; final regression52890408032 passed. The latest YouTube check job163740871120 in run52890408022 independently verified15uploads/8films successfully even though the separate Postcard archive job stopped safely. The whole archive workflow is therefore not reported as green. Existing public Postcards are preserved, and no campaign or sending action was invoked by this maintenance.

Actual HTTP verifies `/videos`, `/my-kit`, `/about` and the15-item catalogue. The catalogue and four changed public assets match the reviewed source. Actual staging browser checks at1280/390px also verified15cards, the exact consent-controlled player/disposal, all7decoded Kit images, the new closed/open About disclosure and no horizontal overflow. External playback/services were stubbed; real video playback is not claimed. The report URL returns404 as required.

The owner has now approved the combined production release. The production-based candidate remains separate from staging; do not merge unrelated staging history into main. Production deployment and actual verification receipts follow below once completed.

## Production verification — 31 December 2026

Owner-approved PR55 merged as `adecf969307b5bcc0d1c9feef30e4ab84e66b819`; production Hosting run52891588804 succeeded. PR regression52891340416 and preview52891340404 also succeeded.

Actual canonical HTTP checks confirm Home, `/videos`, `/my-kit` and `/about` serve the reviewed features. The15-upload catalogue, four changed public assets and both affected editor catalogues match the reviewed source. All70public CMS records and the empty published-override list remain byte-for-byte equivalent as decoded records to the pre-release copy. The hidden report URL returns404.

Actual production browser acceptance passed at1280px and390px:15YouTube cards, correct explicit-consent player ID, disposal on close, 16:9Home film, seven decoded Kit photos and the About disclosure. All third-party media/services were stubbed in this isolated browser; real playback and signed-owner editing are not claimed.

No publication/email processor or whole archive workflow was manually dispatched as a smoke test. The existing hourly YouTube configuration is released; independent server execution was verified on staging as documented above. The separate Postcards archive failure remains an open item, not part of this production success claim. No newsletter was sent or campaign/schedule changed by this release.
