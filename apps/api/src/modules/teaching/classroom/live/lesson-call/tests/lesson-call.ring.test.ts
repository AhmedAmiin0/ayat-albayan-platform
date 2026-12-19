import { describe, expect, it } from 'vitest';
import {
  aLesson,
  aStudent,
  GUARDIAN_PROFILE,
  LESSON_ID,
  NOW,
  RING_ID,
  STUDENT_ID,
  STUDENT_PROFILE,
  TEACHER_PROFILE,
  toStudent,
  toTeacher,
} from './lesson-call.builder';
import { fakeCall } from './lesson-call.fakes';

// docs/79 §2, §5: whom a press rings, by what name, and what the phones get to draw the call.

describe('LessonCallService.ring: the call push', () => {
  it('a student call rings the guardian and the student, named by the teacher', async () => {
    const side = toStudent({ student: aStudent({ profile_id: STUDENT_PROFILE }) });
    const { service, notifyProfiles } = fakeCall();
    await service.ring(side, NOW);
    const target = notifyProfiles.mock.calls[0]?.[0];
    expect(target).toMatchObject({
      kind: 'lesson_call',
      subject: `ring:${RING_ID}`,
      vars: { caller: 'أبرار' },
      data: { lessonId: LESSON_ID, studentId: STUDENT_ID, ringId: RING_ID },
      profileIds: [GUARDIAN_PROFILE, STUDENT_PROFILE],
    });
    expect(target?.deviceData).toMatchObject({
      kind: 'lesson_call',
      direction: 'to_student',
      callerName: 'أبرار',
      startsAt: '2026-10-05T16:00:00.000Z',
      lessonLabel: 'منتظمة',
      ringSeconds: '30',
    });
    expect(target?.data).not.toHaveProperty('token');
  });

  it('a teacher call rings the teacher, named by the student; a trial says so', async () => {
    const { service, notifyProfiles } = fakeCall({ settings: { lesson_call_ring_seconds: 45 } });
    await service.ring(toTeacher({ lesson: aLesson().trial().build() }), NOW);
    const target = notifyProfiles.mock.calls[0]?.[0];
    expect(target?.profileIds).toEqual([TEACHER_PROFILE]);
    expect(target?.vars).toEqual({ caller: 'سهيلة' });
    expect(target?.deviceData).toMatchObject({ lessonLabel: 'تجريبية', ringSeconds: '45' });
  });
});
