import { decodeBook, encodeBook } from '@ab/client-core/books';
import { aBookPagesAnswer, aRoomBook, aTypedText, LESSON_ID } from '@ab/client-core/books/testing';
import { lessonRoomName, type AgoraJoin, type JoinRole } from '@ab/schedule';
import {
  BOOK_TOPIC,
  bookPagesRequestSchema,
  type BookMessage,
  type LessonRoomBook,
} from '@ab/shared';
import { mockCall } from '@ab/testing/mock-call';
import { vi } from 'vitest';
import type { BookRoomOptions } from '@ab/web-kit/classroom/room/books/room/room-books.types';
import { ClassroomRoom } from '@ab/web-kit/classroom/room/components/ClassroomRoom';
import { fakeClient, tile, type FakeClient } from '@ab/web-kit/classroom/room/livekit/fake-client';
import type { MushafRoomOptions } from '@ab/web-kit/classroom/room/mushaf/room/room-mushaf.types';
import {
  fakeFiles,
  fakeFont,
} from '@ab/web-kit/classroom/room/mushaf/testing/mushaf-pages.fixture';
import { memoryStorage } from '@ab/web-kit/classroom/room/mushaf/testing/mushaf-room.fixture';
import { renderWithClient } from '@ab/web-kit/testing/query-render';

// Test data only: a room whose shared book is driven through the fake client's data channel,
// its pages and list answered by a fake API (never a real book's page).

export interface BookRoomInput {
  role: JoinRole;
  books?: Partial<BookRoomOptions>;
  mushaf?: Partial<MushafRoomOptions>;
  meet?: boolean;
  /** The teacher's books (one by default) and each book's page count. */
  list?: LessonRoomBook[];
  count?: number;
  /** The room is on Agora. */
  agora?: AgoraJoin;
}

/** The API of the room's books: the teacher's list, one signed page per read, a typed text. */
export function booksApi(list: LessonRoomBook[] = [aRoomBook()], count = 12) {
  const api = mockCall();
  api.answer('GET', `/lessons/${LESSON_ID}/books?typed=1`, { books: list });
  api.onWrite((req) => {
    const pages = bookPagesRequestSchema.safeParse(req.body);
    return pages.success ? aBookPagesAnswer({ page: pages.data.from, count }) : aTypedText();
  });
  return api;
}

/** The viewer in a connected room, its LiveKit identity `me-1`. */
export function openBookRoom({ role, books, mushaf, meet, list, count, agora }: BookRoomInput) {
  const client = fakeClient({ tiles: [tile({ key: 'me-1', isLocal: true, role })] });
  const api = booksApi(list, count);
  const upload = vi.fn(async () => ({ error: null }));
  const storage = memoryStorage();
  const options = { enabled: true, lessonId: LESSON_ID, call: api.call, upload, storage, ...books };
  const words = { enabled: true, files: fakeFiles(), font: fakeFont(), storage: memoryStorage() };
  const seat = { token: 'tok', room: lessonRoomName(LESSON_ID), role, meet };
  const join = { url: agora ? '' : 'wss://lk.test', ...seat, ...(agora && { agora }) };
  const view = renderWithClient(
    <ClassroomRoom
      join={join}
      make={() => client}
      mushaf={{ ...words, ...mushaf }}
      books={options}
    />,
  );
  return { client, view, api, upload };
}

/** What this viewer sent on the book topic, decoded. */
export const bookSent = (c: FakeClient): (BookMessage | null)[] =>
  c.sendData.mock.calls.filter(([, o]) => o.topic === BOOK_TOPIC).map(([b]) => decodeBook(b));

/** A book message from another participant. */
export function bookFrom(c: FakeClient, who: { identity: string; role: JoinRole | null }) {
  return (msg: BookMessage) =>
    c.receive({ bytes: encodeBook(msg) ?? new Uint8Array(), topic: BOOK_TOPIC, from: who });
}
