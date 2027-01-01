import { createBookStore } from '@ab/client-core/books';
import { BOOK_ID, LESSON_ROOM, MEETING_ROOM, VERSION } from '@ab/client-core/books/testing';
import { act, renderHook } from '@testing-library/react-native';
import type { RoomTile } from '../../../model/room-types';
import { tile } from '../../../state/room-test-kit';
import type { RoomBooks } from '../room-books.types';
import { useBookPerm } from '../use-book-perm';

const books = (role: 'teacher' | 'guest', open = true): RoomBooks => {
  const store = createBookStore({ identity: `${role}-1`, role });
  if (role === 'teacher') store.open({ id: BOOK_ID, version: VERSION });
  const sheet = { shown: false, show: jest.fn(), hide: jest.fn() };
  const rest = { onSaveMarks: null, students: [], sheet, refused: sheet, uploads: null };
  return { store, open, canShare: true, access: null, ...rest };
};
const seat = (identity: string, role: RoomTile['role']) => tile({ key: identity, identity, role });

test('the leader gets one switch while a book is open; it sets the permission for all', async () => {
  const room = books('teacher');
  const tiles = [seat('guest-1', 'guest'), seat('teacher-1', 'teacher')];
  const { result } = await renderHook(() => useBookPerm(room, tiles));
  expect(result.current).toMatchObject({ on: false, group: false });
  await act(async () => result.current?.set(true));
  expect(result.current?.on).toBe(true);
});

test('two family seats make it a group switch; a student or a closed book gets none', async () => {
  const tiles = [seat('guest-1', 'guest'), seat('guardian-1', 'guardian')];
  expect((await renderHook(() => useBookPerm(books('teacher'), tiles))).result.current?.group).toBe(
    true,
  );
  expect(
    (await renderHook(() => useBookPerm(books('teacher', false), tiles))).result.current,
  ).toBeNull();
  expect((await renderHook(() => useBookPerm(books('guest'), tiles))).result.current).toBeNull();
});

test('the switch knows a meeting from a lesson, for the words on its rows', async () => {
  for (const [target, meeting] of [
    [MEETING_ROOM, true],
    [LESSON_ROOM, false],
  ] as const) {
    const access = { target, token: 'tok', call: jest.fn() };
    const room = { ...books('teacher'), access };
    const { result } = await renderHook(() => useBookPerm(room, []));
    expect(result.current).toMatchObject({ meeting });
  }
});
