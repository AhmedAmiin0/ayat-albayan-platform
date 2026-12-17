import type { WordMarkInput } from '@ab/shared/mushaf';
import type { MarkedWord } from '../model';
import type { BatchKeyInput, FormStudents, MarksStudent } from './word-marks.types';

/** The save body's marks: the word and its kind (the ayah is read from the key again). */
export const marksBody = (marks: readonly MarkedWord[]): WordMarkInput[] =>
  marks.map(({ word, kind }) => ({ word, kind }));

/**
 * The same student and the same marks keep their idempotency key, so pressing save again
 * replays the batch instead of saving it twice (docs/73 «one batch, idempotency key»).
 */
export function batchKey(keys: Map<string, string>, input: BatchKeyInput): string {
  const id = `${input.student}|${input.marks.map((m) => `${m.word}=${m.kind}`).join(',')}`;
  const known = keys.get(id);
  if (known !== undefined) return known;
  const made = input.make();
  keys.set(id, made);
  return made;
}

/** The lesson's students as the save picks them; none until the report form is read. */
export const studentsOf = (form: FormStudents | undefined): MarksStudent[] =>
  (form?.entries ?? []).map((e) => ({ id: e.student.id, name: e.student.name }));
