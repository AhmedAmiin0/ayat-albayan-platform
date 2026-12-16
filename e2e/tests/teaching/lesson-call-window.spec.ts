import { expect, test } from '@playwright/test';
import { apiAs, lessonIn, seedFlowTeacher, type FlowTeacher } from '../../support/teaching/lesson-flow';

// docs/72 Part 7 item 3: teacher-student contact only from 15 minutes before the lesson to its end.
// API only: the window refuses before LiveKit is asked, so it holds without a classroom server.

test.describe('a call outside the lesson window', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'desktop', 'API only: one run'));
  let t: FlowTeacher;
  let lessonId: string;
  test.beforeAll(async () => {
    t = await seedFlowTeacher(`cw${String(Date.now()).slice(-6)}`);
    lessonId = await lessonIn(t, 120);
  });

  test('is refused 403 outside_lesson_window with the window to show', async ({ request }) => {
    const res = await apiAs(request, t.token)('post', `/lessons/${lessonId}/room/join`);
    expect(res.status()).toBe(403);
    const body = await res.json();
    expect(body.code).toBe('outside_lesson_window');
    expect(Date.parse(body.opens_at)).toBeGreaterThan(Date.now());
  });

  test('the chat tells the call button the next lesson’s window, by the server clock', async ({ request }) => {
    const res = await apiAs(request, t.token)('get', `/teachers/me/channels/${t.studentId}/lesson-window`);
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.next).toMatchObject({ lesson_id: lessonId, state: 'early' });
    expect(typeof body.server_now).toBe('string');
  });
});
