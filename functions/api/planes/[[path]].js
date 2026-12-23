// functions/api/planes/[[path]].js
//
// Live aircraft positions for the Planes app, passed through from adsb.lol,
// or from adsb.fi when adsb.lol refuses or stalls. Neither can be called by
// a browser on this site directly; there is no key and no secret. Only the
// six lookups the app uses get through, so this can't be used as an open
// relay. In dev, Vite proxies the same path straight to adsb.lol
// (vite.config.ts). The `apis` skill, adsb.md.
const NUMBER = '-?\\d{1,3}(?:\\.\\d{1,4})?';
const ALLOWED = new RegExp(`^v2/(?:point/${NUMBER}/${NUMBER}/\\d{1,3}|(?:callsign|reg|type|hex)/[A-Za-z0-9-]{2,10}|mil)$`);

/** The same lookup at adsb.fi, whose replies have the same shape; null when it has none (every aircraft of a type) */
const standIn = (path) => {
  const [, kind, ...rest] = path.split('/');
  switch (kind) {
    case 'point': return `v3/lat/${rest[0]}/lon/${rest[1]}/dist/${rest[2]}`;
    case 'reg': return `v2/registration/${rest[0]}`;
    case 'callsign':
    case 'hex':
    case 'mil': return path;
    default: return null;
  }
};

// adsb.lol limits by where a call comes from, and Cloudflare's addresses are
// shared with other sites, so it refuses this one now and then whatever this
// one does. A refusal is often gone a moment later: it is asked twice more,
// then adsb.fi once. The app gives up at 10 seconds, so it all fits inside that.
const PAUSES_MS = [0, 500, 1000];
const DEADLINE_MS = 8500;

/** One call: the reply, or null for no answer in time */
const ask = (url, ms) => fetch(url, {
  headers: { 'User-Agent': 'macos-1999-planes/1.0', Accept: 'application/json' },
  signal: AbortSignal.timeout(ms),
}).catch(() => null);

const json = (body, status, extra = {}) => new Response(body, {
  status,
  headers: { 'Content-Type': 'application/json', ...extra },
});

export async function onRequestGet({ params, request, waitUntil }) {
  const path = [].concat(params.path ?? []).join('/');
  if (!ALLOWED.test(path)) return json('{"error":"Not a planes lookup"}', 404);

  // Cloudflare keeps each good reply for its five seconds, so several visitors
  // over one city (or one card of Spotter's Picks) cost adsb.lol one call
  const cache = typeof caches === 'undefined' ? null : caches.default;
  const kept = await cache?.match(request);
  if (kept) return kept;

  const end = Date.now() + DEADLINE_MS, tried = [];
  const attempt = async (source, url, ms) => {
    const upstream = await ask(url, Math.max(1, Math.min(ms, end - Date.now())));
    tried.push(`${source} ${upstream?.status ?? 'no answer'}`);
    return upstream?.ok ? upstream : null;
  };

  let source = 'adsb.lol', upstream = null;
  for (const pause of PAUSES_MS) {
    if (pause) await new Promise(resolve => setTimeout(resolve, pause));
    upstream = await attempt(source, `https://api.adsb.lol/${path}`, 5000);
    // Only a refusal is worth asking again at once; a slow or broken service isn't
    if (upstream || !tried.at(-1).endsWith(' 429')) break;
  }
  const other = standIn(path);
  if (!upstream && other) {
    source = 'adsb.fi';
    upstream = await attempt(source, `https://opendata.adsb.fi/api/${other}`, 4000);
  }
  if (!upstream) {
    const status = tried.some(t => t.endsWith(' 429')) ? 429 : tried.every(t => t.endsWith('no answer')) ? 504 : 502;
    return json(JSON.stringify({ error: 'The plane data services refused or did not answer', tried }), status);
  }

  const reply = json(upstream.body, 200, { 'Cache-Control': 'public, max-age=5', 'X-Planes-Source': source, 'X-Planes-Tries': String(tried.length) });
  if (cache) waitUntil(cache.put(request, reply.clone()));
  return reply;
}
