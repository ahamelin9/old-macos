/**
 * The Spotter's Log: the kinds of aircraft someone has seen for themselves,
 * like a birdwatcher's life list. Kept in this browser only. A sighting is
 * added by pressing "I saw it", never by the app's own guess at what is
 * overhead. The `apis` skill, adsb.md.
 */
import { readStored, writeStored } from '../../../contexts/storage';
import type { Kind } from './shapes';

export const LOG_KEY = 'macos-1999-spotters-log-v1';

export interface Sighting {
  /** ICAO type code (B789): one entry each */
  type: string;
  /** Maker and model, or the type code until that is known */
  name: string;
  /** The shape it is drawn with */
  kind: Kind;
  count: number;
  /** When it was first and last seen, milliseconds */
  first: number;
  last: number;
  /** What the last one was called (UAL188) */
  lastPlane: string;
  /** The airframes counted on the day of `last`, so pressing twice counts once */
  lastDayHexes: string[];
}

export interface Seen {
  type: string;
  name: string;
  kind: Kind;
  plane: string;
  hex: string;
}

const sameDay = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString();

/** Is this airframe already in the log for today? */
export const seenToday = (log: Sighting[], type: string, hex: string, now: number): boolean => {
  const entry = log.find(s => s.type === type);
  return !!entry && sameDay(entry.last, now) && entry.lastDayHexes.includes(hex);
};

/** The log with a sighting added, the latest seen first. The same airframe twice in a day counts once. */
export const addSighting = (log: Sighting[], seen: Seen, now: number): Sighting[] => {
  if (!seen.type || seenToday(log, seen.type, seen.hex, now)) return log;
  const old = log.find(s => s.type === seen.type);
  const entry: Sighting = {
    type: seen.type,
    // A name learned once isn't lost to a day when adsbdb didn't answer
    name: seen.name !== seen.type ? seen.name : old?.name ?? seen.type,
    kind: seen.kind,
    count: (old?.count ?? 0) + 1,
    first: old?.first ?? now,
    last: now,
    lastPlane: seen.plane,
    lastDayHexes: old && sameDay(old.last, now) ? [...old.lastDayHexes, seen.hex] : [seen.hex],
  };
  return [entry, ...log.filter(s => s.type !== seen.type)];
};

const KINDS: Kind[] = ['helicopter', 'light', 'prop', 'jet', 'heavy', 'four'];

const isSighting = (value: unknown): value is Sighting => {
  const s = value as Partial<Sighting> | null;
  return !!s && typeof s === 'object' && typeof s.type === 'string' && !!s.type && typeof s.name === 'string' && KINDS.includes(s.kind as Kind)
    && [s.count, s.first, s.last].every(n => typeof n === 'number' && Number.isFinite(n))
    && typeof s.lastPlane === 'string' && Array.isArray(s.lastDayHexes);
};

/** A saved log read back. Anything that isn't a sighting is dropped, so a damaged save can't stop the app. */
export const parseLog = (saved: string | null): Sighting[] => {
  try {
    const list: unknown = JSON.parse(saved ?? '[]');
    return Array.isArray(list) ? list.filter(isSighting) : [];
  } catch {
    return [];
  }
};

export const readLog = (): Sighting[] => parseLog(readStored(LOG_KEY));

/** False when the browser won't keep it (some private windows) */
export const writeLog = (log: Sighting[]): boolean => writeStored(LOG_KEY, JSON.stringify(log));
