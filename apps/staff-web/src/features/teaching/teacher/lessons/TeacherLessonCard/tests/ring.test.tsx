import { aLessonCallState } from '@ab/client-core/lesson-call/testing';
import { PUBLIC_SETTING_DEFAULTS } from '@ab/settings';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { lesson } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { t, publicConfigQuery } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { TeacherLessonCard } from '@/features/teaching/teacher/lessons/TeacherLessonCard/TeacherLessonCard';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const RING = new RegExp(t.lessonCall.button.toStudent);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  mockApi.answer('GET', '/lessons/l-1/ring', aLessonCallState().build());
});
afterEach(() => {
  vi.useRealTimers();
  mockApi.reset();
});

function card(over: Parameters<typeof lesson>[0]) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(publicConfigQuery.queryKey, { ...PUBLIC_SETTING_DEFAULTS, custom: {} });
  render(
    <QueryClientProvider client={client}>
      <TeacherLessonCard
        lesson={lesson(over)}
        tz="Africa/Cairo"
        fallbackLink={null}
        onDone={vi.fn()}
      />
    </QueryClientProvider>,
  );
}

it('in our classroom while the lesson is on: a ring per student (docs/79 §3)', async () => {
  vi.setSystemTime(new Date('2026-10-04T14:10:00.000Z'));
  card({ status: 'confirmed', platform_classroom: true });
  expect(await screen.findByRole('button', { name: RING })).toBeTruthy();
});

it('before the window: no ring and no ring read', () => {
  vi.setSystemTime(new Date('2026-10-03T09:00:00.000Z'));
  card({ status: 'confirmed', platform_classroom: true });
  expect(screen.queryByRole('button', { name: RING })).toBeNull();
  expect(mockApi.reads().filter((r) => r.path.includes('/ring'))).toEqual([]);
});

it("on the teacher's own link: no ring (room presence is our classroom's)", () => {
  vi.setSystemTime(new Date('2026-10-04T14:10:00.000Z'));
  card({ status: 'confirmed', platform_classroom: false });
  expect(mockApi.reads().filter((r) => r.path.includes('/ring'))).toEqual([]);
});
