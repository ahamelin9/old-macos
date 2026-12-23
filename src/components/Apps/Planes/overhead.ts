/**
 * "What's overhead?": which plane someone just saw or heard, worked out from
 * where they are and what is in the air, and where to look for it. No calls
 * of its own: it reads the planes aircraft.ts fetched. The `apis` skill,
 * adsb.md.
 */
import { distanceNm, MAX_COAST_SECONDS, wrapLon, type Plane } from './aircraft';

const RAD = Math.PI / 180;
const FEET_PER_NM = 6076.12;
const EARTH_RADIUS_NM = 3440.065;
const MILES_PER_NM = 1.15078;
/** Sound covers about 340 metres a second */
const SOUND_NM_PER_S = 340 / 1852;

/** Planes are asked for this far around: at 45,000 ft, one that far off is about as low as LOW_DEGREES */
export const OVERHEAD_RADIUS_NM = 30;
/** Lower in the sky than this, a plane is behind the trees and houses */
export const LOW_DEGREES = 15;
/** Unless it is this close, when even a low one is hard to miss */
const CLOSE_NM = 2.5;
/** How far back a plane may have been at its highest and still be the one just heard */
const JUST_PASSED_SECONDS = 60;
/** A position older than this says too little about where the plane is now */
const STALE_SECONDS = MAX_COAST_SECONDS;

/** Where someone is standing. `altitudeFt` is their own height above the sea, 0 when it isn't known. */
export interface Watcher {
  lat: number;
  lon: number;
  altitudeFt: number;
}

export interface Look {
  /** Degrees above the horizon */
  elevation: number;
  /** Degrees from north */
  bearing: number;
  /** Over the ground, in nautical miles */
  groundNm: number;
  /** Seconds its sound takes to arrive */
  soundSeconds: number;
}

/** The compass direction from one spot to another, degrees from north */
export const bearingTo = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const dLon = (lon2 - lon1) * RAD;
  const y = Math.sin(dLon) * Math.cos(lat2 * RAD);
  const x = Math.cos(lat1 * RAD) * Math.sin(lat2 * RAD) - Math.sin(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.cos(dLon);
  return (Math.atan2(y, x) / RAD + 360) % 360;
};

/** Where in the sky a plane at a spot is, seen from the watcher. The curve of the Earth is allowed for: it hides far, low planes. */
export const lookAt = (watcher: Watcher, lat: number, lon: number, altitudeFt: number): Look => {
  const groundNm = distanceNm(watcher.lat, watcher.lon, lat, lon);
  const upNm = (altitudeFt - watcher.altitudeFt) / FEET_PER_NM - groundNm ** 2 / (2 * EARTH_RADIUS_NM);
  return {
    elevation: Math.atan2(upNm, groundNm) / RAD,
    bearing: bearingTo(watcher.lat, watcher.lon, lat, lon),
    groundNm,
    soundSeconds: Math.hypot(groundNm, upNm) / SOUND_NM_PER_S,
  };
};

/** Where a plane was some seconds before the position it sent, had it been flying straight */
const before = (plane: Plane, seconds: number): { lat: number; lon: number } => {
  if (plane.speedKt === null || plane.track === null) return { lat: plane.lat, lon: plane.lon };
  const nm = (plane.speedKt * seconds) / 3600;
  return {
    lat: plane.lat - (nm * Math.cos(plane.track * RAD)) / 60,
    lon: plane.lon - (nm * Math.sin(plane.track * RAD)) / (60 * Math.max(0.01, Math.cos(plane.lat * RAD))),
  };
};

/**
 * The planes someone could have just seen or heard, likeliest first: the
 * ones that stand, or stood in the last minute, highest in the sky. Height
 * in the sky rather than distance, because a jet three miles off at 30,000
 * ft is far easier to see than one ten miles off at 2,000 ft; and the last
 * minute, because a high jet's sound takes half a minute to arrive and a
 * phone takes a while to get out. Planes on the ground, sending no altitude,
 * or not heard from lately are left out.
 */
export const overhead = (planes: Plane[], watcher: Watcher): Plane[] => {
  const ranked: { plane: Plane; peak: number }[] = [];
  for (const plane of planes) {
    if (plane.onGround || plane.altitudeFt === null || plane.positionAge > STALE_SECONDS) continue;
    let peak = -90, nearest = Infinity;
    for (let ago = 0; ago <= JUST_PASSED_SECONDS; ago += 5) {
      const spot = before(plane, ago);
      const look = lookAt(watcher, spot.lat, spot.lon, plane.altitudeFt);
      peak = Math.max(peak, look.elevation);
      nearest = Math.min(nearest, look.groundNm);
    }
    if (peak >= LOW_DEGREES || (nearest <= CLOSE_NM && peak > 0)) ranked.push({ plane, peak });
  }
  return ranked.sort((a, b) => b.peak - a.peak).map(r => r.plane);
};

/** The nearest plane in the air, for when none is overhead */
export const nearestFlying = (planes: Plane[], watcher: Watcher): Plane | null => {
  let best: Plane | null = null, least = Infinity;
  for (const plane of planes) {
    if (plane.onGround) continue;
    const nm = distanceNm(watcher.lat, watcher.lon, plane.lat, plane.lon);
    if (nm < least) { best = plane; least = nm; }
  }
  return best;
};

// ---- Words

const WAYS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];

export const wayText = (bearing: number): string => WAYS[Math.round((((bearing % 360) + 360) % 360) / 45) % 8];

export const milesText = (nm: number): string => {
  const miles = Math.round(nm * MILES_PER_NM);
  return miles < 1 ? 'less than a mile' : `${miles.toLocaleString('en-US')} ${miles === 1 ? 'mile' : 'miles'}`;
};

/** Where to look, in words ("Look northwest, about halfway up. 4 miles away.") */
export const lookText = (look: Look): string => {
  const away = `${milesText(look.groundNm)} away`;
  const distance = `${away[0].toUpperCase()}${away.slice(1)}.`;
  if (look.elevation >= 78) return `Look straight up. ${distance}`;
  const way = wayText(look.bearing);
  if (look.elevation < 5) return `Too low to see now: ${milesText(look.groundNm)} to the ${way}.`;
  const height = look.elevation >= 60 ? 'almost overhead'
    : look.elevation >= 35 ? 'about halfway up'
      : look.elevation >= 15 ? 'low in the sky'
        : 'just above the horizon';
  return `Look ${way}, ${height}. ${distance}`;
};

/** A high plane is seen well ahead of its sound. Said only when the gap is big enough to notice, and the plane near enough to hear (a minute of sound is 13 miles). */
export const soundText = (look: Look): string =>
  look.elevation < 5 || look.soundSeconds < 8 || look.soundSeconds > 60 ? '' : `Its sound trails about ${Math.round(look.soundSeconds / 5) * 5} seconds behind it.`;

/** What to say when nothing is overhead */
export const nothingText = (planes: Plane[], watcher: Watcher): string => {
  const nearest = nearestFlying(planes, watcher);
  const also = 'Some small and military aircraft don’t send their position.';
  if (!nearest) return `No planes are being picked up around you right now. ${also}`;
  const nm = distanceNm(watcher.lat, watcher.lon, nearest.lat, nearest.lon);
  const way = wayText(bearingTo(watcher.lat, watcher.lon, nearest.lat, wrapLon(nearest.lon)));
  return `Nothing is overhead right now. The nearest plane is ${milesText(nm)} to the ${way}. ${also}`;
};
