# Owner-approved contact replies and Inca Trail release — 16 December 2026

The owner answered “ga live” to the reviewed release and a test mail to himself. This authorises this specific production frontend, the tested additive reply permissions and the existing reply worker flag. It does not authorise a response to the operator, subscriber email, another clock, Auth changes or a paid service.

## Production and recovery

PR #33 merged as b3d74d40ed3d944318e775d319072114531f908c. Production Hosting run 49910192313 / job 153820983448 succeeded. Recovery branch backup/contact-replies-pre-live-20261216 preserves the previous main dc24200acc8a6b03805cc83a5dade82cceed2daa; the before-source archive remains outside OneDrive. Existing stories, IDs, content fingerprints, dates, revisions, public guides and campaign/schedule relationships are preserved.

PR #37 applied only the exact tested reply extension to the active named database policy: run 49911082818 / job 153825058263 succeeded after exercising the actual candidate in the isolated emulator. Active baseline SHA256 was 81e6ee0fc9cd3bf55f1ba16348e3764f89df0546b0e037d3ff7750184a2a41e2; released candidate SHA256 is 975beedfcdab70555753bc86f3109bbdda32b55b095a6b2260528c302e883a09. An immutable private backup precedes release, concurrent release changes are checked, and exact readback succeeded. All unrelated policy bytes, including both approved guide overlays, are retained. The complete source prototype was not deployed.

The existing CONTACT_DELIVERY_ENABLED flag remains true. CONTACT_REPLIES_ENABLED was added as true and independently read back through the real GitHub UI. No credential, sender permission or provider scope was expanded.

## Real owner acceptance and mail receipt

The signed owner opened the actual production admin inbox. The new Reply from the website form replaced mailto, displayed the saved recipient and fixed website sender, and successfully loaded private history. A clearly labelled, closed test enquiry is bound only to the existing fixed owner recipient; it does not generate another enquiry alert. The owner-approved test reply was typed and queued through that actual browser form, with immutable content and honest Queued for email status. The original operator enquiry was not answered, modified or removed.

An attempted manual general mail run was rejected by automatic approval review before starting, because it might process other queued replies. It was cancelled. The read-only scope check in PR #38 (run 49914411012 / job 153836102953) then proved exactly one queued reply existed and that it was the approved owner test, without writing data or sending email. Browser control subsequently became unavailable; no alternate manual send or bypass was used.

The already-enabled existing scheduled contact worker later ran normally: 49939932192 / job 153925020761 succeeded. An independent narrow Gmail search found the matching test message from the website sender, subject Test website-antwoordfunctie, received at 2026-12-17T00:18:15Z (16 December in the owner's timezone). This confirms actual arrival, not just provider acceptance. No private addresses or original enquiry text are recorded here.

Mail continues through the existing queued delivery workflow, so dispatch is not immediate and GitHub scheduling can be delayed. The admin distinguishes queued, processing, provider-accepted and held states. Ambiguous sends are not replayed automatically. Forwarding back from the existing support@ reply-to address was not independently tested.

## Public acceptance and validation

The actual canonical story /entry/entry-b888e1dc935cf1b9e72a620d87e41a00 and /things-to-do-in-cusco were checked in the real browser after Hosting succeeded. Both contain the dated, user-opened Inca Trail planning note with separate trail/citadel calendars and official sources; the operator is not promoted. Their original canonical URLs are retained. A known non-sensitive .github/reports URL returned the actual Page Not Found page, confirming internal-report Hosting exclusion.

The reviewed release passed the complete Node suites, 305 Python tests and 32 isolated Rules tests; the activation safeguards add two focused policy tests. Recomposition retains 819 editor controls. Temporary activation/scope workflows and the one-use test seed helper are retired after acceptance; the private labelled test thread remains under Handled enquiries as evidence. No production message or reply record is deleted by cleanup.
