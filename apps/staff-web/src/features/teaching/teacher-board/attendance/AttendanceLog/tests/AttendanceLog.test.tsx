import type { StudentAttendanceTable } from '@ab/shared';
import { PUBLIC_SETTING_DEFAULTS } from '@ab/settings';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { AttendanceLog } from '@/features/teaching/teacher-board/attendance/AttendanceLog/AttendanceLog';
import { byPath, mockCall } from '@ab/testing/mock-call';
import { LOG } from '@/features/teaching/teacher-board/attendance/attendance-log.fixture';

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

  it('rows: auto-held reads «لم يُسجَّل», a cancel shows its reason and offers no report', async () => {
    const [held, cancelled, present] = await tableRows(LOG);
    expect(within(held as HTMLElement).getByText(t.sales.student.kind.unmarked)).toBeTruthy();
    expect(within(cancelled as HTMLElement).getByText(/سفر/)).toBeTruthy();
    expect(within(cancelled as HTMLElement).getByText('—')).toBeTruthy();
    expect(within(present as HTMLElement).getByText(t.sales.student.kind.present)).toBeTruthy();
    expect(screen.getByRole('option', { name: 'أكتوبر 2026' })).toBeTruthy();
  });

  it('a failed read says so', async () => {
    renderLog(Promise.reject(new Error('down')));
    expect(await screen.findByText(t.common.error)).toBeTruthy();
  });
});
