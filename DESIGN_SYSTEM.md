# Circle Learning Centre — Neumorphism (Soft UI) Design System

The contract for the 15-session Neumorphism redesign. Read this before touching
any `.css`, `.html`, or anything that emits markup with class names.

> This repo uses plain CSS, no Tailwind. Translate every Tailwind class in the spec to native CSS custom properties. The numbers are the contract, not the syntax.

> Documented deviations: placeholder `#5A6578` (not `#7C889B`, 2.87:1 fails WCAG); gold text `#7A5810` (not `#B8891E`/`#8A6414`); a 1px inset rim `rgba(27,42,89,.55)` is allowed on form fields for WCAG 1.4.11; `background:#fff` allowed only in certificate page and `@media print`.

---

## 0. Status and provenance

The numbers below are **the token scale installed by Session 01 on
`claude/neu-01-foundation`**, read back from that `:root` block and the `.neu-*`
utilities and re-verified by computation against the real surface colours.
Session 05 (`claude/neu-05-surfaces`) added `--line-soft`, `--gold-fill`, the
`--clay-*` recipe tokens and the dashboard surface classes; §2, §3.2, §5 and §9
include them. Session 11 (`claude/neu-11-admin`) added the density exception in
§5.13 for the admin tables, lists and 8-tab bar; §5.5 points to it.

If this branch predates Session 01, the tokens are not in *its* `style.css` yet —
they arrive with that session. Once both land:

- **`style.css` is authoritative for what ships.**
- **This document is authoritative for what should ship.**

If they ever disagree, reconcile in the same PR. Never silently.

The palette anchors were cross-checked against the documented deviations: the
`2.87:1` figure in the deviations line reproduces exactly for `#7C889B` on
`#E2E6EE`, which fixes `--bg` as `#E2E6EE`. Every other ratio in §2 was computed,
not assumed.

---

## 1. Non-negotiables

1. **Never hard-code a surface colour.** Use the token. `scripts/check-design-tokens.mjs` fails `npm run check` on `background:#fff` outside certificate/print and on any hex inside `box-shadow`.
2. **Never hand-write a neumorphic shadow.** Use a `.neu-*` utility, or the matching `--clay-*` recipe token when the element cannot take a utility class. Hand-written duplicates drift and break dark mode.
3. **Never rename an existing class.** JS emits class names as template strings; a rename is a silent runtime break, not a compile error. See §9.
4. **Every user-facing string ships in English and Burmese**, in step.
5. **Contrast is not optional because a surface is pretty.** Neumorphism lowers contrast by construction; §6 is the guard rail.
6. **Respect `prefers-reduced-motion`, `prefers-contrast`, and `forced-colors`.**

---

## 2. Palette

### 2.1 Light (default `:root`)

| Token | Value | Role | Contrast on `--bg` |
|---|---|---|---|
| `--bg` | `#E2E6EE` | App background; the clay the UI is pressed into | — |
| `--surface` | `#E6EAF2` | Raised card / extruded surface | — |
| `--sunken` | `#DCE1EA` | Wells, tracks, inset panels | — |
| `--text` | `#0F172A` | Primary text | **14.27:1** AA |
| `--sub` | `#475569` | Secondary text, labels | **6.06:1** AA |
| `--placeholder` | `#5A6578` | Placeholders, hint text | **4.71:1** AA |
| `--line` | `rgba(27,42,89,.14)` | Hairlines, dividers, real edges | non-text |
| `--line-soft` | `rgba(27,42,89,.08)` | Row dividers inside a raised card | non-text |
| `--accent` | `#1B2A59` | Primary brand, filled buttons | **11.03:1** AA |
| `--accent-2` | `#2A4082` | Filled-button gradient end | — |
| `--accent-t` | `#DCE2FA` | Text on `--accent` | **10.71:1** AA |
| `--link` | `#1B2A59` | Links, focus ring | 11.03:1 |
| `--tint` | `#DCE2FA` | Accent wash for chips/selected rows | non-text |
| `--gold` | `#B8891E` | Decorative gold only — **never small text** | 2.53:1 FAIL |
| `--gold-2` | `#E8C76A` | Gold highlight / gradient stop | non-text |
| `--gold-text` | `#7A5810` | Gold **text** (the only allowed gold for text) | **5.20:1** AA |
| `--gold-fill` | `rgba(184,137,30,.16)` | Achievement badge fill behind `--gold-text` | non-text |
| `--ok` | `#1E7E6C` | Success fill/icon | non-text |
| `--ok-text` | `#17695A` | Success text | **5.24:1** AA |
| `--warn` | `#B7791F` | Warning fill/icon | non-text |
| `--warn-text` | `#7F5310` | Warning text | **5.33:1** AA |
| `--bad` | `#B5473F` | Danger fill/icon | non-text |
| `--bad-text` | `#A0342D` | Danger text | **5.55:1** AA |
| `--danger-fill` | `#B5473F` | Danger button fill | — |
| `--on-danger` | `#F2F3F0` | Text on `--danger-fill` — warm off-white, so no flat `#fff` lives outside the certificate | **4.79:1** AA |
| `--meter` / `--meter-2` | `var(--accent)` / `var(--accent-2)` | Non-text brand ink: progress fills, carets, status dots | non-text |
| `--scrim` | `rgba(27,42,89,.32)` | Sheet/modal veil behind `.sheet` / `.clc-notice` | non-text |
| `--shadow-float` | `0 10px 30px rgba(15,35,70,.18)` | Floating shadow of the fixed mobile tab bar | non-text |

