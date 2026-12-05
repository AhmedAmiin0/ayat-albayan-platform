import { emptyContent, MAX_SEGMENTS } from '@ab/shared';
import { overCap, surahRoom } from './pick-cap';

const segment = { kind: 'new' as const, surah: 67, from: 1, to: 1, grade: null };
const withSegments = (n: number) => ({
  ...emptyContent(),
  segments: Array.from({ length: n }, () => segment),
});

test('overCap is null while the picked fit, else the number that fits', () => {
  expect(overCap({ picked: 0, room: 0 })).toBeNull();
  expect(overCap({ picked: 3, room: 3 })).toBeNull();
  expect(overCap({ picked: 4, room: 3 })).toBe(3);
  expect(overCap({ picked: 2, room: 0 })).toBe(0);
});

test('a new part has the parts left as room; an edited part also its own place', () => {
  expect(surahRoom(withSegments(0), -1)).toBe(MAX_SEGMENTS);
  expect(surahRoom(withSegments(MAX_SEGMENTS - 2), -1)).toBe(2);
  expect(surahRoom(withSegments(MAX_SEGMENTS), 0)).toBe(1);
  expect(surahRoom(withSegments(3), 2)).toBe(MAX_SEGMENTS - 2);
});
