import type { LessonBookPage } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { answeringCall } from '../../../core/http/testing/answering-call';
import {
  BOOK_PAGES_STALE_MS,
  lessonBookPagesQuery,
  pageBandsOf,
  pageLineOf,
  pageLineText,
  pageRingsOf,
} from '..';

const BOOK = 'b0000000-0000-4000-8000-000000000001';
const LESSON = 'e1000000-0000-4000-8000-000000000001';
const id = (n: number) => `c0000000-0000-4000-8000-00000000000${n}`;
const page: LessonBookPage = {
  book_id: BOOK,
  title: 'نور البيان',
  page: 14,
  version: 'a'.repeat(64),
  url: 'https://files.test/14.jpg',
  w: 1280,
  h: 1800,
  marks: [
    { id: id(1), kind: 'mistake', x: 0.5, y: 0.5, note: null },
    { id: id(2), kind: 'note', x: 0.2, y: 0.3, note: 'مد' },
    { id: id(3), kind: 'highlight', x: 0.1, y: 0.2, w: 0.5, h: 0.04, color: 'pink' },
  ],
};
const words = {
  page: '{book}، صفحة {page}',
  line: '{page}: {details}',
  mistake: 'خطأ {n}',
  tajweed: 'تجويد {n}',
  highlight: 'تظليل {n}',
  note: 'ملاحظة: {text}',
  separator: '، ',
  noteSeparator: '؛ ',
};

describe('the later view of a lesson’s marked pages (docs/78 artboard 5)', () => {
  it('splits a page’s marks into rings and bands at their 0–1 spots', () => {
    expect(pageRingsOf(page)).toEqual([
      { id: id(1), x: 0.5, y: 0.5, k: 'mistake' },
      { id: id(2), x: 0.2, y: 0.3, k: 'note' },
    ]);
    expect(pageBandsOf(page)).toEqual([{ id: id(3), x: 0.1, y: 0.2, w: 0.5, h: 0.04, c: 'pink' }]);
  });

  it('sums a page as one line, the way the report prints it', () => {
    const line = pageLineOf(page);
    expect(line).toMatchObject({ mistake: 1, tajweed: 0, highlight: 1, notes: ['مد'] });
    expect(pageLineText(line, words)).toBe('نور البيان، صفحة 14: خطأ 1، تظليل 1، ملاحظة: مد');
    const bare = { ...line, mistake: 0, highlight: 0, notes: [] };
    expect(pageLineText(bare, words)).toBe('نور البيان، صفحة 14');
  });

  it('reads GET /lessons/:id/book-pages, fresh well before its links expire', async () => {
    const answer = { pages: [page], expires_at: '2026-12-18T10:10:00.000Z' };
    const api = answeringCall(answer);
    const query = lessonBookPagesQuery(api.call, LESSON);
    expect(await query.queryFn()).toEqual(answer);
    expect(query.staleTime).toBe(BOOK_PAGES_STALE_MS);
    expect(BOOK_PAGES_STALE_MS).toBeLessThan(10 * 60_000);
  });
});
