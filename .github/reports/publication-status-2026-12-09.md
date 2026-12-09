# Publication-status verification recovery —9December2026

The owner requests checking the39items labelled Awaiting public check, publishing only genuinely missing approved work, and removing already-public exact versions from the active list. This is classification cleanup, not deletion of saved writing. Preserve drafts, IDs, URLs, dates, photographs, history, future schedules and campaign relationships. No email or provider operation.

## Confirmed cause

The verifier still looks for fact cards in `/stories`, although the owner-approved5December release moved standalone facts to `/did-you-know`. Those facts can never pass. Each run also spends its twenty-check budget from the same start, so persistent early failures starve later entries and page sections. Production run48237449060 independently records16verified entries and39pending; it reports workflow success because pending content is a conservative classification, not a processor failure.

Read-only checks of the current production generation on9December independently found55public entries. Every actual article has its expected rendered content hash, card in its correct public hub and required photograph references. All29facts are correctly absent from Stories. This local article audit does not claim a new binary-photo download; the existing server verifier retains its full public-copy/media validation. No missing publication was found or duplicated.

## Correction

- Verify facts against Did you know?, tips against Travel tips, and stories/Field Notes against Stories. Load only the required hub, so an unrelated hub failure cannot block a fact.
- Continue the same bounded twenty-attempt scan after its last attempted item. Carry only current exact hashes; a skipped or failing item never becomes evidence. A generation change or invalid position restarts safely. Removed publications drop from the receipt and private/newer revisions remain active.
- Reuse the existing private, version-checked publicReading receipt and existing timer. No new credential, rule, service, subscription or permission. The only added receipt field is an opaque integer scan position.
- A staging push of verification changes runs existing verify-only mode and refreshes its isolated public copy. These paths do not process website schedules, Brevo jobs or subscriber delivery. Production's normal existing clock picks up the repair after release.

## Validation

271isolated Python checks and18focused Node checks pass. New cases cover fact-only discovery cards, absent/wrong cards, persistent first-batch failures, later page sections, recovery and invalid/reset scan positions. Existing tests preserve exact text/photo/revision matching, withdrawal, media validation, namespace separation, receipt CAS and uncertain-write behavior.

Recovery uses the existing main commit06d27947a56d19adee0d07ff177389d3d652d0da and before-verification.zip outside OneDrive. No loose picture copies added to OneDrive. Actual staging and any later authorised production receipts remain in the external verification record. No production release is claimed by this document.
