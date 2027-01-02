import { describe, expect, it } from 'vitest';
import { fakeDb, type FakeResult } from '@/common/db/testing/fake-db';
import { ADMIN, LESSON_ID } from '@/modules/teaching/lessons/lessons.fakes';
import { KeepInLeave, LeavesRepo } from '@/modules/teaching/lessons/reschedule/stand-in/leaves';

const LEAVE = 'e1000000-0000-4000-8000-000000000001';
const SEEN = '2026-10-04T14:00:00.000Z';
const RPC = 'rpc:keep_lesson_in_leave';

function setup(answer: FakeResult) {
  const { db, calls } = fakeDb({ [RPC]: [answer] });
  const service = new KeepInLeave(new LeavesRepo(db));
  const asked = { lessonId: LESSON_ID, timeOffId: LEAVE, actorId: ADMIN.id };
  const keep = (seen: { expectedStartsAt?: string } = {}) => service.keep({ ...asked, ...seen });
  return { keep, calls };
}

describe('KeepInLeave: the lesson stays as usual', () => {
  it('asks the database once, with who answered', async () => {
    const { keep, calls } = setup({ data: 'kept' });
    await expect(keep()).resolves.toBe(true);
    const args = { p_lesson: LESSON_ID, p_time_off: LEAVE, p_actor: ADMIN.id };
    expect(calls).toEqual([{ table: RPC, method: 'rpc', args: [args] }]);
  });

  it('names the hour the sender saw, so the locked lesson can be compared with it', async () => {
    const { keep, calls } = setup({ data: 'kept' });
    await keep({ expectedStartsAt: SEEN });
    expect(calls[0]?.args).toEqual([expect.objectContaining({ p_expected_starts_at: SEEN })]);
  });

  it('a second press is no new answer, and no error', async () => {
    await expect(setup({ data: 'already' }).keep()).resolves.toBe(false);
  });

  it.each([
    ['not_in_leave', 404, 'not_in_leave'],
    ['closed', 409, 'invalid_transition'],
    ['moved', 409, 'stale_time'],
  ])('%s: %s %s', async (answer, status, code) => {
    await expect(setup({ data: answer }).keep()).rejects.toMatchObject({
      status,
      response: { code },
    });
  });

  it('an answer nobody planned is an error, not a yes', async () => {
    await expect(setup({ data: null }).keep()).rejects.toThrow();
  });
});
