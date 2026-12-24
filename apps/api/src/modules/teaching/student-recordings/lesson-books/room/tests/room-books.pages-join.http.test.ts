import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CFG,
  CLOUD_CFG,
  cloudRoomToken,
  LESSON_ID,
  LINK_ID,
  roomApp,
  roomToken,
} from '@/modules/teaching/student-recordings/lesson-books/room/room.fakes';
import { BOOK_ID } from '@/modules/teaching/student-recordings/lesson-books/testing';

type App = Awaited<ReturnType<typeof roomApp>>;
const url = `/lessons/${LESSON_ID}/books/${BOOK_ID}/pages`;
const minutesAgo = (n: number) => new Date(Date.now() - n * 60_000);
const ask = (token: string) => ({ room_token: token, from: 1, to: 1 });

describe('pages for a family that joined long ago: the room and the participant decide', () => {
  let t: App;
  beforeAll(async () => {
    t = await roomApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => vi.clearAllMocks());

  it('a student 20 minutes past its 15-minute join token still reads, while admitted', async () => {
    const token = roomToken(LESSON_ID, 'guest', minutesAgo(20));
    const res = await t.call({ method: 'POST', url, body: ask(token) });
    expect(res.statusCode).toBe(200);
    expect(t.moderation.participant).toHaveBeenCalledWith(LESSON_ID, 'guest-1');
    expect(t.moderation.isBlocked).toHaveBeenCalledWith(LESSON_ID, { joinLinkId: LINK_ID });
  });

  it('the guardian too', async () => {
    const token = roomToken(LESSON_ID, 'guardian', minutesAgo(25));
    expect((await t.call({ method: 'POST', url, body: ask(token) })).statusCode).toBe(200);
  });

  it('a participant removed from the room is 403, even with a fresh token', async () => {
    t.moderation.isBlocked.mockResolvedValueOnce(true);
    const res = await t.call({ method: 'POST', url, body: ask(roomToken()) });
    expect([res.statusCode, res.json().code]).toEqual([403, 'book_pages_refused']);
    expect(t.storage.signedDownloads).not.toHaveBeenCalled();
  });

  it('an identity this room never admitted is 403', async () => {
    t.moderation.participant.mockResolvedValueOnce(null);
    expect((await t.call({ method: 'POST', url, body: ask(roomToken()) })).statusCode).toBe(403);
    expect(t.moderation.isBlocked).not.toHaveBeenCalled();
  });
});

describe('pages for a lesson on LiveKit Cloud: its token is signed with the Cloud secret', () => {
  it('opens the page once the Cloud keys are set', async () => {
    const t = await roomApp(CFG, CLOUD_CFG);
    const res = await t.call({ method: 'POST', url, body: ask(cloudRoomToken()) });
    expect(res.statusCode).toBe(200);
    await t.app.close();
  });

  it('without the Cloud keys the same token is refused', async () => {
    const t = await roomApp(CFG, null);
    const res = await t.call({ method: 'POST', url, body: ask(cloudRoomToken()) });
    expect([res.statusCode, res.json().code]).toEqual([403, 'book_pages_refused']);
    await t.app.close();
  });
});
