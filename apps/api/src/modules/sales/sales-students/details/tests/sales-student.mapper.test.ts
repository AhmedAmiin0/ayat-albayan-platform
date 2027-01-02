import { describe, expect, it } from 'vitest';
import type { HistoryBundle } from '@/modules/sales/sales';
import { toStudentDetails } from '@/modules/sales/sales-students/details/sales-student.mapper';
import type { DetailsStudentRow } from '@/modules/sales/sales-students/shared/sales-student.repo';

const student = { id: 's1', code: null, name: 'ياسمين', status: 'trial', program: 'quran', teacher: null, guardian: null } as DetailsStudentRow;
const sub = (id: string, status: string, starts_on: string) => ({ id, package: '8', status, starts_on, renews_on: null, lessons_total: 8, created_at: `${starts_on}T00:00:00Z` });
const history = (subs: ReturnType<typeof sub>[]) =>
  ({ student: { id: 's1', code: null, name: 'ياسمين' }, subscriptions: subs, balances: [], payments: [], audit: [] }) as unknown as HistoryBundle;
const parts = (h: HistoryBundle | null) => ({ student, history: h, lessons: [], reports: { items: [], total: 0 }, schedule: { student_tz: 'Africa/Cairo', weekly: [], upcoming: [] }, trial: [], mine: true });

describe('toStudentDetails', () => {
  it('current = the newest active subscription, else the newest one', () => {
    const active = toStudentDetails(parts(history([sub('a', 'active', '2026-08-01'), sub('b', 'unpaid', '2026-10-01')])));
    expect(active.subscriptions.map((s) => s.id)).toEqual(['b', 'a']);
    expect(active.current_id).toBe('a');
    expect(toStudentDetails(parts(history([sub('a', 'expired', '2026-08-01'), sub('b', 'unpaid', '2026-10-01')]))).current_id).toBe('b');
  });

  it('a cancelled package is listed («ملغاة») but never current, and has nothing left (owner 2026-10-28)', () => {
    const d = toStudentDetails(parts(history([sub('a', 'unpaid', '2026-08-01'), sub('x', 'cancelled', '2026-10-01')])));
    expect(d.subscriptions.map((s) => s.id)).toEqual(['x', 'a']);
    expect(d.current_id).toBe('a');
    expect(d.subscriptions[0]).toMatchObject({ status: 'cancelled', lessons_remaining: 0 });
    expect(toStudentDetails(parts(history([sub('x', 'cancelled', '2026-10-01')]))).current_id).toBeNull();
  });

  it('a student with no subscription (a trial): empty list, no current, zero totals, code never null', () => {
    const d = toStudentDetails(parts(null));
    expect(d).toMatchObject({ subscriptions: [], current_id: null, attendance: { items: [], totals: { present: 0, absent: 0 } } });
    expect(d.student).toEqual({ id: 's1', code: '', name: 'ياسمين', status: 'trial', program: 'quran', teacher_name: null, guardian_phone: null });
    const withPhone = toStudentDetails({ ...parts(null), student: { ...student, guardian: { phone_e164: '+201001112223' } } });
    expect(withPhone.student.guardian_phone).toBe('+201001112223');
  });

  it('lessons used / left fall back to the total when the balance view has no row', () => {
    expect(toStudentDetails(parts(history([sub('a', 'active', '2026-08-01')]))).subscriptions[0]).toMatchObject({ lessons_used: 0, lessons_remaining: 8 });
  });

  it('not hers: the same subscriptions, current and reports as hers (owner 2026-10-30), `mine` false', () => {
    const report = { id: 'r1' } as never;
    const trial = [{ lesson_id: 't1', starts_at: '2026-10-20T15:00:00.000Z', status: 'completed' as const, outcome: 'attended' as const, teacher_name: null }];
    const d = toStudentDetails({ ...parts(history([sub('a', 'active', '2026-08-01')])), reports: { items: [report], total: 1 }, trial, mine: false });
    expect(d).toMatchObject({ mine: false, subscriptions: [{ id: 'a' }], current_id: 'a', reports: { items: [report], total: 1 }, trial });
    expect(toStudentDetails(parts(null)).mine).toBe(true);
  });

  it('a shared lesson closed by the other family’s report: not recorded, never attended', () => {
    const everybody = [
      { attendance: null, student: { guardian_id: 'g1' } },
      { attendance: 'on_time' as const, student: { guardian_id: 'g2' } },
    ];
    const at = { starts_at: '2026-10-20T15:00:00Z', status: 'completed' as const };
    const own = [{ student_id: 's1', attendance: null }];
    const lessons = [{ id: 'l1', ...at, lesson_students: own, everybody }];
    const { attendance } = toStudentDetails({ ...parts(null), lessons });
    expect(attendance.items.map((d) => d.kind)).toEqual(['unmarked']);
    expect(attendance.totals).toMatchObject({ present: 0, unmarked: 1 });
  });
});
