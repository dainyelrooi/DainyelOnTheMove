# Losse weetjes en eigen foto’s

## Scope

Owner requests keeping standalone facts out of Stories/Field Notes and a photo on every standalone fact. Inline sourced fact boxes in real blogs remain intact.

## Changes

- Reading plan, realtime/cached list filtering and initial HTML all exclude facts from Stories and Field Notes. Facts retain their own hub, home/Atlas access and existing entry URLs.
- 22 of the 25 current public facts already have owner photographs; keep all of them. The other three receive existing approved owner images from the Iquitos and slowboat journals, including accurate scene captions. These are contextual photographs, not claimed close-ups of heritage tiles. No stock images needed.
- The shared renderer supplies those three images on discovery cards, full article, previews and social metadata. A subsequent uploaded replacement takes precedence; no arbitrary place/title matching.
- New facts cannot be published or scheduled through the normal admin without a photo, with a clear message. Saving and previewing a text-only draft remains possible. Existing immutable schedules and server execution are unchanged.
- No CMS/schema/rules/provider writes, new email or paid service. No current publication dates, article prose, URLs or campaign relationships change.

## Verification

PASS — 72 focused Node cases, including expiry/withdrawal behavior and cached/live lists.
PASS — entire current Node suite after fixing an existing Windows-only CRLF test-harness import expression (support-total product code unchanged).
PASS — 43 public snapshot Python tests.
PASS — actual current 25-fact public projection renders 25 illustrated hub cards and zero fact cards in Stories HTML; all source bytes of reused/downloaded photos checked against public hash filenames.
PASS — source composition retains all 819 editor catalogue fields.
Browser and actual staging release evidence will be appended after verification. Production is unchanged and requires owner release approval.

## Recovery

Canonical OneDrive website subfolder is absent. Fresh isolated checkout from remote main faba45f; source-before.zip outside OneDrive and local Git recovery branch backup/facts-photos-pre-20261205. No local OneDrive backup is claimed; no loose copies reintroduced into OneDrive Photos.

## Additional verification

- Main-based local Node suite:359passed; staging-based:360passed; no failures. Complete staging Python suite:261passed. PR regression47537705657succeeded (including disposable Rules checks).
- Native desktop and390px browser review of the actual current25-fact projection:25cards with photos, six-card pagination/load-more works, the first four photo resources load, no horizontal overflow. The Amazon fact full page visibly shows its owner photo on desktop and390px; Stories markup has0fact cards. This uses a local preview of already-public content, not an authenticated staging CMS write.
- Staging’s existing public reading-copy endpoint was404before this release. The snapshot workflow now follows changes to its shared server renderer/photo modules, so staging rebuilds its own approved public data with the existing exporter. No production namespace is copied into staging and no future/private entry is exported.
