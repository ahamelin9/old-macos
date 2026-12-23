# Know-how: checking one app

Part of the `know-how` skill. The index is in `SKILL.md`. Each entry is a
browser check for one app's feature: the command, what it covers, and what
was learned writing it. The shell's checks (System Preferences, dark mode,
the Apple menu, minimize, the Wii theme) are in
[shell-checks.md](shell-checks.md). How to run any of them, and the checks
every change needs, are in [checking.md](checking.md). Day to day they run
through `npm run check`, with canned API replies and no screenshots;
"against live" below means a run with `--live` or `--record`, and the
screenshots each one "saves" are taken only with `--shots`
(`CHECK_SHOTS=1`).

## Does NASA News's sidebar still work?

*2026-11-15*

```bash
node .claude/skills/know-how/nasa-check.mjs http://127.0.0.1:5199 <outDir>
```

It drives the sidebar of past days against science.nasa.gov at
400×300, maximized and on a 390px phone, and saves a screenshot of each
step. It checks the ☰ in the heading row; that scrolling loads 20 more, one
page at a time; a picture day, an .mp4 day and a YouTube day; search, its
count, "No days match" and clearing it; the date box (1995-06-20, and the
gap day 1995-06-18); Today; and that late replies are dropped. Its header
lists every check. About 15 requests per size; run it after any change to
NASA News. When its default days are more than five pages old, pass newer
ones (`apis` skill, `nasa.md`).

Lessons from writing it:

- An IntersectionObserver reports at once whether its target is in view, so
  "scrolling loads more" needs a check that it *stops*: the script waits,
  then checks the end of the list is more than the 200px margin below view.
- A list sliding shut still covers what's under it for its 0.2 s
  transition; wait before clicking the ☰ again.

## Does Finder still work?

*2026-11-25*

```bash
node .claude/skills/know-how/finder-check.mjs http://127.0.0.1:5199 <outDir>
```

