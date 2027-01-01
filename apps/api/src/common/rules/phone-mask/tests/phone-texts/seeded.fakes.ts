import type { Rand } from './seeded.types';

/** Park and Miller's generator: whole numbers under 2^53, so every machine draws the same. */
export function seeded(seed: number): Rand {
  let state = seed;
  return () => {
    state = (state * 48_271) % 2_147_483_647;
    return state / 2_147_483_647;
  };
}

export const between = (rand: Rand, low: number, high: number): number =>
  low + Math.floor(rand() * (high - low + 1));
export const pick = (rand: Rand, from: readonly string[]): string =>
  from[Math.floor(rand() * from.length)] ?? '';
export const many = (count: number, make: () => string): string =>
  Array.from({ length: count }, make).join('');

/** The zeros of the Latin, Arabic-Indic, Persian and Devanagari digits. */
export const ZEROS = [0x30, 0x660, 0x6f0, 0x966];
export const inScript = (text: string, zero: number): string =>
  text.replace(/\d/gu, (d) => String.fromCodePoint(zero + Number(d)));
