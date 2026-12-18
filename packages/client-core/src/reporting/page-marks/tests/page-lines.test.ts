import { emptyContent, REPORT_PAGE_LINES_MAX, type LessonPageMark } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { pageLinesOf, withKeptPageLines, withoutPageLine } from '../page-lines';

const S1 = '51000000-0000-4000-8000-000000000001';
const S2 = '51000000-0000-4000-8000-000000000002';
const NOUR = 'b0000000-0000-4000-8000-000000000001';
const QAIDA = 'b0000000-0000-4000-8000-000000000002';

const mark = (over: Partial<LessonPageMark> = {}): LessonPageMark => ({
  student_id: S1,
  book_id: NOUR,
  book_title: 'نور البيان',
  page: 14,
  kind: 'mistake',
  note: null,
  ...over,
});

const line = (over: object = {}) => ({
  book_id: NOUR,
  book: 'نور البيان',
  page: 14,
  mistake: 0,
  tajweed: 0,
  highlight: 0,
  notes: [],
  ...over,
});

describe('pageLinesOf: one report line per book page (docs/74 «Report»)', () => {
  it('counts mistakes and tajweed on a page and lists its notes in the order marked', () => {
    const marks = [
      mark(),
      mark({ kind: 'tajweed' }),
      mark(),
      mark({ kind: 'note', note: 'مد الألف' }),
      mark({ kind: 'mistake', note: 'راجع الحرف' }),
    ];
    expect(pageLinesOf(marks, S1)).toEqual([
      line({ mistake: 2 + 1, tajweed: 1, notes: ['مد الألف', 'راجع الحرف'] }),
    ]);
  });

  it('counts the highlighter bands of a page, a page with bands only included', () => {
    const marks = [mark({ kind: 'highlight' }), mark({ kind: 'highlight', page: 15 }), mark()];
    expect(pageLinesOf(marks, S1)).toEqual([
      line({ mistake: 1, highlight: 1 }),
      line({ page: 15, highlight: 1 }),
    ]);
  });

  it("keeps this student's marks only", () => {
    expect(pageLinesOf([mark({ student_id: S2 })], S1)).toEqual([]);
    expect(pageLinesOf([], S1)).toEqual([]);
  });

  it('orders the lines by book title, then by page', () => {
    const marks = [
      mark({ page: 20 }),
      mark({ book_id: QAIDA, book_title: 'القاعدة النورانية', page: 30 }),
      mark({ page: 3 }),
      mark({ book_id: QAIDA, book_title: 'القاعدة النورانية', page: 2 }),
    ];
    const order = pageLinesOf(marks, S1).map((l) => `${l.book}:${l.page}`);
    expect(order).toEqual([
      'القاعدة النورانية:2',
      'القاعدة النورانية:30',
      'نور البيان:3',
      'نور البيان:20',
    ]);
  });

  it('two books with the same title stay apart', () => {
    const twin = mark({ book_id: QAIDA });
    expect(pageLinesOf([mark(), twin], S1).map((l) => l.book_id)).toEqual([NOUR, QAIDA]);
  });

  it('keeps the notes a line can hold and the lines a report can hold', () => {
    const notes = Array.from({ length: 12 }, (_, i) => mark({ kind: 'note', note: `n${i}` }));
    expect(pageLinesOf(notes, S1)[0]?.notes).toHaveLength(10);
    const pages = Array.from({ length: REPORT_PAGE_LINES_MAX + 5 }, (_, i) =>
      mark({ page: i + 1 }),
    );
    expect(pageLinesOf(pages, S1)).toHaveLength(REPORT_PAGE_LINES_MAX);
  });

  it('a note ring without text still gives its page a line', () => {
    expect(pageLinesOf([mark({ kind: 'note' })], S1)).toEqual([line()]);
  });
});

describe('withoutPageLine and withKeptPageLines', () => {
  const kept = [line(), line({ page: 15, mistake: 1 })];

  it('removes one book page from what is sent, keeping the rest', () => {
    expect(withoutPageLine(kept, { book_id: NOUR, page: 14 })).toEqual([kept[1]]);
    expect(withoutPageLine(kept, { book_id: QAIDA, page: 14 })).toEqual(kept);
  });

  it('fills an untouched form once; never refills lines the teacher removed', () => {
    const content = emptyContent();
    expect(withKeptPageLines(content, kept).pageLines).toEqual(kept);
    expect(withKeptPageLines(content, [])).toBe(content);
    expect(withKeptPageLines(content, undefined)).toBe(content);
    const cleared = { ...content, pageLines: [] };
    expect(withKeptPageLines(cleared, kept)).toBe(cleared);
  });
});
