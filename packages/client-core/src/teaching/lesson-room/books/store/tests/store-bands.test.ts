// @vitest-environment jsdom
import type { BookMessage } from '@ab/shared';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  BOOK_ID,
  GUARDIAN,
  MARK_ID,
  OTHER_MARK_ID,
  STUDENT,
  TEACHER,
  VERSION,
} from '../../testing/book-state.builder';
import { createBookStore } from '../book-store';
import { useBookBands, useBookStatus, usePageBands } from '../use-book-status';

const band = { p: 2, x: 0.1, y: 0.2, w: 0.5, h: 0.04, c: 'green' as const };

function room(who = TEACHER) {
  const ids = [MARK_ID, OTHER_MARK_ID];
  const store = createBookStore(who, () => ids.shift() ?? '');
  const sent: BookMessage[] = [];
  store.onSend((msg) => sent.push(msg));
  store.receive({ t: 'open', b: BOOK_ID, v: VERSION, p: 2 }, TEACHER);
  return { store, sent };
}

describe('book store: bands', () => {
  it('the teacher draws a band and sends one hl', () => {
    const { store, sent } = room();
    expect(store.highlight(band)).toBe(MARK_ID);
    expect(sent).toEqual([{ t: 'hl', id: MARK_ID, ...band }]);
  });

  it('the eraser takes the band under the finger', () => {
    const { store, sent } = room();
    store.highlight(band);
    store.mark({ p: 2, x: 0.9, y: 0.9, k: 'mistake' });
    store.erase({ x: 0.3, y: 0.21 }, { w: 1000, h: 1000 });
    expect(sent.at(-1)).toEqual({ t: 'unhl', id: MARK_ID });
    expect(store.state.getState().bands).toEqual({});
    expect(Object.keys(store.state.getState().marks)).toEqual([OTHER_MARK_ID]);
  });

  it('a student draws only while allowed; a guardian never sends', () => {
    const { store, sent } = room(STUDENT);
    expect(store.highlight(band)).toBeNull();
    store.receive({ t: 'perm', student: true }, TEACHER);
    expect(store.highlight(band)).toBe(OTHER_MARK_ID);
    const guardian = room(GUARDIAN);
    guardian.store.receive({ t: 'perm', student: true }, TEACHER);
    expect(guardian.store.highlight(band)).toBeNull();
    expect([sent.length, guardian.sent.length]).toEqual([1, 0]);
  });

  it('a leader unhl goes out even when its page lost that band', () => {
    const { store, sent } = room();
    store.unhighlight(MARK_ID);
    expect(sent).toEqual([{ t: 'unhl', id: MARK_ID }]);
  });

  it('hooks: the bands of the page on screen and of the whole lesson', () => {
    const { store } = room();
    store.highlight(band);
    const page = renderHook(() => usePageBands(store));
    const all = renderHook(() => useBookBands(store));
    const drawn = { id: MARK_ID, x: 0.1, y: 0.2, w: 0.5, h: 0.04, c: 'green' };
    expect(page.result.current).toEqual([drawn]);
    expect(all.result.current).toEqual([{ id: MARK_ID, b: BOOK_ID, v: VERSION, ...band }]);
    act(() => store.goto(3));
    expect(page.result.current).toEqual([]);
  });

  it("a guardian's status never offers the tools, even while allowed", () => {
    const { store } = room(GUARDIAN);
    store.receive({ t: 'perm', student: true }, TEACHER);
    expect(renderHook(() => useBookStatus(store)).result.current.canMark).toBe(false);
  });
});
