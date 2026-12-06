// Does System Preferences work as the Wii's Settings (OS/Wii/WiiSettings.tsx)?
// Drives it in headless Chrome with real clicks, keys and a finger, pass/fail
// only, and checks that:
//   - the Wii button opens it full screen as Settings, not the Mac's Show
//     All: a title band, the list four to a page with each setting's
//     current choice, page dots, and no way home of its own (HOME is that);
//   - the arrows, the arrow keys and a sideways swipe turn the page, the
//     focus staying on the list when an arrow hides;
//   - a setting opens its own page, titled with its name, a radio group of
//     big choices with the current one lit and focused; a click and the
//     arrow keys choose, at once, on <html> and saved; Back goes to the
//     list on the right page, the focus on the button pressed, which shows
//     the new choice;
//   - the Clock page shows each clock at a quarter to four, with seconds
//     once Seconds is on; the Theme page shows both themes' pictures;
//   - Restore Defaults asks first, Cancel focused; Cancel changes nothing;
//   - dark: the screen is dark and its text light;
//   - on a phone, upright and on its side, every page fits: nothing wider
//     than the screen, nothing scrolls, Back and the choices all in view;
//   - choosing Mac OS on the Theme page turns the site into the Mac, with
//     Preferences on the Mac's Themes pane;
//   - no page errors.
//
//   node .claude/skills/know-how/wii-settings-check.mjs http://127.0.0.1:5199
//
// About 20 seconds. How the screen fits: the system-map skill, themes.md.
import { launch, sleep } from './cdp.mjs';

const [appUrl = 'http://127.0.0.1:5199'] = process.argv.slice(2);
const KEY = 'macos-1999-settings-v1';

// ---- Page helpers
// Its window: named by its title bar on the Mac, by aria-label under the Wii
const PREFS = `[...document.querySelectorAll('.window')].find(w => (w.querySelector('.window-title')?.textContent ?? w.getAttribute('aria-label')) === 'Preferences')`;
const IN = (selector) => `${PREFS}?.querySelector(${JSON.stringify(selector)})`;
const ALL = (selector) => `[...(${PREFS}?.querySelectorAll(${JSON.stringify(selector)}) ?? [])]`;
const title = (t) => t.ev(`${IN('.wii-settings-title')}?.textContent`);
const items = (t) => t.ev(`${ALL('.wii-settings-item')}.map(b => b.dataset.item + '=' + (b.querySelector('.wii-settings-item-value')?.textContent ?? ''))`);
const focused = (t) => t.ev(`(() => { const a = document.activeElement; return a?.dataset?.item ?? (a?.type === 'radio' ? 'radio:' + a.closest('label').textContent.trim() : a?.className || a?.tagName); })()`);
const html = (t, name) => t.ev(`document.documentElement.dataset.${name}`);
const saved = (t) => t.ev(`(() => { try { return JSON.parse(localStorage.getItem(${JSON.stringify(KEY)})) ?? {}; } catch { return {}; } })()`);
const chosen = (t) => t.ev(`${IN('.wii-settings-choice-chosen')}?.textContent.trim()`);
const centre = (t, expr) => t.ev(`(() => { const b = (${expr}).getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; })()`);
/** A real click in the middle of an element */
const click = async (t, expr) => {
  const c = await centre(t, expr);
  await t.clickAt(c.x, c.y);
  await sleep(200);
};
const item = (id) => `${IN(`[data-item="${id}"]`)}`;
const choice = (text) => `${ALL('.wii-settings-choice')}.find(l => l.textContent.includes(${JSON.stringify(text)}))`;
const next = IN('.wii-settings-arrow:not(.wii-settings-arrow-left)');
const prev = IN('.wii-settings-arrow-left');
const key = async (t, name, code) => {
  await t.s('Input.dispatchKeyEvent', { type: 'keyDown', key: name, code: name, windowsVirtualKeyCode: code });
  await t.s('Input.dispatchKeyEvent', { type: 'keyUp', key: name, code: name, windowsVirtualKeyCode: code });
  await sleep(200);
};
/** Back to the list, then the button for a setting, turning the page if it is on the other */
const openItem = async (t, id) => {
  while ((await title(t)) !== 'Settings') await click(t, IN('.wii-settings-back'));
  if (!(await t.ev(`!!${item(id)}`))) await click(t, (await t.ev(`${next}.disabled`)) ? prev : next);
  await click(t, item(id));
};
const back = (t) => click(t, IN('.wii-settings-back'));
/** Everything in Settings inside the screen, nothing scrolling, Back and the choices in view */
const fits = (t) => t.ev(`(() => {
  const root = ${IN('.wii-settings')}, body = root.querySelector('.wii-settings-body');
  const out = [...root.querySelectorAll('*')].filter(e => e.getClientRects().length).filter(e => {
    const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1);
  }).map(e => e.className?.baseVal ?? e.className);
  const inView = [...root.querySelectorAll('.wii-settings-choice, .wii-settings-item, .wii-settings-back, .wii-settings-button')].every(e => {
    const r = e.getBoundingClientRect(), b = root.getBoundingClientRect(); return r.top >= b.top - 1 && r.bottom <= b.bottom + 1;
  });
  return { ok: !out.length && body.scrollHeight <= body.clientHeight + 1 && document.documentElement.scrollWidth <= innerWidth && inView,
    detail: out.slice(0, 3).join(', ') + ' scroll ' + body.scrollHeight + '/' + body.clientHeight + ' inView ' + inView };
})()`);
const LUM = `(c) => { const p = c.match(/[\\d.]+/g).map(Number).slice(0, 3).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2]; }`;
const lum = (t, expr, prop = 'backgroundColor') => t.ev(`(${LUM})(getComputedStyle(${expr})[${JSON.stringify(prop)}])`);
/** The top colour of an element's gradient (the Wii's glossy buttons) */
const lumTop = (t, expr) => t.ev(`(${LUM})(getComputedStyle(${expr}).backgroundImage.match(/rgba?\\([^)]*\\)/)[0])`);

