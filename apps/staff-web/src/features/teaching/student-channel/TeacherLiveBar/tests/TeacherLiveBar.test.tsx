import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { TeacherLiveBar } from '@/features/teaching/student-channel/TeacherLiveBar';

const navigate = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  useNavigate: () => navigate,
}));

const LESSON = 'a1111111-1111-4111-8111-111111111111';
const NOW = '2026-12-18T14:10:00.000Z';
const row = (student_id: string, student_name: string) => ({
  ...{ student_id, student_name, student_code: 'AB-0201', unread: 0, last_message: null },
});
const running = (student_id: string) => ({
  ...{ lesson_id: LESSON, student_id, inside: false },
  ...{ started_at: '2026-12-18T14:00:00.000Z', ends_at: '2026-12-18T14:45:00.000Z' },
});
const show = (items: unknown[]) => {
  mockApi.answer('GET', '/teachers/me/running-lessons', { items, server_now: NOW });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <TeacherLiveBar rows={[row('s1', 'سلمى'), row('s2', 'آية')]} tz="Asia/Riyadh" />
    </QueryClientProvider>,
  );
};

describe('the chat list top bar', () => {
  afterEach(() => mockApi.reset());

  it('one named banner per running lesson; join opens its room', async () => {
    show([running('s1')]);
    const name = t.lessonLive.runningWith.replace('{name}', 'سلمى');
    expect(await screen.findByRole('region', { name })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t.lessonLive.join }));
    expect(navigate).toHaveBeenCalledWith({
      to: '/classroom/$lessonId',
      params: { lessonId: LESSON },
    });
  });

  it('nothing running, or a student no longer listed: no bar at all', async () => {
    show([running('gone')]);
    await vi.waitFor(() => expect(mockApi.reads()).toHaveLength(1));
    expect(screen.queryByRole('region', { name: t.lessonLive.liveBar })).toBeNull();
  });
});
