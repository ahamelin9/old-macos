// Field Guide's Newly Named gallery (Search Species' 📅 side:
// src/components/Apps/FieldGuide/NewSpeciesView.tsx and newSpecies.ts) and
// the 📅 | 🎲 toggle, in the 400x300 window it opens in, maximized on a
// laptop, on a 390px phone, maximized in dark, and full screen under the Wii.
//
//   node .claude/skills/know-how/new-species-check.mjs <appUrl> <outDir>
//
// At each size it checks:
//  - Search Species opens on 📅 Newly named: newest first, every card with
//    the month (or year) its name was published, All chosen, each tab's
//    count showing even where the tabs are icons only, Track there and the
//    Hotspots gone; nothing runs sideways out of the window;
//  - a tab shows only its group, as many cards as its count says;
//  - "Named in" a year shows only that year, the counts and the heading
//    follow, a tab with none says so, and Lately brings every one back;
//  - 🎲 shows the random draw on the same tab (Reptiles & Amphibians: only
//    reptiles and amphibians), the tabs without counts, no "Named in", the
//    intro naming the group; another tab draws afresh from its group
//    (Birds: only birds); 📅 comes back on that tab, its counts back;
//  - the date, the counts, the intro and the toggle read clearly (4.5:1) in
//    light and dark;
//  - the Specimen Inspector fits between the menu bar and the Dock (the Wii's
//    channel bar), its title bar showing and its body scrolling;
//  - the black 🐾 gets its light halo in dark, and none in light.
// In the maximized window it also checks the way through: a card (by
// keyboard) opens the Specimen Inspector with the day it was named (or the
// month, or the year), the paper's link where it has one, and worldwide
// sightings; Where Else It Lives opens the range with neither side of the
// toggle down; Back returns to Newly Named on the same tab with the
// inspector open again; and 📅 leaves a tracked species for the gallery.
// The list is the site's own file; the inspector's and the random draw's
// iNaturalist and Wikipedia replies are canned
// (fixtures/new-species-check.json.gz). The draw is random, so the check
// seeds the page's Math.random first, or its requests would never repeat.
import { launch } from './cdp.mjs';

const [appUrl, outDir] = process.argv.slice(2);
if (!appUrl || !outDir) throw new Error('usage: new-species-check.mjs <appUrl> <outDir>');

const SETTINGS = 'macos-1999-settings-v1';
const app = `document.querySelector('.fieldguide-app')`;
const view = `${app}.querySelector('.new-species-view')`;
const cards = `[...${view}.querySelectorAll('.species-card')]`;
const modeTab = (text) => `[...${app}.querySelectorAll('.mode-tab')].find(b => b.textContent.includes(${JSON.stringify(text)}))`;
const groupTab = (label) => `${app}.querySelector('.category-tab[aria-label^="${label}"]')`;
const countOf = (label) => `Number(${groupTab(label)}.querySelector('.category-tab-count')?.textContent)`;
const side = (icon) => `[...${app}.querySelectorAll('.browse-toggle-btn')].find(b => b.textContent.includes(${JSON.stringify(icon)}))`;
const namedIn = `${app}.querySelector('#named-in-select')`;
/** Choose a "Named in" option the way a person does: React hears the change event */
const chooseYear = (value) => `(() => { const s = ${namedIn}; s.value = ${JSON.stringify(String(value))}; s.dispatchEvent(new Event('change', { bubbles: true })); })()`;
const inspector = `document.querySelector('.retro-modal-window')`;
/** A card's "Named Sep 2026" as { month: 'Sep', year: 2026 } (month '' when only the year is known) */
const named = (card) => `(() => { const m = ${card}.querySelector('.new-species-year').textContent.match(/^Named (?:([A-Z][a-z]{2}) )?(\\d{4})$/); return m ? { month: m[1] ?? '', year: Number(m[2]) } : null; })()`;

