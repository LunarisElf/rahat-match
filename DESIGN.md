---
name: คู่รหัส Sci-Math WK
description: A Thai school code-buddy site in two switchable worlds, the school's navy and soft yellow, and a cartoon beach ("ทะเล"), each with day and night.
colors:
  navy: "#0b1f4b"
  navy-2: "#14295c"
  navy-3: "#1f3a7a"
  soft-yellow: "#f9dd8f"
  yellow-cream: "#fff4c7"
  page-white: "#ffffff"
  warm-card: "#f6f2e7"
  ink: "#0e1a3a"
  muted: "#5b6480"
  inv-muted: "#a9b4d0"
  paper: "#fbf7ee"
  paper-2: "#f3eddf"
  paper-3: "#e9e3d3"
  ramp-1: "#f3f6fc"
  ramp-2: "#e6edf8"
  night-page: "#070f26"
  night-card: "#0f1c41"
  night-ink: "#eef1f8"
  beach-sand: "#f5ecd7"
  beach-plate: "#fffaf0"
  beach-muted: "#46557f"
  beach-cobalt: "#1d3fd6"
  beach-cobalt-2: "#1532a8"
  beach-coral: "#ff5468"
  beach-sun: "#ffcf2e"
  beach-sand-fill: "#f3c97a"
  beach-cheek: "#ff9aa6"
  beach-wet: "#eadab4"
  beach-shallow: "#4b8bff"
  beach-leaf: "#3fbf6f"
  beach-wood: "#b2733f"
  beach-jelly: "#ff9ad5"
  beach-night-plate: "#132a63"
  beach-night-muted: "#b9c4e4"
  beach-night-cobalt: "#4a6cff"
  beach-night-coral: "#ff6b7d"
  beach-night-sun: "#ffd23f"
  beach-night-outline: "#030a1f"
  water-0: "#6fd6e8"
  water-1: "#59b8f2"
  water-2: "#4b8bff"
  water-3: "#3a64e8"
  water-night-0: "#1d5a8f"
  water-night-1: "#1e4b9c"
  water-night-2: "#1c3d93"
  water-night-3: "#172f80"
  abyss-night: "#081638"
typography:
  display:
    fontFamily: "Mitr, system-ui, sans-serif"
    fontSize: "clamp(38px, 3.24vw + 25.4px, 72px)"
    fontWeight: 500
    lineHeight: 1.04
    letterSpacing: "-0.01em"
  display-hero:
    fontFamily: "Mitr, system-ui, sans-serif"
    fontSize: "clamp(34px, 4.4vw + 4px, 68px)"
    fontWeight: 500
    lineHeight: 1.22
    letterSpacing: "-0.01em"
  display-closer:
    fontFamily: "Mitr, system-ui, sans-serif"
    fontSize: "clamp(40px, 6vw + 8px, 112px)"
    fontWeight: 500
    lineHeight: 1.02
    letterSpacing: "-0.015em"
  headline-page:
    fontFamily: "Mitr, system-ui, sans-serif"
    fontSize: "clamp(34px, 3vw + 18px, 60px)"
    fontWeight: 500
    lineHeight: 1.14
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Mitr, system-ui, sans-serif"
    fontSize: "clamp(30px, 1.72vw + 23.3px, 48px)"
    fontWeight: 500
    lineHeight: 1.1
    letterSpacing: "-0.01em"
  title-lg:
    fontFamily: "Mitr, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Anuphan, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  lead:
    fontFamily: "Anuphan, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.5
  body:
    fontFamily: "Anuphan, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.55
  small:
    fontFamily: "Anuphan, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Anuphan, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0.01em"
  mono:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.9
rounded:
  sm: "10px"
  md: "16px"
  lg: "24px"
  pill: "999px"
  sticker-sm: "16px"
  sticker: "22px"
  sticker-card: "26px"
spacing:
  s-1: "4px"
  s-2: "8px"
  s-3: "12px"
  s-4: "16px"
  s-5: "24px"
  s-6: "32px"
  s-7: "48px"
  s-8: "64px"
  s-9: "96px"
  s-10: "128px"
