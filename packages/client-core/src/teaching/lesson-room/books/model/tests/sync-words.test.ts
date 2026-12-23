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
import { bookSyncMessages, lacksBook } from '../book-sync';

type Sync = BookMessageOf<'sync'>;
const sync = (patch: Partial<Sync>): Sync => ({
  t: 'sync',
  first: true,
  b: BOOK_ID,
  v: VERSION,
  p: 2,
  st: false,
  m: [],
  hb: [],
  ...patch,
});

describe('typed book sync (docs/74 Phase 2)', () => {
  it('a typed book with word marks syncs its kind and words', () => {
    const state = aBookState()
      .typedOpened(2)
      .worded({ id: MARK_ID, p: 2, n: 12, h: 1, w: 3 })
      .worded({ id: OTHER_MARK_ID, p: 1, n: 2, l: 4, k: 'tajweed' })
      .build();
    const [msg] = bookSyncMessages(state);
    expect(msg).toMatchObject({ k: 'text', b: BOOK_ID, p: 2 });
    expect(msg?.wm).toEqual([
      [MARK_ID, 2, 12, 1, 3, null, 'mistake'],
      [OTHER_MARK_ID, 1, 2, 0, 0, 4, 'tajweed'],
    ]);
    expect(bookMessage.safeParse(msg).success).toBe(true);
  });

  it('a PDF book syncs exactly as before: no kind, no words key', () => {
    const [msg] = bookSyncMessages(aBookState().opened(2).build());
    expect(msg).not.toHaveProperty('k');
    expect(msg).not.toHaveProperty('wm');
  });

  it('a typed book with no word marks names its kind but sends no words key', () => {
    const [msg] = bookSyncMessages(aBookState().typedOpened(1).build());
    expect(msg?.k).toBe('text');
    expect(msg).not.toHaveProperty('wm');
  });

  it('a late joiner takes the typed book and its words from the first chunk', () => {
    const msg = sync({ k: 'text', wm: [[MARK_ID, 2, 12, 1, 3, 2, 'note']] });
    const next = reduceBook(aBookState().build(), { msg, from: TEACHER });
    expect(next.book).toEqual({ id: BOOK_ID, version: VERSION, typed: true });
    expect(next.words[MARK_ID]).toEqual({
      b: BOOK_ID,
      v: VERSION,
      p: 2,
      n: 12,
      h: 1,
      w: 3,
      l: 2,
      k: 'note',
    });
  });

  it('chunks many word marks within the sync budget, keeping every one', () => {
    let builder = aBookState().typedOpened(1);
    const ids = Array.from(
      { length: 300 },
      (_, i) => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
    );
    ids.forEach((id, i) => {
      builder = builder.worded({ id, p: 1, n: (i % 60) + 1, w: i % 7 });
    });
    const chunks = bookSyncMessages(builder.build(), 2000);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.flatMap((c) => c.wm ?? [])).toHaveLength(300);
    expect(chunks.every((c) => JSON.stringify(c).length <= 2000)).toBe(true);
    expect(BOOK_MESSAGE_MAX_BYTES).toBe(200);
  });
});

describe('a word mark for a book this viewer lost asks for the page (docs/74 Phase 2)', () => {
  it('a leader word mark with no book open counts as a lost open', () => {
    const msg = { t: 'wmark', id: MARK_ID, p: 1, n: 1, h: 0, w: 0, k: 'mistake' } as const;
    expect(lacksBook(aBookState().build(), { msg, from: TEACHER })).toBe(true);
    expect(lacksBook(aBookState().typedOpened(1).build(), { msg, from: TEACHER })).toBe(false);
  });
});
