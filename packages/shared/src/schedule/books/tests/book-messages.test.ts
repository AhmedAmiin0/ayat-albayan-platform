import { describe, expect, it } from 'vitest';
import { BOOK_MESSAGE_MAX_BYTES, bookMessage, type BookMessage } from '../book-messages.schemas';

const ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const V = 'a'.repeat(64);
// Every field is ASCII, so the length in characters is the length in bytes.
const bytes = (m: BookMessage): number => JSON.stringify(m).length;

describe('book room messages (docs/74 «In the room»)', () => {
  const largest: BookMessage[] = [
    { t: 'open', b: ID, v: V, p: 2000 },
    { t: 'mark', id: ID, p: 2000, x: 0.123456789, y: 0.987654321, k: 'tajweed' },
    { t: 'point', p: 2000, x: 0.123456789, y: 0.987654321 },
    { t: 'unmark', id: ID },
  ];

  it.each(largest)('$t stays within the 200-byte live budget at its largest', (m) => {
    expect(bookMessage.parse(m)).toEqual(m);
    expect(bytes(m)).toBeLessThanOrEqual(BOOK_MESSAGE_MAX_BYTES);
  });

  it('refuses a spot off the page image (x or y outside 0–1)', () => {
    for (const [x, y] of [[-0.01, 0.5], [0.5, 1.01], [1.5, 0]]) {
      expect(bookMessage.safeParse({ t: 'point', p: 1, x, y }).success).toBe(false);
    }
  });

  it('refuses a field the receiver did not expect, so a sender cannot name itself', () => {
    expect(bookMessage.safeParse({ t: 'goto', p: 3, from: 'teacher-1' }).success).toBe(false);
  });

  it('reuses the mushaf mark kinds and refuses any other', () => {
    const mark = { t: 'mark', id: ID, p: 1, x: 0, y: 1 };
    expect(bookMessage.safeParse({ ...mark, k: 'note' }).success).toBe(true);
    expect(bookMessage.safeParse({ ...mark, k: 'circle' }).success).toBe(false);
  });

  it('a late joiner sync carries the open book, page, permission and every mark', () => {
    const sync = { t: 'sync', first: true, b: ID, v: V, p: 4, st: false, m: [[ID, 4, 0.5, 0.25, 'mistake']] };
    expect(bookMessage.parse(sync)).toEqual({ ...sync, hb: [] });
  });
});
