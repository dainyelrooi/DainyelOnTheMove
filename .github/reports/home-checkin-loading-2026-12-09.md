# Current-location startup repair — 9 December 2026

## Cause

The homepage caption contained a hardcoded Peru label. Home, Atlas and navigation also independently presented the dated `data/trip.json` currentLocation before the existing shared check-in listener delivered the authoritative location. A slow service connection therefore exposed the obsolete country before the owner-shared check-in replaced it.

## Repair

- Use the existing `siteSharedCheckin` known state and `site:check-in` events for all three current-location views. No extra listener, request or persistent cache.
- Home starts with a neutral Atlas invitation and no pin. Unknown/unavailable is not described as an authoritative absence. Atlas and navigation await the same confirmed source.
- Preserve the existing location feed's timestamp/withdrawal authority, in-flight coordinate race guards, approximate city references, zoom, keyboard access, announcements and reduced-motion controls.
- Do not replace historical trip data with a hardcoded new country or edit any location, visited place, route, story, schedule, campaign or819editor controls.
- Refresh composed pages, shared server shell and search index using the existing composer; other page changes are shared asset version queries.

## Verification

-28focused tests pass: shared-place references, neutral Home/Atlas startup, delayed historical trip data, late live Colombia arrival, already-known location, withdrawal during a coordinate lookup, header rotation and location-feed authority.
-20related tests pass: navigation editing, public-load gate, map/route and trip tracker behavior.
-11content-readiness checks pass. Structure and public-trip validators pass;819editor controls remain byte-for-byte unchanged.
- Slow-connection cases use controlled unresolved promises; this is not a claim of browser network throttling.
- Browser staging acceptance and Hosting receipt are recorded outside the public source after deployment. Production remains pending owner approval.

## Recovery and boundaries

Source base: ced1c14d1dcdd4da7e65eeb335fe3f194193e02c. Pre-edit file archive is outside OneDrive under Documents/Codex/home-checkin-loading-2026-12-09. No new loose photos or claimed OneDrive backup. No CMS/Rules/Auth write, provider mutation, email, timer, tracking, geolocation or paid service.
