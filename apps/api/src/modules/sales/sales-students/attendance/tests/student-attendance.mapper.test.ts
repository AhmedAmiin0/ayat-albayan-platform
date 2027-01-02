import { describe, expect, it } from 'vitest';
import { attendanceWindow, monthsOf, toAttendanceTable, upcomingRows } from '@/modules/sales/sales-students/attendance/student-attendance.mapper';
import { HELD_REPORT, lessonRow, MOVED_TO, NOW, octoberLessons } from '@/modules/sales/sales-students/attendance/student-attendance.fakes';

const input = { month: '2026-10', reports: [HELD_REPORT], starts: [], mine: true };
const table = () => toAttendanceTable({ ...input, lessons: octoberLessons() }, NOW);

describe('attendanceWindow', () => {
  it('a past month: its whole Riyadh bounds', () => {
    expect(attendanceWindow('2026-09', NOW)).toEqual({ from: new Date('2026-08-31T21:00:00Z'), to: new Date('2026-09-30T21:00:00Z') });
  });

  it('the current month stops at now (only lessons that started)', () => {
    expect(attendanceWindow('2026-10', NOW)).toEqual({ from: new Date('2026-09-30T21:00:00Z'), to: NOW });
  });
});

describe('monthsOf', () => {
  it('the months of every start in Riyadh and the current one, newest first, each once', () => {
    expect(monthsOf(['2026-10-01T10:00:00Z', '2026-09-30T21:30:00Z', '2026-08-31T20:00:00Z'], NOW)).toEqual(['2026-10', '2026-08']);
    expect(monthsOf([], NOW)).toEqual(['2026-10']);
  });
});

