import type { Gender, LessonStatus } from '@ab/catalog';
import { GUARDIAN_ID, LESSON_ID, STUDENT_ID, TEACHER_ID } from '@/modules/teaching/lessons/lessons.fakes';
import type { AskedLessonRow } from '@/modules/teaching/lessons/reschedule/stand-in/asked';

type Student = AskedLessonRow['lesson_students'][number]['student'];

const GIRL: Student = {
  id: STUDENT_ID,
  name: 'سهيلة',
  guardian_id: GUARDIAN_ID,
  gender: 'female',
  program: 'quran',
  teacher_gender_pref: null,
  is_test: false,
};

const ROW: AskedLessonRow = {
  id: LESSON_ID,
  teacher_id: TEACHER_ID,
  stand_in_for: null,
  teacher: { profile: { disabled_at: null } },
  status: 'scheduled',
  starts_at: '2026-10-04T14:00:00+00:00',
  ends_at: '2026-10-04T14:45:00+00:00',
  lesson_students: [{ student: GIRL }],
  proposals: [],
};

interface AskedLessonBuilder {
  with: (patch: Partial<AskedLessonRow>) => AskedLessonBuilder;
  /** One student a patch, in place of the girl. */
  of: (...students: Partial<Student>[]) => AskedLessonBuilder;
  ofGender: (gender: Gender | null) => AskedLessonBuilder;
  /** A stand-in holds it: `teacher` now, for the regular one. */
  heldBy: (teacher: string, regular: string) => AskedLessonBuilder;
  at: (startsAt: string, endsAt: string) => AskedLessonBuilder;
  status: (status: LessonStatus) => AskedLessonBuilder;
  /** A request for this other time that waits for an answer. */
  asks: (time: string, by?: 'family' | 'teacher') => AskedLessonBuilder;
  build: () => AskedLessonRow;
}

/** Sunday 4 October 2026, 17:00 in Riyadh, one girl: `aLessonRow().ofGender('male').build()`. */
export function aLessonRow(row: AskedLessonRow = ROW): AskedLessonBuilder {
  const step = (patch: Partial<AskedLessonRow>) => aLessonRow({ ...row, ...patch });
  const students = (...patches: Partial<Student>[]) =>
    step({ lesson_students: patches.map((patch) => ({ student: { ...GIRL, ...patch } })) });
  return {
    with: step,
    of: students,
    ofGender: (gender) => students({ gender }),
    heldBy: (teacher_id, stand_in_for) => step({ teacher_id, stand_in_for }),
    at: (starts_at, ends_at) => step({ starts_at, ends_at }),
    status: (status) => step({ status }),
    asks: (proposed_starts_at, requested_by = 'family') =>
      step({
        proposals: [...row.proposals, { proposed_starts_at, status: 'pending', requested_by }],
      }),
    build: () => row,
  };
}
