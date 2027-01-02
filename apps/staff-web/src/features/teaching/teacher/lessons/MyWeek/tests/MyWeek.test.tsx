import type { TeacherMe } from '@ab/schedule';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { answered, lesson, SUHAILA } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { t } from '@ab/web-kit';
import { MyWeek } from '@/features/teaching/teacher/lessons/MyWeek/MyWeek';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));

const ME: TeacherMe = {
  id: 't-abrar',
  display_name_ar: 'أبرار',
  gender: 'female',
  programs: ['quran'],
  tz: 'Africa/Cairo',
  meeting_link: 'https://meet.jit.si/ayat-abrar',
  meeting_mode: null,
  platform_classroom: false,
  students: [],
};
// Sunday 4 Oct, 5:00 PM Riyadh.
const SUNDAY = answered(lesson({ id: 'a', starts_at: '2026-10-04T14:00:00.000Z' }));
const MOVED = lesson({ id: 'b', status: 'rescheduled', starts_at: '2026-10-05T15:00:00.000Z' });
const CANCELLED = lesson({
  id: 'c',
  status: 'cancelled_by_admin',
  starts_at: '2026-10-06T15:00:00.000Z',
});
const WEEK = [SUNDAY, MOVED, CANCELLED];
const lessonCalls = () =>
  mockApi
    .reads()
    .map((r): [string] => [r.path])
    .map(([p]) => p)
    .filter((p) => p.startsWith('/teachers/me/lessons'));

describe('«جدولي» — my week (R-TCH-03, R-SCH-08)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-03T09:00:00.000Z'));
    mockApi.onRead(({ path }) => {
      if (path === '/teachers/me') return Promise.resolve(ME);
      if (path.startsWith('/teachers/me/lessons'))
        return Promise.resolve(path.includes('2026-10-02T21') ? WEEK : []);
      return Promise.resolve([]);
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    mockApi.reset('read');
  });

  it.each([
    ['none', null, /بقي تقريرا .*آية/],
    ['one', { id: 'r', status: 'submitted' as const }, /بقي تقرير آية/],
  ])('%s of two reports sent: the block names who is left, not «held»', async (...args) => {
    const [, report, left] = args;
    const students = [
      { ...SUHAILA, id: 's-1', report },
      { ...SUHAILA, id: 's-2', name: 'آية', report: null },
    ];
    const held = {
      ...SUNDAY,
      status: 'completed' as const,
      students,
      starts_at: '2026-10-03T07:00:00.000Z',
      ends_at: '2026-10-03T07:45:00.000Z',
    };
    mockApi.onRead(({ path }) => Promise.resolve(path === '/teachers/me' ? ME : [held]));
    renderWithClient(<MyWeek />);
    const grid = await screen.findByTestId('calendar-week');
    expect(within(grid).getByRole('button', { name: left })).toBeTruthy();
  });

  it('a coming lesson that was called off shows its status: nobody is missing yet', async () => {
    const students = [SUHAILA, { ...SUHAILA, id: 's-2', name: 'آية' }];
    const off = { ...SUNDAY, status: 'excused' as const, students };
    mockApi.onRead(({ path }) => Promise.resolve(path === '/teachers/me' ? ME : [off]));
    renderWithClient(<MyWeek />);
    const grid = await screen.findByTestId('calendar-week');
    expect(within(grid).getByRole('button', { name: /آية/ })).toBeTruthy();
    expect(within(grid).queryByRole('button', { name: /بقي/ })).toBeNull();
  });

  it('this Riyadh week from my own lessons; a lesson opens my lesson card', async () => {
    renderWithClient(<MyWeek />);
    const grid = await screen.findByTestId('calendar-week');
    expect(lessonCalls()[0]).toBe(
      '/teachers/me/lessons?from=2026-10-02T21%3A00%3A00.000Z&to=2026-10-09T21%3A00%3A00.000Z',
    );
    fireEvent.click(within(grid).getByRole('button', { name: /5:00 م/ }));
    const drawer = screen.getByRole('dialog');
    expect(
      within(drawer).getByRole('link', { name: t.teacherDash.join }).getAttribute('href'),
    ).toBe(ME.meeting_link);
  });

  it('next / this week move the window; an empty week says so', async () => {
    renderWithClient(<MyWeek />);
    await screen.findByTestId('calendar-week');
    expect(screen.getByRole('button', { name: t.schedule.thisWeek })).toHaveProperty(
      'disabled',
      true,
    );
    fireEvent.click(screen.getByRole('button', { name: t.schedule.nextWeek }));
    expect(await screen.findByText(t.teacherDash.noLessonsWeek)).toBeTruthy();
    expect(lessonCalls().at(-1)).toContain('from=2026-10-09T21');
    fireEvent.click(screen.getByRole('button', { name: t.schedule.thisWeek }));
    await waitFor(() => expect(screen.getByTestId('calendar-week')).toBeTruthy());
  });

  it('counts only the live lessons, as the admin schedule does (T-DATA-8)', async () => {
    renderWithClient(<MyWeek />);
    await screen.findByTestId('calendar-week');
    expect(screen.getByText(t.schedule.liveLessonCount.one)).toBeTruthy();
    expect(screen.queryByText(t.schedule.lessonCount.few.replace('{n}', '3'))).toBeNull();
  });
});
