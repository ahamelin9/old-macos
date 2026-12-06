import { describe, expect, it } from 'vitest';
import { checkCss, checkScript, checkUnset, parseCss } from './design-check.mjs';

const APP = 'src/components/Apps/Planes/Planes.css';
const problems = (css, rel = APP) => checkCss(rel, css).map(p => p.text);

describe('parseCss', () => {
  it('finds rules inside at-rules, with line numbers', () => {
    const { rules, keyframes } = parseCss('.a { color: red; }\n@media (max-width: 1px) {\n  .b { top: 0 }\n}\n@keyframes spin { from { x: 1 } }');
    expect(rules.map(r => [r.selector, r.line])).toEqual([['.a', 1], ['.b', 3]]);
    expect(rules[1].decls).toEqual([{ prop: 'top', value: '0', line: 3, exception: false }]);
    expect(keyframes.map(k => k.name)).toEqual(['spin']);
  });
});

describe('checkCss', () => {
  it('passes a stylesheet built from tokens', () => {
    expect(problems('.planes-window { color: var(--color-text); font: inherit; font-size: var(--text-md); border-radius: var(--radius) 0; box-shadow: 0 1px 2px var(--black-a20); }')).toEqual([]);
  });

  it('flags raw colours, including named ones and colours inside gradients', () => {
    expect(problems('.planes-a { color: #333; } .planes-b { background: linear-gradient(white, rgba(0,0,0,.2)); } .planes-c { border: 1px solid red; }')).toHaveLength(3);
  });

  it('wants the pointer from a token, so an OS theme can draw its own', () => {
    expect(problems('.planes-a { cursor: pointer; } .planes-b { cursor: var(--cursor-grab); } .planes-c { cursor: progress; }')).toEqual(['cursor: pointer']);
  });

  it('leaves words that only contain a colour name alone', () => {
    expect(problems('.planes-a { filter: grayscale(100%); white-space: nowrap; background: url(red.png); content: "black"; }')).toEqual([]);
  });

  it('allows raw values only in the app\'s own palette', () => {
    expect(problems('.planes-window { --planes-paper: #fffff0; --color-text: #000; }')).toEqual(['--color-text: #000']);
  });

  it('flags raw fonts, sizes, corners and !important', () => {
    expect(problems('.planes-a { font-family: Arial; font-size: 12px; border-radius: 4px; color: var(--color-text) !important; }')).toHaveLength(4);
  });

  it('wants every selector to start with the app\'s class', () => {
    expect(problems('.planes-a .x, .loading, button.planes-b, .planes-c:hover { top: 0 }')).toEqual(['.loading', 'button.planes-b']);
  });

  it('wants keyframe names prefixed', () => {
    expect(problems('@keyframes spin { from { opacity: 0 } }')).toEqual(['@keyframes spin']);
  });

  it('lets only base.css style bare elements, and skips tokens.css entirely', () => {
    expect(problems('button { padding: 0 }', 'src/styles/base.css')).toEqual([]);
    expect(problems(':root { --grey-0: #000; }', 'src/styles/tokens.css')).toEqual([]);
  });

  it('respects a design-exception comment', () => {
    expect(problems('.planes-a {\n  color: #f00; /* design-exception: matches the Spotify logo */\n}')).toEqual([]);
  });

  it('asks for a PREFIXES entry for a new stylesheet', () => {
    expect(problems('.x { top: 0 }', 'src/components/Apps/New/New.css')).toContain('stylesheet has no entry in PREFIXES');
  });
});

describe('checkScript', () => {
  it('flags every colour string, but not other strings or marked lines', () => {
    expect(checkScript('x.tsx', `style={{ color: '#ff4444', background: "rgba(0,0,0,0.1)" }}\nconst id = '#main';\nconst c = '#1DB954'; // design-exception: Spotify green`).map(p => p.text))
      .toEqual(['#ff4444', 'rgba(0,0,0,0.1)']);
  });
});

describe('an OS theme\'s tokens (src/styles/os/)', () => {
  const OS = 'src/styles/os/wii.css';

  it('allows raw values as custom properties under its own data-os', () => {
    expect(problems('@layer tokens { :root[data-os="wii"] { --blue-450: #34beed; --radius: 8px; } :root[data-os="wii"]:not([data-highlight="graphite"]) { --blue-600: #0b7fb0; } }', OS)).toEqual([]);
  });

  it('flags a rule outside its own data-os, and anything but a custom property', () => {
    expect(problems(':root { --blue-450: #34beed; } :root[data-os="mac"] { --radius: 8px; } :root[data-os="wii"] { color: red; }', OS)).toEqual([
      ':root',
      ':root[data-os="mac"]',
      'color: red'
    ]);
  });

  it('flags keyframes: motion belongs in the theme\'s own stylesheet', () => {
    expect(problems('@keyframes wii-spin { from { --x: 0 } }', OS)).toEqual(['@keyframes wii-spin']);
  });
});

describe('checkUnset', () => {
  it('flags var(--x) when --x is set nowhere, wherever it might have been', () => {
    const found = checkUnset({
      'src/a.css': '.a { --a-x: 1px; top: var(--a-x); left: var(--a-typo); right: var(--a-typo, 0); }',
      'src/b.tsx': "<div style={{ '--b-y': 2 }} />; el.style.setProperty('--b-z', '1');",
      'src/b.css': '.b { width: var(--b-y); height: var(--b-z); margin: var(--a-x); }'
    });
    expect(found).toEqual({ 'src/a.css': [expect.objectContaining({ line: 1, text: 'var(--a-typo)' })] });
  });
});
