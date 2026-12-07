// Field Guide's New Species (src/components/Apps/FieldGuide/NewSpeciesView.tsx
// and newSpecies.ts) in the 400x300 window it opens in, maximized on a
// laptop, on a 390px phone, maximized in dark, and full screen under the Wii.
//
//   node .claude/skills/know-how/new-species-check.mjs <appUrl> <outDir>
//
// At each size it checks:
//  - the ✨ New tab opens the list: newest first, every card with the month
//    (or year) its name was published, All chosen, and each tab's count showing even
//    where the tabs are icons only; the search button and the Hotspots go;
//    nothing runs sideways out of the window;
//  - a tab shows only its group, as many cards as its count says;
//  - the search box filters as you type, the counts follow, and a tab with
//    nothing left says so;
//  - the date, the counts and the intro read clearly (4.5:1) in light and dark;
//  - the Specimen Inspector fits between the menu bar and the Dock (the Wii's
//    channel bar), its title bar showing and its body scrolling;
//  - the black 🐾 gets its light halo in dark, and none in light.
// In the maximized window it also checks the way through: a card (by
// keyboard) opens the Specimen Inspector with the day it was named (or the
// month, or the year), the paper's link where it has one, and worldwide
// sightings; Where Else It Lives opens the range; Back returns to New
// Species on the same tab with the inspector open again.
// The list is the site's own file; the inspector's iNaturalist and
// Wikipedia replies are canned (fixtures/new-species-check.json.gz).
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
const search = `${app}.querySelector('.fieldguide-search-input')`;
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
    await t.ev(`${modeTab('New')}.click()`);
    await t.waitFor(`${view}?.querySelector('.species-card')`, 'the New Species cards', 15000);
    await t.settle();

    // ---- Opens on All, newest first
    const open = await t.ev(`(() => {
      const a = ${app};
      const dates = ${cards}.map(c => ${named('c')});
      const years = dates.map(d => d?.year ?? NaN);
      return {
        unreadable: dates.filter(d => !d).length, withMonth: dates.filter(d => d?.month).length,
        pressed: ${modeTab('New')}.getAttribute('aria-pressed'),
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
    t.check(step('✨ New opens the list on All, a card for every species'),
      open.pressed === 'true' && open.all === 'true' && open.cards > 100 && open.cards === open.allCount, `${open.cards} cards, All says ${open.allCount}`);
    t.check(step('…newest first, each with when it was named, most to the month'),
      open.newestFirst && open.first >= open.thisYear - 1 && open.unreadable === 0 && open.withMonth > open.cards / 3,
      `first ${open.first}, ${open.withMonth} of ${open.cards} with a month, ${open.unreadable} unreadable`);
    t.check(step('…every tab shows its count'), open.counts.every(c => Number.isInteger(c)), open.counts.join());
    t.check(step('…no search button or Hotspots, nothing running sideways'), !open.searchButton && open.hotspots === 'none' && !open.sideways, JSON.stringify(open));
    await t.shot(`${size.name}-all.png`, null, { force: size.name === 'phone' || size.name === 'wii' });

    // ---- A tab shows its group
    const mammals = await t.ev(countOf('Mammals'));
    await t.ev(`${groupTab('Mammals')}.click()`);
    await t.settle();
    const tab = await t.ev(`({ cards: ${cards}.length, badges: ${cards}.map(c => c.querySelector('.species-badge').textContent.trim()), names: ${cards}.map(c => c.querySelector('.species-scientific-name, .new-species-sci-title').textContent) })`);
    t.check(step('Mammals shows its count of mammals, and only mammals'),
      tab.cards === mammals && tab.cards > 0 && tab.badges.every(b => b.endsWith('Mammalia')), `${tab.cards} of ${mammals}: ${tab.names.join(', ')}`);

    // ---- The search box filters, and the counts follow
    await t.typeInto('.fieldguide-search-input', 'frog');
    await t.settle();
    const frog = await t.ev(`({
      all: ${countOf('All Species')}, herps: ${countOf('Reptiles & Amphibians')}, mammals: ${countOf('Mammals')},
      empty: ${view}.querySelector('.fieldguide-empty-box h3')?.textContent ?? ''
    })`);
    t.check(step('typing "frog" filters as you type; the counts follow'), frog.all > 0 && frog.all < open.allCount && frog.herps > 0 && frog.mammals === 0, JSON.stringify(frog));
    t.check(step('…and Mammals says it has none'), /No new mammal species match "frog"/.test(frog.empty), frog.empty);
    await t.ev(`${groupTab('Reptiles & Amphibians')}.click()`);
    await t.settle();
    t.check(step('…Reptiles & Amphibians shows the frogs'), (await t.ev(`${cards}.length`)) === frog.herps);
    await t.ev(`${app}.querySelector('.fieldguide-clear-btn').click()`);
    await t.settle();
    t.check(step('clearing the box brings every one back'), (await t.ev(`${search}.value === '' && ${countOf('All Species')}`)) === open.allCount);

    // ---- Reads clearly
    for (const [what, selector] of [
      ['the date on a card', '.new-species-year'],
      ['the tab counts', '.fieldguide-app .category-tab-count'],
      ['the intro', '.new-species-view .featured-intro p']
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
      await t.waitFor(`${modeTab('Species')}.getAttribute('aria-pressed') === 'true' && !${inspector}`, 'the range', 10000);
      await t.settle();
      const back = await t.ev(`${app}.querySelector('.fieldguide-back-btn')?.textContent ?? ''`);
      t.check(step('Where Else It Lives opens the range, with Back to New Species'), back.includes('Back to New Species'), back);
      await t.ev(`${app}.querySelector('.fieldguide-back-btn').click()`);
      await t.waitFor(`${view} && ${inspector}`, 'New Species again', 10000);
      await t.settle();
      const returned = await t.ev(`({ tab: ${app}.querySelector('.category-tab.active').getAttribute('aria-label'), title: ${inspector}.querySelector('.inspector-scientific').textContent })`);
      t.check(step('Back returns to New Species on Mammals, the inspector open again'), returned.tab.startsWith('Mammals') && returned.title === first.name, JSON.stringify(returned));
    }
  } catch (e) { t.check(step('script'), false, e.message); }
  finally { t.finish(); await t.close(); }
}
