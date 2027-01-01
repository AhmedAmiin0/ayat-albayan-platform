import { meetingRoomName } from '@ab/schedule';
import { afterEach, describe, expect, it } from 'vitest';
import {
  CFG,
  CLOUD_CFG,
  MEETING_ID,
  meetingApp,
  meetingToken,
  OTHER_MEETING,
  tokenFor,
} from '@/modules/teaching/student-recordings/lesson-books/meeting/meeting.fakes';
import { BOOK_ID, typedRow } from '@/modules/teaching/student-recordings/lesson-books/testing';

type App = Awaited<ReturnType<typeof meetingApp>>;
const base = `/meetings/${MEETING_ID}/books/${BOOK_ID}`;
const cloudToken = (id = MEETING_ID) => tokenFor(meetingRoomName(id), CLOUD_CFG);
const REFUSED = [403, 'book_pages_refused'];

describe('a meeting on LiveKit Cloud: its token is signed with the Cloud secret', () => {
  let t: App;
  afterEach(() => t.app.close());
  const pages = async (room_token: string) => {
    const body = { room_token, from: 1, to: 1 };
    const res = await t.call({ method: 'POST', url: `${base}/pages`, body });
    return [res.statusCode, res.json().code];
  };

  it('opens a page and a typed book once the Cloud keys are set', async () => {
    t = await meetingApp(CFG, CLOUD_CFG);
    expect(await pages(cloudToken())).toEqual([200, undefined]);
    t.books.byId.mockResolvedValue(typedRow({ enabled: true }));
    const body = { room_token: cloudToken() };
    const text = await t.call({ method: 'POST', url: `${base}/text`, body });
    expect(text.statusCode).toBe(200);
  });

  it('without the Cloud keys the same token is refused before anything is read', async () => {
    t = await meetingApp(CFG, null);
    expect(await pages(cloudToken())).toEqual(REFUSED);
    expect(t.meetings.byId).not.toHaveBeenCalled();
  });

  it('a token of our own server still opens the page beside the Cloud keys', async () => {
    t = await meetingApp(CFG, CLOUD_CFG);
    expect(await pages(meetingToken())).toEqual([200, undefined]);
  });

  it('another meeting’s Cloud token is refused', async () => {
    t = await meetingApp(CFG, CLOUD_CFG);
    expect(await pages(cloudToken(OTHER_MEETING))).toEqual(REFUSED);
  });
});