### 2.2 Dark (`:root[data-theme=dark]`)

Tuned by Session 13 (`claude/neu-13-dark`). Dark is not an inversion: the clay
is navy, the highlight is 5% white, wells sink deeper than raised cards, and
every text token below was recomputed against `#171F30` (and against the tint it
actually sits on). Ratios measured, not assumed.

| Token | Value | Contrast on `--bg` |
|---|---|---|
| `--bg` | `#171F30` | — |
| `--surface` | `#1C2537` | — (1.07:1 vs `--bg`; the clay shadow is the edge) |
| `--sunken` | `#131A28` | — |
| `--text` | `#E6EAF2` | **13.66:1** AA |
| `--sub` | `#9AA6BC` | **6.71:1** AA (6.25 on surface) |
| `--placeholder` | `#8B96AB` | **5.53:1** AA (5.15 on surface) |
| `--accent` | `#2A4082` | filled buttons only |
| `--accent-2` | `#3A55A0` | filled-button hover (one step lighter) |
| `--accent-t` | `#ECECE9` | **8.24:1** AA on `--accent` (5.94 on accent-2) |
| `--link` | `#A9B4C8` | **7.88:1** AA (8.33 on sunken — focus ring is 3:1+) |
| `--line` | `rgba(154,166,188,.18)` | non-text — hairlines, dividers, real edges |
| `--line-soft` | `rgba(154,166,188,.14)` | non-text — row dividers |
| `--gold-fill` | `rgba(224,181,78,.12)` | non-text — achievement badge fill |
| `--gold` | `#E0B54E` | decorative only (8.54:1, never small text) |
| `--gold-2` | `#F3D88A` | non-text |
| `--gold-text` | `#C59B27` | **6.35:1** AA on bg, 5.91 on surface, **4.66:1** on `--gold-fill` |
| `--ok-text` | `#6FD3AB` | **9.08:1** AA (6.99 on the approved tint) |
| `--warn-text` | `#E0A84A` | **7.74:1** AA (5.96 on the pending tint) |
| `--bad-text` | `#E27A72` | **5.69:1** AA (4.84 on the rejected tint) |
| `--danger-fill` | `#A8433C` | white-ish `--on-danger:#F2F3F0` is **5.34:1** |
| `--meter` | `#8FA6E8` | non-text brand fill — **7.29:1** on `--sunken` |
| `--meter-2` | `#B4C2EA` | non-text gradient end |
| `--scrim` | `rgba(0,0,0,.62)` | non-text — sheet/modal veil |
| `--shadow-float` | `0 10px 30px rgba(0,0,0,.55)` | non-text — floating mobile tab bar |

`--meter` exists because `--accent` is a button fill: navy at 1.7:1 on the dark
clay is invisible for a progress fill, a caret or an icon glyph. Light mode sets
`--meter:var(--accent)`, so the two themes share one component rule.

Browser chrome is one value, not eight: `THEME_COLORS` in `common.js`
(`{light:"#E2E6EE", dark:"#171F30"}`) is read by every page's `setTheme()`. A
`:root` custom property is not reliably readable from JS, so the pair lives in
the script; the `<meta name="theme-color">` default and the manifest
`theme_color` are both `#E2E6EE`.


### 2.3 Rejected values — do not reintroduce

| Value | Where it was tempting | Measured | Why rejected |
|---|---|---|---|
| `#7C889B` | Placeholder | **2.87:1** on `--bg`, 2.98:1 on surface | Fails 1.4.3 (needs 4.5:1) |
| `#B8891E` | Gold text | **2.53:1** | Fails badly; decorative use only |
| `#8A6414` | "Darker" gold text | **4.29:1** | Still under 4.5:1 — close is still failing |

---

## 3. Shadow physics

Neumorphism is a lighting model, not a drop-shadow. One light source, always
**top-left**. Every raised element casts a **shade to the bottom-right** and
catches a **highlight to the top-left**. Inset elements invert both.

### 3.1 Shadow colour tokens