/** A fresh page under the Wii with these settings, and Settings open from the Wii button */
const start = async (size, settings = {}) => {
  const t = await launch(appUrl, undefined, size);
  await t.ev(`localStorage.setItem(${JSON.stringify(KEY)}, ${JSON.stringify(JSON.stringify({ os: 'wii', ...settings }))})`);
  await t.s('Page.reload');
  await sleep(400);
  await t.waitFor(`document.querySelector('.wii-round-left')`, 'the Wii Menu', 20000);
  await t.settle();
  await t.ev(`document.querySelector('.wii-round-left').click()`);
  await t.waitFor(`${IN('.wii-settings-item')}`, 'Settings', 5000);
  await t.settle();
  return t;
};

// ================= A laptop
let t = await start({ width: 1280, height: 900 });
try {
  // ---- The list
  t.check('the Wii button opens Settings, not the Mac\'s Show All', (await title(t)) === 'Settings'
    && await t.ev(`!${IN('.preferences-toolbar')} && !${IN('.preferences-pane-button')}`));
  t.check('page 1: Theme, Appearance, Text Size, Highlight Colour, each with its choice', (await items(t)).join() === 'os=Wii,theme=System,textSize=Medium,highlight=Blue', (await items(t)).join());
  t.check('two page dots, the first lit; no left arrow, a right one', (await t.ev(`${ALL('.wii-settings-dot')}.map(d => d.classList.contains('wii-settings-dot-on') ? 'on' : 'off').join()`)) === 'on,off'
    && await t.ev(`getComputedStyle(${prev}).visibility === 'hidden' && getComputedStyle(${next}).visibility === 'visible'`));
  t.check('no Wii Menu or Back of its own on the list: HOME is the way home', await t.ev(`!${IN('.wii-settings-foot')}`));
  await click(t, next);
  t.check('the right arrow turns to page 2: Clock, Seconds, Restore Defaults', (await items(t)).join() === 'clock=12-hour,clockSeconds=Off,restore=', (await items(t)).join());
  t.check('…the right arrow hides, so the focus goes to the list', (await t.ev(`${next}.disabled`)) && (await focused(t)) === 'clock', await focused(t));
  await key(t, 'ArrowLeft', 37);
  t.check('ArrowLeft turns back to page 1, the focus on its first button', (await items(t))[0] === 'os=Wii' && (await focused(t)) === 'os', await focused(t));
  await key(t, 'ArrowRight', 39);
  t.check('ArrowRight turns to page 2', (await items(t))[0] === 'clock=12-hour');
  await key(t, 'ArrowLeft', 37);

  // ---- A swipe
  const list = await centre(t, IN('.wii-settings-list'));
  await t.s('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: list.x + 120, y: list.y }] });
  for (let i = 1; i <= 6; i++) await t.s('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: list.x + 120 - 40 * i, y: list.y + i }] });
  await t.s('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await sleep(300);
  t.check('a finger swiping left turns to page 2', (await items(t))[0] === 'clock=12-hour', (await items(t)).join());
  await click(t, prev);

  // ---- A setting's page
  await click(t, item('textSize'));
  t.check('Text Size opens its own page, titled with its name, with Back', (await title(t)) === 'Text Size' && await t.ev(`!!${IN('.wii-settings-back')}`));
  t.check('…four big choices in a radio group named by the title', (await t.ev(`${ALL('.wii-settings-choice')}.map(c => c.textContent.trim()).join()`)) === 'Small,Medium,Large,Larger'
    && await t.ev(`(() => { const g = ${IN('[role="radiogroup"]')}; return document.getElementById(g.getAttribute('aria-labelledby'))?.textContent === 'Text Size'; })()`));
  t.check('…Medium lit, and the focus on it', (await chosen(t)) === 'Medium' && (await focused(t)) === 'radio:Medium', await focused(t));
  await click(t, choice('Large'));
  t.check('a click chooses Large at once: on <html>, saved, lit', (await html(t, 'textSize')) === 'large' && (await saved(t)).textSize === 'large' && (await chosen(t)) === 'Large');
  await t.ev(`${IN('.wii-settings-radio:checked')}.focus()`);
  await key(t, 'ArrowRight', 39);
  t.check('ArrowRight chooses the next, Larger', (await html(t, 'textSize')) === 'larger' && (await chosen(t)) === 'Larger', await chosen(t));
  await back(t);
  t.check('Back: the list, the focus on Text Size, which now says Larger', (await title(t)) === 'Settings' && (await focused(t)) === 'textSize'
    && (await items(t)).includes('textSize=Larger'), `${await focused(t)} ${(await items(t)).join()}`);
  await openItem(t, 'textSize');
  await click(t, choice('Medium'));

  // ---- Highlight and appearance
  await openItem(t, 'highlight');
  await click(t, choice('Graphite'));
  t.check('Highlight Colour: Graphite greys the Wii\'s blue', (await html(t, 'highlight')) === 'graphite'
    && (await t.ev(`getComputedStyle(document.documentElement).getPropertyValue('--blue-450').trim().toLowerCase()`)) === '#99a2af');
  await click(t, choice('Blue'));
  await openItem(t, 'theme');
  t.check('Appearance offers System, Light and Dark, System lit', (await t.ev(`${ALL('.wii-settings-choice')}.map(c => c.textContent.trim()).join()`)) === 'System,Light,Dark' && (await chosen(t)) === 'System');
  await click(t, choice('Dark'));
  const dark = { page: await lum(t, IN('.wii-settings')), item: await lumTop(t, IN('.wii-settings-choice')), text: await lum(t, IN('.wii-settings-title'), 'color') };
  t.check('dark: Settings is dark, its buttons too, its text light', (await html(t, 'theme')) === 'dark' && dark.page < 0.05 && dark.item < 0.1 && dark.text > 0.5,
    JSON.stringify(Object.fromEntries(Object.entries(dark).map(([k, v]) => [k, v.toFixed(3)]))));
  await click(t, choice('System'));

  // ---- The clock, with examples
  await openItem(t, 'clock');
  const examples = () => t.ev(`${ALL('.wii-settings-example')}.map(e => e.textContent).join()`);
  t.check('Clock shows each clock at a quarter to four', (await examples()) === '3:45 PM,15:45', await examples());
  await click(t, choice('24-hour'));
  t.check('…24-hour, chosen, saved', (await saved(t)).clock === '24' && (await chosen(t)).startsWith('24-hour'));
  await openItem(t, 'clockSeconds');
  t.check('Seconds offers On and Off, Off lit', (await t.ev(`${ALL('.wii-settings-choice')}.map(c => c.textContent.trim().split(/\\d/)[0]).join()`)) === 'On,Off' && (await chosen(t)).startsWith('Off'));
  await click(t, choice('On'));
  await openItem(t, 'clock');
  t.check('…with Seconds on, Clock\'s examples show the seconds', (await examples()) === '3:45:30 PM,15:45:30', await examples());
  await openItem(t, 'clockSeconds');
  await click(t, choice('Off'));
  await openItem(t, 'clock');
  await click(t, choice('12-hour'));

  // ---- The theme's pictures
  await openItem(t, 'os');
  t.check('Theme shows Mac OS and Wii, each with its picture, Wii lit', (await t.ev(`${ALL('.wii-settings-choice')}.map(c => c.textContent.trim()).join()`)) === 'Mac OS,Wii'
    && (await t.ev(`${ALL('.wii-settings-picture')}.filter(p => p.firstElementChild && p.getBoundingClientRect().height > 40).length`)) === 2 && (await chosen(t)) === 'Wii');

  // ---- Restore Defaults asks first
  await openItem(t, 'restore');
  t.check('Restore Defaults asks first, with Cancel focused', (await title(t)) === 'Restore Defaults' && (await t.ev(`document.activeElement?.textContent`)) === 'Cancel');
  const before = JSON.stringify(await saved(t));
  await click(t, `${ALL('.wii-settings-button')}.find(b => b.textContent === 'Cancel')`);
  t.check('Cancel: back on the list, the focus on Restore Defaults, nothing changed', (await title(t)) === 'Settings' && (await focused(t)) === 'restore'
    && JSON.stringify(await saved(t)) === before && (await html(t, 'os')) === 'wii', await focused(t));

  // ---- Back to the Mac from the Theme page
  await openItem(t, 'os');
  await click(t, choice('Mac OS'));
  await t.waitFor(`document.documentElement.dataset.os === 'mac'`, 'the Mac', 5000);
  await t.settle();
  t.check('choosing Mac OS: the Mac, with Preferences on its Themes pane', (await t.ev(`${IN('.preferences-title')}?.textContent`)) === 'Themes'
    && await t.ev(`!!document.querySelector('.desktop .dock') && !${IN('.wii-settings')}`));
} catch (e) {
  t.check('laptop script', false, e.message);
} finally {
  t.finish();
  t.close();
}

// ================= A phone, upright and on its side
for (const [name, size] of [['phone', { width: 390, height: 844 }], ['phone on its side', { width: 844, height: 390 }]]) {
  t = await start(size, { textSize: 'larger' });
  try {
    const bad = [];
    const look = async (label) => { const f = await fits(t); if (!f.ok) bad.push(`${label}: ${f.detail}`); };
    await look('page 1');
    await click(t, next);
    await look('page 2');
    for (const id of ['os', 'theme', 'textSize', 'highlight', 'clock', 'clockSeconds', 'restore']) {
      await openItem(t, id);
      await look(id);
    }
    t.check(`${name}, at Larger text: every page fits, nothing scrolls or spills sideways`, bad.length === 0, bad.join(' | '));
  } catch (e) {
    t.check(`${name} script`, false, e.message);
  } finally {
    t.finish();
    t.close();
  }
}
