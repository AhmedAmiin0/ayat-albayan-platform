import {
  pageMarkKind,
  REPORT_PAGE_LINES_MAX,
  type LessonPageMark,
  type ReportContent,
  type ReportPageLine,
} from '@ab/shared';
import { z } from 'zod';
import type { PageLineRef } from './page-marks.types';

// docs/74 «Report»: the report form pre-fills one line per book page from the lesson's marks; the
// teacher may drop any before sending, which changes only this report. Pure.

const NOTES_PER_LINE = 10;

const pageId = (m: PageLineRef): string => `${m.book_id}|${m.page}`;

const byBookThenPage = (a: ReportPageLine, b: ReportPageLine): number =>
  a.book.localeCompare(b.book, 'ar') || a.book_id.localeCompare(b.book_id) || a.page - b.page;

const emptyLine = (m: LessonPageMark): ReportPageLine => ({
  book_id: m.book_id,
  book: m.book_title,
  page: m.page,
  mistake: 0,
  tajweed: 0,
  highlight: 0,
  notes: [],
});

/** What one mark adds to its line's counts; a note ring adds only its text. */
const COUNTS = z
  .record(pageMarkKind, z.strictObject({ mistake: z.int(), tajweed: z.int(), highlight: z.int() }))
  .readonly()
  .decode({
    mistake: { mistake: 1, tajweed: 0, highlight: 0 },
    tajweed: { mistake: 0, tajweed: 1, highlight: 0 },
    note: { mistake: 0, tajweed: 0, highlight: 0 },
    highlight: { mistake: 0, tajweed: 0, highlight: 1 },
  });

const noteOf = (m: LessonPageMark): string[] => {
  const text = m.note?.trim() ?? '';
  return text === '' ? [] : [text];
};

const addMark = (line: ReportPageLine, m: LessonPageMark): ReportPageLine => ({
  ...line,
  mistake: line.mistake + COUNTS[m.kind].mistake,
  tajweed: line.tajweed + COUNTS[m.kind].tajweed,
  highlight: line.highlight + COUNTS[m.kind].highlight,
  notes: [...line.notes, ...noteOf(m)].slice(0, NOTES_PER_LINE),
});

/** This student's marks as one line per book page, by book title then page. */
export function pageLinesOf(marks: readonly LessonPageMark[], studentId: string): ReportPageLine[] {
  const lines = new Map<string, ReportPageLine>();
  // A typed book's word marks are report lines of their own (verse-marks.ts).
  const onPages = marks.filter((x) => x.student_id === studentId && x.verse === undefined);
  for (const m of onPages) {
    lines.set(pageId(m), addMark(lines.get(pageId(m)) ?? emptyLine(m), m));
  }
  return [...lines.values()].sort(byBookThenPage).slice(0, REPORT_PAGE_LINES_MAX);
}

/** What the report sends without this book page. */
export const withoutPageLine = (
  lines: readonly ReportPageLine[],
  ref: PageLineRef,
): ReportPageLine[] => lines.filter((l) => pageId(l) !== pageId(ref));

const prefills = (content: ReportContent, stored: readonly ReportPageLine[] | undefined) =>
  content.pageLines === undefined && (stored?.length ?? 0) > 0;

/** An untouched form takes the stored lines; once the teacher removed any, hers stand. */
export const withKeptPageLines = (
  content: ReportContent,
  stored: readonly ReportPageLine[] | undefined,
): ReportContent =>
  prefills(content, stored) ? { ...content, pageLines: [...(stored ?? [])] } : content;
