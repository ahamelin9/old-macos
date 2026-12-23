// The chosen plane: whose it is, where it is going and how far it has got,
// then the rest under More. In a small window it is a short strip along the
// bottom of the map, and More opens it up; Planes.css decides which, by the
// window's size.
import React, { useEffect, useState } from 'react';
import LoadingImage from '../../Kit/LoadingImage';
import type { Airframe, Route } from './adsbdb';
import { altitudeText, climbText, emergencyText, headingText, mphText, planeLabel, positionText, speedText, type Plane } from './aircraft';
import { lookAt, lookText, soundText, type Watcher } from './overhead';
import type { PlanePhoto } from './photos';
import { overText } from './place';
import { routeProgress } from './routeLine';

/** What "What's overhead?" found, while the chosen plane is one of its answers */
export interface Sighted {
  watcher: Watcher;
  /** The other likely ones, to pick instead */
  others: Plane[];
  /** Miles the visitor's own location may be off by, when that is enough to matter */
  roughMiles: number | null;
  /** Already in the Spotter's Log today */
  logged: boolean;
}

interface PlanePanelProps {
  plane: Plane;
  /** undefined: not known yet; null: nothing known */
  airframe: Airframe | null | undefined;
  route: Route | null | undefined;
  /** The route, when the plane is somewhere it could be on it (aircraft.ts, routeFits) */
  routeShown: Route | null;
  photo: PlanePhoto | null | undefined;
  /** The place it is over, for a plane that was looked up; null is open sea */
  over: string | null | undefined;
  /** Is it still being picked up? */
  live: boolean;
  following: boolean;
  more: boolean;
  sighted: Sighted | null;
  /** Where the plane has glided to by now */
  whereIs: (plane: Plane) => { lat: number; lon: number };
  onFollow: () => void;
  onMore: () => void;
  onClose: () => void;
  onShowRoute: () => void;
  onSaw: () => void;
  onPick: (plane: Plane) => void;
}

/** Where to look for it from where the visitor stands, kept up to date as it flies */
const LookUp: React.FC<{ plane: Plane; watcher: Watcher; whereIs: PlanePanelProps['whereIs'] }> = ({ plane, watcher, whereIs }) => {
  const [spot, setSpot] = useState({ lat: plane.lat, lon: plane.lon });
  useEffect(() => {
    const step = () => setSpot(whereIs(plane));
    step();
    const timer = window.setInterval(step, 1000);
    return () => window.clearInterval(timer);
  }, [plane, whereIs]);
  const look = lookAt(watcher, spot.lat, spot.lon, plane.altitudeFt ?? 0);
  return <p className="planes-look-words"><strong>{lookText(look)}</strong> {soundText(look)}</p>;
};

