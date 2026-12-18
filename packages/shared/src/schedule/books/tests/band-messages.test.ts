import { describe, expect, it } from 'vitest';
import { bandColor } from '../band.schemas';
import { BOOK_MESSAGE_MAX_BYTES, bookMessage, type BookMessage } from '../book-messages.schemas';

const ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const V = 'a'.repeat(64);
const bytes = (m: BookMessage): number => JSON.stringify(m).length;
const band = { t: 'hl', id: ID, p: 3, x: 0.1, y: 0.2, w: 0.5, h: 0.04, c: 'yellow' };

describe('band messages (docs/78 Part 1)', () => {
  it('a full hl stays within the 200-byte live budget', () => {
    const largest: BookMessage = {
      t: 'hl',
      id: ID,
      p: 2000,
      x: 0.1234,
      y: 0.1234,
      w: 0.8765,
      h: 0.8765,
      c: 'yellow',
    };
    expect(bookMessage.parse(largest)).toEqual(largest);
    expect(bytes(largest)).toBeLessThanOrEqual(BOOK_MESSAGE_MAX_BYTES);
    expect(bytes({ t: 'unhl', id: ID })).toBeLessThanOrEqual(BOOK_MESSAGE_MAX_BYTES);
  });

  it('takes the three colours and refuses any other', () => {
    expect(bandColor.options).toEqual(['yellow', 'green', 'pink']);
    expect(bookMessage.safeParse(band).success).toBe(true);
    expect(bookMessage.safeParse({ ...band, c: 'blue' }).success).toBe(false);
  });

  it('refuses a band with no width, too thin, or past the right or bottom edge', () => {
    const bad = [{ w: 0 }, { h: 0.01 }, { x: 0.6, w: 0.5 }, { y: 0.98, h: 0.04 }];
    bad.forEach((patch) => {
      expect(bookMessage.safeParse({ ...band, ...patch }).success).toBe(false);
    });
    expect(bookMessage.safeParse({ ...band, x: 0.5, w: 0.5 }).success).toBe(true);
  });

  it('a sync carries the bands beside the rings', () => {
    const sync = {
      t: 'sync',
      first: true,
      b: ID,
      v: V,
      p: 4,
      st: false,
      m: [],
      hb: [[ID, 4, 0.1, 0.2, 0.5, 0.04, 'green']],
    };
    expect(bookMessage.parse(sync)).toEqual(sync);
    const offPage = { ...sync, hb: [[ID, 4, 0.9, 0.2, 0.5, 0.04, 'green']] };
    expect(bookMessage.safeParse(offPage).success).toBe(false);
  });
});
