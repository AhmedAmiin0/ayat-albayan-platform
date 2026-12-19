import { HttpException } from '@nestjs/common';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { errorCode } from '@/common/http/errors';
import { aRing, LESSON, NOW, RING_ID, STUDENT } from './lesson-ring.builder';
import { found, GUARDIAN, OTHER_GUARDIAN, STUDENT_LOGIN, TEACHER } from './lesson-ring.fakes';
import { wiredRing } from './ring-wired.test-util';

const refused = (call: Promise<unknown>) =>
  call.then(
    () => null,
    (e: unknown) => [e instanceof HttpException ? e.getStatus() : 0, errorCode(e)],
  );

const UNKNOWN = '99999999-9999-4999-8999-999999999999';

beforeAll(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
});
afterAll(() => vi.useRealTimers());

describe('answering a ring', () => {
  it('writes the callee answer with who and when, and reads it back', async () => {
    const w = await wiredRing();
    const joined = await w.service.answer(GUARDIAN, { ringId: RING_ID, answer: 'joined' });
    expect(joined).toEqual({ status: 'joined' });
    expect(w.repo.answerRing).toHaveBeenCalledWith({
      id: RING_ID,
      answer: 'joined',
      by: GUARDIAN.id,
      now: NOW,
    });
  });

  it('declines touching nothing but the ring, and pushes nothing', async () => {
    const w = await wiredRing();
    const declined = await w.service.answer(STUDENT_LOGIN, { ringId: RING_ID, answer: 'declined' });
    expect(declined).toEqual({ status: 'declined' });
    expect(w.repo.insertRing).not.toHaveBeenCalled();
    expect(w.repo.lessonForRing).not.toHaveBeenCalled();
    expect(w.push.notifyProfiles).not.toHaveBeenCalled();
  });

  it('answers 410 ring_over once the ring was answered or stopped ringing', async () => {
    const w = await wiredRing();
    w.repo.answerRing.mockResolvedValueOnce(null);
    const late = w.service.answer(GUARDIAN, { ringId: RING_ID, answer: 'joined' });
    expect(await refused(late)).toEqual([410, 'ring_over']);
  });

  it('answers 404 to the caller, another family and an unknown ring, writing nothing', async () => {
    const w = await wiredRing();
    const answer = 'joined' as const;
    for (const actor of [TEACHER, OTHER_GUARDIAN]) {
      const call = w.service.answer(actor, { ringId: RING_ID, answer });
      expect(await refused(call)).toEqual([404, 'ring_not_found']);
    }
    const unknown = w.service.answer(GUARDIAN, { ringId: UNKNOWN, answer });
    expect(await refused(unknown)).toEqual([404, 'ring_not_found']);
    expect(w.repo.answerRing).not.toHaveBeenCalled();
  });
});

describe('reading a ring', () => {
  it('shows the family who rings, without the student code', async () => {
    const w = await wiredRing();
    expect(await w.service.call(GUARDIAN, RING_ID)).toEqual({
      id: RING_ID,
      lesson_id: LESSON,
      student_id: STUDENT,
      direction: 'teacher_to_family',
      caller_name: 'محمد علي',
      student_code: null,
      starts_at: '2026-12-20T10:00:00.000Z',
      ends_at: '2026-12-20T10:30:00.000Z',
      status: 'ringing',
      expires_at: aRing().build().expires_at,
      server_now: NOW.toISOString(),
    });
  });

  it('shows the teacher the student who rings, with the code', async () => {
    const w = await wiredRing();
    w.repo.ringById.mockResolvedValueOnce(found(aRing().fromFamily().missed().build()));
    const call = await w.service.call(TEACHER, RING_ID);
    expect([call.caller_name, call.student_code, call.status]).toEqual([
      'عبد الله أحمد',
      'AB-1001',
      'missed',
    ]);
  });

  it('answers 404 to anyone the ring is not for', async () => {
    const w = await wiredRing();
    expect(await refused(w.service.call(TEACHER, RING_ID))).toEqual([404, 'ring_not_found']);
  });
});
