import { palette } from '@ab/catalog';
import { BAND_TONE, RING_DASH, RING_TONE } from '..';

test('each ring kind has its own stroke style, each band colour its own fixed tint', () => {
  expect(Object.values(RING_DASH).map((d) => d === null)).toEqual([true, false, false]);
  expect(new Set(Object.values(RING_TONE)).size).toBe(3);
  const tints = Object.values(BAND_TONE).map((tone) => palette.light[tone]);
  expect(tints).toEqual(Object.values(BAND_TONE).map((tone) => palette.dark[tone]));
  expect(new Set(tints).size).toBe(3);
});
