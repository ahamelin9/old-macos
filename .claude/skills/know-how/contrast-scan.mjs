// A contrast scan: opens every dock app (maximized), System Preferences'
// panes, the Apple menu (with its Dock submenu and a highlighted row), About
// This Mac, Force Quit and Restart's alert, and lists visible text whose
// colour is too close to what is behind it. Under 4.5:1 fails, or 3:1 for
// large text (24px, or 18.66px bold).
//
//   node .claude/skills/know-how/contrast-scan.mjs <appUrl> [outDir] [--theme dark|light] [--settings '<json>'] [App name…]
//
// App names are the Dock's labels, plus "Apple menu", "About This Mac",
// "Force Quit" and "Restart alert".
//
// --settings '{"os":"wii"}' scans the Wii instead: the Wii Menu, a channel's
// screen ("Channel screen"), every channel and System Preferences full
// screen (as the Wii's Settings: each page of its list, and each setting's
// page), the channel bar and the HOME Menu ("HOME Menu"). The Mac's menu
// bar, Dock and Apple menu aren't there to scan.
//
// The theme defaults to dark. For each element with its own text, it takes
// the text colour and walks up through the backgrounds behind it, blending
// see-through ones, until it reaches an opaque one. Best effort where that
// can't be exact:
//   - a top-to-bottom gradient behind the text is judged by its colour level
//     with the middle of the text; any other by its worst colour stop;
//   - a ::before covering its element (inset 0) counts as a background, at
//     its opacity; other pseudo-elements (a gloss over part of a gel) don't;
//   - outlined text (-webkit-text-stroke) is judged by its outline's colour,
//     and a lone symbol standing in for a labelled control's name (☰, ◀) as
//     an icon, at 3:1;
//   - text on a picture (a url() background, or an <img>/<video> laid under
//     it) is left out and counted as "on a picture";
//   - text positioned over something that isn't its ancestor (a badge laid
//     over a photo) is judged against its ancestors only.
// Disabled controls are left out (WCAG exempts them), and so is placeholder
// text, text drawn under 10% opacity (a deliberate ghost, as the Calculator
// banner's unlit LCD segments), and text that is only emoji (they draw in their own colours), and so are the title bar's close, minimize and zoom glyphs: icons on
// Apple's fixed red, yellow and green, the same in both themes. It saves a screenshot of each app, and prints every failure with
// the app, a CSS path, the text, both colours and the ratio. Live data
// (NASA, iNaturalist, PokeAPI) loads as usual: about a dozen requests.
import { launch, sleep } from './cdp.mjs';

const args = process.argv.slice(2);
const take = (flag) => { const i = args.indexOf(flag); return i >= 0 ? args.splice(i, 2)[1] : null; };
const THEME = take('--theme') ?? 'dark';
const EXTRA = JSON.parse(take('--settings') ?? '{}');
const [appUrl = 'http://127.0.0.1:5199', outDir, ...only] = args;
const SETTINGS = JSON.stringify({ ...EXTRA, theme: THEME });

const SEED = `try { localStorage.setItem('macos-1999-settings-v1', ${JSON.stringify(SETTINGS)}); } catch {}
  const st = document.createElement('style');
  st.textContent = '*, *::before, *::after { animation: none !important; transition: none !important; }';
  document.addEventListener('DOMContentLoaded', () => document.head.appendChild(st));`;

