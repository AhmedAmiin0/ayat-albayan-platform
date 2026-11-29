import type { LessonView, TeacherMe } from '@ab/schedule';
import { PUBLIC_SETTING_DEFAULTS } from '@ab/settings';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { TeacherDashboard } from '@/features/teaching/teacher/TeacherDashboard/TeacherDashboard';
import { mockCall } from '@ab/testing/mock-call';
import { ME, MONDAY, TODAY } from './teacher-dashboard-data.fixture';

export const mockApi = mockCall();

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
