import { describe, expect, it } from 'vitest';
import {
  lessonCallCancelDataSchema,
  lessonCallPushDataSchema,
  lessonCallStateSchema,
  publicLessonRingRoutes,
  lessonCallRoutes,
} from '..';

const ID = '7d3b1c2e-1f4a-4c2b-9a51-3b1e2f4c5d6e';
const push = {
  kind: 'lesson_call',
  ringId: ID,
  lessonId: ID,
  studentId: ID,
  direction: 'to_student',
  callerName: 'أ. مريم',
  startsAt: '2026-12-18T10:00:00.000Z',
  lessonLabel: 'حفظ',
  token: 'x'.repeat(43),
  ringSeconds: '30',
};

describe('lesson call push data', () => {
  it('reads the string data of a data-only push, ring seconds as a number', () => {
    expect(lessonCallPushDataSchema.parse(push).ringSeconds).toBe(30);
  });

  it('refuses a push without its token or of another kind', () => {
    expect(lessonCallPushDataSchema.safeParse({ ...push, token: '' }).success).toBe(false);
    expect(lessonCallPushDataSchema.safeParse({ ...push, kind: 'lesson_ring' }).success).toBe(false);
  });

  it('reads a cancel by its ring id only', () => {
    const cancel = { kind: 'lesson_call_cancel', ringId: ID };
    expect(lessonCallCancelDataSchema.parse(cancel)).toEqual(cancel);
  });
});

describe('lesson call state', () => {
  it('always carries the server clock and never a negative count', () => {
    const state = {
      server_now: '2026-12-18T10:00:00.000Z',
      can_ring: false,
      refusal: 'daily_limit',
      rings_left: 0,
      daily_max: 2,
      ring_seconds: 30,
      last: null,
    };
    expect(lessonCallStateSchema.parse(state)).toEqual(state);
    expect(lessonCallStateSchema.safeParse({ ...state, rings_left: -1 }).success).toBe(false);
    const noClock = { ...state, server_now: undefined };
    expect(lessonCallStateSchema.safeParse(noClock).success).toBe(false);
  });
});

describe('lesson call routes', () => {
  it('keeps the decline and answer routes public and the rest behind a permission', () => {
    expect(publicLessonRingRoutes.decline.isPublic).toBe(true);
    expect(publicLessonRingRoutes.answer.path).toBe('/public/lesson-rings/:id/answer');
    expect(lessonCallRoutes.staffRing.permissions).toEqual(['classroom.join']);
    expect(lessonCallRoutes.familyRing.permissions).toEqual(['self.portal']);
  });
});
