import {
  attendanceSchema,
  lessonStatusSchema,
  type Attendance,
  type LessonStatus,
} from '@ab/catalog';
import { isCancelledLesson } from '@ab/schedule';
import { z } from 'zod';
import {
  attendanceKindSchema,
  type AttendanceKind,
  type SalesAttendanceDay,
} from './details-answer.schemas';

// How a past lesson reads in a student's attendance (docs/16 row 36).

/** Own attendance wins, else the status; a rescheduled lesson is null, its new one counts. */
export function attendanceKind(
  status: LessonStatus,
  attendance: Attendance | null,
): AttendanceKind | null {
  if (status === 'rescheduled') return null;
  if (isCancelledLesson(status)) return 'cancelled';
  return attendance === null ? KIND_OF_STATUS[status] : KIND_OF_ATTENDANCE[attendance];
}

const KIND_OF_ATTENDANCE = z.record(attendanceSchema, attendanceKindSchema).readonly().decode({
  on_time: 'present',
  late: 'present',
  excused: 'excused',
  absent: 'absent',
});

/** Without own attendance; cancelled and rescheduled lessons are read before this table. */
const KIND_OF_STATUS = z.record(lessonStatusSchema, attendanceKindSchema).readonly().decode({
  scheduled: 'unmarked',
  confirmed: 'unmarked',
  completed: 'present',
  late: 'present',
  excused: 'excused',
  no_show: 'absent',
  cancelled_by_teacher: 'cancelled',
  cancelled_by_admin: 'cancelled',
  rescheduled: 'unmarked',
});

const ZERO = (): Record<AttendanceKind, number> => ({
  present: 0,
  absent: 0,
  excused: 0,
  cancelled: 0,
  unmarked: 0,
});

/** How many days of each kind. */
export function attendanceTotals(
  days: readonly Pick<SalesAttendanceDay, 'kind'>[],
): Record<AttendanceKind, number> {
  const totals = ZERO();
  for (const d of days) totals[d.kind] += 1;
  return totals;
}
