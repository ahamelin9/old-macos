// How fast the site loads for a first-time visitor: a fresh headless Chrome
// (no cache) on three simulated connections, timing how long until the
// desktop (the Dock or the Wii Menu) is drawn and adding up the bytes that
// came down. Each profile runs a few times and prints the median.
//
//   node .claude/skills/know-how/load-timing.mjs <url> [runs]
//
// Point it at a build, never the dev server, which serves every module
// unbundled: the live site (https://old-macos-2vr.pages.dev), or
// `npm run build && npx vite preview`. Every run is a first visit, so it
// times the Mac, which is what a newcomer sees.
//
// The numbers on 2026-12-06 (live, median of 3) and what one more theme
// the size of the Wii's would cost: `system-map` skill, `themes.md`,
// **Loading themes on demand**.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [url, runs = '3'] = process.argv.slice(2);
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (!url) throw new Error('usage: load-timing.mjs <url> [runs]');
const PROFILES = [
  // name, down Mbps, up Mbps, round trip ms, CPU slowdown
  ['Home broadband', 50, 10, 20, 1],
  ['Phone on good 4G', 9, 1.5, 60, 4],
  ['Phone on slow 4G', 1.6, 0.75, 150, 4],
];
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const once = async ([name, down, up, rtt, cpu]) => {
  const dir = mkdtempSync(join(tmpdir(), 'lt-'));
  const port = 9300 + Math.floor(Math.random() * 500);
  const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, '--no-first-run', '--window-size=1400,900', 'about:blank'], { stdio: 'ignore' });
  let ws;
  try {
    let target;
    for (let i = 0; i < 50 && !target; i++) { await sleep(100); try { target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page'); } catch {} }
    ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise(r => ws.addEventListener('open', r, { once: true }));
    let id = 0; const pending = new Map(); const events = [];
    ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d.result); pending.delete(d.id); } else events.push(d); });
    const s = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
    await s('Network.enable'); await s('Page.enable'); await s('Runtime.enable');
    await s('Network.setCacheDisabled', { cacheDisabled: true });
    await s('Network.emulateNetworkConditions', { offline: false, latency: rtt, downloadThroughput: down * 125000, uploadThroughput: up * 125000 });
    await s('Emulation.setCPUThrottlingRate', { rate: cpu });
    const t0 = Date.now();
    await s('Page.navigate', { url });
    let ready = null;
    while (Date.now() - t0 < 60000) {
      const r = await s('Runtime.evaluate', { expression: `!!document.querySelector('.dock-item, .wii-tile')`, returnByValue: true });
      if (r?.result?.value) { ready = Date.now() - t0; break; }
      await sleep(25);
    }
    await sleep(1500);
    const bytes = events.filter(e => e.method === 'Network.loadingFinished').reduce((a, e) => a + e.params.encodedDataLength, 0);
    return { ready, kB: Math.round(bytes / 1024) };
  } finally { try { ws?.close(); } catch {} chrome.kill(); await sleep(300); rmSync(dir, { recursive: true, force: true }); }
};

for (const p of PROFILES) {
  const results = [];
  for (let i = 0; i < Number(runs); i++) results.push(await once(p));
  const times = results.map(r => r.ready).sort((a, b) => a - b);
  console.log(`${p[0].padEnd(18)} desktop drawn in ${times[Math.floor(times.length / 2)]} ms (runs: ${times.join(', ')}), ${results[0].kB} kB downloaded`);
}