| Token | Light | Dark |
|---|---|---|
| `--neu-light` | `rgba(255,255,255,.65)` | `rgba(255,255,255,.05)` |
| `--neu-shade` | `rgba(163,174,194,.65)` | `rgba(0,0,0,.55)` |
| `--neu-shade-deep` | `rgba(163,174,194,.75)` | `rgba(0,0,0,.68)` |
| `--neu-shade-inset` | `rgba(163,174,194,.65)` | `rgba(0,0,0,.62)` |
| `--neu-shade-inset-deep` | `rgba(163,174,194,.75)` | `rgba(0,0,0,.78)` |

`--neu-shade-inset` is what the three `.neu-inset*` recipes use. In dark mode a
well must read **deeper** than a raised card, so the inset alpha rises above
`--neu-shade`; the offset and blur are untouched (never shrink the blur to fake
depth). Light mode sets both inset tokens to the existing shades, so the light
rendering is byte-identical to Session 01.

Never use pure black, never use a hex in `box-shadow` (the guard rejects it).

### 3.2 Elevation scale

| Elevation | Utility | Box-shadow | Use |
|---|---|---|---|
| Inset deep | `.neu-inset-deep` | `inset 10px 10px 20px var(--neu-shade-inset-deep), inset -10px -10px 20px var(--neu-light)` | Full-page wells, empty states, tracks |
| Inset | `.neu-inset` | `inset 6px 6px 12px var(--neu-shade-inset), inset -6px -6px 12px var(--neu-light)` | Inputs, textareas, selects, sunken panels |
| Inset sm | `.neu-inset-sm` | `inset 3px 3px 6px var(--neu-shade-inset), inset -3px -3px 6px var(--neu-light)` | Switches, small badges, segmented "off" |
| Raised sm | `.neu-extruded-sm` | `5px 5px 10px var(--neu-shade), -5px -5px 10px var(--neu-light)` | Chips, small icon buttons, list-row controls |
| Raised | `.neu-extruded` | `9px 9px 18px var(--neu-shade), -9px -9px 18px var(--neu-light)` | Cards, buttons, sheets, the default |
| Raised hover | `.neu-extruded-hover` | `12px 12px 24px var(--neu-shade-deep), -12px -12px 24px var(--neu-light)` | Hover/active of a `.neu-extruded` element only |
| Pressed primary | `.neu-primary-pressed` | `var(--clay-pressed)` — light: `inset 4px 4px 8px rgba(10,17,38,.75), inset -4px -4px 8px rgba(48,72,145,.45)`; dark: `inset 4px 4px 8px rgba(0,0,0,.8), inset -4px -4px 8px rgba(255,255,255,.06)` | Filled/primary button while `:active` |
| Rim | `.neu-rim` | `inset 0 0 0 1px var(--field-rim)` — light `rgba(27,42,89,.55)`, dark `rgba(154,166,188,.6)` | **Form fields only** — WCAG 1.4.11 |

Every row above is also a recipe token: `--clay-inset-deep`, `--clay-inset`,
`--clay-inset-sm`, `--clay-raised-sm`, `--clay-raised`, `--clay-raised-hover`, `--clay-pressed`.
The `.neu-*` utilities read them, and a component that cannot take a utility
class (a list row, a pill, a well inside page-owned markup) uses the token
directly. Never paste the shadow literals into a component.

### 3.3 The rules that make it look right

- **Offset : blur = 1 : 2.** All six clay steps obey it. Do not invent a blur/offset pair that breaks it.
- **Symmetry is mandatory.** The shade offset and the highlight offset must be equal and opposite. `9px 9px` / `-9px -9px`. Asymmetric shadows read as a bug.
- **Max 24px blur.** Larger reads as fog, not clay.
- **Two elevations per view, maximum.** A raised card containing raised buttons is the ceiling. Raised-inside-raised three deep is mud.
- **Never animate `box-shadow` on scroll.** Transition it only on interactive state, `--dur-1` max.
- **A hover state is one step up**, never two. `.neu-extruded` → `.neu-extruded-hover`. There is no third step.
- **Text never gets a neumorphic shadow.** No `text-shadow` as depth.

### 3.4 The glass exception

The fixed header (`.bar::before`) uses `--glass` + `backdrop-filter`. That is a
sanctioned exception carried over from the previous design pass. The scrim and
the announcement veil (`var(--scrim)` + 6px blur — light `rgba(27,42,89,.32)`,
dark `rgba(0,0,0,.62)`) are the other sanctioned
veil: they keep the clay visible behind an overlay and carry no clay shadow.
Do **not** also give a blurred element a `.neu-*` shadow — pick one material per
element.

---

## 4. Radii, type, motion

### 4.1 Radii

| Token | Value | Use |
|---|---|---|
| `--r-xl` | `32px` | Sheets, modals, hero panels |
| `--r-lg` | `24px` | Cards |
| `--r-md` | `16px` | Inputs, buttons, chips |
| `--r-sm` | `12px` | Dense controls, badges |
| `--r` | `24px` | Legacy alias = `--r-lg` |

