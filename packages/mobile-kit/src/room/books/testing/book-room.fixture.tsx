// Test data only: the phone room joined and live with the books switch on, its book list and
// pages answered by a fake API, the shared book driven through the fake data channel.
import { decodeBook, encodeBook } from '@ab/client-core/books';
import { aBookPagesAnswer, aRoomBook, aTypedText } from '@ab/client-core/books/testing';
import type { JoinRole } from '@ab/schedule';
import { BOOK_TOPIC, bookPagesRequestSchema, type BookMessage } from '@ab/shared';
import { mockCall } from '@ab/testing/mock-call';
import { act } from '@testing-library/react-native';
import type { BookRoomOptions } from '../room';
import { liveRoom } from '../../mushaf/testing/share-room.fixture';
import { LESSON, type FakePlatform } from '../../state/room-test-kit';

const TEACHER = { identity: 'teacher-9', role: 'teacher' as const };

/** The typed book of the list: Tuhfat al-Atfal, one page of two verses (docs/74 Phase 2). */
export const TYPED_ID = 'b2000000-0000-4000-8000-000000000002';
export const TYPED_TITLE = 'تحفة الأطفال';
const typedRow = aRoomBook({ id: TYPED_ID, title: TYPED_TITLE, kind: 'text', page_count: 1 });

/** The lesson's books as the server answers them. */
export function booksApi() {
  const api = mockCall();
  api.answer('GET', `/lessons/${LESSON.id}/books`, { books: [aRoomBook(), typedRow] });
  api.answer('POST', `/lessons/${LESSON.id}/books/${TYPED_ID}/text`, aTypedText());
  api.onWrite((req) => {
    const { from } = bookPagesRequestSchema.parse(req.body);
    return aBookPagesAnswer({ page: from, count: 12 });
  });
  return api;
}

/** The phone room of `role`, connected, with the books switch on (or off). */
export const bookRoom = (
  role: JoinRole,
  enabled = true,
  more: Omit<BookRoomOptions, 'enabled'> = {},
): Promise<FakePlatform> =>
  liveRoom({ role, enabled: false, books: { enabled, call: booksApi().call, ...more } });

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
