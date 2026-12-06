// The classes every channel banner's root takes (banners.css): its kind, its
// size, and whether it is lit (under the pointer, a finger or the focus).
import type { BannerProps } from './types';

export const bannerClass = (kind: string, { size, lit }: Pick<BannerProps, 'size' | 'lit'>) =>
  `wii-banner wii-banner-${kind} wii-banner-${size}${lit ? ' wii-banner-lit' : ''}`;
