import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { ChannelLessonBar } from '@ab/web-kit/components/channel/head/ChannelLessonBar';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const STUDENT = 'b1111111-1111-4111-8111-111111111111';
const LESSON = 'a1111111-1111-4111-8111-111111111111';
const NOW = '2026-12-18T14:10:00.000Z';
const WINDOW = {
  next: {
    lesson_id: LESSON,
    starts_at: '2026-12-18T14:00:00.000Z',
    ends_at: '2026-12-18T14:45:00.000Z',
    opens_at: '2026-12-18T13:45:00.000Z',
    closes_at: '2026-12-18T14:45:00.000Z',
    state: 'open',
  },
  server_now: NOW,
};
const RUNNING = {
  running: {
    lesson_id: LESSON,
    started_at: '2026-12-18T14:00:00.000Z',
    ends_at: '2026-12-18T14:45:00.000Z',
    inside: false,
  },
  server_now: NOW,
};
const base = `/teachers/me/channels/${STUDENT}`;
const answer = (running: unknown, window: unknown = WINDOW) => {
  mockApi.answer('GET', `${base}/running-lesson`, running);
  mockApi.answer('GET', `${base}/lesson-window`, window);
};
const LATE = '2026-12-18T14:46:00.000Z';
const draw = (more: object = {}) => {
  const onJoin = vi.fn();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <ChannelLessonBar
        refs={{ audience: 'teacher', studentId: STUDENT }}
        tz="Asia/Riyadh"
        onJoin={onJoin}
        {...more}
      />
    </QueryClientProvider>,
  );
  return onJoin;
};

describe('the chat lesson bar on the web', () => {
  afterEach(() => mockApi.reset());

  it('a live room pins the banner, whose join opens the lesson', async () => {
    answer(RUNNING);
    const onJoin = draw();
    fireEvent.click(await screen.findByRole('button', { name: t.lessonLive.join }));
    expect(onJoin).toHaveBeenCalledWith(LESSON);
    expect(screen.queryByRole('button', { name: new RegExp(t.lessonLive.call.call) })).toBeNull();
  });

  it('sticks under a page header that sticks too: its offset is the page’s --sticky-top', async () => {
    answer(RUNNING);
    draw();
    const join = await screen.findByRole('button', { name: t.lessonLive.join });
    const bar = join.closest('[aria-live]');
    expect(bar?.className.split(' ')).toContain('top-(--sticky-top)');
  });

  it('no live room: the call button from the lesson window instead', async () => {
    answer({ running: null, server_now: NOW });
    const onJoin = draw();
    await screen.findByText(/5:45|٥:٤٥/);
    fireEvent.click(screen.getByRole('button', { name: new RegExp(t.lessonLive.call.call) }));
    expect(onJoin).toHaveBeenCalledWith(LESSON);
    expect(screen.queryByRole('region', { name: t.lessonLive.running })).toBeNull();
  });

  it('past ends_at, still listed: time is up and the join stays (the server decides)', async () => {
    answer({ ...RUNNING, server_now: LATE }, { ...WINDOW, server_now: LATE });
    const onJoin = draw();
    const banner = await screen.findByRole('region', { name: t.lessonLive.running });
    expect(banner.textContent).toContain(t.lessonLive.timeUp);
    fireEvent.click(screen.getByRole('button', { name: t.lessonLive.join }));
    expect(onJoin).toHaveBeenCalledWith(LESSON);
  });

  it('past ends_at inside the room: time is up, and the way back stays', async () => {
    const inside = { running: { ...RUNNING.running, inside: true }, server_now: LATE };
    answer(inside, { ...WINDOW, server_now: LATE });
    draw();
    const banner = await screen.findByRole('region', { name: t.lessonLive.running });
    expect(banner.textContent).toContain(t.lessonLive.timeUp);
    expect(screen.getByRole('button', { name: t.lessonLive.back })).toBeTruthy();
  });

  it('past ends_at with no live room listed: the call button says no lesson', async () => {
    answer({ running: null, server_now: LATE }, { ...WINDOW, server_now: LATE });
    draw();
    expect(await screen.findByText(t.lessonLive.call.noLesson)).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.lessonLive.join })).toBeNull();
  });

  it('a refused join reads under the bar', async () => {
    answer(RUNNING);
    draw({ error: t.lessonLive.outsideWindow });
    expect(await screen.findByText(t.lessonLive.outsideWindow)).toBeTruthy();
  });
});
