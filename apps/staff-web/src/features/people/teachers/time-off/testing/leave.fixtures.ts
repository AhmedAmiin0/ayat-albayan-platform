import type { LeavesWithLessons, TouchedLessons } from '@ab/shared';
import { timeOffFixture } from '@ab/shared/testing';

// Tests only: invented people, in January 2027.

export const TEACHER = 'f5000000-0000-4000-8000-000000000009';
export const OFF_ID = 'f8000000-0000-4000-8000-000000000001';
export const CAIRO = 'Africa/Cairo';
const NOW = '2027-01-10T09:00:00.000Z';

const lessonId = (n: number) => `f7000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

/** 17 to 19 January in Cairo. */
export const OFF = {
  ...timeOffFixture({
    starts_at: '2027-01-16T22:00:00.000Z',
    ends_at: '2027-01-19T22:00:00.000Z',
    reason: 'سفر',
  }),
  id: OFF_ID,
  teacher_id: TEACHER,
};

/** An entry with hours: 24 January, 9:00 to 13:00 in Cairo and 10:00 to 14:00 in Riyadh. */
export const HOURS = {
  starts_at: '2027-01-24T07:00:00.000Z',
  ends_at: '2027-01-24T11:00:00.000Z',
};
/** 17 to 19 January as an office in Riyadh saved them for a teacher in Cairo. */
export const RIYADH_DAYS = {
  starts_at: '2027-01-16T21:00:00.000Z',
  ends_at: '2027-01-19T21:00:00.000Z',
};

/** `n` booked lessons, one an hour from Sunday 17 January 14:00 UTC, each with its own student. */
export const touched = (n: number, more: Partial<TouchedLessons> = {}): TouchedLessons => ({
  server_now: NOW,
  lessons: Array.from({ length: n }, (_, i) => ({
    id: lessonId(i + 1),
    starts_at: new Date(Date.UTC(2027, 0, 17, 14 + i)).toISOString(),
    ends_at: new Date(Date.UTC(2027, 0, 17, 15 + i)).toISOString(),
    students: [{ id: lessonId(100 + i), name: `طالب ${i + 1}` }],
  })),
  later: 0,
  stand_ins: 0,
  ...more,
});

export const leaves = (left: number): LeavesWithLessons => ({
  server_now: NOW,
  left,
  leaves:
    left === 0
      ? []
      : [
          {
            time_off_id: OFF_ID,
            teacher: { id: TEACHER, name: 'محمود علي' },
            starts_at: OFF.starts_at,
            ends_at: OFF.ends_at,
            left,
            next: '2027-01-17T14:00:00.000Z',
          },
        ],
});