components:
  button-primary:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.page-white}"
    typography: "{typography.body}"
    rounded: "{rounded.pill}"
    height: "44px"
    padding: "0 24px"
  button-primary-night:
    backgroundColor: "{colors.soft-yellow}"
    textColor: "{colors.navy}"
    rounded: "{rounded.pill}"
    height: "44px"
    padding: "0 24px"
  button-primary-on-band:
    backgroundColor: "{colors.soft-yellow}"
    textColor: "{colors.navy}"
    rounded: "{rounded.pill}"
    height: "44px"
    padding: "0 24px"
  card:
    backgroundColor: "{colors.warm-card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "32px"
  card-night:
    backgroundColor: "{colors.night-card}"
    textColor: "{colors.night-ink}"
    rounded: "{rounded.lg}"
    padding: "32px"
  page-head:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.page-white}"
    typography: "{typography.headline-page}"
  name-badge:
    backgroundColor: "{colors.soft-yellow}"
    textColor: "{colors.navy}"
    rounded: "{rounded.pill}"
    padding: "6px 14px"
  masquerade-band:
    backgroundColor: "{colors.soft-yellow}"
    textColor: "{colors.navy}"
    padding: "48px 0"
  reveal-card:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.page-white}"
    rounded: "{rounded.lg}"
    padding: "48px"
  beach-button-primary:
    backgroundColor: "{colors.beach-cobalt}"
    textColor: "{colors.page-white}"
    rounded: "{rounded.pill}"
    height: "44px"
    padding: "0 24px"
  beach-button-primary-night:
    backgroundColor: "{colors.beach-night-sun}"
    textColor: "{colors.navy}"
    rounded: "{rounded.pill}"
    height: "44px"
    padding: "0 24px"
  beach-button-secondary:
    backgroundColor: "{colors.beach-plate}"
    textColor: "{colors.navy}"
    rounded: "{rounded.pill}"
    height: "44px"
    padding: "0 24px"
  beach-plate:
    backgroundColor: "{colors.beach-plate}"
    textColor: "{colors.navy}"
    rounded: "{rounded.sticker}"
    padding: "32px"
  beach-plate-night:
    backgroundColor: "{colors.beach-night-plate}"
    textColor: "{colors.beach-sand}"
    rounded: "{rounded.sticker}"
    padding: "32px"
  beach-partner-card:
    backgroundColor: "{colors.beach-cobalt}"
    textColor: "{colors.page-white}"
    rounded: "{rounded.sticker-card}"
    padding: "48px"
  beach-name-badge:
    backgroundColor: "{colors.beach-sun}"
    textColor: "{colors.navy}"
    rounded: "{rounded.pill}"
    padding: "6px 14px"
  beach-tab-selected:
    backgroundColor: "{colors.beach-sun}"
    textColor: "{colors.navy}"
    rounded: "{rounded.pill}"
    height: "36px"
    padding: "0 16px"
  beach-pair-sign:
    backgroundColor: "{colors.beach-plate}"
    rounded: "{rounded.pill}"
    size: "68px"
---

# Design System: คู่รหัส Sci-Math WK

## Overview

**Creative North Star: "The Sealed Letter, by Day and by Night"**

Everything on this site serves one secret: a sealed letter from a senior that a junior may not open until reveal day. The envelope with its round seal is the one recurring object. It sits in the hero, gets written, sealed and hinted at on the home stage, flies down the page on wide screens, and cracks open on reveal day. The two worlds are two settings for that same letter. Content, behaviour and layout are identical in both. Only the material changes.

**The default world (navy and soft yellow)** is the school's own colours on a white page. Bands (the hero, every task page head, the closing band) are solid school navy with moving white line art and a soft `navy-3` glow in one corner. Yellow is the colour that acts on navy: the year, the seal, the band button and the hint strip the owner calls "the masquerade". Below the bands the page stays white, and only cards are warm. Night ("night navy") sinks the page to a near-black navy, keeps the bands on the brand navy so they still read as bands, and makes yellow the button colour. Admin pages always use this world.

