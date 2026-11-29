// The teacher picker in the assistant's subscribe step (docs/16 row 38), for web and mobile.

/** A teacher she picked for one student (a new child starts again from theirs). */
export interface TeacherPick {
  studentId: string;
  teacherId: string;
}

interface ChoiceStudent {
  id: string;
  teacher_id: string | null;
}

interface ChoiceInput {
  studentId: string;
  pick: TeacherPick | null;
  /**
   * The active teachers once loaded: a student's own teacher not among them (inactive) is no
   * default.
   */
  options?: readonly { id: string }[] | undefined;
}

/**
 * The teacher to send: her pick for this student, else the student's own (students.teacher_id, the
 * trial's) while still active; '' = none. `body` is what POST /sales/subscriptions carries:
 * teacherId only when set.
 */
export function teacherChoice(
  students: readonly ChoiceStudent[],
  input: ChoiceInput,
): { teacherId: string; body: { teacherId?: string } } {
  const teacherId = pickedTeacher(input) ?? ownTeacher(students, input);
  return { teacherId, body: teacherId ? { teacherId } : {} };
}

const pickedTeacher = ({ pick, studentId }: ChoiceInput): string | null =>
  pick?.studentId === studentId ? pick.teacherId : null;

const isOffered = (teacherId: string, options: ChoiceInput['options']): boolean =>
  options === undefined || options.some((o) => o.id === teacherId);

function ownTeacher(students: readonly ChoiceStudent[], input: ChoiceInput): string {
  const stored = students.find((s) => s.id === input.studentId)?.teacher_id ?? '';
  return isOffered(stored, input.options) ? stored : '';
}
