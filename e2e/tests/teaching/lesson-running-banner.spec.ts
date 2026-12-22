import { expect, test } from '@playwright/test';
import { withSql } from '../../support/core/schedule';
import {
  apiAs,
  cardsOf,
  lessonIn,
  outboxOf,
  seedFlowTeacher,
  type FlowTeacher,
} from '../../support/teaching/lesson-flow';

// docs/72 Part 7 item 4, API level (the screens add the UI part): the teacher entering the room
// (the LiveKit webhook's presence stamp, written here directly) makes the lesson running and posts
// the lesson_started card; the end for everyone clears it and posts lesson_ended. The cards come
// through the domain events outbox (migration 20261218000250), so they are polled for.

const OUTBOX = { timeout: 60_000, intervals: [500, 1_000, 2_000] };

test.describe('the running lesson in the chat', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'desktop', 'API only: one run'));
  let t: FlowTeacher;
  let lessonId: string;
  test.beforeAll(async () => {
    t = await seedFlowTeacher(`rb${String(Date.now()).slice(-6)}`);
    // 30 minutes long, 5 left: running, and inside the end for everyone's last 10 minutes.
    lessonId = await lessonIn(t, -25);
  });

  test('appears when the room starts and goes when it ends', async ({ request }) => {
    // The outbox first ticks 30 s after boot, then every 5 s; the cards wait for it.
    test.setTimeout(180_000);
    const call = apiAs(request, t.token);
    const running = async () => (await (await call('get', `/teachers/me/channels/${t.studentId}/running-lesson`)).json()).running;
    expect(await running()).toBeNull();

    await withSql((sql) => sql`
      insert into public.classroom_participants (lesson_id, identity, role, name, user_id, entered_at)
      values (${lessonId}, ${`teacher-e2e-${lessonId.slice(0, 8)}`}, 'teacher', 'معلمة', ${t.profileId}, now())`);
    expect(await running()).toMatchObject({ lesson_id: lessonId, inside: true });
    const list = await (await call('get', '/teachers/me/running-lessons')).json();
    const item = expect.objectContaining({ lesson_id: lessonId, student_id: t.studentId });
    expect(list.items).toEqual([item]);
    await expect.poll(() => outboxOf('lesson_room.started', lessonId), OUTBOX).toBe('done');
    await expect.poll(() => cardsOf(t.studentId, 'lesson_started'), OUTBOX).toEqual([
      expect.objectContaining({ lesson_id: lessonId }),
    ]);

    expect((await call('post', `/lessons/${lessonId}/end`)).status()).toBe(200);
    expect(await running()).toBeNull();
    await expect.poll(() => outboxOf('lesson_room.ended', lessonId), OUTBOX).toBe('done');
    await expect.poll(() => cardsOf(t.studentId, 'lesson_ended'), OUTBOX).toEqual([
      expect.objectContaining({ lesson_id: lessonId }),
    ]);
    expect(await cardsOf(t.studentId, 'lesson_started')).toHaveLength(1);
  });
});
