# OS themes: their tokens

Part of the `design` skill. The index is in `SKILL.md`. What a theme is, its
shell and how to add one: the `system-map` skill, `themes.md`.

An OS theme (the `os` setting, `data-os` on `<html>`) dresses the whole site
as another system. Every app is built from tokens, so a theme changes apps
by changing token values, never by styling an app.

## Contents

1. [Its token file](#1-its-token-file)
2. [What to change, what to leave](#2-what-to-change-what-to-leave)
   - [Its font](#its-font), [its controls](#its-controls),
     [pointers](#pointers), [tokens of its own](#tokens-of-its-own)
3. [Its chrome's stylesheet](#3-its-chromes-stylesheet)
4. [Proving it](#4-proving-it)

## 1. Its token file

`src/styles/os/<id>.css`, imported in `main.tsx` right after `tokens.css`.
The design check holds every file there to three rules (`checkOsTokens` in
`scripts/design-check.mjs`):

- everything is inside `@layer tokens`, under a selector starting
  `:root[data-os="<id>"]`;
- only custom properties: no styling of an element or an app;
- no keyframes (motion belongs to the chrome's stylesheet).

The one thing allowed before `@layer tokens` is an `@import` of its font
([Its font](#its-font)).

`:root[data-os="…"]` outranks the plain `:root` in `tokens.css`, so the
theme's values win over the Mac's, and an app needs no change.

## 2. What to change, what to leave

**Change** the values that make the system's look: fonts, corners, the
`--blue-*` ramp (selection, Aqua buttons, progress bars and highlighted rows
all follow it), the platinum gradients, and roles like `--color-chrome` and
`--color-desktop`.

**Leave alone** whatever dark mode changes: the tones, faces, tints, shadows
and the roles in dark mode's blocks (`dark-mode.md`). The dark blocks have the
same rank as a theme's, so a theme that set one would beat dark mode, and its
apps would stay light in the dark. Build a theme's values from tones and
faces instead (the Wii's gradients are `--face-*`, its chrome `--tone-97`),
and dark mode works on top for free.

**Graphite**: scope a theme's blue ramp with
`:not([data-highlight="graphite"])`, so Graphite's greys still win.

**White text on the ramp**: keep `--blue-600` and deeper at 4.5:1 or better
against white, as the Mac's are; buttons, menus' highlighted rows and title
bars put white text there. The gradients that carry white text must reach
4.5:1 halfway down, where the text sits (`decisions.md`, 14): the Mac's
`--gradient-aqua` runs 450 to 800 and its `--gradient-titlebar` 500 to
700; the Wii's lighter ramp needs 500 to 900 and 600 to 700.

### Its font

A theme that brings a font imports it at the top of its token file, from
`@fontsource` (installed with npm, so it is served with the site), one
subset per line: the Wii takes M PLUS Rounded 1c's `latin-400`,
`latin-700`, `latin-ext-400` and `latin-ext-700`. Then it names the font
first in `--font-system` and `--font-body`, with system fonts after it for
the moment before it loads. A browser fetches a face only when text uses
it, so nobody downloads a theme's font until they choose the theme. Take
only the subsets and weights it needs: the whole family is 126 faces.

### Its controls

The **Controls** group in `tokens.css` is what a plain button, the kit's
main-action button (`mac-button-primary`) and its field (`mac-field`) are
made of, plus the scroll bars. Each is the Mac's own value by name
(`--radius-button: var(--radius)`), so the Mac looks exactly as before. A
theme sets them to give every app its controls' shape:

| Token | Mac | Wii |
|---|---|---|
| `--radius-button` | `--radius` | a pill |
| `--shadow-button-hover` | `--shadow-button` (no change) | a blue ring and glow |
| `--gradient-button-primary`, `-pressed` | Aqua | platinum, white |
| `--color-button-primary-text`, `-edge` | white on Aqua, deep blue edge | `--color-accent-text`, a blue rim |
| `--shadow-button-primary-text` | `--shadow-text-dark` | none |
| `--radius-field` | `--radius-xs` | `--radius-lg` |
| `--shadow-field-focus` | `--shadow-inset` (no change) | plus a blue glow |
| `--scrollbar-color`, `--scrollbar-width` | `auto` (the browser's own) | light blue, thin |

An app that draws a button its own way keeps its look under every theme;
that is by design. Leave `--scrollbar-*` at `auto` unless the theme wants
its own: Chrome ignores an app's `::-webkit-scrollbar` (Terminal's) once
either is set.

### Pointers

Pointers are tokens too: `--cursor-default`, `--cursor-pointer`,
`--cursor-grab` and `--cursor-grabbing` are the system's own in
`tokens.css`, and every stylesheet uses them (the design check fails a bare
`cursor: pointer`). A theme sets them to its own pictures, each with a
hotspot and the keyword as a fallback: `url('/wii-hand.svg') 11 1,
pointer`. Leaflet sets its own pointers on its maps, so Field Guide and
Planes point them at the tokens beside their other Leaflet rules. Keep a
pointer at 32px or smaller: Chrome hides a bigger one where it would cross
the browser's own bars.

### Tokens of its own

A theme may add a token only it sets, with a fallback where it is used:
`--os-frame-bottom` (how far above the bottom a full-screen app stops;
`var(--os-frame-bottom, 0px)` in `Window/styles.css`). `--radius-pill` came
in with the Wii and is shared, in `tokens.css`.

## 3. Its chrome's stylesheet

A theme's own parts (the Wii Menu) are like an app: a stylesheet in
`src/components/OS/<Name>/`, its prefix in `PREFIXES` in the check, its own
palette at the top of its root class (`.wii-shell`), and `light-dark()` for
a palette colour that needs a dark twin (`dark-mode.md`, section 3). Its
keyframes carry its prefix, and reduced motion stills them. A Settings
screen of its own (`themes.md`, step 5) is the same: the Wii's is
`WiiSettings.css`, with the Wii's palette and its glossy pills.

## 4. Proving it

- `npm run check -- wii` runs `know-how/wii-check.mjs`: the theme in a real
  browser, light and dark, laptop and phone.
- Open a few apps under it in light and dark and look: Field Guide, Planes,
  System Preferences and Finder use the most tokens.
- `app-shots.mjs` and `contrast-scan.mjs` take `--settings
  '{"os":"wii"}'`: they open each channel from its tile and Start, and
  shoot or scan it full screen, laptop and phone (shots) or light and dark
  (`--theme`). The scan adds the Wii Menu, a channel's screen, the channel
  bar and the HOME Menu (the `SKILL.md`, section 4).
