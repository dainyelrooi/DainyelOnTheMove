# Blog + destination-guide authoring — 14 December 2026

## Confirmed priority

The owner chose a companion Things to do guide for new blogs created and published together through ChatGPT. The workspace's root AGENTS.md now carries the instruction across future local project conversations. The repository's AGENTS.md carries the matching authoring rule on branch `codex/blog-guide-authoring-20261214`; include this documentation in the next approved repository release. No live page change is needed for the authoring preference itself.

New city/region: prepare one useful guide. Existing destination: extend the existing guide and keep its URL. Use only the owner's real activities, truthful photo captions and verified planning sources. Link guide and story in both directions and check Atlas, search, metadata and sitemap. Review both before a combined release and verify their actual public URLs afterwards. Missing experiences or photographs require clarification; they are not permission to invent a recommendation. Guides for future stories must not publish early. The current instruction does not itself supply a timed publication integration.

## Investigation: a blog published directly from the admin

Current architecture: the scheduled GitHub publication workflow publishes approved immutable CMS snapshots. A separate validated public-reading-copy step renders their pages and photographs. Reviewed Travel guides are authored JSON composed into static HTML. No ChatGPT/OpenAI generation call or guide-authoring job is present in that route. A new admin blog therefore does not currently write or update a guide automatically.

Possible routes, not activated:

- **Prepared content, no additional AI service:** have ChatGPT prepare the guide while writing the blog, store an approved guide linked to the exact story revision, and extend the existing publisher to expose it only after that story's verified publication. The underlying static infrastructure can support this; scheduling/gating, withdrawal and idempotency still need implementation and testing. This is the strongest future fit for the owner's free infrastructure requirement.
- **Structured admin activities, no AI rewriting:** let the owner supply destination, activity descriptions and photographs in a defined section; generate the guide with a deterministic template using the existing workflow. This can avoid an additional paid AI service, but cannot infer new, high-quality first-hand prose from an arbitrary diary. It needs an authoring interface and a reviewed publication link.
- **AI writes from every arbitrary blog:** connect an AI API to the existing server workflow, with exact-version checks, deduplication, factual review, logs and retry limits. OpenAI API billing is separate from ChatGPT; no permanently free entitlement was verified. Do not enable billing, store a key or publish unreviewed generated recommendations.
- **Scheduled Codex review:** a scheduled project task can periodically inspect new public blogs and prepare guides, subject to the account's usage/plan and execution environment. Local-folder tasks require the computer and app running. Current documented event triggers cover supported app events, including GitHub PR activity on eligible web/mobile plans; this CMS's Firestore publication is not itself such a trigger. This is not a verified always-on, immediate admin integration.

## Sources checked

- [OpenAI: scheduled tasks](https://learn.chatgpt.com/docs/automations) — local project requirements, supported event triggers and plan-dependent availability.
- [OpenAI: ChatGPT and API billing](https://help.openai.com/en/articles/9039756-managing-billing-for-chatgpt-and-the-api-platform) — separate API billing and optional promotional credits; not a guaranteed free production service.
- Existing repository: `.github/workflows/content-publication.yml`, `.github/tools/content-publication.py`, `.github/tools/public-content-snapshot.py`, `tools/travel_guides.py` and `tools/journey_content.py`.

## Changes and limits

Documentation/authoring instructions only. No website deployment, CMS write, newsletter, campaign, API key, paid service, new timer or permission change. No automated runtime test is claimed; read back the saved instructions and check the documentation diff. Before-state saved outside OneDrive at `Documents/Codex/blog-guide-workflow-20261214`; the root workspace instruction file did not exist before this change.
