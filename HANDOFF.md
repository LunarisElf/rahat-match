# Handoff: คู่รหัส Sci-Math WK (rahat-match v2)

Status on 2026-12-01: the frontend is done and tested, and the Firebase backend code is written and tested against fakes. **Not yet live.** The code isn't pushed to GitHub and nothing is deployed to Firebase.

## What it is
A website that matches พี่รหัส with น้องรหัส for โรงเรียนวังไกลกังวล ในพระบรมราชูปถัมภ์ (Sci-Math).
1. A student signs in with Google, then registers a nickname, role, message and song.
2. The admin locks registration and draws pairs.
3. Seniors send hints; each junior can guess up to 3 times.
4. The admin reveals the names.
5. The admin saves the year to history and starts the next year.

It replaces the old repo `LunarisElf/rahat-match`. The old version kept everything in one world-readable Firestore doc, so a junior could read the pairs using the exposed config.

## Stack
- React 19 + Vite. The `taste-skill` kit sits in `public/assets`. Don't use ui-ux-pro-max on this project: it conflicts with the kit.
- Firebase on the free **Spark** plan (no Cloud Functions). Project `rahut-match`.
- Hosting: GitHub Pages (`.github/workflows/pages.yml`) or Firebase Hosting (`npm run deploy:site`).
- Build modes:
  - `npm run dev` / `build` → **demo mode**, data in localStorage (`src/api.mock.js`).
  - `npm run dev:fb` / `build:fb` → **real Firebase** (`src/api.firebase.js`), reads `.env.firebase`.
  - `npm run build:fbtest` → Firebase code against in-memory fakes in `tests/fakefb/`, which mirror the rules.
  - `src/api.js` re-exports whichever backend the `@backend` alias points to.

## Security model (the point of the rewrite)
- **Sign-in:** Google only. No PINs. Firestore stores only the uid and the nickname, never emails.
- **Data:**
  - `state/main`: public
  - `users/{uid}`
  - `names/{nameKey}`: unique nicknames
  - `directory/seniors`: names juniors guess from
  - `matches/{seniorUid}`: the senior and admins only
  - `reveals/{juniorUid}`: what the junior sees; no senior name until reveal day
  - `history/{year}`: any signed-in user
  - `admins/{gmail}`
- **Admins:** Gmail addresses with an `admins/{lowercase-email}` doc, the first one made by hand in the Console. After that any admin adds or removes others from the admin page (card "แอดมิน"); nobody can remove themselves, so the list can't empty out. Rules require `email_verified`. Non-admins can only check their own email. Re-publish `firestore.rules` after pulling this change.
- **Optional school-only mode:** set `VITE_SCHOOL_DOMAIN` and edit `schoolAccount()` in `firestore.rules`.
- **App Check:** enforce it in the Console. `request.app` does not exist in Firestore rules.
- **Trap (`src/trap.js`):** decoy globals and localStorage keys rickroll anyone poking from the devtools console. Button clicks don't trigger it (it checks the call stack). Disabled in dev.

## To go live (owner's steps, in order)
**Old data:** the old event is finished; only the pairs (names) move over, into history. The old doc is closed the moment the new rules go live, so export first: see SETUP.md step 6.5 (`/export-old.html` → copy → admin → นำเข้าประวัติจากเว็บเก่า). Don't add the `FIREBASE_SERVICE_ACCOUNT` secret until the export is done, or `rules.yml` deploys the new rules on merge.

1. Push this code to `LunarisElf/rahat-match` on main, or on a branch with a PR. The assistant's repo access was denied, so the push needs the owner to approve access or do it manually.
2. Firebase Console → Authentication → Sign-in method: turn **Google** on and Email/Password off. Under Authorized domains, add `lunariself.github.io`.
3. Copy the six `VITE_FB_*` values (Project settings → Web app) into the repo's Actions **Variables**. Optional extras: `VITE_RECAPTCHA_SITE_KEY`, `VITE_SCHOOL_DOMAIN`.
4. Rules deploy, either:
   - add the repo secret `FIREBASE_SERVICE_ACCOUNT` (a service-account JSON with the Firebase Rules Admin and Cloud Datastore Index Admin roles), so `.github/workflows/rules.yml` deploys them; or
   - run `npm run deploy:rules` locally after `npx firebase-tools@14 login`.
