import { lessonRoomName } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import { mintToken } from '@/modules/teaching/classroom/livekit/livekit-token';
import {
  CFG,
  CLOUD_CFG,
  LESSON_ID,
  OTHER_LESSON,
  roomApp,
} from '@/modules/teaching/student-recordings/lesson-books/room/room.fakes';
import { BOOK_ID } from '@/modules/teaching/student-recordings/lesson-books/testing';

const url = `/lessons/${LESSON_ID}/books/${BOOK_ID}/pages`;
const cloudToken = (lessonId: string) => {
  const who = { room: lessonRoomName(lessonId), role: 'guest', name: 'x', identity: 'guest-1' };
  return mintToken(CLOUD_CFG, { ...who, role: 'guest' }, new Date());
};

/** The status of asking for a page with this room token. */
async function statusOf(cloud: typeof CFG | null, room_token: string): Promise<number> {
  const t = await roomApp(CFG, cloud);
  const res = await t.call({ method: 'POST', url, body: { room_token, from: 1, to: 1 } });
  await t.app.close();
  return res.statusCode;
}

describe('book pages for a lesson held on LiveKit Cloud', () => {
  it('a token LiveKit Cloud’s key signed opens this lesson’s pages, and no other lesson’s', async () => {
    expect(await statusOf(CLOUD_CFG, cloudToken(LESSON_ID))).toBe(200);
    expect(await statusOf(CLOUD_CFG, cloudToken(OTHER_LESSON))).toBe(403);
  });

  it('it opens nothing when LiveKit Cloud is not set up', async () => {
    expect(await statusOf(null, cloudToken(LESSON_ID))).toBe(403);
  });
});
