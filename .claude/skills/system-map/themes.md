# OS themes: the Mac and the Wii

Part of the `system-map` skill. The index is in `SKILL.md`.

## Contents

1. [What a theme is](#1-what-a-theme-is)
2. [Where it lives](#2-where-it-lives)
3. [The Wii](#3-the-wii)
4. [Adding a theme](#4-adding-a-theme)
   - [Loading themes on demand](#loading-themes-on-demand): what each
     theme costs a visitor, and when to load them only when chosen
5. [Decisions](#5-decisions)

## 1. What a theme is

An OS theme is the system the whole site dresses up as: the `os` setting,
chosen in System Preferences' **Themes** pane. Mac OS (1999) is the default;
the Wii (2006) is the second. Light and dark (`theme`) are a separate
setting and work on top of either.

A theme has three parts:

- **A shell**: its own parts round the windows (the Mac's menu bar and
  Dock; the Wii Menu). `SHELLS` in `src/components/OS/Shell.tsx`.
- **A frame**: how it draws each window, `window` (a Mac window) or
  `fullscreen` (one app at a time fills the screen). `frame` in
  `src/components/OS/systems.ts`; `Window.tsx` draws both.
- **Tokens**: the values the whole site takes on, in
  `src/styles/os/<id>.css`. Every app builds from tokens, so every app
  follows with no change of its own (the `design` skill, `os-themes.md`).

**Switching keeps every app as it was.** `Shell` always draws two
children at the same two places: the theme's chrome, then `WindowLayer`.
Only the chrome is swapped, so React keeps every window and its app
mounted: Music keeps playing, Terminal keeps its history, Preferences stays
on its pane. Inside a window, `.window-content` keeps its place among the
children whatever the frame (a title bar left out leaves a hole), for the
same reason. A change that moves the windows elsewhere in the tree would
remount every app on a theme change; don't.

## 2. Where it lives

| File | Holds |
|---|---|
| `src/components/OS/systems.ts` | `SYSTEMS`: each theme's id, name, year, one-line blurb, `frame`, and `hidesPanes` (System Preferences panes that do nothing under it). Pure; `settings.ts` takes `CHOICES.os` from it |
| `src/components/OS/Shell.tsx` | `SHELLS`: each theme's chrome component, root class and root style (the Mac's desktop picture). The screen everything sits on. `App.tsx` draws it |
| `src/components/Window/WindowLayer.tsx`, `layer.ts` | Every window, in the theme's frame. `frontWindow` and `isHidden` (tested): full screen hides every window but the front one |
| `src/components/Window/Window.tsx`, `styles.css` | The two frames. `.window-fullscreen` fills the screen down to `--os-frame-bottom`; `.window-hidden` is out of sight but mounted, and its app is told it is minimized (`useOwnWindow`), so Camera and Planes stop |
| `src/components/Desktop/`, `Dock/` | The Mac's chrome: `Desktop.tsx` is the menu bar, the Dock and the Apple menu's alerts; `Shell` draws the desktop picture round them |
| `src/components/OS/Wii/` | The Wii's chrome (section 3) |
| `src/styles/os/<id>.css` | A theme's tokens, and its font if it brings one (`@import`ed at the top), imported in `main.tsx` after `tokens.css` |
| `src/components/OS/pictures.ts` | `PICTURES`: each theme's little CSS picture for the Themes pane, drawn in the theme's own folder (`Mac/MacPicture.tsx`, `Wii/WiiPicture.tsx`, each with its stylesheet) |
| `src/components/Apps/Preferences/panes.tsx` | `ThemesPane`: a card per theme in `SYSTEMS`, with its picture from `PICTURES` |
| `src/components/OS/settingsScreens.ts` | `SETTINGS_SCREENS`: a theme's own System Preferences screen, if it has one (the Wii's); the rest show the Mac's. Each takes `SettingsScreenProps` (the open pane, shared, so a change of theme keeps the place) and draws the settings in `Apps/Preferences/choices.ts` |

The early script in `index.html` sets `data-os` before the first paint like
any other setting, so a returning visitor's Wii never flashes the Mac first.

## 3. The Wii

| File | Holds |
|---|---|
| `WiiMenu.tsx` | The chrome: the home screen, and while a channel is open the channel bar and the HOME Menu (which belongs to the channel it was opened over, so it can't reappear over another) |
| `HomeScreen.tsx` | The Wii Menu: the grid, the clock bar, and a picked channel's own screen |
| `ChannelGrid.tsx` | The channel tiles, and what lights one: the mouse, the focus, or a finger sliding across the grid |
| `ChannelPreview.tsx` | A channel's own screen: its banner big, zooming out of its tile, with Wii Menu and Start |
| `ClockBar.tsx` | The bar along the bottom: the round Wii button (System Preferences), the clock and date (following the clock settings), and the letter button (Finder's About Me, through `Finder/useShowDocument.tsx`) |
| `ChannelBar.tsx` | The bar under an open channel: its name, and the HOME button (a round house, as on the Wii Remote; "HOME Menu" to a screen reader) |
| `HomeMenu.tsx` | Wii Menu, Reset (Close Page for a document), Close, and every open channel to jump to |
| `WiiSettings.tsx`, `WiiSettings.css` | System Preferences as the console's Settings (below) |
| `channels.ts` | Which apps are channels, the empty slots, which windows go home (tested) |
| `banners/` | Each channel's banner (below) |
| `glyphs.tsx` | The house, envelope, cross and page, drawn so a phone never makes them emoji |
| `Wii.css`, `banners/banners.css` | Its styles; its own palette, `light-dark()` where it needs a dark twin |
| `public/wii-hand.svg`, `wii-hand-open.svg`, `wii-hand-grab.svg` | The pointers, original drawings with player one's "1": pointing (everywhere), open (a map that can be dragged) and closed (while it is). `src/styles/os/wii.css` hands them to every app through the `--cursor-*` tokens (the `design` skill, `os-themes.md`) |

How it behaves:

- **The home screen shows while no window does**: every window minimized,
  or none open. A channel is simply the front window, full screen. "Wii
  Menu" in the HOME Menu minimizes every showing window, so apps keep their
  state and show as minimized tiles if you switch back to the Mac.
- **Channels** are every Dock app but System Preferences (the round Wii
  button, as the console's settings were) and the Trash, in Dock order, then
  grey empty slots to fill out a page of 12 (4 by 3; 3 by 4 on a tablet; 2
  wide and scrolling on a phone). A new app is a channel with no change. A
  small blue light marks a channel with a window open.
- **Banners**: `banners/ChannelBanner.tsx` picks each app's banner from
  `BANNERS` (one file each: `FinderBanner.tsx`…), or `IconBanner` (the
  icon and name) for an app with none. Each fills its box, a size
  container, so it draws the same at tile size and big on the channel's own
  screen. `lit` plays a livelier one; `motion.ts` speeds a running
  animation up without a jump (`useQuickened`), types (`useTyped`) and
  counts (`useCounter`). NASA's and Pokémon's are live, loaded once a page
  load and shared by the tile and the preview (`live.ts`, tested): today's
  picture (its own starry sky on a video day or a failure), and a random
  sprite with no API call. Size a banner's children in cq units, never its
  root: a cq unit on the root measures the grid, not the banner (the
  Terminal's text once came out enormous). Original drawings only: the
  Planes airliner is SVG, the Camera lens and the leaves are CSS.
- **Lit**: under the mouse (pointerenter, not touch), the focus, or a finger
  sliding over the grid (touchmove and `elementFromPoint`, so it follows
  the finger even while the grid scrolls), with a tiny vibration where the
  phone allows, as the Wii Remote rumbled. A lit tile grows, its ring glows
  blue and a shine sweeps across it.
- **An open channel** fills the screen down to the channel bar
  (`--os-frame-bottom`, 52px, in `src/styles/os/wii.css`). The bar sits
  under the app, never over it, so it covers none of an app's own controls.
- **System Preferences is the Wii's Settings** (`WiiSettings.tsx`): a
  title band, then big buttons four to a page, each a setting with its
  choice, between arrows (the arrow keys and a sideways swipe turn the
  page too). A setting opens a page of big choices, the chosen one lit
  with a blue lamp, applying at once; Back goes to the list, the focus on
  the button pressed. Restore Defaults asks first. The list has no way
  home of its own: HOME is that. It leaves out the desktop picture and
  the Dock (`hidesPanes`). Graphite still greys the Wii's blue: its ramp
  is scoped `:not([data-highlight="graphite"])`.
- **Motion**: the home screen settles in, tiles glow and shine, a channel's
  screen zooms out of its tile, the bars slide in, the HOME Menu's buttons
  pop. Reduced motion stills the Wii's own parts and the banners.

`know-how/wii-check.mjs` proves all of this in a real browser, and
`wii-settings-check.mjs` the Settings screen in depth (know-how,
`shell-checks.md`).

## 4. Adding a theme

Everything a theme is lives in its own files: its tokens and font in
`src/styles/os/<id>.css`, its chrome and picture in
`src/components/OS/<Name>/`. Beyond those it takes one line each in
`SYSTEMS`, `SHELLS`, `PICTURES` and `main.tsx` (and `SETTINGS_SCREENS` if
it lays out Settings its own way), and nothing in any app.

1. **Register it**: a line in `SYSTEMS` (`systems.ts`). The setting, its
   validation and the early script pick it up with no other change.
2. **Its tokens**: `src/styles/os/<id>.css`, inside `@layer tokens`, every
   rule under `:root[data-os="<id>"]`, custom properties only (the design
   check fails anything else); import it in `main.tsx` after `tokens.css`.
   Change the palette, fonts, corners and face-built gradients; leave the
   tones, shadows and roles dark mode changes alone, and dark mode works on
   top for free (the `design` skill, `os-themes.md`). Give its controls
   their own shape with the Controls tokens. A font of its own goes at the
   top of the file as an `@import` from `@fontsource`, so it is served with
   the site and downloaded only when the theme is on. Set
   `--os-frame-bottom` if its full-screen frame stops above a bar.
3. **Its chrome**: a component in `src/components/OS/<Name>/` with its own
   stylesheet, its prefix added to `PREFIXES` in `scripts/design-check.mjs`;
   then a line in `SHELLS` (`Shell.tsx`; TypeScript fails the build until
   there is one). A full-screen theme needs a way home (the Wii's HOME
   button) and a home screen for when no window shows (`frontWindow`).
4. **Its picture** in the Themes pane: `<Name>Picture.tsx` and its
   stylesheet in its folder (the stylesheet's prefix in `PREFIXES`), and a
   line in `PICTURES` (`OS/pictures.ts`; TypeScript insists). It fills the
   card's frame, `position: absolute; inset: 0`.
5. **Its Settings screen**, if it wants its own (the Mac's shows
   otherwise): a component in its folder taking `SettingsScreenProps`,
   drawing `settingsFor(os)` from `Apps/Preferences/choices.ts` so every
   setting reaches it, and a line in `SETTINGS_SCREENS`
   (`OS/settingsScreens.ts`). `WiiSettings.tsx` is the example.
6. **Prove it**: a browser check like `wii-check.mjs`, with a row in
   `RULES` in `scripts/check.mjs`; at 400×300 where it frames windows,
   maximized, on a phone, light and dark.
7. **Keep Finder's notes true**: the macOS 1999 and System Preferences
   projects in `finderFiles.ts` name the themes.

### Loading themes on demand

Today every theme's chrome comes down with the site, chosen or not.
Measured on 2026-12-06 (`know-how/load-timing.mjs`, the live site, median
of 3, no cache):

| Connection | Desktop drawn | Each more theme the Wii's size |
|---|---|---|
| Broadband (50 Mbps) | 0.47 s | about +8 ms |
| Phone on good 4G (9 Mbps, CPU 4× slower) | 0.69 s | about +41 ms |
| Phone on slow 4G (1.6 Mbps, CPU 4× slower) | 1.83 s | about +115 ms |

- **A Wii-sized theme costs every visitor about 18 kB gzipped**: its
  chrome's JavaScript (6.5 kB) and its stylesheets (11.9 kB, 7.4 kB of it
  the banners). Its font and pointer pictures come down only while it is
  on.
- **The cost grows in a straight line**, one theme's worth per theme, not
  faster: themes don't load each other. React (59 kB) and Leaflet (43 kB)
  are the big pieces, whatever the theme count.
- **The fix, when it is time:** `React.lazy` for each theme's shell in
  `SHELLS`, so its chrome and the stylesheets it imports load only when it
  is chosen. Its tokens (`src/styles/os/<id>.css`) stay in the main bundle,
  because the early script in `index.html` sets `data-os` before React and
  the first paint needs them. That leaves about 1 kB a theme for everyone.

**Not yet** (Alex, 2026-12-06): at two themes the saving is too small to
be worth the extra moving part. Look again when the next theme is added.

## 5. Decisions

All 2026-12-05.

- **A theme, not an app** (Alex). A Wii app in a Mac window would have been
  a launcher inside a window; a theme changes the whole site.
- **The setting is `os`, not `theme`**: `theme` is already light and dark.
  The pane is called Themes, as Mac OS 8.5's Appearance control panel's tab
  was.
- **Apps survive a theme change** (section 1), in both directions.
- **"Wii Menu" keeps channels running**, unlike the console, so nothing is
  lost; Reset is how to start one fresh.
- **The HOME button sits in a bar under the app**, not floating over it, so
  it never covers an app's controls (Music's volume, Planes' panel). Alex
  asked for a HOME button at the bottom right; it is. Just the round house,
  no "HOME" label (Alex, 2026-12-06).
- **Fingers light tiles too** (Alex): the hover animations play as a finger
  slides across the grid on a phone.
- **Original art only.** The hand pointers, the banners and the glyphs are
  drawn here; no Nintendo logos, Miis, channel art or music. Calling it
  "Wii" is fine for this personal project (Alex). The hands follow the
  console's style (white, a blue outline, a "1") from a picture Alex sent,
  but are drawn from scratch, not taken from the ripped sprites
  (2026-12-06).
- **M PLUS Rounded 1c for the Wii's type** (Alex, 2026-12-06). The
  console's own, FOT-Rodin NTLG, is a paid Fontworks face; M PLUS Rounded
  1c (OFL-1.1) is the closest free match, with a real bold (Hiragino Maru
  Gothic, the fallback on a Mac, has none). It is served with the site from
  `@fontsource/m-plus-rounded-1c`: Latin and Latin Extended, regular and
  bold, about 116 KB, fetched only while the Wii is on.
- **Each theme lays out Settings its own way** (Alex, 2026-12-06), as
  the system it dresses up as did: the Wii's are big buttons four to a
  page, not the Mac's Show All. The settings stay in one list
  (`choices.ts`), so a new setting reaches every theme's screen.
- **No Wii Menu button in Settings** (Alex, 2026-12-06): the channel
  bar's HOME button is already the way home; Back stays on a setting's
  page, since it goes somewhere HOME can't.
- **The apps turn Wii through tokens alone** (Alex, 2026-12-06): plain
  buttons are white pills that glow blue under the pointer, the main
  action is the Start pill, fields are rounder and glow while typed in,
  scroll bars are thin and light blue. No app was restyled; a button an app
  draws its own way keeps its look.
