import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { openV2, pick } from '@/features/reporting/reports/entry-v2/v2-test-kit';
import { byPath, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  RouteLeaveGuard: ({ when, words }: { when: boolean; words: { title: string } }) => (
    <output aria-label={words.title}>{String(when)}</output>
  ),
}));

const v2 = t.reports.v2;
const guard = () =>
  screen.queryByRole('status', { name: v2.leave.title })?.textContent ?? 'false';
const SENT = { status: 'submitted', version: 1, attendance: 'on_time', can_edit: true } as const;

describe('the new report form: leaving an edit of a sent report', () => {
  afterEach(() => apiFetch.mockReset());

  it('asks before leaving once an edit of a sent report changes a value', async () => {
    await openV2({ read: apiFetch, report: SENT });
    expect(guard()).toBe('false');
    fireEvent.click(screen.getByRole('button', { name: t.reports.edit }));
    expect(guard()).toBe('false');
    pick(v2.attendanceTitle, v2.attendance.late);
    expect(guard()).toBe('true');
  });

  it('a change put back as it was sent lets them leave without asking', async () => {
    await openV2({ read: apiFetch, report: SENT });
    fireEvent.click(screen.getByRole('button', { name: t.reports.edit }));
    pick(v2.attendanceTitle, v2.attendance.late);
    pick(v2.attendanceTitle, v2.attendance.on_time);
    expect(guard()).toBe('false');
  });
});
