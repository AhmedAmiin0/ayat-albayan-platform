import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  aLibraryRow,
  aMeeting,
  MEETING_ID,
  meetingApp,
} from '@/modules/teaching/student-recordings/lesson-books/meeting/meeting.fakes';

type App = Awaited<ReturnType<typeof meetingApp>>;
const url = `/meetings/${MEETING_ID}/books`;
const ALL = aLibraryRow(1, 'all_teachers');
const HELPERS = [
  ['assistant', 'as-1'],
  ['sales', 'sa-1'],
] as const;

describe('GET /meetings/:id/books: who leads, and who does not', () => {
  let t: App;
  beforeAll(async () => {
    t = await meetingApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    t.meetings.byId.mockResolvedValue(aMeeting());
    t.books.library.mockResolvedValue([aLibraryRow(2, 'chosen'), ALL]);
  });

  it.each(HELPERS)(
    '%s who created the meeting: the books open to all teachers',
    async (who, id) => {
      t.meetings.byId.mockResolvedValue(aMeeting({ created_by: id }));
      const res = await t.call({ method: 'GET', url, who });
      expect(res.statusCode).toBe(200);
      const { audience: _audience, ...row } = ALL;
      expect(res.json()).toEqual({ books: [row], can_upload: false, uploads_to_library: false });
    },
  );

  it.each(HELPERS)('%s who did not create it is 403; no book is read', async (who) => {
    const res = await t.call({ method: 'GET', url, who });
    expect([res.statusCode, res.json().code]).toEqual([403, 'not_meeting_leader']);
    expect(t.books.library).not.toHaveBeenCalled();
  });

  it('a guardian is 403 and no login is 401', async () => {
    expect((await t.call({ method: 'GET', url, who: 'guardian' })).statusCode).toBe(403);
    expect((await t.call({ method: 'GET', url })).statusCode).toBe(401);
    expect(t.meetings.byId).not.toHaveBeenCalled();
  });

  it('an unknown meeting is 404', async () => {
    t.meetings.byId.mockResolvedValue(null);
    const res = await t.call({ method: 'GET', url, who: 'teacher' });
    expect([res.statusCode, res.json().code]).toEqual([404, 'meeting_not_found']);
  });

  it('typed books only for a client that asks for them', async () => {
    await t.call({ method: 'GET', url, who: 'admin' });
    expect(t.books.library).toHaveBeenLastCalledWith(['pdf']);
    await t.call({ method: 'GET', url: `${url}?typed=1`, who: 'admin' });
    expect(t.books.library).toHaveBeenLastCalledWith(['pdf', 'text']);
  });

  it('the creator’s own uploads on their way are named with their reason', async () => {
    t.books.ownPending.mockResolvedValue([
      { id: ALL.id, title: 'ورقة', status: 'processing', failure_reason: null },
    ]);
    const res = await t.call({ method: 'GET', url, who: 'teacher' });
    expect(res.json().own_pending).toEqual([
      { id: ALL.id, title: 'ورقة', status: 'processing', failure: null },
    ]);
  });
});