**The beach world ("ทะเล")** is the school's own beach in Hua Hin, seen from above and drawn as a cartoon. The hero is speckled sand. The landing page below it is the sea, deepening as you scroll from turquoise shore to the navy deep of the closing band. Round beach characters with faces and thick navy ink outlines play on the sand and float on the water. Plates, cards and buttons are stickers: a 3px ink edge on a hard drop. Fills are flat, with no glow and no soft gradients. Night swaps the sand for school navy and the cobalt button for the sun. Student pages only: `html.beach` is set from `localStorage` key `rm-world` by a head script before first paint, and never on `#admin`, `#demo-admin` or `?demo=admin`.

**Key Characteristics:**
- One object, the sealed envelope, carries the product's story in both worlds.
- Two worlds, each with day and night. Both are driven by the same `--p-*` roles, which the beach remaps under `html.beach`.
- Thai first: Mitr for display and Anuphan for text, both bundled. Generous line height for Thai marks.
- Default world: navy bands over a white page, yellow for action on navy, soft glows and ambient shadows.
- Beach world: flat cartoon fills, 3px ink edges, hard drops, wavy depth contours, and authored SVG for every drawing.
- Motion is slow and ambient, and all of it stops with reduced motion. Beach scenery also pauses off screen.

## Colors

The default world is two school colours on white. The beach is a fixed cartoon palette (cobalt, coral, sun lemon, navy ink) with a sea that changes tone by depth.

