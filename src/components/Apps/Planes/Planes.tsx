// Planes: the aircraft in the sky over a place, live, and a lookup for any
// flight, tail number or aircraft type anywhere in the world. Positions come
// from adsb.lol through /api/planes (aircraft.ts); routes and owners from
// adsbdb (adsbdb.ts); the map and place search are OpenStreetMap's, as in
// Field Guide. The `apis` skill, adsb.md.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useOwnWindow } from '../../../contexts/useWindows';
import LoadingImage from '../../Kit/LoadingImage';
import { OSM_CREDIT, OSM_TILES } from '../FieldGuide/osm';
import { PHOTON, toPlaceSuggestions, type PlaceSuggestion } from '../FieldGuide/photon';
import {
  altitudeText, BusyError, coast, distanceNm, extendTrail, findPlanes, MAX_COAST_SECONDS, MAX_RADIUS_NM, militaryPlanes, planeByHex, planeLabel, planesNear, PlanesError,
  positionText, routeFits, type Found, type Plane, type TrailPoint,
} from './aircraft';
import { fetchAirframe, fetchRoute, ticketToCallsign, type Airframe, type Route } from './adsbdb';
import KindFilter from './KindFilter';
import { addSighting, LOG_KEY, readLog, seenToday, writeLog, type Sighting } from './log';
import { nothingText, overhead, OVERHEAD_RADIUS_NM, type Watcher } from './overhead';
import { placeUnder } from './place';
import PlanePanel from './PlanePanel';
import { routeLine } from './routeLine';
import { kindOf, type Kind } from './shapes';
import SpottersLog from './SpottersLog';
import { fetchPhoto, type PlanePhoto } from './photos';
import { fetchPickImages, MILITARY, PICKS, wikiLink, type Pick, type PickImage } from './picks';
import { planeIcon, removeMap } from './marker';
import { fetchTypeInfo, type TypeInfo } from './typeInfo';
import WorldMap, { MOST_ON_MAP } from './WorldMap';
import './Planes.css';

/** Where the map is when the visitor's own location isn't to be had: New York, three busy airports in one view */
const HOME = { lat: 40.71, lon: -74.01, zoom: 9 };
/** How often the planes are asked for again while the map is showing. They glide in between (coast), for 30 seconds at most; adsb.lol counts every call against a daily allowance. */
const REFRESH_MS = 20000;
/** And once that allowance is used up */
const BUSY_MS = 60000;
/** A typed place waits this long for the next key before asking Photon */
const TYPING_MS = 400;
/** The most rows the Find list draws (every Boeing 737 in the air is thousands) */
const MOST_ROWS = 100;
/** A chosen plane that has left the map is asked for by itself, no more often than this (never far past what coast carries it) … */
const KEEP_UP_MS = 18000;
/** … and given up on after this many blanks in a row */
const KEEP_UP_TRIES = 3;
/** A location no better than this (metres) is worth a warning: a computer guessing from its network can be miles out */
const ROUGH_METRES = 3000;

type Tab = 'map' | 'find' | 'log';

/** What "What's overhead?" found, and where from */
interface OverheadAnswer {
  watcher: Watcher;
  /** The likeliest few, best first */
  planes: Plane[];
  roughMiles: number | null;
}

const isLocationError = (error: unknown): error is GeolocationPositionError =>
  typeof error === 'object' && error !== null && 'code' in error && 'PERMISSION_DENIED' in error;

/** Airline flights send three letters and a number (UAL188); a private plane sends its tail number, which has no route */
const hasRoute = (flight: string) => /^[A-Z]{3}\d/.test(flight);

