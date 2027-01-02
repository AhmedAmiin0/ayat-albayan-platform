import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { MAX_ROWS } from '@/common/db/read-all';
import { aVisit, bothIn } from '@/modules/teaching/lessons/auto-held/seat/testing';
import { AutoHeldRepo } from '@/modules/teaching/lessons/auto-held/auto-held.repo';

describe('AutoHeldRepo', () => {
  it('openEnded: open lessons whose end is in the window, oldest first', async () => {
    const f = fakeDb({ lessons: [{ data: [] }] });
    const from = new Date('2026-10-19T12:00:00Z');
    const until = new Date('2026-11-02T11:30:00Z');
    await new AutoHeldRepo(f.db).openEnded({ from, until });
    expect(f.argsOf('lessons', 'in')).toEqual(['status', ['scheduled', 'confirmed']]);
    const args = (m: string) => f.calls.filter((c) => c.method === m).map((c) => c.args);
    expect(args('gte')).toEqual([
      ['starts_at', '2026-10-18T12:00:00.000Z'],
      ['ends_at', from.toISOString()],
    ]);
    expect(args('lte')).toEqual([
      ['starts_at', until.toISOString()],
      ['ends_at', until.toISOString()],
    ]);
  });

  it('correctable: auto-held by the job and no submitted report since', async () => {
    const f = fakeDb({
      audit_log: [{ data: [{ entity_id: 'a' }, { entity_id: 'b' }] }],
      lesson_reports: [{ data: [{ lesson_id: 'b' }] }],
    });
    expect([...(await new AutoHeldRepo(f.db).correctable(['a', 'b', 'c']))]).toEqual(['a']);
    expect(f.argsOf('audit_log', 'eq')).toEqual(['entity', 'lessons']);
    expect(
      f.calls.filter((c) => c.table === 'audit_log' && c.method === 'in').map((c) => c.args),
    ).toContainEqual(['after->>reason', ['auto_held', 'auto_no_show', 'outcome_correction']]);
    expect(
      f.calls.filter((c) => c.table === 'lesson_reports' && c.method === 'eq').map((c) => c.args),
    ).toContainEqual(['status', 'submitted']);
  });

  it('correctable: no ids, no read', async () => {
    const f = fakeDb({});
    expect((await new AutoHeldRepo(f.db).correctable([])).size).toBe(0);
    expect(f.trips).toEqual([]);
  });

  it('packages: every package row of the students', async () => {
    const f = fakeDb({
      subscriptions: [{ data: [{ student_id: 's1', starts_on: '2026-10-01', status: 'active' }] }],
    });
    expect(await new AutoHeldRepo(f.db).packages(['s1'])).toHaveLength(1);
    expect(f.argsOf('subscriptions', 'in')).toEqual(['student_id', ['s1']]);
  });

  it('openEnded reads what each lesson counts on', async () => {
    const f = fakeDb({ lessons: [{ data: [] }] });
    await new AutoHeldRepo(f.db).openEnded({ from: new Date(0), until: new Date(1) });
    const select = String(f.argsOf('lessons', 'select')?.[0]);
    expect(select).toContain('lessons_rule_id_fkey(counted_on)');
    expect(select).toContain('lesson_students(student_id, counted, attendance,');
    expect(select).toContain('report:lesson_reports(status)');
  });

  it('seatVisits: who was let into these rooms, stamped or not; no ids, no read', async () => {
    const f = fakeDb({ classroom_participants: [{ data: bothIn('l1') }] });
    expect(await new AutoHeldRepo(f.db).seatVisits(['l1'])).toHaveLength(2);
    expect(f.argsOf('classroom_participants', 'in')).toEqual(['lesson_id', ['l1']]);
    expect(f.calls.some((c) => c.method === 'not')).toBe(false);
    const none = fakeDb({});
    expect(await new AutoHeldRepo(none.db).seatVisits([])).toEqual([]);
    expect(none.trips).toEqual([]);
  });

  it('seatVisits: reads on past the longest answer, in one fixed order', async () => {
    const full = Array.from({ length: MAX_ROWS }, () => aVisit('l1'));
    const f = fakeDb({ classroom_participants: [{ data: full }, { data: bothIn('l1') }] });
    expect(await new AutoHeldRepo(f.db).seatVisits(['l1'])).toHaveLength(MAX_ROWS + 2);
    const args = (m: string) => f.calls.filter((c) => c.method === m).map((c) => c.args);
    expect(args('order').slice(0, 2)).toEqual([['lesson_id'], ['id']]);
    expect(args('range')).toEqual([
      [0, MAX_ROWS - 1],
      [MAX_ROWS, 2 * MAX_ROWS - 1],
    ]);
  });
});
