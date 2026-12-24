import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { setConfirmationRequired } from '@ab/web-kit/testing';
import { mockCall } from '@ab/testing/mock-call';
import type { ScheduleSearch } from '@/features/teaching/schedule/filters/search';
import { WeekSchedule } from '@/features/teaching/schedule/grid/WeekSchedule/WeekSchedule';
import { lesson } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { overview, T_ABRAR } from '@/features/teaching/schedule/overview-fixture';
import { adminScheduleView } from '@/features/teaching/schedule/view';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}));

const SUNDAY = lesson({ id: 'a', status: 'scheduled' }); // Sun 4 Oct 5:00 PM Riyadh, Abrar
const MONTH = {
  from: '2026-09-25T21:00:00.000Z',
  to: '2026-11-06T21:00:00.000Z',
  teachers: [T_ABRAR],
  lessons: [{ ...SUNDAY, teacher_id: T_ABRAR.id, students: [{ id: 's-1', name: 'سهيلة' }] }],
};

const FILES = { ...SUNDAY, lesson_id: 'a', students: [], recordings: [], reports: [], files: [] };
const ANSWERS: [string, unknown][] = [
  ['/lessons/month', MONTH],
  ['/lessons/overview', overview([SUNDAY])],
  ['/lessons/a/files', FILES],
];
const answer = (path: string) => ANSWERS.find(([start]) => path.startsWith(start))?.[1] ?? [];

function draw(search: ScheduleSearch) {
  mockApi.onRead(({ path }) => Promise.resolve(answer(path)));
  const onSearch = vi.fn();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={setConfirmationRequired(client, true)}>
      <WeekSchedule search={search} onSearch={onSearch} />
    </QueryClientProvider>,
  );
  return onSearch;
}

describe('WeekSchedule periods (R-SCH-01)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-03T09:00:00.000Z')); // Saturday 12:00 Riyadh
    adminScheduleView.setState({ period: 'week', dayStyle: 'detailed', weekStyle: 'calendar' });
  });
  afterEach(() => {
    vi.useRealTimers();
    mockApi.reset('read');
  });

  it('draws the remembered week calendar; a block opens the drawer, a head opens its day', async () => {
    const onSearch = draw({});
    const week = await screen.findByTestId('calendar-week');
    expect(screen.queryByRole('table', { name: t.schedule.grid })).toBeNull();
    const styles = screen.getByRole('group', { name: t.schedule.weekStyleLabel });
    expect(
      within(styles)
        .getByRole('button', { name: t.schedule.viewCalendar })
        .getAttribute('aria-pressed'),
    ).toBe('true');
    expect(screen.queryByRole('group', { name: t.schedule.dayStyleLabel })).toBeNull();
    fireEvent.click(within(week).getByRole('button', { name: /سهيلة/ }));
    expect(screen.getByRole('dialog', { name: 'سهيلة' })).toBeTruthy();
    fireEvent.click(within(week).getByRole('button', { name: /^افتح يوم الأحد 4 أكتوبر/ }));
    expect(onSearch).toHaveBeenLastCalledWith(
      expect.objectContaining({ view: 'day', day: '2026-10-04' }),
    );
    expect(adminScheduleView.getState().period).toBe('day');
  });

  it('switches the week to the table and keeps it in this browser', async () => {
    const onSearch = draw({});
    await screen.findByTestId('calendar-week');
    fireEvent.click(screen.getByRole('button', { name: t.schedule.viewTable }));
    expect(onSearch).toHaveBeenLastCalledWith({ layout: 'table' });
    expect(adminScheduleView.getState().weekStyle).toBe('table');
  });

  it('reads the whole-week month and opens a day from it', async () => {
    const onSearch = draw({ month: '2026-10' });
    const month = await screen.findByTestId('calendar-month');
    expect(mockApi.reads()).toContainEqual({
      method: 'GET',
      path: '/lessons/month?from=2026-09-25T21%3A00%3A00.000Z&to=2026-11-06T21%3A00%3A00.000Z',
    });
    expect(month.querySelectorAll('[aria-current="date"]')).toHaveLength(1);
    fireEvent.click(within(month).getByRole('button', { name: /^سهيلة مع أبرار/ }));
    expect(onSearch).toHaveBeenLastCalledWith(
      expect.objectContaining({ view: 'day', day: '2026-10-04' }),
    );
    fireEvent.click(screen.getByRole('button', { name: t.teacherSchedule.nextMonth }));
    expect(onSearch).toHaveBeenLastCalledWith(expect.objectContaining({ month: '2026-11' }));
  });

  it('the period switch keeps the date in the URL; only today is left out', async () => {
    const onSearch = draw({ week: '2026-10-17' });
    await screen.findByTestId('calendar-week');
    fireEvent.click(screen.getByRole('button', { name: t.schedule.viewMonth }));
    expect(onSearch).toHaveBeenLastCalledWith(
      expect.objectContaining({ month: '2026-10', day: '2026-10-17', week: undefined }),
    );
    expect(adminScheduleView.getState().period).toBe('month');
  });
});
