import { describe, expect, it } from 'vitest';
import {
  lessonRow,
  NOW,
  TEACHER_ROW,
} from '@/modules/sales/sales-students/attendance/student-attendance.fakes';
import { moveOf } from '@/modules/sales/sales-students/attendance/lesson-row-notes';
import { toAttendanceTable } from '@/modules/sales/sales-students/attendance/student-attendance.mapper';
import type { AttendanceLessonRow } from '@/modules/sales/sales-students/attendance/student-attendance.rows';

const STAND_IN = '7e000000-0000-4000-8000-000000000002';
const AT = '2026-10-20T15:00:00+00:00';
const NEITHER = { moved_from: null, moved_to: null, move_reason: null };

/** The regular teacher's closed lesson and the stand-in's at the same hour. */
const given = (at = AT): AttendanceLessonRow =>
  lessonRow('given', AT, {
    status: 'rescheduled',
    cancel_reason: 'سبب مكتوب',
    moved_to: [{ starts_at: at, teacher_id: STAND_IN, stand_in_for: TEACHER_ROW }],
  });
const held = (at = AT): AttendanceLessonRow =>
  lessonRow('held', at, {
    teacher_id: STAND_IN,
    stand_in_for: TEACHER_ROW,
    rescheduled_from_id: 'given',
    moved_from: {
      starts_at: AT,
      cancel_reason: 'سبب مكتوب',
      teacher_id: TEACHER_ROW,
      stand_in_for: null,
    },
  });
const table = (lessons: AttendanceLessonRow[]) =>
  toAttendanceTable({ month: '2026-10', lessons, reports: [], starts: [], mine: true }, NOW);

describe('a lesson a stand-in holds at the same hour did not move (docs/81 §5.7)', () => {
  it('the first teacher’s row says who has it, no move and never why', () => {
    expect(moveOf(given())).toEqual({ ...NEITHER, given_to_stand_in: true });
  });

  it('the stand-in’s row replaced nothing the reader should know', () => {
    expect(moveOf(held())).toEqual(NEITHER);
    const [row] = table([held()]).items;
    expect(row).toMatchObject({ is_rescheduled: false });
    expect(row).not.toHaveProperty('given_to_stand_in');
  });

  it('the stand-in’s own time edit still shows', () => {
    const was = { starts_at: '2026-10-20T14:00:00+00:00', ends_at: AT };
    const edited = moveOf({ ...held(), time_edit_was: was });
    expect(edited.moved_from).toBe('2026-10-20T14:00:00.000Z');
  });

  it('the month counts it once, as the lesson that was held', () => {
    const { totals } = table([given(), held()]);
    expect(totals).toMatchObject({ held: 1, rescheduled: 0 });
  });

  it('a stand-in at another hour is a move, as before', () => {
    const later = '2026-10-21T15:00:00+00:00';
    const there = new Date(later).toISOString();
    expect(moveOf(given(later))).toEqual({
      moved_from: null,
      moved_to: there,
      move_reason: 'سبب مكتوب',
    });
    expect(moveOf(held(later)).moved_from).toBe(new Date(AT).toISOString());
    expect(table([given(later)]).totals.rescheduled).toBe(1);
  });
});
