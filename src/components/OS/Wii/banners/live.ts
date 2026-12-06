// What the live banners show, fetched or chosen once per page load and
// shared by a channel's tile and its own screen, so lighting a tile or
// opening the channel never asks again. Pure apart from the one NASA call,
// so it is tested without a browser (live.test.ts).
import { fetchApod, type ApodData } from '../../../Apps/NasaNews/apod';

/**
 * A value loaded at most once per page load: the first `get()` starts the
 * load and every later one shares it; `now()` has the value once it has
 * arrived, so a banner mounted later draws it at once, with no skeleton.
 * `load` must not reject: catch inside it.
 */
export const loadOnce = <T>(load: () => Promise<T>) => {
  let promise: Promise<T> | null = null;
  let arrived: { value: T } | null = null;
  return {
    get: () =>
      (promise ??= load().then(value => {
        arrived = { value };
        return value;
      })),
    now: (): T | undefined => arrived?.value
  };
};

/** The day's APOD as a banner can show it: a picture with an address, or null (a video day) */
export const pictureOnly = (apod: ApodData): ApodData | null =>
  apod.media_type === 'image' && apod.url ? apod : null;

/**
 * Today's Astronomy Picture of the Day for the NASA channel: one call per
 * page load, made when its banner first mounts. null when there is no
 * picture to show (NASA didn't answer, or it's a video day): the banner
 * then draws its own starry sky.
 */
export const todaysApod = loadOnce(() => fetchApod().then(pictureOnly, () => null));

/** How many Pokémon have a National Pokédex number (and a sprite in PokeAPI's sprites repo) */
export const POKEMON_COUNT = 1025;

/** A Pokédex number from 1 to POKEMON_COUNT, from a random number in [0, 1) */
export const pokemonFrom = (random: number) =>
  Math.min(POKEMON_COUNT, Math.max(1, Math.floor(random * POKEMON_COUNT) + 1));

let pokemon: number | undefined;

/** This page load's Pokémon for the Pokémon channel: picked the first time it's asked for, then kept */
export const pokemonOfTheLoad = () => (pokemon ??= pokemonFrom(Math.random()));

/** A Pokédex number written the Pokédex's way: 25 as #025 */
export const dexNumber = (id: number) => `#${String(id).padStart(3, '0')}`;
