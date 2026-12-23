import { describe, expect, it } from 'vitest';
import { emergencyText, toPlanes, type Airport, type Plane } from './aircraft';
import { bearingTo, lookAt, lookText, milesText, nothingText, overhead, soundText, wayText, type Look, type Watcher } from './overhead';
import { greatCircle, routeLine, routeProgress } from './routeLine';
import { addSighting, parseLog, seenToday, type Seen } from './log';

const HERE: Watcher = { lat: 40, lon: -75, altitudeFt: 0 };
/** A plane so many nautical miles north of HERE */
const plane = (hex: string, northNm: number, altitudeFt: number, over: Partial<Plane> = {}): Plane => ({
  ...toPlanes({ ac: [{ hex, lat: 40 + northNm / 60, lon: -75, gs: 0, track: 0 }] })[0], altitudeFt, ...over,
});

describe('where to look', () => {
  it('works out the height in the sky and the direction', () => {
    // As far away as it is high: 45 degrees
    const look = lookAt(HERE, 40 + 5 / 60, -75, 5 * 6076.12);
    expect(look.elevation).toBeCloseTo(45, 0);
    expect(look.bearing).toBeCloseTo(0, 3);
    expect(look.groundNm).toBeCloseTo(5, 1);
    // 7.07 nm of air at 340 m/s
    expect(look.soundSeconds).toBeCloseTo(38.5, 0);
  });

  it('counts height from where the watcher stands', () => {
    const spot = [40 + 1 / 60, -75, 8000] as const;
    expect(lookAt({ ...HERE, altitudeFt: 5280 }, ...spot).elevation).toBeLessThan(lookAt(HERE, ...spot).elevation - 20);
  });

  it('knows the compass, across the date line too', () => {
    expect(wayText(bearingTo(40, -75, 40, -74))).toBe('east');
    expect(wayText(bearingTo(40, -75, 39, -76))).toBe('southwest');
    expect(wayText(bearingTo(0, 179.9, 0, -179.9))).toBe('east');
    expect(wayText(359)).toBe('north');
  });

  it('says it in words', () => {
    const look = (over: Partial<Look>): Look => ({ elevation: 45, bearing: 315, groundNm: 3.5, soundSeconds: 27, ...over });
    expect(lookText(look({}))).toBe('Look northwest, about halfway up. 4 miles away.');
    expect(lookText(look({ elevation: 85, groundNm: 0.3 }))).toBe('Look straight up. Less than a mile away.');
    expect(lookText(look({ elevation: 20, groundNm: 0.9 }))).toBe('Look northwest, low in the sky. 1 mile away.');
    expect(lookText(look({ elevation: 2, groundNm: 40 }))).toBe('Too low to see now: 46 miles to the northwest.');
    expect(soundText(look({}))).toBe('Its sound trails about 25 seconds behind it.');
    expect(soundText(look({ soundSeconds: 4 }))).toBe('');
    expect(soundText(look({ elevation: 2 }))).toBe('');
    // A real jet 21 miles off, 2026-12-23: too far to hear
    expect(soundText(look({ elevation: 15, soundSeconds: 100 }))).toBe('');
    expect(milesText(1000)).toBe('1,151 miles');
  });
});

describe('overhead', () => {
  const hexes = (planes: Plane[]) => overhead(planes, HERE).map(p => p.hex);

  it('puts a high jet nearby before a nearer-the-ground one further off', () => {
    expect(hexes([plane('low', 2.4, 2000), plane('high', 3, 30000)])).toEqual(['high', 'low']);
  });

  it('leaves out what can\'t be seen or placed', () => {
    expect(hexes([
      plane('far', 10, 2000), plane('parked', 0.5, 0, { onGround: true, altitudeFt: null }),
      plane('noheight', 1, 0, { altitudeFt: null }), plane('stale', 1, 10000, { positionAge: 50 }),
    ])).toEqual([]);
  });

  it('keeps a low plane that is close by', () => {
    expect(hexes([plane('cessna', 2, 1200)])).toEqual(['cessna']);
  });

  it('remembers one that has just gone over, as its sound is only now arriving', () => {
    // At 480 knots, 8 nm north now and overhead a minute ago; the other, coming in, is as far off and hasn't been over
    const gone = plane('gone', 8, 11000, { speedKt: 480, track: 0 });
    const coming = plane('coming', 8, 11000, { speedKt: 480, track: 180 });
    expect(lookAt(HERE, gone.lat, gone.lon, 11000).elevation).toBeLessThan(15);
    expect(hexes([coming, gone])).toEqual(['gone']);
  });

  it('says what is nearest when nothing is overhead', () => {
    expect(nothingText([plane('far', 20, 2000)], HERE)).toMatch(/^Nothing is overhead right now\. The nearest plane is 23 miles to the north\./);
    expect(nothingText([plane('parked', 1, 0, { onGround: true })], HERE)).toMatch(/^No planes are being picked up around you/);
  });
});

