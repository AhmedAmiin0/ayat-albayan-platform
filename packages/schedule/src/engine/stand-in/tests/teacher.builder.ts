import type { Gender, Program } from '@ab/catalog';
import type { Occurrence } from '../../occurrences';
import { allDayRows, type WeeklyRow } from '../../free-slots';
import type { StandInRow, StandInStudent, StandInTeacher } from '../stand-in.types';

export const TZ = 'Asia/Riyadh';
export const OWN_TEACHER = 'teacher-on-leave';

export const span = (start: string, end: string): Occurrence => ({
  starts_at: new Date(start),
  ends_at: new Date(end),
});
/** Monday 18 January 2027, 17:00 to 18:00 in Riyadh. */
const LESSON = span('2027-01-18T14:00:00Z', '2027-01-18T15:00:00Z');

const student = (gender: Gender | null, pref: Gender | null = null): StandInStudent => ({
  id: 'student-1',
  gender,
  teacher_gender_pref: pref,
  is_test: false,
});
export const girl = (pref: Gender | null = null): StandInStudent => student('female', pref);
export const boy = (pref: Gender | null = null): StandInStudent => student('male', pref);
export const unknownStudent = (): StandInStudent => student(null);
export const testStudent = (): StandInStudent => ({ ...girl(), is_test: true });

interface RowBuilder {
  named: (id: string) => RowBuilder;
  of: (...students: StandInStudent[]) => RowBuilder;
  learning: (...programs: Program[]) => RowBuilder;
  at: (first: Occurrence, ...more: Occurrence[]) => RowBuilder;
  /** A stand-in holds it now; `id` is the teacher whose lesson it is. */
  heldFor: (id: string) => RowBuilder;
  build: () => StandInRow;
}

const ROW: StandInRow = {
  id: 'row-1',
  teacher_id: OWN_TEACHER,
  regular_teacher_id: null,
  programs: ['quran'],
  students: [student('female')],
  hours: [LESSON],
};

/** One girl's lesson on Monday unless a step says otherwise: `aRow().of(boy()).build()`. */
export function aRow(row: StandInRow = ROW): RowBuilder {
  return {
    named: (id) => aRow({ ...row, id }),
    of: (...students) => aRow({ ...row, students }),
    learning: (...programs) => aRow({ ...row, programs }),
    at: (...hours) => aRow({ ...row, hours }),
    heldFor: (regular_teacher_id) => aRow({ ...row, regular_teacher_id }),
    build: () => row,
  };
}

interface TeacherBuilder {
  with: (patch: Partial<StandInTeacher>) => TeacherBuilder;
  taught: (...ids: string[]) => TeacherBuilder;
  away: (start: string, end: string) => TeacherBuilder;
  teaching: (start: string, end: string) => TeacherBuilder;
  open: (...availability: WeeklyRow[]) => TeacherBuilder;
  build: () => StandInTeacher;
}

/** A free Quran teacher unless a step says otherwise: `aWoman('huda').taught('s1').build()`. */
function teacherBuilder(row: StandInTeacher): TeacherBuilder {
  const step = (patch: Partial<StandInTeacher>) => teacherBuilder({ ...row, ...patch });
  return {
    with: step,
    taught: (...taught_student_ids) => step({ taught_student_ids }),
    away: (start, end) =>
      step({ time_off: [...row.time_off, { start: new Date(start), end: new Date(end) }] }),
    teaching: (start, end) => {
      const lesson = { id: `lesson-${row.lessons.length}`, ...span(start, end) };
      return step({ lessons: [...row.lessons, lesson] });
    },
    open: (...availability) => step({ availability }),
    build: () => row,
  };
}

const teacher = (id: string, gender: Gender): TeacherBuilder =>
  teacherBuilder({
    id,
    gender,
    name: id,
    status: 'active',
    is_test: false,
    programs: ['quran'],
    max_students: null,
    students_count: 0,
    availability: allDayRows(TZ),
    time_off: [],
    lessons: [],
    taught_student_ids: [],
  });
export const aWoman = (id: string): TeacherBuilder => teacher(id, 'female');
export const aMan = (id: string): TeacherBuilder => teacher(id, 'male');
