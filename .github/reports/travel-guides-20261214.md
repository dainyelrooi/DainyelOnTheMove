# Travel guides — 14 December 2026

## Scope

Fourteen English guides drawn from existing published personal accounts: Cusco, Lima, Arequipa/Colca, Huacachina/Paracas, Iquitos, Cartagena, Curaçao, Bangkok, Chiang Rai, Chiang Mai, Khao Sok, Bali, El Nido and Tunisia. `/travel-guides` provides a country filter. The homepage, Stories, Atlas, More menu and footer provide crawlable discovery links. Atlas selections show relevant guides, including Bali's existing archive identity.

No invented visits, prices, ratings, precise check-ins or forthcoming route. Current conditions remain provider-dependent. Colca is a separate sightseeing trip, Ancient City is in Samut Prakan, and nearby Indonesian islands are distinct from Bali. Generic Thailand photographs are explicitly captioned as context. The two new WebP assets reuse the owner's already-public photographs; no OneDrive photo folders were copied.

## Search and content integrity

Ordinary static HTML contains all guide copy, links and photographs without requiring Firebase or JavaScript. Each guide has a unique title, description, canonical production URL, social metadata, author attribution, Article and BreadcrumbList structured data and sitemap entry. The directory has CollectionPage/ItemList data. No FAQ rich-result or ranking claims. Local search indexes all guides.

The guide generator shares the generated-route owner with Postcards, preventing subsequent composition from pruning guides. Existing CMS story links point to their existing production URLs even during isolated staging review. Existing story bodies, schedules, campaign relationships, location state, access rules and 819 editor-field identities are preserved. No newsletter sent or scheduled.

Official planning references include MINCETUR/Peru Travel, municipal museums, SERNANP, UNESCO, Tourism Authority of Thailand, Wonderful Indonesia and PAGASA. Removed a source returning 404 and updated two outdated official paths. Some authoritative sites reject automated clients; this is not evidence of a missing page. Search Console retrieval through the connected reporting service was blocked by its free account limit, so no measured search volume or ranking assertions are made. No connected account was removed or upgraded.

Google guidance reviewed: [people-first content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content), [SEO starter guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide) and [spam policies](https://developers.google.com/search/docs/essentials/spam-policies). Practical guides add distinct planning value rather than city-name variants of copied text.

## Validation before staging

Local regression: 275 Python and 376 JavaScript tests passed before the final source-link cleanup; focused guide tests are rerun after final authoring. Public structure and trip validators passed. Browser review verified country filtering, photographs, Cusco contents/FAQ controls, the Peru Atlas selection with five guides, and no horizontal overflow at 390px or desktop width. Existing editor catalogue has no diff. A second composition preserves all guide pages.

Pre-change source backup: `destination-guides-before-20261214.zip`, outside OneDrive under the isolated worktree parent. Source based on main `82b0f6c6f2f183116a473fe9e9210866964a30ab`. Staging release and remote validation are recorded in the release discussion. Production still requires approval for this release; search inclusion and positions remain Google's decision.
