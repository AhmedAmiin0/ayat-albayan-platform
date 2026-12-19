import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { LessonRingRepo } from '@/modules/teaching/classroom/live/lesson-call/store/lesson-ring.repo';
import { aRing, LESSON_ID, NOW, RING_ID } from './lesson-call.builder';

const AT = NOW.toISOString();
const chainOf = (calls: { method: string; args: unknown[] }[]) =>
  calls.map((c) => [c.method, c.args]);

describe('LessonRingRepo: a ring ends once, only from ringing', () => {
  it('byToken: the id, ringing and the token hash all match, or nothing ends', async () => {
    const { db, calls } = fakeDb({ lesson_rings: [{ data: [] }] });
    const ended = await new LessonRingRepo(db).byToken({
      id: RING_ID,
      tokenHash: 'f'.repeat(64),
      state: 'declined',
      at: AT,
    });
    expect(ended).toBeNull();
    expect(chainOf(calls)).toEqual(
      expect.arrayContaining([
        ['update', [{ state: 'declined', ended_at: AT }]],
        ['match', [{ id: RING_ID, state: 'ringing', decline_token_hash: 'f'.repeat(64) }]],
      ]),
    );
  });

  it('byToken: the ring that ended', async () => {
    const { db } = fakeDb({ lesson_rings: [{ data: [aRing().build()] }] });
    const input = { id: RING_ID, tokenHash: 'f'.repeat(64), state: 'answered' as const, at: AT };
    expect(await new LessonRingRepo(db).byToken(input)).toEqual(aRing().build());
  });

  it('ids: one update for every ring of the batch still ringing', async () => {
    const { db, calls, trips } = fakeDb({ lesson_rings: [{ data: [aRing().build()] }] });
    const ended = await new LessonRingRepo(db).ids({
      ids: [RING_ID, 'r-2'],
      state: 'answered',
      at: AT,
    });
    expect(ended).toHaveLength(1);
    expect(trips).toEqual(['lesson_rings']);
    expect(chainOf(calls)).toEqual(
      expect.arrayContaining([
        ['in', ['id', [RING_ID, 'r-2']]],
        ['eq', ['state', 'ringing']],
      ]),
    );
  });

  it('ids: none to end, no query', async () => {
    const { db, trips } = fakeDb({});
    expect(await new LessonRingRepo(db).ids({ ids: [], state: 'cancelled', at: AT })).toEqual([]);
    expect(trips).toEqual([]);
  });

  it('lesson: every ring of the lesson still ringing', async () => {
    const { db, calls } = fakeDb({ lesson_rings: [{ data: [] }] });
    await new LessonRingRepo(db).lesson({ lessonId: LESSON_ID, state: 'cancelled', at: AT });
    expect(chainOf(calls)).toEqual(
      expect.arrayContaining([['match', [{ lesson_id: LESSON_ID, state: 'ringing' }]]]),
    );
  });

  it('expired: the rings past their end become missed', async () => {
    const { db, calls } = fakeDb({ lesson_rings: [{ data: [] }] });
    await new LessonRingRepo(db).expired(NOW);
    expect(chainOf(calls)).toEqual(
      expect.arrayContaining([
        ['update', [{ state: 'missed', ended_at: AT }]],
        ['eq', ['state', 'ringing']],
        ['lte', ['ends_at', AT]],
      ]),
    );
  });

  it('ringing: the lesson’s rings still ringing, parsed', async () => {
    const { db } = fakeDb({ lesson_rings: [{ data: [aRing().build()] }] });
    expect(await new LessonRingRepo(db).ringing(LESSON_ID)).toEqual([aRing().build()]);
  });

  it('a row of the wrong shape fails instead of ending a ring blindly', async () => {
    const { db } = fakeDb({ lesson_rings: [{ data: [{ ...aRing().build(), state: 'lost' }] }] });
    await expect(new LessonRingRepo(db).ringing(LESSON_ID)).rejects.toThrow();
  });
});
