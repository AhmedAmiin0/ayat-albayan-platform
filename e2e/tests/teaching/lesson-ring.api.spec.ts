import { expect, test, type APIRequestContext } from '@playwright/test';
import { seedLesson, withSql } from '../../support/core/schedule';
import { USERS } from '../../support/core/users';
import { restoreSettings, snapshotSettings } from '../../support/platform/settings';
import { API, call, TAG, tokenOf } from '../../support/sales/assistant-api';
import { seedFlowTeacher } from '../../support/teaching/lesson-flow';
import { abrarTeacherId, familyWithLogin, type Family } from '../../support/teaching/lesson-resources';

// docs/76 §9 against the real API and database: the ring from inside a live platform lesson,
// teacher → family and family → teacher, refused while the switch is off, limited per pair,
// read and answered only by the rung side, the answer once (410 after), and its push row keyed
// lesson_ring_call:ring:<id>:<profile>. The family logins have no device: nothing reaches a phone.

const KEYS = ['lesson_ring_call_enabled'];
type Json = Record<string, unknown>;

async function setRing(request: APIRequestContext, input: { token: string; on: boolean }) {
  const res = await request.fetch(`${API}/settings`, {
    method: 'PATCH',
    headers: { authorization: `Bearer ${input.token}`, 'x-ab-client': 'e2e/1' },
    data: { lessonRingCallEnabled: input.on },
  });
  return res.status();
}

const pushKeys = (ringId: string) =>
  withSql((sql) => sql<{ dedup_key: string }[]>`select dedup_key from public.push_notifications
    where dedup_key like ${`lesson_ring_call:ring:${ringId}:%`}`).then((r) => r.length);

