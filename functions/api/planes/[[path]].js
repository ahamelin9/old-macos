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
// shared with other sites, so it can refuse this one whatever this one does.
// Once refused, it is left alone for a minute.
const REST_MS = 60000;
let restUntil = 0;
export const forgetRefusals = () => { restUntil = 0; };

// The app gives up at 10 seconds, so both tries have to fit inside that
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

  const other = standIn(path);
  let source = 'adsb.lol', upstream = null, status = 504;
  // With no stand-in for this lookup, adsb.lol is asked even while it rests, and given longer
  if (!other || Date.now() >= restUntil) {
    upstream = await ask(`https://api.adsb.lol/${path}`, other ? 5000 : 9000);
    if (upstream) status = upstream.status === 429 ? 429 : 502;
    if (!upstream?.ok) restUntil = Date.now() + REST_MS;
  }
  if (!upstream?.ok && other) {
    source = 'adsb.fi';
    upstream = await ask(`https://opendata.adsb.fi/api/${other}`, 4000);
    if (upstream) status = upstream.status === 429 ? 429 : 502;
  }
  if (!upstream?.ok) return json('{"error":"The plane data service refused or did not answer"}', status);

  const reply = json(upstream.body, 200, { 'Cache-Control': 'public, max-age=5', 'X-Planes-Source': source });
  if (cache) waitUntil(cache.put(request, reply.clone()));
  return reply;
}
