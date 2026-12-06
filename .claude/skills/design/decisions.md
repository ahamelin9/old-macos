# Design decisions

Part of the `design` skill. The index is in `SKILL.md`. Each decision says
what was chosen, when, and why, so it isn't argued again.

1. **Plain CSS custom properties, not SCSS or CSS modules** (2026-11-15).
   No new build step; custom properties can change while the page runs
   (themes); and moving 4,600 lines into modules would have touched every
   component. Prefixes plus the check give the same safety.
2. **Snap to the nearest token** (Alex, 2026-11-15). Moving an app over may
   shift a colour by a shade or a corner by a pixel; that is the cohesion
   being asked for. Each app's before-and-after shots are checked by eye.
3. **Cascade layers for the shared styles**, so apps override them without
   `!important` or specificity tricks.
4. **Apps keep their identity.** Pokémon stays red, blue and yellow; NASA
   keeps NASA blue. Those live in each app's own palette, and everything
   else (greys, borders, fonts, corners, shadows) is shared. Field Guide's
   beige background was snapped to the shared chrome grey, as one site.
5. **Lucida Grande for text, not Geneva** (2026-11-15). macOS ships Geneva
   with no bold, so every `font-weight: bold` in an app set in Geneva showed
   as regular. With Lucida Grande first in `--font-body`, the headings and
   buttons that were always meant to be bold (Finder, Pokémon, Field Guide)
   now are.
6. **Aqua gel buttons, with a nod to glass** (Alex, 2026-11-15). NASA
   News's round ☰ is the classic Aqua gel: `--gradient-aqua` at 92% over a
   light `backdrop-filter` blur, `--gradient-gloss` on its top half, a thin
   `--blue-800` border and `--shadow-raised`. It is in `NasaNews.css`. About This
   Mac's logo is drawn the same way, but isn't a button; make the gel a
   kit class when a second button wants one.
7. **Text size is one multiplier** (2026-11-15). Every text token follows
   `--text-scale`, so a text-size setting needs no app changes, and the
   default (1) leaves every size exactly as it was.
8. **Graphite turns the whole blue ramp** (2026-11-15), not a list of
   roles. Field Guide and others build Aqua from the ramp directly, and a
   roles-only Graphite would have left them blue. The window buttons turn
   grey too, as in Mac OS X; links stay blue.
9. **Dark mode is written twice, guarded by a test** (2026-11-15). CSS can't
   say "Dark, or System on a dark computer" in one selector, so the dark
   values sit in two identical blocks, and `src/styles/tokens.test.ts`
   fails when they drift. `light-dark()` would have said it once, but
   browsers before 2024 drop the whole value, and the shared tokens must
   never fail; light needs no `light-dark()` at all, so it is untouched by
   construction. App palettes do use `light-dark()` (`dark-mode.md`).
10. **Tones, faces and bevels are separate** (2026-11-15). A tone turns
    lightness inside out, which is right for text and pages but would light
    a platinum button from below and make a raised edge look sunken, so
    gradients use faces and bevels use their own two roles.
11. **Menus are Mac OS X 10.0-10.2's** (2026-11-15). The kit's `mac-menu` is
    `--color-menu` (the page's colour at 92%, `rgba(44, 47, 52, 0.92)` in
    dark), square under the menu bar and rounded below, with thin
    `--color-border-light` separators and ▸ for a submenu. The highlighted
    row is `--gradient-highlight` (`--blue-600` to `--blue-700`), not
    `--gradient-aqua`: white text needs the deeper blue to read, and the
    ramp makes it grey with Graphite. No blur behind it: those Macs had
    none.
12. **Aqua gem window buttons** (2026-11-15). 14px, built from the
    `--color-close`/`-minimize`/`-zoom` roles: a darker rim, a glow from
    the bottom, `--gradient-gloss` on the top half. The ×, − and + show
    only while the pointer is over the group, each in its `-glyph` shade; a
    background window's are `--color-control-idle` grey (a lighter face in
    dark). How they work: `system-map`, `windows.md`.
13. **An OS theme changes token values, never an app** (2026-12-05). The
    Wii is a file of tokens under `:root[data-os="wii"]` (fonts, corners,
    the blue ramp, the platinum gradients) plus its own chrome, so every
    app turns with no change of its own, and dark mode and Graphite still
    work on top ([`os-themes.md`](os-themes.md)).
14. **White text on blue passes where it sits** (Alex, 2026-12-06). Text on
    a gradient is read level with its middle, so a gradient that carries
    white text is at least 4.5:1 halfway down: `--gradient-aqua` runs
    `--blue-450` to `--blue-800`, keeping Aqua's bright top with a deeper
    bottom, and `--gradient-titlebar` `--blue-500` to `--blue-700`. The Wii
    starts its gradients deeper for its lighter ramp (`os-themes.md`).
    Pokémon's paler type colours take dark text (only fighting, poison,
    ghost, dragon and dark keep white), and its title has the logo's blue
    outline all the way round.
