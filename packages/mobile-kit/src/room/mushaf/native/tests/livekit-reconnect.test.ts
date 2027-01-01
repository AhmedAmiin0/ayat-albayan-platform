import { connectBook, createBookStore, createMemoryBookRoom } from '@ab/client-core/books';
import { BOOK_ID, VERSION } from '@ab/client-core/books/testing';
import {
  connectMushaf,
  createMemoryMushafRoom,
  createMushafStore,
  type MushafPresence,
  type MushafTransport,
} from '@ab/client-core/mushaf';
import type { RoomData } from '../../../model/room-data.types';
import { nativeBookPort } from '../../../books/native';
import { nativeMushafPort } from '../livekit-mushaf.native.adapter';

const TEACHER = { identity: 'teacher-1', role: 'teacher' as const };
const VIEWERS = [
  { identity: 'student-1', role: 'guest' as const },
  { identity: 'guardian-1', role: 'guardian' as const },
];
const book = { id: BOOK_ID, version: VERSION };

/** The phone room's data channel over one member of the memory room. */
const roomDataOf = (t: MushafTransport): RoomData => ({
  sendData: (bytes, options) => t.send(bytes, options.to),
  onData: (listener) => t.listen(listener),
  participants: () => {
    const seen: MushafPresence[] = [];
    t.presence((event) => void seen.push(event))();
    return seen.map((event) => event.who);
  },
  onPeers: (listener) =>
    t.presence((event) => {
      if (event.t !== 'here') listener({ t: event.t, who: event.who });
    }),
});

beforeEach(() => void jest.useFakeTimers());
afterEach(() => void jest.useRealTimers());

describe.each([1, 3, 8])('a phone teacher whose first %i s are lost', (s) => {
  test('the shared mushaf page reaches the student and the guardian', () => {
    const room = createMemoryMushafRoom();
    const viewers = VIEWERS.map((who) => {
      const store = createMushafStore(who);
      connectMushaf(store, room.join(who));
      return store;
    });
    const teacher = createMushafStore(TEACHER);
    const over = (t: MushafTransport) => nativeMushafPort(roomDataOf(t));
    connectMushaf(teacher, room.join(TEACHER, { lostForMs: s * 1000, over }));
    jest.advanceTimersByTime(300);
    teacher.open(5);
    teacher.mark('2:5:1', 'mistake');
    jest.advanceTimersByTime(11_000);
    viewers.forEach((m) =>
      expect(m.state.getState()).toMatchObject({
        open: true,
        page: 5,
        marks: { '2:5:1': 'mistake' },
      }),
    );
  });

  test('the shared book page reaches the student and the guardian', () => {
    const room = createMemoryBookRoom();
    const viewers = VIEWERS.map((who) => {
      const store = createBookStore(who);
      connectBook(store, room.join(who));
      return store;
    });
    const teacher = createBookStore(TEACHER);
    const over = (t: MushafTransport) => nativeBookPort(roomDataOf(t));
    connectBook(teacher, room.join(TEACHER, { lostForMs: s * 1000, over }));
    jest.advanceTimersByTime(300);
    teacher.open(book, 4);
    teacher.mark({ p: 4, x: 0.5, y: 0.5, k: 'note' });
    jest.advanceTimersByTime(11_000);
    viewers.forEach((b) => {
      expect(b.state.getState()).toMatchObject({ book, page: 4 });
      expect(Object.keys(b.state.getState().marks)).toHaveLength(1);
    });
  });
});
