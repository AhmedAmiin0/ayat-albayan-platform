import type { ReportAttachmentView, ReportFormResponse } from '@ab/shared';
import { reportView } from '@ab/shared/testing';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { useState } from 'react';
import { expect, it } from 'vitest';
import { reportKeys } from '@/features/reporting/keys';
import { useAttachmentList } from './use-attachment-list';

const file = (id: string): ReportAttachmentView => ({
  id,
  storage_path: `reports/${id}.pdf`,
  mime: 'application/pdf',
  size: 1,
  created_at: '2026-10-03T14:00:00.000Z',
});
const student = { code: 'AB-0001', name: 'S', tz: 'Asia/Riyadh', program: 'quran' } as const;
const entryOf = (id: string, studentId: string) => ({
  student: { ...student, id: studentId },
  lesson_no: 1,
  package: null,
  report: reportView({ id, student_id: studentId, attachments: [file('old')] }),
});
const FORM: ReportFormResponse = {
  lesson: {
    id: 'l-1',
    starts_at: '2026-10-03T13:00:00.000Z',
    ends_at: '2026-10-03T13:45:00.000Z',
    status: 'scheduled',
    meeting_link: null,
    teacher: { id: 't-1', display_name_ar: 'T', tz: 'Africa/Cairo' },
  },
  entries: [entryOf('r-1', 's-1'), entryOf('r-2', 's-2')],
  submit_block: null,
};

it('a file added or removed: on the open form and in the one read before, for that report', () => {
  const client = new QueryClient();
  client.setQueryData(reportKeys.form('l-1'), FORM);
  const cached = () =>
    client
      .getQueryData<ReportFormResponse>(reportKeys.form('l-1'))
      ?.entries.map((e) => e.report.attachments.map((a) => a.id));
  const { result } = renderHook(
    () => {
      const [report, setReport] = useState(reportView({ attachments: [file('old')] }));
      return { report, change: useAttachmentList(report, setReport) };
    },
    {
      wrapper: ({ children }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    },
  );
  const open = () => result.current.report.attachments.map((a) => a.id);

  act(() => result.current.change((files) => [...files, file('new')]));
  expect(open()).toEqual(['old', 'new']);
  expect(cached()).toEqual([['old', 'new'], ['old']]);

  act(() => result.current.change((files) => files.filter((f) => f.id !== 'old')));
  expect(open()).toEqual(['new']);
  expect(cached()).toEqual([['new'], ['old']]);
});
