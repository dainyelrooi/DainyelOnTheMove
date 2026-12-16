# Contact alerts, private replies and 2027 trail planning

The owner reports a private contact enquiry with no owner alert and requests that future alerts work, that verified trail information be added and that replies can be authored in the admin. No response to the operator or newsletter is authorised/sent by this task.

## Live alert repair

The message is in Contact & collaborate, not the separate personal/community Q&A queue. The existing contact-delivery workflow was skipped because CONTACT_DELIVERY_ENABLED was absent. The owner-requested activation has been applied and read back as true. Existing production worker run 49459609317/contact job 152253117122 completed successfully. A fresh owner UI read shows Email accepted by provider on the actual enquiry. A narrow Gmail search independently confirms receipt of its owner alert. No visitor address, original private message or recipient details are recorded here. Existing QUESTION_NOTIFICATIONS_ENABLED and marketing campaigns remain untouched. This does not add alerts to the independent Cloudflare Q&A inbox.

## Review candidate

- Direct replies use an owner/TOTP-only immutable private outbox in the existing named Firestore database. A request's recipient must match its original, consented enquiry in the same namespace. Visitors cannot read or create replies. The server rechecks that binding immediately before claiming. Only queued requests are eligible; CAS claims precede provider calls; uncertain results stop in processing/held. A provider acceptance is labelled honestly. Terminal records can be erased privately; pending requests cannot be edited or silently replayed. Parent deletion directs the owner to remove reply records first. Existing message status/moderation is unchanged.
- The existing contact workflow handles replies only with the additional CONTACT_REPLIES_ENABLED flag on main. It remains absent/off during review. No paid runtime, credential, provider scope, subscriber import, timer, Rules/Auth release or actual visitor reply is introduced by the candidate. Replies use the existing verified postcards@ website sender; replies back go to the existing support@ address. Forwarding of support@ still needs independent end-to-end verification.
- The minimal transactional provider preflight checks the free account and verified sender without making contact mail depend on a marketing segment. The current live worker is unchanged pending release.
- Current queries use existing automatic single-field indexes (status or messageId); no composite index change is necessary. The source Rules addition is a prototype for review; it must be applied as an additive extension to the exact active named-database policy, retaining the separately approved staging prepared-guide overlay. Never deploy the complete source Rules file over that active policy.
- The existing Cusco guide retains /things-to-do-in-cusco. A closed, accessible dated note uses the same data in that guide and the original public story entry-b888e1dc935cf1b9e72a620d87e41a00. Different trail/citadel release calendars, Peru time, February closure, rolling booking and the protected-area charge are sourced to Cultura Cusco and MINCETUR. The operator is not promoted. S/163 is not asserted as a trail/package price; the confirmed protected-area surcharge and final route-dependent checkout are explained. No original story text, date, URL, content fingerprint, revisions, photographs, publication or campaign records are rewritten. This factual planning correction does not warrant a newsletter.

Official sources are linked directly in assets/inca-planning-data.js. Original public story and current guide collection were read. Hub, Atlas references, canonical route, reciprocal links, sitemap ownership and search collection remain in their normal authoring path. Existing 819 editor controls remain unchanged.

## Recovery and validation

The isolated working copy is outside OneDrive, based on remote main d65744519d662d087bf1231e3095479fa7072a14. Before-source archive inbox-inca-before.zip is outside the repository. The removed OneDrive source and loose photograph folders were not recreated.

Local checks: 281 Python tests passed, including six delivery safety cases; focused Node rendering/model tests passed. CI performs the real emulator security checks, including visitor/no-TOTP rejection, recipient isolation, bounded reads and immutable requests. Staging UI and actual visitor-reply delivery are not yet claimed. Production frontend, new Rules and reply sending await this release's explicit owner approval.
