import type { LessonView, TeacherMe } from '@ab/schedule';
import { PUBLIC_SETTING_DEFAULTS } from '@ab/settings';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { answered, lesson, SUHAILA } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { ApiError, t } from '@ab/web-kit';
import { TeacherDashboard } from '@/features/teaching/teacher/TeacherDashboard/TeacherDashboard';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));

const SUHAILA_ID = '00000000-0000-4000-8000-0000000000c1';
const ME: TeacherMe = {
  id: '00000000-0000-4000-8000-0000000000a1',
  display_name_ar: 'أبرار',
  gender: 'female',
  programs: ['quran'],
  tz: 'Africa/Cairo',
  meeting_link: 'https://meet.jit.si/ayat-abrar',
  meeting_mode: null,
  platform_classroom: false,
  students: [
    { id: SUHAILA_ID, code: 'AB-0183', name: 'سهيلة', tz: 'Asia/Riyadh', status: 'active' },
  ],
};
// Saturday 3 Oct, 12:00 Cairo. Today: 16:00 Cairo; later this week: Monday.
const TODAY = answered(
  lesson({
    id: 'a',
    starts_at: '2026-10-03T13:00:00.000Z',
    students: [{ ...SUHAILA, tz: 'Asia/Riyadh' }],
    meeting_link: null,
  }),
);
const MONDAY = answered(
  lesson({ id: 'b', starts_at: '2026-10-05T13:00:00.000Z', status: 'confirmed' }),
);

const BOARD_CALL =
  '/teachers/me/lessons?from=2026-09-18T21%3A00%3A00.000Z&to=2026-10-16T21%3A00%3A00.000Z';

async function openHero() {
  const hero = await screen.findByRole('region', { name: new RegExp(t.today.next) });
  fireEvent.click(within(hero).getByRole('button', { name: t.today.details }));
  return { hero, drawer: within(screen.getByRole('dialog', { name: 'سهيلة' })) };
}

/** `auto`: settings.meeting_link_auto in GET /settings/public (the per-teacher flag wins, so it is ignored). */
function renderDash(
  me: TeacherMe | Error = ME,
  auto = false,
  lessons: LessonView[] = [TODAY, MONDAY],
) {
  mockApi.onRead(({ path }) => {
    if (path === '/teachers/me')
      return me instanceof Error ? Promise.reject(me) : Promise.resolve(me);
    // An academy that still requires lesson confirmation (the confirm button is asserted below).
    const config = {
      ...PUBLIC_SETTING_DEFAULTS,
      custom: {},
      meeting_link_auto: auto,
      lesson_confirmation_required: true,
    };
    if (path === '/settings/public') return Promise.resolve(config);
    if (path.startsWith('/teachers/me/lessons')) return Promise.resolve(lessons);
    return Promise.resolve([]);
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <TeacherDashboard />
    </QueryClientProvider>,
  );
}

describe('TeacherDashboard (R-TCH-03, R-SCH-08)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-03T09:00:00.000Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
    mockApi.reset('read');
    mockApi.reset('write');
  });

  it('today: the hero leads with «سأحضر»; the drawer has her link, the clock, one cancel', async () => {
    renderDash();
    const { hero, drawer } = await openHero();
    expect(within(hero).getByRole('button', { name: t.teacherBoard.confirm }).className).toContain(
      'bg-primary',
    );
    // Cairo = Riyadh on 3 October (summer time): the student's clock reads the same, no extra line.
    expect(drawer.queryByText(/عند الطالب/)).toBeNull();
    // No link of its own, not platform: the classroom, and her profile link as a peer (owner Q3).
    expect(drawer.getByRole('link', { name: t.teacherDash.joinLink }).getAttribute('href')).toBe(
      ME.meeting_link,
    );
    // One query: the board window, 14 days back and ahead of today in her zone (docs/46 D4).
    expect(mockApi.reads()).toContainEqual({ method: 'GET', path: BOARD_CALL });
    // Only her own cancel (docs/46 C6), never the admin's, and no family confirm.
    expect(drawer.getAllByRole('button', { name: t.teacherBoard.cancel })).toHaveLength(1);
    expect(drawer.queryByRole('button', { name: t.lessons.event.confirm })).toBeNull();
  });

  it('«سأحضر» on the hero posts her own confirm and says so', async () => {
    mockApi.onWrite(() => TODAY);
    renderDash();
    const hero = await screen.findByRole('region', { name: new RegExp(t.today.next) });
    fireEvent.click(within(hero).getByRole('button', { name: t.teacherBoard.confirm }));
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toContain(t.teacherBoard.confirmedOk),
    );
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: `/teachers/me/lessons/${TODAY.id}/confirm-attendance`,
      body: undefined,
    });
  });

  it('today only (owner 2026-11-14): no tabs, no students board, no pending reports, no week', async () => {
    renderDash();
    await screen.findByRole('region', { name: new RegExp(t.today.next) });
    expect(screen.queryByRole('tablist')).toBeNull();
    expect(screen.queryByRole('table', { name: t.teacherBoard.tab })).toBeNull();
    expect(screen.queryByRole('region', { name: t.reports.pending })).toBeNull();
    expect(mockApi.reads()).not.toContainEqual({
      method: 'GET',
      path: '/teachers/me/pending-reports',
    });
    // Monday's lesson is not on the home.
    expect(screen.queryAllByRole('article')).toHaveLength(0);
  });

  it('a login without a teachers row is told to call the admin', async () => {
    renderDash(new ApiError(404, { code: 'teacher_not_linked', message: 'teacher_not_linked' }));
    expect(await screen.findByText(t.teacherDash.notLinked)).toBeTruthy();
  });

  it('no hero and no fixed link: the banner says so', async () => {
    renderDash({ ...ME, meeting_link: null }, false, [MONDAY]);
    expect(await screen.findByText(t.teacherDash.noLink)).toBeTruthy();
  });

  it('me.platform_classroom: no banner; the drawer offers the classroom only', async () => {
    const inClassroom = [TODAY, MONDAY].map((l) => ({ ...l, platform_classroom: true }));
    renderDash({ ...ME, platform_classroom: true }, false, inClassroom);
    const { drawer } = await openHero();
    expect(screen.queryByRole('region', { name: t.teacherDash.joinLink })).toBeNull();
    expect(drawer.queryByRole('link', { name: t.teacherDash.join })).toBeNull();
    expect(drawer.queryByRole('link', { name: t.teacherDash.joinLink })).toBeNull();
    expect(drawer.getByRole('button', { name: t.classroom.enter })).toBeTruthy();
  });

  it('academy switch ON but the teacher is static: with no hero, the banner stays', async () => {
    renderDash(ME, true, [{ ...MONDAY, platform_classroom: false }]);
    await waitFor(() =>
      expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/settings/public' }),
    );
    expect(await screen.findByRole('region', { name: t.teacherDash.joinLink })).toBeTruthy();
  });
});
