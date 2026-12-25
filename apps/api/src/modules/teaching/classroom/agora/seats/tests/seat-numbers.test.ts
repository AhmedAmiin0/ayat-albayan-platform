import { agoraUidSchema } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import {
  newScreenNumber,
  newSeatNumbers,
} from '@/modules/teaching/classroom/agora/seats/seat-numbers';

const MAX = 0x7fff_ffff;
/** Stands in for crypto.randomInt: the lowest or the highest number of the range asked. */
const lowest = (min: number): number => min;
const highest = (_min: number, end: number): number => end - 1;

describe('the numbers of a seat', () => {
  it('span 1 to 2^31-1, and the two are never the same', () => {
    expect(newSeatNumbers(lowest)).toEqual({ uid: 1, screen_uid: 2 });
    expect(newSeatNumbers(highest)).toEqual({ uid: MAX, screen_uid: MAX - 1 });
  });

  it('a new screen number skips the seat’s own', () => {
    expect(newScreenNumber(1, lowest)).toBe(2);
    expect(newScreenNumber(5, lowest)).toBe(1);
    expect(newScreenNumber(5, highest)).toBe(MAX);
  });

  it('are numbers Agora takes, new at each join', () => {
    const drawn = Array.from({ length: 200 }, () => newSeatNumbers());
    drawn.forEach(({ uid, screen_uid }) => {
      expect(agoraUidSchema.safeParse(uid).success).toBe(true);
      expect(agoraUidSchema.safeParse(screen_uid).success).toBe(true);
      expect(uid).not.toBe(screen_uid);
    });
    expect(new Set(drawn.map(({ uid }) => uid)).size).toBeGreaterThan(190);
  });
});