describe('the route line', () => {
  const airport = (code: string, lat: number, lon: number): Airport => ({ code, city: '', name: '', lat, lon });
  const JFK = airport('JFK', 40.64, -73.78), LHR = airport('LHR', 51.47, -0.45);
  const LAX = airport('LAX', 33.94, -118.41), SYD = airport('SYD', -33.95, 151.18);

  it('bends north over the Atlantic, starting and ending at the airports', () => {
    const line = greatCircle(JFK.lat, JFK.lon, LHR.lat, LHR.lon);
    expect(line[0][0]).toBeCloseTo(JFK.lat, 6);
    expect(line.at(-1)![1]).toBeCloseTo(LHR.lon, 6);
    expect(Math.max(...line.map(p => p[0]))).toBeGreaterThan(52);
  });

  it('runs on past the date line rather than back across the map', () => {
    const line = greatCircle(LAX.lat, LAX.lon, SYD.lat, SYD.lon);
    for (let i = 1; i < line.length; i++) expect(Math.abs(line[i][1] - line[i - 1][1])).toBeLessThan(20);
    expect(line.at(-1)![1]).toBeCloseTo(SYD.lon - 360, 6);
  });

  it('draws nothing silly between a spot and itself', () => {
    expect(greatCircle(1, 2, 1, 2).flat().every(Number.isFinite)).toBe(true);
  });

  it('meets at the plane, and says how far along it is', () => {
    const middle = { lat: 52.36, lon: -41.4 };
    const { behind, ahead } = routeLine(middle, JFK, LHR);
    expect(behind.at(-1)![1]).toBeCloseTo(middle.lon, 6);
    expect(ahead[0][1]).toBeCloseTo(middle.lon, 6);
    expect(behind[0][1]).toBeCloseTo(JFK.lon, 6);
    expect(routeProgress(middle, JFK, LHR).done).toBeCloseTo(0.5, 1);
    expect(routeProgress(JFK, JFK, LHR)).toMatchObject({ done: 0 });
    // JFK to Heathrow is 3,451 statute miles
    expect(routeProgress(JFK, JFK, LHR).milesLeft / 3451).toBeCloseTo(1, 2);
  });
});

describe('emergency codes', () => {
  it('flags the emergency and radio codes, and no other', () => {
    expect(emergencyText('7700')).toMatch(/emergency/);
    expect(emergencyText('7600')).toMatch(/radio/);
    for (const code of ['7500', '1200', '']) expect(emergencyText(code)).toBeNull();
  });
});

describe('the Spotter\'s Log', () => {
  const NOON = new Date(2026, 11, 23, 12).getTime(), DAY = 86400000;
  const seen = (over: Partial<Seen> = {}): Seen => ({ type: 'B789', name: 'Boeing 787 9', kind: 'heavy', plane: 'UAL188', hex: 'a254dd', ...over });

  it('counts an airframe once a day, and a type as one entry', () => {
    let log = addSighting([], seen(), NOON);
    expect(addSighting(log, seen(), NOON + 1000)).toBe(log);
    expect(seenToday(log, 'B789', 'a254dd', NOON)).toBe(true);
    log = addSighting(log, seen({ hex: 'other', plane: 'UAL2' }), NOON + 2000);
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({ count: 2, first: NOON, last: NOON + 2000, lastPlane: 'UAL2' });
    expect(seenToday(log, 'B789', 'a254dd', NOON + DAY)).toBe(false);
    expect(addSighting(log, seen(), NOON + DAY)[0]).toMatchObject({ count: 3, lastDayHexes: ['a254dd'] });
  });

  it('puts the latest first, keeps a name it learned, and needs a type', () => {
    let log = addSighting([], seen(), NOON);
    log = addSighting(log, seen({ type: 'C172', name: 'C172', kind: 'light', hex: 'c' }), NOON + 1);
    expect(log.map(s => s.type)).toEqual(['C172', 'B789']);
    log = addSighting(log, seen({ name: 'B789', hex: 'd' }), NOON + 2);
    expect(log[0]).toMatchObject({ type: 'B789', name: 'Boeing 787 9' });
    expect(addSighting(log, seen({ type: '' }), NOON)).toBe(log);
  });

  it('reads back what it saved, and shrugs off a damaged save', () => {
    const log = addSighting([], seen(), NOON);
    expect(parseLog(JSON.stringify(log))).toEqual(log);
    expect(parseLog(JSON.stringify([...log, { type: 'X' }, null, 7]))).toEqual(log);
    for (const junk of [null, '', '{', '{}', '"x"']) expect(parseLog(junk)).toEqual([]);
  });
});
