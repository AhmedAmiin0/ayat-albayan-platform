import { BOOK_MESSAGE_MAX_BYTES, bookMessage, type BookMessageOf } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import {
  aBookState,
  BOOK_ID,
  MARK_ID,
  OTHER_MARK_ID,
  TEACHER,
  VERSION,
} from '../../testing/book-state.builder';
import { reduceBook } from '../book-reducer';
import { bookSyncMessages } from '../book-sync';

type Sync = BookMessageOf<'sync'>;
const head = { t: 'sync', first: true, b: BOOK_ID, v: VERSION, p: 3, st: false } as const;
const uuid = (n: number) => `00000000-0000-4000-8000-${n.toString().padStart(12, '0')}`;

describe('book sync: bands', () => {
  it('a first chunk replaces the open book bands; a later one adds', () => {
    const state = aBookState()
      .opened(3)
      .banded({ id: OTHER_MARK_ID, p: 3, x: 0, y: 0, w: 0.2, h: 0.04 })
      .build();
    const msg: Sync = { ...head, m: [], hb: [[MARK_ID, 3, 0.1, 0.2, 0.5, 0.04, 'green']] };
    const next = reduceBook(state, { msg, from: TEACHER });
    expect(next.bands).toEqual({
      [MARK_ID]: { b: BOOK_ID, v: VERSION, p: 3, x: 0.1, y: 0.2, w: 0.5, h: 0.04, c: 'green' },
    });
    const later: Sync = { ...msg, first: false, hb: [[OTHER_MARK_ID, 3, 0, 0, 0.2, 0.04, 'pink']] };
    expect(Object.keys(reduceBook(next, { msg: later, from: TEACHER }).bands)).toHaveLength(2);
    expect(reduceBook(next, { msg, from: TEACHER })).toBe(next);
  });

  it('answers the rings and bands in chunks within the budget', () => {
    const many = Array.from({ length: 6 }, (_, i) => i);
    const state = many.reduce(
      (s, i) =>
        s
          .marked({ id: uuid(i), p: 3, x: 0.5, y: 0.5 })
          .banded({ id: uuid(100 + i), p: 3, x: 0.1, y: 0.1, w: 0.5, h: 0.04 }),
      aBookState().opened(3),
    );
    const chunks = bookSyncMessages(state.build(), BOOK_MESSAGE_MAX_BYTES * 3);
    expect(chunks.length).toBeGreaterThan(1);
    chunks.forEach((c) => {
      expect(JSON.stringify(c).length).toBeLessThanOrEqual(BOOK_MESSAGE_MAX_BYTES * 3);
      expect(bookMessage.safeParse(c).success).toBe(true);
    });
    expect(chunks.flatMap((c) => c.hb)).toHaveLength(6);
    expect(chunks.flatMap((c) => c.m)).toHaveLength(6);
    expect(chunks.map((c) => c.first)).toEqual(chunks.map((_, i) => i === 0));
  });
});
