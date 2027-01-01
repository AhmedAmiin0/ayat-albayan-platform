import { describe, expect, it } from 'vitest';
import { BOOK_MESSAGE_MAX_BYTES, bookMessage, type BookMessage } from '../book-messages.schemas';

const ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const V = 'a'.repeat(64);
const bytes = (m: BookMessage): number => JSON.stringify(m).length;

describe('typed book messages (docs/74 Phase 2)', () => {
  it('a word mark with a letter stays within the 200-byte budget at its largest', () => {
    const m: BookMessage = {
      t: 'wmark',
      id: ID,
      p: 2000,
      n: 999,
      h: 1,
      w: 63,
      l: 63,
      k: 'tajweed',
    };
    expect(bookMessage.parse(m)).toEqual(m);
    expect(bytes(m)).toBeLessThanOrEqual(BOOK_MESSAGE_MAX_BYTES);
  });

  it('a word mark may leave out the letter', () => {
    expect(
      bookMessage.safeParse({ t: 'wmark', id: ID, p: 1, n: 1, h: 0, w: 0, k: 'mistake' }).success,
    ).toBe(true);
  });

  it('refuses a half other than 0 or 1 and a negative word or letter', () => {
    const base = { t: 'wmark', id: ID, p: 1, n: 1, h: 0, w: 0, k: 'mistake' };
    for (const bad of [{ h: 2 }, { w: -1 }, { l: -1 }, { n: 0 }, { w: 1.5 }]) {
      expect(bookMessage.safeParse({ ...base, ...bad }).success).toBe(false);
    }
  });

  it('a typed open names its kind; a PDF open stays as old clients know it', () => {
    expect(bookMessage.parse({ t: 'open', b: ID, v: V, p: 1, k: 'text' })).toMatchObject({
      k: 'text',
    });
    expect(bookMessage.parse({ t: 'open', b: ID, v: V, p: 1 })).not.toHaveProperty('k');
  });

  it('a sync carries word marks only when a typed book has some', () => {
    const sync = { t: 'sync', first: true, b: ID, v: V, p: 1, st: false, m: [], k: 'text' };
    const wm = [
      [ID, 1, 12, 1, 3, null, 'mistake'],
      [ID, 1, 12, 0, 0, 2, 'note'],
    ];
    expect(bookMessage.parse({ ...sync, wm })).toMatchObject({ wm });
    expect(bookMessage.parse(sync)).not.toHaveProperty('wm');
  });
});
