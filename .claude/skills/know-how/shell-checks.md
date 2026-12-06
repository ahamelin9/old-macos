# Know-how: checking the shell

Part of the `know-how` skill. The index is in `SKILL.md`. Each entry is a
browser check for a part of the shell every app shares: System Preferences,
dark mode, the Apple menu, minimize, the Wii theme and its Settings. One app's own checks
are in [feature-checks.md](feature-checks.md). How to run any of them, and
the checks every change needs, are in [checking.md](checking.md). Day to day
they run through `npm run check`, with canned API replies and no
screenshots; "against live" below means a run with `--live` or `--record`,
and the screenshots each one "saves" are taken only with `--shots`
(`CHECK_SHOTS=1`).

## Does System Preferences still work?

*2026-11-15*

```bash
node .claude/skills/know-how/preferences-check.mjs http://127.0.0.1:5199 <outDir>
```

Run it from the repo root (it uploads `public/mac-os-background.jpg`). It
makes no outside requests and takes about a minute. Its header lists every
check: each setting changes what it should, at once and in a window already
open; each survives a reload, and the early script had set it before React
drew; an upload is shrunk to a 2560px JPEG in IndexedDB and survives a
reload; a text file, a 26 MB file and a broken picture are turned away;
Remove Picture, Restore Defaults, its Cancel and Escape; the site loads with
the defaults when localStorage and IndexedDB throw; and the window at
400×300 (also at Larger), maximized, at its 300px minimum and on a 390px
phone, with the Dock still fitting. Run it after any change to settings,
`tokens.css`'s Settings block, the Dock or the Desktop.

Lessons from writing it:

- **The Dock eases to a new size over 0.2 s**, so read its size about
  half a second after a change, not at once.
- **Seed or block storage before the page's own scripts**, with
  `Page.addScriptToEvaluateOnNewDocument` and a reload. Blocking is
  `Object.defineProperty(window, 'localStorage', { get() { throw … } })`,
  which is what some private windows do.
- To prove the early script ran before React, record `<html>`'s attributes
  from a MutationObserver the moment `<body>` appears.
- `DOM.setFileInputFiles` picks a file without the dialog, and Chrome takes
  its type from the extension, so `huge.jpg` full of zeros tests the size
  limit.
- The phone Dock leaves System Preferences out, so the check opens it 800px
  wide, then narrows the screen to 390px.
- For screenshots with a setting on, `app-shots.mjs` takes `--settings`
  (the `design` skill, section 4).

## Does dark mode still work?

*2026-11-15*

```bash
node .claude/skills/know-how/dark-mode-check.mjs http://127.0.0.1:5173 <outDir>
```

About a minute, no outside requests. Its header lists the checks: a first
visit on a dark computer is dark as soon as the styles load, before React
draws and with nothing saved; System follows the computer both ways with no
reload; Light and Dark override it; the choice is saved, survives a reload
and is dark again before React; Graphite turns dark title bars grey; Restore
Defaults and an older save without a theme give System; and the
Appearance pane's three tiles fit at 400×300, at Larger and on a phone. Run
it, then the contrast scan (next), after any change to the dark blocks in
`tokens.css`, the early script or the Appearance pane. How dark mode works:
the `design` skill, `dark-mode.md`.

Lessons from writing it:

- **`launch` fakes a light computer** (`cdp.mjs`). Fake a dark one with
  `Emulation.setEmulatedMedia({ features: [{ name: 'prefers-color-scheme',
  value: 'dark' }] })`. Changing it on an open page re-matches the media
  query at once, which is how the check proves System follows live; it
  marks the page first to show there was no reload.
- **In dev, Vite adds the CSS from JavaScript**, so "the first paint" is
  the moment `tokens.css` arrives. The check records the theme from a
  MutationObserver set up with `Page.addScriptToEvaluateOnNewDocument`,
  the first time `--color-surface` has a value. The built site links its
  CSS in `<head>`, so it is dark even sooner there.

## Does the Apple menu still work?

*2026-11-15*

```bash
node .claude/skills/know-how/apple-menu-check.mjs http://127.0.0.1:5173 <outDir>
```

