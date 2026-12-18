# Article comments: staging candidate

The owner requested comments beneath all public Stories and Field Notes, first on staging. His later clarification explicitly permits immediate publication of these comments, without owner approval, with owner removal controls. Existing Q&A moderation is unchanged.

The new additive `article_comments` table shares the existing atomic admission counters and 2,000-active-contribution capacity. No account/email is requested from visitors. App Check, exact origins, an explicit publication choice and verified published article identity are required. Owner replies, hiding, archiving/restoration and archived-only permanent erasure reuse the existing signed owner Google/TOTP and revision checks. Immutable retries cannot duplicate or resurrect an erased comment. Private drafts, facts and tips cannot receive story comments. Displayed visitor and owner text is escaped as text. Three comments are loaded per page, near the end of the story, with an explicit more button.

CMS parent verification uses the coordinated same-environment complete public reserve and its existing 24-hour maximum freshness, with a 15-second Worker lookup cache. A confirmed withdrawal in the public reader removes the widget immediately. A withdrawal not yet reflected in the public reserve has the same reserve freshness limitation; this is not immediate server revocation. Existing static stories and legacy Field Notes use the approved public journey registry. No visitor text is placed in Git or the Hosting snapshot.

No content, URL, source revision, photo, schedule or campaign relationship is changed. No mail, analytics, paid service, extra timer, provider setting or Firebase Rules/Auth change is included. Production is gated off in both the client and Worker. Pre-change source-only backup and recovery branch were created outside OneDrive. The editor catalogue is unchanged.

## Confirmed so far

- All 386 Node checks in the release workflow passed locally on the final functional candidate; the new Unicode/control and owner Remove/Restore checks also passed. PR43 regression50339609517 and preview50339609537 succeeded. Staging Hosting50340014036 and regression50340014053 succeeded.
- 310 Python checks passed. Those tests use isolated fixtures; their simulated provider messages are not actual provider mutations.
- Dedicated cases cover immediate publication, App Check and consent rejection, fixed public article binding, private/future/fact/tip rejection, bounded snapshot freshness, retries, shared spam/capacity ceilings, exact owner revisions, owner answers, hiding/restoration and erasure tombstones.
- Source candidate:47f433a; staging integration:f4009e2; PR43. The separate feature branch preserves the production-based candidate for a later reviewed release.

## Remote visitor acceptance confirmed

- Added only the new table/indexes/triggers in the existing EU staging D1. The initial comment count was zero; existing tables were not rewritten.
- Worker49e5ccf9-486f-4682-8f14-465e40e49895 is deployed only to `dotm-inbox-staging`. All pre-existing bindings and plain-text settings were read back unchanged after initial activation. The existing daily03:17UTC admission cleanup was retained. Production was not deployed.
- Owner completed Cloudflare authentication renewal. The working narrowly scoped connection uses account/user read, Workers Scripts write, D1 write and normal background refresh. OAuth credentials are encrypted with the key in Windows Credential Manager; no token was inspected or copied into source.
- A real native-browser visitor submitted an explicitly labelled synthetic staging comment under `/thailand`. It appeared immediately and independently of approval. A real generated CMS Field Note at `/entry/entry-b1573977cd384fb99062a7fdbc1b33ae` loaded its own empty conversation, proving that the other article's comment did not leak into it.
- The comments loaded only at the reading footer/explicit interaction. A narrow screen showed the form and comment without horizontal overflow. Button styling and clear owner Remove/Restore actions are in the final staging polish candidate PR44.
- The harmless internal report URL returned404. Direct Python Worker probes were blocked by the edge with1010; actual browser reads and posting succeeded, so those tool probes are not treated as feature failures or successful server checks.

## Owner browser acceptance confirmed

- The owner privately completed Google and Authenticator in the existing staging admin. No sign-in credential or token was read. The same-tab reload retained the protected session and loaded the final Remove/Restore controls.
- Selected Inbox → Story comments. The real owner saved a clearly labelled test answer and the actual public story displayed it as Dainyel's reply.
- Remove comment archived the row at the next revision; a fresh public page showed no comments. Restore comment returned the same comment and preserved its answer. Hide comment removed it from public view; Show comment returned it to published state. A final Remove comment again removed the comment and answer publicly.
- Independent saved-state readback confirmed exactly this synthetic fixture at revision 7, archived. Cleanup deleted only the exact owned test ID, nickname, message, answer, parent and revision, preserving the opaque erasure tombstone. Readback: zero fixture rows, one tombstone. No other contribution was edited or erased. Archived-only permanent API erasure is covered by isolated Worker tests; this native test used the reversible owner Remove/Restore controls and exact CLI cleanup.
- PR44 passed regression50341628084/preview50341628497; its staging Hosting50342017900 and regression50342017895 passed. PR45's functional head6156043 passed regression50343382426/preview50343382658; it removes the obsolete approval message and adds the review-count/Remove/Restore regression.
- The catalogue of 819 existing editor controls is unchanged. All content, URLs, source revisions, photos, publication schedules and campaign relationships are preserved. No newsletter/test email or new notification was sent.

## Release boundary

Everything described above applies to staging. Production has not been released. Final PR45 staging merge582188edc2869c76d65ff40a1da19ded1bf2b646 passed Hosting50403397045 and regression50403397085. The served `/assets/cloudflare-admin.js` matches the reviewed source exactly after newline normalization (SHA-256 df97b717cace3a9abeba9d9c8dd998b77b5f4c968ba2a38a9e8dd80887c1eaca), including the direct-comment wording. `/thailand` returned200 with its comment widget; the internal report URL returned404. The browser connection was unavailable after an environment refresh, so this last wording update was checked in the actual served source rather than by claiming another native owner session. The earlier native posting/reply/remove/restore/hide/show checks remain the functional acceptance evidence. A later owner-approved live release must use a fresh production-based candidate and must not merge unrelated staging work. Keep the additive D1 migration, backend switch and client gate bound to that same reviewed release. Production source/follow-up commits are 47f433a,689a870,24ddf96 and6156043; recompose generated HTML against current production content and include the report/instructions without copying test fixtures.


## Final state

- Final staged functional candidate:6156043; acceptance documentation89348c0; staging merge582188edc2869c76d65ff40a1da19ded1bf2b646.
- Final Worker:49e5ccf9-486f-4682-8f14-465e40e49895, existing EU staging D1 only. No production Worker/Hosting activation.
- All386 Node checks and310 Python checks passed, with isolated access-rule checks also passing in GitHub regression. Public visitor and protected owner workflows were exercised before test cleanup.
- Keyboard navigation reached Post comment with a visible focus ring, no horizontal overflow at604CSSpx, and the final teal button styling was visually inspected.
- Private receipts, original schema/settings backup and exact owned-fixture cleanup receipts remain outside Git and OneDrive in `C:/Users/dainy/Documents/Codex/article-comments-staging`.
- Review pages: `https://dainyelonthemove-staging.web.app/thailand` and the test admin's Inbox → Show → Story comments.
