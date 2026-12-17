import type { MarkedWord } from '../model';
import type { MarksStudent, SaveMarks, SaveMarksInput } from '../word-marks';
import type { MarksSave, SaveStatus } from './view.types';

const signature = (input: SaveMarksInput): string =>
  [input.studentId, ...input.marks.map((m) => `${m.word}=${m.kind}`)].join('|');

/** «Saved» only while the list and the student are still what was saved. */
export function shownStatus(
  status: SaveStatus,
  input: { last: SaveMarksInput | undefined; now: SaveMarksInput },
): SaveStatus {
  const fresh = input.last !== undefined && signature(input.last) === signature(input.now);
  return status === 'success' && !fresh ? 'idle' : status;
}

/** The report the marks go to: the only student's, else the one the teacher picked. */
export const chosenStudent = (
  students: readonly MarksStudent[],
  picked: string | null,
): string | null => (students.length === 1 ? (students.at(0)?.id ?? null) : picked);

/** A group lesson asks whose report; with one student there is nothing to ask. */
export const studentChoices = (students: readonly MarksStudent[]): MarksSave['choices'] =>
  students.length > 1 ? students.map((s) => ({ value: s.id, label: s.name })) : [];

export const canSaveMarks = (save: SaveMarks | null, students: readonly MarksStudent[]): boolean =>
  save !== null && students.length > 0;

export const nothingToSave = (marks: readonly MarkedWord[], studentId: string | null): boolean =>
  marks.length === 0 || studentId === null;