About a minute and a half, no outside requests. It drives the menu with real
mouse, key and touch events; its header lists every check: the 🍎's roles,
opening and closing (click, click again, outside, Escape), the keyboard,
About This Mac's specs (and that reading them sends and saves nothing), System
Preferences… twice giving one window, Dock Preferences… on the Dock pane,
magnification, Force Quit with a minimized window, Sleep waking on a click,
a key and a tap (and at once with reduced motion), Restart asking first and
then reloading, and the phone at 390px, also at Larger text. It saves the
open menu and About This Mac in light, dark and Graphite on a laptop and a
phone, Force Quit and the alert. Run it after any change to the menu bar,
the window manager's `showApp`, Preferences' panes or the kit's `mac-menu`.
How the menu works: the `system-map` skill, `apple-menu.md`.

Lessons from writing it:

- **A highlight that looks missing in a screenshot may be there.** The
  🍎's blue looked absent in a 2x shot viewed small; reading the pixel
  showed it was fine. Before debugging the CSS, take a clip at `scale: 4`
  (`Page.captureScreenshot` with a `clip`) or read the pixel.
- **Real keys:** `Input.dispatchKeyEvent` with `key`, `code` and
  `windowsVirtualKeyCode`; Enter needs `text: '\r'` to act like a real one.
- **Real taps:** turn on `Emulation.setTouchEmulationEnabled`, then send
  `Input.dispatchTouchEvent` touchStart and touchEnd. The page sees pointer
  events with `pointerType` "touch" and a click, so hover-only code (which
  checks `pointerType`) stays out of the way, as on a phone.
- **To prove a reload,** set a marker on `window` first and wait for it to
  vanish; `ev` throws while the page navigates, so catch and retry.

## Does minimize still work?

*2026-11-15*

```bash
node .claude/skills/know-how/minimize-check.mjs http://127.0.0.1:5173
```

About a minute, pass/fail only, no screenshots. Outside requests: Field
Guide's Near Me load (faked at Portland) and NASA's picture of the day.
Its header lists every check: a minimized window stays mounted but hidden,
inert and never the front one; Terminal's typed text, Field Guide's search and its map,
Music's playing `<audio>` and Camera's webcam through minimize and restore;
the Dock's tile (icon, label, after the divider, left of the Trash) and the
triangle; Dock clicks restoring rather than opening a second window; the
Scale effect mid-way and landing on its tile, and instant with reduced
motion; double-click; the buttons' glyphs on hover, grey in a background
window, Graphite and dark; and on a 390px touch phone, the folded tile, the
Dock fitting, and the buttons' hit boxes. Run it after any change to
`Window`, `Desktop`, `Dock` or the window context. How it works: the
`system-map` skill, `windows.md`.

Lessons from writing it:

- **Headless Chrome's audio clock barely moves without a sound card.** A
  playing `<audio>` reached 0.02s in 3s. `--disable-audio-output` plays into
  a fake sink at real speed; `--autoplay-policy=no-user-gesture-required`
  lets it start.
- **Music has no `<audio>` until a track plays**, which needs the Spotify
  backend. The check answers `/api/client_credentials` (fetch) and the
  playlist (`spotify-web-api-js` uses `XMLHttpRequest`) with canned
  replies, with the repo's own mp3 as the track's preview.
- **Headless Chrome can take the Mac's dark setting.** Grey checked in
  "light" came out dark, and `preferences-check`'s Graphite title bar
  failed. `launch` in `cdp.mjs` now pins a light computer; a later
  `setEmulatedMedia` call replaces the whole list, so keep
  `prefers-color-scheme` in it (as this check does with reduced motion).
- **A background window's buttons are grey now**, so a check reading
  `.window-close` takes the front window's:
  `.window.window-active .window-close`.
- **Near Me is a button** (`.near-me-btn`), not automatic on opening.
- **A touch screen in headless Chrome:** `Emulation.setTouchEmulationEnabled`
  plus `setEmulatedMedia` with `pointer: coarse` and `hover: none`, so the
  touch-only CSS applies.
- **A double-click on the title bar needs the pointer captured by the title
  bar.** Captured by the whole window, the click lands on the window, and
  the title bar's `onDoubleClick` never runs. Send it as two press and
  release pairs, `clickCount` 1 then 2.

