import { lessonRoomName } from '@ab/schedule';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AGORA, seat } from '@/modules/teaching/classroom/agora/agora.fakes';
import { signPass } from '@/modules/teaching/classroom/agora/token';
import {
  CFG,
  LESSON_ID,
  LINK_ID,
  OTHER_LESSON,
  roomApp,
} from '@/modules/teaching/student-recordings/lesson-books/room/room.fakes';
import { BOOK_ID } from '@/modules/teaching/student-recordings/lesson-books/testing';

type App = Awaited<ReturnType<typeof roomApp>>;
const url = `/lessons/${LESSON_ID}/books/${BOOK_ID}/pages`;
const ROOM = lessonRoomName(LESSON_ID);
const HOUR_MS = 3_600_000;
const inRoom = seat({ room: ROOM });
const passFor = (room = ROOM, now = new Date()) => signPass(AGORA, { room, uid: inRoom.uid }, now);

// docs/81 §2: on Agora the page holds a pass of ours where it holds LiveKit's token elsewhere.
describe('pages for a lesson on Agora: the pass is the credential', () => {
  let t: App;
  beforeAll(async () => {
    t = await roomApp(CFG, null, AGORA);
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    t.seats.byUid.mockResolvedValue(inRoom);
  });

  const ask = async (pass: string) => {
    const body = { room_token: pass, from: 1, to: 1 };
    const res = await t.call({ method: 'POST', url, body });
    return [res.statusCode, res.json().code];
  };
  const refused = [403, 'book_pages_refused'];

  it('opens a page, after the same checks on the person the seat names', async () => {
    expect((await ask(passFor()))[0]).toBe(200);
    expect(t.seats.byUid).toHaveBeenCalledWith(inRoom.uid);
    expect(t.moderation.participant).toHaveBeenCalledWith(LESSON_ID, inRoom.identity);
    expect(t.moderation.isBlocked).toHaveBeenCalledWith(LESSON_ID, { joinLinkId: LINK_ID });
  });

  it('someone removed from the lesson is refused', async () => {
    t.moderation.isBlocked.mockResolvedValueOnce(true);
    expect(await ask(passFor())).toEqual(refused);
  });

  it('a removed seat is refused, whoever its person is', async () => {
    t.seats.byUid.mockResolvedValue({ ...inRoom, removed_at: new Date().toISOString() });
    expect(await ask(passFor())).toEqual(refused);
    expect(t.moderation.participant).not.toHaveBeenCalled();
  });

  it("another lesson's pass is refused, and so is one whose seat is elsewhere", async () => {
    expect(await ask(passFor(lessonRoomName(OTHER_LESSON)))).toEqual(refused);
    t.seats.byUid.mockResolvedValue({ ...inRoom, room: lessonRoomName(OTHER_LESSON) });
    expect(await ask(passFor())).toEqual(refused);
    t.seats.byUid.mockResolvedValue(null);
    expect(await ask(passFor())).toEqual(refused);
  });

  it('a pass that ended or was changed is refused, without a query for its seat', async () => {
    expect(await ask(passFor(ROOM, new Date(Date.now() - 7 * HOUR_MS)))).toEqual(refused);
    expect(await ask(`${passFor().slice(0, -2)}xx`)).toEqual(refused);
    expect(t.seats.byUid).not.toHaveBeenCalled();
  });
});

describe('without the AGORA_* keys', () => {
  it('a pass opens nothing', async () => {
    const t = await roomApp();
    const body = { room_token: passFor(), from: 1, to: 1 };
    const res = await t.call({ method: 'POST', url, body });
    expect([res.statusCode, res.json().code]).toEqual([403, 'book_pages_refused']);
    expect(t.seats.byUid).not.toHaveBeenCalled();
    await t.app.close();
  });
});
