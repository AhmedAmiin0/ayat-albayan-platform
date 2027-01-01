import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { seatsLeftOut } from '@/common/db/testing/seats-left-out';
import { loadFamilyExtras } from './family-source';

const REPORT = { id: 'r1', student_id: 's1', content: { segments: [{ kind: 'new', surah: 67, from: 16, to: 22, grade: 'good' }] }, submitted_at: '2026-10-27T14:00:00Z' };
const STARTS = '2026-10-27T13:00:00Z';
const AT = { startsAt: STARTS, now: new Date('2026-10-27T14:00:00Z'), seriesId: null };

describe('loadFamilyExtras — the v2 reads of the family report', () => {
  it('reads the student’s other submitted v2 reports up to this one, and the next open lesson', async () => {
    const { db, calls } = fakeDb({
      lesson_reports: [{ data: [{ content: { segments: [{ kind: 'new', surah: 67, from: 1, to: 15, grade: 'good' }] } }, { content: 'broken' }] }],
      lessons: [{ data: { starts_at: '2026-10-29T13:00:00Z' } }],
    });
    const out = await loadFamilyExtras(db, REPORT, AT);
    expect(out.history).toEqual([{ surah: 67, from: 1, to: 15 }]);
    expect(out.content.segments).toHaveLength(1);
    expect(out.nextLessonAt).toBe('2026-10-29T13:00:00Z');
    const on = (table: string, method: string) =>
      calls.filter((c) => c.table === table && c.method === method).map((c) => c.args);
    expect(on('lesson_reports', 'eq')).toEqual([
      ['lesson_students.lessons.package_rule.counted_on', 'package'],
      ['student_id', 's1'],
      ['form_version', 2],
      ['status', 'submitted'],
    ]);
    expect(on('lesson_reports', 'neq')).toEqual([['id', 'r1']]);
    expect(on('lesson_reports', 'lte')).toEqual([['submitted_at', REPORT.submitted_at]]);
    expect(on('lessons', 'gt')).toEqual([['starts_at', '2026-10-27T14:00:00.000Z']]);
    expect(on('lessons', 'in')).toEqual([['status', ['scheduled', 'confirmed']]]);
  });

  it('nothing booked → no next lesson; a read error fails the render (the job retries)', async () => {
    const none = fakeDb({ lesson_reports: [{ data: [] }], lessons: [{ data: null }] });
    expect((await loadFamilyExtras(none.db, REPORT, AT)).nextLessonAt).toBeNull();
    const bad = fakeDb({ lesson_reports: [{ error: { message: 'down' } }], lessons: [{ data: null }] });
    await expect(loadFamilyExtras(bad.db, REPORT, AT)).rejects.toThrow('v2 history read failed');
  });

  it('«الحلقة القادمة» starts after this lesson and after now: a late report never names a past lesson', async () => {
    const late = fakeDb({ lesson_reports: [{ data: [] }], lessons: [{ data: null }] });
    await loadFamilyExtras(late.db, REPORT, { ...AT, now: new Date('2026-11-05T09:00:00Z') });
    const early = fakeDb({ lesson_reports: [{ data: [] }], lessons: [{ data: null }] });
    await loadFamilyExtras(early.db, REPORT, { ...AT, startsAt: '2026-10-27T13:00:00+00:00', now: new Date('2026-10-27T12:00:00Z') });
    const gt = (c: typeof late.calls) => c.filter((x) => x.table === 'lessons' && x.method === 'gt').map((x) => x.args);
    expect(gt(late.calls)).toEqual([['starts_at', '2026-11-05T09:00:00.000Z']]);
    expect(gt(early.calls)).toEqual([['starts_at', '2026-10-27T13:00:00.000Z']]);
  });

  const nothing = () => fakeDb({ lesson_reports: [{ data: [] }], lessons: [{ data: null }] });
  const eqs = (f: ReturnType<typeof nothing>, table: string) =>
    f.calls.filter((c) => c.table === table && c.method === 'eq').map((c) => c.args);

  it('a private report tells nothing of a group course the student is in', async () => {
    const f = nothing();
    await loadFamilyExtras(f.db, REPORT, AT);
    expect(seatsLeftOut(f, 'lesson_reports', 'lesson_students.lessons.')).toBe(true);
    expect(seatsLeftOut(f, 'lessons')).toBe(true);
  });

  it('a report of a group course tells only of that course', async () => {
    const f = nothing();
    await loadFamilyExtras(f.db, REPORT, { ...AT, seriesId: 'g1' });
    expect(eqs(f, 'lesson_reports')).toContainEqual(['lesson_students.lessons.rule.series_id', 'g1']);
    expect(eqs(f, 'lessons')).toContainEqual(['rule.series_id', 'g1']);
    const selects = f.calls.filter((c) => c.method === 'select').map((c) => String(c.args[0]));
    expect(selects).toHaveLength(2);
    for (const select of selects)
      expect(select).toContain('rule:schedule_rules!lessons_rule_id_fkey!inner()');
  });
});
