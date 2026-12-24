import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { grownAnswer } from '@ab/testing/grown-answer';
import { studentAttendanceTableSchema } from '../attendance.schemas';

// The month table as staff app builds with the closed schemas read it: closed at every level.
const at = z.iso.datetime({ offset: true });
const report = z.strictObject({
  status: z.enum(['draft', 'submitted']),
  submitted_at: at.nullable(),
  sent_at: at.nullable(),
  can_edit: z.boolean(),
  edit_until: at.nullable(),
});
const row = z.strictObject({
  lesson_id: z.uuid(),
  starts_at: at,
  duration_min: z.int().min(0),
  teacher_name: z.string().nullable(),
  status: z.enum([
    'scheduled',
    'confirmed',
    'completed',
    'late',
    'excused',
    'no_show',
    'cancelled_by_teacher',
    'cancelled_by_admin',
    'rescheduled',
  ]),
  attendance: z.enum(['on_time', 'late', 'excused', 'absent']).nullable(),
  kind: z.enum(['present', 'absent', 'excused', 'cancelled', 'unmarked']).nullable(),
  report_sent: z.boolean(),
  report_id: z.uuid().nullable(),
  cancel_reason: z.string().nullable(),
  is_trial: z.boolean(),
  is_makeup: z.boolean(),
  is_rescheduled: z.boolean(),
  moved_from: at.nullish(),
  moved_to: at.nullish(),
  move_reason: z.string().nullish(),
  report: report.nullish(),
});
const totalKind = z.enum([
  'held',
  'late',
  'absent',
  'excused',
  'cancelled_by_teacher',
  'cancelled_by_admin',
  'rescheduled',
  'unmarked',
]);
const INSTALLED = z.strictObject({
  month: z.string(),
  months: z.array(z.string()),
  items: z.array(row),
  totals: z.record(totalKind, z.int().min(0)),
  mine: z.boolean(),
});

const ID = '11111111-1111-4111-8111-111111111111';
const answer = {
  month: '2026-11',
  months: ['2026-11'],
  items: [
    {
      lesson_id: ID,
      starts_at: '2026-11-01T10:00:00.000Z',
      duration_min: 30,
      teacher_name: 'معلمة',
      status: 'completed',
      attendance: 'late',
      kind: 'present',
      report_sent: true,
      report_id: ID,
      cancel_reason: null,
      is_trial: false,
      is_makeup: false,
      is_rescheduled: true,
      moved_from: '2026-10-31T10:00:00.000Z',
      moved_to: null,
      move_reason: 'سفر',
      report: {
        status: 'submitted',
        submitted_at: '2026-11-01T11:00:00.000Z',
        sent_at: null,
        can_edit: true,
        edit_until: '2026-11-01T12:00:00.000Z',
      },
    },
  ],
  totals: {
    held: 1,
    late: 1,
    absent: 0,
    excused: 0,
    cancelled_by_teacher: 0,
    cancelled_by_admin: 0,
    rescheduled: 0,
    unmarked: 0,
  },
  mine: true,
};

describe('the month table between an api and an app of different age', () => {
  it('an installed app reads what the api sends today', () => {
    expect(INSTALLED.parse(studentAttendanceTableSchema.parse(answer))).toEqual(answer);
  });

  it('reads an answer that has grown', () => {
    const later = grownAnswer(answer, ['totals']);
    expect(studentAttendanceTableSchema.parse(later)).toEqual(answer);
  });
});
