# YouTube collection, creator kit and personal About candidate

Scope: owner reports missing YouTube films and a portrait/old-looking Home upload, then asks for My kit and About improvements after that repair. Production approval for this new bundle is still pending.

## Confirmed findings

- Fresh public RSS and the channel's public Videos tab both identify `XDWRxAoOJ2A` (20 December) as the newest public long film. It is about 33 minutes, not a Short. No newer public film was confirmed. The Home CSS framed it in 9:16, cropping the actual landscape thumbnail.
- Films held five local films plus one generic YouTube card and Instagram. The generic YouTube card sat behind the first carousel page; there were no individual YouTube upload cards or format identities.
- The old refresh selected one RSS entry, swallowed collection errors with a successful exit and ran after Brevo in the same shell step. Its commit list omitted the rendered Home/Films pages. These are confirmed reliability weaknesses; this investigation does not establish that a newer public upload had been missed on 30 December.

## Changes

- A bounded public catalogue uses the free RSS plus public Videos/Shorts tabs of the exact owner's channel. Current snapshot: 15 uploads, 8 films and 7 Shorts. No paid API, account mutation or video/audio download.
- Static cards show actual titles, dates, format and known film runtime. Home features the newest verified long film in 16:9. Each card opens its exact video ID, using the existing explicit per-player YouTube consent and disposal path. Original generic deep links remain available. Fifteen local public thumbnail derivatives total about 1.23 MB.
- The existing hourly archive workflow gets a separate serial YouTube job, with a fresh checkout and `!cancelled()` dependency policy. A Brevo failure no longer skips YouTube. There is no new recurring timer. Source/head checks, existing activation gates, Hosting concurrency and verified public reading-copy retention remain. Updated catalogue data and rendered pages are committed together; published-state checks retry an interrupted Hosting release.
- Fetch/identity/thumbnail failures preserve the last complete snapshot and report failure rather than false success. Unknown future/live entries are not labelled as released films. Provider markup or feed availability can still delay refresh; the existing hourly schedule is not an instant-update guarantee.
- My kit keeps its URL, all seven supplied photographs and the actual equipment. It has one introduction, category jumps, a compact 3/2/1-column grid, full product framing and the site's sand/teal/gold palette. Duplicate internal hero/introduction removed. Two old Kit editor groups retire normally (30 fields); private history is untouched and no override is silently remapped. The checked public website snapshot has no published overrides.
- About keeps all six earlier editor groups and adds one separately grouped, closed Amazon anecdote. The hammock, approximately eight litres of water, boat shop, ATM and mobile-data episode are all in the already-public Iquitos/slowboat originals, linked from the new copy. No private or future route material is used.
- Existing editor controls outside About/Kit remain unchanged. Current catalogue remains 810 fields overall. IDs, story content, URLs, dates, publication schedules and campaign relationships are not edited.

## Local verification

- 321 Python checks passed, including 10 new isolated collection tests: format detection, future exclusion, wrong-channel rejection, invalid poster refusal, read-only check, no-op sync, retained snapshot on failure and escaped rendering.
- 412 Node checks passed. These use mocked provider/store fixtures; no newsletter or real subscriber test was sent.
- Isolated Edge browser acceptance passed at 1280 and 390 px: real rendered card count, format filters, exact selected player, zero YouTube iframe before explicit choice, dialog cleanup, 16:9 Home image, seven decoded Kit photographs, category jump, closed/open About anecdote and no horizontal page overflow. External media/services were replaced by stubs; real playback, physical devices and signed owner editing are not claimed.
- Public structure/routes/assets/IDs/metadata/sitemap/exclusion checks and public-trip validation passed. YouTube adds anchor players, not new indexable page routes.
- GitHub's documented status-function behavior was consulted for the failed-dependency job condition: https://docs.github.com/en/actions/reference/workflows-and-actions/expressions#status-check-functions

## Release evidence

Staging deployment and actual URL verification to be appended after the normal staging workflow. Production is not yet deployed.