It drives Finder at 400×300, maximized and on a 390px phone: the home
folder, double-clicking into Projects, Back, Forward, ⌘[, the sidebar and
the path's steps; a project's note in the info pane (beside the items when
wide, under them when narrow); Return opening About Me.txt in its own
window, once; a project opening the real app (About This Mac, Calculator);
a link opening a new tab; and as List, remembered. Its header lists every
check. It calls no outside service. Other checks open Finder too (windows,
minimize, dark mode, Preferences, the Apple menu), so a change to its
window or sidebar can fail those first.

Lessons from writing it:

- React hears a `dblclick` or `keydown` dispatched from the page with
  `bubbles: true`, so a check can double-click an item or press Return on
  it without real mouse events.
- `window.open` is replaced in the page to record the links instead of
  opening tabs headless Chrome would leave behind.

## Does Field Guide's New Species still work?

*2026-12-06; the 📅 | 🎲 toggle and Named in the same day*

```bash
node .claude/skills/know-how/new-species-check.mjs http://127.0.0.1:5199 <outDir>
```

It drives Search Species' 📅 Newly named gallery in the 400×300 window,
maximized, on a 390px phone, maximized in dark, and full screen under the
Wii: two mode tabs, 📅 down on opening, the list newest first with a date
on every card ("Named Sep 2026", or the year alone), a count on every tab
(icons-only tabs too), a tab showing exactly its count, Named in a year
showing only that year with the counts and heading following, an empty tab
saying so, Lately bringing every one back, 🎲 drawing on the same tab
(only reptiles and amphibians, by the cards' badges) with no counts or
Named in, Birds drawing afresh (only birds), 📅 coming back on Birds,
and nothing running sideways. It measures the contrast of the date, the counts, the intro, the
toggle and Named in (4.5:1),
checks the black 🐾 has its halo in dark and none in light, and that the
inspector fits between the menu bar and the Dock (on the phone also with
the overlay shrunk, as a phone browser's bars shrink the screen).
Maximized, it also opens the inspector from a card by keyboard, with the
same date spelled out and the paper's doi.org link where there is one,
jumps to the range (neither side of the toggle down), comes Back to the
same tab with the inspector open, and leaves a tracked species with 📅. Its
header lists every check. The list is the site's own file; the inspector's
and the draw's iNaturalist and Wikipedia replies are canned. Any Field Guide change runs
it, with the smoke check.

Lessons from writing it:

- A contrast check has to look at the closed tabs, not only the open one:
  the first tab counts were a lighter grey that passed on the open tab's
  flat face and failed (3.6:1) on the closed tabs' gradient. The check
  judges a gradient by its worst stop.
- Leave the check on a tab other than All before measuring, so All's count
  is measured closed.
- The 🎲 draw picks random groups and pages, so its requests never repeat
  and replay could never find them: the check seeds the page's
  `Math.random` before pressing 🎲. Each size still draws its own pages
  (the order of earlier random calls differs), so the first run saves a
  set per size; after that it replays.
- To start a size under the Wii or in dark, write the setting
  (`macos-1999-settings-v1`) to localStorage and `Page.reload`, then wait
  for the Dock or the Wii's tiles.
- A fit check at phone size passed on the inspector that overflowed Alex's
  phone: headless Chrome has no browser bars. Shrinking the overlay is what
  reproduces it (maps-and-layout, "A dialog runs off … a phone's screen").
  Run a new check against the old code once, to see it fail.

## Do Pokémon's forms still work?

*2026-11-15*

```bash
node .claude/skills/know-how/pokemon-forms-check.mjs http://127.0.0.1:5199 <outDir>
```

It drives Pokémon against PokeAPI at 400×300, maximized and on a 390px
phone, and saves a screenshot of each step. It checks the Megas and
Gigantamax hanging off their stage (Dragonite, Charizard, Raichu's family),
that Dragonite has no Forms row, Raichu's open one-line row, Pikachu's folded
"▸ Other forms (15)" opening and staying open for the session, clicking a
Mega and a form, ← → by Pokédex number, stale replies, a missing sprite
(Mega Zygarde), that nothing sticks out of the window, and spot-checks three
forms against PokeAPI asked directly. Its header lists every check. About 55
requests; run it after any change to Pokémon.

Lessons from writing it:

- A missing sprite turns into the "?" only when its 404 comes back, so wait
  for the "?" before checking there's no `<img>`. Checking at once passed one
  run and failed the next.
- To spot-check a name, wait for the heading to *change*, not for the name
  you expect: if the name is wrong, a wait for it only times out, while a
  wait for any change shows the wrong name in the diff.
- A folded list kept in the page with `hidden` still has cards in the DOM,
  but with no box. Count only cards with `getClientRects().length > 0` when
  checking what sticks out.

## Does Planes still work?

*2026-11-15*

```bash
node .claude/skills/know-how/planes-check.mjs http://127.0.0.1:5173
```

About a minute, 11 seconds of it proving a minimized window asks for nothing;
its last part is a 390px touch phone.
Its header lists every check. **The sky is made up in the script** (three
planes over New York, three A380s around the world): the page's `fetch`
answers `/api/planes`, adsbdb, planespotters and the "over" lookup from
it, so the check never depends on what is flying. Only Photon's "Kyoto",
the cards' Wikipedia pictures and the A380's page (Wikipedia and Wikidata)
come from canned replies. The other
checks that open Planes (smoke, the contrast scan) get a real, canned
adsb.lol reply instead.

Lessons from writing it:

- **The sky can be swapped mid-run**: `window.__sky.near` replaces the planes
  round the map and `window.__sky.hex` answers for one airframe, which is how
  What's overhead? and a plane flying off the map are checked (2026-12-23).
- **Map tiles fill the browser's 250-entry resource list**, and later calls
  then go uncounted: the check calls `performance.setResourceTimingBufferSize`.
- **A check on live-moving data needs its own data.** A recorded sky would
  replay the same way, but nobody could say what the panel should read.
  Made-up planes give exact expectations ("552 mph (480 kt)") and cases the
  real sky rarely offers on cue: a reused flight number, a plane parked.
- **Leaflet markers answer a plain `.click()`** on their icon element, and
  a marker's `title` option becomes the element's `title`, which is how the
  check finds a plane.
- **To see a loading state, make the stand-in reply late.** The made-up
  photo reply waits 700 ms, so the skeleton is on screen long enough to
  check; then every later step that reads the result has to wait for it.
- **Leaflet merges a line's points when they lie straight**, so a trail of
  five positions can be a path of two. Judge a drawn line by
  `getTotalLength()`, not by counting its points.
- **planespotters refuses headless Chrome**, so a live look at the photo
  needs the browser pane (set its viewport to 1280 wide first: under 800
  the Dock has no Planes).
- **The live look found what the made-up sky couldn't**: a wrong route for
  a real flight, and a military aircraft whose callsign was `@@@@@@@@`
  (`apis` skill, adsb.md). After a change to what the panel
  shows, open the app against the real services once and read a few planes.
