// NASA's channel, live: today's Astronomy Picture of the Day fills it, with
// its title on a strip along the bottom, drifting in a slow Ken Burns zoom
// that speeds up when lit. The picture is fetched once per page load and
// shared with the channel's own screen (live.ts). A skeleton shows while it
// comes; on a video day, or if NASA doesn't answer, a starry sky of its own
// with NASA's icon. The sky is always underneath, so a picture that fails
// to load shows it too.
import { useEffect, useRef, useState } from 'react';
import LoadingImage from '../../../Kit/LoadingImage';
import type { BannerProps } from './types';
import { bannerClass } from './bannerClass';
import { todaysApod } from './live';
import { useQuickened } from './motion';

const DRIFT = ['wii-banner-nasa-drift'] as const;

/** Today's picture: undefined while it comes, null when there is none to show */
const useApod = () => {
  const [apod, setApod] = useState(todaysApod.now);
  useEffect(() => {
    let mounted = true;
    void todaysApod.get().then(a => {
      if (mounted) setApod(a);
    });
    return () => {
      mounted = false;
    };
  }, []);
  return apod;
};

const NasaBanner = ({ app, size, lit }: BannerProps) => {
  const root = useRef<HTMLSpanElement>(null);
  const apod = useApod();
  useQuickened(root, lit ? 6 : 1, DRIFT, apod);
  return (
    <span ref={root} className={bannerClass('nasa', { size, lit })}>
      <span className="wii-banner-nasa-sky" aria-hidden="true">
        <span className="wii-banner-nasa-stars" />
        <span className="wii-banner-nasa-stars wii-banner-nasa-stars-far" />
        <span className="wii-banner-nasa-meteor" />
      </span>
      {apod === undefined && <span className="mac-skeleton wii-banner-nasa-wait" />}
      {apod && <LoadingImage className="wii-banner-nasa-photo" src={apod.url} alt="" />}
      {apod ? (
        <span className="wii-banner-nasa-strip">
          <img className="wii-banner-nasa-badge" src={app.icon} alt="" draggable={false} />
          <span className="wii-banner-nasa-words">
            <span className="wii-banner-nasa-kicker">Astronomy Picture of the Day</span>
            <span className="wii-banner-nasa-title">{apod.title}</span>
          </span>
        </span>
      ) : (
        apod === null && (
          <span className="wii-banner-nasa-own">
            <img className="wii-banner-nasa-icon" src={app.icon} alt="" draggable={false} />
            <span className="wii-banner-nasa-own-words">Astronomy Picture of the Day</span>
          </span>
        )
      )}
    </span>
  );
};

export default NasaBanner;
