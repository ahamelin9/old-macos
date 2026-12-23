// The /api/planes proxy (functions/api/planes): what gets through, and the
// switch to adsb.fi. It lives here because every file under functions/ is
// deployed as a route.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { forgetRefusals, onRequestGet } from '../functions/api/planes/[[path]].js';

let asked;
/** Each service answers with a status, or null for no answer */
const services = (lol, fi) => vi.stubGlobal('fetch', async (url) => {
  asked.push(url);
  const status = url.startsWith('https://api.adsb.lol/') ? lol : fi;
  if (status === null) throw new DOMException('Timed out', 'TimeoutError');
  return new Response('{"ac":[]}', { status });
});
const get = (path) => onRequestGet({ params: { path: path.split('/') }, request: new Request(`https://site.test/api/planes/${path}`), waitUntil: () => {} });

beforeEach(() => { asked = []; forgetRefusals(); });
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

describe('/api/planes', () => {
  it('asks adsb.lol alone while it answers', async () => {
    services(200, 200);
    const res = await get('v2/point/40.71/-74.01/25');
    expect([res.status, res.headers.get('X-Planes-Source')]).toEqual([200, 'adsb.lol']);
    expect(asked).toEqual(['https://api.adsb.lol/v2/point/40.71/-74.01/25']);
  });

  it.each([429, 500, null])('turns to adsb.fi when adsb.lol gives %s, and leaves adsb.lol alone for a minute', async (failure) => {
    vi.useFakeTimers({ toFake: ['Date'] });
    services(failure, 200);
    const res = await get('v2/point/40.71/-74.01/25');
    expect([res.status, res.headers.get('X-Planes-Source')]).toEqual([200, 'adsb.fi']);
    await get('v2/reg/G-XLEA');
    expect(asked.slice(1)).toEqual(['https://opendata.adsb.fi/api/v3/lat/40.71/lon/-74.01/dist/25', 'https://opendata.adsb.fi/api/v2/registration/G-XLEA']);
    vi.setSystemTime(Date.now() + 61000);
    services(200, 200);
    expect((await get('v2/mil')).headers.get('X-Planes-Source')).toBe('adsb.lol');
  });

  it('says busy when both do, and for a type, which adsb.fi can\'t look up', async () => {
    services(429, 429);
    expect((await get('v2/hex/a254dd')).status).toBe(429);
    services(429, 200);
    expect((await get('v2/type/A388')).status).toBe(429);
    expect((await get('v2/type/A388')).status).toBe(429);
    expect(asked.filter(u => u.includes('adsb.fi'))).toHaveLength(1);
  });

  it('lets nothing else through', async () => {
    services(200, 200);
    for (const path of ['v2/all', 'v2/point/1/2/3/4', 'v2/type/../mil', 'v3/mil']) expect((await get(path)).status).toBe(404);
    expect(asked).toEqual([]);
  });
});
