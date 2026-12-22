import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BOOK,
  pageMarksApp,
  pageMarksBody,
  STUDENT,
  typedTexts,
  wordMark,
} from '@/modules/reporting/page-marks/page-marks.fakes';

type App = Awaited<ReturnType<typeof pageMarksApp>>;
const V = 'a'.repeat(64);

// docs/74 Phase 2: a typed book's word marks go through the same batch, checked against the text
// of the version they were put on.
describe('POST /lessons/:id/page-marks with word marks', () => {
  let t: App;
  beforeAll(async () => {
    t = await pageMarksApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    t.repo.texts.mockResolvedValue(typedTexts());
  });

  it('saves a word and a letter mark, reading each typed version once', async () => {
    const marks = [wordMark(1), wordMark(2, { half: 1, word: 1, letter: 2 })];
    const res = await t.call({ method: 'POST', who: 'teacher', body: pageMarksBody({ marks }) });
    expect(res.statusCode).toBe(200);
    expect(t.repo.texts).toHaveBeenCalledWith([{ bookId: BOOK, version: V }]);
    expect(t.repo.save).toHaveBeenCalledWith(
      expect.objectContaining({ studentId: STUDENT, marks }),
    );
  });

  it('refuses a word its version does not hold (400 mark_off_text); nothing is saved', async () => {
    const body = pageMarksBody({ marks: [wordMark(1, { verse: 9 })] });
    const res = await t.call({ method: 'POST', who: 'teacher', body });
    expect([res.statusCode, res.json().code]).toEqual([400, 'mark_off_text']);
    expect(t.repo.save).not.toHaveBeenCalled();
  });

  it('refuses a ring on a typed book (an older client that never opened it)', async () => {
    const res = await t.call({ method: 'POST', who: 'teacher', body: pageMarksBody() });
    expect([res.statusCode, res.json().code]).toEqual([400, 'mark_off_text']);
    expect(t.repo.save).not.toHaveBeenCalled();
  });
});

describe('GET /lessons/:id/page-marks with word marks', () => {
  let t: App;
  beforeAll(async () => {
    t = await pageMarksApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => t.repo.texts.mockResolvedValue(typedTexts()));

  it('lists a word mark with the word read from its own version', async () => {
    t.repo.list.mockResolvedValueOnce([
      {
        student_id: STUDENT,
        book_id: BOOK,
        book_version: V,
        page: 1,
        kind: 'tajweed',
        note: null,
        verse: 2,
        half: 0,
        word: 0,
        letter: null,
        lesson_books: { title: 'تحفة الأطفال' },
      },
    ]);
    const res = await t.call({ method: 'GET', who: 'teacher' });
    expect(res.json().marks[0]).toMatchObject({ verse: 2, half: 0, word_text: 'الْحَمْدُ' });
    expect(t.repo.texts).toHaveBeenCalledWith([{ bookId: BOOK, version: V }]);
  });
});