describe('toAttendanceTable', () => {
  it('only lessons that started, newest first, with duration, teacher, status and the report', () => {
    const t = table();
    expect(t.items.map((r) => r.lesson_id)).toEqual(['held', 'late', 'absent', 'excused', 'byTeacher', 'byAdmin', 'moved', 'trial']);
    expect(t.items[0]).toEqual({
      lesson_id: 'held', starts_at: '2026-10-27T15:00:00.000Z', duration_min: 30, teacher_name: 'أبرار', status: 'completed', attendance: 'on_time',
      kind: 'present', report_sent: true, report_id: 'rep-held', cancel_reason: null, is_trial: false, is_makeup: false, is_rescheduled: false,
      moved_from: null, moved_to: null, move_reason: null,
    });
    expect(t.items.every((r) => !('report' in r))).toBe(true);
  });

  it('the totals of every kind, late on top of held', () => {
    expect(table().totals).toEqual({
      held: 3, late: 1, absent: 1, excused: 1, cancelled_by_teacher: 1, cancelled_by_admin: 1, rescheduled: 1, unmarked: 0,
    });
  });

  it('tags a trial, a makeup and a moved-in lesson; a moved lesson has no kind', () => {
    const byId = new Map(table().items.map((r) => [r.lesson_id, r]));
    expect(byId.get('trial')).toMatchObject({ is_trial: true, is_rescheduled: true });
    expect(byId.get('late')).toMatchObject({ is_makeup: true, kind: 'present', attendance: 'late' });
    expect(byId.get('moved')?.kind).toBeNull();
  });

  it('a moved lesson: where it went and why (the reason is never its cancel reason)', () => {
    const moved = table().items.find((r) => r.lesson_id === 'moved');
    const to = new Date(MOVED_TO).toISOString();
    expect(moved).toMatchObject({ moved_to: to, move_reason: 'طلب الأسرة', cancel_reason: null });
  });

  it('the cancel reason only on a cancelled lesson', () => {
    const reasons = table().items.filter((r) => r.cancel_reason).map((r) => [r.lesson_id, r.cancel_reason]);
    expect(reasons).toEqual([['byTeacher', 'سفر المعلمة'], ['byAdmin', 'عطلة']]);
  });

  it('an imported free lesson (no rule, not chargeable) is a trial', () => {
    const row = lessonRow('imp', '2026-10-02T10:00:00Z', {
      rule_id: null,
      rule: null,
      own: [{ student_id: 's', attendance: null, chargeable: false, counted: true }],
    });
    const t = toAttendanceTable(
      { month: '2026-10', lessons: [row], reports: [], starts: [], mine: false },
      NOW,
    );
    expect([t.items[0]?.is_trial, t.mine]).toEqual([true, false]);
  });

  it('not hers: the report reads as sent and opens too (owner 2026-10-30)', () => {
    const t = toAttendanceTable({ ...input, lessons: octoberLessons(), mine: false }, NOW);
    expect([t.items[0]?.report_sent, t.items[0]?.report_id, t.mine]).toEqual([true, 'rep-held', false]);
  });

  it('never a price, a link or notes', () => {
    expect(JSON.stringify(table())).not.toMatch(/meet|secret|notes|price|290|سر"/);
  });
});

describe('a number typed into a cancel or move text', () => {
  // Synthetic (the repo is public).
  const TYPED = 'سفر، وللتواصل 0100 000 0123';
  const READ = 'سفر، وللتواصل •••';
  const lessons = [
    lessonRow('off', '2026-10-13T15:00:00Z', { status: 'cancelled_by_admin', cancel_reason: TYPED }),
    lessonRow('gone', '2026-10-12T15:00:00Z', { status: 'rescheduled', cancel_reason: TYPED }),
  ];
  const texts = (reader?: 'teacher') =>
    toAttendanceTable({ ...input, lessons, ...(reader && { reader }) }, NOW).items.map((r) => [
      r.lesson_id, r.cancel_reason, r.move_reason,
    ]);

  it('the teacher reads the same texts without it, staff read them as written', () => {
    expect(texts('teacher')).toEqual([['off', READ, null], ['gone', null, READ]]);
    expect(texts()).toEqual([['off', TYPED, null], ['gone', null, TYPED]]);
  });

  it('a meeting link in a reason stays whole for her, in the table and in the head', () => {
    const cancel_reason = 'انقطع النت، نكمل على https://zoom.us/j/81234567890?pwd=abc';
    const linked = lessons.map((l) => ({ ...l, cancel_reason }));
    const table = toAttendanceTable({ ...input, lessons: linked, reader: 'teacher' }, NOW).items;
    for (const row of [...table, ...upcomingRows(linked)])
      expect(row.cancel_reason ?? row.move_reason).toBe(cancel_reason);
  });

  it('the head of her file is masked too', () => {
    const shown = upcomingRows(lessons).map((r) => r.cancel_reason ?? r.move_reason);
    expect(shown).toEqual([READ, READ]);
  });
});

describe('upcomingRows (the file head, docs/47)', () => {
  it('oldest first, no kind and no report; a cancel reason as the teacher reads it', () => {
    const rows = upcomingRows([
      lessonRow('b', '2026-11-03T15:00:00Z', { status: 'scheduled' }),
      lessonRow('a', '2026-11-01T15:00:00Z', { status: 'cancelled_by_admin', cancel_reason: 'عطلة' }),
    ]);
    expect(rows.map((r) => [r.lesson_id, r.kind, r.cancel_reason])).toEqual([
      ['a', null, 'عطلة'],
      ['b', null, null],
    ]);
    expect(rows.every((r) => !('report' in r))).toBe(true);
  });
});

describe('a lesson two families share, where only the other child was reported on', () => {
  const seat = (guardian_id: string, attendance: 'on_time' | null) => ({
    attendance,
    student: { guardian_id },
  });
  const everybody = [seat('g1', null), seat('g2', 'on_time')];
  const shared = lessonRow('shared', '2026-10-27T15:00:00Z', { everybody });

  it('the row and the totals say nothing was recorded, never that the child came', () => {
    const t = toAttendanceTable({ ...input, reports: [], lessons: [shared] }, NOW);
    expect(t.items[0]).toMatchObject({ kind: 'unmarked', attendance: null, report_sent: false });
    expect(t.totals).toMatchObject({ held: 0, unmarked: 1 });
    expect(JSON.stringify(t)).not.toContain('g2');
  });

  it('her own table says the same when the other child came late', () => {
    const late = { ...shared, status: 'late' as const };
    const t = toAttendanceTable({ ...input, reports: [], lessons: [late], reader: 'teacher' }, NOW);
    expect(t.items[0]?.kind).toBe('unmarked');
  });
});
