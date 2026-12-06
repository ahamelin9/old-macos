// Pokémon's channel: a different Pokémon each page load (live.ts picks it,
// the same for the tile and the channel's screen), its sprite drawn big
// and crisp in a spotlight, with its Pokédex number. It floats idle and
// bounces when lit. The sprite comes straight from PokeAPI's sprites repo,
// as the app's do: no PokeAPI call.
import { useRef } from 'react';
import LoadingImage from '../../../Kit/LoadingImage';
import { spriteFor } from '../../../Apps/PokemonSearch/pokeapi';
import type { BannerProps } from './types';
import { bannerClass } from './bannerClass';
import { dexNumber, pokemonOfTheLoad } from './live';
import { useQuickened } from './motion';

const RAYS = ['wii-banner-poke-rays'] as const;

const PokemonBanner = ({ app, size, lit }: BannerProps) => {
  const root = useRef<HTMLSpanElement>(null);
  const id = pokemonOfTheLoad();
  useQuickened(root, lit ? 5 : 1, RAYS);
  return (
    <span ref={root} className={bannerClass('pokemon', { size, lit })}>
      <span className="wii-banner-poke-rays" aria-hidden="true" />
      <span className="wii-banner-poke-stage">
        <span className="wii-banner-poke-shadow" />
        <span className="wii-banner-poke-hop">
          <LoadingImage className="wii-banner-poke-sprite" src={spriteFor(id)} alt="" width={96} height={96} />
        </span>
      </span>
      <img className="wii-banner-poke-icon" src={app.icon} alt="" draggable={false} />
      <span className="wii-banner-poke-number">{dexNumber(id)}</span>
    </span>
  );
};

export default PokemonBanner;
