import type { LessonCallState, LessonRingState } from '@ab/schedule';
import { describe, expect, it, vi } from 'vitest';
import { callWith } from '../../../../core/http';
import { lessonCallCalls } from '../lesson-call.calls';
import {
  familyLessonCallQueryOptions,
  LESSON_RING_INVALIDATES,
  staffLessonCallQueryOptions,
} from '../lesson-call.query-options';

const LESSON = '7d3b1c2e-1f4a-4c2b-9a51-3b1e2f4c5d6e';
const STUDENT = '0b6c1d2e-3f40-4a51-8b62-7c8d9e0f1a2b';
const AT = '2026-12-18T10:05:00.000Z';
const STATE: LessonCallState = {
  server_now: AT,
  can_ring: true,
  refusal: null,
  rings_left: 2,
  daily_max: 2,
  ring_seconds: 30,
  last: null,
};
const STARTED = { ring_id: LESSON, rings_left: 1, ends_at: AT };

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  return { client: callWith({ request }), request };
};
const withLast = (state: LessonRingState | null) => ({
  state: {
    data: { ...STATE, last: state && { id: LESSON, state, created_at: AT, ended_at: null } },
  },
});

describe('lesson call queries', () => {
  it('asks the staff state with the student in the query string', async () => {
    const { client, request } = clientAnswering(STATE);
    const input = { lessonId: LESSON, studentId: STUDENT };
    await expect(staffLessonCallQueryOptions(client, input).queryFn()).resolves.toEqual(STATE);
    const path = `/lessons/${LESSON}/ring?student=${STUDENT}`;
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ method: 'GET', path }));
  });

  it('asks the family state on the student path', async () => {
    const { client, request } = clientAnswering(STATE);
    await familyLessonCallQueryOptions(client, { studentId: STUDENT, lessonId: LESSON }).queryFn();
    const path = `/portal/students/${STUDENT}/lessons/${LESSON}/ring`;
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ method: 'GET', path }));
  });

  it('reads again only while a ring is live', () => {
    const { client } = clientAnswering(STATE);
    const q = staffLessonCallQueryOptions(client, { lessonId: LESSON, studentId: STUDENT });
    expect(q.refetchInterval(withLast('ringing'))).toBe(3_000);
    expect(q.refetchInterval(withLast('missed'))).toBe(false);
    expect(q.refetchInterval(withLast(null))).toBe(false);
  });

  it('lets lesson_ring.updated reach both sides of every lesson', () => {
    expect(LESSON_RING_INVALIDATES).toHaveLength(2);
  });
});

describe('lesson call presses', () => {
  it('sends the staff ring with the student in the body', async () => {
    const { client, request } = clientAnswering(STARTED);
    await lessonCallCalls(client).staffRing({ lessonId: LESSON, studentId: STUDENT });
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ path: `/lessons/${LESSON}/ring`, body: { studentId: STUDENT } }),
    );
  });

  it('sends the family ring by student and lesson', async () => {
    const { client, request } = clientAnswering(STARTED);
    await lessonCallCalls(client).familyRing({ studentId: STUDENT, lessonId: LESSON });
    const path = `/portal/students/${STUDENT}/lessons/${LESSON}/ring`;
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ method: 'POST', path }));
  });
});
