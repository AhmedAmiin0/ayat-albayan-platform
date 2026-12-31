import { lessonRoomName, meetingRoomName } from '@ab/schedule';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  aMeeting,
  MEETING_ID,
  meetingApp,
  meetingToken,
  OTHER_MEETING,
  tokenFor,
} from '@/modules/teaching/student-recordings/lesson-books/meeting/meeting.fakes';
import {
  aBook,
  BOOK_ID,
  LESSON_TEACHER,
  OWNER_TEACHER,
  typedRow,
  VERSION,
} from '@/modules/teaching/student-recordings/lesson-books/testing';

type App = Awaited<ReturnType<typeof meetingApp>>;
const base = `/meetings/${MEETING_ID}/books/${BOOK_ID}`;
const HOUR = 3_600_000;
const inHours = (h: number) => new Date(Date.now() + h * HOUR).toISOString();
const FORGED = {
  url: 'wss://lk.test',
  apiKey: 'APIkey',
  apiSecret: 'the-secret-of-another-server',
};

const ROOMS_REFUSED: [string, string][] = [
  ['another meeting’s token', meetingToken(OTHER_MEETING)],
  ['a lesson’s token, the same id', tokenFor(lessonRoomName(MEETING_ID))],
  ['a badly signed token', tokenFor(meetingRoomName(MEETING_ID), FORGED)],
  ['something that is no token', 'x'],
];
const MEETINGS_REFUSED: [string, Parameters<typeof aMeeting>[0]][] = [
  ['ended', { ends_at: inHours(-1) }],
  ['cancelled', { cancelled_at: inHours(-1) }],
  ['revoked', { revoked: true }],
  ['before its window', { starts_at: inHours(5), planned_end_at: inHours(6) }],
  ['after its window', { starts_at: inHours(-30), planned_end_at: inHours(-29) }],
];

describe('a meeting’s book pages and text: this room’s token, while it can be joined', () => {
  let t: App;
  beforeAll(async () => {
    t = await meetingApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    t.meetings.byId.mockResolvedValue(aMeeting());
    t.books.byId.mockResolvedValue(aBook().ready(4).build());
  });
  const pages = (room_token = meetingToken()) =>
    t.call({ method: 'POST', url: `${base}/pages`, body: { room_token, from: 1, to: 2 } });
  const text = (room_token = meetingToken()) =>
    t.call({ method: 'POST', url: `${base}/text`, body: { room_token } });
  const expectRefused = async (token?: string) => {
    for (const res of [await pages(token), await text(token)])
      expect([res.statusCode, res.json().code]).toEqual([403, 'book_pages_refused']);
    expect(t.storage.signedDownloads).not.toHaveBeenCalled();
    expect(t.texts.text).not.toHaveBeenCalled();
  };

  it('a guest with no login reads a switched-on book, given to some teachers or to all', async () => {
    const res = await pages();
    expect([res.statusCode, res.json().version, res.json().pages.length]).toEqual([
      200,
      VERSION,
      2,
    ]);
    t.books.byId.mockResolvedValue(typedRow({ enabled: true }));
    expect((await text()).statusCode).toBe(200);
  });

  it.each(ROOMS_REFUSED)('%s is refused before anything is read', async (_name, token) => {
    await expectRefused(token);
    expect(t.books.byId).not.toHaveBeenCalled();
  });

  it.each(MEETINGS_REFUSED)('a meeting %s is refused', async (_name, over) => {
    t.meetings.byId.mockResolvedValue(aMeeting(over));
    await expectRefused();
  });

  it('a scheduled meeting inside its window reads', async () => {
    const times = { starts_at: inHours(-0.5), planned_end_at: inHours(0.5) };
    t.meetings.byId.mockResolvedValue(aMeeting(times));
    expect((await pages()).statusCode).toBe(200);
  });

  it('a meeting or a book that is not there is refused with the same answer', async () => {
    t.meetings.byId.mockResolvedValue(null);
    await expectRefused();
    t.meetings.byId.mockResolvedValue(aMeeting());
    t.books.byId.mockResolvedValue(null);
    await expectRefused();
  });

  it('a book switched off, or not ready yet, is refused', async () => {
    for (const row of [aBook().ready(4).disabled().build(), aBook().build()]) {
      t.books.byId.mockResolvedValue(row);
      await expectRefused();
    }
    t.books.byId.mockResolvedValue(typedRow({ enabled: false }));
    await expectRefused();
  });

  it('a teacher’s own book is served only in a meeting that teacher created', async () => {
    t.books.byId.mockResolvedValue(aBook().ready(4).ownedBy(LESSON_TEACHER).build());
    expect((await pages()).statusCode).toBe(200);
    t.storage.signedDownloads.mockClear();
    t.books.byId.mockResolvedValue(aBook().ready(4).ownedBy(OWNER_TEACHER).build());
    await expectRefused();
    t.books.byId.mockResolvedValue(aBook().ready(4).ownedBy(LESSON_TEACHER).build());
    t.meetings.byId.mockResolvedValue(aMeeting({ created_by: null }));
    await expectRefused();
  });

  it('a PDF has no text and a typed book no pages', async () => {
    expect((await text()).statusCode).toBe(403);
    t.books.byId.mockResolvedValue(typedRow({ enabled: true }));
    expect((await pages()).statusCode).toBe(403);
  });
});

describe('a server without a classroom', () => {
  it('503 classroom_not_configured', async () => {
    const t = await meetingApp(null);
    const body = { room_token: meetingToken(), from: 1, to: 1 };
    const res = await t.call({ method: 'POST', url: `${base}/pages`, body });
    expect([res.statusCode, res.json().code]).toEqual([503, 'classroom_not_configured']);
    await t.app.close();
  });
});
