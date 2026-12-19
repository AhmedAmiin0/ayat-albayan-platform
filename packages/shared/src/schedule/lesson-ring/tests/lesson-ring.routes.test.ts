import { describe, expect, it } from 'vitest';
import { lessonRingRoutes } from '../lesson-ring.routes';

const L = '22222222-2222-4222-8222-222222222222';
const S = '11111111-1111-4111-8111-111111111111';

describe('lessonRingRoutes (docs/76 §9: the ring from the lesson room)', () => {
  it('serves six paths: the teacher, the family and the callee', () => {
    const lines = Object.values(lessonRingRoutes).map((r) => `${r.method} ${r.path}`);
    expect(lines).toEqual([
      'GET /teachers/me/lessons/:id/ring',
      'POST /teachers/me/lessons/:id/ring',
      'GET /portal/students/:id/lessons/:lessonId/ring',
      'POST /portal/students/:id/lessons/:lessonId/ring',
      'GET /me/rings/:id',
      'POST /me/rings/:id/answer',
    ]);
  });

  it('lets only a teacher ring from the room and only a family from the card', () => {
    expect(lessonRingRoutes.teacherRing.permissions).toEqual(['self.teacher']);
    expect(lessonRingRoutes.familyRing.permissions).toEqual(['self.portal']);
  });

  it('lets either callee read and answer a ring (any of the two)', () => {
    expect(lessonRingRoutes.call.permissions).toEqual(['self.teacher', 'self.portal']);
    expect(lessonRingRoutes.answer.permissions).toEqual(['self.teacher', 'self.portal']);
  });

  it('asks the teacher which student to ring, and the family for nothing', () => {
    expect(lessonRingRoutes.teacherRing.body.parse({ studentId: S })).toEqual({ studentId: S });
    expect(lessonRingRoutes.teacherRing.body.safeParse({}).success).toBe(false);
    expect('body' in lessonRingRoutes.familyRing).toBe(false);
  });

  it('refuses a bad id in the path', () => {
    expect(lessonRingRoutes.familyState.params.safeParse({ id: S, lessonId: 'x' }).success).toBe(
      false,
    );
    expect(lessonRingRoutes.familyState.params.parse({ id: S, lessonId: L })).toEqual({
      id: S,
      lessonId: L,
    });
  });

  it('takes only joined or declined as an answer', () => {
    const { body } = lessonRingRoutes.answer;
    expect(body.parse({ answer: 'declined' })).toEqual({ answer: 'declined' });
    expect(body.safeParse({ answer: 'missed' }).success).toBe(false);
  });
});
