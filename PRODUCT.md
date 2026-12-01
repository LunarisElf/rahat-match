# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Seniors (พี่รหัส) and juniors (น้องรหัส) of the ม.ปลาย Sci-Math program at โรงเรียนวังไกลกังวล ในพระบรมราชูปถัมภ์, mostly on their own phones. Admins are student or teacher organisers who run the yearly cycle.

## Product Purpose

Matches each junior with a senior for a school year's code-buddy event:

1. A student signs in with Google and registers a nickname, role, message and song.
2. An admin locks registration and draws pairs.
3. Seniors send hints; each junior can guess up to 3 times.
4. An admin reveals the names.
5. An admin saves the year to history and opens the next one.

Success: pairs stay secret until reveal day.

## Positioning

Secrecy is enforced by the server. Firestore rules and split data mean no document a junior can read holds their senior's name or ID before reveal, even if they copy the public Firebase config and script queries. This is the threat that actually happened to the old site.

## Operating Context

- Annual event; one year open at a time (2570 as of 2026-12-01).
- Past years are kept as history, shown as family trees per สาย across years.
- Admins are managed from the admin page. A supervisor account is fixed in `firestore.rules` and `src/supervisor.js`, which must match.
- Admin hide mode masks names, matches, messages, guesses and admin emails on screen.
- Live site: https://lunariself.github.io/rahat-match/
- Source: https://github.com/LunarisElf/rahat-match (not checked out in this folder; `HANDOFF.md` is here).

## Capabilities and Constraints

- Firebase Spark (free) plan and GitHub Pages.
- Google sign-in only, no PINs. Firestore stores uid and nickname, not emails (admin document IDs excepted).
- Sign-up is open to any Google account. School-only restriction is available but not turned on.
- `firestore.rules` changes must be published by hand in the Firebase Console, and `tests/fakefb/firestore.js` must be changed to match.
- The console rickroll trap and hide mode are not security measures.
- Undecided: whole-school scale (about 1,182 people). Current live listeners would exceed the free daily read limit. `HANDOFF.md` holds the proposed fix.

## Brand Commitments

- Name: คู่รหัส Sci-Math WK {year}.
- Thai-language UI.
- School emblem as logo.
- Owner's standing choices: navy and soft yellow, moving white line art, bundled Thai fonts, no math decoration. Others are listed in `HANDOFF.md` under "Design decisions the owner made".

## Evidence on Hand

- Imported 2569 history: 33 seniors and 35 juniors, names only. Some names include student numbers.
- School emblem: `public/school-96.png`, `public/school-192.png` in the source repo.
- No testimonials, usage metrics or press. Do not invent any.

## Product Principles

1. Secrecy until reveal comes first when goals conflict.
2. Anything sent to a student's device is readable by that student; protect data on the server, not in the UI.
3. Design for a student on a phone.

## Accessibility & Inclusion

Thai only. Target WCAG 2.2 AA as good practice, including readable contrast, a visible keyboard focus ring and reduced-motion support. The current site has not been audited against it.
