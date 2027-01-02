import { lessonStatusStyle } from '@ab/money';
import { t } from '@ab/mobile-kit';
import { ATTENDANCE_STYLE } from '@/sales/sales/student/attendance-text';
import { lessonStatusText } from '@/core/ui/feedback/lesson-status';
import { attendancePath } from './attendance-log-api';
import { COLUMNS, reportColumn } from './AttendanceLogRow';
import {
  cancelLine,
  dayDateOf,
  monthOf,
  moveLines,
  reportCell,
  rowChip,
  rowTags,
  totalsItems,
} from './attendance-log-text';
import { logRow, logTable } from './fixtures';

const w = t.sales.student.log;
const on = lessonStatusText(true);

test('the totals in the owner\'s order; both cancellations count as «ألغيت»', () => {
  const totals = { ...logTable().totals, cancelled_by_admin: 2, rescheduled: 1 };
  expect(totalsItems(totals).map((i) => [i.label, i.n])).toEqual([
    [w.totals.held, 2],
    [w.totals.absent, 0],
    [w.totals.excused, 0],
    [w.totals.late, 1],
    [w.totals.cancelled, 3],
    [w.totals.rescheduled, 1],
  ]);
});

test("the chip: the student's day as «الحضور» says it; a cancelled or moved lesson by its status", () => {
  expect(rowChip(logRow(), on)).toEqual({
    ...ATTENDANCE_STYLE.present,
    label: t.sales.student.kind.present,
  });
  expect(rowChip(logRow({ kind: 'absent' }), on)).toEqual({
    ...ATTENDANCE_STYLE.absent,
    label: t.sales.student.kind.absent,
  });
  expect(rowChip(logRow({ kind: 'cancelled', status: 'cancelled_by_admin' }), on)).toEqual({
    ...lessonStatusStyle.cancelled_by_admin, label: t.enums.lessonStatus.cancelled_by_admin,
  });
  expect(rowChip(logRow({ kind: null, status: 'rescheduled' }), on).label).toBe(t.enums.lessonStatus.rescheduled);
});

test('tags: trial, makeup, moved-in and late, only those that apply', () => {
  expect(rowTags(logRow())).toEqual([]);
  expect(rowTags(logRow({ is_trial: true, is_makeup: true, is_rescheduled: true, attendance: 'late' }))).toEqual([w.trial, w.makeup, w.moved, w.late]);
  expect(rowTags(logRow({ kind: 'absent', attendance: 'late' }))).toEqual([]);
});

test('the cancel reason as a line, none without one', () => {
  expect(cancelLine(logRow({ cancel_reason: 'عطلة' }))).toBe(w.cancelReason.replace('{reason}', 'عطلة'));
  expect(cancelLine(logRow())).toBeNull();
});

test('the Riyadh day: 21:30 UTC on the 31st is already the 1st in Riyadh; months name the year', () => {
  expect(dayDateOf('2026-10-31T21:30:00Z', 'Asia/Riyadh').replace(/\u200f/g, '')).toContain('1/11');
  expect(monthOf('2026-10')).toContain('2026');
});

test('the API: sales\' route in the sales tree, the admin\'s student route elsewhere', () => {
  expect(attendancePath('/sales', 's1')).toBe('/sales/students/s1/attendance');
  expect(attendancePath('', 's1')).toBe('/students/s1/attendance');
});

test('a scheduled lesson with no confirmation required reads «مجدولة», never «يحتاج تأكيد»', () => {
  const row = logRow({ kind: null, status: 'scheduled' });
  expect(rowChip(row, lessonStatusText(false)).label).toBe(t.lessons.noConfirm.scheduled);
  expect(rowChip(row, on).label).toBe(t.enums.lessonStatus.scheduled);
});

test('docs/47 move lines: new time, old time, reason; none from an old API', () => {
  const row = logRow({ moved_to: '2026-10-28T15:00:00Z', move_reason: 'سفر' });
  const lines = moveLines(row, 'Asia/Riyadh', '24');
  expect(lines).toHaveLength(2);
  expect(lines[0]).toContain(w.movedTo.split('{')[0]);
  expect(lines[1]).toBe(w.moveReason.replace('{reason}', 'سفر'));
  expect(moveLines(logRow({ moved_from: '2026-10-26T15:00:00Z' }), 'UTC', '24')[0]).toContain(
    w.movedFrom.split('{')[0],
  );
  expect(moveLines(logRow(), 'UTC', '24')).toEqual([]);
});

test('the report cell: sent / not sent for staff; her action word, or «—» for none', () => {
  expect(reportCell(logRow())).toEqual({ text: w.sent, active: true });
  expect(reportCell(logRow({ report_sent: false }))).toEqual({ text: w.notSent, active: false });
  expect(reportCell(logRow(), t.reports.edit)).toEqual({ text: t.reports.edit, active: true });
  expect(reportCell(logRow(), null)).toEqual({ text: '—', active: false });
});

test('the report column: the sales log keeps its width; the teacher\'s file widens it', () => {
  expect(reportColumn(false)).toBe(COLUMNS.report);
  expect(reportColumn(true).flex).toBeGreaterThan(COLUMNS.report.flex ?? 0);
});

test('a held lesson read as unmarked waits for this child’s own report; one never settled does not', () => {
  const unmarked = { kind: 'unmarked' as const, attendance: null };
  const awaited = { ...ATTENDANCE_STYLE.unmarked, label: w.awaited };
  expect(rowChip(logRow({ ...unmarked, status: 'completed' }), on)).toEqual(awaited);
  expect(rowChip(logRow({ ...unmarked, status: 'no_show' }), on)).toEqual(awaited);
  const open = rowChip(logRow({ ...unmarked, status: 'scheduled' }), on);
  expect(open.label).toBe(t.sales.student.kind.unmarked);
});

test('the teacher’s own rows, which carry her report beside them, keep «لم يُسجَّل»', () => {
  const hers = { kind: 'unmarked', attendance: null, status: 'completed', report: null } as const;
  expect(rowChip(logRow(hers), on).label).toBe(t.sales.student.kind.unmarked);
});
