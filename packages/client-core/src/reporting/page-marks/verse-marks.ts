import {
  markKind,
  REPORT_PAGE_LINES_MAX,
  type LessonPageMark,
  type ReportContent,
  type ReportVerseMark,
} from '@ab/shared';

// docs/74 Phase 2: the report form pre-fills one line per marked word of a typed book; the teacher
// may drop any before sending, which changes only this report. Pure.

const isWordMark = (m: LessonPageMark): boolean =>
  m.verse !== undefined && m.half !== undefined && (m.word_text ?? '') !== '';

function lineOf(m: LessonPageMark): ReportVerseMark[] {
  const kind = markKind.safeParse(m.kind);
  if (!kind.success || m.verse === undefined || m.half === undefined) return [];
  const text = { word: m.word_text ?? '', letter: m.letter_text ?? null };
  const at = { book_id: m.book_id, book: m.book_title, verse: m.verse, half: m.half };
  return [{ ...at, ...text, kind: kind.data, note: m.note }];
}

/** One kept word line's identity in the form. */
export const verseMarkKey = (m: ReportVerseMark): string =>
  [m.book_id, m.verse, m.half, m.word, m.letter ?? '', m.kind, m.note ?? ''].join('|');

const firstOfKey = (m: ReportVerseMark, i: number, all: readonly ReportVerseMark[]): boolean =>
  all.findIndex((o) => verseMarkKey(o) === verseMarkKey(m)) === i;

/**
 * This student's typed book word marks as report lines, in the order they were marked; the same
 * word marked twice alike is one line.
 */
export const verseMarksOf = (
  marks: readonly LessonPageMark[],
  studentId: string,
): ReportVerseMark[] =>
  marks
    .filter((m) => m.student_id === studentId && isWordMark(m))
    .flatMap(lineOf)
    .filter(firstOfKey)
    .slice(0, REPORT_PAGE_LINES_MAX);

/** What the report sends without this word line. */
export const withoutVerseMark = (
  marks: readonly ReportVerseMark[],
  key: string,
): ReportVerseMark[] => marks.filter((m) => verseMarkKey(m) !== key);

const prefills = (content: ReportContent, stored: readonly ReportVerseMark[] | undefined) =>
  content.verseMarks === undefined && (stored?.length ?? 0) > 0;

/** An untouched form takes the stored word lines; once the teacher removed any, hers stand. */
export const withKeptVerseMarks = (
  content: ReportContent,
  stored: readonly ReportVerseMark[] | undefined,
): ReportContent =>
  prefills(content, stored) ? { ...content, verseMarks: [...(stored ?? [])] } : content;
