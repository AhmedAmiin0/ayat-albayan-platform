import { meetingRoomName } from '@ab/schedule';
import { expect, it } from 'vitest';
import { tokenFor } from '@/modules/teaching/student-recordings/lesson-books/meeting/meeting.fakes';
import {
  LESSON_ID,
  roomApp,
} from '@/modules/teaching/student-recordings/lesson-books/room/room.fakes';
import { BOOK_ID } from '@/modules/teaching/student-recordings/lesson-books/testing';

it('a meeting’s token on the lesson routes is refused, the same id included', async () => {
  const t = await roomApp();
  const base = `/lessons/${LESSON_ID}/books/${BOOK_ID}`;
  const room_token = tokenFor(meetingRoomName(LESSON_ID));
  const pages = { room_token, from: 1, to: 1 };
  const asked = [
    await t.call({ method: 'POST', url: `${base}/pages`, body: pages }),
    await t.call({ method: 'POST', url: `${base}/text`, body: { room_token } }),
  ];
  expect(asked.map((r) => [r.statusCode, r.json().code])).toEqual([
    [403, 'book_pages_refused'],
    [403, 'book_pages_refused'],
  ]);
  expect(t.books.byId).not.toHaveBeenCalled();
  await t.app.close();
});
