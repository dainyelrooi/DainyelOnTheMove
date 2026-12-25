# Temporary Christmas atmosphere — 24 December 2026

The owner requested Christmas decoration from now, including Christmas confetti and a small Santa when opening every blog. This authorises this temporary appearance release. The candidate starts from production main `f558145d7dcc7293aaab1a4fdce8eb5cfaaadfd3` and includes no unrelated staging changes.

## Behaviour

- Ordinary public pages get a still string of festive lights along the header, a gold portrait outline and a Christmas footer greeting with an original small SVG Santa.
- Opening a real blog adds one short, decorative Santa greeting and falling snowflakes, stars, trees and presents. A CMS live refresh does not duplicate it. The CMS marker must be `data-entry-kind="blog"` on a canonical entry; the four original static stories use their existing `data-story` marker.
- The particles animate only transform and opacity, at most28 on desktop and16 on mobile. All movement finishes within4.3seconds, with DOM cleanup at4.6seconds. Pointer, keyboard, wheel or touch interaction clears the scene immediately. It never captures focus, pointer events or sound.
- Reduced motion, forced colours and data-saving preferences get still decoration only. Navigation, open dialogs, website panels, admin and private previews are excluded from the moving scene. Print excludes decorative elements.
- Active window is Christmas2026 only, through26December in Europe/Amsterdam; the exclusive end is `2026-12-26T23:00:00.000Z`. An already-open tab also removes its decorations at expiry or upon visibility/BFCache restoration. The feature does not return in2027.
- Shared footer composition updates both ordinary pages and the server shell used for existing and future published CMS entries. Redirects, administration and the embedded signup form remain separate.

## Scope and checks

- Only the new local JS/CSS, shared footer script, its generated copies and a focused offline CI check change. Existing819 editor fields remain819.
- No CMS stories, photographs, blog/mail schedules, campaigns, guides, Rules, Auth, billing, consent or backend timers are changed. No third-party animation library, CDN, tracking or music is added.
- Exact start/end boundaries, Amsterdam/Bogotá/Tokyo equivalent instants, invalid dates, future-year expiry, pending/withdrawn entries and blog versus Field Note/fact/tip recognition pass the new offline check.
- Seventy existing renderer, public-reader fallback and visitor UI checks pass. JavaScript syntax passes.
- Local browser verification used the existing public Cartagena blog, the original Bali blog and the separate Room to breathe Field Note. Desktop:28particles;390px mobile:16particles, real CSS transform animation, no horizontal overflow, decorative `aria-hidden` and `pointer-events:none`. The scene is absent after its short lifetime; opening the mobile menu clears it and search still opens. The original story celebrates; the Field Note keeps only the still seasonal decoration. Santa and the footer greeting were visually reviewed. The temporary viewport was reset.
- A local public-snapshot retention request failed at the bounded HTTP reader without installing an unverified copy. The preview instead rendered the66 previously verified public entries locally. Production delivery must still pass its normal independent public-copy retention workflow and live verification; no deployment result is claimed here.
- A pre-change footer backup is retained outside the public repository in the local task output. The OneDrive canonical source was not edited; this isolated production-based worktree and Git history are the source-change backup.

Deployment receipts and the live public-content comparison are retained in the local task output after release.
