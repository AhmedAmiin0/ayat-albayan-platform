import { reportView, withSibling } from '@ab/shared/testing';
import type { ReportFormResponse } from '@ab/shared';
import { expect, it } from 'vitest';
import { changeReport, withReport } from './with-report';

const form: ReportFormResponse = withSibling({
  lesson: {
    id: 'l-1',
    starts_at: '2026-10-03T13:00:00.000Z',
    ends_at: '2026-10-03T13:45:00.000Z',
    status: 'scheduled',
    meeting_link: null,
    teacher: { id: 't-1', display_name_ar: 'T', tz: 'Africa/Cairo' },
  },
  entries: [
    {
      student: { id: 's-1', code: 'AB-0001', name: 'S', tz: 'Asia/Riyadh', program: 'quran' },
      lesson_no: 1,
      package: null,
      report: reportView(),
    },
  ],
  submit_block: null,
});
const homework = (of: ReportFormResponse | undefined) => of?.entries.map((e) => e.report.homework);

it('a saved draft stands in the form read before, the other students as they were', () => {
  const saved = withReport(form, reportView({ homework: 'typed' }));
  expect(homework(saved)).toEqual(['typed', null]);
  expect(homework(withReport(form, reportView({ id: 'r-9', homework: 'typed' })))).toEqual([
    null,
    null,
  ]);
  expect(withReport(undefined, reportView())).toBeUndefined();
});

it('changeReport changes one report from what the form holds now', () => {
  const next = changeReport(form, { id: 'r-2', change: (r) => ({ ...r, homework: 'B' }) });
  expect(homework(next)).toEqual([null, 'B']);
});