`999px` stays for pills and the segmented control's outer track. A default
`--r-md` is already applied to interactive elements that had no radius (§`style.css`).

### 4.2 Type

| Token | Value |
|---|---|
| `--font` | `-apple-system, BlinkMacSystemFont, "SF Pro Text", Inter, "Pann Yeat", "Noto Sans Myanmar", system-ui, sans-serif` |
| `--font-display` | `"Plus Jakarta Sans", Inter, "Pann Yeat", "Noto Sans Myanmar", system-ui, sans-serif` |
| `--lh` | `1.5` (`1.85` when `lang=my`) |

`--font-display` is for h1/h2 and section titles only — never body copy.

Burmese uses **Pann Yeat**, self-hosted from `TU01_PannYeat-Regular.ttf`. Its
`@font-face` has a Myanmar-only `unicode-range`, so Latin letters and numerals
keep the system/Inter faces. The file is in the service-worker shell. It ships
one weight (400): Burmese headings ask for 400 rather than synthesising a bold,
and `--font-display` leads with Pann Yeat when `lang=my`.

### 4.3 Motion

| Token | Value |
|---|---|
| `--dur-1` | `.18s` — hover, colour |
| `--dur-press` | `.1s` — press / `:active` |
| `--dur-2` | `.4s` — reveal, hero, sheet (the 350–450ms band) |
| `--dur-3` | `.6s` — page-level ceiling |
| `--ease` | `cubic-bezier(.2,.8,.2,1)` |
| `--ease-out` | `cubic-bezier(.16,1,.3,1)` |

No spring, no bounce, no overshoot, no infinite loops. Entrances are opacity
plus an 8px translate, the header fades in 280ms, and rows stagger no more than
three deep at 60ms. The one exception is the loading skeleton's slow opacity
pulse (§5.12), which is removed under `prefers-reduced-motion: reduce`.
Under
`@media (prefers-reduced-motion: reduce)`, durations collapse to `0.01ms`;
never `animation:none` on the certificate (it breaks print).

---

## 5. Component specs

Every spec names the **existing class**. Renaming is forbidden (§9).

### 5.1 Buttons — `.btn`

```
raised:   .btn.neu-extruded            (default)
primary:  background:linear-gradient(180deg,var(--accent),var(--accent-2)); color:var(--accent-t)
press:    :active → .neu-primary-pressed, no scale
ghost:    .btn.ghost → background:var(--tint) or --fill; no shadow; text --link
small:    .btn.small → --r-sm, 7px 14px padding
danger:   .btn.danger → --bad background, --bad-text replaced by white-ish --accent-t only if 4.5:1 checked
focus:    :focus-visible outline 2px var(--link), offset 2px — never removed
```
Minimum target 44×44px (WCAG 2.5.8), even for `.btn.small` — use padding or a pseudo-element hit area.

### 5.2 Form fields — `.form input`, `.form select`, `.form textarea`

```
rest:    background:var(--bg); box-shadow:var(--clay-field) — .neu-inset + .neu-rim; border:0;
         border-radius:var(--r-md); padding:12px 16px; min-height:44px
         color:var(--text); ::placeholder{color:var(--placeholder)}
focus:   background:var(--sunken); box-shadow:var(--clay-field-deep) — .neu-inset-deep + rim;
         2px --accent outline (offset 2px); dark mode uses --link so the ring clears 3:1
invalid: rim recoloured to var(--bad) via [aria-invalid="true"]; message text uses var(--bad-text)
disabled: opacity .6, no shadow change, cursor:not-allowed
```

**The `.neu-rim` on a field is not decoration.** A 1px `var(--field-rim)` inset
(light: `rgba(27,42,89,.55)`) boundary is what satisfies WCAG 1.4.11 non-text contrast for the field edge. An
inset clay shadow alone does not reliably reach 3:1 against the surface. Do not
remove it to make the field look "more neumorphic."

In dark mode the light-mode navy rim would disappear, so `--field-rim` is
overridden to `rgba(154,166,188,.6)` (3.30:1 on the dark clay). This strengthens
the edge rather than weakening it. Light mode measures 3.20:1 on `--bg` and
3.24:1 on `--surface` (`scripts/audit-contrast.mjs`).

**One-field check rows — `.cert-check`.** The certificate-number field and its
submit share one flex row: the label sits above, `.cert-check-row` holds the
field (`flex:1`) and the button (`flex:none`) with a 10px gap, so the button
holds the right corner and reads like a search box. The button never drops to a
second line or runs into the card edge, at any width. The error message is a
`<p class="field-err">` sibling of the row, not a child of the label.

### 5.3 Cards and grouped lists — `.group`, `.group > li`

