import { describe, expect, it, vi } from 'vitest';
import type { ApodData } from '../../../Apps/NasaNews/apod';
import { POKEMON_COUNT, dexNumber, loadOnce, pictureOnly, pokemonFrom, pokemonOfTheLoad, todaysApod } from './live';

// NASA, faked: the banner's one call goes here
const { fetchApod } = vi.hoisted(() => ({ fetchApod: vi.fn<() => Promise<ApodData>>() }));
vi.mock('../../../Apps/NasaNews/apod', () => ({ fetchApod }));

const picture: ApodData = {
  date: '2026-12-05',
  title: 'Leonid Meteors',
  explanation: '',
  media_type: 'image',
  url: 'https://assets.science.nasa.gov/apod/leonids.jpg'
};

describe('loadOnce', () => {
  it('loads once however many ask, and has the value once it has arrived', async () => {
    const load = vi.fn(async () => 42);
    const once = loadOnce(load);
    expect(once.now()).toBeUndefined();
    const [a, b] = await Promise.all([once.get(), once.get()]);
    expect([a, b, once.now()]).toEqual([42, 42, 42]);
    await once.get();
    expect(load).toHaveBeenCalledTimes(1);
  });
});

describe('pictureOnly', () => {
  it('keeps a picture and drops a video day, which has no picture to show', () => {
    expect(pictureOnly(picture)).toBe(picture);
    expect(pictureOnly({ ...picture, media_type: 'video', url: 'https://www.youtube.com/embed/x' })).toBeNull();
    expect(pictureOnly({ ...picture, url: '' })).toBeNull();
  });
});

describe('todaysApod', () => {
  it('asks NASA once per page load, for the tile and the channel screen alike, and turns a failure into null', async () => {
    fetchApod.mockRejectedValueOnce(new Error("Couldn't reach NASA Science."));
    expect(await todaysApod.get()).toBeNull();
    expect(await todaysApod.get()).toBeNull();
    expect(todaysApod.now()).toBeNull();
    expect(fetchApod).toHaveBeenCalledTimes(1);
  });
});

describe('the Pokémon of the load', () => {
  it('covers every Pokédex number from 1 to the last', () => {
    expect(pokemonFrom(0)).toBe(1);
    expect(pokemonFrom(0.5)).toBe(513);
    expect(pokemonFrom(0.999999)).toBe(POKEMON_COUNT);
  });

  it('is picked once, then kept', () => {
    const first = pokemonOfTheLoad();
    expect(first).toBeGreaterThanOrEqual(1);
    expect(first).toBeLessThanOrEqual(POKEMON_COUNT);
    expect(pokemonOfTheLoad()).toBe(first);
  });

  it('is numbered as the Pokédex does', () => {
    expect(dexNumber(25)).toBe('#025');
    expect(dexNumber(151)).toBe('#151');
    expect(dexNumber(1025)).toBe('#1025');
  });
});
