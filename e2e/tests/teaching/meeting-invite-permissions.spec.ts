import { expect, test, type APIResponse } from '@playwright/test';
import { z } from 'zod';
import {
  apiAs,
  cardsOf,
  grantOnly,
  seedFlowTeacher,
  type FlowTeacher,
} from '../../support/teaching/lesson-flow';

// docs/72 Part 7 item 8: a teacher invites their own students only with meetings.invite_students;
// an invited student finds a meeting_invite card in their chat (through the domain events outbox,
// migration 20261218000260, so it is polled for).

const OUTBOX = { timeout: 60_000, intervals: [500, 1_000, 2_000] };
const MIN = 60_000;
const tomorrow = () => new Date(Math.ceil((Date.now() + 26 * 60 * MIN) / MIN) * MIN).toISOString();
const SCHEDULED = () => ({ startsAt: tomorrow(), durationMin: 30 });
const idOf = async (r: APIResponse) => z.object({ id: z.string() }).parse(await r.json()).id;

test.describe('teacher meeting invitations by permission', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'desktop', 'API only: one run'));
  const tag = String(Date.now()).slice(-6);

  test('a teacher without meetings.invite_students cannot invite a student', async ({ request }) => {
    const t: FlowTeacher = await seedFlowTeacher(`mi${tag}`);
    await grantOnly(t, ['meetings.read', 'meetings.write', 'meetings.instant', 'meetings.invite_staff']);
    const call = apiAs(request, t.token);
    const created = await call('post', '/meetings', SCHEDULED());
    expect(created.status()).toBe(201);
    const id = await idOf(created);
    const student = { kind: 'student', studentId: t.studentId };
    const add = await call('post', `/meetings/${id}/invitees`, { invitees: [student] });
    expect(add.status()).toBe(403);
    expect(await add.json()).toMatchObject({ code: 'missing_permission', permission: 'meetings.invite_students' });
    const withStudent = await call('post', '/meetings', { ...SCHEDULED(), invitees: [student] });
    expect(withStudent.status()).toBe(403);
    expect(await cardsOf(t.studentId, 'meeting_invite')).toEqual([]);
  });

  test('a teacher holding it invites their student, who gets a meeting_invite card', async ({ request }) => {
    // The outbox first ticks 30 s after boot, then every 5 s; the cards wait for it.
    test.setTimeout(120_000);
    const t = await seedFlowTeacher(`mo${tag}`);
    const call = apiAs(request, t.token);
    const id = await idOf(await call('post', '/meetings', SCHEDULED()));
    const student = { kind: 'student', studentId: t.studentId };
    const add = await call('post', `/meetings/${id}/invitees`, { invitees: [student] });
    expect(add.status()).toBe(200);
    const invite = expect.objectContaining({ type: 'meeting_invite', meeting_id: id });
    await expect.poll(() => cardsOf(t.studentId, 'meeting_invite'), OUTBOX).toEqual([invite]);
  });
});