```
container: background:var(--surface); border-radius:var(--r-lg); .neu-extruded; border:0
row:       padding:13px 16px; flat at rest — no shadow, no border
divider:   1px --line-soft on ::before, left inset 16px (dark mode .14)
hover:     cards only (.prog/.quote/.widget) → --clay-raised-hover; rows never lift
press:     .prog/.go/.item :active → background:var(--fill) + --clay-inset-sm
```
`overflow:hidden` stays on `.group`: without it a row's hover/focus background
squares off the card corners. Cards never nest more than one raised level (§3.3).

A student class is an ordered `<ol class="group res-steps">`: each material is
one step, oldest first, and the row carries a 32px `.res-n` disc with the
number. The disc is `aria-hidden` and the order lives in the `<ol>`, so the
sequence still reads correctly when the discs are hidden.

The student portal's card families (`.course-card`, `.hw-card`, `.pg-card`,
`.ann-card`, `.msg-card`, `.pf-card`) are one raised `--surface` card at
`--r-lg`; pills, rows and inner wells stay flat or inset. `.pf-ava` is the
inset initials well and `.pf-name` the card heading. Empty states inside
`.group` use `.empty-copy` (bold primary line, optional `span` hint).

### 5.4 Segmented control — `.seg`

```
track:  background:var(--sunken); .neu-inset-sm; border-radius:999px
thumb:  [aria-pressed=true] → background:var(--surface); .neu-extruded-sm; color:var(--text)
off:    color:var(--sub); no shadow
```
The pressed state must be conveyed by more than shadow — keep `aria-pressed`
and a colour/font-weight change.

### 5.5 Tabs — `.tabs`

Flat text links on the glass header. Active = `--text` + `--tint` pill; inactive
= `--sub`. No clay shadow on the tab bar itself. A dense 7–9 destination bar
(admin, portal) presses the active tab *into* the clay instead — see §5.13.

The active pill is a **liquid capsule**: one `.tab-capsule` span is appended to
each `.tabs` and `syncTabCapsule()` (`common.js`) moves it under whichever link
carries `aria-current`. It is decoration only (`aria-hidden`, `pointer-events:
none`) and the link keeps its own `--tint` fill and text, so the nav reads
correctly with JS off. Movement is `--dur-2`/`--ease-out`, no spring. The
capsule is 999px on the header and 16px inside the fixed mobile bottom bar,
where it follows the same 44px targets.

### 5.6 Icon buttons — `.icon-btn`

Circular, `.neu-extruded-sm`, min 44px, `aria-label` required, glyph never the
only affordance.

### 5.7 Sheets and modals — `.sheet`, `.scrim`

```
sheet: --r-xl top corners on mobile, --r-lg on desktop; background:var(--bg);
       .neu-extruded-hover as the floating shadow; no border
grab:  44 x 6px pill, background:var(--sunken), .neu-inset-sm
scrim: var(--scrim) — light rgba(27,42,89,.32), dark rgba(0,0,0,.62) — plus
       6px backdrop blur; body scroll locked; focus trapped; Esc closes;
       the announcement veil matches it
open:  @starting-style translateY with --dur-2 --ease-out; reduced-motion → instant
```

### 5.8 Toasts — `.toast`

`--surface` + `.neu-extruded-sm`, `--r-md`, a `--dur-2` rise into place.
`role="status"` for info, `role="alert"` for errors, never
auto-dismiss an error under 8s, never the only channel for a failure.

### 5.9 Badges and pills — `.pill`, `.hw-badge`, `.hw-chip`

```
pill:     background:<status tint>; color:<matching -text token>; .neu-extruded-sm
gold:     .pill.gold → background:var(--gold-fill); color:var(--gold-text)  (achievement only)
chip:     .hw-chip is a filter toggle: flat --fill at rest,
          [aria-pressed=true] → --accent + --accent-t
```
Never white text on gold, on `--gold`, or on `--gold-2`. Status colour never
carries meaning alone — pair with a word.

### 5.10 Progress and status dots — `.pbar`, `.att-bar`, `.dot`, `.att-*`

In this codebase `.prog` is a program **list row** (§5.3), not a progress bar.

```
track:    .pbar / .att-bar → background:var(--sunken) + --clay-inset-sm; fill --accent
          (state fills: --ok / --warn / --bad)
dot:      .dot 44px circle, --sunken + --clay-inset-deep, glyph in --accent
att:      .att-dot is a 44px well ringed 2px with the state colour;
          .att-key i is its 20px legend twin (same ring, not interactive);
          the letter stays --text — never white on a state fill
```
Always expose `role="progressbar"` + `aria-valuenow/min/max` on a real bar.

### 5.11 Certificate — `.cert`, `.cd-*`

**The only place `#fff` is allowed**, together with `@media print`. Print must
stay flat: no clay shadows, `animation:none`, `box-shadow:none` inside
`@media print`. The token guard whitelists `.cert`/`.cd-`/`@media print`.

