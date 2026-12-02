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
- Impeccable critique of `src/App.jsx` (2026-12-02, 28/40; the report is local in `.impeccable/critique/`, not in git). Fixed since: F1 error colour (`--error` is now on `:root`; the kit only set it under `.form`), F2 shorter pinned steps, F4/F6 one-tap hero button and no second Google card while logged out, F7 per-junior hints, F8/F9 guess prompt, empty state and the "เดาแล้ว" line, F10 song link editable until the draw.
- After the `firestore.rules` change for F10, **re-publish the rules by hand** (HANDOFF.md). Until then saving a song link fails with "บันทึกไม่สำเร็จ"; the message still saves.
- Nickname stays uneditable on purpose: it is the unique-name key and, for seniors, an entry in `directory/seniors` (admin-only writes). A typo means the admin deletes the person and they register again; the Me page says so.
- Still open (P3): F3 active step shifts 6px, F5 hint draft not kept, F11 second delete commits the first, F12 ลบ button 33px wide, F13 vague "ความลับ" nav label and admin link for every student, F14 two disabled styles, F15 no skip link past the pinned steps, F16 senior page has no note that juniors know seniors see guesses, F17 1.5:1 scroll-scrub text, F18 long admin pair list on phones, F19 history search affordance.
