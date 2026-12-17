import { expect, test } from '@playwright/test';
import { lessonsOf, seedLesson } from '../../support/core/schedule';
import {
  chargeableOf,
  post,
  requestEvents,
  requestOf,
  riyadhIn,
  seedMovesWorld,
  yesterday,
  type MovesWorld,
} from '../../support/teaching/lesson-moves';

// docs/72 Part 7 items 1 and 2 against the real API and database. The screens come with the
// screens lane; these steps drive the same routes their buttons call.

const TAG = String(Date.now()).slice(-6);
const MINUTES = 45;

test.describe('teacher and student around a lesson (docs/72 Part 7)', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'desktop', 'API only: one run'));
  let w: MovesWorld;
  const lesson = (startsAt: Date) =>
    seedLesson({ teacherId: w.teacherId, studentId: w.studentId, startsAt, minutes: MINUTES });

  // Each test (and each retry) seeds its own logins: an auth email exists only once.
  test.beforeEach(async () => {
    const { testId, retry } = test.info();
    w = await seedMovesWorld(`${TAG}-${testId.slice(0, 8)}-${retry}`);
  });

  test('a teacher cancels and reschedules', async ({ request }) => {
    const moved = await lesson(riyadhIn(2, '14:00'));
    const busy = await lesson(riyadhIn(3, '14:00'));
    const past = await lesson(yesterday());
    const to = riyadhIn(2, '16:00');
    const move = (id: string, token: string, startsAt: Date) => {
      const body = { startsAt: startsAt.toISOString() };
      return post(request, { path: `/teachers/me/lessons/${id}/reschedule`, token, body });
    };

    expect((await move(moved, w.tokens.otherTeacher, to)).status()).toBe(403);
    expect((await move(past, w.tokens.teacher, to)).status()).toBe(409);
    const clash = await move(moved, w.tokens.teacher, riyadhIn(3, '14:00'));
    expect([clash.status(), (await clash.json()).code]).toEqual([409, 'conflict']);

    const done = await post(request, {
      path: `/teachers/me/lessons/${moved}/reschedule`,
      token: w.tokens.teacher,
      body: { startsAt: to.toISOString(), reason: 'ظرف طارئ' },
    });
    expect(done.status()).toBe(200);
    const rows = (await lessonsOf(w.studentId)).map((l) => [l.status, l.starts_at.toISOString()]);
    expect(rows).toContainEqual(['rescheduled', riyadhIn(2, '14:00').toISOString()]);
    expect(rows).toContainEqual(['scheduled', to.toISOString()]);

    const cancel = await post(request, {
      path: `/teachers/me/lessons/${busy}/cancel`,
      token: w.tokens.teacher,
      body: { reason: 'مرض' },
    });
    expect([cancel.status(), (await cancel.json()).status]).toEqual([200, 'cancelled_by_teacher']);
    // A teacher's cancel returns the lesson to the student's package.
    expect(await chargeableOf(busy)).toBe(false);
  });

  test("a student's request accepted and declined", async ({ request }) => {
    const accepted = await lesson(riyadhIn(2, '14:00'));
    const declined = await lesson(riyadhIn(4, '14:00'));
    await lesson(riyadhIn(2, '18:00'));
    const ask = (id: string, startsAt: Date, note?: string) =>
      post(request, {
        path: `/portal/students/${w.studentId}/lessons/${id}/request`,
        token: w.tokens.guardian,
        body: { startsAt: startsAt.toISOString(), ...(note ? { note } : {}) },
      });

    const clash = await ask(accepted, riyadhIn(2, '18:00'));
    expect([clash.status(), (await clash.json()).code]).toEqual([409, 'conflict']);
    expect((await ask(accepted, riyadhIn(2, '16:00'), 'عندنا موعد طبيب')).status()).toBe(200);
    const again = await ask(accepted, riyadhIn(2, '17:00'));
    expect([again.status(), (await again.json()).code]).toEqual([409, 'proposal_pending']);
    const asked = await requestOf(accepted);
    expect(asked).toMatchObject({ status: 'pending', note: 'عندنا موعد طبيب' });
    const id = asked?.id ?? '';

    const answer = `/teachers/me/requests/${id}/accept`;
    const stranger = await post(request, { path: answer, token: w.tokens.otherTeacher });
    expect(stranger.status()).toBe(403);
    const accept = await post(request, { path: answer, token: w.tokens.teacher });
    expect(accept.status()).toBe(200);
    const rows = (await lessonsOf(w.studentId)).map((l) => [l.status, l.starts_at.toISOString()]);
    expect(rows).toContainEqual(['scheduled', riyadhIn(2, '16:00').toISOString()]);
    expect(await requestEvents(id)).toEqual([
      ['reschedule_request.created', null],
      ['reschedule_request.answered', true],
    ]);

    expect((await ask(declined, riyadhIn(4, '16:00'))).status()).toBe(200);
    const second = (await requestOf(declined))?.id ?? '';
    const decline = await post(request, {
      path: `/teachers/me/requests/${second}/decline`,
      token: w.tokens.teacher,
      body: { note: 'لا يناسبني هذا الموعد' },
    });
    expect(decline.status()).toBe(200);
    const answered = await requestOf(declined);
    expect(answered).toMatchObject({ status: 'rejected', decision_note: 'لا يناسبني هذا الموعد' });
    expect(await requestEvents(second)).toEqual([
      ['reschedule_request.created', null],
      ['reschedule_request.answered', false],
    ]);
  });
});