### 5.12 Overlay details — install bar, thread, skeleton, skip link

```
install-bar: --surface raised slab (--r-lg); dismiss is a 44px --bg well with
             .neu-inset-sm; body.install-open reserves padding for the fixed bar
thread:       .bub.them → --bg + .neu-extruded-sm (incoming clay);
              .bub.me → flat --accent + --tint text (dark: --accent-t), no border
skeleton:     --sunken + .neu-inset; a 2.4s opacity pulse only, removed under
              reduced motion (the one sanctioned loop, §4.3)
skip-link:    raised clay pill, off-screen until :focus-visible
status-page:  404, offline and maintenance share `.status-page` + `.status-card`:
              one raised card, an inset `.status-mark` or the logo, the clay
              `.btn`; the page bootstraps the saved/OS theme before paint
```
`--tint` is a translucent wash in dark mode, so `.bub.me` switches to
`--accent-t`, its AA text twin; light mode keeps the requested `--tint`.

### 5.13 Density exception — admin tables, lists and the 7–9 tab bar

Neumorphism is a one-item-per-view material. Admin is the dense surface: dozens
of rows, eight destinations, up to five controls in a row. Giving every row the
full clay treatment produced a screen that could not be scanned — measured on
`claude/neu-11-admin` at 390px: raised buttons in every row, a red fill per row,
an 11px tab label that clipped, and status pills that floated wherever the name
happened to end. The rules below are the contract for that surface only. They do
**not** extend to the public site or the student/teacher portals.

**Data tables and lists**

- The list is **one** `--surface` panel with `--clay-raised` (`.group`, or the
  `.neu-extruded` utility), radius `--r-lg` maximum (`#list` is 24px). Never one
  shadow per row.
- `.item` rows stay flat: no shadow, no border, divider `--line-soft` (§5.3
  unchanged). A short `.group` inside a sheet (1–3 facts or classes) keeps the
  §5.3 clay; the exception starts where rows are many.
- A heading row inside a dense sheet (`.sheet.admin .sub`) is `--sunken` +
  `.neu-inset-sm` with `--text` ink, so Exams / Students / Grades read as
  separate tables instead of one scroll.
- Controls inside a row (`.item .btn` under `#list` or `.sheet.admin`) are ink on
  the clay: rest `background:var(--bg)`, no shadow, 44px target, the button's own
  radius. Hover and press change the background to `--sunken`; neither adds
  elevation. A program icon inside a row is a flat `--sunken` disc for the same
  reason.
- Status pills inside a row drop `--clay-raised-sm` and keep the tint + the word
  (§5.9 state rule).
- Destructive controls keep their word ("Delete", "Reject") and use `--bad-text`.
  The `--danger-fill` red block is reserved for a destructive *primary* action in
  a sheet, never for a row. Colour reinforces the word; it never replaces it.

**Tab bar with 7–9 destinations**

- Active tab: `--tint` + `--clay-inset-sm` (pressed into the clay) + `--text` at
  weight 600, so the state survives forced colours where an inset disappears.
  Session 11 installed this for `.tabs.eight`; the student portal's `.tabs.seven`
  adopted it in its final profile/QA pass, and `.tabs.nine` adopts it when its
  own session next touches the bar.
- Eight admin labels plus the brand and the controls do not fit one header row
  below ~1200px. Below that the destinations become a 4-column, 2-row grid with
  a 12px label and a 44px target; at ≤720px the same grid is the fixed bottom
  bar and `body:has(.tabs.eight)` reserves its height.
- 12px is the floor for a tab label. 11px was both under 12px and still clipped.

**Not exempt.** Modals, forms, filters, segmented controls, bulk-action bars,
toasts and charts keep the standard clay components (§5.1, §5.2, §5.4, §5.7,
§5.8). A sheet stays raised with `--r-lg`/`--r-xl`; only its dense lists and the
tab bar take the exception.

### 5.14 Hero art — `.hero-art`

Decorative only: `.hero-art` is `aria-hidden`, `pointer-events:none`,
`overflow:hidden`, and sits at `z-index:0` under the `.hero-inner` copy.

- **Logo watermark** — `logo.png` / `logo-dark.png` (`.hero-mark`,
  `.hero-mark-dark`), one shown per theme via `[data-theme=dark]`. Opacity tops
  out at `.055`, so it can never compete with the h1; the header already owns
  the full-strength mark.
- **Study tiles** — three `.study-key` wells (book, conversation, certificate)
  on `--surface` with `--clay-raised`, 56px, staggered 120ms with an 8px rise
  (`keyIn`, `--dur-3`). They are hidden below 960px, where the copy needs the
  width.
- No rings, no kanote scrollwork, no looping drift: the hero carries one clay
  material and one entrance. Contrast never depends on the watermark.

---

## 6. Accessibility — the part neumorphism usually breaks