### Primary
- **School Navy** (#0b1f4b): the brand. Fills every band (hero, page heads, closing band, the home stage, the reveal card) in both modes. It is the light-mode button and the colour of text on yellow in both modes. It is also the beach world's ink, outline and drop by day.
- **Navy Two** (#14295c) and **Navy Three** (#1f3a7a): steps up from the navy. Navy Two is the fill for things that arrive on navy (hint rows, pair pills) and the night highlight fill. Navy Three is the band's corner glow and the night `--navy-fill` for small fills on the page.
- **Beach Cobalt** (#1d3fd6, night #4a6cff): the beach's sea colour. It is the day button, the partner card's plate (`--b-card`), the envelope's inside and the history tree root. **Cobalt Two** (#1532a8) is the darker step for hint rows on the cobalt card and the beach-night small fills.

### Secondary
- **Soft Yellow** (#f9dd8f): the action colour on navy. Used for the year in the hero, the seal, the masquerade band, `.name-badge`, the open-round pill and every night button. **Yellow Cream** (#fff4c7) is its pale partner.
- **Sun Lemon** (#ffcf2e, night #ffd23f): the beach's sun. The seal is a 12-point sun burst. It is also the night button, the selected tab, the name badge, the statement's marked phrase and the focus ring at night.

### Tertiary
- **Beach Coral** (#ff5468, night #ff6b7d): the envelope flap, the shell, umbrella, ball and crab, and the "new" dot on the world switch (outside the beach the dot keeps the literal coral).
- **Supporting beach colours**: Sand Fill (#f3c97a), Cheek Pink (#ff9aa6), Leaf (#3fbf6f, darker #2a9a55), Wood (#b2733f), Jelly Pink (#ff9ad5). They appear only inside the drawn signs.

### Neutral
- **Page White** (#ffffff): the default-world page in light mode. The page stays white. Only card surfaces are warm.
- **Warm Card** (#f6f2e7): `--p-surface`, the card and surface colour in light mode.
- **Ink** (#0e1a3a) and **Muted** (#5b6480): text on the page. **Inverse Muted** (#a9b4d0) is muted text on navy and on the night page.
- **Paper** (#fbf7ee), **Paper Two** (#f3eddf), **Paper Three** (#e9e3d3): the envelope's front, flap and back on navy and at night, and the reveal letter in both modes.
- **Night Page** (#070f26), **Night Card** (#0f1c41), **Night Ink** (#eef1f8): the night navy palette in `index.html`.
- **Beach Sand** (#f5ecd7): the day ground, speckled with a tiled SVG. At night it becomes the beach ink (sand-white text). **Beach Plate** (#fffaf0) is the sticker plate and the paper. **Beach Muted** (#46557f, night #b9c4e4) is muted text. **Wet Sand** (#eadab4) is the shore band.

### The day-into-night ramp (default world, home only)
The home page moves from white to pale blue to the navy closing band: `--ramp-0` (#ffffff), `--ramp-1` (#f3f6fc), `--ramp-2` (#e6edf8). At night the steps are #070f26, #091330 and #0c1838. Each step is blended over the section's empty top padding (`--ramp-blend`, 128px, or 64px below 1024px), so sections never meet at a hard edge. The dusk into the closer uses eased `in oklch` stops so it stays blue and never passes through grey.

### The sea-depth ramp (beach world, home only)
The hero is sand. Each section after it is one depth of water, deeper as you scroll:

| Section | Depth token | Day | Night | Light / dark tone (day) |
|---|---|---|---|---|
| Hero's strip and the masquerade | `--b-water-0` | #6fd6e8 turquoise | #1d5a8f | #a3ecf2 / #45bcd6 |
| The three steps (`how-sec`) | `--b-water-1` | #59b8f2 sky | #1e4b9c | #8ad0f8 / #3d9fe6 |
| Statement | `--b-water-2` | #4b8bff royal | #1c3d93 | #74a6ff / #3a74ef |
| `#secret` | `--b-water-3` | #3a64e8 cobalt | #172f80 | #5a82f0 / #2c50d2 |
| Closer | `--b-abyss` | #0b1f4b school navy | #081638 | #13296b / #061536 |

Each depth has a lighter tone (`--wN-light`) and a darker one (`--wN-dark`). Shoals use the lighter tone, holes and the hard shadows of floating things use the darker one, and the tiled ripples use the lighter one. Depths meet on a 28px wavy contour (a masked `::before` filled with the previous depth). Text is ink on water-1 and water-2, and white on water-3 (sand-white at night).

### Named Rules
**The White Page Rule.** In the default world's light mode the page background stays `#ffffff`; only card surfaces are warm. The day-into-night ramp on home is the one owner-approved exception.

**The Navy-Two-Not-Tint Rule.** Thin yellow tints on navy look grey. On a dark ground a highlight is a Navy Two fill with a yellow edge (`inset 0 0 0 1px rgba(249,221,143,.6)`), never a yellow wash.

**The Navy Roles Rule.** Navy as text or a line on the page uses `--navy-ink`, and navy as a small fill on the page uses `--navy-fill`. Both equal School Navy in light mode, and the night palette and the beach remap them. Text on yellow is always literal `var(--navy)`. Bands are always `var(--navy)` in the default world.

**The Text-on-Water Rule.** On the beach, text never sits on a change of tone. Shoals and holes keep to the sides of each section, and ripple marks and sun glints use the water's own lighter tone (one masked layer, never white) so crossing text and icons still read. Light text on the cobalt partner card is `--b-on-card` (#dfe6ff); muted text on paper that stays paper at night is `--b-paper-muted` (#46557f).

**The Junior-Only Sign Rule.** The pair sign on a junior's card is derived from a hash of the junior's id only, never from the senior, because juniors can read every senior's name. Nothing is stored.

## Typography

**Display Font:** Mitr (with system-ui, sans-serif), weights 400 and 500, bundled via `@fontsource/mitr`
**Body Font:** Anuphan (with system-ui, sans-serif), weights 400, 500 and 600, bundled via `@fontsource/anuphan`
**Label/Mono Font:** IBM Plex Mono 400, for step numbers and short codes

**Character:** Mitr is geometric and rounded, which suits both the school band and the cartoon beach. Anuphan is a calm, open Thai text face. Thai has no condensed display width, so both worlds use Mitr at the same weight (500). The beach does not override `--display-weight`.

### Hierarchy
- **Display** (Mitr 500, `clamp(38px, 3.24vw + 25.4px, 72px)`, 1.04, -0.01em): the kit's h1.
- **Display Hero** (Mitr 500, `clamp(34px, 4.4vw + 4px, 68px)`, 1.22): the home hero title. It has a looser line height because Thai marks need room between lines. It is one solid title line, then `Sci-Math WK {year}` on its own line in yellow (cobalt on the beach by day, sun at night).
- **Display Closer** (Mitr 500, `clamp(40px, 6vw + 8px, 112px)`, 1.02, -0.015em): the closing band's one big line.
- **Reveal name** (Mitr 500, `clamp(48px, 4vw + 24px, 88px)`, 1, on the partner card). On reveal day it is `clamp(52px, 13vw, 92px)`/1.12 on the paper letter.
- **Headline Page** (Mitr 500, `clamp(34px, 3vw + 18px, 60px)`, 1.14, max 20ch): the h1 on every task page head.
- **Headline** (Mitr 500, `clamp(30px, 1.72vw + 23.3px, 48px)`, 1.1): section h2.
- **Title Large** (Mitr 500, 24px, 28px at ≥1024px, 1.2): h3.
- **Title** (Anuphan 500, 18px, 20px at ≥1024px, 1.3): card titles and step titles. Small titles use the text face, because Mitr at 18 to 20px reads smaller than the body.
- **Lead** (Anuphan 400, 18px, 20px at ≥1024px, 1.5).
- **Body** (Anuphan 400, 16px, 1.55): a 16px floor for text people read. Page-head leads run to 56ch, card text to 46 to 52ch.
- **Small** (Anuphan 14px) and **Label** (Anuphan 500, 13px, 0.01em): helper text, pills and the nav year. Never uppercase (Thai has no case).

### Named Rules
**The One Weight Rule.** Display text is Mitr 500 with -0.01em tracking in both worlds. Hierarchy comes from size and colour, not from a heavier cut.

**The Thai Leading Rule.** Display lines that Thai readers will scan (hero, page heads, the statement at 1.5 on the beach) take 1.14 to 1.5 line height. Only single-word display (the closer, the reveal name) goes near 1.

## Layout

The kit sets one container and one rhythm: `.wrap` is `min(100% - 2 × gutter, 1280px)`. The gutter is 80px at ≥1024px, 48px from 640px and 24px on phones. The fixed nav is 72px (56px on phones). Spacing is the 4/8 scale `s-1` to `s-10`. Controls are 44px tall (36px small), and every tap target is at least 44px.

- **Sections.** The kit gives every `main > section` 120px top padding and full-screen height, and `.wrap` is a column flexbox that stretches its children. A new section overrides this with `html main#main[data-view] > section.x`, and an inline-sized child needs `align-self: flex-start`. Task pages reset to a page head (`nav + 48px` above, 48px below) and a page body (48px above, 96px below, min 40svh).
- **Home.** Hero (100svh), the masquerade band, the three steps as a pinned stage (`sticky-steps`: each step costs 36svh of scroll, the pin is at most 640px tall), the statement, `#secret`, and the closer.
- **Task pages.** A navy (or sand) head with the white h1 and a yellow name badge, with the work on the page below it. Register shows a live partner preview beside the form at ≥1024px (form max 600px).
- **Breakpoints.** 639px (phone type and gutters), 1023px (the stage unpins into per-step "minis", the hero letter shrinks under the button, the beach scenery thins out), 1024 to 1279px (the beach sun shrinks into the gap).
- **Beach shore.** Each sand head is closed by an SVG shore band: 128px on the hero (92px below 1024px), 84px on page heads, the envelope gate, reveal day and history. Content padding grows by that much so text never sits on it.

### Named Rules
**The Clip-Not-Hidden Rule.** `overflow: hidden` makes an ancestor a scroll container and freezes `view()` scroll timelines. Anything that holds a scroll-driven envelope (the hero, the closer, the sticky pin, the stage frame, the phone minis, the beach scenes and shore sections) uses `overflow: clip`, written after an `overflow: hidden` fallback.

**The Short-Early Range Rule.** The pin stretches the stage's view timeline across the whole pinned distance. The desktop stage's envelope ranges are short and early (`cover 6%` to `cover 22%`). The unpinned phone minis use later ranges (`cover 24%` to `cover 46%`).

## Elevation & Depth

The two worlds handle depth in opposite ways, and they must not be mixed.

**Default world: ambient and lit.** Bands are lit from one corner by a radial `navy-3` glow. Cards sit on a hairline plus a faint inset highlight. The hero sign-in card and the envelopes float on large soft navy shadows. At night, cards step up in tone from the page, and the reveal card and closer get the corner light so they read as bands, not as a slightly bluer page.

**Beach world: flat stickers on hard drops.** No blur anywhere. A plate, card or button sits on a solid navy drop straight below it (3 to 7px). Drawn letters get an ink outline from four 3px `drop-shadow`s plus a fifth 6px drop. Floating things on the water cast a hard offset shadow in the water's darker tone. Fish and the whale are drawn as shadows under the water.

### Shadow Vocabulary
- **Band light** (`radial-gradient(1100px 600px at 85% 10%, #1f3a7a, transparent 60%)` over navy): hero, page heads (900 × 500 at 90% 0%), the home stage.
- **Card rest** (kit: `inset 0 1px 0` highlight, `0 1px 2px` shade, and a hairline border at 8% ink).
- **Float** (`0 24px 60px rgba(3,10,35,.35)`): the hero sign-in card. Envelopes use `drop-shadow(0 28px 44px rgba(3,10,35,.45))`.
- **Seal** (`0 2px 0 rgba(11,31,75,.25)`): the yellow seal on every envelope.
- **Sticker drop** (`0 4px 0 #0b1f4b` buttons, 5px plates, cards and tickets, 6px the partner card and stage frames, 3px badges, tabs and nodes): beach only. Hover lifts to 6px (cards 7px), and press sinks to 1px.
- **Ink outline** (`drop-shadow(±3px 0 0)`, `drop-shadow(0 ±3px 0)`, `drop-shadow(0 6px 0)` in `--b-outline` and `--b-drop`): beach envelopes and the reveal letter.
- **Water shadow** (`drop-shadow(7px 9px 0 var(--w-dark))`): bobbing floats, turtles and the island.

### Named Rules
**The Flat Beach Rule.** In the beach world nothing glows and nothing blurs. The band lights, the pointer spotlight and the soft floats belong to the default world. Under `html.beach` they become flat fills with an ink edge and a hard drop. Hard-stop gradients are allowed only to draw seams and stripes, such as the envelope's ink diagonals.

**The Hard-Drop-Is-Beach Rule.** Hard offset shadows belong to the beach's sticker vocabulary. The default world does not use them, except inside admin hide mode's black-grey cartoon masks (`2px 2px 0`), which the owner chose for that switch alone.

## Shapes

`html[data-radius="round"]` and `data-buttons="pill"` are set on `<html>`, so the live radius scale is 10, 16 and 24px, and every button is a 999px pill. Pills are also used for the name badge, the round-status pill, chips and the masquerade items.

- **Default world**: soft rounded cards (24px), envelope parts at 16px, the reveal letter at 14px, and a ticket with two half-circle notches cut in its dashed tear line.
- **Beach world**: everything is rounder and outlined. Sticker plates, tickets, trees and the reveal letter are 22px, the partner card is 26px, inputs and hint rows are 16px, and the pair sign and every character are circles or blobs. Depths meet on a wavy contour (a 120 × 28 tile). The shore is a wavy SVG with a foam line over a thicker ink line.
- **The envelope** is a 3:2 box. Two diagonal gradients make the pocket, a clip-path triangle (62% tall) makes the flap, and a round seal sits at 56% height. On the beach the seal becomes a 24-point ink-edged sun burst, and the flap gets a coral face inside a navy outline.
- **Signs** are authored SVG on a 100-unit box (viewBox -4 -4 108 108). Every shape is outlined in `--b-outline` with round joins at `--sw` (default 4.5). Large signs set a thinner `--sw` so the line looks the same weight on screen. Faces have two shiny eyes, a smile and pink cheeks.

## Components

### Buttons
- **Shape:** full pill (999px), 44px tall, 24px side padding, Anuphan 500 at 16px.
- **Default primary:** School Navy with white text on the page in light mode. Soft Yellow with navy text on navy bands and at night. Hover mixes 14% toward the ink. A drawn 12px chevron follows the label and moves 3px on hover. Buttons that act in place take `.btn--stay` and drop the chevron.
- **Default secondary:** an 8% ink tint with no border on the page. On navy it is a 10% white tint (18% on hover).
- **Press:** squash to 0.95 while held, then spring past full size on release (`press-pop`, 440ms, `cubic-bezier(.2,.9,.3,1.4)`), plus a soft ripple from the tap point. Reduced motion removes both.
- **Disabled:** 0.45 opacity, desaturated, no shadow, no transform.
- **Beach:** the same pill with a 3px ink edge on a 4px hard drop. It is Beach Cobalt with white text by day, and Sun with navy text at night and on the closer. The secondary is a sand-white plate with ink text. Hover lifts 2px (the drop grows to 6px), and press sinks 3px (the drop shrinks to 1px), over 120ms. The reveal letter keeps a cobalt button in both modes.
- **Focus:** a 2px ring in the action colour, 2px offset. On the beach it is 3px with a 3px offset, navy by day and sun at night, clear of the ink edge. Clicking never shows a blue frame. Only the keyboard ring shows.

### Cards / Containers
- **Default card:** 24px radius, Warm Card surface (Night Card at night), hairline border, 32px padding (20px on phones). On fine pointers a 360px spotlight in 7% action colour follows the cursor.
- **Ticket (waiting page):** a 24px card with a dashed tear line and two round notches. The edit form sits behind an `.edit-box` disclosure.
- **Beach plate:** Beach Plate fill, 3px ink edge, 22px radius, 5px hard drop. It keeps its edge on hover, and the drop grows to 7px.

### Inputs / Fields
- **Style:** kit fields at 44px with a 10px radius, a 1px strong-line border on the page colour, and the label above in 14px Anuphan 500. The beach does not restyle general form fields. They take the remapped palette. Only the history search becomes a sticker (3px ink edge, 16px radius, 4px drop, paper fill).
- **Error:** a 2px border in a red mixed 72% toward the ink, and the reason in words under the field, so colour is never the only sign. All errors are Thai messages.

### Navigation
- **Style:** the kit's fixed nav (72px, 56px on phones) on the page colour with a hairline under it. It shows the emblem, the year in 13px muted text, a round-status pill (Soft Yellow when open, navy with yellow text on reveal day), and a yellow count badge for new hints.
- **Theme and world switches:** two 40px pill buttons side by side. The world switch carries a coral "new" dot until it has been tried once. In the beach it becomes a plate with a 2px ink edge. In the phone menu both grow to 48px and show labels. Phone sign-out is a text button. The world changes inside a view transition, unless reduced motion is on.

### Page Head (signature, default world)
A navy band with corner light and moving white line art masked off the words. It holds a white Mitr h1, a body-size lead at 84% white, and a yellow `.name-badge` pill (600 weight, 6px × 14px). The work sits on white below it. On the beach the band becomes the sand plate with an 84px shore band, and the badge becomes a sun sticker.

### The Masquerade (signature, default world)
The home hint strip: a full-bleed Soft Yellow band with 48px block padding and no edge fade. Its pills rotate white, navy and outlined navy. It stays yellow in both modes, and at night its white pills stay white. On the beach it is the first depth of water (turquoise with two tiles of ripples), and at night its pills turn paper.

### The Sealed Letter
The envelope appears in the hero (rotated -4°, 400px), on the home stage (where it is written, sealed with "???" and given hints), in the envelope gate, and on reveal day. On navy and at night it is paper-coloured with a yellow seal. On the beach it is a cartoon with a cobalt inside, a sand-white pocket, a coral flap, ink lines on every seam, a sun-burst seal and an ink outline around the whole letter.

### The Pair Sign (signature, beach)
One of eight characters (sun, shell, umbrella, castle, starfish, boat, ball, crab) chosen by hashing the junior's id. It sits on a 68px round plate sticker (54px on phones) with a 3px ink edge and a 4px drop, in the partner card's top-right corner. The card keeps 104px clear for it (76px on phones). The 12px label reads "ลายเซ็นลับของพี่" for a junior and "ลายเซ็นที่น้องเห็น" for a senior. On reveal day the sign sits on the seal and falls away (`translate(12px, 180px) rotate(70deg)`, 700ms ease-in) as the seal cracks.

### Reveal Moment (signature, both worlds)
`RevealMoment` runs as a staged sequence keyed on `data-stage`: sealed, crack, open, rise, name, stamp, done. The seal splits along one jagged crack, the flap turns, the paper letter grows out (640ms), the senior's name resolves grapheme by grapheme (blur 12px to 0, 70ms apart), and a verdict stamp lands at -6° with a 3px navy edge. Every step is ease-out (`cubic-bezier(.16,1,.3,1)`) and nothing overshoots. A tap skips to the end. In the beach world a 1.5×-wide sun burst rises behind the letter and turns slowly once done. Its section clips sideways only.

### Junior Tabs (senior page)
Kit tabs are 36px pills. The selected tab is ink with page-coloured text. A yellow dot with a navy ring marks fresh guesses. On the beach the tabs are plates with a 2px ink edge (sand-ink at night), and the selected tab is a sun sticker on a 3px drop. The tabs share one rendered panel, so they use `aria-labelledby` on the panel and no `aria-controls`.

## Do's and Don'ts

### Do:
- **Do** pick the world from `html.beach` only. Beach styles live in `src/beach.css`, imported last and keyed on `html.beach`. Admin views never get the class.
- **Do** keep the default page white in light mode (#ffffff) and warm only the cards (#f6f2e7).
- **Do** put `var(--navy)` text on every yellow or sun fill, in both modes and both worlds.
- **Do** use a Navy Two fill with a 1px yellow edge for highlights on dark grounds.
- **Do** give every beach plate, card and primary button a 3px `--b-outline` edge and a hard `--b-drop` below it. Small chips, tabs and tree nodes take 2px.
- **Do** draw every beach object as authored SVG in `beach.jsx`, coloured only from `--b-*` and `--w-*` variables, outlined at `--sw`.
- **Do** use `overflow: clip` (after an `overflow: hidden` fallback) on any ancestor of a scroll-timeline envelope.
- **Do** stop every animation and transition under `prefers-reduced-motion: reduce`. Pause beach scenery off screen with the scene's `IntersectionObserver` (`.beach-scene.is-off`, 120px root margin); the section's drifting ripple layer pauses with it. Skip ripples when the tab is hidden.
- **Do** keep motion slow and ambient: characters drift (6s), floats bob (4 to 5s), shadows swim (14s, the whale 22s), gulls glide (7s), and ripples spread in two rings over 1.3s. Only the hovered control lifts.
- **Do** put dark-only fixes for things drawn for a white page in `src/dark.css`, not in a token.

### Don't:
- **Don't** use thin yellow rgba tints on navy. They read as grey.
- **Don't** draw a half-height marker bar under the statement's key phrase at night in the default world. The key phrase is yellow words only, because the bar's edge cut through the letters.
- **Don't** use glow, blur, soft shadows or soft gradients in the beach world.
- **Don't** use hard offset drops in the default world outside admin hide mode.
- **Don't** derive the pair sign, or anything a junior can see, from the senior's identity.
- **Don't** add math decoration in either world.
- **Don't** put a blue focus frame on click. Keep the keyboard ring.
- **Don't** add competing motion to home beside the letter flight. The rotator, the closer's scramble and the scroll progress bar were removed for this reason.
- **Don't** put scenery or tone changes in the column under pinned step copy, or anywhere text sits on the water.
- **Don't** ship raster drawings in the beach world. The school emblem PNG is the one raster.
