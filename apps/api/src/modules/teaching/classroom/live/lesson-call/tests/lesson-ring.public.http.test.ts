import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { aRing, RING_ID } from './lesson-call.builder';
import { doubles, lessonCallApp } from './lesson-call.test-app';

const TOKEN = 'k'.repeat(43);
const decline = `/public/lesson-rings/${RING_ID}/decline`;
const answer = `/public/lesson-rings/${RING_ID}/answer`;

describe('the public ring routes (no session; docs/79 §5)', () => {
  let h: Awaited<ReturnType<typeof lessonCallApp>>;
  beforeAll(async () => {
    h = await lessonCallApp();
  });
  afterAll(() => h.app.close());
  beforeEach(() => {
    Object.assign(h.rings, doubles().rings);
    Object.assign(h.signal, doubles().signal);
  });

  const post = (url: string, body: object = { token: TOKEN }) =>
    h.call({ method: 'POST', url, body });

  it('decline and answer by token: 204, the ring ended as each, one cancel each', async () => {
    const declined = await post(decline);
    expect([declined.statusCode, declined.body]).toEqual([204, '']);
    expect((await post(answer)).statusCode).toBe(204);
    expect(h.rings.byToken.mock.calls.map(([i]) => i)).toEqual([
      expect.objectContaining({ id: RING_ID, state: 'declined' }),
      expect.objectContaining({ id: RING_ID, state: 'answered' }),
    ]);
    expect(h.signal.cancel).toHaveBeenCalledTimes(2);
  });

  it('a used, wrong or ended token: 410 ring_ended, the same answer, no lesson data', async () => {
    h.rings.byToken.mockResolvedValueOnce(aRing().build()).mockResolvedValue(null);
    expect((await post(decline)).statusCode).toBe(204);
    const again = await post(decline);
    expect([again.statusCode, again.json()]).toEqual([
      410,
      { code: 'ring_ended', message: 'ring_ended' },
    ]);
    expect((await post(answer)).json()).toEqual({ code: 'ring_ended', message: 'ring_ended' });
    expect(h.signal.cancel).toHaveBeenCalledTimes(1);
  });

  it('a token of the wrong shape or a bad id is 400, before any database read', async () => {
    expect((await post(decline, { token: 'short' })).statusCode).toBe(400);
    expect((await post('/public/lesson-rings/nope/decline')).statusCode).toBe(400);
    expect(h.rings.byToken).not.toHaveBeenCalled();
  });

  it('hammering one ring from one address: 429 too_many_requests', async () => {
    h.rings.byToken.mockResolvedValue(null);
    const statuses: number[] = [];
    for (let i = 0; i < 11; i += 1) statuses.push((await post(answer)).statusCode);
    expect(statuses.at(-1)).toBe(429);
  });
});
