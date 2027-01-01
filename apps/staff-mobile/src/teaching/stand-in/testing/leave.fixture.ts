import type {
  CoverList,
  CoverRow,
  LeavesWithLessons,
  StandInTeacherRow,
  StandInTeachers,
} from '@ab/shared';
import { aLeaveLesson } from '@ab/shared/testing';

export const LEAVE_ID = 'f8000000-0000-4000-8000-000000000001';
export const FIRST = 'f7000000-0000-4000-8000-000000000001';
export const SECOND = 'f7000000-0000-4000-8000-000000000002';
export const HUDA = 'f5000000-0000-4000-8000-000000000001';
export const SARA = 'f5000000-0000-4000-8000-000000000002';
const NOW = '2027-01-16T08:00:00.000Z';

export const leavesOf = (left: number): LeavesWithLessons => ({
  server_now: NOW,
  left,
  leaves: Array.from({ length: Math.min(left, 1) }, () => ({
    time_off_id: LEAVE_ID,
    teacher: { id: 'f5000000-0000-4000-8000-000000000009', name: 'محمود علي' },
    starts_at: '2027-01-17T21:00:00.000Z',
    ends_at: '2027-01-20T21:00:00.000Z',
    left,
    next: '2027-01-18T14:00:00.000Z',
  })),
});

/** Monday 18 January 2027 at 17:00 in Riyadh, then the same hour two days later. */
export const firstLesson = () => aLeaveLesson();
export const secondLesson = () =>
  aLeaveLesson().lesson(SECOND, '2027-01-20T14:00:00.000Z', '2027-01-20T15:00:00.000Z');

export const coverList = (...rows: CoverRow[]): CoverList => ({
  server_now: NOW,
  left: rows.length,
  next: rows[0]?.lesson.starts_at ?? null,
  rows,
});

export const candidate = (patch: Partial<StandInTeacherRow> = {}): StandInTeacherRow => ({
  id: HUDA,
  name: 'هدى سمير',
  avatar_url: null,
  gender: 'female',
  is_regular: false,
  taught_before: false,
  has_login: true,
  lessons_that_day: 1,
  lessons_that_week: 3,
  over_max: false,
  ...patch,
});

/** Who may take a lesson, as the server answers. */
export const standIns = (...items: StandInTeacherRow[]): StandInTeachers => ({
  server_now: '2027-01-16T08:00:00.000Z',
  students: firstLesson().build().students,
  teacher_has_login: true,
  items,
});