| Rule | Requirement |
|---|---|
| 1.4.3 Text contrast | 4.5:1 body, 3:1 for ≥24px or ≥18.66px bold. Use `-text` tokens for text, never `--gold`/`--ok`/`--warn`/`--bad` |
| 1.4.11 Non-text contrast | Field edges need the `.neu-rim`; icons and controls need 3:1 against their surface |
| 1.4.13 Content on hover/focus | Shadow-only feedback is not feedback — pair with colour/outline |
| 2.4.7 Focus visible | `:focus-visible` outline 2px `--link`, offset 2px, on **every** interactive element and every custom control |
| 2.5.8 Target size | 44×44 minimum |
| 1.4.12 Text spacing | Never fix heights on text containers |
| 1.4.4 Resize text | Layout must survive 200% zoom without clipping |

Additional obligations:

- **Measure tinted pills on the composite fill**, not on `--bg`. Light mode, over
  `--surface`: `--gold-text` on `--gold-fill` 4.67:1, `--warn-text` 4.72:1,
  `--bad-text` 4.86:1, `--ok-text` 4.57:1. That is why light `--warn-text` is
  `#7F5310` and `--bad-text` is `#A0342D` — the values in §2.1 are chosen for the
  tint, not only for the page background. Dark mode, over `--surface`:
  `--gold-text` 4.66:1, `--warn-text` 5.96:1, `--bad-text` 4.84:1,
  `--ok-text` 6.99:1, so `--gold-fill` is `.12` there — `.18` measured 4.08:1 and
  was rejected.

- **`forced-colors: active`** — clay shadows disappear. Every surface whose edge
  was only a shadow carries a real `1px solid CanvasText` border (cards, sheets,
  fields, buttons, chips, wells, the skip link and the brand motif); the mobile
  clay tab bar drops its glass blur; selected states double up with an outline.
  The active tab keeps its word + weight, so no state depends on the missing
  shadow.
- **`prefers-contrast: more`** — `--text`/`--sub` are forced to `#0F172A`
  (`#E6EAF2` in dark), the rim and hairlines use `rgba(15,23,42,.55)`
  (`rgba(230,234,242,.55)` in dark), a real 1px border is added to the surfaces
  that relied on a shadow, and every `backdrop-filter` is removed. No extra
  shadow is added. The ratios are measured by `scripts/audit-contrast.mjs`.
- **Dark mode is not a filter.** Use the dark token block; a shadow tuned for `#E2E6EE` is invisible/inverted on `#171F30`.
- **Never encode state in shadow direction alone.**
- **Keyboard path** — every main page starts with `.skip-link` → `#top`/`#main`
  (`tabindex="-1"`, focus moves there). Sheets and dialogs use `trapFocus()` in
  `common.js`: first control focused, Tab/Shift+Tab wrap, close returns focus to
  the opener. A real `<button>` owns each program row; do not put `role="button"`
  on the `<li>`.
- **320px Burmese** — the page must not scroll horizontally at 320px and no
  heading may clip; Burmese line-height stays 1.7 on small text. The session 14
  audit checks every main page and the student views at 320px.
- **Reduced motion** — the global `*` reset removes animation and transitions,
  including `.hero-art`, `.study-key` and `.tab-capsule`; no `transition` may be
  reintroduced outside it.

---

## 7. Anti-patterns

| Don't | Because |
|---|---|
| Hand-write `box-shadow` on a one-off component | Drifts from the scale; the guard only catches hex, not drift |
| White text on gold, `--gold`, or `--gold-2` | 2.5:1 or worse — use `--gold-fill` + `--gold-text` |
| Use `--gold`, `--ok`, `--warn`, `--bad` as text colour | 2.5–4.3:1 — use the `-text` twins |
| Bring back `#7C889B` placeholders or `#B8891E`/`#8A6414` gold text | Documented failures (§2.3) |
| `background:#fff` outside certificate/print | Breaks dark mode; guard fails the build |
| Remove `.neu-rim` from a field "for purity" | Fails 1.4.11 |
| Stack raised-inside-raised-inside-raised | Muddy, unreadable depth |
| Asymmetric or bottom-light shadows | Reads as a rendering bug |
| Shadow transitions on scroll or on page load | Jank, and a motion-sensitivity problem |
| `animation:none` / `box-shadow:none` outside print on the certificate | Print regression; see the print hardening commit |
| Rename `.hw-*`, `.att-*`, `.cd-*`, `.s-*` classes | JS template strings break silently |
| Neumorphic styling on long text blocks | Kills readability and contrast |
| Mixing clay + glass + flat on one element | One material per element |

---

## 8. Tailwind → native CSS

There is no Tailwind and there will not be. The spec's Tailwind names are labels
for intent; translate to tokens.

