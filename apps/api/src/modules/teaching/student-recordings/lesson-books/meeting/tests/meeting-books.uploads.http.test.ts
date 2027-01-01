import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MeetingRoomBookList } from '@ab/shared';
import { ar } from '@/common/infra/i18n/server-text';
import {
  aMeeting,
  MEETING_ID,
  meetingApp,
} from '@/modules/teaching/student-recordings/lesson-books/meeting/meeting.fakes';
import {
  BOOK_ID,
  OWNER_TEACHER,
  type BookWho,
} from '@/modules/teaching/student-recordings/lesson-books/testing';

type App = Awaited<ReturnType<typeof meetingApp>>;
const url = `/meetings/${MEETING_ID}/books`;
const processing = { id: BOOK_ID, title: 'ملفي', status: 'processing', failure_reason: null };
const failed = { ...processing, status: 'failed', failure_reason: ar.bookApi.failure.locked };

// docs/82 §3 «Uploads in the sheet»: whose uploads on their way the meeting's list names.
describe('GET /meetings/:id/books: uploads still on their way', () => {
  let t: App;
  beforeAll(async () => {
    t = await meetingApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.resetAllMocks();
    t.books.library.mockResolvedValue([]);
    t.books.roomBooks.mockResolvedValue({ books: [] });
    t.books.ownPending.mockResolvedValue([]);
    t.books.libraryPending.mockResolvedValue([]);
  });
  const read = async (
    who: BookWho | 'limitedAdmin',
    input: { createdBy: string; teacherId?: string },
  ) => {
    t.meetings.byId.mockResolvedValue(aMeeting({ created_by: input.createdBy }));
    t.teachers.idByProfile.mockResolvedValue(input.teacherId ?? null);
    const res = await t.call({ method: 'GET', url, who });
    expect(res.statusCode).toBe(200);
    return res.json<MeetingRoomBookList>();
  };

  it('an admin without a teacher record: their own library uploads, failed ones by reason', async () => {
    t.books.libraryPending.mockResolvedValue([processing, failed]);
    const answer = await read('admin', { createdBy: 'te-1' });
    expect(answer.own_pending).toEqual([
      { id: BOOK_ID, title: 'ملفي', status: 'processing', failure: null },
      { id: BOOK_ID, title: 'ملفي', status: 'failed', failure: 'locked' },
    ]);
    expect(answer).toMatchObject({ can_upload: true, uploads_to_library: true });
    expect(t.books.ownPending).not.toHaveBeenCalled();
  });

  it('only what this very admin added, and failures of the last 30 minutes', async () => {
    t.books.libraryPending.mockImplementation(async (by) => (by === 'ad-2' ? [processing] : []));
    const before = Date.now();
    expect((await read('admin', { createdBy: 'ad-2' })).own_pending).toEqual([]);
    const [createdBy, since] = t.books.libraryPending.mock.calls[0] ?? [];
    expect(createdBy).toBe('ad-1');
    const ago = before - (since?.getTime() ?? 0);
    expect(Math.abs(ago - 30 * 60_000)).toBeLessThanOrEqual(1000);
  });

  it('an admin with a teacher record: as a teacher, in a meeting they created', async () => {
    t.books.ownPending.mockResolvedValue([processing]);
    const mine = await read('admin', { createdBy: 'ad-1', teacherId: OWNER_TEACHER });
    expect(mine.own_pending).toHaveLength(1);
    expect(mine).toMatchObject({ can_upload: true, uploads_to_library: false });
    const visiting = await read('admin', { createdBy: 'te-1', teacherId: OWNER_TEACHER });
    expect(visiting.own_pending).toEqual([]);
    expect(visiting).toMatchObject({ can_upload: false, uploads_to_library: false });
    expect(t.books.libraryPending).not.toHaveBeenCalled();
  });

  it('a teacher: their own books, never the library’s', async () => {
    t.books.ownPending.mockResolvedValue([processing]);
    const answer = await read('uploader', { createdBy: 'up-1', teacherId: OWNER_TEACHER });
    expect(answer.own_pending).toHaveLength(1);
    expect(answer.uploads_to_library).toBe(false);
    expect(t.books.libraryPending).not.toHaveBeenCalled();
  });

  it('an admin whose role leaves out books.manage: no upload offered, and no library row', async () => {
    t.books.libraryPending.mockResolvedValue([processing]);
    for (const createdBy of ['la-1', 'te-1']) {
      const answer = await read('limitedAdmin', { createdBy });
      expect(answer).toEqual({ books: [], can_upload: false, uploads_to_library: false });
    }
    expect(t.books.libraryPending).not.toHaveBeenCalled();
  });

  it('such an admin with a teacher record still adds their own PDF to a meeting they created', async () => {
    const mine = { createdBy: 'la-1', teacherId: OWNER_TEACHER };
    const answer = await read('limitedAdmin', mine);
    expect(answer).toMatchObject({ can_upload: true, uploads_to_library: false, own_pending: [] });
  });

  it('an assistant who created the meeting gets none, and no upload', async () => {
    const answer = await read('assistant', { createdBy: 'as-1' });
    expect(answer).toEqual({ books: [], can_upload: false, uploads_to_library: false });
    expect(t.books.libraryPending).not.toHaveBeenCalled();
  });
});
