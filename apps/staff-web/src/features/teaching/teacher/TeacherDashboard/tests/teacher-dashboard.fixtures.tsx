import type { LessonView, TeacherMe } from '@ab/schedule';
import { PUBLIC_SETTING_DEFAULTS } from '@ab/settings';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { answered, lesson, SUHAILA } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { t } from '@ab/web-kit';
import { TeacherDashboard } from '@/features/teaching/teacher/TeacherDashboard/TeacherDashboard';
import { mockCall } from '@ab/testing/mock-call';

export const mockApi = mockCall();

const SUHAILA_ID = '00000000-0000-4000-8000-0000000000c1';
export const ME: TeacherMe = {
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
export const TODAY = answered(
  lesson({
    id: 'a',
    starts_at: '2026-10-03T13:00:00.000Z',
    students: [{ ...SUHAILA, tz: 'Asia/Riyadh' }],
    meeting_link: null,
  }),
);
export const MONDAY = answered(
  lesson({ id: 'b', starts_at: '2026-10-05T13:00:00.000Z', status: 'confirmed' }),
);

export const BOARD_CALL =
  '/teachers/me/lessons?from=2026-09-18T21%3A00%3A00.000Z&to=2026-10-16T21%3A00%3A00.000Z';

export async function openHero() {
  const hero = await screen.findByRole('region', { name: new RegExp(t.today.next) });
  fireEvent.click(within(hero).getByRole('button', { name: t.today.details }));
  return { hero, drawer: within(screen.getByRole('dialog', { name: 'سهيلة' })) };
}

/**
 * `auto`: settings.meeting_link_auto in GET /settings/public
 * (the per-teacher flag wins, so it is ignored).
 */
export function renderDash(
  me: TeacherMe | Error = ME,
  auto = false,
  lessons: LessonView[] = [TODAY, MONDAY],
) {
  mockApi.onRead(({ path }) => {
    if (path === '/teachers/me')
      return me instanceof Error ? Promise.reject(me) : Promise.resolve(me);
    // An academy that still requires lesson confirmation (the tests assert its confirm button).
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