| Tailwind idiom | This repo |
|---|---|
| `bg-slate-200` / `bg-[#E2E6EE]` | `background: var(--bg)` |
| `bg-white` | `background: var(--surface)` — **never** `#fff` outside certificate/print |
| `text-slate-900` | `color: var(--text)` |
| `text-slate-600` / `text-muted` | `color: var(--sub)` |
| `placeholder-gray-500` | `::placeholder { color: var(--placeholder) }` |
| `shadow-[9px_9px_18px_#a3aec2,-9px_-9px_18px_#fff]` | `class="neu-extruded"` → `box-shadow:9px 9px 18px var(--neu-shade),-9px -9px 18px var(--neu-light)` |
| `shadow-inner` | `.neu-inset` (or `.neu-inset-sm` for small controls) |
| `rounded-3xl` / `rounded-2xl` / `rounded-xl` | `--r-xl` / `--r-lg` / `--r-md` |
| `rounded-full` | `999px` (pills, `.seg`) |
| `p-5` / `px-4` | keep existing spacing; no new spacing scale |
| `transition duration-200 ease-out` | `transition: … var(--dur-1) var(--ease-out)` |
| `hover:scale-105` | `translateY(-1px)` or one elevation step; never scale text containers |
| `focus:ring-2` | `:focus-visible { outline:2px solid var(--link); outline-offset:2px }` |
| `dark:*` | the `:root[data-theme=dark]` token block — not per-component overrides |
| `sr-only` | keep the existing visually-hidden pattern already in the CSS |

**Rule of thumb:** if the tailwind class names a *number*, find the token that
owns that number. If no token owns it, the spec is incomplete — stop and raise it
rather than hard-coding a value.

---

## 9. Class-name contract

JS writes class names as template strings, e.g. `` `hw-item ${state}` ``.
Renaming a class in CSS does not produce an error — it produces an unstyled
component in production. Therefore:

- **Existing class names are frozen.** Add new ones; never rename or respell.
- Frozen families: `.neu-*`, `.hw-*`, `.att-*`, `.cd-*`, `.cd-`, `.s-*`, `.cert`, `.sheet`, `.scrim`, `.toast`, `.seg`, `.group`, `.pill`, `.prog`, `.pbar`, `.dot`, `.quote`, `.quotes`, `.qnav`.
- Reserved for dashboard markup that is not emitted on every branch yet: `.setup-card`, `.dash-board`, `.ios-hero`, `.ios-grid`, `.ios-metric`, `.widget`, `.widget-hero`, `.widget-wide`, `.widget-head`, `.w-metric`, `.w-sub`. Style them in `style.css`; never add a page-level `<style>` copy.
- State classes are also frozen: `.s-active`, `.s-enrolled`, `.s-pending`, `.s-approved`, `.s-rejected`, `.s-inactive`, `.hw-st-submitted`, `.hw-st-reviewed`, `.hw-st-needs_revision`, `.att-s-present`, `.att-s-absent`, `.att-s-late`, `.att-s-excused`, `.pill.gold`, `.is-muted`.
- Grep before you touch: `grep -rn "hw-item" --include=*.js .`
- When adding a class, add it to `style.css` only — no inline `<style>` blocks per page.

---

## 10. Enforcement

`npm run check` = `lint && html && json && i18n && design && contrast && shell`.

`scripts/check-design-tokens.mjs` enforces two things:

1. no `background:#fff` / `#ffffff` outside `.cert`, `.cd-*`, `@media print`;
2. no hex literal inside `box-shadow`.

`scripts/audit-contrast.mjs` parses the real token blocks from `style.css`
(light and dark), resolves `var()` aliases and composites translucent fills. It
measures 19 text pairs (4.5:1, 1.4.3) and the field rim plus brand ink (3:1,
1.4.11) in both themes. A token change that breaks a documented ratio fails
`npm run check`.

`scripts/check-shell.mjs` parses `VERSION` and `SHELL` from `sw.js` and fails if
an entry is missing, empty, absolute or not a repo-relative file — the cache
install swallows a bad path, so without this check a typo ships as a page that
never works offline.

It does **not** yet enforce: shadow-scale drift, `--gold` used as text, focus-ring
removal, or 44px targets. Those are review duties. Do not assume green means
compliant. The session 14 browser audit (`screens-neu-14/audit.mjs`) measures the
44px targets, tab order, focus-ring contrast, sheet trap, forced colours,
contrast mode and the 320px Burmese layout; its JSON is the evidence, not a
substitute for a real screen reader or device.

---

## 11. Before you start a session

1. Read this file top to bottom. Re-read §3 and §6 if you are touching surfaces.
2. `git switch main && git pull` — a stale base is the most common source of rework.
3. Branch `claude/neu-NN-<topic>`.
4. Change tokens, not one-off values.
5. Run `npm run check`; state what you did not verify.
6. Report against the PR template: What / Why / Files / How verified / Manual steps / Risk.
