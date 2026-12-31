import { portalMeetingRoutes, type PortalRunningMeeting } from '@ab/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Call } from '../../../core/http';
import { meetingBar, runningMeetingQueryOptions, runningMeetingSamples } from './index';

const STUDENT = '11111111-1111-4111-8111-111111111111';
const MEETING = '33333333-3333-4333-8333-333333333333';
const words = {
  open: 'مفتوح',
  startsAt: 'يبدأ {time}',
  join: 'انضم',
  joinLabel: 'انضم إلى الاجتماع',
  joining: 'جارٍ',
};
const at = (time: string) => `2026-12-18T${time}:00.000Z`;
const scheduled = {
  ...{ id: MEETING, title: 'متابعة', starts_at: at('14:00'), planned_end_at: at('15:00') },
  ...{ opens_at: at('13:45'), closes_at: at('17:00') },
};
const NOW_MS = Date.parse('2026-12-18T14:00:00.000Z');
const asCall = (fn: unknown) => fn as Call;
type Meeting = Omit<typeof scheduled, 'starts_at' | 'planned_end_at'> & {
  starts_at: string | null;
  planned_end_at: string | null;
};
const bar = (now: string, running: Meeting | null = scheduled, elapsedMs = 0) =>
  meetingBar({
    read: { running, next_opens_at: null, server_now: at(now) },
    elapsedMs,
    words,
    timeText: (iso) => iso.slice(11, 16),
  });

describe('meetingBar: what a child’s chat says about its meeting', () => {
  it('appears by itself at opens_at: the server’s now plus the time on screen', () => {
    expect(bar('13:44')).toBeNull();
    expect(bar('13:44', scheduled, 59_999)).toBeNull();
    expect(bar('13:44', scheduled, 60_000)?.meetingId).toBe(MEETING);
  });

  it('leaves after closes_at', () => {
    expect(bar('17:00')).not.toBeNull();
    expect(bar('17:00', scheduled, 1)).toBeNull();
  });

  it('before the start it says when; from the start that the meeting is open', () => {
    expect(bar('13:50')).toEqual({
      ...{ meetingId: MEETING, title: 'يبدأ 14:00', meta: 'متابعة', label: 'يبدأ 14:00، متابعة' },
      ...{ action: 'انضم', actionLabel: 'انضم إلى الاجتماع' },
    });
    expect(bar('13:59')?.title).toBe('يبدأ 14:00');
    expect(bar('14:00')?.title).toBe('مفتوح');
  });

  it('an instant meeting is open', () => {
    const instant = { ...scheduled, starts_at: null, planned_end_at: null };
    expect(bar('13:50', instant)?.title).toBe('مفتوح');
  });

  it('a join on its way: the button says so', () => {
    const read = { running: scheduled, next_opens_at: null, server_now: at('14:00') };
    const busy = meetingBar({ read, elapsedMs: 0, words, timeText: String, busy: true });
    expect([busy?.action, busy?.actionLabel]).toEqual(['جارٍ', 'جارٍ']);
  });

  it('nothing read, or no meeting: no bar', () => {
    expect(bar('14:00', null)).toBeNull();
    expect(meetingBar({ read: undefined, elapsedMs: 0, words, timeText: String })).toBeNull();
  });
});

/** A query's state, its answer `ageMs` old. */
const stateOf = (data: PortalRunningMeeting | undefined, ageMs = 0) => ({
  state: { data, dataUpdatedAt: NOW_MS - ageMs },
});

describe('runningMeetingQueryOptions', () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ['Date'], now: NOW_MS }));
  afterEach(() => vi.useRealTimers());

  it('counts from the answer’s own age, and slowly again once a due read has failed', () => {
    const { refetchInterval } = runningMeetingQueryOptions(asCall(null), STUDENT);
    const data = { running: scheduled, next_opens_at: null, server_now: at('16:59') };
    expect(refetchInterval(stateOf(data, 40_000))).toBe(21_000);
    expect(refetchInterval(stateOf(data, 60_500))).toBe(500);
    expect(refetchInterval(stateOf(data, 61_000))).toBe(60_000);
    expect(refetchInterval(stateOf(data, 3_600_000))).toBe(60_000);
  });

  it('reads once more just after the meeting shown closes or the next one opens; else never', () => {
    const { refetchInterval } = runningMeetingQueryOptions(asCall(null), STUDENT);
    const next = (running: Meeting | null, next_opens_at: string | null = null) =>
      refetchInterval(stateOf({ running, next_opens_at, server_now: at('16:59') }));
    expect(next(scheduled)).toBe(61_000);
    expect(next(null)).toBe(false);
    const later = { ...scheduled, closes_at: at('18:00') };
    expect(next(later, at('17:29'))).toBe(30 * 60_000 + 1_000);
    expect(next(scheduled, at('17:29'))).toBe(61_000);
    expect(next(null, at('17:29'))).toBe(30 * 60_000 + 1_000);
    expect(refetchInterval(stateOf(undefined))).toBe(false);
  });

  it('without live events it reads each minute too, or sooner when something changes', () => {
    const { refetchInterval } = runningMeetingQueryOptions(asCall(null), STUDENT, { live: false });
    const next = (running: Meeting | null, now: string) => {
      const data = { running, next_opens_at: null, server_now: now };
      return refetchInterval(stateOf(data));
    };
    expect(next(scheduled, at('14:00'))).toBe(60_000);
    expect(next(null, at('14:00'))).toBe(60_000);
    expect(next(scheduled, '2026-12-18T16:59:30.000Z')).toBe(31_000);
    expect(refetchInterval(stateOf(undefined))).toBe(60_000);
  });

  it('reads the route under its own key, and again each time the chat is back on screen', async () => {
    const answer = { running: null, next_opens_at: null, server_now: at('14:00') };
    const call = vi.fn(async () => answer);
    const options = runningMeetingQueryOptions(asCall(call), STUDENT);
    expect(options.queryKey).toEqual(portalMeetingRoutes.running.key.of({ id: STUDENT }));
    expect(options).toMatchObject({
      staleTime: 0,
      refetchOnMount: true,
      refetchOnWindowFocus: true,
    });
    await options.queryFn();
    expect(call).toHaveBeenCalledWith(
      expect.objectContaining({ path: `/portal/students/${STUDENT}/meetings/running` }),
    );
  });
});

it('runningMeetingSamples: one meeting is open, the other says when it starts', () => {
  const client = runningMeetingSamples(asCall(null));
  const titleOf = (id: string) => {
    const { queryKey } = runningMeetingQueryOptions(asCall(null), id);
    const read = client.getQueryData<PortalRunningMeeting>(queryKey);
    return meetingBar({ read, elapsedMs: 0, words, timeText: (iso) => iso.slice(11, 16) })?.title;
  };
  expect([titleOf('open'), titleOf('early')]).toEqual(['مفتوح', 'يبدأ 14:00']);
});
