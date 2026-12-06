// Does the Wii theme work? Drives the site in headless Chrome with real
// mouse, key and touch events, pass/fail only, and checks that:
//   - the Mac is the default (no .wii-shell), and choosing Wii in System
//     Preferences' Themes pane turns the page into the Wii at once: data-os,
//     no menu bar or Dock, Preferences full screen as the Wii's Settings,
//     still at the theme (its Theme page), the channel bar with the HOME
//     button; Terminal, opened on the Mac, stays mounted with its typed
//     text;
//   - the HOME Menu opens (focus on its first button) and closes with Close,
//     Escape and a press on the dimmed channel, each handing the focus back
//     to HOME; a press there clicks nothing underneath; its Wii Menu sends
//     every window home, with none showing;
//   - the grid: one channel per Dock app but System Preferences and the
//     Trash, in Dock order, and empty slots to fill out the page of 12; 4
//     wide, fitting without scrolling either way on a laptop; a channel
//     lights under the mouse and the keyboard's focus, and under a finger
//     sliding across a row, each in turn, going out when the finger lifts;
//   - a tile opens its channel's screen (a dialog, Start focused); Escape
//     and Wii Menu go back with the tile focused; Start opens the app full
//     screen, down to the channel bar, with every other window hidden;
//   - an app keeps its state when sent home and opened again; Reset starts
//     it afresh; the HOME Menu's bottom band lists the open channels and
//     switches between them;
//   - the Wii button opens System Preferences, as Settings without the
//     desktop picture and the Dock (Settings in depth:
//     wii-settings-check.mjs); the letter button opens About Me.txt full screen, whose HOME
//     Menu says Close Page and closes it;
//   - every channel opens full screen from the grid, with its icon and
//     title on the channel bar, and a running light on its tile after;
//   - choosing the Mac again (on Settings' Theme page) keeps every window
//     (Terminal's text), with the ones sent home as minimized tiles in the
//     Dock, and Preferences on the Mac's Themes pane; Settings' Restore
//     Defaults goes back to the Mac;
//   - a reload keeps the Wii: the early script sets data-os and the Wii's
//     tokens apply before React draws, and the first thing React draws is
//     the Wii, never the Mac;
//   - dark: the page, the tiles and an app are dark and the text light;
//     Graphite turns the Wii's blue (--blue-450) grey, and without it the
//     Wii's blue replaces the Mac's;
//   - on a 390px phone: 2 columns, the grid scrolls to its last row above
//     the clock bar, nothing is wider than the screen, the clock bar's
//     buttons and clock don't overlap (also with seconds at Larger text), a
//     channel's screen, an app and the HOME Menu fit;
//   - no page errors.
//
//   node .claude/skills/know-how/wii-check.mjs http://127.0.0.1:5199
//
// About 40 seconds, pass/fail only. Every app opens once, so its outside
// requests come from the canned replies (fixtures/).
import { launch, sleep, FAKE_CAMERA } from './cdp.mjs';

const [appUrl = 'http://127.0.0.1:5199'] = process.argv.slice(2);
const KEY = 'macos-1999-settings-v1';
// The channel bar's height, --os-frame-bottom in src/styles/os/wii.css
const BAR = 52;
// Music's backend is off during a check; Camera may find no webcam
const NOISE = [/Guest fetch error/, /Failed to load resource/, /getUserMedia|NotFoundError|Requested device not found/i];

