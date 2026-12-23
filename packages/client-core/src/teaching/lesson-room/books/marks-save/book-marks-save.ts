import { pageMarksRoutes, type PageMarkInput, type SavedPageMarks } from '@ab/shared';
import type { Call } from '../../../../core/http';
import type { SaveStatus } from '../../mushaf';
import type { LessonBand, LessonRing, LessonWord } from '../store';
import type {
  BookBatchKeyInput,
  BookMarksInput,
  SaveBookMarksInput,
} from './book-marks-save.types';

const ringBody = ({ id, b, v, p, x, y, k, note }: LessonRing): PageMarkInput => ({
  id,
  book_id: b,
  book_version: v,
  page: p,
  x,
  y,
  kind: k,
  ...(note !== null && { note }),
});

const bandBody = ({ id, b, v, p, x, y, w, h, c }: LessonBand): PageMarkInput => ({
  id,
  book_id: b,
  book_version: v,
  page: p,
  x,
  y,
  kind: 'highlight',
  w,
  h,
  color: c,
});

const wordBody = ({ id, b, v, p, n, h, w, l, k, note }: LessonWord): PageMarkInput => ({
  id,
  book_id: b,
  book_version: v,
  page: p,
  kind: k,
  verse: n,
  half: h,
  word: w,
  ...(l !== null && { letter: l }),
  ...(note !== null && { note }),
});

/**
 * The save body: rings, bands, then typed book words (docs/74 Phase 2), each with its book and
 * version, so the report names it.
 */
export const pageMarksBody = (
  rings: readonly LessonRing[],
  bands: readonly LessonBand[] = [],
  words: readonly LessonWord[] = [],
): PageMarkInput[] => [...rings.map(ringBody), ...bands.map(bandBody), ...words.map(wordBody)];

/** Every field of a mark in a fixed order: the same marks give the same signature. */
const markSignature = (m: PageMarkInput): string =>
  Object.entries(m)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${String(v)}`)
    .join(':');

const ringsSignature = (student: string, marks: readonly PageMarkInput[]): string =>
  [student, ...marks.map(markSignature)].join('|');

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
  ringsSignature(input.studentId, pageMarksBody(input.rings, input.bands, input.words));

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
