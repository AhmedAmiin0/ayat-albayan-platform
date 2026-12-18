import { pageMarksRoutes, type PageMarkInput, type SavedPageMarks } from '@ab/shared';
import type { Call } from '../../../../core/http';
import type { SaveStatus } from '../../mushaf';
import type { LessonRing } from '../store';
import type {
  BookBatchKeyInput,
  BookMarksInput,
  SaveBookMarksInput,
} from './book-marks-save.types';

/** The save body's rings: each with its book and version, so the report names the book. */
export const pageMarksBody = (rings: readonly LessonRing[]): PageMarkInput[] =>
  rings.map(({ id, b, v, p, x, y, k, note }) => ({
    id,
    book_id: b,
    book_version: v,
    page: p,
    x,
    y,
    kind: k,
    ...(note !== null && { note }),
  }));

const ringsSignature = (student: string, marks: readonly PageMarkInput[]): string =>
  [student, ...marks.map((m) => [m.id, m.kind, m.page, m.x, m.y, m.note ?? ''].join(':'))].join(
    '|',
  );

/**
 * The same student with the same rings keeps its idempotency key, so a second press replays
 * the batch rather than saving it twice (docs/74 «one batch, idempotency key»).
 */
export function bookBatchKey(keys: Map<string, string>, input: BookBatchKeyInput): string {
  const signature = ringsSignature(input.student, input.marks);
  const key = keys.get(signature) ?? input.make();
  keys.set(signature, key);
  return key;
}

const savedSignature = (input: BookMarksInput): string =>
  ringsSignature(input.studentId, pageMarksBody(input.rings));

/** «Saved» only while the rings and the student are still what was saved. */
export function bookSaveStatus(
  status: SaveStatus,
  at: { last: BookMarksInput | undefined; now: BookMarksInput },
): SaveStatus {
  const fresh = at.last !== undefined && savedSignature(at.last) === savedSignature(at.now);
  return status === 'success' && !fresh ? 'idle' : status;
}

/** POST /lessons/:id/page-marks: one batch; the same idempotency key saves once. */
export const saveBookMarks = (call: Call, input: SaveBookMarksInput): Promise<SavedPageMarks> =>
  call({ route: pageMarksRoutes.save, params: { id: input.lessonId }, body: input.body });
