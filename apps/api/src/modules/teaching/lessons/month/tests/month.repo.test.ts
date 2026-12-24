import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { MonthRepo } from '@/modules/teaching/lessons/month/month.repo';

const WINDOW = { from: new Date('2026-11-27T21:00:00Z'), to: new Date('2027-01-01T21:00:00Z') };

describe('MonthRepo', () => {
  it('reads the lessons starting in the window with a short whitelist', async () => {
    const { db, calls } = fakeDb({ lessons: [{ data: [] }] });
    await new MonthRepo(db).lessons({ ...WINDOW, teacherId: 't1' });
    const select = String(calls.find((c) => c.method === 'select')?.args[0]);
    expect(select).not.toMatch(/meeting_link|reason|attendance|note|price/);
    expect(calls.filter((c) => c.method !== 'select').map((c) => [c.method, c.args])).toEqual([
      ['gte', ['starts_at', '2026-11-27T21:00:00.000Z']],
      ['lt', ['starts_at', '2027-01-01T21:00:00.000Z']],
      ['eq', ['teacher_id', 't1']],
      ['order', ['starts_at']],
      ['order', ['id']],
      ['range', [0, 999]],
    ]);
  });

  it('reads the teachers by name, one with a teacher filter', async () => {
    const { db, calls } = fakeDb({ teachers: [{ data: [] }, { data: [] }] });
    const repo = new MonthRepo(db);
    await repo.teachers(WINDOW);
    await repo.teachers({ ...WINDOW, teacherId: 't1' });
    expect(calls.filter((c) => c.method === 'eq').map((c) => c.args)).toEqual([['id', 't1']]);
  });
});