const PlanePanel = React.forwardRef<HTMLElement, PlanePanelProps>(({
  plane, airframe, route, routeShown, photo, over, live, following, more, sighted, whereIs, onFollow, onMore, onClose, onShowRoute, onSaw, onPick,
}, ref) => {
  const label = planeLabel(plane);
  const model = airframe?.model || plane.type;
  const operator = route?.airline || airframe?.owner || '';
  const headline = [operator, model].filter(Boolean).join(' · ');
  const emergency = emergencyText(plane.squawk);
  const progress = routeShown && routeProgress(plane, routeShown.origin, routeShown.destination);
  const percent = progress ? Math.round(progress.done * 100) : 0;
  const facts: [string, string | undefined][] = [
    ['Aircraft', [airframe?.model, plane.type && (airframe?.model ? `(${plane.type})` : plane.type)].filter(Boolean).join(' ') || undefined],
    ['Tail number', plane.registration || undefined],
    ['Owner', airframe?.owner && airframe.owner !== operator ? airframe.owner : undefined],
    ['Speed', speedText(plane)],
    ['Heading', headingText(plane)],
    ['Position', positionText(plane.lat, plane.lon)],
    ['Transponder', plane.squawk || undefined],
  ];

  return (
    <aside ref={ref} className={`planes-info${more ? ' planes-info-open' : ''}`} aria-label={`Plane ${label}`}>
      <header className="planes-info-header">
        <h2 className="planes-info-name">{label}</h2>
        {route?.ticket && route.ticket !== plane.flight && <span className="planes-info-ticket">{route.ticket}</span>}
        <span className="planes-info-buttons">
          <button type="button" className="planes-info-button planes-follow" aria-pressed={following} onClick={onFollow}
            title={following ? 'Stop keeping the map on this plane' : 'Keep the map on this plane'}>
            {following ? 'Following' : 'Follow'}
          </button>
          <button type="button" className="planes-info-button planes-more-top" aria-expanded={more} onClick={onMore}>{more ? 'Less' : 'More'}</button>
          <button type="button" className="planes-info-button planes-info-close" onClick={onClose} aria-label="Close plane details">×</button>
        </span>
      </header>

      {emergency && <p className="planes-emergency" role="alert">{emergency}. <span className="planes-emergency-note">It can be set by mistake or for a test.</span></p>}

      {sighted && (
        <div className="planes-look">
          <LookUp plane={plane} watcher={sighted.watcher} whereIs={whereIs} />
          {plane.type && (
            <button type="button" className="planes-info-button planes-saw" onClick={onSaw} disabled={sighted.logged}>
              {sighted.logged ? '✓ In your log' : 'I saw it'}
            </button>
          )}
        </div>
      )}

      {/* The small window's strip: the rest in a line or two */}
      <p className="planes-info-summary">
        {headline && <span className="planes-info-summary-line">{headline}</span>}
        <span className="planes-info-summary-line">
          {[routeShown && `Usually ${routeShown.origin.code} → ${routeShown.destination.code}`, altitudeText(plane), !plane.onGround && mphText(plane)].filter(Boolean).join(' · ')}
        </span>
      </p>

      <div className="planes-info-body">
        {/* A skeleton while the photo is looked up and while it loads; nothing when there is none */}
        {photo === undefined && (
          <figure className="planes-photo" aria-hidden="true">
            <span className="mac-skeleton planes-photo-box" />
            <figcaption className="planes-photo-credit">&nbsp;</figcaption>
          </figure>
        )}
        {photo && (
          <figure className="planes-photo">
            <a href={photo.link} target="_blank" rel="noopener noreferrer" title="See this photo on planespotters.net">
              <LoadingImage
                className="planes-photo-box"
                src={photo.src}
                width={photo.width}
                height={photo.height}
                alt={`${plane.registration || label}, photographed by ${photo.photographer}`}
              />
            </a>
            <figcaption className="planes-photo-credit">© {photo.photographer}, planespotters.net</figcaption>
          </figure>
        )}
        <div className="planes-story">
          {headline && <p className="planes-headline">{headline}</p>}
          {routeShown && progress && (
            <section className="planes-route" aria-label="Usual route">
              <p className="planes-route-label">Usual route</p>
              <div className="planes-route-ends">
                <span className="planes-route-end" title={routeShown.origin.name}>
                  <strong className="planes-route-code">{routeShown.origin.code}</strong>
                  <span className="planes-route-city">{routeShown.origin.city}</span>
                </span>
                <span className="planes-route-arrow" aria-hidden="true">→</span>
                <span className="planes-route-end planes-route-end-last" title={routeShown.destination.name}>
                  <strong className="planes-route-code">{routeShown.destination.code}</strong>
                  <span className="planes-route-city">{routeShown.destination.city}</span>
                </span>
              </div>
              {!plane.onGround && (
                <div className="planes-progress" role="progressbar" aria-label="Along its route" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
                  <span className="planes-progress-done" style={{ width: `${percent}%` }} />
                </div>
              )}
              {!plane.onGround && (
                <p className="planes-route-note">
                  {Math.round(progress.milesLeft).toLocaleString('en-US')} miles to go
                  <button type="button" className="planes-info-button planes-route-show" onClick={onShowRoute}>Show on map</button>
                </p>
              )}
            </section>
          )}
          <dl className="planes-stats">
            <div>
              <dt>Altitude</dt>
              <dd className="planes-stat">{altitudeText(plane)}</dd>
              {!plane.onGround && plane.climbFpm !== null && <dd className="planes-stat-note">{climbText(plane)}</dd>}
            </div>
            {plane.speedKt !== null && (
              <div>
                <dt>Speed</dt>
                <dd className="planes-stat">{mphText(plane)}</dd>
                {!plane.onGround && plane.track !== null && <dd className="planes-stat-note">Heading {headingText(plane).split(' ')[0]}</dd>}
              </div>
            )}
          </dl>
          {over !== undefined && <p className="planes-over">{plane.onGround ? 'In' : 'Over'} <strong>{overText(over)}</strong></p>}
        </div>

        <div className="planes-rest">
          {sighted && sighted.others.length > 0 && (
            <p className="planes-others">
              Not it? It could be
              {sighted.others.map(other => (
                <button key={other.hex} type="button" className="planes-info-button planes-other" onClick={() => onPick(other)}>
                  {planeLabel(other)}{other.type && ` (${other.type})`}
                </button>
              ))}
            </p>
          )}
          {sighted?.roughMiles && (
            <p className="planes-info-foot">Your location is only known to within about {sighted.roughMiles} miles, so this may be the wrong plane.</p>
          )}
          {more && (
            <dl className="planes-facts">
              {facts.map(([name, value]) => value && (
                <React.Fragment key={name}>
                  <dt>{name}</dt>
                  <dd>{value}</dd>
                </React.Fragment>
              ))}
            </dl>
          )}
          <button type="button" className="planes-info-button planes-more-end" aria-expanded={more} onClick={onMore}>{more ? 'Less' : 'More'}</button>
        </div>
      </div>
      {!live && <p className="planes-info-foot">Not being picked up right now: this is what it last sent.</p>}
    </aside>
  );
});
PlanePanel.displayName = 'PlanePanel';

export default PlanePanel;
