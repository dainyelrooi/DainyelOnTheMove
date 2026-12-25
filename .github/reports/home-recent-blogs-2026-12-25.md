# Homepage: three most recent published blogs — 25 December 2026

The owner reported that “Stories worth bringing home” kept showing the old Thailand, Bali and Thailand Solo cards and asked to continue the correction. Those three cards were authored directly in the homepage template. Only the separate latest-story shortcut used the published catalogue.

## Correction

- The three-card block now uses the actual three newest distinct published blogs, ordered by `publishedAt` descending with a stable ID tie-break. Field Notes, facts, tips, malformed records and future publications cannot displace a blog.
- The existing public snapshot renderer supplies the cards directly in the initial HTML. The browser uses the same card builder and complete public-only catalogue, without a protected SDK subscription. Existing editorial card layout, lazy photographs, alt text, summaries and canonical entry links are retained.
- A restored/visible homepage requests a refreshed public catalogue, rather than reusing an in-memory copy for a whole day. Concurrent consumers still share a pending request. Older catalogue generations and late asynchronous responses cannot replace newer cards; a current empty copy clears withdrawn stories. A fresh approved initial copy survives a failed connection until its existing24-hour freshness deadline.
- The old fixed homepage card copy and its nine local website-editor fields are removed. These cards now inherit their content from each blog's existing publishing editor; the other810 website fields remain. Older stories remain in the story archive and at their original URLs.
- As a delivery safeguard, the existing bounded same-generation public guide-registry retention now covers production as well as staging. Namespace/generation checks and the exact-public-blog guide gate remain unchanged. This stops a routine homepage delivery from dropping an already-public companion guide. It does not export pending guide text.

The candidate is based on production main `679753d`, including the latest public Postcard archive refresh and the approved Christmas decoration. No blog source, publication date, photograph, mail job, campaign, security setting, billing configuration or backend timer is changed.

## Checks

-33 focused Node checks pass, including six new recent-card cases: top-three ordering/deduplication, exclusion of other types and future records, safe/escaped initial HTML, public browser projection, expiry/withdrawal/outage handling, late-result races, restored-page refresh and shared-request caching.
-51 public-snapshot Python checks and13 existing exact-guide gate checks pass. Repeated snapshot rendering does not duplicate cards or freshness attributes, and clears withdrawn content.
- Local browser: all three current cover photographs loaded; real titles and canonical links were inspected. Desktop keeps the editorial layout;390px mobile cards fit the viewport with no horizontal overflow. Temporary viewport reset afterwards. Initial HTML independently contains all three cards without requiring JavaScript.
- The public baseline used for review contains68 entries. At review the newest blogs are the Colombian Christmas special, Tayrona and Cartagena. A later real publication will naturally move the list on.
- Future guide text and private source documents remain outside Git. Source backup is in the local task output; this isolated worktree and Git history preserve the production baseline. The OneDrive canonical source was not edited.

Actual preview/production deployment receipts and live content comparison are retained in the local task output after release. No production result is implied by the checks above.
