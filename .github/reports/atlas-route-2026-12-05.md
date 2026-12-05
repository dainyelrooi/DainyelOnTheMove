# Confirmed route and illustrated facts —5December2026

Owner confirmed the main South America route and explicitly authorised the combined release going live after testing. No additional approval or newsletter is needed.

## Route

Fifteen chronological main-stop entries, including three Lima visits, two Cusco visits and the published Arequipa/Colca return. Ten broad area markers; Santa Rosa/Leticia share rounded coordinates and retain separate list entries. Thirteen non-zero curved connections preserve return directions. The route appears only at regional zoom; Route fits all stops and Reset hides it. Existing zoom, pan, province labels, current check-in and country selection remain. Route names suppress duplicate background city labels. Fourteen chronological items link to their existing stories. Cartagena, the current already-public shared check-in, is the final stop without an invented story link or arrival date. No future route or fabricated visit date.

Coordinates are broad area references rounded to0.1degrees: existing Natural Earth city index, UNESCO Machu Picchu, MINCETUR Colca, ANA Paracas bay extent, the public OpenStreetMap Huacachina lagoon and the Peruvian border-region reference. Source URLs are in data/atlas-route.json; visible map attribution preserved/extended. Runtime uses only a bounded same-origin JSON request. No GPS, geocoder, account, additional service or billing. This is an authored past route, not automatic trip logging.

## Verification

- Five model/privacy tests pass. Full main-based Node suite passes,364tests.
- Actual native local desktop/390px browser:12connections,14ordered links, no horizontal overflow, Route and Reset work, the visible Lima label occurs once. No timed animation. Offscreen map links leave the tab order; the complete ordered list remains available.
- All819existing website-editor fields retained. Backup atlas-before.zip outside OneDrive, plus source-before.zip and existing Git recovery.

## Test-content recovery

The first staging reading-copy refresh failed at bounded_request's response-size assertion. An8MiB cumulative REST cap could not carry the existing allowed32MiB photos after Base64 transport and bounded public JSON during a cold build. The fix separates an8MiB per-response cap and a64MiB total cap; existing photo/row/call/JSON/free-database/namespace/publication filters remain enforced. Safe diagnostic logs expose only source check/line/category and numeric HTTP status, never response bodies/messages/credentials.

PR15/16tested and merged only to staging. Real snapshot run47541088050succeeded. Native staging page independently shows5facts with5photos, generation2026-12-05T16:17:33.073213Z; Stories has0standalone fact cards. This confirms real recovery. Current production25-fact projection separately renders25illustrated cards and0fact cards in Stories. No CMS, Rules/Auth, provider or email mutation.

The initial production release passed Hosting47542531697; native live checks confirmed25illustrated facts,0standalone fact cards in Stories and the initial14-stop route. The final Cartagena acceptance and release receipts will be recorded in the external verification record after deployment. Preserve main's intervening automatic archive/video updates; merge only the approved candidate, never all unrelated staging work.
