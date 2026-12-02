# rahat-match (คู่รหัส Sci-Math WK)

Read `HANDOFF.md` first (stack, file map, tests, owner's design decisions). `PRODUCT.md` holds users, brand and principles.

## Conventions
- Two backends with the same exports: `src/api.mock.js` (demo, localStorage) and `src/api.firebase.js`. Change both.
- If you change `firestore.rules`, mirror it in `tests/fakefb/firestore.js`.
- User-facing errors: throw Thai messages via `fail()` (sets `e.ui`). `errText()` hides any error without `e.ui`.
- Kit runtime (`public/assets/system.js`) binds DOM listeners once at load and bails if elements are missing; `main.jsx` loads it only after `flushSync(render)`.
- `motion.css` loads after `App.css`: App.css overrides of motion rules need higher specificity (e.g. `.marquee.marquee--band`).
- The owner calls the home hint marquee strip "the masquerade".

## Design notes
- Light mode: keep the page background white (`--p-bg`); warm only card surfaces. Exception, owner-approved: the home page ramps "day into night" (white → pale blue → the navy closing band, `--ramp-0/1/2` in `App.css`), each step blended over the section's empty top padding so sections never meet at a hard edge.
- Thin yellow rgba tints on navy look grey; on dark use a navy-2 fill + yellow outline.
- Dark mode ("night navy", owner-approved): `html[data-theme="dark"]` palette in `index.html` (page #070f26, cards #0f1c41, yellow is the button colour). Follows the device until the visitor uses the toggle (`src/theme.js`, key `rm-theme`; choosing the device's own mode clears the key). The head script in `index.html` sets the theme before first paint.
- Navy roles: navy text or lines on the page use `--navy-ink`, small navy fills on the page use `--navy-fill` (both equal `--navy` in light). Text on yellow stays `var(--navy)`; bands (hero, page heads, closer) stay `var(--navy)` in both modes.
- Dark-only fixes for things drawn for a white page live in `src/dark.css` (imported last in `App.jsx`). The masquerade stays yellow in both modes; envelopes on the page turn paper-coloured in dark. No half-height marker bars on dark: the statement's key phrase is yellow words only (the owner saw the bar's edge cut the letters).
- Home's one big moment (owner-approved): on wide screens the hero letter flies down and opens into the stage's first picture (`LetterFlight` in `src/flight.jsx`, portalled to `<body>`, hides both real envelopes with `html.flight-on`). Logged-out visitors get it whether registration is open or closed (the hero shows the letter in both); phones and signed-in visitors get CSS scroll timelines in `flight.css` (each envelope opens in place). Rotator, the closer's Scramble and the scroll progress bar were removed so nothing competes.
- Scroll-timeline gotcha: `overflow: hidden` makes an ancestor a scroll container and freezes `view()` timelines; use `overflow: clip` (hero, closer, sticky pin, stage frame, minis). The pin also stretches the stage's view timeline (its cover range spans the pinned distance), so the desktop stage's ranges are short and early; the unpinned phone minis use later ranges.

## Decisions (don't re-propose)
- No admin contact link on "ติดต่อแอดมิน" lines: the junior class leader relays to seniors.
- Reveal day: seniors may add an optional contact (IG/Line) that the server hides until reveal (needs `firestore.rules` + fakefb mirror). Not built yet.

## Git
- Before pushing to an existing PR branch, check `gh pr view N --json state`. If merged, branch from `origin/main` and open a new PR.

## Open work
- Impeccable critiques of `src/App.jsx` (reports are local in `.impeccable/critique/`, not in git): 28/40, 29/40, then 29/40 (third run, 27 findings, all fixed in one pass: closed-round home buttons all sign in (`begin` keeps unregistered accounts home when closed), guess search ranks prefix matches and says "และอีก N คน", phone menu keeps keyboard focus, reveal day is `RevealMoment` in `src/reveal.jsx` (seal cracks, name resolves by grapheme, verdict stamp; seniors get no add-hint form after reveal and both backends refuse hints then), waiting page says how you'll know, nickname/song/hint-limit helper text, undo names the hint, register cancel confirms, live partner preview beside the register form on wide screens, send one hint to every junior, a dot on junior tabs for fresh guesses, seniors see what their juniors read, spent guesses as numbered rows, history head like `Page`, no admin link in the student nav). Earlier rounds: all P1/P2 fixed. Second round: reveal-day lead says how the guessing went instead of the name, picked guess is an outline + check (only the confirm is solid), every register button signs in in one tap (`begin` in `App`), sealed letter in the logged-out desktop hero, permanence warned before submit, partial-name history search, junior tabs beside their cards with arrow keys, optional admin-set reveal date (`state.revealAt`, no rules change: admins already write `state/main`).
- Kit runtime gotcha: `system.js` hides every `aria-controls` panel except the selected tab's. React tabs here share one rendered panel, so they use `aria-labelledby` on the panel and no `aria-controls`.
- After the `firestore.rules` change for the song link, **re-publish the rules by hand** (HANDOFF.md). Until then saving a song link fails with "บันทึกไม่สำเร็จ"; the message still saves.
- Nickname and role stay uneditable on purpose: the nickname is the unique-name key and, for seniors, an entry in `directory/seniors` (admin-only writes). A mistake means the admin deletes the person and they register again; the register form and the Me page say so.
- Design pass (owner-approved): task pages use `Page` in `App.jsx` (navy head with line art, white h1, yellow `.name-badge`, work on white below); the waiting page is a ticket with the edit form behind `.edit-box`; the no-junior page is neutral; the junior's guesses live on the senior's junior card; in-place buttons take `.btn--stay` (no chevron); phone sign-out is a text button; the home statement is static with a `<mark>`; phone home shows the small sealed letter and each step's picture; admin stats are one strip and the reveal date sits in the next-step card; the home "สามขั้น" steps are one navy stage where the hero's sealed letter is written, sealed (???) and gets hints (`HowScene`, `renderStage` on `StickySteps`).
- Kit gotcha: `main > section` gets 120px padding and full-screen height from `system.css`, and `.wrap` is a column flexbox that stretches children. New sections need `html main#main[data-view] > section.x` to override, and inline-sized children need `align-self: flex-start`.
- Still open (P3, from the second critique): six small lines in the guess card, pairs shown twice after a draw, history labels a person two ways, aria-label on a span (`admin.jsx` hint dots), card tilt on home, hint draft not kept across reloads.
