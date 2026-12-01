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
- Keep the page background white (`--p-bg`); warm only card surfaces.
- Thin yellow rgba tints on navy look grey; on dark use a navy-2 fill + yellow outline.

## Decisions (don't re-propose)
- No admin contact link on "ติดต่อแอดมิน" lines: the junior class leader relays to seniors.
- Reveal day: seniors may add an optional contact (IG/Line) that the server hides until reveal (needs `firestore.rules` + fakefb mirror). Not built yet.

## Git
- Before pushing to an existing PR branch, check `gh pr view N --json state`. If merged, branch from `origin/main` and open a new PR.

## Open work
- Latest critique scored 27/40 (report is local-only, not in git). Fix list: invisible "ออกจากระบบ" on the signed-in home card (`App.css:162` `.hero-app .btn--secondary` leaks into the white card), role defaults to พี่รหัส on Register, one-tap hint delete without undo, guess chips `role="listitem"` on buttons (`fun.jsx:117`), admin draw off-screen on phones, senior hint card overloaded.
