import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { seatsLeftOut } from '@/common/db/testing/seats-left-out';
import { ReportPdfSource } from '@/modules/reporting/report-pdf/report-pdf.source';
import { sourceReport, sourceTables } from '@/modules/reporting/report-pdf/report-pdf.source.fakes';

const EPOCH = new Date(0);
const AT = { starts_at: '2026-09-29T14:00:00+00:00', ends_at: '2026-09-29T15:00:00+00:00' };
const SEAT = { package: null, counted_on: 'seat', series_id: 'g1' };

describe('ReportPdfSource — the report of a lesson of a group course', () => {
  it('a lesson of a group course carries its number in the series, no package', async () => {
    const { db, calls } = fakeDb(
      sourceTables({
        lessons: [{ data: { ...AT, rule: SEAT } }],
        v_package_lessons: [{ data: null }],
        v_series_lessons: [{ data: { n: 3 } }],
      }),
    );
    const src = await new ReportPdfSource(db).load('r1', EPOCH);
    expect(src).toMatchObject({ seq: 3, completedBefore: 0, packageN: null });
    expect(calls.some((c) => c.table === 'lesson_students')).toBe(false);
  });

  it('a lesson of a group course without a number counts no private lesson instead', async () => {
    const f = fakeDb(
      sourceTables({
        lessons: [{ data: { ...AT, rule: SEAT } }],
        v_series_lessons: [{ data: null }],
      }),
    );
    const src = await new ReportPdfSource(f.db).load('r1', EPOCH);
    expect(src).toMatchObject({ seq: null, completedBefore: 0 });
    expect(f.calls.some((c) => c.table === 'lesson_students')).toBe(false);
  });

  it('the family report reads on inside its own group, a private one outside every group', async () => {
    const content = { segments: [] };
    const readFor = async (rule: { counted_on: string; series_id: string | null }) => {
      const v2 = {
        ...sourceReport,
        attendance: 'on_time',
        form_version: 2,
        content,
        submitted_at: null,
      };
      const f = fakeDb(
        sourceTables({
          lesson_reports: [{ data: v2 }, { data: [] }],
          lessons: [{ data: { ...AT, rule: { package: null, ...rule } } }, { data: null }],
          v_series_lessons: [{ data: { n: 3 } }],
        }),
      );
      await new ReportPdfSource(f.db).load('r1', EPOCH);
      return f;
    };
    const eqs = (f: ReturnType<typeof fakeDb>, table: string) =>
      f.calls.filter((c) => c.table === table && c.method === 'eq').map((c) => c.args);

    const group = await readFor({ counted_on: 'seat', series_id: 'g1' });
    const series = 'rule.series_id';
    expect(eqs(group, 'lesson_reports')).toContainEqual([
      `lesson_students.lessons.${series}`,
      'g1',
    ]);
    expect(eqs(group, 'lessons')).toContainEqual([series, 'g1']);

    const own = await readFor({ counted_on: 'package', series_id: null });
    expect(seatsLeftOut(own, 'lesson_reports', 'lesson_students.lessons.')).toBe(true);
    expect(seatsLeftOut(own, 'lessons')).toBe(true);
  });
});