- **"Minimizing shrinks it (part-way at 120ms)" can miss once under load.**
  On 2026-12-06, with all twelve checks running against the dev server on
  5173, the Scale effect hadn't begun at 120ms (1.00); `npm run check --
  minimize` and the next full run passed. Run it again before suspecting a
  change.

## Does the Wii theme still work?

*2026-12-05*

```bash
node .claude/skills/know-how/wii-check.mjs http://127.0.0.1:5199
```

About 40 seconds, pass/fail only, no screenshots. Every app opens once as a
channel, so its outside requests come from the canned replies. Its header
lists every check: the Mac by default, and choosing Wii in the Themes pane
turning the page into the Wii at once (Preferences full screen as the
Wii's Settings, still at the theme, Terminal kept with its text); the HOME Menu's Close, Escape and a
press on the dimmed channel, each handing the focus back to HOME, and its
Wii Menu; the grid (one channel per Dock app but System Preferences and the
Trash, in Dock order, empty slots to 12, 4 wide and fitting); the light
under the mouse, the focus and a finger sliding along a row; a channel's
screen with Escape, Wii Menu and Start; full screen down to the channel
bar; state kept, Reset and switching channels from the HOME Menu's band;
the Wii button (Settings, without the desktop picture or the Dock) and the
letter button (About Me.txt, Close Page); every channel opening full
screen; back to the Mac with the windows sent home as Dock tiles and
Preferences on its Themes pane; Settings' Restore Defaults; a reload with
`data-os` and the Wii's tokens on before React draws; dark and Graphite;
and a 390px phone (2 columns, scrolling, nothing past the edges, the clock
bar at its widest, the HOME Menu). Run it after any change to
`src/components/OS/`, `src/styles/os/`, `Window`, or the Themes pane and
the `os` setting. How the Wii works: the `system-map` skill, `themes.md`.

Lessons from writing it:

- **A finger slide needs small steps and a moment.** Once Chrome takes the
  slide for a pan (the page gets a `pointercancel`), each touchmove reaches
  the page a little after `Input.dispatchTouchEvent` returns, so reading
  the light at once saw nothing. The check sends six steps per tile and
  waits up to a second for the light to move. A jump of half a tile can
  land in the gap between tiles and put the light out: that is the grid
  working, not a bug.
- **Don't close a menu on pointerdown.** When pointerdown removed the HOME
  Menu, the rest of the press landed on what was behind: the mousedown
  went to `.wii-shell` and moved the focus to `<body>`, and on a phone the
  tap's click could press the app's button under the finger. It closes on
  click now. Close and Escape never had the problem; only a real mouse
  press (`clickAt`) shows it.
- **Full-screen windows have no title bar**, so the check finds a window by
  its `.window-title` on the Mac or its `aria-label` full screen (`win()`).
- **The banners' moving parts sit past their tile**, cut off by the face's
  `overflow: hidden`. "Nothing wider than the screen" clips each box by
  any ancestor narrower than the screen that clips its overflow, but not
  by the screen-wide shell, which would hide the very overflow it looks
  for.
- **`launch` waits for the Dock**, so the check starts on the Mac and, where
  it needs the Wii from the start, saves `{"os":"wii"}` and reloads,
  waiting for `.wii-grid` itself.

## Does the Wii's Settings still work?

*2026-12-06*

```bash
node .claude/skills/know-how/wii-settings-check.mjs http://127.0.0.1:5199
```

About 20 seconds, pass/fail only, with real clicks, keys and a finger. Its
header lists every check: the Wii button opening Settings, not the Mac's
Show All; the list four to a page with each choice, its dots and arrows,
and no way home but HOME; the arrows, the arrow keys and a swipe turning
the page, the focus kept on the list; a setting's page (a radio group named
by its title, the choice lit and focused, a click and the arrow keys
choosing at once, saved); Back to the right page with the focus on the
button pressed; Clock's examples with and without seconds; Theme's
pictures; Restore Defaults' Cancel; dark; every page fitting a phone
upright and on its side at Larger text; and Mac OS from the Theme page
landing on the Mac's Themes pane. Run it after a change to
`OS/Wii/WiiSettings*`, `Apps/Preferences/` or the settings.

Lessons:

- **A press "on the dimmed channel" has to miss the HOME Menu's buttons.**
  `wii-check.mjs` presses the dim behind the HOME Menu over a choice, to
  prove the press shuts the menu and clicks nothing. When Settings put
  that choice in the middle of the screen, the press landed on the HOME
  Menu's Wii Menu button and went home. It now tries the choice's corners
  for one where `elementFromPoint` is inside the menu but in no button.
