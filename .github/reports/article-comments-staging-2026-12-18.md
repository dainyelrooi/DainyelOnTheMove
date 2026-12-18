# Article comments: staging candidate

The owner requested comments beneath all public Stories and Field Notes, first on staging. His later clarification explicitly permits immediate publication of these comments, without owner approval, with owner removal controls. Existing Q&A moderation is unchanged.

The new additive `article_comments` table shares the existing atomic admission counters and 2,000-active-contribution capacity. No account/email is requested from visitors. App Check, exact origins, an explicit publication choice and verified published article identity are required. Owner replies, hiding, archiving/restoration and archived-only permanent erasure reuse the existing signed owner Google/TOTP and revision checks. Immutable retries cannot duplicate or resurrect an erased comment. Private drafts, facts and tips cannot receive story comments. Displayed visitor and owner text is escaped as text. Three comments are loaded per page, near the end of the story, with an explicit more button.

CMS parent verification uses the coordinated same-environment complete public reserve and its existing 24-hour maximum freshness, with a 15-second Worker lookup cache. A confirmed withdrawal in the public reader removes the widget immediately. A withdrawal not yet reflected in the public reserve has the same reserve freshness limitation; this is not immediate server revocation. Existing static stories and legacy Field Notes use the approved public journey registry. No visitor text is placed in Git or the Hosting snapshot.

No content, URL, source revision, photo, schedule or campaign relationship is changed. No mail, analytics, paid service, extra timer, provider setting or Firebase Rules/Auth change is included. Production is gated off in both the client and Worker. Pre-change source-only backup and recovery branch were created outside OneDrive. The editor catalogue is unchanged.

## Confirmed so far

- 65 focused Node checks passed on the production-based candidate; 55 passed after staging integration and the owner's immediate-publication clarification.
- 310 Python checks passed. Those tests use isolated fixtures; their simulated provider messages are not actual provider mutations.
- Dedicated cases cover immediate publication, App Check and consent rejection, fixed public article binding, private/future/fact/tip rejection, bounded snapshot freshness, retries, shared spam/capacity ceilings, exact owner revisions, owner answers, hiding/restoration and erasure tombstones.
- Source candidate:47f433a; staging integration:f4009e2; PR43. The separate feature branch preserves the production-based candidate for a later reviewed release.

## Still pending

- Additive migration and Worker activation on the existing staging D1 only; no production deployment is approved.
- Staging Hosting deployment and native visitor/owner acceptance, including a synthetic test comment, owner reply and removal.
- Existing Wrangler connection requires authentication renewal. The official device flow requests exactly account read, user read, Workers write, D1 write and normal background refresh; use OS keychain storage. Do not inspect tokens or broaden access. Browser confirmation is awaiting the owner.

Do not report the comments as available on the testsite until those remote and browser checks actually succeed.
