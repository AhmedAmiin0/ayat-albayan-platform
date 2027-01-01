import {
  allDayRows,
  type BusyLesson,
  type RankedStandIn,
  type WeeklyRow,
} from '@ab/schedule';
import type { CoverTeacher, StandInTeacherRow } from '@ab/shared';
import { RIYADH_TZ } from '@ab/time';
import type { KnownTeacher, SlotRow, SpanRow, TeacherReads, TeacherRow } from './stand-in-teachers.types';

const isOf =
  (teacherId: string) =>
  (row: { teacher_id: string }): boolean =>
    row.teacher_id === teacherId;

const busyOf = ({ id, starts_at, ends_at }: SpanRow & { id: string }): BusyLesson => ({
  id,
  starts_at: new Date(starts_at),
  ends_at: new Date(ends_at),
});

/** The clock every booking screen uses while teachers are always available. */
const ALL_DAY = allDayRows(RIYADH_TZ);

const openHours = (teacherId: string, slots: readonly SlotRow[] | null): readonly WeeklyRow[] =>
  slots?.filter(isOf(teacherId)) ?? ALL_DAY;

/** A teacher without a login yet is not a test account. */
export const isTestAccount = ({ profile }: Pick<TeacherRow, 'profile'>): boolean =>
  profile?.is_test ?? false;

const hasLogin = ({ profile }: Pick<TeacherRow, 'profile'>): boolean =>
  profile !== null && profile.disabled_at === null;

const teacherOf =
  (reads: TeacherReads) =>
  (row: TeacherRow): KnownTeacher => ({
    id: row.id,
    name: row.display_name_ar,
    gender: row.gender,
    status: row.status,
    is_test: isTestAccount(row),
    has_login: hasLogin(row),
    programs: row.programs,
    max_students: row.max_students,
    students_count: reads.loads.get(row.id) ?? 0,
    availability: openHours(row.id, reads.slots),
    time_off: reads.timeOff
      .filter(isOf(row.id))
      .map((off) => ({ start: new Date(off.starts_at), end: new Date(off.ends_at) })),
    lessons: [
      ...reads.lessons.filter(isOf(row.id)).map(busyOf),
      ...(reads.pending.get(row.id) ?? []),
    ],
    taught_student_ids: reads.taught
      .filter(({ teacher_ids }) => teacher_ids.includes(row.id))
      .map(({ student_id }) => student_id),
  });

export const standInTeachers = (reads: TeacherReads): KnownTeacher[] =>
  reads.teachers.map(teacherOf(reads));

interface Shown {
  teachers: readonly KnownTeacher[];
  photos: ReadonlyMap<string, string>;
}

/** The teacher of a choice as the screens show them; null when the choice is nobody. */
export function coverTeacher(choice: RankedStandIn | null, shown: Shown): CoverTeacher | null {
  const teacher = shown.teachers.find(({ id }) => id === choice?.teacher_id);
  if (!choice || !teacher) return null;
  return {
    id: teacher.id,
    name: teacher.name,
    avatar_url: shown.photos.get(teacher.id) ?? null,
    gender: teacher.gender,
    is_regular: choice.is_regular,
    taught_before: choice.taught_before,
    has_login: teacher.has_login,
  };
}

export function standInOption(choice: RankedStandIn, shown: Shown): StandInTeacherRow[] {
  const teacher = coverTeacher(choice, shown);
  const { lessons_that_day, lessons_that_week, over_max } = choice;
  return teacher ? [{ ...teacher, lessons_that_day, lessons_that_week, over_max }] : [];
}