const Planes: React.FC = () => {
  const { minimized } = useOwnWindow();
  const [tab, setTab] = useState<Tab>('map');

  // ---- The map
  const canvasRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef(new Map<string, { marker: L.Marker; track: number; onGround: boolean; kind: Kind }>());
  /** The latest planes and when they arrived, for moving them between updates */
  const latestRef = useRef<{ planes: Plane[]; at: number }>({ planes: [], at: 0 });
  /** The chosen plane when it is off the map and was asked for by itself, and when that arrived */
  const awayRef = useRef<{ plane: Plane; at: number } | null>(null);
  const keepUpRef = useRef({ hex: '', misses: 0, askedAt: -Infinity });
  const infoRef = useRef<HTMLElement>(null);
  const buttonsRef = useRef<HTMLDivElement>(null);
  /** Is the map being kept on what "What's overhead?" found? */
  const tendingRef = useRef(false);
  /** The chosen plane's usual route, drawn on the map */
  const routeDrawnRef = useRef<{ route: Route; behind: L.Polyline; ahead: L.Polyline } | null>(null);
  /** True while the app itself moves the map to follow a plane, or a zoom is playing */
  const nudgingRef = useRef(false);
  const zoomingRef = useRef(false);
  /** Where each plane in view has been heard since the app began watching it (aircraft.ts, extendTrail) */
  const trailsRef = useRef(new Map<string, TrailPoint[]>());
  /** The chosen plane's trail, drawn on the map */
  const trailLineRef = useRef<L.Polyline | null>(null);
  const [planes, setPlanes] = useState<Plane[] | null>(null);
  const [mapError, setMapError] = useState<string | null>(null);
  const [tooWide, setTooWide] = useState(false);
  const [selected, setSelected] = useState<Plane | null>(null);
  /** The plane being kept up with though it is off the map, by airframe */
  const [awayHex, setAwayHex] = useState<string | null>(null);
  /** Is the map being kept on the chosen plane? */
  const [following, setFollowing] = useState(false);
  /** Is the panel showing everything? */
  const [more, setMore] = useState(false);
  /** False only while a visitor who has already allowed location waits for it, so the first planes asked for are their own */
  const [placed, setPlaced] = useState(false);
  /** The kinds of aircraft hidden from the map (shapes.ts) */
  const [hidden, setHidden] = useState<ReadonlySet<Kind>>(new Set());

  // ---- The place box
  const [place, setPlace] = useState('');
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [placeNote, setPlaceNote] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const typingRef = useRef<number | undefined>(undefined);
  const placeRequestRef = useRef<AbortController | null>(null);

  // ---- What's overhead?
  const [answer, setAnswer] = useState<OverheadAnswer | null>(null);
  const [lookingUp, setLookingUp] = useState(false);
  /** What it said when nothing was overhead */
  const [skyNote, setSkyNote] = useState<string | null>(null);
  const overheadRequestRef = useRef<AbortController | null>(null);

  // ---- The Spotter's Log (log.ts), followed when another tab of the browser changes it
  const [log, setLog] = useState<Sighting[]>(readLog);
  useEffect(() => {
    const onStorage = (event: StorageEvent) => { if (event.key === LOG_KEY || event.key === null) setLog(readLog()); };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // ---- Find a plane
  const [findText, setFindText] = useState('');
  const [finding, setFinding] = useState(false);
  const [found, setFound] = useState<Found | null>(null);
  const [findNote, setFindNote] = useState<string | null>(null);
  const findRequestRef = useRef<AbortController | null>(null);

  // ---- What adsbdb knows, by airframe and by flight (undefined: not asked or not back yet)
  const [airframes, setAirframes] = useState<Record<string, Airframe | null>>({});
  const [routes, setRoutes] = useState<Record<string, Route | null>>({});
  // A photo of the chosen airframe, from planespotters (photos.ts)
  const [photos, setPhotos] = useState<Record<string, PlanePhoto | null>>({});
  // Spotter's Picks: the card being looked at, and every card's picture (picks.ts)
  const [pick, setPick] = useState<Pick | null>(null);
  const [pickImages, setPickImages] = useState<Record<string, PickImage> | null>(null);
  // What each opened card's page says about its aircraft, by article (typeInfo.ts). null: couldn't be fetched.
  const [typeInfos, setTypeInfos] = useState<Record<string, TypeInfo | null>>({});

  // The place a found plane is over, by airframe (place.ts). Only planes found with Find a Plane are looked up.
  const [overs, setOvers] = useState<Record<string, string | null>>({});
  const nameWhereItIs = useCallback((plane: Plane, signal?: AbortSignal) => {
    placeUnder(plane.lat, plane.lon, signal).then(name => {
      if (name !== undefined && !signal?.aborted) setOvers(known => ({ ...known, [plane.hex]: name }));
    });
  }, []);

  const selectedRef = useRef<Plane | null>(null);
  useEffect(() => { selectedRef.current = selected; }, [selected]);

  /** Choose a plane, or none. Following is for one plane at a time. */
  const choose = useCallback((plane: Plane | null, follow = false) => {
    if (plane?.hex !== selectedRef.current?.hex) {
      keepUpRef.current = { hex: '', misses: 0, askedAt: -Infinity };
      awayRef.current = null;
      setAwayHex(null);
      setFollowing(follow);
    } else if (follow) setFollowing(true);
    if (plane) setSkyNote(null);
    setSelected(plane);
  }, []);

  /** Where a plane has glided to by now. One not heard lately stays where it was. */
  const whereIs = useCallback((plane: Plane): { lat: number; lon: number } => {
    const now = performance.now(), { planes: list, at } = latestRef.current, away = awayRef.current;
    const heard = list.find(p => p.hex === plane.hex);
    if (heard) return coast(heard, heard.positionAge + (now - at) / 1000);
    if (away?.plane.hex === plane.hex) return coast(away.plane, away.plane.positionAge + (now - away.at) / 1000);
    return { lat: plane.lat, lon: plane.lon };
  }, []);

  /**
   * The part of the map nothing lies over, in the map's own pixels: all of it
   * when the panel sits beside the map; else what is above the panel and
   * below the buttons, or, when that is too thin, between the buttons and the zoom.
   */
  const clearArea = useCallback(() => {
    const canvas = canvasRef.current!.getBoundingClientRect(), panel = infoRef.current, buttons = buttonsRef.current;
    const whole = { left: 0, right: canvas.width, top: 0, bottom: canvas.height };
    if (!panel || !buttons || getComputedStyle(panel).position !== 'absolute') return whole;
    const bottom = Math.max(0, panel.getBoundingClientRect().top - canvas.top);
    const last = buttons.lastElementChild!.firstElementChild!.getBoundingClientRect();
    return bottom < 150
      ? { left: last.right - canvas.left, right: canvas.width - 46, top: 0, bottom }
      : { ...whole, top: last.bottom - canvas.top, bottom };
  }, []);

  /** The padding that fits something into the clear part of the map */
  const clearPadding = useCallback((): L.FitBoundsOptions => {
    const area = clearArea(), size = mapRef.current!.getSize();
    return { paddingTopLeft: [area.left + 24, area.top + 20], paddingBottomRight: [size.x - area.right + 24, size.y - area.bottom + 20] };
  }, [clearArea]);

  /** Move the map without that counting as the visitor's doing, or asking for planes again */
  const nudge = useCallback((move: (map: L.Map) => void) => {
    if (!mapRef.current) return;
    nudgingRef.current = true;
    move(mapRef.current);
    nudgingRef.current = false;
  }, []);

  const locate = useCallback((quiet = false) => {
    if (!navigator.geolocation) {
      if (!quiet) setPlaceNote('This browser can’t share a location.');
      return;
    }
    if (!quiet) { setLocating(true); setPlaceNote(null); setSkyNote(null); }
    navigator.geolocation.getCurrentPosition(
      position => {
        setPlaced(true);
        setLocating(false);
        setPlace('');
        setSuggestions([]);
        setFollowing(false);
        mapRef.current?.setView([position.coords.latitude, position.coords.longitude], 10);
      },
      error => {
        setPlaced(true);
        setLocating(false);
        if (quiet) return;
        setPlaceNote(error.code === error.PERMISSION_DENIED
          ? 'Location is switched off for this site. Search for a place instead.'
          : 'Couldn’t find where you are. Search for a place instead.');
      },
      { timeout: 10000, maximumAge: 60000 },
    );
  }, []);

  // The map itself, once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const markers = markersRef.current;
    const map = L.map(canvas, {
      center: [HOME.lat, HOME.lon],
      zoom: HOME.zoom,
      // Far enough out for a whole route across an ocean
      minZoom: 2,
      zoomControl: false,
      attributionControl: false,
      worldCopyJump: true,
    });
    // The credits OpenStreetMap's tile policy and adsb.lol's licence ask for
    const credit = L.control.attribution({ position: 'bottomleft', prefix: false }).addTo(map);
    L.tileLayer(OSM_TILES, { maxZoom: 18, attribution: OSM_CREDIT }).addTo(map);
    credit.addAttribution('Planes: <a href="https://adsb.lol" target="_blank" rel="noopener">adsb.lol</a>');
    // At the top, clear of the chosen plane's panel along the bottom
    L.control.zoom({ position: 'topright' }).addTo(map);
    // Taking hold of the map lets go of the plane
    map.on('dragstart', () => { tendingRef.current = false; setFollowing(false); });
    map.on('zoomstart', () => {
      zoomingRef.current = true;
      if (!nudgingRef.current) tendingRef.current = false;
    });
    map.on('zoomend', () => { zoomingRef.current = false; });
    mapRef.current = map;

    // Leaflet only watches the browser window; this map changes size with the app's window
    const resizeObserver = new ResizeObserver(() => {
      if (canvas.clientWidth > 0) map.invalidateSize();
    });
    resizeObserver.observe(canvas);

    // The map opens over the visitor's own sky ("what just flew over?"), so
    // opening asks the browser for their location, quietly: no, or no answer,
    // leaves the map over New York with nothing said. Someone who has already
    // said yes isn't shown New York first: the map waits for their position,
    // three seconds at most.
    let closed = false;
    const giveUp = window.setTimeout(() => setPlaced(true), 3000);
    const start = (known: boolean) => {
      if (closed) return;
      if (!known) setPlaced(true);
      locate(true);
    };
    if (navigator.permissions?.query) {
      navigator.permissions.query({ name: 'geolocation' }).then(status => start(status.state === 'granted'), () => start(false));
    } else {
      start(false);
    }

    return () => {
      closed = true;
      window.clearTimeout(giveUp);
      resizeObserver.disconnect();
      markers.clear();
      trailLineRef.current = null;
      routeDrawnRef.current = null;
      removeMap(map);
      mapRef.current = null;
    };
  }, [locate]);

  // Asking for planes: when the map shows, every REFRESH_MS, and after the
  // map moves. Not while the window is minimized, Find is in front, the
  // browser tab is hidden, or the map is waiting to hear where the visitor is. A newer request cancels an older one.
  const watching = tab === 'map' && !minimized && placed;
  useEffect(() => {
    const map = mapRef.current;
    if (!watching || !map) return;
    let timer: number | undefined;
    let request: AbortController | null = null;
    let stopped = false;

    // The chosen plane, asked for by itself when it isn't among those round the map (followed
    // here from Find a Plane, or flown on while the map stayed or the window was away)
    const keepUp = async (list: Plane[], signal: AbortSignal) => {
      const chosen = selectedRef.current;
      if (!chosen || list.some(p => p.hex === chosen.hex)) {
        awayRef.current = null;
        setAwayHex(null);
        return;
      }
      if (keepUpRef.current.hex !== chosen.hex) keepUpRef.current = { hex: chosen.hex, misses: 0, askedAt: -Infinity };
      const tries = keepUpRef.current;
      if (tries.misses >= KEEP_UP_TRIES || performance.now() - tries.askedAt < KEEP_UP_MS) return;
      const before = tries.askedAt;
      tries.askedAt = performance.now();
      try {
        const plane = await planeByHex(chosen.hex, signal);
        if (signal.aborted || selectedRef.current?.hex !== chosen.hex) return;
        if (!plane) {
          tries.misses++;
          awayRef.current = null;
          setAwayHex(null);
          return;
        }
        tries.misses = 0;
        awayRef.current = { plane, at: performance.now() };
        trailsRef.current.set(plane.hex, extendTrail(trailsRef.current.get(plane.hex) ?? [], plane, Date.now()));
        setAwayHex(plane.hex);
        setSelected(current => (current?.hex === plane.hex ? plane : current));
      } catch {
        // Busy or down: the panel keeps what it has. Cut short by a moved map: ask again at once.
        if (signal.aborted) tries.askedAt = before;
      }
    };

    const load = async () => {
      let next = REFRESH_MS;
      request?.abort();
      if (document.hidden) return;
      const mine = request = new AbortController();
      const centre = map.getCenter(), corner = map.getBounds().getNorthEast();
      const radius = distanceNm(centre.lat, centre.lng, corner.lat, corner.lng);
      try {
        const list = await planesNear(centre.lat, centre.lng, radius, mine.signal);
        if (mine.signal.aborted) return;
        latestRef.current = { planes: list, at: performance.now() };
        // Each plane's trail grows; one no longer heard here is forgotten, unless it is the chosen one
        const trails = trailsRef.current, heard = new Set(list.map(p => p.hex)), now = Date.now();
        for (const hex of trails.keys()) if (!heard.has(hex) && hex !== selectedRef.current?.hex) trails.delete(hex);
        for (const plane of list) trails.set(plane.hex, extendTrail(trails.get(plane.hex) ?? [], plane, now));
        setPlanes(list);
        setMapError(null);
        setTooWide(radius > MAX_RADIUS_NM);
        setSelected(current => (current && list.find(p => p.hex === current.hex)) || current);
        await keepUp(list, mine.signal);
        if (mine.signal.aborted) return;
      } catch (error) {
        if (mine.signal.aborted) return;
        if (error instanceof BusyError) next = BUSY_MS;
        // A missed round goes unsaid while the planes on the map are fresh enough to glide
        const { planes: shown, at } = latestRef.current;
        if (!shown.length || performance.now() - at > MAX_COAST_SECONDS * 1000) {
          setMapError(error instanceof PlanesError ? error.message : 'Something went wrong loading the planes.');
        }
      }
      if (!stopped) timer = window.setTimeout(load, next);
    };
    const soon = (ms: number) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(load, ms);
    };
    // Following moves the map every second: the regular round carries on through it
    const onMove = () => { if (!nudgingRef.current) soon(500); };
    const onVisible = () => {
      if (document.hidden) return;
      keepUpRef.current.misses = 0;
      soon(0);
    };

    map.on('moveend', onMove);
    document.addEventListener('visibilitychange', onVisible);
    keepUpRef.current.misses = 0;
    soon(0);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      request?.abort();
      map.off('moveend', onMove);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [watching]);

  // Every plane to draw: the latest list, plus the chosen one when it isn't in it (found elsewhere, or flown out of view)
  const drawn = useMemo(() => {
    const list = (planes ?? []).filter(p => !hidden.has(kindOf(p)) || p.hex === selected?.hex);
    return selected && !list.some(p => p.hex === selected.hex) ? [...list, selected] : list;
  }, [planes, selected, hidden]);
  /** How many of each kind are in view, for the filter's buttons */
  const kindCounts = useMemo(() => {
    const counts: Record<Kind, number> = { jet: 0, heavy: 0, four: 0, prop: 0, light: 0, helicopter: 0 };
    for (const plane of planes ?? []) counts[kindOf(plane)]++;
    return counts;
  }, [planes]);
  const toggleKind = (kind: Kind) => setHidden(now => {
    const next = new Set(now);
    if (!next.delete(kind)) next.add(kind);
    return next;
  });
  const selectedHex = selected?.hex;

  // One marker a plane, kept between updates so each glides rather than blinks
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const markers = markersRef.current;
    const live = new Set(drawn.map(p => p.hex));
    for (const [hex, entry] of markers) {
      if (!live.has(hex)) { entry.marker.remove(); markers.delete(hex); }
    }
    for (const plane of drawn) {
      const track = Math.round(plane.track ?? 0);
      let entry = markers.get(plane.hex);
      const kind = kindOf(plane);
      // On the ground or off it, or a type heard late: a different picture, so a new marker
      if (entry && (entry.onGround !== plane.onGround || entry.kind !== kind)) { entry.marker.remove(); entry = undefined; }
      if (!entry) {
        const marker = L.marker([plane.lat, plane.lon], { icon: planeIcon(plane, kind), title: planeLabel(plane), alt: `Plane ${planeLabel(plane)}`, riseOnHover: true }).addTo(map);
        marker.on('click', () => {
          const now = latestRef.current.planes.find(p => p.hex === plane.hex) ?? (selectedRef.current?.hex === plane.hex ? selectedRef.current : plane);
          choose(now);
        });
        entry = { marker, track, onGround: plane.onGround, kind };
        markers.set(plane.hex, entry);
      } else if (entry.track !== track) {
        const glyph = entry.marker.getElement()?.querySelector<SVGElement>('.planes-glyph');
        if (glyph) glyph.style.transform = `rotate(${track}deg)`;
        entry.track = track;
      }
      entry.marker.getElement()?.classList.toggle('planes-marker-selected', plane.hex === selectedHex);
      entry.marker.setZIndexOffset(plane.hex === selectedHex ? 1000 : 0);
    }
    // The chosen plane's trail: where it has been heard while the app watched. Its colour is .planes-trail's.
    const trail = selectedHex ? trailsRef.current.get(selectedHex) ?? [] : [];
    if (trail.length < 2) {
      trailLineRef.current?.remove();
      trailLineRef.current = null;
    } else {
      const line = trailLineRef.current ??= L.polyline([], { className: 'planes-trail', interactive: false }).addTo(map);
      line.setLatLngs(trail.map(p => [p.lat, p.lon]));
    }
  }, [drawn, selectedHex, choose]);

  // What adsbdb says of the chosen plane's flight, and its route when the plane could be on it
  const airframe = selected ? airframes[selected.hex] : undefined;
  const route = selected && hasRoute(selected.flight) ? routes[selected.flight] : undefined;
  const routeShown = selected && route && routeFits(selected, route.origin, route.destination) ? route : null;
  const routeDrawn = selected?.onGround ? null : routeShown;

  /** The route line, bent to go by way of where the plane is now */
  const placeRoute = useCallback((at: { lat: number; lon: number }) => {
    const drawnRoute = routeDrawnRef.current;
    if (!drawnRoute) return;
    const line = routeLine(at, drawnRoute.route.origin, drawnRoute.route.destination);
    drawnRoute.behind.setLatLngs(line.behind);
    drawnRoute.ahead.setLatLngs(line.ahead);
  }, []);

  useEffect(() => {
    const map = mapRef.current, plane = selectedRef.current;
    if (!map || !routeDrawn || !plane) return;
    const at = whereIs(plane);
    const line = routeLine(at, routeDrawn.origin, routeDrawn.destination);
    const behind = L.polyline(line.behind, { className: 'planes-route-line', interactive: false });
    const ahead = L.polyline(line.ahead, { className: 'planes-route-line planes-route-line-ahead', interactive: false });
    const layer = L.layerGroup([behind, ahead]);
    // The airports, where the line meets them (past the date line, that is on the next copy of the world)
    for (const [spot, airport] of [[line.behind[0], routeDrawn.origin], [line.ahead[line.ahead.length - 1], routeDrawn.destination]] as const) {
      layer.addLayer(L.circleMarker(spot, { radius: 4, className: 'planes-airport', interactive: false })
        .bindTooltip(airport.code, { permanent: true, direction: 'top', offset: [0, -4], className: 'planes-airport-name' }));
    }
    layer.addTo(map);
    routeDrawnRef.current = { route: routeDrawn, behind, ahead };
    return () => {
      layer.remove();
      routeDrawnRef.current = null;
    };
  }, [routeDrawn, whereIs]);

  // Where the visitor stood when they asked what was overhead
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !answer) return;
    const here = L.circleMarker([answer.watcher.lat, answer.watcher.lon], { radius: 6, className: 'planes-you', interactive: false })
      .bindTooltip('You', { permanent: true, direction: 'bottom', offset: [0, 5], className: 'planes-airport-name' }).addTo(map);
    return () => { here.remove(); };
  }, [answer]);

  // A chosen plane the panel would hide, or that is off the map, is brought to the middle of what is left to see
  const inTheClear = useCallback((plane: Plane): boolean => {
    const map = mapRef.current;
    if (!map) return true;
    const here = whereIs(plane), at = map.latLngToContainerPoint([here.lat, here.lon]), area = clearArea();
    const margin = Math.min(18, (area.bottom - area.top) / 3);
    return at.x > area.left + margin && at.x < area.right - margin && at.y > area.top + margin && at.y < area.bottom - margin;
  }, [clearArea, whereIs]);
  const panelKnows = `${!!airframe}${!!routeShown}`;
  useEffect(() => {
    const map = mapRef.current, plane = selectedRef.current;
    if (!map || !selectedHex || !plane) return;
    // The panel beside the map has just made it narrower
    map.invalidateSize({ pan: false });
    if (!inTheClear(plane)) nudge(m => {
      const here = whereIs(plane), at = m.latLngToContainerPoint([here.lat, here.lon]), area = clearArea();
      m.panBy([at.x - (area.left + area.right) / 2, at.y - (area.top + area.bottom) / 2], { animate: false });
    });
  }, [selectedHex, more, panelKnows, clearArea, inTheClear, nudge, whereIs]);

  // What's overhead: the visitor and the plane both in view, clear of the panel, and kept
  // so as it flies on, until the visitor moves the map or it is long gone
  const fitAnswer = useCallback((watcher: Watcher, plane: Plane) => {
    const here = whereIs(plane);
    nudge(m => m.fitBounds([[watcher.lat, watcher.lon], [here.lat, here.lon]], { ...clearPadding(), maxZoom: 12, animate: false }));
  }, [clearPadding, nudge, whereIs]);
  useEffect(() => {
    if (!answer?.planes.length) return;
    tendingRef.current = true;
    fitAnswer(answer.watcher, answer.planes[0]);
  }, [answer, fitAnswer]);
  useEffect(() => {
    const plane = selectedRef.current;
    if (!tendingRef.current || !answer || !plane || inTheClear(plane)) return;
    if (!answer.planes.some(p => p.hex === plane.hex) || distanceNm(answer.watcher.lat, answer.watcher.lon, plane.lat, plane.lon) > OVERHEAD_RADIUS_NM) {
      tendingRef.current = false;
      return;
    }
    fitAnswer(answer.watcher, plane);
  }, [planes, answer, fitAnswer, inTheClear]);

  // Between updates each plane is carried along its track once a second
  // (aircraft.ts, coast). A plane not heard lately stays where it was.
  useEffect(() => {
    if (!watching) return;
    const step = () => {
      const { planes: list } = latestRef.current;
      const chosen = selectedRef.current;
      for (const plane of list) {
        const here = whereIs(plane);
        markersRef.current.get(plane.hex)?.marker.setLatLng([here.lat, here.lon]);
      }
      if (!chosen) return;
      const here = whereIs(chosen);
      markersRef.current.get(chosen.hex)?.marker.setLatLng([here.lat, here.lon]);
      // The trail's end and the route's middle follow the chosen plane as it glides
      trailLineRef.current?.setLatLngs([...(trailsRef.current.get(chosen.hex) ?? []).map(p => [p.lat, p.lon] as [number, number]), [here.lat, here.lon]]);
      placeRoute(here);
      if (following && !zoomingRef.current) nudge(map => {
        const area = clearArea(), size = map.getSize();
        const middle = map.project([here.lat, here.lon]).add([(size.x - area.left - area.right) / 2, (size.y - area.top - area.bottom) / 2]);
        map.setView(map.unproject(middle), map.getZoom(), { animate: false });
      });
    };
    step();
    const timer = window.setInterval(step, 1000);
    return () => window.clearInterval(timer);
  }, [watching, drawn, following, clearArea, nudge, placeRoute, whereIs]);

  /** The whole of the chosen plane's route, airport to airport */
  const showRoute = () => {
    const map = mapRef.current, drawnRoute = routeDrawnRef.current;
    if (!map || !drawnRoute) return;
    setFollowing(false);
    tendingRef.current = false;
    map.fitBounds(drawnRoute.behind.getBounds().extend(drawnRoute.ahead.getBounds()), clearPadding());
  };

  // Who owns the chosen plane, and where its flight usually goes. Asked once a plane a visit (adsbdb.ts keeps the answers).
  const selectedFlight = selected?.flight ?? '';
  useEffect(() => {
    if (!selectedHex) return;
    const request = new AbortController();
    fetchAirframe(selectedHex, request.signal)
      .then(airframe => setAirframes(known => ({ ...known, [selectedHex]: airframe })))
      .catch(() => { /* adsbdb is down or the plane was put away: the panel shows what the plane itself sends */ });
    fetchPhoto(selectedHex, request.signal)
      .then(photo => setPhotos(known => ({ ...known, [selectedHex]: photo })))
      .catch(() => {
        // Couldn't ask: no photo this time (the skeleton must not wait for ever). Asked again on the next click.
        if (!request.signal.aborted) setPhotos(known => ({ ...known, [selectedHex]: null }));
      });
    if (hasRoute(selectedFlight)) {
      fetchRoute(selectedFlight, request.signal)
        .then(route => setRoutes(known => ({ ...known, [selectedFlight]: route })))
        .catch(() => { /* as above */ });
    }
    return () => request.abort();
  }, [selectedHex, selectedFlight]);

  // ---- The place box

  /** Photon's places for some text. Throws when Photon refuses, so "no such place" only ever means that. */
  const searchPlaces = async (text: string, signal: AbortSignal): Promise<PlaceSuggestion[]> => {
    const res = await fetch(`${PHOTON}?q=${encodeURIComponent(text)}&limit=4&lang=en`, { signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]) });
    if (!res.ok) throw new Error(`Photon answered ${res.status}`);
    return toPlaceSuggestions(await res.json());
  };

  const goTo = (spot: PlaceSuggestion) => {
    window.clearTimeout(typingRef.current);
    placeRequestRef.current?.abort();
    setPlace(spot.display_name);
    setSuggestions([]);
    setPlaceNote(null);
    setSkyNote(null);
    setFollowing(false);
    mapRef.current?.setView([Number(spot.lat), Number(spot.lon)], 9);
  };

  const onPlaceTyped = (text: string) => {
    setPlace(text);
    setPlaceNote(null);
    window.clearTimeout(typingRef.current);
    placeRequestRef.current?.abort();
    if (text.trim().length < 3) { setSuggestions([]); return; }
    typingRef.current = window.setTimeout(async () => {
      const request = placeRequestRef.current = new AbortController();
      try {
        const list = await searchPlaces(text.trim(), request.signal);
        if (!request.signal.aborted) setSuggestions(list);
      } catch {
        // Suggestions are a nicety: pressing Return still searches, and says what went wrong
      }
    }, TYPING_MS);
  };

  const onPlaceSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const text = place.trim();
    if (!text) return;
    if (suggestions.length) { goTo(suggestions[0]); return; }
    window.clearTimeout(typingRef.current);
    placeRequestRef.current?.abort();
    const request = placeRequestRef.current = new AbortController();
    try {
      const list = await searchPlaces(text, request.signal);
      if (request.signal.aborted) return;
      if (list.length) goTo(list[0]);
      else setPlaceNote(`No place found called “${text}”.`);
    } catch {
      if (!request.signal.aborted) setPlaceNote('The place search isn’t answering. Try again in a moment.');
    }
  };

  // Nothing left running when the window closes
  useEffect(() => () => {
    window.clearTimeout(typingRef.current);
    placeRequestRef.current?.abort();
    findRequestRef.current?.abort();
    overheadRequestRef.current?.abort();
  }, []);

  // ---- What's overhead?

  /** Where the visitor is, what is in the air there, and which of it they most likely saw or heard */
  const lookOverhead = async () => {
    overheadRequestRef.current?.abort();
    const request = overheadRequestRef.current = new AbortController();
    setPlaceNote(null);
    setSkyNote(null);
    setSuggestions([]);
    if (!navigator.geolocation) { setPlaceNote('This browser can’t share a location.'); return; }
    setLookingUp(true);
    try {
      const { coords } = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000, maximumAge: 60000 });
      });
      if (request.signal.aborted) return;
      const watcher: Watcher = { lat: coords.latitude, lon: coords.longitude, altitudeFt: (coords.altitude ?? 0) * 3.28084 };
      const list = await planesNear(watcher.lat, watcher.lon, OVERHEAD_RADIUS_NM, request.signal);
      if (request.signal.aborted) return;
      const likely = overhead(list, watcher).slice(0, 4);
      latestRef.current = { planes: list, at: performance.now() };
      setPlaced(true);
      setPlace('');
      setPlanes(list);
      setMapError(null);
      setAnswer({ watcher, planes: likely, roughMiles: coords.accuracy > ROUGH_METRES ? Math.round(coords.accuracy / 1609) : null });
      choose(likely[0] ?? null);
      if (!likely.length) {
        setSkyNote(nothingText(list, watcher));
        setFollowing(false);
        mapRef.current?.setView([watcher.lat, watcher.lon], 10);
      }
    } catch (error) {
      if (request.signal.aborted) return;
      setPlaceNote(error instanceof PlanesError ? error.message
        : isLocationError(error) && error.code === error.PERMISSION_DENIED ? 'Location is switched off for this site, so it can’t tell what is over you.'
          : 'Couldn’t find where you are, so it can’t tell what is over you.');
    } finally {
      if (overheadRequestRef.current === request) setLookingUp(false);
    }
  };

  const isAnswer = !!selected && !!answer?.planes.some(p => p.hex === selected.hex);
  /** Keep the log, and say so when the browser won't */
  const saveLog = (next: Sighting[]) => {
    setLog(next);
    if (!writeLog(next)) setPlaceNote('This browser won’t save your log, so it lasts only until you close Planes.');
  };
  const sawIt = () => {
    if (!selected) return;
    saveLog(addSighting(log, {
      type: selected.type, name: airframes[selected.hex]?.model || selected.type, kind: kindOf(selected), plane: planeLabel(selected), hex: selected.hex,
    }, Date.now()));
  };

  // ---- Find a plane

  /** Look something up: what was typed, or a card from Spotter's Picks */
  const runFind = async (text: string, card: Pick | null) => {
    findRequestRef.current?.abort();
    const request = findRequestRef.current = new AbortController();
    setFinding(true);
    setFound(null);
    setFindNote(null);
    setPick(card);
    try {
      const result = card?.type === MILITARY ? await militaryPlanes(request.signal) : await findPlanes(text, ticketToCallsign, request.signal);
      if (request.signal.aborted) return;
      if (result) {
        setFound(result);
        // One plane: say where it is straight away. A list waits for a row to be clicked.
        if (result.planes.length === 1) nameWhereItIs(result.planes[0], request.signal);
      } else {
        setFindNote(`${card ? `No ${card.name} is` : `Nothing called “${text}” is`} being picked up right now. It may be on the ground with its transponder off, or flying where no receiver hears it, such as mid-ocean.`);
      }
    } catch (error) {
      if (request.signal.aborted) return;
      setFindNote(error instanceof PlanesError ? error.message : 'Something went wrong looking that up.');
    } finally {
      if (findRequestRef.current === request) setFinding(false);
    }
  };

  const onFind = (event: React.FormEvent) => {
    event.preventDefault();
    const text = findText.trim();
    if (text.length >= 2 && !finding) runFind(text, null);
  };

  const openPick = (card: Pick) => {
    setFindText(card.type === MILITARY ? '' : card.type);
    runFind(card.type, card);
    if (typeInfos[card.wiki] === undefined) {
      fetchTypeInfo(card.wiki)
        .then(info => setTypeInfos(known => ({ ...known, [card.wiki]: info })))
        // No story this time (its skeleton must not wait for ever); the card's own line still shows
        .catch(() => setTypeInfos(known => ({ ...known, [card.wiki]: null })));
    }
  };

  /** Back to the cards */
  const closeFind = () => {
    findRequestRef.current?.abort();
    setFinding(false);
    setFound(null);
    setFindNote(null);
    setPick(null);
    setFindText('');
  };

  // The cards' pictures: one Wikipedia call, the first time Find a Plane is opened
  useEffect(() => {
    if (tab !== 'find') return;
    let closed = false;
    fetchPickImages().then(images => { if (!closed) setPickImages(images); });
    return () => { closed = true; };
  }, [tab]);

  const showOnMap = (plane: Plane) => {
    const map = mapRef.current;
    tendingRef.current = false;
    choose(plane, true);
    setTab('map');
    nameWhereItIs(plane);
    map?.setView([plane.lat, plane.lon], Math.max(map.getZoom(), 8));
  };

  /** A kind of aircraft from the log, looked up: its own page when it is one of Spotter's Picks */
  const openSighting = (sighting: Sighting) => {
    setTab('find');
    const card = PICKS.find(p => p.type === sighting.type);
    if (card) { openPick(card); return; }
    setFindText(sighting.type);
    runFind(sighting.type, null);
  };

  const rows = useMemo(() => {
    if (!found) return [];
    return [...found.planes].sort((a, b) => Number(a.onGround) - Number(b.onGround) || planeLabel(a).localeCompare(planeLabel(b)));
  }, [found]);
  const flying = rows.filter(p => !p.onGround).length;
  const count = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;
  const findSummary = found && (found.kind === 'mil'
    ? `${count(rows.length, 'military aircraft is', 'military aircraft are')} being picked up: ${flying.toLocaleString('en-US')} in the air, ${(rows.length - flying).toLocaleString('en-US')} on the ground.`
    : found.kind === 'type'
    ? `${count(rows.length, `${pick?.name ?? found.query} is`, `${pick ? pick.name : found.query}s are`)} being picked up: ${flying.toLocaleString('en-US')} in the air, ${(rows.length - flying).toLocaleString('en-US')} on the ground.`
    : rows.length === 1
      ? `${planeLabel(rows[0])} is ${rows[0].onGround ? 'on the ground' : 'in the air'} right now${rows[0].hex in overs ? (overs[rows[0].hex] === null ? ', over open sea' : `, ${rows[0].onGround ? 'in' : 'over'} ${overs[rows[0].hex]}`) : ''}.`
      : `${count(rows.length, 'plane')} match ${found.query}: ${flying.toLocaleString('en-US')} in the air.`);

  // ---- What the status line says
  const inView = planes?.length ?? 0;
  const shown = (planes ?? []).filter(p => !hidden.has(kindOf(p))).length;
  const status = mapError
    ?? (!placed ? 'Finding where you are…' : planes === null ? 'Looking for planes…'
      : tooWide ? `${count(inView, 'plane')} within ${MAX_RADIUS_NM} nautical miles of the middle. Zoom in to see them all.`
        : !inView ? 'No planes are being picked up here right now.'
          : shown < inView ? `Showing ${shown.toLocaleString('en-US')} of ${count(inView, 'plane')} in view` : `${count(inView, 'plane')} in view`);

  const live = !!selected && (awayHex === selected.hex || !!planes?.some(p => p.hex === selected.hex));
  const pickInfo = pick ? typeInfos[pick.wiki] : undefined;

  return (
    <div className="planes-app">
      <div className="mac-toolbar planes-toolbar">
        <div className="planes-tabs" role="tablist" aria-label="Planes">
          <button type="button" role="tab" aria-selected={tab === 'map'} className="planes-tab" onClick={() => setTab('map')}>Sky</button>
          <button type="button" role="tab" aria-selected={tab === 'find'} className="planes-tab" onClick={() => setTab('find')}>Find a Plane</button>
          <button type="button" role="tab" aria-selected={tab === 'log'} className="planes-tab" onClick={() => setTab('log')} title="Spotter’s Log">Log</button>
        </div>
        {tab === 'map' && (
          <form className="planes-search" onSubmit={onPlaceSubmit} role="search">
            <input
              className="mac-field planes-field"
              type="search"
              value={place}
              onChange={event => onPlaceTyped(event.target.value)}
              onKeyDown={event => { if (event.key === 'Escape') setSuggestions([]); }}
              placeholder="Search a place"
              aria-label="Search a place"
              autoComplete="off"
            />
            <button
              type="button"
              className={`planes-near${locating ? ' planes-near-locating' : ''}`}
              onClick={() => locate()}
              disabled={locating}
              aria-label={locating ? 'Finding your location' : 'Use my location'}
              title={locating ? 'Finding your location…' : 'Planes over where you are'}
            >
              {/* The crosshair "my location" mark, as on Field Guide's button */}
              <svg className="planes-near-icon" viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
                <circle cx="8" cy="8" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <circle cx="8" cy="8" r="1.75" fill="currentColor" />
                <path d="M8 0.75V3.5M8 12.5v2.75M0.75 8H3.5M12.5 8h2.75" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
            {suggestions.length > 0 && (
              <ul className="planes-suggestions">
                {suggestions.map(spot => (
                  <li key={`${spot.lat},${spot.lon},${spot.display_name}`}>
                    <button type="button" className="mac-list-row planes-suggestion" onClick={() => goTo(spot)}>{spot.display_name}</button>
                  </li>
                ))}
              </ul>
            )}
          </form>
        )}
        {tab === 'find' && (
          <form className="planes-search" onSubmit={onFind} role="search">
            <input
              className="mac-field planes-field"
              type="search"
              value={findText}
              onChange={event => setFindText(event.target.value)}
              placeholder="Flight, tail number or type"
              aria-label="Flight, tail number or aircraft type"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
            />
            <button type="submit" className="mac-button-primary planes-find-button" disabled={finding || findText.trim().length < 2}>
              {finding ? 'Looking…' : 'Find'}
            </button>
          </form>
        )}
      </div>

      <div className="planes-body">
        <div className="planes-sky" inert={tab !== 'map'}>
          <div className="planes-map">
            <div ref={canvasRef} className="planes-canvas" />
            <div className="planes-map-buttons" ref={buttonsRef}>
              <button type="button" className="planes-map-button planes-overhead" onClick={lookOverhead} disabled={lookingUp}>
                {lookingUp ? 'Looking up…' : 'What’s overhead?'}
              </button>
              <KindFilter counts={kindCounts} hidden={hidden} onToggle={toggleKind} />
            </div>
            {placeNote && <p className="planes-note" role="alert">{placeNote}</p>}
            {!placeNote && skyNote && <p className="planes-note planes-note-plain" role="status">{skyNote}</p>}
            <p className={`planes-status${mapError ? ' planes-status-error' : ''}`} role="status">{status}</p>
          </div>
          {selected && (
            <PlanePanel
              key={selected.hex}
              ref={infoRef}
              plane={selected}
              airframe={airframe}
              route={route}
              routeShown={routeShown}
              photo={photos[selected.hex]}
              over={overs[selected.hex]}
              live={live || planes === null}
              following={following}
              more={more}
              sighted={isAnswer && answer ? {
                watcher: answer.watcher,
                others: answer.planes.filter(p => p.hex !== selected.hex),
                roughMiles: answer.roughMiles,
                logged: seenToday(log, selected.type, selected.hex, Date.now()),
              } : null}
              whereIs={whereIs}
              onFollow={() => { tendingRef.current = false; setFollowing(now => !now); }}
              onMore={() => setMore(now => !now)}
              onClose={() => choose(null)}
              onShowRoute={showRoute}
              onSaw={sawIt}
              onPick={plane => choose(latestRef.current.planes.find(p => p.hex === plane.hex) ?? plane)}
            />
          )}
        </div>

        {tab === 'log' && (
          <SpottersLog log={log} onOpen={openSighting} onRemove={gone => saveLog(log.filter(s => s.type !== gone.type))} />
        )}

        {tab === 'find' && (
          <div className="planes-find">
            {(finding || findNote || found) && (
              <div className="planes-find-bar">
                <button type="button" className="planes-find-back" onClick={closeFind}>‹ Spotter’s Picks</button>
              </div>
            )}
            {pick && (finding || findNote || found) && (
              <article className="planes-type">
                {/* A skeleton until the article says which picture it has, then until the picture loads */}
                {pickInfo === undefined && !pickImages?.[pick.wiki] ? <span className="mac-skeleton planes-type-picture" />
                  : (pickInfo?.image ?? pickImages?.[pick.wiki]) && (
                    <LoadingImage className="planes-type-picture" src={(pickInfo?.image ?? pickImages![pick.wiki]).src} alt={pick.name} />
                  )}
                <div className="planes-type-words">
                  <h2 className="planes-type-name">{pick.name}</h2>
                  <p className="planes-type-blurb">{pick.blurb}</p>
                  {pickInfo === undefined && (
                    <div className="planes-type-waiting" aria-hidden="true">
                      <span className="mac-skeleton planes-type-line" />
                      <span className="mac-skeleton planes-type-line" />
                      <span className="mac-skeleton planes-type-line planes-type-line-short" />
                    </div>
                  )}
                  {pickInfo?.story.map(paragraph => <p key={paragraph} className="planes-type-story">{paragraph}</p>)}
                  {!!pickInfo?.facts.length && (
                    <dl className="planes-facts planes-type-facts">
                      {pickInfo.facts.map(([name, value]) => (
                        <React.Fragment key={name}>
                          <dt>{name}</dt>
                          <dd>{value}</dd>
                        </React.Fragment>
                      ))}
                    </dl>
                  )}
                  <p className="planes-type-source">
                    <a href={wikiLink(pick)} target="_blank" rel="noopener noreferrer">Read more on Wikipedia</a>
                    {pickInfo && ` · Story and picture: Wikipedia${pickInfo.facts.length ? '. Dates and sizes: Wikidata' : ''}.`}
                  </p>
                </div>
              </article>
            )}
            {finding && <p className="mac-message">Looking around the world…</p>}
            {findNote && <p className="mac-message planes-find-note">{findNote}</p>}
            {!finding && !findNote && !found && (
              <div className="planes-find-hint">
                <p className="planes-find-intro">
                  Is it in the sky right now? Type a flight (BAW117, or BA117 as on a ticket), a tail number (N24979) or
                  an aircraft type (A388) above, or pick one of these:
                </p>
                <ul className="planes-picks" aria-label="Spotter’s Picks">
                  {PICKS.map(card => (
                    <li key={card.type}>
                      <button type="button" className="planes-pick" onClick={() => openPick(card)}>
                        {/* A skeleton until Wikipedia has said which pictures there are, then until each loads */}
                        {pickImages === null ? <span className="mac-skeleton planes-pick-picture" />
                          : pickImages[card.wiki] ? <LoadingImage className="planes-pick-picture" src={pickImages[card.wiki].src} alt="" lazy />
                            : <span className="planes-pick-picture planes-pick-no-picture" />}
                        {log.some(s => s.type === card.type) && <span className="planes-pick-stamp">Spotted</span>}
                        <span className="planes-pick-name">{card.name}</span>
                        <span className="planes-pick-blurb">{card.blurb}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="planes-picks-credit">Pictures from each aircraft’s Wikipedia article.</p>
              </div>
            )}
            {found && (
              <>
                {pick && <h3 className="planes-find-heading">In the sky right now</h3>}
                <p className="planes-find-summary" role="status">
                  {findSummary} {rows.length === 1 ? 'Tap it on the map to follow it.' : 'Tap one on the map, or in the list, to follow it.'}
                </p>
                <WorldMap planes={rows} onPick={showOnMap} />
                {(rows.length > MOST_ON_MAP || rows.length > MOST_ROWS) && (
                  <p className="planes-find-capped">
                    {rows.length > MOST_ON_MAP && `The map shows the first ${MOST_ON_MAP}. `}
                    {rows.length > MOST_ROWS && `The list shows the first ${MOST_ROWS}.`}
                  </p>
                )}
                <ul className="planes-results">
                  {rows.slice(0, MOST_ROWS).map(plane => (
                    <li key={plane.hex}>
                      <button type="button" className="mac-list-row planes-result" onClick={() => showOnMap(plane)} title="Show on the map">
                        <span className="planes-result-name">{planeLabel(plane)}</span>
                        <span className="planes-result-kind">{[plane.type, plane.flight && plane.registration].filter(Boolean).join(' · ')}</span>
                        <span className="planes-result-height">{altitudeText(plane)}</span>
                        <span className="planes-result-where">{positionText(plane.lat, plane.lon)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Planes;
