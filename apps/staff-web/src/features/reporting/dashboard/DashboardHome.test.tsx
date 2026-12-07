import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { lessonAt } from './today/today-fixture';
import { TodayKpis } from './today/TodayKpis';
import { TodayLessons } from './today/TodayLessons';
import { configWrapper } from '@ab/web-kit/testing';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({ Link: (await import('./link-mock')).Link }));

const read = <T,>(data: T) => ({ data, isError: false, refetch: vi.fn() });

const wrap = (ui: ReactNode) =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      {ui}
    </QueryClientProvider>,
  );

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-10-05T10:00:00.000Z'));
});
afterEach(() => {
  vi.useRealTimers();
  mockApi.reset('read');
});

describe('TodayKpis', () => {
  it('shows bars while loading, then the two facts of today, each opening the classrooms', () => {
    const { rerender, container } = render(<TodayKpis today={undefined} />, {
      wrapper: configWrapper(true),
    });
    expect(container.querySelectorAll('.animate-shimmer')).toHaveLength(2);
    rerender(<TodayKpis today={{ lessons: 5, live: 1 }} />);
    const remaining = screen.getByRole('link', { name: `${t.dashboard.home.remainingToday} 5` });
    expect(remaining.getAttribute('href')).toBe('/admin/classrooms');
    const live = screen.getByRole('link', { name: `${t.dashboard.home.openNow} 1` });
    expect(live.getAttribute('href')).toBe('/admin/classrooms');
  });

  it('UX-8: the work facts live only in the work tab, never as a today tile', () => {
    render(<TodayKpis today={{ lessons: 0, live: 0 }} />, { wrapper: configWrapper(true) });
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.queryByText(t.enums.lessonStatus.scheduled)).toBeNull();
    expect(screen.queryByText(t.dashboard.unpaidSubscriptions)).toBeNull();
  });

  it('UX-8: tiles in one row share one height, so a wrapped label never makes one taller', () => {
    render(<TodayKpis today={{ lessons: 2, live: 0 }} />, { wrapper: configWrapper() });
    for (const link of screen.getAllByRole('link')) expect(link.className).toContain('h-full');
  });
});

describe('TodayLessons', () => {
  it('lists today by time with the teacher, a status chip and a live mark on an open room', () => {
    wrap(
      <TodayLessons
        query={read([
          lessonAt({ id: 'b', startsAt: '2026-10-05T15:00:00.000Z', student: 'يوسف' }),
          lessonAt({ id: 'a', startsAt: '2026-10-05T09:50:00.000Z', student: 'سارة' }),
        ])}
      />,
    );
    const items = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(items[0]?.textContent).toContain('سارة');
    expect(items[0]?.textContent).toContain(t.dashboard.home.live);
    expect(items[1]?.textContent).not.toContain(t.dashboard.home.live);
    expect(items[0]?.textContent).toContain(t.dashboard.home.teacher.replace('{name}', 'أبرار'));
    // One action per lesson (UX-8): the open room's join, the later lesson's "open the room now".
    expect(screen.getAllByRole('link', { name: t.classroom.enter })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: t.classroom.openNow })).toHaveLength(1);
    expect(screen.queryByRole('button', { name: t.classroom.enter })).toBeNull();
  });

  it('owner 2026-10-18 «responsive bug in todays lesson»: a row folds by the card width, the buttons under the details', () => {
    const { container } = wrap(
      <TodayLessons
        query={read([lessonAt({ id: 'a', startsAt: '2026-10-05T09:50:00.000Z', student: 'سارة' })])}
      />,
    );
    expect(container.querySelector('section')?.className).toContain('@container');
    const item = screen.getByRole('listitem');
    expect(item.className).toContain('@xl:grid-cols-[6.5rem_minmax(0,1fr)_auto]');
    expect(item.className).not.toMatch(/(^|\s)sm:grid-cols/);
    expect(item.querySelector('[data-join]')?.className).toContain('col-start-2');
  });

  it('the list flows in the page: no scroll box of its own inside the tab (docs/66 §1)', () => {
    wrap(
      <TodayLessons
        query={read([lessonAt({ id: 'a', startsAt: '2026-10-05T09:50:00.000Z', student: 'سارة' })])}
      />,
    );
    const list = screen.getByRole('list');
    expect(list.className).not.toMatch(/overflow-(y-)?(auto|scroll)/);
    expect(list.className).not.toContain('max-h-');
  });

  it('says there is nothing today, and shows bars while loading', () => {
    const { rerender, container } = wrap(<TodayLessons query={read(undefined)} />);
    expect(container.querySelector('[aria-busy=true]')).toBeTruthy();
    rerender(
      <QueryClientProvider client={new QueryClient()}>
        <TodayLessons query={read([])} />
      </QueryClientProvider>,
    );
    expect(screen.getByText(t.dashboard.home.todayEmpty)).toBeTruthy();
  });
});
