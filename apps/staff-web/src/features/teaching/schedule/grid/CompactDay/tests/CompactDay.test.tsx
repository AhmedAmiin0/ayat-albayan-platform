import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { setConfirmationRequired } from '@ab/web-kit/testing';
import { mockCall } from '@ab/testing/mock-call';
import type { ScheduleSearch } from '@/features/teaching/schedule/filters/search';
import { WeekSchedule } from '@/features/teaching/schedule/grid/WeekSchedule';
import { adminScheduleView } from '@/features/teaching/schedule/view';
import {
  FATMA,
  JOUD,
  SUHAILA,
  guidOf,
  lesson,
} from '@/features/teaching/schedule/lesson/lesson-fixture';
import { overview } from '@/features/teaching/schedule/overview-fixture';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}));

const s = t.sales.academySchedule;
const kid = (name: string) => [{ ...SUHAILA, id: `s-${name}`, name }];
const at = (hourUtc: number) => `2026-10-04T${String(hourUtc).padStart(2, '0')}:00:00.000Z`;
const DAY = [
  lesson({ id: 'a', status: 'scheduled' }), // Sunday 5:00 PM Riyadh, Abrar with Suhaila
  lesson({ id: 'b', status: 'confirmed', teacher: FATMA, students: [JOUD], starts_at: at(10) }),
  lesson({ id: 'c', status: 'cancelled_by_admin', students: kid('هدى'), starts_at: at(16) }),
  lesson({ id: 'd', status: 'rescheduled', students: kid('زيد'), starts_at: at(12) }),
];

function renderCompact(search: ScheduleSearch, lessons = DAY) {
  mockApi.onRead(({ path }) =>
    Promise.resolve(path.startsWith('/lessons/overview') ? overview(lessons) : []),
  );
  const onSearch = vi.fn();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={setConfirmationRequired(client, true)}>
      <WeekSchedule search={search} onSearch={onSearch} />
    </QueryClientProvider>,
  );
  return onSearch;
}

const board = () => screen.findByRole('region', { name: t.schedule.dayBoard });

describe('CompactDay — the admin compact day', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-03T09:00:00.000Z')); // Saturday 12:00 Riyadh
  });
  afterEach(() => {
    vi.useRealTimers();
    mockApi.reset('read');
  });

  it('loads the day: a row only per teacher with lessons, no filter toolbar', async () => {
    renderCompact({ view: 'compact', day: '2026-10-04' });
    const rows = within(await board()).getAllByRole('region');
    expect(mockApi.reads()).toContainEqual({
      method: 'GET',
      path: '/lessons/overview?from=2026-10-03T21%3A00%3A00.000Z&to=2026-10-04T21%3A00%3A00.000Z',
    });
    expect(rows.map((r) => r.getAttribute('aria-label'))).toEqual(['أبرار', FATMA.display_name_ar]);
    expect(screen.queryByRole('button', { name: new RegExp(`^${t.table.filter}`) })).toBeNull();
  });

  it('counts each tab from the whole day; cancelled show, moved never do', async () => {
    renderCompact({ view: 'compact', day: '2026-10-04' });
    await board();
    const tabs = within(screen.getByRole('tablist', { name: s.status.label })).getAllByRole('tab');
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      `${s.status.all}3`,
      `${s.status.scheduled}1`,
      `${s.status.confirmed}1`,
      `${s.status.cancelled}1`,
    ]);
    expect(screen.getByText('هدى')).toBeTruthy();
    expect(screen.queryByText('زيد')).toBeNull();
  });

  it('shows only the selected tab’s lessons', async () => {
    renderCompact({ view: 'compact', day: '2026-10-04', tab: 'cancelled' });
    const panel = within(await screen.findByRole('tabpanel'));
    expect(await panel.findByText('هدى')).toBeTruthy();
    expect(panel.queryByText('سهيلة')).toBeNull();
    expect(panel.queryByText(JOUD.name)).toBeNull();
  });

  it('a tab and the teacher filter go to the URL beside the day', async () => {
    const onSearch = renderCompact({ view: 'compact', day: '2026-10-04' });
    await board();
    fireEvent.click(screen.getByRole('tab', { name: new RegExp(s.status.cancelled) }));
    expect(onSearch).toHaveBeenLastCalledWith({
      view: 'compact',
      day: '2026-10-04',
      tab: 'cancelled',
    });
    fireEvent.click(screen.getByRole('checkbox', { name: 'نور' }));
    expect(onSearch).toHaveBeenLastCalledWith({
      view: 'compact',
      day: '2026-10-04',
      teachers: [guidOf('t-nour')],
    });
  });

  it('a chip opens the admin lesson drawer with its actions', async () => {
    renderCompact({ view: 'compact', day: '2026-10-04' });
    fireEvent.click(within(await board()).getByRole('button', { name: /5:00 م/ }));
    const drawer = screen.getByRole('dialog', { name: 'سهيلة' });
    expect(within(drawer).getByRole('button', { name: t.lessons.event.confirm })).toBeTruthy();
  });

  it('a day without lessons says so', async () => {
    renderCompact({ view: 'compact', day: '2026-10-04' }, []);
    expect(await screen.findByRole('heading', { name: s.empty })).toBeTruthy();
  });

  it('the view switch keeps the day between the day board and the compact day', async () => {
    const onSearch = renderCompact({ view: 'compact', day: '2026-10-04' });
    await board();
    fireEvent.click(screen.getByRole('button', { name: t.schedule.nextDay }));
    expect(onSearch).toHaveBeenLastCalledWith({ view: 'compact', day: '2026-10-05' });
    fireEvent.click(screen.getByRole('button', { name: t.schedule.viewDetailed }));
    expect(onSearch).toHaveBeenLastCalledWith({ view: 'day', day: '2026-10-04' });
    fireEvent.click(screen.getByRole('button', { name: t.schedule.viewWeek }));
    expect(onSearch).toHaveBeenLastCalledWith(
      expect.objectContaining({ week: '2026-10-03', day: '2026-10-04', view: undefined }),
    );
  });

  it('from the week the period switch opens today’s day in the style this browser keeps', async () => {
    adminScheduleView.setState({ period: 'week', weekStyle: 'table', dayStyle: 'compact' });
    const onSearch = renderCompact({});
    await screen.findByRole('table', { name: t.schedule.grid });
    fireEvent.click(screen.getByRole('button', { name: t.schedule.viewDay }));
    expect(onSearch).toHaveBeenLastCalledWith({ view: 'compact' });
  });
});
