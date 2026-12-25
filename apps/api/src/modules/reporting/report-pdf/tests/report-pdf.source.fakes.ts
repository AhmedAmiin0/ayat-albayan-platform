import type { FakeResult } from '@/common/db/testing/fake-db';

export const sourceReport = {
  id: 'r1',
  lesson_id: 'l1',
  student_id: 's1',
  teacher_id: 't1',
  attendance: 'late',
  version: 1,
};

/** What ReportPdfSource.load reads for this report, table by table. */
export function sourceTables(
  over: Record<string, FakeResult[]> = {},
): Record<string, FakeResult[]> {
  return {
    lesson_reports: [{ data: sourceReport }],
    lessons: [
      { data: { starts_at: '2026-09-29T14:00:00+00:00', ends_at: '2026-09-29T15:00:00+00:00' } },
    ],
    students: [
      {
        data: {
          name: 'سلمى',
          code: 'AB-0183',
          program: 'quran',
          guardians: { id: 'g1', phone_e164: '+966551234567', tz: 'Asia/Riyadh' },
        },
      },
    ],
    teachers: [{ data: { display_name_ar: 'هدى' } }],
    v_lesson_sequence: [{ data: null }],
    v_package_lessons: [{ data: { n: 6 } }],
    subscriptions: [
      {
        data: [
          {
            id: 'p1',
            lessons_total: 8,
            starts_on: '2026-09-01',
            created_at: '2026-09-01T08:00:00Z',
          },
        ],
      },
    ],
    lesson_students: [{ count: 4 }],
    ...over,
  };
}
