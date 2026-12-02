# Handoff: คู่รหัส Sci-Math WK (rahat-match v2)

Status on 2026-12-01 (evening): **live** at https://lunariself.github.io/rahat-match/ on Firebase project `rahut-match` (Spark plan, free). Everything below is merged into `main` (PRs #2–#7) and the last Pages deploy succeeded.

## What it is
A site that matches พี่รหัส with น้องรหัส for โรงเรียนวังไกลกังวล ในพระบรมราชูปถัมภ์ (Sci-Math).
1. A student signs in with Google, then registers a nickname, role, message and song.
2. The admin locks registration and draws pairs.
3. Seniors send hints; each junior can guess up to 3 times.
4. The admin reveals the names.
5. The admin saves the year to history and starts the next year.

## Where things stand right now
- **Open year: 2570.** The old site's 2569 pairs (33 seniors, 35 juniors, names only) were imported into `history/2569`, which moved the open year on.
- **Registration is currently closed** (`state/main.locked = true`). Someone pressed "ปิดรับลงทะเบียน". To open it: `#admin` → **เปิดรับลงทะเบียน**. While closed, the home page says so instead of showing a dead button.
- **Rules:** published by hand in the Firebase Console. The `rules.yml` workflow fails on every merge with "Failed to authenticate" because there is no `FIREBASE_SERVICE_ACCOUNT` secret. That is harmless. Either add the secret or delete `.github/workflows/rules.yml`.
- **After any change to `firestore.rules`, re-publish it by hand:** copy https://raw.githubusercontent.com/LunarisElf/rahat-match/main/firestore.rules into Firestore (not Realtime Database) → Rules → Publish. Check whether the live rules match `main` before relying on the admin-management or supervisor features.
- The old `rahut-match/data` document is still in Firestore (locked by the new rules, readable in the Console). Delete it once history looks right.

## Not done yet: whole-school scale (~1,182 people)
Writes are fine (~5,000 for registration). **Reads are not:** every open tab listens live to `state/main` (counts) and `directory/seniors`, and each registration changes both. With ~300 tabs open while 1,182 register, that is ~350,000 reads, seven times the 50,000/day free limit, and Firestore then refuses requests until midnight Pacific (15:00 Thai time). Every registration also updates the same `state/main` document (about 1 write/second sustained), so a class registering in the same minute will see retries or failures.
Planned fix (needs a rules change and re-publish):
1. Read `state/main` once per page load instead of live (admin stays live).
2. Load `directory/seniors` only for juniors, once, when they guess.
3. Drop the counter from the registration transaction and compute counts from the users list.

## Stack
- React 19 + Vite. The `taste-skill` kit sits in `public/assets`. Don't use ui-ux-pro-max here: it conflicts with the kit.
- Hosting: GitHub Pages via `.github/workflows/pages.yml` (separate build and deploy jobs; the single-job version failed with "No artifacts named github-pages").
- GitHub Actions **Variables**: the six `VITE_FB_*` values (public web config). Optional: `VITE_RECAPTCHA_SITE_KEY`, `VITE_SCHOOL_DOMAIN`.
- Build modes:
  - `npm run dev` / `build` → demo mode, data in localStorage (`src/api.mock.js`).
  - `npm run dev:fb` / `build:fb` → real Firebase (`src/api.firebase.js`), reads `.env.firebase`. A build with no config shows "ยังไม่ได้ตั้งค่า Firebase" instead of a blank page.
  - `npm run build:fbtest` → Firebase code against in-memory fakes in `tests/fakefb/`, which mirror the rules.

## Security model
- **Sign-in:** Google only, no PINs. Firestore stores uid and nickname, never emails (except admin doc IDs).
- **Data:** `state/main` public · `users/{uid}` · `names/{nameKey}` unique nicknames · `directory/seniors` names juniors guess from · `matches/{seniorUid}` the senior and admins only · `reveals/{juniorUid}` no senior name until reveal day · `history/{year}` any signed-in user · `admins/{gmail}`.
- **Admins:** `admins/{lowercase-email}` docs. Any admin adds or removes others from the admin page (card "แอดมิน"). Nobody can remove themselves. Rules require `email_verified`.
- **Supervisor:** `tampapaya2@gmail.com`, set in `firestore.rules` (`supervisor()`) and `src/supervisor.js` (keep both the same). Always admin even without a doc; the rules refuse to delete it. Only editing those files and re-publishing changes it.
- **Hide mode (admin):** on every visit, names, matches, messages, guesses and admin emails show as fixed-width black-grey cartoon blocks with no real text in the page. One global switch, plus an eye button per row.
- **Sign-up is open to any Google account.** For school-only, set `VITE_SCHOOL_DOMAIN` and edit `schoolAccount()` in the rules.
- **App Check:** not enabled. Optional; enforce it in the Console if wanted.
- **History messages** (saved when a year is archived) are visible to every signed-in student.
- **Trap (`src/trap.js`):** console rickroll for people poking in devtools.

