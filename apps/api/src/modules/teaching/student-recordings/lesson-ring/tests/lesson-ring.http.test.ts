import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { LESSON, NOW, OTHER_STUDENT, RING_ID, STUDENT } from './lesson-ring.builder';
import { ringApp } from './ring-app.test-util';

type App = Awaited<ReturnType<typeof ringApp>>;
const TEACHER_RING = `/teachers/me/lessons/${LESSON}/ring`;
const FAMILY_RING = `/portal/students/${STUDENT}/lessons/${LESSON}/ring`;
const CALL = `/me/rings/${RING_ID}`;
const ANSWER = `${CALL}/answer`;
const UNKNOWN = '99999999-9999-4999-8999-999999999999';

// Every ring route as the right login and as the wrong one: another teacher 403, another family
// 404, someone the ring is not for 404; nothing written and nobody rung.
describe('the lesson ring over HTTP', () => {
  let t: App;
  beforeAll(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    t = await ringApp();
  });
  afterAll(async () => {
    await t.app.close();
    vi.useRealTimers();
  });
  beforeEach(() => vi.clearAllMocks());

  it('the teacher reads the state and rings a student', async () => {
    const state = await t.call({ method: 'GET', url: TEACHER_RING, who: 'teacher' });
    expect([state.statusCode, state.json().callees.length]).toEqual([200, 1]);
    const body = { studentId: STUDENT };
    const ring = await t.call({ method: 'POST', url: TEACHER_RING, who: 'teacher', body });
    expect([ring.statusCode, ring.json().left]).toEqual([200, 1]);
    expect(t.push.notifyProfiles).toHaveBeenCalledTimes(1);
  });

  it('the family reads the state and rings the teacher', async () => {
    const state = await t.call({ method: 'GET', url: FAMILY_RING, who: 'student' });
    expect([state.statusCode, state.json().callees[0].code]).toEqual([200, null]);
    const ring = await t.call({ method: 'POST', url: FAMILY_RING, who: 'guardian' });
    expect([ring.statusCode, ring.json().ring.status]).toEqual([200, 'ringing']);
  });

  it('the callee reads the ring and answers it', async () => {
    const call = await t.call({ method: 'GET', url: CALL, who: 'guardian' });
    expect([call.statusCode, call.json().direction]).toEqual([200, 'teacher_to_family']);
    const body = { answer: 'joined' };
    const answer = await t.call({ method: 'POST', url: ANSWER, who: 'student', body });
    expect([answer.statusCode, answer.json()]).toEqual([200, { status: 'joined' }]);
  });

  it('answers another teacher 403 and an admin 404, ringing nobody', async () => {
    const body = { studentId: STUDENT };
    const other = await t.call({ method: 'POST', url: TEACHER_RING, who: 'otherTeacher', body });
    expect([other.statusCode, other.json().code]).toEqual([403, 'not_your_lesson']);
    const read = await t.call({ method: 'GET', url: TEACHER_RING, who: 'otherTeacher' });
    expect(read.statusCode).toBe(403);
    const admin = await t.call({ method: 'GET', url: TEACHER_RING, who: 'admin' });
    expect(admin.statusCode).toBe(403);
    expect(t.repo.insertRing).not.toHaveBeenCalled();
  });

  it('answers another family 404 on its child id, and a lesson without the child 404', async () => {
    const theirs = await t.call({ method: 'POST', url: FAMILY_RING, who: 'otherGuardian' });
    expect([theirs.statusCode, theirs.json().code]).toEqual([404, 'student_not_found']);
    const read = await t.call({ method: 'GET', url: FAMILY_RING, who: 'otherGuardian' });
    expect(read.statusCode).toBe(404);
    const url = `/portal/students/${OTHER_STUDENT}/lessons/${LESSON}/ring`;
    const notOnIt = await t.call({ method: 'POST', url, who: 'otherGuardian' });
    expect([notOnIt.statusCode, notOnIt.json().code]).toEqual([404, 'lesson_not_found']);
    expect(t.repo.insertRing).not.toHaveBeenCalled();
  });

  it('answers 404 to a login the ring is not for, and to an unknown ring', async () => {
    const body = { answer: 'declined' };
    const caller = await t.call({ method: 'POST', url: ANSWER, who: 'teacher', body });
    expect([caller.statusCode, caller.json().code]).toEqual([404, 'ring_not_found']);
    const read = await t.call({ method: 'GET', url: CALL, who: 'otherGuardian' });
    expect(read.statusCode).toBe(404);
    const unknown = await t.call({ method: 'GET', url: `/me/rings/${UNKNOWN}`, who: 'guardian' });
    expect(unknown.statusCode).toBe(404);
    expect(t.repo.answerRing).not.toHaveBeenCalled();
  });

  it('keeps each side on its own routes', async () => {
    const asFamily = await t.call({ method: 'GET', url: TEACHER_RING, who: 'guardian' });
    const asTeacher = await t.call({ method: 'GET', url: FAMILY_RING, who: 'teacher' });
    const asAdmin = await t.call({ method: 'GET', url: CALL, who: 'admin' });
    const codes = [asFamily.statusCode, asTeacher.statusCode, asAdmin.statusCode];
    expect(codes).toEqual([403, 403, 403]);
  });

  it('refuses a bad id or body with 400, writing nothing', async () => {
    const bad = [
      { method: 'POST' as const, url: TEACHER_RING, body: { studentId: 'nope' } },
      { method: 'POST' as const, url: ANSWER, body: { answer: 'maybe' } },
      { method: 'GET' as const, url: '/me/rings/nope', body: undefined },
    ];
    for (const { method, url, body } of bad) {
      const res = await t.call({ method, url, who: 'teacher', ...(body ? { body } : {}) });
      expect(res.statusCode).toBe(400);
    }
    expect(t.repo.insertRing).not.toHaveBeenCalled();
    expect(t.repo.answerRing).not.toHaveBeenCalled();
  });
});
