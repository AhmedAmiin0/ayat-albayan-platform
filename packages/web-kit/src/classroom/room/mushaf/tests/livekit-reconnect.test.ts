import {
  connectBook,
  createBookStore,
  createMemoryBookRoom,
  type BookStore,
} from '@ab/client-core/books';
import {
  connectMushaf,
  createMemoryMushafRoom,
  createMushafStore,
  type MushafPresence,
  type MushafStore,
  type MushafTransport,
} from '@ab/client-core/mushaf';
import { BOOK_ID, VERSION } from '@ab/client-core/books/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { livekitBookPort } from '@ab/web-kit/classroom/room/books/livekit-book.adapter';
import { livekitMushafPort } from '@ab/web-kit/classroom/room/mushaf/livekit-mushaf.adapter';
import type { DataRoom } from '@ab/web-kit/classroom/room/mushaf/room/room-mushaf.types';

const TEACHER = { identity: 'teacher-1', role: 'teacher' as const };
const STUDENT = { identity: 'student-1', role: 'guest' as const };
const GUARDIAN = { identity: 'guardian-1', role: 'guardian' as const };
const book = { id: BOOK_ID, version: VERSION };

/** The web room's data channel over one member of the memory room. */
const dataRoomOf = (t: MushafTransport): DataRoom => ({
  sendData: (bytes, opts) => t.send(bytes, opts.to),
  onData: (listener) => t.listen(listener),
  participants: () => {
    const seen: MushafPresence[] = [];
    t.presence((event) => void seen.push(event))();
    return seen.map((event) => event.who);
  },
  onPresence: (listener) =>
    t.presence((event) => {
      if (event.t !== 'here') listener({ t: event.t, who: event.who });
    }),
});

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('a web teacher reconnects and the first seconds are lost', () => {
  it.each([1, 3, 8])('lost for %i s: the shared mushaf page reaches everyone', (s) => {
    const room = createMemoryMushafRoom();
    const [student, guardian] = [STUDENT, GUARDIAN].map((who) => {
      const store = createMushafStore(who);
      connectMushaf(store, room.join(who));
      return store;
    });
    const teacher = createMushafStore(TEACHER);
    const over = (t: MushafTransport) => livekitMushafPort(dataRoomOf(t));
    connectMushaf(teacher, room.join(TEACHER, { lostForMs: s * 1000, over }));
    vi.advanceTimersByTime(300);
    teacher.open(5);
    teacher.mark('2:5:1', 'mistake');
    vi.advanceTimersByTime(11_000);
    const page = (m: MushafStore | undefined) => m?.state.getState();
    [student, guardian].forEach((m) =>
      expect(page(m)).toMatchObject({ open: true, page: 5, marks: { '2:5:1': 'mistake' } }),
    );
  });

  it.each([1, 3, 8])('lost for %i s: the shared book page reaches everyone', (s) => {
    const room = createMemoryBookRoom();
    const [student, guardian] = [STUDENT, GUARDIAN].map((who) => {
      const store = createBookStore(who);
      connectBook(store, room.join(who));
      return store;
    });
    const teacher = createBookStore(TEACHER);
    const over = (t: MushafTransport) => livekitBookPort(dataRoomOf(t));
    connectBook(teacher, room.join(TEACHER, { lostForMs: s * 1000, over }));
    vi.advanceTimersByTime(300);
    teacher.open(book, 4);
    teacher.mark({ p: 4, x: 0.5, y: 0.5, k: 'note' });
    vi.advanceTimersByTime(11_000);
    const rings = (b: BookStore | undefined) => Object.keys(b?.state.getState().marks ?? {});
    [student, guardian].forEach((b) => {
      expect(b?.state.getState()).toMatchObject({ book, page: 4 });
      expect(rings(b)).toHaveLength(1);
    });
  });
});
