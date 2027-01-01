import { afterEach, describe, expect, it, vi } from 'vitest';
import { CONFIG } from '@/modules/teaching/classroom/classroom.fakes';
import { type Answer, answering, callsOf, CLOUD, repoFake, serversOf } from './room-servers.fakes';

// After the limit an empty Cloud room moves to our server. Only a definite answer means empty
// (docs/80 §2); a moved room is closed on Cloud, so whoever was still there rejoins the others.

const FULL = 82 * 60;
const onCloud = () =>
  repoFake({ server: 'cloud', pinned_at: '2026-12-20T15:30:00.000Z', used_minutes: FULL });
const joining = (cloud: Answer, drop: Answer = 'empty') => {
  const t = serversOf({ repo: onCloud(), http: answering({ cloud, drop }) });
  return { t, pending: t.admit() };
};
const DROP = 'academy.livekit.cloud DeleteRoom';
const LIST = 'academy.livekit.cloud ListParticipants';

afterEach(() => {
  vi.useRealTimers();
});

describe('RoomServers.admit: an empty Cloud room after the limit', () => {
  it.each(['empty', 404, 401] as const)('a definite «nobody» (%s) moves it at once', async (c) => {
    const { t, pending } = joining(c);
    expect(await pending).toBe(CONFIG);
    expect(callsOf(t.http)).toEqual([LIST, DROP]);
    expect(t.repo.moveToLocal).toHaveBeenCalled();
  });

  it('someone inside keeps it on Cloud and closes nothing', async () => {
    const { t, pending } = joining('people');
    expect(await pending).toBe(CLOUD);
    expect(callsOf(t.http)).toEqual([LIST]);
  });

  it.each([503, 'network'] as const)('%s is asked once more before it moves', async (c) => {
    const { t, pending } = joining(c);
    expect(await pending).toBe(CONFIG);
    expect(callsOf(t.http)).toEqual([LIST, LIST, DROP]);
  });

  it('a second answer with someone inside keeps it on Cloud', async () => {
    const http = answering({ cloud: 'people' });
    http.mockImplementationOnce(async () => new Response('{}', { status: 503 }));
    expect(await serversOf({ repo: onCloud(), http }).admit()).toBe(CLOUD);
    expect(http).toHaveBeenCalledTimes(2);
  });

  it('two timeouts of 5 seconds each, then it moves: the join stays well under 30 s', async () => {
    vi.useFakeTimers();
    const { t, pending } = joining('hang');
    await vi.advanceTimersByTimeAsync(10_000);
    expect(await pending).toBe(CONFIG);
    expect(t.repo.moveToLocal).toHaveBeenCalled();
  });

  it('a DeleteRoom that fails changes nothing for the joiner', async () => {
    const { t, pending } = joining('empty', 500);
    expect(await pending).toBe(CONFIG);
    expect(t.repo.moveToLocal).toHaveBeenCalled();
  });

  it('a DeleteRoom that never answers does not hold the join', async () => {
    const { pending } = joining('empty', 'hang');
    expect(await pending).toBe(CONFIG);
  });
});
