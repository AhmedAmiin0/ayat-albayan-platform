import type { TeacherMe } from '@ab/schedule';
import { PUBLIC_SETTING_DEFAULTS } from '@ab/settings';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { answered, lesson, SUHAILA } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { t, publicConfigQuery } from '@ab/web-kit';
import { MyMonth } from '@/features/teaching/teacher/schedule/MyMonth';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const ME: TeacherMe = {
  id: 't-1',
  display_name_ar: 'معلمة',
  gender: 'female',
  programs: ['quran'],
  tz: 'Africa/Cairo',
  meeting_link: null,
  meeting_mode: null,
  platform_classroom: false,
  students: [],
};
// Saturday 14 November 2026, 09:00 UTC; lessons at midday on the 14th and the 20th.
const TODAY = answered(lesson({ id: 'l-1', starts_at: '2026-11-14T12:00:00.000Z' }));
const LATER = answered(
  lesson({
    id: 'l-2',
    starts_at: '2026-11-20T12:00:00.000Z',
    students: [{ ...SUHAILA, name: 'جود' }],
  }),
);

const ANSWERS: [string, unknown][] = [
  ['/teachers/me/lessons', [TODAY, LATER]],
  ['/teachers/me', ME],
];
const answer = (path: string) => ANSWERS.find(([p]) => path.startsWith(p))?.[1] ?? [];

function renderMonth(onDay = vi.fn()) {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-11-14T09:00:00.000Z'));
  mockApi.onRead(({ path }) => Promise.resolve(answer(path)));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(publicConfigQuery.queryKey, { ...PUBLIC_SETTING_DEFAULTS, custom: {} });
  render(
    <QueryClientProvider client={client}>
      <MyMonth onDay={onDay} />
    </QueryClientProvider>,
  );
  return onDay;
}

const lessonsPath = () =>
  String(
    mockApi
      .reads()
      .map((r): [string] => [r.path])
      .find(([p]) => p.includes('/lessons?'))?.[0],
  );

describe('MyMonth «جدولي» month (owner 2026-11-14)', () => {
  afterEach(() => {
    vi.useRealTimers();
    mockApi.reset('read');
  });

  it('reads one window for the whole grid and counts each day', async () => {
    renderMonth();
    const grid = await screen.findByRole('group', { name: t.teacherSchedule.monthGrid });
    expect(lessonsPath()).toContain('from=2026-10-');
    expect(within(grid).getAllByRole('button', { name: /^افتح يوم/ })).toHaveLength(35);
    expect(await within(grid).findAllByText('1')).not.toHaveLength(0);
  });

  it('each day lists its lessons; a lesson opens the drawer and a day opens her day', async () => {
    const onDay = renderMonth();
    const grid = await screen.findByRole('group', { name: t.teacherSchedule.monthGrid });
    expect(await within(grid).findByRole('button', { name: /^سهيلة/ })).toBeTruthy();
    fireEvent.click(within(grid).getByRole('button', { name: /^جود/ }));
    expect(await screen.findByRole('dialog', { name: /جود/ })).toBeTruthy();
    fireEvent.click(within(grid).getByRole('button', { name: /^افتح يوم الجمعة 20 نوفمبر/ }));
    expect(onDay).toHaveBeenCalledWith('2026-11-20');
  });

  it('steps a month and back with «هذا الشهر»', async () => {
    renderMonth();
    await screen.findByRole('group', { name: t.teacherSchedule.monthGrid });
    const thisMonth = screen.getByRole('button', { name: t.teacherSchedule.thisMonth });
    expect(thisMonth).toHaveProperty('disabled', true);
    fireEvent.click(screen.getByRole('button', { name: t.teacherSchedule.nextMonth }));
    expect(thisMonth).toHaveProperty('disabled', false);
    expect(screen.queryByRole('region')).toBeNull();
    fireEvent.click(thisMonth);
    expect(thisMonth).toHaveProperty('disabled', true);
  });
});
