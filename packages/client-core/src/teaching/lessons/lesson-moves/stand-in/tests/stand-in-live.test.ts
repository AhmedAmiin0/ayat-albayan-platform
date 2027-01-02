import { QueryClient } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LIVE_LIST_THROTTLE_MS } from '../../../../../messaging/inbox';
import { refreshStandIns, standInStaleKeys } from '..';

const EVENT = {
  kind: 'lesson.stand_in_set',
  payload: { lesson_id: 'a1000000-0000-4000-8000-000000000001' },
};
const ROUND = standInStaleKeys(EVENT);

function watched() {
  const client = new QueryClient();
  const spy = vi.spyOn(client, 'invalidateQueries');
  const told = () => spy.mock.calls.map(([filters]) => filters?.queryKey);
  return { client, told };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('the lesson reads refresh at most once per LIVE_LIST_THROTTLE_MS', () => {
  it('a leave of twenty lessons decided in one go is two rounds, not twenty', async () => {
    const { client, told } = watched();
    for (let n = 0; n < 20; n += 1) refreshStandIns(client, EVENT);
    expect(told()).toEqual(ROUND);
    await vi.advanceTimersByTimeAsync(LIVE_LIST_THROTTLE_MS);
    expect(told()).toEqual([...ROUND, ...ROUND]);
  });

  it('one change alone refreshes at once and not again', async () => {
    const { client, told } = watched();
    refreshStandIns(client, EVENT);
    await vi.advanceTimersByTimeAsync(LIVE_LIST_THROTTLE_MS * 2);
    expect(told()).toEqual(ROUND);
  });

  it('an unknown event refreshes nothing and opens no window', () => {
    const { client, told } = watched();
    refreshStandIns(client, { kind: 'lesson_ring.updated', payload: {} });
    expect(told()).toEqual([]);
    refreshStandIns(client, EVENT);
    expect(told()).toEqual(ROUND);
  });

  it('each app client keeps its own window', () => {
    const one = watched();
    const two = watched();
    refreshStandIns(one.client, EVENT);
    refreshStandIns(two.client, EVENT);
    expect(two.told()).toEqual(ROUND);
  });
});
