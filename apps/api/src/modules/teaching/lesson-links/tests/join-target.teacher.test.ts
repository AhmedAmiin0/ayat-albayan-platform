import { teacherJoinTargetSchema } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import {
  heldIn,
  teacherTarget,
  type JoinLesson,
} from '@/modules/teaching/lesson-links/join-target';

const OFF = { meeting_link_auto: false, trial_lessons_platform: false };
const ON = { meeting_link_auto: true, trial_lessons_platform: true };
const T = '00000000-0000-4000-8000-0000000000b1';
const ID = '00000000-0000-4000-8000-0000000000d1';
const MEET = 'https://meet.google.com/abc-defg-hij';
const lesson = (over: Partial<JoinLesson> = {}): JoinLesson => ({
  id: ID,
  teacher_id: T,
  status: 'scheduled',
  ends_at: '2026-11-06T12:30:00Z',
  meeting_link: MEET,
  meeting_mode: 'static',
  package: null,
  ...over,
});
const ctx = {
  teacherId: T,
  academy: OFF,
  origin: 'https://app.example',
  now: new Date('2026-11-06T11:55:00Z'),
};
const CLASSROOM = { where: 'classroom', lesson_id: ID, url: null };

describe('heldIn (where the staff app takes the teacher)', () => {
  it('a static lesson: its own stored link, outside the app', () => {
    expect(heldIn(lesson(), OFF)).toEqual({ where: 'external', lesson_id: ID, url: MEET });
  });

  it('a platform lesson, or one without a usable link: our classroom', () => {
    expect(heldIn(lesson({ meeting_mode: 'platform' }), OFF)).toEqual(CLASSROOM);
    expect(heldIn(lesson({ meeting_mode: null }), ON)).toEqual(CLASSROOM);
    expect(heldIn(lesson({ meeting_link: null }), OFF)).toEqual(CLASSROOM);
    expect(heldIn(lesson({ meeting_link: 'https://u:p@evil.example/x' }), OFF)).toEqual(CLASSROOM);
  });

  it('always answers the shared contract', () => {
    for (const mode of ['static', 'platform']) {
      expect(
        teacherJoinTargetSchema.safeParse(heldIn(lesson({ meeting_mode: mode }), OFF)).success,
      ).toBe(true);
    }
  });
});

describe('teacherTarget (GET /teacher/join-links/:token)', () => {
  it('the joinable lesson: where it is held', () => {
    expect(teacherTarget(lesson(), ctx)).toEqual({ where: 'external', lesson_id: ID, url: MEET });
  });

  it('null for the same refusals as the browser link: none, another teacher, gone, long over', () => {
    expect(teacherTarget(null, ctx)).toBeNull();
    expect(teacherTarget(lesson({ teacher_id: 'someone-else' }), ctx)).toBeNull();
    expect(teacherTarget(lesson({ status: 'cancelled_by_admin' }), ctx)).toBeNull();
    expect(teacherTarget(lesson({ status: 'rescheduled' }), ctx)).toBeNull();
    expect(teacherTarget(lesson({ ends_at: '2026-11-06T09:00:00Z' }), ctx)).toBeNull();
  });
});
