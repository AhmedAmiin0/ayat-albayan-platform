// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  BOOK_ID,
  MARK_ID,
  OTHER_MARK_ID,
  STUDENT,
  TEACHER,
  VERSION,
} from '../../testing/book-state.builder';
import { createBookStore } from '../book-store';
import { useBookMarks, useBookStatus, usePageRings } from '../use-book-status';

const book = { id: BOOK_ID, version: VERSION };

describe('book status hooks', () => {
  it('tells the teacher it leads and may mark, the student neither until allowed', () => {
    const teacher = createBookStore(TEACHER);
    teacher.open(book, 2);
    expect(renderHook(() => useBookStatus(teacher)).result.current).toEqual({
      book,
      page: 2,
      studentPerm: false,
      leads: true,
      canMark: true,
    });
    const student = createBookStore(STUDENT);
    const { result } = renderHook(() => useBookStatus(student));
    expect(result.current).toMatchObject({ book: null, leads: false, canMark: false });
    act(() => student.receive({ t: 'open', b: BOOK_ID, v: VERSION, p: 1 }, TEACHER));
    act(() => student.receive({ t: 'perm', student: true }, TEACHER));
    expect(result.current).toMatchObject({ book, canMark: true });
  });

  it('draws only the rings of the page on screen', () => {
    const ids = [MARK_ID, OTHER_MARK_ID];
    const store = createBookStore(TEACHER, () => ids.shift() ?? '');
    store.open(book, 1);
    store.mark({ p: 1, x: 0.2, y: 0.3, k: 'tajweed' });
    store.mark({ p: 2, x: 0.5, y: 0.5, k: 'mistake' });
    const { result } = renderHook(() => usePageRings(store));
    expect(result.current).toEqual([{ id: MARK_ID, x: 0.2, y: 0.3, k: 'tajweed' }]);
    act(() => store.goto(2));
    expect(result.current.map((r) => r.id)).toEqual([OTHER_MARK_ID]);
  });

  it('lists every ring of the lesson with its note, by book and page', () => {
    const ids = [MARK_ID, OTHER_MARK_ID];
    const store = createBookStore(TEACHER, () => ids.shift() ?? '');
    store.open(book, 3);
    store.mark({ p: 3, x: 0.2, y: 0.3, k: 'note' });
    store.goto(1);
    store.mark({ p: 1, x: 0.5, y: 0.5, k: 'mistake' });
    store.setNote(MARK_ID, 'مد لازم');
    const { result } = renderHook(() => useBookMarks(store));
    expect(result.current.map((m) => [m.id, m.p, m.note])).toEqual([
      [OTHER_MARK_ID, 1, null],
      [MARK_ID, 3, 'مد لازم'],
    ]);
  });
});
