import { describe, expect, it, vi } from 'vitest';
import { callWith, type ApiRequest } from '../../../../core/http';
import {
  TEACHER_LESSON_WRITE_KEYS,
  teacherLessonKeys,
  teacherLessonsQueryOptions,
  teacherLessonWrites,
} from '..';

const LESSON = '00000000-0000-4000-8000-000000000001';
const REQUEST = '00000000-0000-4000-8000-0000000000f7';
const WEEK = { from: '2026-10-04T00:00:00.000Z', to: '2026-10-11T00:00:00.000Z' };

function setup() {
  const request = vi.fn(async (_input: ApiRequest) => null);
  const invalidate = vi.fn(async (_key: readonly unknown[]) => undefined);
  const writes = teacherLessonWrites({ call: callWith({ request }), invalidate });
  return { request, invalidate, writes };
}

const sent = (request: ReturnType<typeof setup>['request']) =>
  request.mock.calls.map(([input]) => input);

describe('teacher lesson reads and writes for TanStack (docs/72 Part 7 items 1, 2)', () => {
  it('keys her week under the route key, so one invalidation reaches every week', () => {
    const options = teacherLessonsQueryOptions(callWith({ request: vi.fn() }), WEEK);
    expect(options.queryKey).toEqual([...teacherLessonKeys.all, WEEK]);
    expect(teacherLessonKeys.all).toEqual(['teachers', 'me', 'lessons']);
  });

  it('reschedules her lesson with the new start and the reason as the body', async () => {
    const { request, writes } = setup();
    await writes.reschedule
      .mutationFn({ id: LESSON, startsAt: '2026-10-05T14:00:00Z', reason: 'سفر' })
      .catch(() => null);
    expect(sent(request)).toEqual([
      expect.objectContaining({
        method: 'POST',
        path: `/teachers/me/lessons/${LESSON}/reschedule`,
        body: { startsAt: '2026-10-05T14:00:00Z', reason: 'سفر' },
      }),
    ]);
  });

  it('sends no reason when none was typed', async () => {
    const { request, writes } = setup();
    await writes.reschedule
      .mutationFn({ id: LESSON, startsAt: '2026-10-05T14:00:00Z', reason: '' })
      .catch(() => null);
    expect(sent(request)[0]).toMatchObject({ body: { startsAt: '2026-10-05T14:00:00Z' } });
    expect(sent(request)[0]?.body).not.toHaveProperty('reason');
  });

  it('cancels, accepts and declines on their own routes', async () => {
    const { request, writes } = setup();
    await writes.cancel.mutationFn({ id: LESSON, reason: 'مرض' }).catch(() => null);
    await writes.acceptRequest.mutationFn({ requestId: REQUEST }).catch(() => null);
    await writes.declineRequest
      .mutationFn({ requestId: REQUEST, note: 'لا يناسب' })
      .catch(() => null);
    expect(sent(request).map((r) => [r.path, r.body])).toEqual([
      [`/teachers/me/lessons/${LESSON}/cancel`, { reason: 'مرض' }],
      [`/teachers/me/requests/${REQUEST}/accept`, undefined],
      [`/teachers/me/requests/${REQUEST}/decline`, { note: 'لا يناسب' }],
    ]);
  });

  it('refreshes her lessons and the lesson views after every write, landed or refused', async () => {
    const { invalidate, writes } = setup();
    await writes.acceptRequest.onSettled();
    expect(invalidate.mock.calls.map(([key]) => key)).toEqual([...TEACHER_LESSON_WRITE_KEYS]);
    // Her student rows show each one's next lesson, so a move or a cancel refreshes them too.
    expect(TEACHER_LESSON_WRITE_KEYS).toEqual([
      ['teachers', 'me', 'lessons'],
      ['lessons'],
      ['teachers', 'me', 'students'],
    ]);
  });
});
