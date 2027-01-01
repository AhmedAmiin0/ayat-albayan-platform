import type { TeacherCard } from '@ab/schedule';
import { mayPreselect } from '../../people/teachers';

// The teacher picker in the assistant's subscribe step (docs/16 row 38), for web and mobile.

/** A teacher she picked for one student (a new child starts again from theirs). */
export interface TeacherPick {
  studentId: string;
  teacherId: string;
}

interface ChoiceInput {
  studentId: string;
  pick: TeacherPick | null;
  /** The active teachers once loaded: a student's own teacher not among them (inactive) is no default. */
  options?: readonly (TeacherCard & { id: string })[] | undefined;
}

/** Her pick for this student, unless the list was read again without that teacher. */
function pickOf({ studentId, pick, options }: ChoiceInput): string | undefined {
  if (pick?.studentId !== studentId) return undefined;
  const { teacherId } = pick;
  const isGone = teacherId !== '' && options?.every(({ id }) => id !== teacherId) === true;
  return isGone ? undefined : teacherId;
}

/**
 * The teacher to send: her pick for this student, else the student's own (students.teacher_id, the trial's)
 * while still active and not a man for a girl; '' = none. `body` is what POST /sales/subscriptions carries: teacherId only when set.
 */
export function teacherChoice(
  students: readonly { id: string; teacher_id: string | null }[],
  input: ChoiceInput,
): { teacherId: string; body: { teacherId?: string } } {
  const stored = students.find((s) => s.id === input.studentId)?.teacher_id ?? '';
  const isDefault = (o: TeacherCard & { id: string }) => o.id === stored && mayPreselect(o);
  const own = input.options && !input.options.some(isDefault) ? '' : stored;
  const teacherId = pickOf(input) ?? own;
  return { teacherId, body: teacherId ? { teacherId } : {} };
}
