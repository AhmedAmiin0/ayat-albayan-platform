import { bookMessage, type BookMessage } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { BOOK_ID, MARK_ID, TEACHER, VERSION } from '../../testing/book-state.builder';
import { createBookStore } from '../book-store';

const PDF = { id: '7a2d3c9f-2e3b-4d4c-8f9a-1b2c3d4e5f60', version: VERSION };
const TYPED = { id: BOOK_ID, version: VERSION, typed: true as const };

function leader() {
  const store = createBookStore(TEACHER, () => MARK_ID);
  const sent: BookMessage[] = [];
  store.onSend((msg) => sent.push(msg));
  return { store, sent };
}

/** What a phone from before typed books keeps: it parses an `open` without the `k` field only. */
const parsesOnOldPhone = (msg: BookMessage): boolean =>
  bookMessage.safeParse(msg).success && !('k' in msg && msg.k !== undefined);

describe('book store: switching between a PDF and a typed book', () => {
  it('closes the PDF first, so a phone that drops the typed open stops showing it', () => {
    const { store, sent } = leader();
    store.open(PDF, 3);
    store.open(TYPED, 1);
    const oldPhone = sent.slice(1).filter(parsesOnOldPhone);
    expect(oldPhone).toEqual([{ t: 'close' }]);
    expect(store.state.getState().book).toEqual(TYPED);
    expect(store.state.getState().page).toBe(1);
  });

  it('opens a typed book with nothing open as one message', () => {
    const { store, sent } = leader();
    store.open(TYPED, 2);
    expect(sent).toEqual([{ t: 'open', b: BOOK_ID, v: VERSION, p: 2, k: 'text' }]);
  });

  it('opens a PDF after a typed book with no close: every phone parses that open', () => {
    const { store, sent } = leader();
    store.open(TYPED, 1);
    store.open(PDF, 4);
    expect(sent.slice(1)).toEqual([{ t: 'open', b: PDF.id, v: VERSION, p: 4 }]);
  });
});
