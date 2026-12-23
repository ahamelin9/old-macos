/**
 * The chosen plane's usual route as a line on the map and a progress bar:
 * the shortest way over the globe, by way of where the plane is now. Sums
 * only, no calls. The `apis` skill, adsb.md.
 */
import { distanceNm, type Airport } from './aircraft';

const RAD = Math.PI / 180;

/**
 * The great circle between two spots, as points to draw. Longitudes run on
 * from the first spot's, past 180 if need be, so a line over the Pacific
 * isn't drawn backwards across the whole map.
 */
export const greatCircle = (lat1: number, lon1: number, lat2: number, lon2: number, steps = 48): [number, number][] => {
  const vector = (lat: number, lon: number) => [Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD)];
  const a = vector(lat1, lon1), b = vector(lat2, lon2);
  const angle = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
  // The same spot, or exactly opposite ones (every way is as short): nothing to bend
  if (angle < 1e-6 || Math.PI - angle < 1e-6) return [[lat1, lon1], [lat2, lon2]];
  const points: [number, number][] = [];
  let last = lon1;
  for (let i = 0; i <= steps; i++) {
    const p = Math.sin((1 - i / steps) * angle) / Math.sin(angle), q = Math.sin((i / steps) * angle) / Math.sin(angle);
    const [x, y, z] = [0, 1, 2].map(k => p * a[k] + q * b[k]);
    let lon = Math.atan2(y, x) / RAD;
    lon += 360 * Math.round((last - lon) / 360);
    last = lon;
    points.push([Math.atan2(z, Math.hypot(x, y)) / RAD, lon]);
  }
  return points;
};

export interface RouteLine {
  /** From the origin to the plane */
  behind: [number, number][];
  /** From the plane to the destination */
  ahead: [number, number][];
}

/** The route by way of the plane. Both halves start from the plane, so they meet it wherever the map has been dragged round to. */
export const routeLine = (at: { lat: number; lon: number }, origin: Airport, destination: Airport): RouteLine => ({
  behind: greatCircle(at.lat, at.lon, origin.lat, origin.lon).reverse(),
  ahead: greatCircle(at.lat, at.lon, destination.lat, destination.lon),
});

export interface Progress {
  /** 0 to 1 */
  done: number;
  /** Statute miles to the destination in a straight line */
  milesLeft: number;
}

/** How far along its route a plane is, by distance */
export const routeProgress = (at: { lat: number; lon: number }, origin: Airport, destination: Airport): Progress => {
  const from = distanceNm(origin.lat, origin.lon, at.lat, at.lon);
  const to = distanceNm(at.lat, at.lon, destination.lat, destination.lon);
  return { done: from + to > 0 ? from / (from + to) : 0, milesLeft: to * 1.15078 };
};