// ---- Page helpers
/** A window by its title: the title bar's on the Mac, aria-label full screen */
const win = (title) => `[...document.querySelectorAll('.window')].find(w => (w.querySelector('.window-title')?.textContent ?? w.getAttribute('aria-label')) === ${JSON.stringify(title)})`;
const SHOWING = `[...document.querySelectorAll('.window:not(.window-hidden)')]`;
const PREFS = win('Preferences');
const attr = (t) => t.ev(`document.documentElement.dataset.os`);
const saved = (t) => t.ev(`(() => { try { return JSON.parse(localStorage.getItem(${JSON.stringify(KEY)})); } catch { return 'blocked'; } })()`);
const focused = (t) => t.ev(`(() => { const a = document.activeElement; return a?.dataset.channel ? 'tile:' + a.dataset.channel : (a?.className || a?.tagName || ''); })()`);
const lit = (t) => t.ev(`[...document.querySelectorAll('.wii-tile-lit')].map(e => e.dataset.channel).join()`);
const box = (t, expr) => t.ev(`(() => { const b = (${expr}).getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height, right: b.right, bottom: b.bottom, cx: b.x + b.width / 2, cy: b.y + b.height / 2 }; })()`);
const tile = (id) => `document.querySelector('.wii-tile[data-channel="${id}"]')`;
const key = async (t, name, code = 27) => {
  await t.s('Input.dispatchKeyEvent', { type: 'keyDown', key: name, code: name, windowsVirtualKeyCode: code });
  await t.s('Input.dispatchKeyEvent', { type: 'keyUp', key: name, code: name, windowsVirtualKeyCode: code });
};
const moveTo = (t, x, y) => t.s('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
const clickIn = (t, scope, selector, text) => t.ev(`(() => {
  const b = [...(${scope}).querySelectorAll(${JSON.stringify(selector)})].find(e => e.textContent.trim().includes(${JSON.stringify(text)}));
  if (!b) return 'missing'; b.click(); return 'ok';
})()`);
/** Preferences' Show All, then a pane by name */
const openPane = async (t, name) => {
  await t.ev(`${PREFS}.querySelector('.preferences-show-all').click()`);
  await sleep(50);
  if (await clickIn(t, PREFS, '.preferences-pane-button', name) !== 'ok') throw new Error(`no pane "${name}"`);
  await t.waitFor(`${PREFS}.querySelector('.preferences-title').textContent === ${JSON.stringify(name)}`, `the ${name} pane`, 5000);
};
/** The Themes pane's card for a system ("Wii", "Mac OS"), or under the Wii its Settings' Theme page's */
const chooseSystem = async (t, name) => {
  const wii = await t.ev(`!!${PREFS}.querySelector('.wii-settings')`);
  if (await clickIn(t, PREFS, wii ? '.wii-settings-choice' : '.preferences-system', name) !== 'ok') throw new Error(`no theme card "${name}"`);
  await t.settle();
};
/** Under the Wii, Settings' title, and its list (Back until there) */
const wiiTitle = (t) => t.ev(`${PREFS}.querySelector('.wii-settings-title')?.textContent`);
const wiiList = async (t) => {
  for (let i = 0; i < 3 && (await wiiTitle(t)) !== 'Settings'; i++) {
    await t.ev(`${PREFS}.querySelector('.wii-settings-back')?.click()`);
    await sleep(100);
  }
  if ((await wiiTitle(t)) !== 'Settings') throw new Error(`Settings' list never came: ${await wiiTitle(t)}`);
};
/** Under the Wii, a button in Settings' list, by its setting ("os", "restore"), turning pages to find it */
const wiiOpen = async (t, item) => {
  await wiiList(t);
  for (let i = 0; i < 4 && !(await t.ev(`!!${PREFS}.querySelector('[data-item="${item}"]')`)); i++) {
    await t.ev(`${PREFS}.querySelector('.wii-settings-arrow:not(.wii-settings-arrow-left)').click()`);
    await sleep(100);
  }
  await t.ev(`${PREFS}.querySelector('[data-item="${item}"]').click()`);
  await t.settle();
};
/** Every button in Settings' list, page by page, ending on the first page */
const wiiItems = async (t) => {
  await wiiList(t);
  const ids = [];
  for (let i = 0; i < 4; i++) {
    ids.push(...await t.ev(`[...${PREFS}.querySelectorAll('.wii-settings-item')].map(b => b.dataset.item)`));
    if (await t.ev(`${PREFS}.querySelector('.wii-settings-arrow:not(.wii-settings-arrow-left)').disabled`)) break;
    await t.ev(`${PREFS}.querySelector('.wii-settings-arrow:not(.wii-settings-arrow-left)').click()`);
    await sleep(100);
  }
  while (!(await t.ev(`${PREFS}.querySelector('.wii-settings-arrow-left').disabled`))) {
    await t.ev(`${PREFS}.querySelector('.wii-settings-arrow-left').click()`);
    await sleep(100);
  }
  return ids;
};
const openHome = async (t) => {
  await t.ev(`document.querySelector('.wii-home-button').click()`);
  await t.waitFor(`document.querySelector('.wii-homemenu')`, 'the HOME Menu', 5000);
  await t.settle();
};
const menuButton = (t, text) => clickIn(t, `document.querySelector('.wii-homemenu')`, 'button', text);
/** HOME, then Wii Menu: back to the grid with no window showing */
const goHome = async (t) => {
  await openHome(t);
  await menuButton(t, 'Wii Menu');
  await t.waitFor(`${SHOWING}.length === 0 && document.querySelector('.wii-home:not(.wii-home-away)')`, 'the Wii Menu', 5000);
  await t.settle();
};
/** A tile, then Start, waiting for the app full screen */
const startChannel = async (t, id) => {
  await t.ev(`${tile(id)}.click()`);
  await t.waitFor(`document.querySelector('.wii-preview .wii-pill-start')`, `${id}'s channel screen`, 5000);
  await t.ev(`document.querySelector('.wii-preview .wii-pill-start').click()`);
  await t.waitFor(`${SHOWING}.length === 1 && document.querySelector('.wii-channel-bar')`, `${id} full screen`, 10000);
  await t.settle();
};
/** The one window showing fills the screen down to the channel bar, which sits right under it */
const fullScreen = (t) => t.ev(`(() => {
  const shown = ${SHOWING};
  if (shown.length !== 1) return { ok: false, detail: shown.length + ' windows showing' };
  const w = shown[0].getBoundingClientRect(), bar = document.querySelector('.wii-channel-bar')?.getBoundingClientRect();
  const ok = shown[0].classList.contains('window-fullscreen') && w.left === 0 && w.top === 0 && Math.abs(w.right - innerWidth) < 1
    && Math.abs(w.bottom - (innerHeight - ${BAR})) < 1 && bar && Math.abs(bar.top - w.bottom) < 3 && Math.abs(bar.bottom - innerHeight) < 1;
  return { ok, title: shown[0].getAttribute('aria-label'), detail: [w.left, w.top, w.right, w.bottom].map(Math.round).join(',') + ' bar ' + Math.round(bar?.top) };
})()`);
const reload = async (t, until) => {
  await t.s('Page.reload');
  await sleep(500);
  await t.waitFor(until, 'the page after a reload', 20000);
  await t.settle();
};
/** Relative luminance: about 1 for white, near 0 for black */
const LUM = `(c) => { const p = c.match(/[\\d.]+/g).map(Number).slice(0, 3).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2]; }`;
const lum = (t, expr, prop = 'backgroundColor') => t.ev(`(${LUM})(getComputedStyle(${expr})[${JSON.stringify(prop)}])`);
const token = (t, name) => t.ev(`getComputedStyle(document.documentElement).getPropertyValue(${JSON.stringify(name)}).trim().toLowerCase()`);
/**
 * Anything drawn past the left or right edge of the screen, or a page that
 * scrolls sideways. A box is cut by any ancestor narrower than the screen
 * that clips its overflow (a tile's face, the channel screen's stage), as
 * the banners' moving parts are; the screen-wide ones would hide the very
 * overflow this looks for.
 */
const widerThanScreen = (t, scope = '.wii-shell') => t.ev(`(() => {
  const drawn = (e) => {
    const r = e.getBoundingClientRect();
    let { left, right } = r;
    for (let a = e.parentElement; a; a = a.parentElement) {
      if (getComputedStyle(a).overflowX === 'visible') continue;
      const b = a.getBoundingClientRect();
      if (b.left > 0.5 || b.right < innerWidth - 0.5) { left = Math.max(left, b.left); right = Math.min(right, b.right); }
    }
    return { left, right, width: r.width && right - left };
  };
  const out = [...document.querySelectorAll(${JSON.stringify(scope)} + ' *')].filter(e => e.getClientRects().length && !e.closest('.window-hidden, .wii-home-away'))
    .filter(e => { const r = drawn(e); return r.width > 0 && (r.right > innerWidth + 1 || r.left < -1); })
    .map(e => (e.className?.baseVal ?? e.className) || e.tagName);
  if (document.documentElement.scrollWidth > innerWidth) out.push('the page scrolls sideways');
  return [...new Set(out)].slice(0, 5);
})()`);
/** The clock bar's three parts, left to right, with no overlap */
const clockBarClear = (t) => t.ev(`(() => {
  const [l, c, r] = ['.wii-round-left', '.wii-clock', '.wii-round-right'].map(s => document.querySelector(s).getBoundingClientRect());
  return { ok: l.right <= c.left && c.right <= r.left && l.left >= 0 && r.right <= innerWidth, detail: [l.left, l.right, c.left, c.right, r.left, r.right].map(Math.round).join(' ') };
})()`);

// Records, before React draws, what the early script put on <html>, and
// whether the Wii's tokens (--os-frame-bottom) apply as the styles arrive;
// then the class of the first thing React draws
const RECORD_EARLY = `(() => {
  new MutationObserver((_, obs) => {
    if (!document.body) return;
    obs.disconnect();
    window.__earlyOs = document.documentElement.getAttribute('data-os');
  }).observe(document, { childList: true, subtree: true });
  const styles = new MutationObserver(() => {
    if (getComputedStyle(document.documentElement).getPropertyValue('--os-frame-bottom').trim()) {
      window.__wiiTokensBeforeReact = !document.querySelector('#root > *');
      styles.disconnect();
    }
  });
  styles.observe(document, { childList: true, subtree: true });
  const drawn = new MutationObserver(() => {
    const first = document.querySelector('#root > *');
    if (!first) return;
    window.__firstDrawn = first.className;
    drawn.disconnect();
  });
  drawn.observe(document, { childList: true, subtree: true });
})()`;

// ================= A laptop
let t = await launch(appUrl, undefined, { width: 1280, height: 900, chromeArgs: FAKE_CAMERA });
try {
  // ---- The Mac, by default
  t.check('the Mac by default: data-os="mac", a desktop with a menu bar and Dock, no Wii', (await attr(t)) === 'mac'
    && await t.ev(`!!document.querySelector('.desktop .mac-menu-bar') && !!document.querySelector('.dock') && !document.querySelector('.wii-shell')`));
  const dock = await t.ev(`[...document.querySelectorAll('.dock-item:not(.minimized-window)')].map(d => ({ name: d.querySelector('.dock-label').textContent, icon: d.querySelector('img').getAttribute('src') }))`);
  const channels = dock.filter(d => d.name !== 'System Preferences' && d.name !== 'Trash');
  const macBlue = await token(t, '--blue-450');
  // Terminal, opened on the Mac, to prove the switch keeps it
  await t.openApp('Terminal');
  await t.typeInto('.terminal-input-field', 'typed on the Mac');
  await t.ev(`document.querySelector('.terminal-input-field').dataset.probe = '1'`);
  const terminalText = () => t.ev(`(() => { const f = ${win('Terminal')}?.querySelector('.terminal-input-field'); return f ? f.value + (f.dataset.probe ? ' (same field)' : '') : 'no field'; })()`);

  // ---- Dock, System Preferences, Themes, Wii
  await t.openApp('System Preferences');
  await openPane(t, 'Themes');
  const cards = await t.ev(`[...${PREFS}.querySelectorAll('.preferences-system-name')].map(e => e.textContent.trim())`);
  t.check('the Themes pane offers Mac OS and Wii, Mac OS chosen', /^Mac OS/.test(cards[0]) && /^Wii/.test(cards[1]) && /Mac OS/.test(await t.ev(`${PREFS}.querySelector('.preferences-system-selected')?.textContent`)), cards.join(' | '));
  await chooseSystem(t, 'Wii');
  t.check('choosing Wii: data-os="wii" at once, saved with the settings', (await attr(t)) === 'wii' && (await saved(t))?.os === 'wii', JSON.stringify(await saved(t)));
  t.check('the page is the Wii: .wii-shell, no menu bar, no Dock, no desktop', await t.ev(`!!document.querySelector('.wii-shell') && !document.querySelector('.mac-menu-bar, .dock, .desktop')`));
  const fs = await fullScreen(t);
  t.check('Preferences is the one window showing, full screen down to the channel bar', fs.ok && fs.title === 'Preferences', fs.detail);
  t.check('…now the Wii\'s Settings, still at the theme: its Theme page, with Wii chosen', (await wiiTitle(t)) === 'Theme'
    && !(await t.ev(`!!${PREFS}.querySelector('.preferences-toolbar')`))
    && /Wii/.test(await t.ev(`${PREFS}.querySelector('.wii-settings-choice-chosen')?.textContent`)), await wiiTitle(t));
  t.check('the channel bar names it, with the HOME button', (await t.ev(`document.querySelector('.wii-channel-bar-title')?.textContent`)) === 'Preferences'
    && (await t.ev(`document.querySelector('.wii-home-button')?.getAttribute('aria-expanded')`)) === 'false');
  t.check('Terminal stays mounted, hidden and inert, with its text', (await terminalText()) === 'typed on the Mac (same field)'
    && await t.ev(`(() => { const w = ${win('Terminal')}; return w.classList.contains('window-hidden') && w.inert && getComputedStyle(w).visibility === 'hidden'; })()`), await terminalText());
  t.check('the Wii turns the --blue-* ramp its own light blue', (await token(t, '--blue-450')) === '#34beed' && macBlue !== '#34beed', `${macBlue} -> ${await token(t, '--blue-450')}`);

  // ---- The HOME Menu
  await openHome(t);
  t.check('HOME opens the HOME Menu, a dialog, its first button focused', await t.ev(`document.querySelector('.wii-homemenu').getAttribute('role') === 'dialog' && document.activeElement?.textContent === 'Wii Menu'`)
    && (await t.ev(`document.querySelector('.wii-home-button').getAttribute('aria-expanded')`)) === 'true', await focused(t));
  const band = await t.ev(`[...document.querySelectorAll('.wii-homemenu-channel')].map(b => b.textContent + (b.getAttribute('aria-current') ? '*' : ''))`);
  t.check('its bottom band lists the open windows, the current one marked', band.join() === 'Terminal,Preferences*', band.join());
  await t.ev(`document.querySelector('.wii-homemenu-close').click()`);
  await t.settle();
  t.check('Close shuts it and focuses HOME', !(await t.ev(`!!document.querySelector('.wii-homemenu')`)) && (await focused(t)) === 'wii-home-button', await focused(t));
  await openHome(t);
  await key(t, 'Escape');
  await t.settle();
  t.check('Escape shuts it and focuses HOME', !(await t.ev(`!!document.querySelector('.wii-homemenu')`)) && (await focused(t)) === 'wii-home-button', await focused(t));
  await openHome(t);
  // A press on the dimmed channel, right over Settings' Mac OS choice: a
  // corner of it the HOME Menu leaves dimmed, not under one of its buttons
  const pressAt = await t.ev(`(() => {
    const b = [...${PREFS}.querySelectorAll('.wii-settings-choice')].find(e => e.textContent.includes('Mac OS')).getBoundingClientRect();
    const spots = [[b.left + 12, b.top + 12], [b.left + 12, b.bottom - 12], [b.right - 12, b.top + 12], [b.right - 12, b.bottom - 12]];
    const dimmed = ([x, y]) => { const e = document.elementFromPoint(x, y); return e?.closest('.wii-homemenu') && !e.closest('button') && y > 120; };
    const [x, y] = spots.find(dimmed) ?? [-1, -1];
    return { x, y };
  })()`);
  t.check('(the spot pressed is the dimmed channel, over the Mac OS choice, on none of the HOME Menu\'s buttons)', pressAt.x >= 0, JSON.stringify(pressAt));
  await t.clickAt(pressAt.x, pressAt.y);
  await t.settle();
  t.check('a press on the dimmed channel shuts it, and clicks nothing underneath', !(await t.ev(`!!document.querySelector('.wii-homemenu')`)) && (await attr(t)) === 'wii');
  t.check('…and focuses HOME', (await focused(t)) === 'wii-home-button', `focus on ${await focused(t)}`);
  await goHome(t);
  t.check('Wii Menu: back to the grid, no window showing, no channel bar', await t.ev(`!document.querySelector('.wii-channel-bar, .wii-homemenu') && document.querySelectorAll('.window.window-minimized').length === 2`));

  // ---- The grid
  const grid = await t.ev(`({
    names: [...document.querySelectorAll('.wii-tile[data-channel]')].map(e => e.getAttribute('aria-label').replace(/ channel(, open)?$/, '')),
    ids: [...document.querySelectorAll('.wii-tile[data-channel]')].map(e => e.dataset.channel),
    empty: document.querySelectorAll('.wii-tile-empty').length,
    firstRow: [...document.querySelectorAll('.wii-tile')].filter((e, _, all) => Math.abs(e.getBoundingClientRect().top - all[0].getBoundingClientRect().top) < 2).length
  })`);
  const ids = grid.ids;
  t.check(`one channel per Dock app but System Preferences and the Trash (${channels.length}), in Dock order`, grid.names.join() === channels.map(c => c.name).join(), grid.names.join());
  t.check('empty slots fill out the page of 12', grid.empty === (12 - (channels.length % 12)) % 12 && (grid.names.length + grid.empty) % 12 === 0, `${grid.names.length} + ${grid.empty}`);
  t.check('4 wide on a laptop', grid.firstRow === 4, grid.firstRow);
  const area = await t.ev(`(() => { const a = document.querySelector('.wii-grid-area'); return { sw: a.scrollWidth, cw: a.clientWidth, sh: a.scrollHeight, ch: a.clientHeight }; })()`);
  const past = await widerThanScreen(t);
  t.check('the grid fits: no scrolling sideways, nor up and down on a laptop', area.sw <= area.cw && area.sh <= area.ch + 1 && past.length === 0, `${JSON.stringify(area)} ${past.join(', ')}`);
  t.check('Terminal\'s tile shows it is running', await t.ev(`!!${tile('terminal')}.querySelector('.wii-tile-running') && /open$/.test(${tile('terminal')}.getAttribute('aria-label'))`));

  // The mouse lights a channel, and the next, and none when it leaves
  const centres = [];
  for (const id of ids.slice(0, 5)) centres.push(await box(t, tile(id)));
  await moveTo(t, centres[2].cx, centres[2].cy);
  await sleep(50);
  const hover1 = await lit(t);
  await moveTo(t, centres[4].cx, centres[4].cy);
  await sleep(50);
  const hover2 = await lit(t);
  // Off the grid, over the clock bar
  await moveTo(t, 640, 880);
  await sleep(50);
  const hover3 = await lit(t);
  t.check('the mouse lights the channel under it, one at a time, and none once it leaves', hover1 === ids[2] && hover2 === ids[4] && hover3 === '', `${hover1} / ${hover2} / ${hover3 || 'none'}`);
  await t.ev(`${tile(ids[1])}.focus()`);
  t.check('the keyboard\'s focus lights its channel', (await lit(t)) === ids[1]);
  await t.ev(`document.activeElement.blur()`);
  await t.settle();

  // A finger sliding along the first row lights each channel in turn
  await t.s('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  // Once Chrome takes the slide for a pan, the page hears each touchmove a
  // moment after it is sent: wait for the light to move, up to a second
  const row = centres.slice(0, 4);
  const seen = [];
  const litNow = async (expected) => {
    await t.waitFor(`[...document.querySelectorAll('.wii-tile-lit')].map(e => e.dataset.channel).join() === ${JSON.stringify(expected)}`, 'the light', 1000).catch(() => {});
    return lit(t);
  };
  await t.s('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: row[0].cx, y: row[0].cy }] });
  seen.push(await litNow(ids[0]));
  for (let i = 1; i < row.length; i++) {
    for (let k = 1; k <= 6; k++) {
      await t.s('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: row[i - 1].cx + ((row[i].cx - row[i - 1].cx) * k) / 6, y: row[0].cy }] });
    }
    seen.push(await litNow(ids[i]));
  }
  await t.s('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const afterLift = await litNow('');
  t.check('a finger sliding along a row lights each channel in turn', seen.join() === ids.slice(0, 4).join(), seen.join(' -> '));
  t.check('…and lifting it puts the light out, opening nothing', afterLift === '' && !(await t.ev(`!!document.querySelector('.wii-preview')`)), afterLift);
  await t.s('Emulation.setTouchEmulationEnabled', { enabled: false });

  // ---- A channel's screen
  await t.ev(`${tile('calculator')}.click()`);
  await t.waitFor(`document.querySelector('.wii-preview')`, 'Calculator\'s channel screen', 5000);
  await t.settle();
  t.check('a tile opens its channel\'s screen, a dialog with Start focused', await t.ev(`(() => { const p = document.querySelector('.wii-preview'); return p.getAttribute('role') === 'dialog' && p.getAttribute('aria-label') === 'Calculator channel' && document.activeElement === p.querySelector('.wii-pill-start'); })()`)
    && await t.ev(`document.querySelector('.wii-home-menu').inert`), await focused(t));
  await key(t, 'Escape');
  await t.settle();
  t.check('Escape goes back to the grid, Calculator\'s tile focused', !(await t.ev(`!!document.querySelector('.wii-preview')`)) && (await focused(t)) === 'tile:calculator', await focused(t));
  await t.ev(`${tile('terminal')}.click()`);
  await t.waitFor(`document.querySelector('.wii-preview')`, 'Terminal\'s channel screen', 5000);
  await clickIn(t, `document.querySelector('.wii-preview')`, 'button', 'Wii Menu');
  await t.settle();
  t.check('its Wii Menu button does too, Terminal\'s tile focused', !(await t.ev(`!!document.querySelector('.wii-preview')`)) && (await focused(t)) === 'tile:terminal', await focused(t));

  // ---- Start, full screen, state kept, Reset
  await startChannel(t, 'terminal');
  const term = await fullScreen(t);
  t.check('Start opens Terminal full screen, down to the channel bar, every other window hidden', term.ok && term.title === 'Terminal', term.detail);
  t.check('the Wii Menu is out of the way (inert, not drawn)', await t.ev(`(() => { const h = document.querySelector('.wii-home'); return h.inert && getComputedStyle(h).display === 'none'; })()`));
  t.check('Terminal has what was typed on the Mac, in the same field', (await terminalText()) === 'typed on the Mac (same field)', await terminalText());
  await t.typeInto('.terminal-input-field', 'kept in the Wii');
  await goHome(t);
  await startChannel(t, 'terminal');
  t.check('sent home and opened again, Terminal keeps its text and its field', (await terminalText()) === 'kept in the Wii (same field)', await terminalText());
  await openHome(t);
  await menuButton(t, 'Reset');
  await t.waitFor(`${win('Terminal')} && !${win('Terminal')}.querySelector('.terminal-input-field')?.dataset.probe && ${SHOWING}.length === 1`, 'Terminal reset', 5000);
  await t.settle();
  const reset = await fullScreen(t);
  t.check('Reset starts Terminal afresh, full screen', (await terminalText()) === '' && reset.ok && reset.title === 'Terminal' && (await t.ev(`[...document.querySelectorAll('.window')].filter(w => w.getAttribute('aria-label') === 'Terminal').length`)) === 1, `${await terminalText() || 'empty'}; ${reset.detail}`);
  await t.typeInto('.terminal-input-field', 'after reset');
  await t.ev(`document.querySelector('.terminal-input-field').dataset.probe = '2'`);

  // Two channels, switched from the HOME Menu's bottom band
  await goHome(t);
  await startChannel(t, 'calculator');
  await openHome(t);
  const band2 = await t.ev(`[...document.querySelectorAll('.wii-homemenu-channel')].map(b => b.textContent + (b.getAttribute('aria-current') ? '*' : ''))`);
  t.check('the band lists Preferences, Terminal and Calculator, Calculator current', band2.length === 3 && band2.includes('Calculator*') && band2.includes('Terminal') && band2.includes('Preferences'), band2.join());
  await clickIn(t, `document.querySelector('.wii-homemenu-bottom')`, 'button', 'Terminal');
  await t.settle();
  const toTerminal = await fullScreen(t);
  t.check('a channel in the band switches to it, the menu shut', toTerminal.ok && toTerminal.title === 'Terminal' && (await terminalText()) === 'after reset (same field)' && !(await t.ev(`!!document.querySelector('.wii-homemenu')`)), toTerminal.title);
  await openHome(t);
  await clickIn(t, `document.querySelector('.wii-homemenu-bottom')`, 'button', 'Calculator');
  await t.settle();
  const toCalc = await fullScreen(t);
  t.check('…and back again', toCalc.ok && toCalc.title === 'Calculator' && (await t.ev(`${win('Terminal')}.classList.contains('window-hidden')`)), toCalc.title);

  // ---- The clock bar's round buttons
  await goHome(t);
  await t.ev(`document.querySelector('.wii-round-left').click()`);
  await t.waitFor(`${SHOWING}.length === 1`, 'Preferences', 5000);
  await t.settle();
  const prefsFs = await fullScreen(t);
  t.check('the Wii button opens System Preferences full screen', prefsFs.ok && prefsFs.title === 'Preferences', prefsFs.title);
  const listed = await wiiItems(t);
  t.check('…as the Wii\'s Settings, leaving out the desktop picture and the Dock', listed.join() === 'os,theme,textSize,highlight,clock,clockSeconds,restore', listed.join());
  await goHome(t);
  await t.ev(`document.querySelector('.wii-round-right').click()`);
  await t.waitFor(`${SHOWING}.length === 1`, 'About Me.txt', 5000);
  await t.settle();
  const letter = await fullScreen(t);
  t.check('the letter button opens About Me.txt in its own window, full screen', letter.ok && letter.title === 'About Me.txt' && (await t.ev(`document.querySelector('.wii-channel-bar-title').textContent`)) === 'About Me.txt', letter.title);
  await openHome(t);
  const middle = await t.ev(`[...document.querySelectorAll('.wii-homemenu-big')].map(b => b.textContent)`);
  t.check('its HOME Menu offers Close Page, not Reset', middle.join() === 'Wii Menu,Close Page', middle.join());
  await menuButton(t, 'Close Page');
  await t.waitFor(`!${win('About Me.txt')}`, 'About Me.txt to close', 5000);
  await t.settle();
  t.check('Close Page closes it, back on the grid', await t.ev(`${SHOWING}.length === 0 && !!document.querySelector('.wii-home:not(.wii-home-away)')`));

  // ---- Every channel opens full screen
  const failed = [];
  for (const c of channels) {
    const id = ids[channels.indexOf(c)];
    try {
      await startChannel(t, id);
      const f = await fullScreen(t);
      const shown = await t.ev(`({ content: ${SHOWING}[0].querySelector('.window-content').children.length, bar: document.querySelector('.wii-channel-bar-title').textContent, icon: document.querySelector('.wii-channel-bar-icon')?.getAttribute('src') })`);
      if (!f.ok || !shown.content || shown.bar !== f.title || shown.icon !== c.icon) failed.push(`${c.name}: ${f.detail} ${JSON.stringify(shown)}`);
      await goHome(t);
      if (!(await t.ev(`!!${tile(id)}.querySelector('.wii-tile-running')`))) failed.push(`${c.name}: no running light`);
    } catch (e) { failed.push(`${c.name}: ${e.message}`); }
  }
  t.check(`every channel opens full screen, its icon and title on the channel bar, its tile lit as running after (${channels.length})`, failed.length === 0, failed.join(' | '));

  // ---- Back to the Mac
  await t.ev(`document.querySelector('.wii-round-left').click()`);
  await t.waitFor(`${SHOWING}.length === 1`, 'Preferences', 5000);
  await wiiOpen(t, 'os');
  const windowsBefore = await t.ev(`document.querySelectorAll('.window').length`);
  await chooseSystem(t, 'Mac OS');
  t.check('choosing Mac OS: data-os="mac", the desktop, menu bar and Dock, no Wii', (await attr(t)) === 'mac'
    && await t.ev(`!!document.querySelector('.desktop .mac-menu-bar') && !!document.querySelector('.dock') && !document.querySelector('.wii-shell, .wii-channel-bar')`));
  t.check('…and Preferences is the Mac\'s again, still at the theme: its Themes pane', (await t.ev(`${PREFS}.querySelector('.preferences-title')?.textContent`)) === 'Themes');
  const mac2 = await t.ev(`({ windows: document.querySelectorAll('.window').length, fullscreen: document.querySelectorAll('.window-fullscreen, .window-hidden:not(.window-minimized)').length,
    minimized: [...document.querySelectorAll('.window.window-minimized')].map(w => w.dataset.windowId), tiles: [...document.querySelectorAll('.dock .minimized-window')].flatMap(d => d.dataset.windowIds.split(' ')),
    front: document.querySelector('.window.window-active .window-title')?.textContent })`);
  t.check('every window is kept, as a Mac window again, Preferences in front', mac2.windows === windowsBefore && mac2.fullscreen === 0 && mac2.front === 'Preferences', JSON.stringify(mac2));
  t.check('the windows sent home are minimized tiles in the Dock', mac2.minimized.length === windowsBefore - 1 && [...mac2.minimized].sort().join() === [...mac2.tiles].sort().join(), `${mac2.minimized.length} minimized, ${mac2.tiles.length} tiles`);
  await t.ev(`document.querySelector('.dock [data-window-ids~="' + ${win('Terminal')}.dataset.windowId + '"]').click()`);
  await t.settle();
  t.check('Terminal\'s tile brings it back with its text and field', (await terminalText()) === 'after reset (same field)' && !(await t.ev(`${win('Terminal')}.classList.contains('window-minimized')`)), await terminalText());

  // ---- Restore Defaults goes back to the Mac
  await t.ev(`[...document.querySelectorAll('.dock-item')].find(d => d.querySelector('.dock-label')?.textContent === 'System Preferences').click()`);
  await t.settle();
  await chooseSystem(t, 'Wii');
  t.check('(the Wii again, Preferences in front)', (await attr(t)) === 'wii' && (await fullScreen(t)).title === 'Preferences');
  await wiiOpen(t, 'restore');
  await clickIn(t, PREFS, '.wii-settings-button', 'Restore');
  await t.waitFor(`document.documentElement.dataset.os === 'mac'`, 'the Mac', 5000);
  await t.settle();
  t.check('Restore Defaults in the Wii goes back to the Mac, nothing saved', (await t.ev(`!!document.querySelector('.desktop .dock')`)) && (await saved(t)) === null);
  t.check('…keeping Terminal and its text', (await terminalText()) === 'after reset (same field)', await terminalText());

  // ---- A reload keeps the Wii, set before React draws
  await t.ev(`localStorage.setItem(${JSON.stringify(KEY)}, '{"os":"wii"}')`);
  await t.s('Page.addScriptToEvaluateOnNewDocument', { source: RECORD_EARLY });
  await reload(t, `document.querySelector('.wii-grid')`);
  const early = await t.ev(`({ os: window.__earlyOs, tokens: window.__wiiTokensBeforeReact, first: window.__firstDrawn })`);
  t.check('a reload keeps the Wii', (await attr(t)) === 'wii' && (await t.ev(`!!document.querySelector('.wii-shell .wii-home:not(.wii-home-away)')`)) && !(await t.ev(`!!document.querySelector('.desktop, .dock')`)));
  t.check('the early script set data-os="wii", and the Wii\'s tokens applied, before React drew', early.os === 'wii' && early.tokens === true, JSON.stringify(early));
  t.check('the first thing React drew was the Wii, not the Mac', early.first === 'wii-shell', early.first);

  // ---- Dark, with Graphite
  await t.ev(`localStorage.setItem(${JSON.stringify(KEY)}, '{"os":"wii","theme":"dark","highlight":"graphite"}')`);
  await reload(t, `document.querySelector('.wii-grid')`);
  const dark = {
    page: await lum(t, `document.querySelector('.wii-shell')`),
    tile: await lum(t, `document.querySelector('.wii-tile-face')`),
    clock: await lum(t, `document.querySelector('.wii-clock-time')`, 'color')
  };
  t.check('dark: the Wii Menu is dark, its tiles too, the clock light', dark.page < 0.05 && dark.tile < 0.05 && dark.clock > 0.5, JSON.stringify(Object.fromEntries(Object.entries(dark).map(([k, v]) => [k, v.toFixed(3)]))));
  t.check('Graphite under the Wii: --blue-450 is grey', (await token(t, '--blue-450')) === '#99a2af', await token(t, '--blue-450'));
  await t.ev(`${tile(ids[0])}.focus()`);
  await t.settle();
  const ring = await t.ev(`getComputedStyle(${tile(ids[0])}.querySelector('.wii-tile-face')).borderTopColor`);
  t.check('…so a lit channel\'s ring is grey too', ring === 'rgb(153, 162, 175)', ring);
  await t.ev(`document.activeElement.blur()`);
  await startChannel(t, ids[0]);
  t.check('dark: an app full screen is dark, the channel bar\'s text light', (await lum(t, `${SHOWING}[0].querySelector('.window-content')`)) < 0.05 && (await lum(t, `document.querySelector('.wii-channel-bar-title')`, 'color')) > 0.3);
  await t.ev(`document.documentElement.dataset.highlight = 'blue'`);
  t.check('Blue again: the Wii\'s blue', (await token(t, '--blue-450')) === '#34beed', await token(t, '--blue-450'));
} catch (e) {
  t.check('laptop script', false, e.message);
} finally {
  t.finish(NOISE);
  t.close();
}

// ================= A 390px phone
t = await launch(appUrl, undefined, { width: 390, height: 844 });
try {
  await t.ev(`localStorage.setItem(${JSON.stringify(KEY)}, '{"os":"wii"}')`);
  await reload(t, `document.querySelector('.wii-grid')`);
  const columns = await t.ev(`[...document.querySelectorAll('.wii-tile')].filter((e, _, all) => Math.abs(e.getBoundingClientRect().top - all[0].getBoundingClientRect().top) < 2).length`);
  t.check('phone: 2 columns', columns === 2, columns);
  t.check('phone: nothing wider than the screen', (await widerThanScreen(t)).length === 0, (await widerThanScreen(t)).join(', '));
  const scroll = await t.ev(`(() => {
    const a = document.querySelector('.wii-grid-area');
    const can = a.scrollHeight > a.clientHeight;
    a.scrollTop = a.scrollHeight;
    const last = [...document.querySelectorAll('.wii-tile')].at(-1).getBoundingClientRect();
    const bar = document.querySelector('.wii-bar').getBoundingClientRect();
    const out = { can, top: a.scrollTop, lastBottom: Math.round(last.bottom), barTop: Math.round(bar.top) };
    a.scrollTop = 0;
    return out;
  })()`);
  t.check('phone: the grid scrolls, to a last row above the clock bar', scroll.can && scroll.top > 0 && scroll.lastBottom <= scroll.barTop, JSON.stringify(scroll));
  const bar = await clockBarClear(t);
  t.check('phone: the clock bar\'s buttons and clock don\'t overlap', bar.ok, bar.detail);

  // A channel's screen, an app and the HOME Menu
  await t.ev(`${tile('finder')}.click()`);
  await t.waitFor(`document.querySelector('.wii-preview .wii-pill-start')`, 'Finder\'s channel screen', 5000);
  await t.settle();
  t.check('phone: a channel\'s screen fits', (await widerThanScreen(t, '.wii-preview')).length === 0 && await t.ev(`[...document.querySelectorAll('.wii-preview button')].every(b => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; })`));
  await t.ev(`document.querySelector('.wii-preview .wii-pill-start').click()`);
  await t.waitFor(`${SHOWING}.length === 1`, 'Finder full screen', 10000);
  await t.settle();
  const phoneFs = await fullScreen(t);
  t.check('phone: Finder full screen, down to the channel bar', phoneFs.ok && phoneFs.title === 'Finder', phoneFs.detail);
  await openHome(t);
  const menu = await t.ev(`(() => {
    const parts = ['.wii-homemenu-top', '.wii-homemenu-middle', '.wii-homemenu-bottom'].map(s => document.querySelector(s).getBoundingClientRect());
    const buttons = [...document.querySelectorAll('.wii-homemenu button')].map(b => b.getBoundingClientRect());
    const inside = (r) => r.left >= 0 && r.right <= innerWidth + 0.5 && r.top >= 0 && r.bottom <= innerHeight + 0.5;
    const big = [...document.querySelectorAll('.wii-homemenu-big')].map(b => b.getBoundingClientRect());
    return { ok: parts.every(inside) && buttons.every(inside) && big.every(b => b.top >= parts[0].bottom && b.bottom <= parts[2].top) && parts[0].bottom <= parts[1].top + 0.5 && parts[1].bottom <= parts[2].top + 0.5,
      detail: parts.map(p => Math.round(p.top) + '-' + Math.round(p.bottom)).join(' ') + ' big ' + big.map(b => Math.round(b.top) + '-' + Math.round(b.bottom)).join(' ') };
  })()`);
  t.check('phone: the HOME Menu fits, its buttons between its bands', menu.ok && (await widerThanScreen(t, '.wii-homemenu')).length === 0, menu.detail);
  await menuButton(t, 'Wii Menu');
  await t.settle();

  // The clock bar at its widest: seconds, at Larger text
  await t.ev(`localStorage.setItem(${JSON.stringify(KEY)}, '{"os":"wii","clockSeconds":true,"textSize":"larger"}')`);
  await reload(t, `document.querySelector('.wii-grid')`);
  const wide = await clockBarClear(t);
  t.check('phone: with seconds at Larger text, the clock bar still doesn\'t overlap', wide.ok, wide.detail);
  t.check('phone: …and nothing is wider than the screen', (await widerThanScreen(t)).length === 0, (await widerThanScreen(t)).join(', '));
} catch (e) {
  t.check('phone script', false, e.message);
} finally {
  t.finish(NOISE);
  t.close();
}