test.describe.serial('the lesson ring (real API + database)', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'desktop', 'API only: one run'));
  let admin = '';
  let teacher = '';
  let mine: Family;
  let other: Family;
  let lessonId = '';
  let ringId = '';
  let rows: { key: string; value: unknown }[] = [];
  const teacherPath = () => `/teachers/me/lessons/${lessonId}/ring`;
  const familyPath = (f: Family) => `/portal/students/${f.studentId}/lessons/${lessonId}/ring`;

  test.beforeAll(async () => {
    rows = await snapshotSettings(KEYS);
    admin = await tokenOf(USERS.admin.email, USERS.admin.password);
    teacher = await tokenOf(USERS.teacher.email, USERS.teacher.password);
    mine = await familyWithLogin('رنين', 'ring-mine');
    other = await familyWithLogin('آخر', 'ring-other');
    const startsAt = new Date(Date.now() - 5 * 60_000);
    const teacherId = await abrarTeacherId();
    lessonId = await seedLesson({ teacherId, studentId: mine.studentId, startsAt, minutes: 45 });
    // No Meet link of its own: the lesson is held in our room whatever the teacher's mode.
    await withSql((sql) => sql`update public.lessons set meeting_link = null where id = ${lessonId}`);
  });
  test.afterAll(async ({ request }) => {
    await setRing(request, { token: admin, on: false });
    await restoreSettings({ keys: KEYS, rows });
  });

  test('the switch off refuses the ring with ring_off', async ({ request }) => {
    expect(await setRing(request, { token: admin, on: false })).toBe(200);
    const body = { studentId: mine.studentId };
    const res = await call<Json>(request, { token: teacher, method: 'POST', path: teacherPath(), body });
    expect([res.status, res.body.code]).toEqual([409, 'ring_off']);
  });

  test('the teacher rings the student, once at a time', async ({ request }) => {
    expect(await setRing(request, { token: admin, on: true })).toBe(200);
    const state = await call<{ callees: Json[] }>(request, { token: teacher, method: 'GET', path: teacherPath() });
    expect(state.status, JSON.stringify(state.body)).toBe(200);
    const callee = { student_id: mine.studentId, left: 2, refusal: null };
    expect(state.body.callees).toEqual([expect.objectContaining(callee)]);
    const body = { studentId: mine.studentId };
    const res = await call<{ ring: Json; left: number }>(request, { token: teacher, method: 'POST', path: teacherPath(), body });
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    expect([res.body.ring.status, res.body.left]).toEqual(['ringing', 1]);
    ringId = String(res.body.ring.id);
    expect(await pushKeys(ringId)).toBe(1);
    const again = await call<Json>(request, { token: teacher, method: 'POST', path: teacherPath(), body });
    expect([again.status, again.body.code]).toEqual([409, 'already_ringing']);
  });

  test('only the rung family reads and answers the ring, once', async ({ request }) => {
    const path = `/me/rings/${ringId}`;
    const theirs = await call<Json>(request, { token: other.token, method: 'GET', path });
    expect([theirs.status, theirs.body.code]).toEqual([404, 'ring_not_found']);
    const read = await call<Json>(request, { token: mine.token, method: 'GET', path });
    expect([read.status, read.body.direction, read.body.status]).toEqual([200, 'teacher_to_family', 'ringing']);
    const body = { answer: 'declined' };
    const answer = await call<Json>(request, { token: mine.token, method: 'POST', path: `${path}/answer`, body });
    expect([answer.status, answer.body.status]).toEqual([200, 'declined']);
    const late = await call<Json>(request, { token: mine.token, method: 'POST', path: `${path}/answer`, body });
    expect([late.status, late.body.code]).toEqual([410, 'ring_over']);
  });

  test('the teacher sees the decline, and the second ring is the last', async ({ request }) => {
    const state = await call<{ callees: { left: number; last: Json }[] }>(request, { token: teacher, method: 'GET', path: teacherPath() });
    expect([state.body.callees[0]?.left, state.body.callees[0]?.last.status]).toEqual([1, 'declined']);
    const body = { studentId: mine.studentId };
    const second = await call<{ ring: Json; left: number }>(request, { token: teacher, method: 'POST', path: teacherPath(), body });
    expect([second.status, second.body.left]).toEqual([200, 0]);
    const path = `/me/rings/${String(second.body.ring.id)}/answer`;
    const answer = await call<Json>(request, { token: mine.token, method: 'POST', path, body: { answer: 'declined' } });
    expect(answer.status).toBe(200);
    const third = await call<Json>(request, { token: teacher, method: 'POST', path: teacherPath(), body });
    expect([third.status, third.body.code]).toEqual([409, 'ring_limit']);
  });

  test('another teacher is refused on this lesson with not_your_lesson', async ({ request }) => {
    const stranger = await seedFlowTeacher(`ring-${TAG}`);
    const res = await call<Json>(request, { token: stranger.token, method: 'GET', path: teacherPath() });
    expect([res.status, res.body.code]).toEqual([403, 'not_your_lesson']);
  });

  test('another family is refused on its own child and on ours', async ({ request }) => {
    const notOnIt = await call<Json>(request, { token: other.token, method: 'POST', path: familyPath(other) });
    expect([notOnIt.status, notOnIt.body.code]).toEqual([404, 'lesson_not_found']);
    const ours = await call<Json>(request, { token: other.token, method: 'POST', path: familyPath(mine) });
    expect([ours.status, ours.body.code]).toEqual([404, 'student_not_found']);
  });

  test('the family rings the teacher, who sees the student code', async ({ request }) => {
    const res = await call<{ ring: Json }>(request, { token: mine.token, method: 'POST', path: familyPath(mine) });
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    const path = `/me/rings/${String(res.body.ring.id)}`;
    const read = await call<Json>(request, { token: teacher, method: 'GET', path });
    expect([read.status, read.body.direction]).toEqual([200, 'family_to_teacher']);
    expect(read.body.student_code).toMatch(/^AB-\d+$/);
    const byFamily = await call<Json>(request, { token: mine.token, method: 'GET', path });
    expect(byFamily.status).toBe(404);
  });

  test('outside the lesson time, and in a group lesson, the ring is refused', async ({ request }) => {
    const teacherId = await abrarTeacherId();
    const startsAt = new Date(Date.now() + 2 * 86_400_000);
    const later = await seedLesson({ teacherId, studentId: mine.studentId, startsAt, minutes: 45 });
    const path = `/teachers/me/lessons/${later}/ring`;
    const body = { studentId: mine.studentId };
    const early = await call<Json>(request, { token: teacher, method: 'POST', path, body });
    expect([early.status, early.body.code]).toEqual([409, 'outside_window']);
    await withSql((sql) => sql`insert into public.lesson_students (lesson_id, student_id)
      values (${lessonId}, ${other.studentId})`);
    const group = await call<Json>(request, { token: mine.token, method: 'POST', path: familyPath(mine) });
    expect([group.status, group.body.code]).toEqual([409, 'group_lesson']);
  });
});
