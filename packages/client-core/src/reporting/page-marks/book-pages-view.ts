import type { LessonBookPage, ReportPageLine, StoredPageMark } from '@ab/shared';
import type { PageBand, PageRing } from '../../teaching/lesson-room';
import { fillSlots } from '../../teaching/reports';
import { pageLinesOf } from './page-lines';
import type { PageLineWords } from './page-marks.types';

// docs/78 Part 1 «Later view» (artboard 5): a lesson's marked page with its rings and bands, and
// the line «what the teacher marked». Pure.

type Band = Extract<StoredPageMark, { kind: 'highlight' }>;
type Ring = Exclude<StoredPageMark, { kind: 'highlight' }>;

const isBand = (m: StoredPageMark): m is Band => m.kind === 'highlight';
const isRing = (m: StoredPageMark): m is Ring => m.kind !== 'highlight';

export const pageRingsOf = (p: LessonBookPage): PageRing[] =>
  p.marks.filter(isRing).map((m) => ({ id: m.id, x: m.x, y: m.y, k: m.kind }));

export const pageBandsOf = (p: LessonBookPage): PageBand[] =>
  p.marks.filter(isBand).map((m) => ({ id: m.id, x: m.x, y: m.y, w: m.w, h: m.h, c: m.color }));

const ONE_PAGE = 'page';

/** The page's marks summed as one report line: counts by kind and the notes in order. */
export function pageLineOf(p: LessonBookPage): ReportPageLine {
  const marks = p.marks.map((m) => ({
    student_id: ONE_PAGE,
    book_id: p.book_id,
    book_title: p.title,
    page: p.page,
    kind: m.kind,
    note: isBand(m) ? null : m.note,
  }));
  const [line] = pageLinesOf(marks, ONE_PAGE);
  return line ?? { book_id: p.book_id, book: p.title, page: p.page, ...NONE };
}

const NONE = { mistake: 0, tajweed: 0, highlight: 0, notes: [] };

const countOf = (template: string, n: number): string[] =>
  n === 0 ? [] : [fillSlots(template, { n })];

/** Book and page, then the non-zero counts and notes in the report's wording; else the page. */
export function pageLineText(l: ReportPageLine, w: PageLineWords): string {
  const page = fillSlots(w.page, { book: l.book, page: l.page });
  const notes =
    l.notes.length === 0 ? [] : [fillSlots(w.note, { text: l.notes.join(w.noteSeparator) })];
  const parts = [
    ...countOf(w.mistake, l.mistake),
    ...countOf(w.tajweed, l.tajweed),
    ...countOf(w.highlight, l.highlight),
    ...notes,
  ];
  return parts.length === 0 ? page : fillSlots(w.line, { page, details: parts.join(w.separator) });
}
