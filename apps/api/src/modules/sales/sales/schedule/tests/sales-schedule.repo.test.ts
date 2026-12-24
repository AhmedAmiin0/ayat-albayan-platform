import { describe, expect, it } from 'vitest';
import { MAX_ROWS } from '@/common/db/read-all';
import { fakeDb } from '@/common/db/testing/fake-db';
import { SalesScheduleRepo } from '@/modules/sales/sales/schedule/sales-schedule.repo';

const FROM = new Date('2026-10-10T21:00:00.000Z');
const TO = new Date('2026-10-11T21:00:00.000Z');

describe('SalesScheduleQueries (whitelisted selects)', () => {
  it('overlapping: lessons overlapping the range, moved-away ones left out, by start; the link but no reason or money column', async () => {
    const f = fakeDb({ lessons: [{ data: [] }] });
    await new SalesScheduleRepo(f.db).overlapping({ from: FROM, to: TO });
    const select = String(f.argsOf('lessons', 'select')?.[0]);
    // The lesson's meeting_link and the teacher's meeting_mode, nothing else new.
    expect(select).toMatch(/^id, starts_at, ends_at, status, makeup_of_id, meeting_link, /);
    expect(select).toContain('teachers(id, display_name_ar, display_name_en, tz, meeting_mode)');
    expect(select).not.toContain('*');
    expect(select.replace(/meeting_link|meeting_mode/g, '')).not.toMatch(
      /meeting|link|reason|note|attendance|price|amount|chargeable|phone|rate/,
    );
    // A lesson running across midnight is in (it ends after `from`); the start bound is a day back.
    expect(f.argsOf('lessons', 'gt')).toEqual(['ends_at', FROM.toISOString()]);
    expect(f.argsOf('lessons', 'lt')).toEqual(['starts_at', TO.toISOString()]);
    expect(f.argsOf('lessons', 'gte')).toEqual(['starts_at', '2026-10-09T21:00:00.000Z']);
    expect(f.argsOf('lessons', 'neq')).toEqual(['status', 'rescheduled']);
    expect(f.argsOf('lessons', 'eq')).toBeUndefined();
  });

  it('overlapping with a teacher: filtered on teacher_id', async () => {
    const f = fakeDb({ lessons: [{ data: [] }] });
    await new SalesScheduleRepo(f.db).overlapping({ from: FROM, to: TO, teacherId: 'tc1' });
    expect(f.argsOf('lessons', 'eq')).toEqual(['teacher_id', 'tc1']);
  });

  it('overlapping: a window longer than one page keeps every lesson, in a total order', async () => {
    const page = (n: number, base: number) =>
      Array.from({ length: n }, (_, i) => ({ id: `l${base + i}` }));
    const f = fakeDb({ lessons: [{ data: page(MAX_ROWS, 0) }, { data: page(3, MAX_ROWS) }] });
    const out = await new SalesScheduleRepo(f.db).overlapping({ from: FROM, to: TO });
    expect(out).toHaveLength(MAX_ROWS + 3);
    expect(f.trips).toEqual(['lessons', 'lessons']);
    const ranges = f.calls.filter((c) => c.method === 'range').map((c) => c.args);
    expect(ranges).toEqual([
      [0, MAX_ROWS - 1],
      [MAX_ROWS, 2 * MAX_ROWS - 1],
    ]);
    const orders = f.calls.filter((c) => c.method === 'order').map((c) => c.args[0]);
    expect(orders.slice(0, 2)).toEqual(['starts_at', 'id']);
  });

  it('upcoming: open lessons only, students’ ids only', async () => {
    const f = fakeDb({ lessons: [{ data: [] }] });
    await new SalesScheduleRepo(f.db).upcoming({ from: FROM, to: TO });
    expect(f.argsOf('lessons', 'select')).toEqual(['starts_at, lesson_students(student_id)']);
    expect(f.argsOf('lessons', 'in')).toEqual(['status', ['scheduled', 'confirmed']]);
  });

  it('a database error becomes an error', async () => {
    const f = fakeDb({ lessons: [{ error: { message: 'boom' } }] });
    await expect(new SalesScheduleRepo(f.db).overlapping({ from: FROM, to: TO })).rejects.toThrow(
      /boom/,
    );
  });
});
