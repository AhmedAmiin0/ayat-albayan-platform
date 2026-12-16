import { expect, test } from '@playwright/test';
import {
  apiAs,
  cardsOf,
  grantOnly,
  seedFlowTeacher,
  type FlowTeacher,
} from '../../support/teaching/lesson-flow';

// docs/72 Part 7 item 8: a teacher invites their own students only with meetings.invite_students;
// an invited student finds a meeting_invite card in their chat.

const tomorrow = () => new Date(Math.ceil((Date.now() + 26 * 3_600_000) / 60_000) * 60_000).toISOString();
const SCHEDULED = () => ({ startsAt: tomorrow(), durationMin: 30 });

test.describe('teacher meeting invitations by permission', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'desktop', 'API only: one run'));
  const tag = String(Date.now()).slice(-6);

  test('a teacher without meetings.invite_students cannot invite a student', async ({ request }) => {
    const t: FlowTeacher = await seedFlowTeacher(`mi${tag}`);
    await grantOnly(t, ['meetings.read', 'meetings.write', 'meetings.instant', 'meetings.invite_staff']);
    const call = apiAs(request, t.token);
    const created = await call('post', '/meetings', SCHEDULED());
    expect(created.status()).toBe(201);
    const { id } = await created.json();
    const student = { kind: 'student', studentId: t.studentId };
    const add = await call('post', `/meetings/${id}/invitees`, { invitees: [student] });
    expect(add.status()).toBe(403);
    expect(await add.json()).toMatchObject({ code: 'missing_permission', permission: 'meetings.invite_students' });
    const withStudent = await call('post', '/meetings', { ...SCHEDULED(), invitees: [student] });
    expect(withStudent.status()).toBe(403);
    expect(await cardsOf(t.studentId, 'meeting_invite')).toEqual([]);
  });

  test('a teacher holding it invites their student, who gets a meeting_invite card', async ({ request }) => {
    const t = await seedFlowTeacher(`mo${tag}`);
    const call = apiAs(request, t.token);
    const created = await call('post', '/meetings', SCHEDULED());
    const { id } = await created.json();
    const add = await call('post', `/meetings/${id}/invitees`, { invitees: [{ kind: 'student', studentId: t.studentId }] });
    expect(add.status()).toBe(200);
    expect(await cardsOf(t.studentId, 'meeting_invite')).toEqual([
      expect.objectContaining({ type: 'meeting_invite', meeting_id: id }),
    ]);
  });
});
