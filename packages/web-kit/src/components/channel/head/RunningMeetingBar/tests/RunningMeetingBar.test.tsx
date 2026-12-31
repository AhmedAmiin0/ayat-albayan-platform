import { joinTracker } from '@ab/client-core';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { RunningMeetingBar } from '@ab/web-kit/components/channel/head/RunningMeetingBar';
import { RunningMeetingBarShowcase } from '@ab/web-kit/components/channel/head/RunningMeetingBar/RunningMeetingBar.showcase';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const w = t.meetingLive;
const STUDENT = 'b1111111-1111-4111-8111-111111111111';
const MEETING = 'c1111111-1111-4111-8111-111111111111';
const at = (time: string) => `2026-12-18T${time}:00.000Z`;
const answer = (now: string, over: object | null = {}) =>
  mockApi.answer('GET', `/portal/students/${STUDENT}/meetings/running`, {
    running: over && {
      ...{ id: MEETING, title: 'متابعة', starts_at: at('14:00'), planned_end_at: at('15:00') },
      ...{ opens_at: at('13:45'), closes_at: at('17:00') },
      ...over,
    },
    server_now: at(now),
  });
const draw = (more: object = {}) => {
  const onJoin = vi.fn();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <RunningMeetingBar studentId={STUDENT} tz="Asia/Riyadh" onJoin={onJoin} {...more} />
    </QueryClientProvider>,
  );
  return onJoin;
};

describe('the running meeting bar on the web', () => {
  beforeEach(() => mockApi.reset());
  afterEach(() => vi.useRealTimers());

  it('an open meeting: it says open, names it, and join opens it', async () => {
    answer('14:10');
    const onJoin = draw();
    const bar = await screen.findByRole('region', { name: w.open });
    expect(bar.textContent).toContain('متابعة');
    fireEvent.click(within(bar).getByRole('button', { name: w.joinLabel }));
    expect(onJoin).toHaveBeenCalledWith(MEETING);
  });

  it('before the start it says when, in the viewer’s zone', async () => {
    answer('13:50');
    draw();
    expect((await screen.findByRole('region')).textContent).toMatch(/5:00|٥:٠٠/);
  });

  it('it appears at opens_at and leaves at closes_at by itself', async () => {
    vi.useFakeTimers();
    // The chat's socket is joined, so between the two instants nothing is polled.
    const socket = joinTracker({ audience: 'portal', studentId: STUDENT });
    socket(true);
    answer('13:44', { closes_at: at('13:46') });
    draw();
    await act(async () => vi.advanceTimersByTimeAsync(1_000));
    expect(screen.queryByRole('region')).toBeNull();
    await act(async () => vi.advanceTimersByTimeAsync(75_000));
    expect(screen.getByRole('region')).toBeTruthy();
    await act(async () => vi.advanceTimersByTimeAsync(75_000));
    expect(screen.queryByRole('region')).toBeNull();
    socket(false);
  });

  it('a join on its way waits and says so; a refusal stays in words with no bar', async () => {
    answer('14:10');
    draw({ busy: true });
    const join = await screen.findByRole('button', { name: w.joining });
    expect(join.getAttribute('aria-busy')).toBe('true');
    expect(join.hasAttribute('disabled')).toBe(true);
    answer('14:10', null);
    draw({ error: t.classroom.error.meeting_ended });
    expect(screen.getByRole('alert').textContent).toContain(t.classroom.error.meeting_ended);
  });

  it('the showcase draws every state in every direction and theme', () => {
    render(<RunningMeetingBarShowcase />);
    for (const key of ['rtl-light', 'rtl-dark', 'ltr-light', 'ltr-dark']) {
      const frame = screen.getByRole('region', { name: key });
      expect(within(frame).getAllByRole('button', { name: w.joinLabel })).toHaveLength(3);
      expect(within(frame).getAllByRole('button', { name: w.joining })).toHaveLength(1);
      expect(frame.getAttribute('dir')).toBe(key.slice(0, 3));
    }
  });
});