## Features added this session
- Old-site migration: `public/export-old.html` + admin "นำเข้าประวัติจากเว็บเก่า" (names only; a year can't be imported twice).
- Admin card to add/remove admins by Gmail; the supervisor; hide mode.
- History: one top-down **family tree** per สาย (root senior → juniors → their juniors in later years), search keeps the matching line, messages and songs listed per tree. History is read only when the history page opens.
- Switch account: confirm dialog naming the account, then Google's account picker; a high-contrast button, also on the closed-registration page.
- Design-review pass: cleaner hero headline, readable steps and hints, footer on every page, centred short pages, admin polish, disabled buttons look disabled, title follows the year.

## Testing
Start the preview servers first:
```
npm run build && npm run build:fbtest
npx vite preview --port 4173
npx vite preview --mode fbtest --outDir dist-fbtest --port 4174
```
- `node tests/flows.mjs` → demo UI, 151 checks (including light / dark, the home letter flight, the reveal moment, the third critique's fixes on seeded data, and the beach world: switch, admin stays default, scenery only in beach, pair sign from the junior). (menu race fixed 2026-12-02: main.jsx loads system.js after flushSync render).
- Both suites also run in the beach world and on a dark device: `WORLD=beach node tests/flows.mjs` (141, the default-world-only beach block is skipped), `WORLD=beach SCHEME=dark ...`, and the same variables for `tests/firebase-flows.mjs`.
- `node tests/firebase-flows.mjs` → a full year in Firebase mode against the rules mirror. All passing.
- `node --test tests/oldimport.test.mjs` → old-data converter.
- `npm run test:rules` → the real rules on the emulator. **Never run** (needs Java). Run it on a PC.
- If you change `firestore.rules`, change `tests/fakefb/firestore.js` to match.

## File map
| File | Purpose |
|---|---|
| `src/App.jsx` | Home, Google sign-in, switch account, Register, Me (envelope, hints, guesses), footer, routing (hash) |
| `src/admin.jsx` | Dashboard: stepper, next-action card, pairs/people tabs, admins card, old-data import, shared `Confirm` dialog (portal) |
| `src/hide.jsx` / `hide.css` | Admin hide mode: provider, `Mask`, per-row `Peek`, global switch |
| `src/history.jsx` / `history.css` | Navy hero with search and lineage chain; family trees |
| `src/supervisor.js` | Supervisor email (must match `firestore.rules`) |
| `src/oldImport.js` + `public/export-old.html` | Old-site migration |
| `src/motion.jsx`, `lines.jsx`, `fun.jsx`, `interact.jsx` | Motion, moving line art, envelope/confetti/hints/shuffle, cursor/WaveText |
| `src/theme.js` / `src/dark.css` | Light / dark: follows the device until the visitor uses the top-bar toggle (`rm-theme` in localStorage); dark palette in `index.html`, dark-only fixes in `dark.css` |
| `src/flight.jsx` / `flight.css` | Home: the hero letter flies down and opens into the steps stage (wide screens); scroll-timeline fallbacks elsewhere |
| `src/reveal.jsx` / `reveal.css` | Reveal day's moment: the seal cracks, the letter rises, the senior's name resolves, a stamp says how the guessing went |
| `src/world.js` / `src/beach.jsx` / `src/beach.css` | The beach world ("ทะเล"): a second, switchable look for student pages (`rm-world` in localStorage, `html.beach`; admin never gets it). `beach.jsx` holds the cartoon sign set, the shore, each section's scene, the water ripples and the pair sign; `beach.css` holds its tokens and every beach style, imported last |
| `src/trap.js` | Console rickroll trap |
| `firestore.rules` | All access rules (comments in Thai) |
| `SETUP.md` / `SECURITY.md` | Owner setup steps / security explanation (Thai) |

## Design decisions the owner made
- Navy + soft yellow, moving white line art, school emblem as logo, one bundled Thai font (Mitr for headings, text and numbers, since 2026-12-02: three faces read as overwhelming). No math decoration.
- Hero: one solid title line, then `Sci-Math WK {year}`; status as plain text, not a pill.
- Squash-and-spring click motion; no blue focus frame on click (keyboard ring stays).
- History as family trees; hide mode black-grey and cartoony (owner's choice over the reviewer's flatter suggestion).
- Google sign-in; Firebase over Supabase (Supabase's free plan pauses after a week idle, bad for a once-a-year event).
- Beach world (2026-12-02): a switchable second world for the school by the sea, day and night, all student pages, admin stays default. Cartoon characters with faces and thick ink outlines; the beach seen from above; the landing page's middle is the sea deepening as you scroll; more shades and beach things; water ripples. The pair sign on a junior's card is derived from the junior's id only (never the senior: juniors can read every senior's name). The default world stays the default; the switch is labelled and marked new until tried.

## Known gaps
- Whole-school read load (above).
- Lineage links people by nickname. The imported 2569 names include student numbers ("น๊อต 13"), so they mostly won't join later years.
- Deleting a student doesn't delete their Google Auth account (Spark plan). Harmless.
- Decorative lines in the closing section stop short of the edge (cosmetic, left alone).
