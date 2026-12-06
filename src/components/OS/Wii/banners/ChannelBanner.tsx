// A channel's banner: the moving picture on its tile in the Wii Menu, and
// big on the channel's own screen before Start. Each app can have its own
// (live content, its own animation); every other one gets IconBanner, so a
// new app is a channel with no change here.
import type { ComponentType } from 'react';
import type { AppId } from '../../../Apps/apps';
import type { BannerProps } from './types';
import { bannerClass } from './bannerClass';
import FinderBanner from './FinderBanner';
import SafariBanner from './SafariBanner';
import NasaBanner from './NasaBanner';
import PokemonBanner from './PokemonBanner';
import FieldGuideBanner from './FieldGuideBanner';
import PlanesBanner from './PlanesBanner';
import MusicBanner from './MusicBanner';
import CameraBanner from './CameraBanner';
import CalculatorBanner from './CalculatorBanner';
import TerminalBanner from './TerminalBanner';
import './banners.css';

/** The plain banner: the app's icon, bobbing, and its name, over the Wii's pale stripes */
const IconBanner = ({ app, size, lit }: BannerProps) => (
  <span className={bannerClass('icon', { size, lit })}>
    <img className="wii-banner-icon-img" src={app.icon} alt="" draggable={false} />
    <span className="wii-banner-name">{app.name}</span>
  </span>
);

/** The channels with a banner of their own, by app id */
const BANNERS: Partial<Record<AppId, ComponentType<BannerProps>>> = {
  finder: FinderBanner,
  safari: SafariBanner,
  nasa: NasaBanner,
  pokemon: PokemonBanner,
  fieldguide: FieldGuideBanner,
  planes: PlanesBanner,
  music: MusicBanner,
  camera: CameraBanner,
  calculator: CalculatorBanner,
  terminal: TerminalBanner
};

const ChannelBanner = (props: BannerProps) => {
  const Own = BANNERS[props.app.id] ?? IconBanner;
  return <Own {...props} />;
};

export default ChannelBanner;
