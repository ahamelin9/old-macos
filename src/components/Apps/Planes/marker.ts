// What both maps share: taking one down, and the marker a plane is drawn with: seen from above, nose up,
// in the shape of its kind (shapes.ts), turned to the plane's track. Its
// colours come from Planes.css.
import L from 'leaflet';
import type { Plane } from './aircraft';
import { SHAPES, type Kind } from './shapes';

/** Who the positions come from: adsb.lol, or adsb.fi when it is busy (functions/api/planes). Both ask for a credit. */
export const PLANES_CREDIT = 'Planes: <a href="https://adsb.lol" target="_blank" rel="noopener">adsb.lol</a>, <a href="https://adsb.fi" target="_blank" rel="noopener">adsb.fi</a>';

export const planeIcon = (plane: Plane, kind: Kind) => {
  const { path, size } = SHAPES[kind];
  return L.divIcon({
    className: `planes-marker planes-marker-${kind}${plane.onGround ? ' planes-marker-ground' : ''}`,
    html: `<svg class="planes-glyph" viewBox="0 0 24 24" aria-hidden="true" style="transform: rotate(${Math.round(plane.track ?? 0)}deg)"><path d="${path}"/></svg>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
};

/**
 * Take a map down. Leaflet ends a zoom's animation on a timer that map.remove()
 * leaves running, and it fails on a map that is gone; saying that no zoom is
 * playing makes the timer do nothing (know-how, maps-and-layout.md).
 */
export const removeMap = (map: L.Map) => {
  Object.assign(map, { _animatingZoom: false });
  map.remove();
};
