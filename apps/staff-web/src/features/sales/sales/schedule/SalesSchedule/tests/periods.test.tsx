import { setViewerPersonTz } from '@ab/client-core';
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { scheduleLesson } from '@/features/sales/sales/academy.fixtures';
import { renderWithQuery } from '@/features/sales/sales/academy.test-utils';
import { salesScheduleView } from '@/features/sales/sales/schedule/period';
import { SalesSchedule } from '@/features/sales/sales/schedule/SalesSchedule/SalesSchedule';
import type { SalesScheduleSearch } from '@/features/sales/sales/schedule/schedule-search.schemas';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

// 00:30 Riyadh on Tuesday 8 December is still Monday 7 December, 23:30, in Cairo.
const LATE = scheduleLesson({
  id: 'l-late',
  starts_at: '2026-12-07T21:30:00.000Z',
  ends_at: '2026-12-07T22:00:00.000Z',
});

function draw(search: SalesScheduleSearch) {
  mockApi.onRead(async ({ path }) => {
    if (path.startsWith('/sales/schedule/range')) return { from: 'a', to: 'b', lessons: [LATE] };
    if (path === '/sales/teachers') return [];
    throw new Error(path);
  });
  const onSearch = vi.fn();
  renderWithQuery(<SalesSchedule search={search} onSearch={onSearch} />);
  return onSearch;
}

describe('SalesSchedule week and month (R-SCH-01, docs/34)', () => {
  beforeEach(() => {
    // The weeks and months below are December 2026: «today» is pinned there, or a step into the
    // viewer's current month leaves the date out of the URL.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-10T09:00:00Z'));
    setViewerPersonTz('Africa/Cairo');
    salesScheduleView.setState({ period: 'week' });
  });
  afterEach(() => {
    vi.useRealTimers();
    setViewerPersonTz(null);
    salesScheduleView.setState({ period: 'day' });
    mockApi.reset('read');
  });

  it('reads the viewer week and puts a lesson on her own day; it opens its details', async () => {
    const onSearch = draw({ date: '2026-12-08' });
    const week = await screen.findByTestId('calendar-week');
    expect(mockApi.reads()).toContainEqual({
      method: 'GET',
      path: '/sales/schedule/range?from=2026-12-04T22%3A00%3A00.000Z&to=2026-12-11T22%3A00%3A00.000Z',
    });
    const block = within(week).getByRole('button', { name: /^سهيلة مع أبرار/ });
    expect(block.getAttribute('aria-label')).toContain('الاثنين 7 ديسمبر');
    fireEvent.click(block);
    expect(screen.getByRole('dialog', { name: 'سهيلة' })).toBeTruthy();
    fireEvent.click(within(week).getByRole('button', { name: /^افتح يوم الثلاثاء 8 ديسمبر/ }));
    expect(onSearch).toHaveBeenLastCalledWith({ date: '2026-12-08' });
    expect(salesScheduleView.getState().period).toBe('day');
  });

  it('the month shows the same lesson on the Cairo Monday and steps by months', async () => {
    salesScheduleView.setState({ period: 'month' });
    const onSearch = draw({ date: '2026-12-08' });
    const month = await screen.findByTestId('calendar-month');
    const line = within(month).getByRole('button', { name: /^سهيلة مع أبرار/ });
    expect(line.getAttribute('aria-label')).toContain('الاثنين 7 ديسمبر');
    fireEvent.click(screen.getByRole('button', { name: t.teacherSchedule.nextMonth }));
    expect(onSearch).toHaveBeenLastCalledWith({ date: '2027-01-08' });
  });
});
