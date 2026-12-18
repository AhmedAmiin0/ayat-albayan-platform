import type { PageReader, ReaderCheck } from './book-pages.types';

// docs/78 Part 1 «Later view»: who reads a lesson's marked book pages after the lesson. Pure.

const staffReads = (c: ReaderCheck): boolean => c.admin || c.teacherId === c.lesson.teacher_id;

const ownOnLesson = (c: ReaderCheck): string[] =>
  (c.family ?? []).filter((id) => c.lesson.student_ids.includes(id));

/**
 * The lesson's teacher and an admin read every student's marks; a family login only its own
 * students' and only on their lesson (anyone else's lesson is 404, as an unknown one); other
 * staff 403.
 */
export function readerOf(c: ReaderCheck): PageReader {
  if (staffReads(c)) return { kind: 'all' };
  const own = ownOnLesson(c);
  const family: PageReader =
    own.length > 0 ? { kind: 'family', studentIds: own } : { kind: 'not_found' };
  return c.family === null ? { kind: 'forbidden' } : family;
}