// Runs in the page: every failing piece of text inside `root`
const SCAN = (rootExpr) => `(() => {
  const root = ${rootExpr};
  const parse = (c) => {
    const m = c.match(/rgba?\\(([^)]+)\\)/);
    if (!m) return null;
    const p = m[1].split(/[ ,\\/]+/).filter(Boolean).map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  };
  const over = (top, under) => {
    const a = top.a + under.a * (1 - top.a);
    if (!a) return { r: 0, g: 0, b: 0, a: 0 };
    const mix = (k) => (top[k] * top.a + under[k] * under.a * (1 - top.a)) / a;
    return { r: mix('r'), g: mix('g'), b: mix('b'), a };
  };
  const lum = ({ r, g, b }) => {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const ratio = (x, y) => { const a = lum(x), b = lum(y); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
  const hex = ({ r, g, b, a }) => '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('') + (a < 1 ? '@' + a.toFixed(2) : '');
  const path = (el) => {
    const parts = [];
    for (let e = el; e && e !== root && parts.length < 4; e = e.parentElement) {
      const cls = [...e.classList].filter(c => !/^(active|selected|current)$/.test(c)).slice(0, 2).join('.');
      parts.unshift(e.tagName.toLowerCase() + (cls ? '.' + cls : ''));
    }
    return parts.join(' > ');
  };
  // The colours behind an element: a list of candidate opaque backgrounds
  // (more than one when a gradient is in the way), or 'picture'
  // A single top-to-bottom linear gradient's colour at height y (page
  // coordinates) of the element painting it; null for any other gradient
  const downAt = (img, box, y) => {
    const m = img.match(/^linear-gradient\\((?:to bottom, |180deg, )?(rgba?\\([^)]+\\)(?: [\\d.]+%)?(?:, rgba?\\([^)]+\\)(?: [\\d.]+%)?)+)\\)$/);
    if (!m || !box.height) return null;
    const stops = [...m[1].matchAll(/(rgba?\\([^)]+\\))(?: ([\\d.]+)%)?/g)].map(x => ({ c: parse(x[1]), at: x[2] == null ? null : x[2] / 100 }));
    stops.forEach((st, i) => { if (st.at == null) st.at = i / (stops.length - 1); });
    const t = Math.min(1, Math.max(0, (y - box.top) / box.height));
    let i = 0;
    while (i < stops.length - 2 && t > stops[i + 1].at) i++;
    const a = stops[i], b = stops[i + 1];
    const k = b.at > a.at ? Math.min(1, Math.max(0, (t - a.at) / (b.at - a.at))) : 0;
    const mix = (p) => a.c[p] + (b.c[p] - a.c[p]) * k;
    return { r: mix('r'), g: mix('g'), b: mix('b'), a: mix('a') };
  };
  const behind = (el) => {
    // Each layer is the colours one element paints: one for a flat colour,
    // or, for a gradient, its colour level with the middle of the text when
    // it runs top to bottom, else one per stop (each over the element's own
    // colour). A ::before that covers its element (inset 0: NASA's gel) is a
    // layer of its own, over the element's background
    const layers = [];
    const box = el.getBoundingClientRect();
    const y = box.top + box.height / 2;
    const paints = (s, eBox) => {
      const bg = parse(s.backgroundColor) ?? { r: 0, g: 0, b: 0, a: 0 };
      const img = s.backgroundImage;
      let layer = bg.a > 0 ? [bg] : null;
      if (img && img !== 'none') {
        if (/url\\(/.test(img)) return 'picture';
        const level = downAt(img, eBox, y);
        const stops = [...img.matchAll(/rgba?\\([^)]+\\)/g)].map(m => parse(m[0])).filter(Boolean);
        if (level) layer = [over(level, bg)];
        else if (stops.length) layer = stops.map(stop => over(stop, bg));
      }
      return layer;
    };
    for (let e = el; e; e = e.parentElement) {
      if (e.matches('.leaflet-container')) return 'picture';
      const eBox = e.getBoundingClientRect();
      const before = getComputedStyle(e, '::before');
      if (before.content !== 'none' && before.position === 'absolute' && ['top', 'right', 'bottom', 'left'].every(k => before[k] === '0px')) {
        const layer = paints(before, eBox);
        if (layer === 'picture') return 'picture';
        if (layer) layers.push(layer.map(c => ({ ...c, a: c.a * Number(before.opacity) })));
      }
      const layer = paints(getComputedStyle(e), eBox);
      if (layer === 'picture') return 'picture';
      if (layer) {
        layers.push(layer);
        if (layer.every(c => c.a >= 0.999)) break;
      }
      if (!e.parentElement) layers.push([{ r: 255, g: 255, b: 255, a: 1 }]);
    }
    // Blend from the bottom up, keeping every combination of gradient stops
    let out = layers.pop();
    while (layers.length) {
      const top = layers.pop();
      out = out.flatMap(under => top.map(c => over(c, under))).slice(0, 64);
    }
    return out;
  };
  const out = { checked: 0, onPicture: 0, fails: [] };
  const seen = new Set();
  for (const el of root.querySelectorAll('*')) {
    const own = [...el.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim()).map(n => n.textContent.trim()).join(' ');
    if (!own) continue;
    // An emoji draws in its own colours, whatever the text colour says
    if (/^[\\p{Extended_Pictographic}\\uFE0F\\u200D\\s]+$/u.test(own)) continue;
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    if (!el.getClientRects().length) continue;
    if (el.closest('button:disabled, input:disabled, select:disabled, [aria-disabled="true"], option, script, style, .window-controls')) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > innerHeight) continue;
    const s = getComputedStyle(el);
    // Outlined text (Pokémon's title) reads by its outline
    let fg = parseFloat(s.webkitTextStrokeWidth) >= 1 ? parse(s.webkitTextStrokeColor) : parse(s.color);
    if (!fg) continue;
    // Text drawn under 10% is a deliberate ghost (an LCD's unlit segments)
    if (fg.a * Number(s.opacity) < 0.1) continue;
    const bgs = behind(el);
    if (bgs === 'picture') { out.onPicture++; continue; }
    out.checked++;
    const size = parseFloat(s.fontSize), bold = Number(s.fontWeight) >= 700;
    const large = size >= 24 || (bold && size >= 18.66);
    // A lone symbol standing in for a labelled control's name (NASA's ☰,
    // Music's ◀) is an icon, which needs 3:1 (WCAG 1.4.11)
    const icon = !/[\\p{L}\\p{N}]/u.test(own) && !!el.closest('[aria-label]');
    const need = large || icon ? 3 : 4.5;
    let worst = Infinity, worstBg = null;
    for (const bg of bgs) {
      const text = fg.a < 1 ? over(fg, bg) : fg;
      const k = ratio(text, bg);
      if (k < worst) { worst = k; worstBg = bg; }
    }
    if (worst < need) {
      const key = path(el) + '|' + hex(fg) + '|' + hex(worstBg);
      if (seen.has(key)) continue;
      seen.add(key);
      out.fails.push({ where: path(el), text: own.slice(0, 40), fg: hex(fg), bg: hex(worstBg), ratio: Math.round(worst * 100) / 100, need, gradient: bgs.length > 1 });
    }
  }
  return out;
})()`;

