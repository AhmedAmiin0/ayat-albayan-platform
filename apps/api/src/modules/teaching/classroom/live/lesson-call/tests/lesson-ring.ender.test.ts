import type { HttpException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import {
  aRing,
  GUARDIAN_PROFILE,
  LESSON_ID,
  NOW,
  person,
  RING_ID,
  TEACHER_PROFILE,
} from './lesson-call.builder';
import { fakeEnder, TOKEN } from './lesson-ring.fakes';

const AT = NOW.toISOString();
const who = { lessonId: LESSON_ID, identity: 'x-0123456789ab', at: AT };
const gone = async (p: Promise<unknown>) => {
  const e = (await p.catch((err: unknown) => err)) as HttpException;
  return [e.getStatus(), e.getResponse()];
};
const ENDED = [410, { code: 'ring_ended', message: 'ring_ended' }];
const cancelOf = (profileIds: string[]) => [{ ringId: RING_ID, profileIds }];

describe('LessonRingEnder: every end sends one cancel (docs/79 §2)', () => {
  it('registers itself for the room’s presence', () => {
    const { ender, hooks } = fakeEnder();
    ender.onModuleInit();
    expect(hooks.register).toHaveBeenCalledWith(ender);
  });

  it('answer by token: answered, one cancel to the callee’s phones', async () => {
    const { ender, rings, cancel } = fakeEnder({ ringing: [aRing().build()] });
    await ender.byToken({ id: RING_ID, token: TOKEN, state: 'answered' }, NOW);
    expect(rings.byToken).toHaveBeenCalledWith({
      id: RING_ID,
      tokenHash: 'a0484a6185b324e2f355194f334482fc79194cd805185155ddcf6804fdb9090a',
      state: 'answered',
      at: AT,
    });
    expect(cancel.mock.calls).toEqual([cancelOf([GUARDIAN_PROFILE])]);
  });

  it('decline by token works once: the second use is 410 ring_ended, no second cancel', async () => {
    const { ender, cancel } = fakeEnder({ ringing: [aRing().build()] });
    await ender.byToken({ id: RING_ID, token: TOKEN, state: 'declined' }, NOW);
    const again = ender.byToken({ id: RING_ID, token: TOKEN, state: 'declined' }, NOW);
    expect(await gone(again)).toEqual(ENDED);
    expect(cancel).toHaveBeenCalledTimes(1);
  });

  it('a wrong token, an unknown ring or an ended one all read the same 410', async () => {
    const { ender, cancel } = fakeEnder({ ringing: [aRing().build()] });
    const wrong = ender.byToken({ id: RING_ID, token: 'z'.repeat(43), state: 'declined' }, NOW);
    expect(await gone(wrong)).toEqual(ENDED);
    const unknown = ender.byToken({ id: 'other', token: TOKEN, state: 'answered' }, NOW);
    expect(await gone(unknown)).toEqual(ENDED);
    expect(cancel).not.toHaveBeenCalled();
  });

  it('the callee coming in answers the ring; anyone else changes nothing', async () => {
    const stranger = fakeEnder({ ringing: [aRing().build()], person: person({ user_id: 'x' }) });
    await stranger.ender.joined(who);
    expect(stranger.cancel).not.toHaveBeenCalled();
    const guardian = person({ user_id: GUARDIAN_PROFILE });
    const { ender, rings, cancel } = fakeEnder({ ringing: [aRing().build()], person: guardian });
    await ender.joined(who);
    await ender.joined(who);
    expect(rings.ids).toHaveBeenCalledWith({ ids: [RING_ID], state: 'answered', at: AT });
    expect(cancel.mock.calls).toEqual([cancelOf([GUARDIAN_PROFILE])]);
  });

  it('the teacher coming in answers the family’s ring', async () => {
    const teacher = person({ role: 'teacher', user_id: TEACHER_PROFILE });
    const { ender, cancel } = fakeEnder({
      ringing: [aRing().toTeacher().build()],
      person: teacher,
    });
    await ender.joined(who);
    expect(cancel.mock.calls).toEqual([cancelOf([TEACHER_PROFILE])]);
  });

  it('no ringing ring: the participant is never read', async () => {
    const { ender, people } = fakeEnder();
    await ender.joined(who);
    await ender.left(who);
    expect(people.participant).not.toHaveBeenCalled();
  });

  it('an unknown participant ends nothing', async () => {
    const { ender, rings } = fakeEnder({ ringing: [aRing().build()], person: null });
    await ender.joined(who);
    expect(rings.ids).toHaveBeenCalledWith({ ids: [], state: 'answered', at: AT });
  });

  it('the caller leaving cancels the ring; the callee leaving does not', async () => {
    const callee = fakeEnder({
      ringing: [aRing().build()],
      person: person({ user_id: GUARDIAN_PROFILE }),
    });
    await callee.ender.left(who);
    expect(callee.cancel).not.toHaveBeenCalled();
    const caller = person({ role: 'teacher', user_id: TEACHER_PROFILE });
    const { ender, rings, cancel } = fakeEnder({ ringing: [aRing().build()], person: caller });
    await ender.left(who);
    expect(rings.ids).toHaveBeenCalledWith({ ids: [RING_ID], state: 'cancelled', at: AT });
    expect(cancel).toHaveBeenCalledTimes(1);
  });

  it('the lesson ending for everyone cancels each ring once', async () => {
    const two = [aRing().build(), aRing().toTeacher().with({ id: 'r-2' }).build()];
    const { ender, cancel } = fakeEnder({ ringing: two });
    await ender.lessonEnded(LESSON_ID, NOW);
    await ender.lessonEnded(LESSON_ID, NOW);
    expect(cancel.mock.calls.map(([c]) => c.ringId)).toEqual([RING_ID, 'r-2']);
  });

  it('time out: missed, the callee’s bell notice, and one cancel; a live ring waits', async () => {
    const late = aRing().with({ id: 'r-live', ends_at: '2026-10-05T16:11:00.000Z' }).build();
    const { ender, cancel, notifyProfiles } = fakeEnder({ ringing: [aRing().build(), late] });
    expect(await ender.expire(new Date('2026-10-05T16:10:30.000Z'))).toBe(1);
    expect(notifyProfiles.mock.calls).toEqual([
      [
        {
          kind: 'lesson_call_missed',
          subject: `ring:${RING_ID}`,
          vars: { caller: 'أبرار' },
          data: { lessonId: LESSON_ID, studentId: aRing().build().student_id, ringId: RING_ID },
          profileIds: [GUARDIAN_PROFILE],
        },
      ],
    ]);
    expect(cancel.mock.calls).toEqual([cancelOf([GUARDIAN_PROFILE])]);
    expect(await ender.expire(new Date('2026-10-05T16:10:40.000Z'))).toBe(0);
  });
});
