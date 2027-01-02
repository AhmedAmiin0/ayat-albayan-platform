import { describe, expect, it } from 'vitest';
import { IN_CHUNK } from '@/common/db/read-all';
import { fakeDb } from '@/common/db/testing/fake-db';
import { seatsLeftOut } from '@/common/db/testing/seats-left-out';
import { StudentAttendanceRepo } from '@/modules/sales/sales-students/attendance/student-attendance.repo';

const SECRET = /meeting|link|notes|price|amount|subscription|\*/;

describe('StudentAttendanceQueries (whitelisted selects)', () => {
  it('lessons: the student\'s lessons in [from, to), newest first; no link, notes or money column', async () => {
    const f = fakeDb({ lessons: [{ data: [] }] });
    const from = new Date('2026-09-30T21:00:00Z');
    const to = new Date('2026-10-28T10:00:00Z');
    await new StudentAttendanceRepo(f.db).lessons('s1', { from, to });
    expect(f.argsOf('lessons', 'eq')).toEqual(['own.student_id', 's1']);
    expect(f.argsOf('lessons', 'gte')).toEqual(['starts_at', from.toISOString()]);
    expect(f.argsOf('lessons', 'lt')).toEqual(['starts_at', to.toISOString()]);
    expect(f.argsOf('lessons', 'order')).toEqual(['starts_at', { ascending: false }]);
    const select = String(f.argsOf('lessons', 'select')?.[0]);
    expect(select).toContain('own:lesson_students!inner(student_id, attendance, chargeable, counted)');
    expect(select).toContain(
      'everybody:lesson_students(student_id, attendance, student:students(guardian_id))',
    );
    expect(select).not.toMatch(SECRET);
  });

  it('lessons: her teacher_id, the move embeds and the rule\'s last day and zone (docs/47)', async () => {
    const f = fakeDb({ lessons: [{ data: [] }] });
    const w = { from: new Date(0), to: new Date(1), teacherId: 't1' };
    await new StudentAttendanceRepo(f.db).lessons('s1', w);
    const select = String(f.argsOf('lessons', 'select')?.[0]);
    expect(select).toContain('teacher_id, starts_at');
    expect(select).toContain('time_edit_was');
    expect(select).toContain('moved_from:rescheduled_from_id(starts_at, cancel_reason, teacher_id)');
    expect(select).toContain('moved_to:lessons!rescheduled_from_id(starts_at)');
    expect(select).toContain('rule:schedule_rules!lessons_rule_id_fkey(package, ends_on, tz)');
    expect(select).not.toContain('time_edit_reason');
    const eqs = f.calls.filter((c) => c.method === 'eq').map((c) => c.args);
    expect(eqs).toContainEqual(['teacher_id', 't1']);
  });

  it('starts: when each lesson before now started', async () => {
    const f = fakeDb({ lessons: [{ data: [{ starts_at: '2026-10-01T10:00:00Z' }] }] });
    expect(await new StudentAttendanceRepo(f.db).starts('s1', new Date('2026-10-28T10:00:00Z'))).toEqual(['2026-10-01T10:00:00Z']);
    expect(f.argsOf('lessons', 'lt')).toEqual(['starts_at', '2026-10-28T10:00:00.000Z']);
  });

  it('a lesson of a group course is neither in the month nor in the months to pick', async () => {
    const month = fakeDb({ lessons: [{ data: [] }] });
    const w = { from: new Date(0), to: new Date(1), teacherId: 't1' };
    await new StudentAttendanceRepo(month.db).lessons('s1', w);
    expect(seatsLeftOut(month, 'lessons')).toBe(true);
    const months = fakeDb({ lessons: [{ data: [] }] });
    await new StudentAttendanceRepo(months.db).starts('s1', new Date(1));
    expect(seatsLeftOut(months, 'lessons')).toBe(true);
  });

  it('reports: submitted reports of these lessons only (ids, nothing of the content); none asked, none read', async () => {
    const row = { id: 'r1', lesson_id: 'l1', submitted_at: null, sent_at: null };
    const f = fakeDb({ lesson_reports: [{ data: [row] }] });
    expect(await new StudentAttendanceRepo(f.db).reports('s1', ['l1'])).toEqual([row]);
    expect(f.argsOf('lesson_reports', 'select')).toEqual(['id, lesson_id, submitted_at, sent_at']);
    expect(f.argsOf('lesson_reports', 'eq')).toEqual(['student_id', 's1']);
    expect(f.argsOf('lesson_reports', 'in')).toEqual(['lesson_id', ['l1']]);
    const none = fakeDb({});
    expect(await new StudentAttendanceRepo(none.db).reports('s1', [])).toEqual([]);
    expect(none.calls).toEqual([]);
  });

  it('reportsLeft: the other students of these lessons without a submitted report', async () => {
    const left = { lesson_id: 'l1', student: { id: 's2', name: 'آية' } };
    const f = fakeDb({ lesson_students: [{ data: [left] }] });
    expect(await new StudentAttendanceRepo(f.db).reportsLeft('s1', ['l1'])).toEqual([left]);
    const asked = f.calls.filter((c) => ['in', 'neq', 'eq', 'is'].includes(c.method));
    expect(asked.map((c) => [c.method, ...c.args])).toEqual(
      expect.arrayContaining([
        ['in', 'lesson_id', ['l1']],
        ['neq', 'student_id', 's1'],
        ['eq', 'lesson_reports.status', 'submitted'],
        ['is', 'lesson_reports', null],
      ]),
    );
    const none = fakeDb({});
    expect(await new StudentAttendanceRepo(none.db).reportsLeft('s1', [])).toEqual([]);
    expect(none.calls).toEqual([]);
  });

  it('exists: true for a student row, false without one; a database error becomes an error', async () => {
    expect(await new StudentAttendanceRepo(fakeDb({ students: [{ data: { id: 's1' } }] }).db).exists('s1')).toBe(true);
    expect(await new StudentAttendanceRepo(fakeDb({ students: [{ data: null }] }).db).exists('s1')).toBe(false);
    const broken = fakeDb({ lessons: [{ error: { message: 'boom' } }] });
    await expect(new StudentAttendanceRepo(broken.db).starts('s1', new Date())).rejects.toThrow(/boom/);
  });
});

describe('StudentAttendanceRepo.reports: a long lesson list', () => {
  it('reads the lesson ids in IN_CHUNK requests, rows in chunk order', async () => {
    const ids = Array.from({ length: IN_CHUNK + 20 }, (_, i) => `l${i}`);
    const f = fakeDb({ lesson_reports: [{ data: [{ id: 'r1' }] }, { data: [{ id: 'r2' }] }] });
    const out = await new StudentAttendanceRepo(f.db).reports('s1', ids);
    const sent = f.calls.filter((c) => c.method === 'in').map((c) => c.args[1]);
    expect(sent).toEqual([ids.slice(0, IN_CHUNK), ids.slice(IN_CHUNK)]);
    expect(out.map((r) => r.id)).toEqual(['r1', 'r2']);
  });
});
