import { BOOK_MESSAGE_MAX_BYTES, BOOK_SYNC_MAX_BYTES, type BookMessage } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { aBookState, BOOK_ID, MARK_ID, VERSION } from '../../testing/book-state.builder';
import { bookSyncMessages } from '../../model';
import { decodeBook, encodeBook } from '../book-codec';

const LARGEST: BookMessage[] = [
  { t: 'open', b: BOOK_ID, v: VERSION, p: 2000 },
  { t: 'close' },
  { t: 'goto', p: 2000 },
  { t: 'mark', id: MARK_ID, p: 2000, x: 0.1234, y: 0.9876, k: 'tajweed' },
  { t: 'unmark', id: MARK_ID },
  { t: 'point', p: 2000, x: 0.1234, y: 0.9876 },
  { t: 'perm', student: false },
  { t: 'sync-request' },
];
const text = (s: string) => new TextEncoder().encode(s);
const uuid = (n: number) => `00000000-0000-4000-8000-${n.toString().padStart(12, '0')}`;

describe('book codec', () => {
  it.each(LARGEST)('encodes %j within the live budget and back', (msg) => {
    const bytes = encodeBook(msg);
    expect(bytes?.length).toBeLessThanOrEqual(BOOK_MESSAGE_MAX_BYTES);
    expect(bytes && decodeBook(bytes)).toEqual(msg);
  });

  it('round-trips a large sync chunk within its own budget', () => {
    let state = aBookState().opened(3);
    for (let i = 0; i < 300; i += 1) state = state.marked({ id: uuid(i), p: 3, x: 0.5, y: 0.5 });
    const chunks = bookSyncMessages(state.build());
    chunks.forEach((chunk) => {
      const bytes = encodeBook(chunk);
      expect(bytes?.length).toBeGreaterThan(BOOK_MESSAGE_MAX_BYTES);
      expect(bytes?.length).toBeLessThanOrEqual(BOOK_SYNC_MAX_BYTES);
      expect(bytes && decodeBook(bytes)).toEqual(chunk);
    });
  });

  it('drops malformed, unknown and out-of-page bytes', () => {
    expect(decodeBook(text('not json'))).toBeNull();
    expect(decodeBook(text('{"t":"wipe"}'))).toBeNull();
    expect(decodeBook(text(`{"t":"point","p":1,"x":1.5,"y":0}`))).toBeNull();
    expect(decodeBook(text(`{"t":"close","from":"teacher"}`))).toBeNull();
  });

  it('drops a live message over 200 bytes and anything over the sync budget', () => {
    const padded = `{"t":"goto","p":1${' '.repeat(BOOK_MESSAGE_MAX_BYTES)}}`;
    expect(decodeBook(text(padded))).toBeNull();
    expect(decodeBook(new Uint8Array(BOOK_SYNC_MAX_BYTES + 1))).toBeNull();
  });
});
