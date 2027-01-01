import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  aLibraryRow,
  aMeeting,
  aRow,
  MEETING_ID,
  meetingApp,
} from '@/modules/teaching/student-recordings/lesson-books/meeting/meeting.fakes';
import {
  LESSON_TEACHER,
  OWNER_TEACHER,
  type BookWho,
} from '@/modules/teaching/student-recordings/lesson-books/testing';

type App = Awaited<ReturnType<typeof meetingApp>>;
const url = `/meetings/${MEETING_ID}/books`;
const ALL = aLibraryRow(1, 'all_teachers');
const GIVEN = aLibraryRow(2, 'chosen');
const NOT_GIVEN = aLibraryRow(3, 'chosen');
const OWN = aRow(4);

interface Answer {
  books: { id: string }[];
  own_pending?: unknown[];
  can_upload: boolean;
}

// docs/82 §3: whoever leads the meeting reads the list, by the role check of the meeting's join.
describe('GET /meetings/:id/books', () => {
  let t: App;
  beforeAll(async () => {
    t = await meetingApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    t.books.library.mockResolvedValue([NOT_GIVEN, GIVEN, ALL]);
    t.books.roomBooks.mockResolvedValue({ books: [OWN, aRow(2), aRow(1)] });
  });
  const createdBy = (id: string) => t.meetings.byId.mockResolvedValue(aMeeting({ created_by: id }));
  const read = async (who: BookWho): Promise<Answer> => {
    const res = await t.call({ method: 'GET', url, who });
    expect(res.statusCode).toBe(200);
    return res.json<Answer>();
  };
  const ids = (answer: Answer) => answer.books.map((b) => b.id);

  it('a teacher who created it: the books open to all, those given to them, and their own', async () => {
    createdBy('up-1');
    const answer = await read('uploader');
    expect(ids(answer)).toEqual([OWN.id, GIVEN.id, ALL.id]);
    expect(answer.can_upload).toBe(true);
    expect(t.books.roomBooks).toHaveBeenCalledWith(OWNER_TEACHER, ['pdf']);
  });

  it('the newest comes first, whether it is their own or the academy’s', async () => {
    createdBy('up-1');
    const newest = aLibraryRow(9, 'all_teachers');
    t.books.library.mockResolvedValue([ALL, newest]);
    t.books.roomBooks.mockResolvedValue({ books: [newest, OWN, aRow(1)] });
    expect(ids(await read('uploader'))).toEqual([newest.id, OWN.id, ALL.id]);
  });

  it('a teacher in a meeting somebody else created: not their own, and no upload', async () => {
    createdBy('ad-1');
    const answer = await read('teacher');
    expect(ids(answer)).toEqual([GIVEN.id, ALL.id]);
    expect([answer.can_upload, answer.own_pending]).toEqual([false, []]);
    expect(t.books.ownPending).not.toHaveBeenCalled();
    expect(t.books.roomBooks).toHaveBeenCalledWith(LESSON_TEACHER, ['pdf']);
  });

  it('an admin: every library book, never a teacher’s own; whoever created the meeting', async () => {
    createdBy('te-1');
    const answer = await read('admin');
    expect(ids(answer)).toEqual([NOT_GIVEN.id, GIVEN.id, ALL.id]);
    expect(answer.can_upload).toBe(true);
    expect(t.books.roomBooks).not.toHaveBeenCalled();
  });

  it('an admin with a teacher record has their own books as a teacher has', async () => {
    t.teachers.idByProfile.mockResolvedValue(OWNER_TEACHER);
    createdBy('ad-1');
    const own = await read('admin');
    expect(ids(own)).toEqual([OWN.id, NOT_GIVEN.id, GIVEN.id, ALL.id]);
    expect(own.can_upload).toBe(true);
    createdBy('te-1');
    const visiting = await read('admin');
    expect(ids(visiting)).toEqual([NOT_GIVEN.id, GIVEN.id, ALL.id]);
    expect(visiting.can_upload).toBe(false);
    t.teachers.idByProfile.mockReset();
    t.teachers.idByProfile.mockResolvedValue(null);
  });
});
