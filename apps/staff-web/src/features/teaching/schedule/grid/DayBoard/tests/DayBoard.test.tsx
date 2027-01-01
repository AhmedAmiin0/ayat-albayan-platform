import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { guidOf, lesson } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { overview } from '@/features/teaching/schedule/overview-fixture';
import type { ScheduleSearch } from '@/features/teaching/schedule/filters/search';
import { WeekSchedule } from '@/features/teaching/schedule/grid/WeekSchedule';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', () => ({
  Link: ({
    to,
    search,
    children,
    className,
  }: {
    to: string;
    search?: Record<string, string>;
    children: ReactNode;
    className?: string;
  }) => (
    <a href={search ? `${to}?${new URLSearchParams(search)}` : to} className={className}>
      {children}
    </a>
  ),
}));

const TRIAL = lesson({ id: 'a', trial: true }); // Sunday 5:00 PM–5:45 PM Riyadh, Abrar

function renderDay(search: ScheduleSearch) {
  mockApi.onRead(({ path }) =>
    Promise.resolve(path.startsWith('/lessons/overview') ? overview([TRIAL]) : []),
  );
  const onSearch = vi.fn();
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <WeekSchedule search={{ view: 'day', ...search }} onSearch={onSearch} />
    </QueryClientProvider>,
  );
  return onSearch;
}

const row = (name: string) => screen.findByRole('region', { name });

describe('DayBoard — one day across every teacher (R-SCH-01)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-03T09:00:00.000Z')); // Saturday 12:00 Riyadh
  });
  afterEach(() => {
    vi.useRealTimers();
    mockApi.reset('read');
  });

  it('asks for the Riyadh day and gives every teacher a row', async () => {
    renderDay({ day: '2026-10-04' });
    const board = await screen.findByRole('region', { name: t.schedule.dayBoard });
    expect(mockApi.reads()).toContainEqual({
      method: 'GET',
      path: '/lessons/overview?from=2026-10-03T21%3A00%3A00.000Z&to=2026-10-04T21%3A00%3A00.000Z',
    });
    expect(
      within(board)
        .getAllByRole('region')
        .map((r) => r.getAttribute('aria-label')),
    ).toEqual(['أبرار', 'فاطمة الزهراء', 'نور']);
    expect(within(await row('نور')).getByText(t.schedule.noLessons)).toBeTruthy();
    expect(within(await row('نور')).getByText(t.schedule.noWindows)).toBeTruthy();
  });

  it('a teacher row: profile link, load, the trial chip and free gaps that open the booking', async () => {
    renderDay({ day: '2026-10-04' });
    const abrar = await row('أبرار');
    expect(within(abrar).getByRole('link', { name: 'أبرار' }).getAttribute('href')).toBe(
      '/admin/teachers/$teacherId',
    );
    expect(
      within(abrar).getByText(t.dashboard.ofMax.replace('{n}', '4').replace('{max}', '10')),
    ).toBeTruthy();
    const chip = within(abrar).getByRole('button', { name: /5:00 م/ });
    expect(within(chip).getByText(t.schedule.trialTag)).toBeTruthy();
    const gaps = within(abrar).getAllByRole('link', { name: /متاح/ });
    expect(gaps.map((g) => g.textContent)).toEqual([
      `${t.schedule.book}: متاح 4:00 م – 5:00 م`,
      `${t.schedule.book}: متاح 5:45 م – 8:00 م`,
    ]);
    expect(gaps[0]?.getAttribute('href')).toBe(
      `/admin/book?teacherId=${guidOf('t-abrar')}&startsAt=2026-10-04T13%3A00%3A00.000Z`,
    );
  });

  it('a chip opens the lesson drawer', async () => {
    renderDay({ day: '2026-10-04' });
    fireEvent.click(within(await row('أبرار')).getByRole('button', { name: /5:00 م/ }));
    expect(screen.getByRole('dialog', { name: 'سهيلة' })).toBeTruthy();
  });

  it('a day off is one note instead of the track', async () => {
    renderDay({ day: '2026-10-05' });
    expect(within(await row('فاطمة الزهراء')).getByText(`${t.schedule.dayOff} · سفر`)).toBeTruthy();
  });

  it('steps a day, goes back to today and switches to the week', async () => {
    const onSearch = renderDay({ day: '2026-10-04' });
    await row('أبرار');
    fireEvent.click(screen.getByRole('button', { name: t.schedule.nextDay }));
    expect(onSearch).toHaveBeenLastCalledWith({ view: 'day', day: '2026-10-05' });
    fireEvent.click(screen.getByRole('button', { name: t.schedule.today }));
    expect(onSearch).toHaveBeenLastCalledWith({ view: 'day' });
    fireEvent.click(screen.getByRole('button', { name: t.schedule.viewWeek }));
    expect(onSearch).toHaveBeenLastCalledWith(
      expect.objectContaining({ week: '2026-10-03', day: '2026-10-04', view: undefined }),
    );
  });

  it('today is the default day, so «اليوم» is off and the week view opens on today', async () => {
    const onSearch = renderDay({});
    await row('أبرار');
    expect(screen.getByRole('button', { name: t.schedule.today }).hasAttribute('disabled')).toBe(
      true,
    );
    fireEvent.click(screen.getByRole('button', { name: t.schedule.prevDay }));
    expect(onSearch).toHaveBeenLastCalledWith({ view: 'day', day: '2026-10-02' });
  });
});
