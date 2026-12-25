import { describe, expect, it, vi } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import { RoomPersonRepo } from '@/modules/teaching/classroom/moderation/room-person.repo';

const DUPLICATE = { status: 409, body: { message: 'duplicate' } };
const FAILED = { status: 500, body: 'db error XX000: boom' };
const KICKED = [{ userId: 'u1' }];

describe('RoomPersonRepo.identitiesOf', () => {
  it('everyone inside, and who went out while a token of theirs may still let them in', async () => {
    vi.useFakeTimers({ now: new Date('2026-10-05T17:00:00.000Z') });
    const seen = [
      { identity: 'guest-1', left_at: null },
      { identity: 'guest-2', left_at: '2026-10-05T16:30:00.000Z' },
    ];
    const { db, calls } = fakeDb({ classroom_participants: [{ data: seen }] });
    const found = await new RoomPersonRepo(db).identitiesOf('l1', KICKED);
    vi.useRealTimers();
    expect(found).toEqual({ inside: ['guest-1'], left: ['guest-2'] });
    const filters = calls.filter((c) => c.method === 'or').map((c) => c.args[0]);
    expect(filters).toEqual([
      'user_id.in.(u1)',
      'left_at.is.null,joined_at.gte.2026-10-05T13:00:00.000Z',
    ]);
    // The read is bounded: who is inside must never be the part that is cut.
    expect(calls.filter((c) => c.method === 'order').map((c) => c.args)).toEqual([
      ['left_at', { ascending: false, nullsFirst: true }],
      ['joined_at', { ascending: false }],
    ]);
  });
});

describe('RoomPersonRepo error paths: the answer a failed query gives today', () => {
  it('a unique violation is 409 duplicate', async () => {
    const { db } = fakeDb({ classroom_participants: [{ error: PG_ERRORS.unique }] });
    expect(await answerOfRejection(new RoomPersonRepo(db).identitiesOf('l1', KICKED))).toEqual(
      DUPLICATE,
    );
  });

  it('any other error is a 500 naming the code', async () => {
    const { db } = fakeDb({ classroom_participants: [{ error: PG_ERRORS.other }] });
    expect(await answerOfRejection(new RoomPersonRepo(db).identitiesOf('l1', KICKED))).toEqual(
      FAILED,
    );
  });
});
