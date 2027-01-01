import type {
  CoverList,
  CoverRow,
  LeavesWithLessons,
  LeaveWithLessons,
  StandInTeacherRow,
  StandInTeachers,
} from '@ab/shared';
import { aLeaveLesson } from '@ab/shared/testing';

// Tests only: the invented leave of the board, 17 to 19 January 2027 in Cairo.

export const LEAVE = 'f8000000-0000-4000-8000-000000000001';
const uuid = (kind: string, n: number) =>
  `${kind}000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
export const lessonId = (n: number) => uuid('f7', n);

const NOW = '2027-01-10T09:00:00.000Z';
const at = (day: number, hour: number) => new Date(Date.UTC(2027, 0, day, hour)).toISOString();
const boy = (n: number, name: string) => ({ id: uuid('f6', n), name, gender: 'male' as const });
const girl = (n: number, name: string) => ({ id: uuid('f6', n), name, gender: 'female' as const });

export const OMAR = { id: uuid('f5', 2), name: 'عمر خالد', gender: 'male' } as const;
export const HUDA = { id: uuid('f5', 1), name: 'هدى سمير', gender: 'female' } as const;

/** Yusuf's lesson on Sunday: Omar is free. */
export const YUSUF: CoverRow = aLeaveLesson()
  .lesson(lessonId(1), at(17, 15), at(17, 16))
  .of(boy(1, 'يوسف أحمد'))
  .propose(OMAR)
  .build();
/** Maryam's on Monday: Huda taught her before. */
export const MARYAM: CoverRow = aLeaveLesson()
  .lesson(lessonId(2), at(18, 14), at(18, 15))
  .of(girl(2, 'مريم أحمد'))
  .propose({ ...HUDA, taught_before: true })
  .build();
/** Hala's on Tuesday: nobody fits. */
export const HALA: CoverRow = aLeaveLesson()
  .lesson(lessonId(3), at(19, 13), at(19, 14))
  .of(girl(3, 'حلا ناصر'))
  .nobodyFits()
  .build();

export const ASKED_TIME = at(20, 16);
/** Layan's on Tuesday evening: her family asked for Wednesday and has no answer yet. */
export const LAYAN: CoverRow = (() => {
  const row = aLeaveLesson()
    .lesson(lessonId(4), at(19, 16), at(19, 17))
    .of(girl(4, 'ليان محمد'))
    .asked(ASKED_TIME)
    .build();
  const pending_proposal = {
    id: uuid('f9', 1),
    proposed_starts_at: ASKED_TIME,
    note: null,
    created_at: '2027-01-09T09:00:00.000Z',
    requested_by: 'family' as const,
  };
  return { ...row, lesson: { ...row.lesson, pending_proposal } };
})();
/** Adam's on Sunday noon: its hour has come and nobody answered. */
export const ADAM: CoverRow = aLeaveLesson()
  .lesson(lessonId(5), at(17, 9), at(17, 10))
  .of(boy(5, 'آدم سعيد'))
  .started()
  .build();
/** Two students of two families in one lesson, on Monday noon. */
export const TWO: CoverRow = aLeaveLesson()
  .lesson(lessonId(6), at(18, 9), at(18, 10))
  .of(boy(6, 'زياد فهد'), boy(7, 'سليم عادل'))
  .propose(OMAR)
  .build();

export const cover = (...rows: CoverRow[]): CoverList => ({
  server_now: NOW,
  left: rows.length,
  next: rows[0]?.lesson.starts_at ?? null,
  rows,
});

const AWAY = {
  time_off_id: LEAVE,
  teacher: { id: uuid('f5', 9), name: 'محمود علي', tz: 'Africa/Cairo' },
  starts_at: at(16, 22),
  ends_at: at(19, 22),
  next: at(17, 15),
};
type Span = Pick<LeaveWithLessons, 'starts_at' | 'ends_at'>;
export const leaveList = (left: number, span?: Span): LeavesWithLessons => ({
  server_now: NOW,
  left,
  leaves: left === 0 ? [] : [{ ...AWAY, ...span, left }],
});

type More = Partial<StandInTeacherRow>;
const mayTake = (id: string, name: string, more: More): StandInTeacherRow => ({
  id,
  name,
  gender: 'female',
  avatar_url: null,
  is_regular: false,
  taught_before: false,
  has_login: true,
  lessons_that_day: 0,
  lessons_that_week: 0,
  over_max: false,
  ...more,
});
/** Who may take Maryam's lesson, best first. */
export const STAND_INS: StandInTeachers = {
  server_now: NOW,
  students: MARYAM.students,
  teacher_has_login: true,
  items: [
    mayTake(uuid('f5', 3), 'سارة حسن', { is_regular: true }),
    mayTake(HUDA.id, HUDA.name, { taught_before: true, lessons_that_day: 2, over_max: true }),
  ],
};
