import {
  BOOK_MESSAGE_MAX_BYTES,
  BOOK_SYNC_MAX_BYTES,
  BOOK_TOPIC,
  type BookMessage,
} from '@ab/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bookSyncMessages } from '../../model';
import type { BookStore } from '../../store';
import { BOOK_ID, GUARDIAN, STUDENT, TEACHER, VERSION } from '../../testing/book-state.builder';
import { aBookClassroom } from '../../testing/book-classroom';
import { encodeBook } from '../book-codec';

const book = { id: BOOK_ID, version: VERSION };
const RING = { p: 4, x: 0.5, y: 0.5, k: 'mistake' as const };
const shown = (store: BookStore) => {
  const s = store.state.getState();
  return { book: s.book, page: s.page, rings: Object.values(s.marks).map((m) => m.p) };
};
const TAUGHT = { book, page: 4, rings: [4] };
const bytesOf = (msg: BookMessage) => encodeBook(msg) ?? new Uint8Array();

/** The teacher's first moves right after the room says connected again. */
function teach(teacher: BookStore): void {
  vi.advanceTimersByTime(300);
  teacher.open(book, 3);
  teacher.goto(4);
  teacher.mark(RING);
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('book sync: the teacher reconnects and the first seconds are lost', () => {
  it.each([1, 3, 8])('lost for %i s: the student and the guardian end with the book', (s) => {
    const room = aBookClassroom([TEACHER, STUDENT, GUARDIAN]);
    const [teacher, student, guardian] = room.stores;
    if (!teacher || !student || !guardian) throw new Error('three joined');
    room.rejoin(teacher, s * 1000);
    teach(teacher);
    expect(shown(student).book).toBeNull();
    vi.advanceTimersByTime(11_000);
    expect(shown(student)).toEqual(TAUGHT);
    expect(shown(guardian)).toEqual(TAUGHT);
    const settled = room.memory.stats();
    vi.advanceTimersByTime(120_000);
    expect(room.memory.stats().packets).toBe(settled.packets);
    expect(settled.maxBytes).toBeLessThanOrEqual(BOOK_SYNC_MAX_BYTES);
    expect(settled.maxLiveBytes).toBeLessThanOrEqual(BOOK_MESSAGE_MAX_BYTES);
  });

  it('a repeat that brings nothing new leaves the very same state', () => {
    const room = aBookClassroom([TEACHER, STUDENT]);
    const [teacher, student] = room.stores;
    if (!teacher || !student) throw new Error('two joined');
    teacher.open(book, 3);
    teacher.mark({ ...RING, p: 3 });
    const before = student.state.getState();
    const fired = vi.fn();
    student.state.subscribe(fired);
    room.rejoin(teacher);
    vi.advanceTimersByTime(11_000);
    expect(fired).not.toHaveBeenCalled();
    expect(student.state.getState()).toBe(before);
  });

  it('a snapshot taken before the teacher opened and delivered late is put right', () => {
    const room = aBookClassroom([TEACHER, STUDENT]);
    const [teacher, student] = room.stores;
    if (!teacher || !student) throw new Error('two joined');
    room.rejoin(teacher);
    vi.advanceTimersByTime(300);
    const [stale] = bookSyncMessages(teacher.state.getState());
    teacher.open(book, 3);
    if (stale) student.receive(stale, TEACHER);
    expect(student.state.getState().book).toBeNull();
    vi.advanceTimersByTime(3000);
    expect(student.state.getState()).toMatchObject({ book, page: 3 });
  });

  it('a student who hears a live message for a book it lacks asks once', () => {
    const room = aBookClassroom([TEACHER, STUDENT, GUARDIAN]);
    const [teacher, student, guardian] = room.stores;
    if (!teacher || !student || !guardian) throw new Error('three joined');
    teacher.open(book, 3);
    [student, guardian].forEach((s) => s.receive({ t: 'close' }, TEACHER));
    const before = room.memory.sent().length;
    const live: BookMessage[] = [
      { t: 'goto', p: 3 },
      { t: 'goto', p: 3 },
    ];
    live.forEach((msg) =>
      room.memory.inject({ bytes: bytesOf(msg), topic: BOOK_TOPIC, from: TEACHER }),
    );
    const asks = room.memory
      .sent()
      .slice(before)
      .filter((p) => p.msg?.t === 'sync-request');
    expect(asks.map((p) => p.from)).toEqual([STUDENT.identity]);
    expect(student.state.getState()).toMatchObject({ book, page: 3 });
  });
});
