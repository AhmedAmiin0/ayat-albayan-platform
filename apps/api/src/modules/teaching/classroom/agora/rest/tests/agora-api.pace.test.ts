import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LESSON_ROOM } from '@/modules/teaching/classroom/agora/agora.fakes';
import { answer, apiAnswering } from './agora-api.fakes';

// Agora takes ten calls a second from the whole account, and one refusal must not spare the rest.

const DONE = () => answer(200, { status: 'success', id: 1953 });
const BUSY = () => answer(429, { message: 'Too Many Requests' });
const numbers = (count: number): number[] => Array.from({ length: count }, (_, i) => i + 1);

/** `refused` numbers are answered with `res`, `times` times each. */
function refusing(refused: readonly number[], res: () => Response, times = Infinity) {
  const left = new Map(refused.map((uid) => [uid, times]));
  return apiAnswering((body) => {
    const { uid } = body as { uid: number };
    const more = left.get(uid) ?? 0;
    left.set(uid, more - 1);
    return more > 0 ? res() : DONE();
  });
}
const askedOf = (sent: ReturnType<typeof apiAnswering>['sent']): number[] =>
  sent().map(({ body }) => (body as { uid: number }).uid);

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('AgoraApi.banUids, many numbers', () => {
  it('asks a few at a time: never ten in a second', async () => {
    const { api, sent } = apiAnswering(DONE);
    const done = api.banUids(LESSON_ROOM, numbers(12), 60);
    await vi.advanceTimersByTimeAsync(0);
    expect(sent()).toHaveLength(4);
    await vi.advanceTimersByTimeAsync(999);
    expect(sent()).toHaveLength(8);
    await vi.advanceTimersByTimeAsync(1);
    expect(sent()).toHaveLength(12);
    expect(await done).toEqual([]);
  });

  it.each([
    ['too many calls', BUSY],
    ['an outage', () => answer(500)],
  ])('one refused for %s is asked once more, a second later', async (_why, res) => {
    const { api, sent } = refusing([2], res, 1);
    const done = api.banUids(LESSON_ROOM, [1, 2, 3], 60);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(await done).toEqual([]);
    expect(askedOf(sent)).toEqual([1, 2, 3, 2]);
  });

  it('one refused twice is answered with why, and the rest are out', async () => {
    const { api, sent } = refusing([1], BUSY);
    const done = api.banUids(LESSON_ROOM, [1, 2, 3], 60);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(await done).toEqual([{ uid: 1, error: expect.objectContaining({ status: 429 }) }]);
    expect(askedOf(sent)).toEqual([1, 2, 3, 1]);
  });

  it('a refusal that a second try cannot change is not tried again', async () => {
    const { api, sent } = refusing([1], () => answer(401, { message: 'Unauthorized' }));
    const missed = await Promise.all([
      api.banUids(LESSON_ROOM, [1], 60),
      vi.advanceTimersByTimeAsync(5_000),
    ]);
    expect(missed[0]).toEqual([{ uid: 1, error: expect.objectContaining({ status: 401 }) }]);
    expect(sent()).toHaveLength(1);
  });
});
