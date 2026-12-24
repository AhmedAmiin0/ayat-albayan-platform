import {
  baseLetterCount,
  locatorWord,
  wordMarkInputSchema,
  type BookTextRef,
  type PageMarkInput,
  type TypedTexts,
  type WordMarkInput,
} from '@ab/shared';
import { z } from 'zod';
import { pageSaveRefusalSchema, storedPageMark, type PageSaveRefusal } from './page-marks.schemas';
import type { PageReadCheck, PageSaveCheck } from './page-marks.types';

// docs/74 «Report»: who may save and read a lesson's book marks. Pure.

/** A login with no teachers row (null) never equals the lesson's teacher id. */
const teachesLesson = (c: Pick<PageSaveCheck, 'teacherId' | 'lesson'>): boolean =>
  c.teacherId === c.lesson.teacher_id;

const studentOnLesson = (c: PageSaveCheck): boolean => c.lesson.student_ids.includes(c.studentId);

/** Each refusal with the check that clears it; the teacher first, so others learn nothing. */
const PAGE_CHECKS: readonly (readonly [PageSaveRefusal, (c: PageSaveCheck) => boolean])[] = [
  ['not_lesson_teacher', teachesLesson],
  ['student_not_on_lesson', studentOnLesson],
];

export const saveRefusal = (c: PageSaveCheck): PageSaveRefusal | null =>
  PAGE_CHECKS.find(([, clears]) => !clears(c))?.[0] ?? null;

/** A batch marking any book the lesson's teacher may not open (may_open_book) is refused whole. */
export const bookRefusal = (
  marked: readonly string[],
  open: readonly string[],
): PageSaveRefusal | null => (marked.every((b) => open.includes(b)) ? null : 'book_not_open');

const PAGE_REFUSAL_STATUS = z.record(pageSaveRefusalSchema, z.int()).readonly().decode({
  not_lesson_teacher: 403,
  student_not_on_lesson: 400,
  book_not_open: 400,
  mark_off_text: 400,
});

export const refusalStatus = (refusal: PageSaveRefusal): number => PAGE_REFUSAL_STATUS[refusal];

/** The report form's read: the lesson's teacher or an admin. */
export const mayReadPageMarks = (c: PageReadCheck): boolean => c.admin || teachesLesson(c);

/** Each marked book once, in first-seen order. */
export const booksOf = (marks: readonly PageMarkInput[]): string[] => [
  ...new Set(marks.map((m) => m.book_id)),
];

/** The first of each mark id (the room's uuid), in the order sent. */
export const dedupePageMarks = (marks: readonly PageMarkInput[]): PageMarkInput[] =>
  marks.filter((m, i) => marks.findIndex((o) => o.id === m.id) === i);

/** The word marks of a batch (docs/74 Phase 2). */
const wordMarksOf = (marks: readonly PageMarkInput[]): WordMarkInput[] =>
  marks.flatMap((m) => {
    const word = wordMarkInputSchema.safeParse(m);
    return word.success ? [word.data] : [];
  });

/** Each book version the batch names, once: the typed ones come back with their text. */
export function markRefs(marks: readonly PageMarkInput[]): BookTextRef[] {
  const keys = new Map(
    marks.map((m) => [
      `${m.book_id}:${m.book_version}`,
      { bookId: m.book_id, version: m.book_version },
    ]),
  );
  return [...keys.values()];
}

const holdsWord = (m: WordMarkInput, texts: TypedTexts): boolean => {
  const book = texts.get(`${m.book_id}:${m.book_version}`);
  const word = book ? locatorWord(book, { n: m.verse, h: m.half, w: m.word }) : null;
  return word !== null && (m.letter === undefined || m.letter < baseLetterCount(word));
};

/** A ring or band has no place on a typed book: its version has a text. */
const onImage = (m: PageMarkInput, texts: TypedTexts): boolean =>
  !texts.has(`${m.book_id}:${m.book_version}`);

/**
 * A word mark naming a verse, word or letter its version does not hold, or a ring or band on a
 * typed book (an older client that never opened it), refuses the batch.
 */
export function textRefusal(
  marks: readonly PageMarkInput[],
  texts: TypedTexts,
): PageSaveRefusal | null {
  const words = wordMarksOf(marks);
  const spots = marks.filter((m) => !words.some((w) => w.id === m.id));
  const fits = words.every((m) => holdsWord(m, texts)) && spots.every((m) => onImage(m, texts));
  return fits ? null : 'mark_off_text';
}

/** The typed book versions a lesson's stored word marks name, once each. */
export function storedWordRefs(rows: readonly unknown[]): BookTextRef[] {
  const words = z
    .array(storedPageMark)
    .parse(rows)
    .filter((r) => r.verse != null && r.book_version !== undefined);
  const refs = words.map((r) => ({ bookId: r.book_id, version: r.book_version ?? '' }));
  return [...new Map(refs.map((r) => [`${r.bookId}:${r.version}`, r])).values()];
}