/** The worst contrast among the elements a selector finds, against what is behind each (gradients by their worst stop) */
const worstContrast = (selector) => `(() => {
  const parse = (c) => {
    const m = c.match(/rgba?\\(([^)]+)\\)|color\\(srgb ([^)]+)\\)/);
    if (!m) return null;
    if (m[1]) { const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [r / 255, g / 255, b / 255, a]; }
    const [r, g, b, , a = 1] = m[2].split(/[ /]+/).filter(Boolean).map(Number); return [r, g, b, a];
  };
  const lum = ([r, g, b]) => { const f = (v) => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const behind = (el) => {
    for (let e = el; e; e = e.parentElement) {
      const s = getComputedStyle(e);
      const stops = (s.backgroundImage.match(/rgba?\\([^)]+\\)|color\\(srgb [^)]+\\)/g) || []).map(parse).filter(c => c && c[3] > 0.5);
      if (stops.length) return stops;
      const bg = parse(s.backgroundColor);
      if (bg && bg[3] > 0.5) return [bg];
    }
    return [[1, 1, 1, 1]];
  };
  let worst = 99, where = '';
  for (const el of document.querySelectorAll(${JSON.stringify(selector)})) {
    if (!el.getClientRects().length) continue;
    const fg = parse(getComputedStyle(el).color);
    for (const bg of behind(el)) {
      const r = ratio(fg, bg);
      if (r < worst) { worst = r; where = el.textContent.trim().slice(0, 30); }
    }
  }
  return { worst: Math.round(worst * 100) / 100, where };
})()`;

const sizes = [
  { name: 'window', width: 1400, height: 900 },
  { name: 'maximized', width: 1400, height: 900, maximize: true, journey: true },
  { name: 'phone', width: 390, height: 844 },
  { name: 'dark', width: 1400, height: 900, maximize: true, settings: { theme: 'dark' } },
  { name: 'wii', width: 1280, height: 800, settings: { os: 'wii' } }
];

