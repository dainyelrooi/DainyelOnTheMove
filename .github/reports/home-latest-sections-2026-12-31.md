# Current Field Notes and films on Home — staging candidate

The owner points out two remaining fixed Home selections after the previous YouTube release: the three legacy Field Notes and five local film cards. The previous release fixed the full film library and separate YouTube highlight, but did not update these two blocks.

## Repair

- Home's journal now shows the three newest distinct, already-published `field-note` records from the existing public catalogue. Facts, tips, blogs, invalid IDs and future publication times are excluded. Photographs, titles, excerpts, locations and original entry links come from that public projection. Dates are labelled as publication dates in Europe/Amsterdam.
- The same selector and card builder supply initial server HTML and browser updates. The existing public snapshot/retention path refreshes the cards after publication. A later public export updates an open page on return/visibility. Fresh cards survive temporary failures; older responses cannot overwrite newer ones; withdrawals and expired copies remove stale selections. No additional Firestore query, index or service is introduced.
- The old journal/legacy-data loader no longer inserts its fixed archive into this Home root. Legacy Field Note pages and their original URLs remain intact.
- Home's film carousel starts with the three newest verified long YouTube films, sorted by their actual public publication time. Existing local films remain available later in the carousel. The existing hourly refresh composes these cards automatically; Shorts remain in the full library's appropriate category. Exact opt-in video players and full collection remain unchanged.
- The duplicate large YouTube tile becomes a compact channel link. The expired16November premiere promotion is removed from Home/Films; the actual video remains in the catalogue. No video, original entry, schedule, campaign or subscriber data is edited.

## Verification

- Production-based local checks:327Python tests and the full Node suite passed; the final suite contains415Node tests after removing one implementation-only assertion. New checks cover note selection, no future pre-release, escaped text/photo output, subsequent export, withdrawal and idempotent snapshot rendering, plus the three-film order with Shorts excluded.
- Isolated Edge replay at1280px and390px passed with the owner's already-public catalogue: actual current notes/films, all visible photographs, landscape framing, correct opt-in player and disposal, later simulated export, withdrawal, no legacy archive fetch and no horizontal overflow. Third-party media/services were stubbed. This is a public-data replay, not a claim of publishing test content or sending mail.
- Route/asset/metadata/sitemap/exclusion validation passes. Source-only backups are outside OneDrive. No photographs were copied into OneDrive Photos.
- Two index editor groups retire (19fields), plus the expired Films promotion group (4fields). Old private drafts/history are not deleted or remapped. Other editor areas remain intact; actual article/guide/source content is unchanged.

## Review and release boundary

Production is not approved for this new follow-up yet. Use a separate production-based branch; do not merge unrelated staging history into main. The staging site currently has no public CMS catalogue, so its normal Home truthfully shows an archive link until test notes exist. The already-public production catalogue was replayed in isolated browser tests and screenshots for the complete visual review, without copying production data into staging storage or changing environment boundaries.

Staging deployment and actual asset/page checks will be appended after the normal staging workflow. Do not invoke a publication/email processor to validate this visual maintenance. The independent Postcards archive issue from the preceding release remains outside this repair.
