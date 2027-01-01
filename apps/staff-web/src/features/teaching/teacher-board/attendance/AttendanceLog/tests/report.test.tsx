import type { StudentAttendanceTable } from '@ab/shared';
import { PUBLIC_SETTING_DEFAULTS } from '@ab/settings';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { AttendanceLog } from '@/features/teaching/teacher-board/attendance/AttendanceLog/AttendanceLog';
import { byPath, mockCall } from '@ab/testing/mock-call';
import { ID, LOG_47 } from '@/features/teaching/teacher-board/attendance/attendance-log.fixture';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const NOW = new Date('2026-10-08T14:00:00.000Z');
const NO_RETRY = { defaultOptions: { queries: { retry: false } } };

function renderLog(answer: Promise<unknown>) {
  const fixed: Record<string, unknown> = {
    '/settings/public': { ...PUBLIC_SETTING_DEFAULTS, custom: {} },
    '/students/s-1/recorded-lesson-ids': [],
  };
  const reply = (path: string) => (path in fixed ? Promise.resolve(fixed[path]) : answer);
  mockApi.onRead(byPath(reply));
  render(
    <QueryClientProvider client={new QueryClient(NO_RETRY)}>
      <AttendanceLog studentId="s-1" tz="Africa/Cairo" />
    </QueryClientProvider>,
  );
}

async function tableRows(log: StudentAttendanceTable): Promise<HTMLElement[]> {
  renderLog(Promise.resolve(log));
  const table = await screen.findByRole('table', { name: t.teacherBoard.attendanceLog });
  return within(table).getAllByRole('row').slice(1);
}

describe('AttendanceLog (docs/46 C5)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
  });
  afterEach(() => {
    vi.useRealTimers();
    mockApi.reset('read');
  });

  it('report cell (docs/47, docs/49): write → the form, edit inside the window, then read in the row', async () => {
    const [write, edit, view, moved, cancelled] = await tableRows(LOG_47);
    const link = (row: HTMLElement | undefined, name: string) =>
      within(row as HTMLElement)
        .getByRole('link', { name })
        .getAttribute('href');
    expect(link(write, t.teacherBoard.writeReport)).toBe(`/teacher/report/${ID.w}?student=s-1`);
    expect(link(edit, t.reports.edit)).toBe(`/teacher/report/${ID.e}?student=s-1`);
    expect(within(view as HTMLElement).queryByRole('link')).toBeNull();
    expect(within(view as HTMLElement).getByText(t.reports.view).tagName).toBe('SUMMARY');
    expect(within(moved as HTMLElement).getByText('—')).toBeTruthy();
    expect(within(moved as HTMLElement).queryByRole('link')).toBeNull();
    expect(within(cancelled as HTMLElement).getByText('—')).toBeTruthy();
  });

  it('this report is sent, another student’s is not: names who is left and opens that form', async () => {
    const items = LOG_47.items.map((row) =>
      row.lesson_id === ID.v ? { ...row, reports_left: [{ id: 's-2', name: 'آية' }] } : row,
    );
    const [, , view] = await tableRows({ ...LOG_47, items });
    const left = within(view as HTMLElement).getByRole('link', { name: 'اكتب تقرير آية' });
    expect(left.getAttribute('href')).toBe(`/teacher/report/${ID.v}?student=s-2`);
  });

  it('a moved row says where it went and why, in her zone (docs/47)', async () => {
    const [, , , moved] = await tableRows(LOG_47);
    const log = t.sales.student.log;
    expect(
      within(moved as HTMLElement).getByText(
        new RegExp(log.movedTo.replace('{when}', 'الثلاثاء 6 أكتوبر 4:00 م')),
      ),
    ).toBeTruthy();
    expect(
      within(moved as HTMLElement).getByText(
        new RegExp(log.moveReason.replace('{reason}', 'سفر الأسرة')),
      ),
    ).toBeTruthy();
  });
});