5. Create `admins/{your gmail}` in Firestore. Sign in on `#admin` once; that creates `state/main` and `directory/seniors`.
6. Delete the old `rahut-match/data` doc and the old Email/Password users.

Do the push (1) and the rules deploy (4) on the same day: the new rules lock the old site out.

## Testing
Start the two preview servers first:
```
npx vite preview --port 4173
npx vite preview --mode fbtest --outDir dist-fbtest --port 4174
```
- `node tests/flows.mjs` → demo-mode UI. 49 checks, all passing.
- `node --test tests/oldimport.test.mjs` → the old-data converter (uses the old document's real shape).
- `node tests/firebase-flows.mjs` → full year in Firebase mode against the rules mirror. All passing.
- `npm run test:rules` → the real rules on the emulator. **Never run here**: the emulator download was blocked. Needs Java, so run it on a PC before going live.
- If you change `firestore.rules`, change `tests/fakefb/firestore.js` to match.

## File map
| File | Purpose |
|---|---|
| `src/App.jsx` | Home, Google sign-in, Register, Me (envelope, hints, guesses), Admin login, routing (hash) |
| `src/admin.jsx` | Dashboard: stepper, next-action card (lock → match → reveal → archive → new year), pairs and people tabs |
| `src/oldImport.js` + `public/export-old.html` | Old-site migration: converts the old document to names-only pairs; the page reads the old doc (before the new rules) |
| `src/history.jsx` | Navy hero with search and lineage chain; timeline of years |
| `src/motion.jsx` | Split text, marquee, sticky steps, word highlight, ripple and press-spring click motion, tilt |
| `src/lines.jsx` | Moving white line art (hero, band, admin) |
| `src/fun.jsx` | Confetti, envelope, hint list, guess box, shuffle board |
| `src/interact.jsx` | Cursor, WaveText |
| `src/trap.js` | Console rickroll trap |
| `firestore.rules` | All access rules (comments in Thai) |
| `SETUP.md` / `SECURITY.md` | Owner setup steps / security explanation (Thai) |

## Design decisions the owner made
- **Look:** navy + soft yellow, with white line art that moves. Fonts are bundled (Mitr, Anuphan, IBM Plex Mono). No math decoration ("looks slop"). The school emblem is the logo.
- **Hero:** a solid title line with a see-through stroked copy under it, then `Sci-Math WK {year}`. The status is a plain text line, not a pill.
- **Motion:** squash-and-spring when anything is clicked. No blue focus frame on click; the keyboard focus ring stays.
- **History:** timeline for the years, vertical chain for the lineage, navy hero over a white list.
- **Auth:** Google sign-in; only listed Gmails get admin.

## Known gaps
- Lineage links people by nickname, so the same nickname in two different years joins their lines. Storing uids in `history` would fix it.
- Deleting a student doesn't delete their Google Auth account (Spark plan). They can re-register with the same account, so it doesn't block anything.
- The demo artifact (claude.ai, slug `3e454c13-c385-449c-b299-42d9014e055d`) runs the **demo** build only.

## History keeps messages and songs
Archiving a year now saves each person's message and song into `history/{year}.pairs[].notes` (keyed by nickname). The history page shows them under "ข้อความและเพลง". Years imported from the old site are names only. Anyone signed in can read history, so these messages are visible to every registered person.

## Supervisor
`tampapaya2@gmail.com` is the supervisor, set in `firestore.rules` (`supervisor()`) and `src/supervisor.js`; keep the two the same. The supervisor is always an admin, even without an `admins/` doc, and no admin can remove them: the rules refuse the delete. Only editing those two files and re-publishing the rules changes it.
