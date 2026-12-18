// Test data only: the phone room joined and live with the books switch on, its book list and
// pages answered by a fake API, the shared book driven through the fake data channel.
import { decodeBook, encodeBook } from '@ab/client-core/books';
import { aBookPagesAnswer, aRoomBook } from '@ab/client-core/books/testing';
import type { JoinRole } from '@ab/schedule';
import { BOOK_TOPIC, bookPagesRequestSchema, type BookMessage } from '@ab/shared';
import { mockCall } from '@ab/testing/mock-call';
import { act } from '@testing-library/react-native';
import { liveRoom } from '../../mushaf/testing/share-room.fixture';
import { LESSON, type FakePlatform } from '../../state/room-test-kit';

const TEACHER = { identity: 'teacher-9', role: 'teacher' as const };

function booksApi() {
  const api = mockCall();
  api.answer('GET', `/lessons/${LESSON.id}/books`, { books: [aRoomBook()] });
  api.onWrite((req) => {
    const { from } = bookPagesRequestSchema.parse(req.body);
    return aBookPagesAnswer({ page: from, count: 12 });
  });
  return api;
}

/** The phone room of `role`, connected, with the books switch on (or off). */
export const bookRoom = (role: JoinRole, enabled = true): Promise<FakePlatform> =>
  liveRoom({ role, enabled: false, books: { enabled, call: booksApi().call } });

/** What this viewer sent on the book topic, decoded. */
export const bookSent = (p: FakePlatform): (BookMessage | null)[] =>
  p.client.sendData.mock.calls
    .filter(([, o]: [Uint8Array, { topic: string }]) => o.topic === BOOK_TOPIC)
    .map(([b]: [Uint8Array]) => decodeBook(b));

/** A book message arrives from the teacher. */
export async function bookFromTeacher(p: FakePlatform, msg: BookMessage): Promise<void> {
  const bytes = encodeBook(msg) ?? new Uint8Array();
  await act(async () => p.client.deliver({ bytes, topic: BOOK_TOPIC, from: TEACHER }));
}