for (const size of sizes) {
  const t = await launch(appUrl, outDir, { width: size.width, height: size.height });
  const step = (s) => `${size.name}: ${s}`;
  try {
    if (size.settings) {
      await t.ev(`localStorage.setItem(${JSON.stringify(SETTINGS)}, ${JSON.stringify(JSON.stringify(size.settings))})`);
      await t.s('Page.reload');
      await t.waitFor(`document.readyState === 'complete' && document.querySelector('.dock-item, .wii-tile')`, 'the page after a reload', 20000);
      await t.settle();
    }
    await t.openApp('Field Guide');
    if (size.maximize) await t.ev(`document.querySelector('.window .window-maximize').click()`);
    await t.ev(`${modeTab('Species')}.click()`);
    await t.waitFor(`${view}?.querySelector('.species-card')`, 'the Newly Named cards', 15000);
    await t.settle();

    // ---- Opens on All, newest first
    const open = await t.ev(`(() => {
      const a = ${app};
      const dates = ${cards}.map(c => ${named('c')});
      const years = dates.map(d => d?.year ?? NaN);
      return {
        unreadable: dates.filter(d => !d).length, withMonth: dates.filter(d => d?.month).length,
        pressed: ${modeTab('Species')}.getAttribute('aria-pressed') === 'true' && ${side('📅')}.getAttribute('aria-pressed') === 'true' && ${side('🎲')}.getAttribute('aria-pressed') === 'false' ? 'true' : 'false',
        modeTabs: ${app}.querySelectorAll('.mode-tab').length,
        all: ${groupTab('All Species')}.getAttribute('aria-selected'),
        cards: years.length, allCount: ${countOf('All Species')},
        newestFirst: years.every((y, i) => i === 0 || y <= years[i - 1]),
        first: years[0], thisYear: new Date().getFullYear(),
        counts: [...a.querySelectorAll('.category-tab')].map(tab => {
          const c = tab.querySelector('.category-tab-count');
          return c && c.getBoundingClientRect().width > 0 ? Number(c.textContent) : null;
        }),
        searchButton: !!a.querySelector('.search-btn'),
        hotspots: getComputedStyle(a.querySelector('.fieldguide-quick-locations')).display,
        sideways: a.scrollWidth > a.clientWidth + 1 || document.querySelector('.window:not(.window-minimized) .window-content').scrollWidth > document.querySelector('.window:not(.window-minimized) .window-content').clientWidth + 1
      };
    })()`);
    t.check(step('Search Species (one of two mode tabs) opens on 📅 Newly named, on All, a card for every species'),
      open.modeTabs === 2 && open.pressed === 'true' && open.all === 'true' && open.cards > 100 && open.cards === open.allCount, `${open.modeTabs} mode tabs, ${open.cards} cards, All says ${open.allCount}`);
    t.check(step('…newest first, each with when it was named, most to the month'),
      open.newestFirst && open.first >= open.thisYear - 1 && open.unreadable === 0 && open.withMonth > open.cards / 3,
      `first ${open.first}, ${open.withMonth} of ${open.cards} with a month, ${open.unreadable} unreadable`);
    t.check(step('…every tab shows its count'), open.counts.every(c => Number.isInteger(c)), open.counts.join());
    t.check(step('…Track there, no Hotspots, nothing running sideways'), open.searchButton && open.hotspots === 'none' && !open.sideways, JSON.stringify(open));
    await t.shot(`${size.name}-all.png`, null, { force: size.name === 'phone' || size.name === 'wii' });

    // ---- A tab shows its group
    const mammals = await t.ev(countOf('Mammals'));
    await t.ev(`${groupTab('Mammals')}.click()`);
    await t.settle();
    const tab = await t.ev(`({ cards: ${cards}.length, badges: ${cards}.map(c => c.querySelector('.species-badge').textContent.trim()), names: ${cards}.map(c => c.querySelector('.species-scientific-name, .new-species-sci-title').textContent) })`);
    t.check(step('Mammals shows its count of mammals, and only mammals'),
      tab.cards === mammals && tab.cards > 0 && tab.badges.every(b => b.endsWith('Mammalia')), `${tab.cards} of ${mammals}: ${tab.names.join(', ')}`);

    // ---- "Named in" a year: only that year, and the counts follow
    const years = await t.ev(`[...${namedIn}.options].map(o => o.value)`);
    const year = Number(years[2]);   // the second year down, so not only this one
    await t.ev(chooseYear(year));
    await t.settle();
    const inYear = await t.ev(`(() => {
      const shown = ${cards}.map(c => ${named('c')}?.year);
      const empty = [...${app}.querySelectorAll('.category-tab')].find(tab => tab.querySelector('.category-tab-count')?.textContent === '0');
      return { all: ${countOf('All Species')}, mammalsTab: ${groupTab('Mammals')}.getAttribute('aria-selected'), shown: shown.length, mammals: ${countOf('Mammals')},
        wrongYear: shown.filter(y => y !== ${year}).length, heading: ${view}.querySelector('.featured-intro h3').textContent,
        emptyTab: empty?.getAttribute('aria-label').split(',')[0] ?? null, firstOption: ${JSON.stringify(years[0])} };
    })()`);
    t.check(step(`"Named in" ${year} shows only ${year}, the counts follow`),
      years[0] === '' && years.length >= 3 && inYear.mammalsTab === 'true' && inYear.shown === inYear.mammals && inYear.wrongYear === 0 && inYear.all > 0 && inYear.all < open.allCount && inYear.heading.includes(`Named in ${year}`),
      JSON.stringify({ years, ...inYear }));
    await t.ev(`${groupTab('All Species')}.click()`);
    await t.settle();
    t.check(step(`…All shows ${year}'s every species`), (await t.ev(`${cards}.length`)) === inYear.all);
    if (inYear.emptyTab) {
      await t.ev(`${groupTab(inYear.emptyTab)}.click()`);
      await t.settle();
      const empty = await t.ev(`${view}.querySelector('.fieldguide-empty-box h3')?.textContent ?? ''`);
      t.check(step(`…${inYear.emptyTab}, with none in ${year}, says so`), new RegExp(`^No .+ named in ${year}$`).test(empty), empty);
    }
    await t.ev(chooseYear(''));
    await t.ev(`${groupTab('Reptiles & Amphibians')}.click()`);
    await t.settle();
    const lately = await t.ev(`({ all: ${countOf('All Species')}, heading: ${view}.querySelector('.featured-intro h3').textContent })`);
    t.check(step('Lately brings every one back'), lately.all === open.allCount && lately.heading.includes('Newly named'), JSON.stringify(lately));

    // ---- 🎲 the random draw, and 📅 back to the same tab
    // Seeded, so the draw asks for the same pages every run and replays canned
    await t.ev(`(() => { let x = 20261206; Math.random = () => (x = (x * 16807) % 2147483647) / 2147483647; })()`);
    await t.ev(`${side('🎲')}.click()`);
    await t.waitFor(`${app}.querySelector('.featured-species-view .species-card')`, 'the random draw', 15000);
    await t.settle();
    /** What the 🎲 gallery shows: the badges say each card's group */
    const drawn = `({
      pressed: ${side('🎲')}.getAttribute('aria-pressed') === 'true' && ${side('📅')}.getAttribute('aria-pressed') === 'false',
      tab: ${app}.querySelector('.category-tab.active')?.getAttribute('aria-label') ?? null,
      counts: ${app}.querySelectorAll('.category-tab-count').length, namedIn: !!${namedIn}, view: !!${view},
      badges: [...${app}.querySelectorAll('.featured-species-view .species-card .species-badge')].map(b => b.textContent.trim().split(' ').pop()),
      intro: ${app}.querySelector('.featured-species-view .featured-intro p').textContent
    })`;
    const random = await t.ev(drawn);
    t.check(step('🎲 draws on the same tab: only reptiles and amphibians, no counts or "Named in"'),
      random.pressed && random.tab === 'Reptiles & Amphibians' && random.counts === 0 && !random.namedIn && !random.view &&
      random.badges.length > 0 && random.badges.every(b => b === 'Reptilia' || b === 'Amphibia') && random.intro.includes('a random draw of reptile & amphibian species'),
      JSON.stringify(random));
    await t.ev(`${groupTab('Birds')}.click()`);
    await t.waitFor(`(() => { const b = [...${app}.querySelectorAll('.featured-species-view .species-card .species-badge')]; return b.length && b.every(x => x.textContent.trim().endsWith('Aves')); })()`, 'a draw of birds', 15000);
    await t.settle();
    const birds = await t.ev(drawn);
    t.check(step('…Birds draws afresh: only birds'), birds.tab === 'Birds' && birds.badges.length > 0 && birds.badges.every(b => b === 'Aves'), JSON.stringify(birds));
    await t.ev(`${side('📅')}.click()`);
    await t.waitFor(`${view}?.querySelector('.species-card')`, 'Newly Named again', 5000);
    await t.settle();
    const backTo = await t.ev(`({ tab: ${app}.querySelector('.category-tab.active').getAttribute('aria-label'), counts: ${app}.querySelectorAll('.category-tab-count').length, namedIn: !!${namedIn} })`);
    t.check(step('📅 comes back on Birds, with its counts and "Named in"'), backTo.tab.startsWith('Birds') && backTo.counts > 0 && backTo.namedIn, JSON.stringify(backTo));

    // ---- Reads clearly
    for (const [what, selector] of [
      ['the date on a card', '.new-species-year'],
      ['the tab counts', '.fieldguide-app .category-tab-count'],
      ['the intro', '.new-species-view .featured-intro p'],
      ['the toggle', '.fieldguide-app .browse-toggle-btn'],
      ['"Named in"', '.fieldguide-app .named-in-box label']
    ]) {
      const c = await t.ev(worstContrast(selector));
      t.check(step(`${what} reads clearly`), c.worst >= 4.5, `${c.worst}:1 at "${c.where}"`);
    }

    // ---- The paw is black: dark gives it a halo, light leaves it alone
    const halo = await t.ev(`getComputedStyle(${modeTab('Species')}.querySelector('.fieldguide-dark-glyph')).filter`);
    const dark = size.settings?.theme === 'dark';
    t.check(step(dark ? 'the black 🐾 has a light halo' : 'the 🐾 has no halo in light'),
      dark ? /drop-shadow\(rgba?\(255, 255, 255/.test(halo) : !/rgba?\(\d+, \d+, \d+(, (0\.[1-9]|1))?\)/.test(halo.replace(/rgba\(0, 0, 0, 0\)/g, '')), halo);

    // ---- The inspector fits on the screen, between the menu bar and the Dock
    await t.ev(`${cards}[0].click()`);
    await t.waitFor(inspector, 'the Specimen Inspector', 5000);
    await t.settle();
    const fit = await t.ev(`(() => {
      const m = ${inspector}.getBoundingClientRect();
      const shown = (sel) => [...document.querySelectorAll(sel)].map(e => e.getBoundingClientRect()).filter(r => r.height > 0);
      const top = Math.max(0, ...shown('.mac-menu-bar').map(r => r.bottom));
      const bottom = Math.min(innerHeight, ...shown('.dock, .wii-channel-bar').map(r => r.top));
      const body = ${inspector}.querySelector('.retro-modal-body');
      return { top: Math.round(m.top), bottom: Math.round(m.bottom), room: [Math.round(top), Math.round(bottom)],
        fits: m.top >= top && m.bottom <= bottom && m.left >= 0 && m.right <= innerWidth,
        scrolls: body.scrollHeight <= body.clientHeight || getComputedStyle(body).overflowY === 'auto' };
    })()`);
    t.check(step('the Specimen Inspector fits between the menu bar and the Dock'), fit.fits && fit.scrolls, JSON.stringify(fit));
    if (size.name === 'phone') {
      // A phone's browser bars hide part of the screen that vh still counts
      // (headless Chrome has none): shrink what shows, as they do
      const squeezed = await t.ev(`(() => {
        const o = document.querySelector('.retro-modal-overlay');
        o.style.bottom = '160px';
        const m = ${inspector}.getBoundingClientRect(), r = o.getBoundingClientRect();
        o.style.bottom = '';
        return { fits: m.top >= r.top && m.bottom <= r.bottom, inspector: [Math.round(m.top), Math.round(m.bottom)], shows: [Math.round(r.top), Math.round(r.bottom)] };
      })()`);
      t.check(step('…and still fits when the browser\'s bars take some of the screen'), squeezed.fits, JSON.stringify(squeezed));
    }
    await t.ev(`${inspector}.querySelector('.retro-modal-close').click()`);
    await t.waitFor(`!${inspector}`, 'the inspector to close', 5000);

    // ---- The way through: inspector, range, Back
    if (size.journey) {
      await t.ev(`${groupTab('Mammals')}.click()`);
      await t.settle();
      // The newest mammal, whichever it is: the list rebuilds itself monthly
      const first = await t.ev(`(() => {
        const card = ${cards}[0];
        card.focus();
        card.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        return { name: card.querySelector('.species-scientific-name, .new-species-sci-title').textContent, ...${named('card')} };
      })()`);
      await t.waitFor(inspector, 'the Specimen Inspector', 5000);
      await t.settle();
      const inspected = await t.ev(`(() => {
        const rows = Object.fromEntries([...${inspector}.querySelectorAll('.stat-row')].map(r => [r.querySelector('.stat-label').textContent, r.querySelector('.stat-value').textContent]));
        const paper = [...${inspector}.querySelectorAll('.inspector-external-links a')].find(a => a.textContent.includes('Read the Paper'));
        return { title: ${inspector}.querySelector('.inspector-scientific').textContent, named: rows['Named:'] ?? '', paper: paper?.href ?? null, sightings: Object.keys(rows).find(k => /Sightings/.test(k)) ?? '' };
      })()`);
      t.check(step('Return on a card opens the Specimen Inspector'), inspected.title === first.name, `${inspected.title} (card: ${first.name})`);
      // "17 September 2026published in Current Biology": the card's month and year, spelled out
      const when = first.month ? new RegExp(`^(\\d{1,2} )?${first.month}[a-z]* ${first.year}`) : new RegExp(`^${first.year}`);
      t.check(step('…with when it was named, and worldwide sightings'), when.test(inspected.named) && inspected.sightings === 'Worldwide Sightings:', JSON.stringify(inspected));
      t.check(step('…and the paper, where there is one, through doi.org'), inspected.paper === null || /^https:\/\/doi\.org\/10\.\d{4,}\//.test(inspected.paper), inspected.paper ?? 'no paper');
      await t.shot(`${size.name}-inspector.png`);

      await t.clickButton('Where Else It Lives');
      await t.waitFor(`!${view} && !${inspector} && ${app}.querySelector('.fieldguide-back-btn')`, 'the range', 10000);
      await t.settle();
      const range = await t.ev(`({ back: ${app}.querySelector('.fieldguide-back-btn').textContent, sides: [${side('📅')}, ${side('🎲')}].map(b => b.getAttribute('aria-pressed')), tabs: !!${app}.querySelector('.fieldguide-tabs-bar') })`);
      t.check(step('Where Else It Lives opens the range, with Back to Newly Named, neither side of the toggle down'),
        range.back.includes('Back to Newly Named') && range.sides.every(p => p === 'false') && !range.tabs, JSON.stringify(range));
      await t.ev(`${app}.querySelector('.fieldguide-back-btn').click()`);
      await t.waitFor(`${view} && ${inspector}`, 'Newly Named again', 10000);
      await t.settle();
      const returned = await t.ev(`({ tab: ${app}.querySelector('.category-tab.active').getAttribute('aria-label'), title: ${inspector}.querySelector('.inspector-scientific').textContent })`);
      t.check(step('Back returns to Newly Named on Mammals, the inspector open again'), returned.tab.startsWith('Mammals') && returned.title === first.name, JSON.stringify(returned));

      // 📅 while a species is tracked: back to the gallery, the search box cleared
      await t.clickButton('Where Else It Lives');
      await t.waitFor(`!${view} && !${inspector}`, 'the range again', 10000);
      await t.ev(`${side('📅')}.click()`);
      await t.waitFor(`${view}?.querySelector('.species-card')`, 'Newly Named from the range', 5000);
      const left = await t.ev(`({ box: ${app}.querySelector('.fieldguide-search-input').value, pressed: ${side('📅')}.getAttribute('aria-pressed') })`);
      t.check(step('📅 leaves a tracked species for Newly Named'), left.box === '' && left.pressed === 'true', JSON.stringify(left));
    }
  } catch (e) { t.check(step('script'), false, e.message); }
  finally { t.finish(); await t.close(); }
}