const frontWindow = `[...document.querySelectorAll('.window')].sort((a, b) => (+b.style.zIndex) - (+a.style.zIndex))[0]`;
const wanted = (name) => !only.length || only.includes(name);
const menuRow = (label) => `[...document.querySelectorAll('.mac-menu-item')].find(e => e.textContent.trim().startsWith(${JSON.stringify(label)}))`;
/** Move the real pointer over an element, so hover handlers run */
const hoverOver = async (t, expr) => {
  const b = await t.ev(`(() => { const r = (${expr}).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  await t.s('Input.dispatchMouseEvent', { type: 'mouseMoved', x: b.x, y: b.y });
  await sleep(200);
};
/** Choose a row of the Apple menu */
const fromAppleMenu = async (t, label) => {
  await t.ev(`document.querySelector('.mac-menu-bar-apple').click()`);
  await sleep(150);
  await t.ev(`${menuRow(label)}.click()`);
  await sleep(300);
};
const settle = async (t) => {
  for (let i = 0; i < 30; i++) {
    const busy = await t.ev(`(() => { const w = ${frontWindow}; if (!w) return false;
      return /loading|connecting|searching/i.test(w.querySelector('.window-content')?.innerText ?? '') || [...w.querySelectorAll('img')].some(i => !i.complete); })()`);
    if (!busy) break;
    await sleep(500);
  }
  await sleep(800);
};

let total = 0, checked = 0, onPicture = 0;
const report = (label, r) => {
  checked += r.checked; onPicture += r.onPicture; total += r.fails.length;
  console.log(`${r.fails.length ? 'FAIL' : 'ok  '}  ${label}: ${r.checked} pieces of text checked, ${r.onPicture} on a picture, ${r.fails.length} too faint`);
  for (const f of r.fails) console.log(`        ${f.ratio}:1 (needs ${f.need})  ${f.fg} on ${f.bg}${f.gradient ? ' (gradient)' : ''}  ${f.where}  "${f.text}"`);
};

// Its screenshots come without CHECK_SHOTS=1
const page = await launch(appUrl, outDir, { width: 1400, height: 900 });
const t = { ...page, shot: (name, selector) => page.shot(name, selector, { force: true }) };
try {
  await t.s('Page.addScriptToEvaluateOnNewDocument', { source: SEED });
  await t.s('Page.reload');
  await t.waitFor(`document.querySelector('.dock-item, .wii-tile')`, 'the desktop');
  await sleep(800);
  const wii = await t.isWii();
  console.log(`theme: ${THEME}${Object.keys(EXTRA).length ? ', settings ' + JSON.stringify(EXTRA) : ''}; <html> data-theme=${await t.ev(`document.documentElement.dataset.theme`)}, data-os=${await t.ev(`document.documentElement.dataset.os`)}, color-scheme ${await t.ev(`getComputedStyle(document.documentElement).colorScheme`)}\n`);
  if (wii) {
    report('the Wii Menu: its channels and clock bar', await t.ev(SCAN(`document.querySelector('.wii-home')`)));
    await t.shot('contrast-wii-menu.png');
    if (wanted('Channel screen')) {
      await t.ev(`document.querySelector('.wii-tile[data-channel]').click()`);
      await t.waitFor(`document.querySelector('.wii-preview .wii-pill-start')`, 'a channel screen', 5000);
      await sleep(300);
      report('a channel\'s screen', await t.ev(SCAN(`document.querySelector('.wii-preview')`)));
      await t.shot('contrast-wii-channel-screen.png');
      await t.ev(`[...document.querySelectorAll('.wii-preview .wii-pill')].find(b => b.textContent.trim() === 'Wii Menu').click()`);
      await sleep(300);
    }
  } else {
    report('menu bar', await t.ev(SCAN(`document.querySelector('.mac-menu-bar')`)));
    report('Dock labels (judged on the Dock\'s own glass)', await t.ev(SCAN(`document.querySelector('.dock')`)));
  }
  if (!wii && wanted('Apple menu')) {
    await t.ev(`document.querySelector('.mac-menu-bar-apple').click()`);
    await sleep(150);
    await hoverOver(t, menuRow('Dock'));
    await hoverOver(t, `document.querySelector('.mac-submenu .mac-menu-item')`);
    report('the Apple menu, its Dock submenu and a highlighted row', await t.ev(SCAN(`document.querySelector('.mac-menu-bar-apple-menu')`)));
    report('the 🍎, highlighted', await t.ev(SCAN(`document.querySelector('.mac-menu-bar-apple')`)));
    await t.shot('contrast-apple-menu.png');
    await t.ev(`document.querySelector('.mac-menu-bar-apple').click()`);
    await sleep(150);
  }
  const apps = await t.appNames();
  let channelBar = false;
  for (const app of apps) {
    if (only.length && !only.includes(app)) continue;
    await t.openApp(app);
    await t.ev(`(() => { document.querySelectorAll('[data-shot]').forEach(e => delete e.dataset.shot); ${frontWindow}.dataset.shot = '1'; })()`);
    if (!wii) await t.ev(`${frontWindow}.querySelector('.window-maximize').click()`);
    await settle(t);
    report(app, await t.ev(SCAN(frontWindow)));
    await t.shot(`contrast-${app.replace(/\W+/g, '-').toLowerCase()}.png`, wii ? undefined : '[data-shot="1"]');
    if (wii && !channelBar) {
      channelBar = true;
      report('the channel bar', await t.ev(SCAN(`document.querySelector('.wii-channel-bar')`)));
    }
    if (app === 'System Preferences' && await t.ev(`!!${frontWindow}.querySelector('.wii-settings')`)) {
      // The Wii's Settings: each page of the list, then each setting's page and Restore Defaults'
      const inSettings = (sel) => `${frontWindow}.querySelector(${JSON.stringify(sel)})`;
      const ids = [];
      for (let page = 1; page < 5; page++) {
        report(`Settings, page ${page}`, await t.ev(SCAN(frontWindow)));
        ids.push(...await t.ev(`[...${frontWindow}.querySelectorAll('.wii-settings-item')].map(b => b.dataset.item)`));
        if (await t.ev(`${inSettings('.wii-settings-arrow:not(.wii-settings-arrow-left)')}.disabled`)) break;
        await t.ev(`${inSettings('.wii-settings-arrow:not(.wii-settings-arrow-left)')}.click()`);
        await sleep(400);
      }
      for (const id of ids) {
        if (!(await t.ev(`!!${inSettings(`[data-item="${id}"]`)}`))) {
          await t.ev(`${inSettings('.wii-settings-arrow:not(:disabled)')}.click()`);
          await sleep(400);
        }
        await t.ev(`${inSettings(`[data-item="${id}"]`)}.click()`);
        await sleep(450);
        report(`Settings, ${await t.ev(`${inSettings('.wii-settings-title')}.textContent`)}`, await t.ev(SCAN(frontWindow)));
        await t.ev(`${inSettings('.wii-settings-back')}.click()`);
        await sleep(400);
      }
    } else if (app === 'System Preferences') {
      // Every pane it shows (the Wii leaves out Desktop and Dock)
      const panes = await t.ev(`[...${frontWindow}.querySelectorAll('.preferences-pane-button')].map(b => b.textContent.trim())`);
      for (const pane of panes) {
        await t.ev(`${frontWindow}.querySelector('.preferences-show-all').click()`);
        await sleep(100);
        await t.ev(`[...${frontWindow}.querySelectorAll('.preferences-pane-button')].find(b => b.textContent.includes(${JSON.stringify(pane)})).click()`);
        await sleep(200);
        report(`System Preferences, ${pane}`, await t.ev(SCAN(frontWindow)));
      }
      await t.ev(`${frontWindow}.querySelector('.preferences-show-all').click()`);
      await sleep(100);
      await t.clickButton('Restore Defaults');
      await sleep(300);
      report('System Preferences, the Restore Defaults sheet', await t.ev(SCAN(`${frontWindow}.querySelector('.preferences-sheet')`)));
      await t.shot('contrast-system-preferences-sheet.png', '[data-shot="1"]');
      await t.ev(`[...${frontWindow}.querySelectorAll('.preferences-sheet button')].find(b => b.textContent === 'Cancel').click()`);
    }
    if (wii && app === apps.find(a => wanted(a)) && wanted('HOME Menu')) {
      await t.ev(`document.querySelector('.wii-home-button').click()`);
      await t.waitFor(`document.querySelector('.wii-homemenu')`, 'the HOME Menu', 5000);
      await sleep(300);
      report('the HOME Menu', await t.ev(SCAN(`document.querySelector('.wii-homemenu')`)));
      await t.shot('contrast-wii-home-menu.png');
      await t.ev(`document.querySelector('.wii-homemenu-close').click()`);
      await sleep(300);
    }
    await t.closeApps();
  }
  // The windows and the alert the Apple menu opens
  const markFront = () => t.ev(`(() => { document.querySelectorAll('[data-shot]').forEach(e => delete e.dataset.shot); ${frontWindow}.dataset.shot = '1'; })()`);
  if (!wii && wanted('About This Mac')) {
    await fromAppleMenu(t, 'About This Mac');
    await markFront();
    await t.ev(`${frontWindow}.querySelector('.window-maximize').click()`);
    await settle(t);
    report('About This Mac', await t.ev(SCAN(frontWindow)));
    await t.shot('contrast-about-this-mac.png', '[data-shot="1"]');
    await t.ev(`[...document.querySelectorAll('.window-close')].forEach(b => b.click())`);
    await sleep(300);
  }
  if (!wii && wanted('Force Quit')) {
    await t.openApp('Terminal');
    await t.openApp('Calculator');
    await t.ev(`[...document.querySelectorAll('.window')].find(w => w.querySelector('.window-title')?.textContent === 'Terminal').querySelector('.window-minimize').click()`);
    await fromAppleMenu(t, 'Force Quit');
    await markFront();
    await t.ev(`${frontWindow}.querySelector('.window-maximize').click()`);
    await t.ev(`${frontWindow}.querySelector('[role="option"]').click()`);
    await sleep(300);
    report('Force Quit, with a minimized window picked', await t.ev(SCAN(frontWindow)));
    await t.shot('contrast-force-quit.png', '[data-shot="1"]');
    await t.ev(`[...document.querySelectorAll('.window-close')].forEach(b => b.click())`);
    await sleep(300);
  }
  if (!wii && wanted('Restart alert')) {
    await fromAppleMenu(t, 'Restart');
    report('Restart\'s alert', await t.ev(SCAN(`document.querySelector('.desktop-alert')`)));
    await t.shot('contrast-restart-alert.png');
    await t.ev(`[...document.querySelectorAll('.desktop-alert button')].find(b => b.textContent === 'Cancel').click()`);
  }
  console.log(`\n${total} piece(s) of text under the bar; ${checked} checked, ${onPicture} left out as on a picture`);
  console.log(`screenshots: ${t.outDir}`);
} finally {
  t.close();
}
