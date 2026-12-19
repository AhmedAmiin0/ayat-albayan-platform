import { HttpException } from '@nestjs/common';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { errorCode } from '@/common/http/errors';
import {
  aRing,
  aRingLesson,
  GUARDIAN_PROFILE,
  LESSON,
  NOW,
  OTHER_STUDENT,
  RING_ID,
  STUDENT,
  STUDENT_PROFILE,
  TEACHER_PROFILE,
} from './lesson-ring.builder';
import { ADMIN, GUARDIAN, OTHER_GUARDIAN, OTHER_TEACHER, TEACHER } from './lesson-ring.fakes';
import { wiredRing } from './ring-wired.test-util';

/** [status, code] of a refused call. */
const refused = (call: Promise<unknown>) =>
  call.then(
    () => null,
    (e: unknown) => [e instanceof HttpException ? e.getStatus() : 0, errorCode(e)],
  );

const toStudent = { lessonId: LESSON, studentId: STUDENT };
const family = { studentId: STUDENT, lessonId: LESSON };

beforeAll(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
});
afterAll(() => vi.useRealTimers());

describe('the teacher rings a student', () => {
  it('writes the first ring and rings the guardian and the student login at once', async () => {
    const w = await wiredRing();
    const started = await w.service.ring(TEACHER, toStudent);
    expect(w.repo.insertRing).toHaveBeenCalledWith({
      lesson_id: LESSON,
      student_id: STUDENT,
      direction: 'teacher_to_family',
      seq: 1,
      caller_profile_id: TEACHER_PROFILE,
    });
    expect(w.push.notifyProfiles).toHaveBeenCalledWith({
      kind: 'lesson_ring_call',
      subject: `ring:${RING_ID}`,
      vars: { name: 'محمد علي' },
      data: { ringId: RING_ID, lessonId: LESSON, studentId: STUDENT },
      profileIds: [GUARDIAN_PROFILE, STUDENT_PROFILE],
    });
    const ring = { id: RING_ID, status: 'ringing', expires_at: aRing().build().expires_at };
    expect(started).toEqual({ server_now: NOW.toISOString(), ring, left: 1 });
  });

  it('writes the second ring once the first is over, and has none left after it', async () => {
    const w = await wiredRing();
    w.repo.ringsOf.mockResolvedValueOnce([aRing().missed().build()]);
    const started = await w.service.ring(TEACHER, toStudent);
    expect(w.repo.insertRing.mock.calls[0]?.[0].seq).toBe(2);
    expect(started.left).toBe(0);
  });

  it('refuses with 409 and its reason, writing and ringing nothing', async () => {
    const inside = aRingLesson().inside({ user_id: GUARDIAN_PROFILE }).build();
    const cases = [
      { wiring: { switches: { lesson_ring_call_enabled: false } }, code: 'ring_off' },
      { wiring: { lesson: aRingLesson().onMeet().build() }, code: 'not_platform' },
      { wiring: { lesson: inside }, code: 'callee_in_room' },
    ];
    for (const { wiring, code } of cases) {
      const w = await wiredRing(wiring);
      expect(await refused(w.service.ring(TEACHER, toStudent))).toEqual([409, code]);
      expect(w.repo.insertRing).not.toHaveBeenCalled();
      expect(w.push.notifyProfiles).not.toHaveBeenCalled();
    }
  });

  it('refuses a third ring and a ring while one is still ringing', async () => {
    const w = await wiredRing();
    w.repo.ringsOf.mockResolvedValueOnce([aRing().build()]);
    expect(await refused(w.service.ring(TEACHER, toStudent))).toEqual([409, 'already_ringing']);
    const two = [aRing().missed().build(), aRing().missed().second().build()];
    w.repo.ringsOf.mockResolvedValueOnce(two);
    expect(await refused(w.service.ring(TEACHER, toStudent))).toEqual([409, 'ring_limit']);
  });

  it('refuses a student who is not on the lesson with 404', async () => {
    const w = await wiredRing();
    const other = { lessonId: LESSON, studentId: OTHER_STUDENT };
    expect(await refused(w.service.ring(TEACHER, other))).toEqual([404, 'student_not_found']);
  });

  it('lets only the lesson own teacher ring: another 403, an admin 404', async () => {
    const w = await wiredRing();
    expect(await refused(w.service.ring(OTHER_TEACHER, toStudent))).toEqual([
      403,
      'not_your_lesson',
    ]);
    expect(await refused(w.service.ring(ADMIN, toStudent))).toEqual([404, 'teacher_not_linked']);
    const unknown = { ...toStudent, lessonId: '99999999-9999-4999-8999-999999999999' };
    expect(await refused(w.service.ring(TEACHER, unknown))).toEqual([404, 'lesson_not_found']);
  });
});

describe('the family rings the teacher', () => {
  it('rings the teacher login under the student name', async () => {
    const w = await wiredRing();
    const started = await w.service.familyRing(GUARDIAN, family);
    expect(w.repo.insertRing.mock.calls[0]?.[0]).toMatchObject({
      direction: 'family_to_teacher',
      caller_profile_id: GUARDIAN_PROFILE,
      seq: 1,
    });
    const target = w.push.notifyProfiles.mock.calls[0]?.[0];
    expect([target?.profileIds, target?.vars]).toEqual([[TEACHER_PROFILE], { name: 'عبد الله أحمد' }]);
    expect(started.left).toBe(1);
  });

  it('refuses a group lesson and a teacher already inside', async () => {
    const group = await wiredRing({ lesson: aRingLesson().group().build() });
    expect(await refused(group.service.familyRing(GUARDIAN, family))).toEqual([409, 'group_lesson']);
    const lesson = aRingLesson().inside({ role: 'teacher', user_id: TEACHER_PROFILE }).build();
    const inside = await wiredRing({ lesson });
    expect(await refused(inside.service.familyRing(GUARDIAN, family))).toEqual([
      409,
      'callee_in_room',
    ]);
  });

  it('refuses another family 404 and a lesson without the student 404', async () => {
    const w = await wiredRing();
    expect(await refused(w.service.familyRing(OTHER_GUARDIAN, family))).toEqual([
      404,
      'student_not_found',
    ]);
    const notTheirs = { studentId: OTHER_STUDENT, lessonId: LESSON };
    expect(await refused(w.service.familyRing(OTHER_GUARDIAN, notTheirs))).toEqual([
      404,
      'lesson_not_found',
    ]);
    expect(w.repo.insertRing).not.toHaveBeenCalled();
  });
});
