---
name: know-how
description: Solved problems and how-tos for the macOS 1999 site, so nothing is troubleshot twice. Read it before troubleshooting anything here (maps, layout, the dev server, lint, the smaller apps; API problems point into the apis skill), and before proving a change in a real browser (headless Chrome, faking Near Me's location, checking every app still opens). Add an entry after solving anything that took troubleshooting.
---

# Know-how

This is the index of problems we've already solved. **Check here before
troubleshooting.** Find the symptom below, then read only the file it points
to. The entries live in topic files next to this one, so the index stays
short however much the list grows.

## Index

**Checking your work**: [checking.md](checking.md); one app's own check in [feature-checks.md](feature-checks.md), and the shell's (System Preferences, dark mode, the Apple menu, minimize, the Wii) in [shell-checks.md](shell-checks.md)

| Symptom or task | Entry |
|---|---|
| Check a change: what to run, canned API replies, quiet output, timing | [`npm run check`: the one command](checking.md#npm-run-check-the-one-command) |
| A check says replies were "fetched live once and saved", or an API changed shape | [`npm run check`](checking.md#npm-run-check-the-one-command): commit the saved file, or re-record with `--record` |
| Prove a change works in a real browser | [Proving a change in a real browser](checking.md#proving-a-change-in-a-real-browser) |
| Check every app still opens after a shared change | [Does every app still open?](checking.md#does-every-app-still-open) |
| Check the windows, Camera, Safari, Pokémon or Music volume still work | [Do the windows and the smaller apps still behave?](checking.md#do-the-windows-and-the-smaller-apps-still-behave) |
| Check Finder: folders, Back and Forward, the info pane, documents, projects opening their apps, as List | [Does Finder still work?](feature-checks.md#does-finder-still-work) |
| Check Field Guide's New Species (Search Species' 📅 gallery): newest first by date, tab counts, Named in, the 📅 \| 🎲 toggle, the inspector (its fit on the screen, the paper's link) and Back, dark, the Wii | [Does Field Guide's New Species still work?](feature-checks.md#does-field-guides-new-species-still-work) |
| Check NASA News's sidebar: past days, scrolling, search, dates | [Does NASA News's sidebar still work?](feature-checks.md#does-nasa-newss-sidebar-still-work) |
| Check Pokémon's forms: Megas and Gigantamax in the line, Other forms, live spot-checks | [Do Pokémon's forms still work?](feature-checks.md#do-pokémons-forms-still-work) |
| Check System Preferences: every setting, reloads, uploads, Restore Defaults, storage blocked, sizes | [Does System Preferences still work?](shell-checks.md#does-system-preferences-still-work) |
| Check dark mode: System following the computer live, Light and Dark, the first paint, reloads, the Appearance tiles | [Does dark mode still work?](shell-checks.md#does-dark-mode-still-work) |
| Check the Apple menu: opening and closing, the keyboard, every row, Sleep, Restart, the phone | [Does the Apple menu still work?](shell-checks.md#does-the-apple-menu-still-work) |
| Check Planes: the map, the chosen plane's panel, Follow, What's overhead?, the Spotter's Log, refreshing, place search, Find a Plane | [Does Planes still work?](feature-checks.md#does-planes-still-work) |
| Check minimize: apps keep their state, the Dock's tiles and triangles, Dock clicks, the Scale effect, the window buttons, the phone | [Does minimize still work?](shell-checks.md#does-minimize-still-work) |
| A playing `<audio>` barely moves in headless Chrome, Music has no `<audio>`, a check comes out dark, or a double-click never arrives | [Does minimize still work?](shell-checks.md#does-minimize-still-work), lessons |
| Check the Wii theme: choosing it, the HOME Menu, the grid with mouse, keys and touch, channels full screen, state kept, back to the Mac, reloads, dark, the phone | [Does the Wii theme still work?](shell-checks.md#does-the-wii-theme-still-work) |
| Check the Wii's Settings: the list and its pages (arrows, keys, a swipe), each setting's page, Back and the focus, Restore Defaults, dark, a phone upright and on its side | [Does the Wii's Settings still work?](shell-checks.md#does-the-wiis-settings-still-work) |
| A finger slide in a check lights nothing past the first touch, or closing a menu on pointerdown leaves the focus on `<body>` or presses what was behind it | [Does the Wii theme still work?](shell-checks.md#does-the-wii-theme-still-work), lessons |
| A highlight or colour looks missing in a screenshot | [Does the Apple menu still work?](shell-checks.md#does-the-apple-menu-still-work), lessons |
| Find text too faint to read, in dark or light; what's left over | [Is any text too faint to read?](checking.md#is-any-text-too-faint-to-read) |
| "reading '_leaflet_pos'" after a map closes | [maps-and-layout.md](maps-and-layout.md#cannot-read-properties-of-undefined-reading-_leaflet_pos) |
| Planes says the plane data isn't answering, but only in dev | [Planes says the plane data isn't answering, in dev only](checking.md#planes-says-the-plane-data-isnt-answering-in-dev-only) |
| Nothing works on the port the preview reported | [The dev server isn't on the port the preview says](checking.md#the-dev-server-isnt-on-the-port-the-preview-says) |
| `npm run lint` reports a problem | [`npm run lint` fails](checking.md#npm-run-lint-fails) |

**APIs and backends**: their own skill now, **`apis`**, one file per service
(setup, limits, known issues, a live probe). The symptoms we've solved:

| Symptom or task | Where |
|---|---|
| "Failed to fetch", "Could not load this specimen", or a page of Unknown badges | `apis` skill, `inaturalist.md` (rate limits) |
| A UI piece never appears because its field is always empty | `apis` skill, `inaturalist.md` (a field always empty) |
| A test script gets 403 or 429 | `apis` skill, `inaturalist.md` and `wikipedia.md` |
| Music logs "Guest fetch error" in dev, or the backend says `No module named 'fastapi'` | `apis` skill, `spotify.md` |
| NASA News shows an error, loads forever, or shows a NASA logo titled "NASA Science" | `apis` skill, `nasa.md` |
| Safari says "No results found" for a real search | `apis` skill, `brave-search.md` |

**Maps and layout**: [maps-and-layout.md](maps-and-layout.md)

| Symptom or task | Entry |
|---|---|
| A window drag or resize stops a little short of where the pointer was let go | `system-map` skill, `windows.md`, section 2 (the frame comes from the release) |
| `TypeError … '_leaflet_pos'` | [Leaflet throws `_leaflet_pos` after the map closes](maps-and-layout.md#leaflet-throws-_leaflet_pos-after-the-map-closes) |
| A map is part grey after a resize or after being hidden | [A map is half grey or the wrong size](maps-and-layout.md#a-map-is-half-grey-or-the-wrong-size-after-a-resize-or-being-hidden) |
| A map gets wider with its window but no taller | [A map stays small when the window is made big](maps-and-layout.md#a-map-stays-small-when-the-window-is-made-big) |
| The window's resize handle is covered, or shows only as slivers | [The window's resize handle is hidden behind an app](maps-and-layout.md#the-windows-resize-handle-is-hidden-behind-an-app) |
| Buttons in a row jump by a pixel when one appears | [A row of buttons shifts by a pixel](maps-and-layout.md#a-row-of-buttons-shifts-by-a-pixel-when-one-appears) |
| One app's CSS restyles other apps, or a CSS change needs proving | [Every button changed when one app's CSS changed](maps-and-layout.md#every-button-on-the-site-changed-when-one-apps-css-changed) |
| Something sits past the edge of the 400px window | [A bar's right end is cut off](maps-and-layout.md#a-bars-right-end-is-cut-off-in-the-400px-window) |
| A row wider than its box is cut off on the left, and won't scroll there | [The left end of a centred row](maps-and-layout.md#the-left-end-of-a-centred-row-cant-be-scrolled-to) |
| An icon drawn with `::before`/`::after` is bigger than its box | [A CSS-drawn icon is bigger than its box](maps-and-layout.md#a-css-drawn-icon-is-bigger-than-its-box) |
| Pale text on a pale chip, error box or tooltip in dark | [Text on a pale chip is unreadable in dark mode](maps-and-layout.md#text-on-a-pale-chip-or-box-is-unreadable-in-dark-mode) |
| A disabled button's text isn't grey any more | [A disabled button's text stopped looking greyed](maps-and-layout.md#a-disabled-buttons-text-stopped-looking-greyed) |
| A screenshot diff shows thin lines along the desktop photo's edges | [The desktop photo changed by a hair](maps-and-layout.md#the-desktop-photo-changed-by-a-hair-when-nothing-should-have) |
| A dialog runs off the top or bottom of a phone's screen, but fits in headless Chrome | [A dialog runs off a phone's screen](maps-and-layout.md#a-dialog-runs-off-the-top-and-bottom-of-a-phones-screen) |
| A black emoji (🐾, 🕷️) vanishes in dark mode | `design` skill, `dark-mode.md`, section 3 (a halo in dark only) |

**The smaller apps**: [apps.md](apps.md)

| Symptom or task | Entry |
|---|---|
| The webcam stays on after Camera closes, or a stream won't stop | [The webcam stays on](apps.md#the-webcam-stays-on-after-camera-closes) |
| Pokémon blames the wifi for a misspelled name | [Pokémon says "turn off wifi"](apps.md#pokémon-says-turn-off-wifi-for-a-misspelled-name) |
| Changing a Music setting disconnects the Premium player | [Music's volume and the player](apps.md#changing-musics-volume-would-disconnect-the-premium-player) |
| `tsc` says a file name "differs from already included file name … only in casing" | [Two files whose names differ only by capitals](apps.md#two-files-whose-names-differ-only-by-capitals) |
| A guest preview won't start ("play() request was interrupted"), or the end of a clip skips several tracks | [Music's guest previews](apps.md#a-guest-preview-wont-start-or-the-end-of-a-clip-skips-several-tracks) |

**Answered elsewhere** (these have their one home in another file):

| Symptom | Where |
|---|---|
| A Field Guide tab, or All Species, is missing species | `field-guide` skill, sections 3 and 4 (`Animalia` means "other animals") |
| A spot-check gives the wrong status for a well-known species | `field-guide` skill, section 3 (autocomplete can return a "complex") and section 6 |
| The Wikipedia summary is about the wrong thing | `field-guide` skill, section 4 (the Wikipedia guard) |

## Scripts in this folder

`npm run check` (`scripts/check.mjs`) runs the `*-check.mjs` ones for you,
picked from what changed. Run one by hand with
`node .claude/skills/know-how/<script> <appUrl> <outDir>`.

| Script | What it does |
|---|---|
| `cdp.mjs` | Headless Chrome helper for browser checks, with canned API replies, `settle()` and opt-in screenshots (see `checking.md`) |
| `fixtures/` | The canned API replies, one gzipped file per check (`npm run check -- --record <check>` remakes one) |
| `smoke-check.mjs` | Opens every dock app at desktop and phone width; fails on any page error |
| `window-check.mjs` | Drags, resizes, minimizes and maximizes windows; checks phone fit (`checking.md`). Minimize itself: `minimize-check.mjs` |
| `app-check.mjs` | Camera, Safari, Pokémon and Music volume (`checking.md`) |
| `planes-check.mjs` | Planes with a made-up sky: markers, shapes, the panel with its photo and its route test, gliding, refreshing, quiet while minimized, place search, Near Me, Find a Plane and Spotter's Picks (`feature-checks.md`) |
| `nasa-check.mjs` | NASA News's sidebar at three sizes (`feature-checks.md`) |
| `finder-check.mjs` | Finder at three sizes: folders, Back and Forward, the info pane, documents, projects opening their apps, as List (`feature-checks.md`) |
| `new-species-check.mjs` | Field Guide's New Species (📅 Newly named) in the window, maximized, on a phone, in dark and under the Wii: order, tab counts, Named in, the toggle, contrast, the inspector and Back (`feature-checks.md`) |
| `pokemon-forms-check.mjs` | Pokémon's Megas, Gigantamax and Other forms at three sizes, with spot-checks (`feature-checks.md`) |
| `style-diff.mjs` | Snapshots every button's computed style, to diff before and after a CSS change (`maps-and-layout.md`) |
| `app-shots.mjs` | Before-and-after screenshots of every app on a laptop and a phone, with a pixel diff; `--settings` shoots with a setting on (`{"os":"wii"}`: every channel full screen), `--scheme dark` fakes a dark computer (`design` skill, section 4) |
| `preferences-check.mjs` | System Preferences: every setting, reloads, the early script, uploads, Restore Defaults, blocked storage, sizes (`shell-checks.md`) |
| `dark-mode-check.mjs` | Dark mode: System following the computer live, Light and Dark, the first paint, reloads, Graphite, Restore Defaults, the Appearance tiles (`shell-checks.md`) |
| `contrast-scan.mjs` | Every app's text against what's behind it, the Apple menu and the windows it opens too (or, under the Wii, its menu, channel screen and HOME Menu), in dark or light, with the failures listed (`checking.md`) |
| `load-timing.mjs` | How fast a first visit draws the desktop on broadband, good 4G and slow 4G, and how many kB came down; run it on a build or the live site, not the dev server (`system-map` skill, `themes.md`, **Loading themes on demand**) |
| `apple-menu-check.mjs` | The Apple menu: mouse, keyboard and touch, every row, `showApp`, Sleep, Restart, the phone, and screenshots in each look (`shell-checks.md`) |
| `minimize-check.mjs` | Minimize: state kept, Music, Camera, Field Guide's map, the Dock's tiles and triangles, Dock clicks, the Scale effect, double-click, the window buttons, the phone; pass/fail only (`shell-checks.md`) |
| `wii-check.mjs` | The Wii theme: choosing it, the HOME Menu, the grid with mouse, keys and touch, channels full screen, state kept and Reset, the round buttons, back to the Mac, the reload before React, dark and Graphite, the phone; pass/fail only (`shell-checks.md`) |
| `wii-settings-check.mjs` | System Preferences as the Wii's Settings: its pages, each setting, Back, Restore Defaults, dark, a phone both ways up; pass/fail only (`shell-checks.md`) |

## Adding an entry

Add one when the fix took a wrong first theory, a check you had to build, or
a tool that misbehaved. Skip routine fixes.

1. **Before writing, check the fact has no home already.** Data facts about
   the Field Guide belong in the `field-guide` skill, and how the site is
   built belongs in `system-map`. If the home is elsewhere, add only an
   **Answered elsewhere** row here.
2. **Pick the topic file that fits.** Start a new one (say, `pokemon.md`) for
   a new area, or when a file passes about 10 entries or 300 lines.
3. **Write the entry under a heading named for the symptom** as Alex would
   describe it, not after the code. Use four short parts: **Symptom**,
   **Cause**, **Fix**, **Check**. Name the files and commands, and add the
   date.
4. **Add a row to the index above**, linking to the heading.
5. **Rewrite an entry that turns out wrong.** Don't add a second one beside
   it.
6. **Keep reusable scripts in this folder**, never in the scratchpad, which
   is deleted after the session. The 2026-11-09 browser tests were lost that
   way; only `cdp.mjs` was recovered.
7. **Write down how to get a number, not the number.** Counts (tests, lint
   errors, lines) go stale. Give the command, or a dated snapshot.
