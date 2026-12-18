import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BOOK,
  bookPagesApp,
  LESSON_ID,
  markedRow,
  STUDENT,
  VERSION,
} from '@/modules/teaching/student-recordings/lesson-books/later/book-pages.fakes';

type App = Awaited<ReturnType<typeof bookPagesApp>>;
const band = { kind: 'highlight' as const, x: 0.1, y: 0.2, w: 0.5, h: 0.04, color: 'pink' };

describe('GET /lessons/:id/book-pages (docs/78 later view)', () => {
  let t: App;
  beforeAll(async () => {
    t = await bookPagesApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => vi.clearAllMocks());

  it('the lesson teacher and an admin read every marked page, signed for 10 minutes', async () => {
    for (const who of ['teacher', 'admin'] as const) {
      const res = await t.get(who);
      expect(res.statusCode).toBe(200);
      const [page] = res.json().pages;
      expect(page).toMatchObject({
        book_id: BOOK,
        title: 'نور البيان',
        page: 14,
        version: VERSION,
      });
      expect(page.url).toBe(`https://files.test/${BOOK}/${VERSION}/pages/14.jpg?sig`);
      expect(page.marks).toEqual([
        { id: markedRow(14).id, kind: 'mistake', x: 0.5, y: 0.5, note: null },
      ]);
    }
    expect(t.repo.marked).toHaveBeenCalledWith(LESSON_ID, null);
  });

  it("the student's guardian reads its own child's marks only", async () => {
    expect((await t.get('guardian')).statusCode).toBe(200);
    expect(t.repo.marked).toHaveBeenCalledWith(LESSON_ID, [STUDENT]);
  });

  it('a family of another lesson is 404; another teacher is 403; nothing is read', async () => {
    const other = await t.get('otherGuardian');
    expect([other.statusCode, other.json().code]).toEqual([404, 'lesson_not_found']);
    expect((await t.get('otherTeacher')).statusCode).toBe(403);
    expect(t.repo.marked).not.toHaveBeenCalled();
  });

  it('lists a page with only bands, and only the pages that carry a mark', async () => {
    t.repo.marked.mockResolvedValueOnce([markedRow(3, band), markedRow(9), markedRow(3)]);
    const res = await t.get('teacher');
    const pages = res.json().pages;
    expect(pages.map((p: { page: number }) => p.page)).toEqual([3, 9]);
    expect(pages[0].marks.map((m: { kind: string }) => m.kind)).toEqual(['highlight', 'mistake']);
    expect(t.storage.signedDownloads.mock.calls[0]?.[0].paths).toHaveLength(4);
  });

  it('leaves out a mark of an older book version whose pages are gone', async () => {
    const older = markedRow(5, { book_version: 'e'.repeat(64) });
    t.repo.marked.mockResolvedValueOnce([older]);
    expect((await t.get('teacher')).json().pages).toEqual([]);
  });

  it('an unknown lesson is 404', async () => {
    t.classroom.lesson.mockResolvedValueOnce(null);
    expect((await t.get('teacher')).statusCode).toBe(404);
  });
});
