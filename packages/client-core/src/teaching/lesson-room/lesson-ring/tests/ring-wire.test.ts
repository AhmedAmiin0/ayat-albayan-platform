import { describe, expect, it, vi } from 'vitest';
import { callWith } from '../../../../core/http';
import { answerRing, familyRing, teacherRing } from '../lesson-ring.calls';
import { familyRingStateQuery, ringCallQuery, teacherRingStateQuery } from '../lesson-ring.query-options';
import { ringTapOf } from '../ring-push';

const LESSON = '00000000-0000-4000-8000-000000000001';
const STUDENT = '00000000-0000-4000-8000-000000000002';
const RING = '00000000-0000-4000-8000-000000000003';
const NOW = '2026-12-20T10:10:00.000Z';
const STARTED = {
  server_now: NOW,
  ring: { id: RING, status: 'ringing', expires_at: '2026-12-20T10:10:30.000Z' },
  left: 1,
};

const answering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  return { call: callWith({ request }), request };
};

describe('ring calls', () => {
  it('the teacher rings a student of the lesson', async () => {
    const { call, request } = answering(STARTED);
    const ring = teacherRing(call, { lessonId: LESSON, studentId: STUDENT });
    await expect(ring).resolves.toEqual(STARTED);
    expect(request).toHaveBeenCalledWith(expect.objectContaining({
      method: 'POST',
      path: `/teachers/me/lessons/${LESSON}/ring`,
      body: { studentId: STUDENT },
    }));
  });

  it('the family rings from its student card, with no body', async () => {
    const { call, request } = answering(STARTED);
    await familyRing(call, { studentId: STUDENT, lessonId: LESSON });
    expect(request).toHaveBeenCalledWith(expect.objectContaining({
      method: 'POST',
      path: `/portal/students/${STUDENT}/lessons/${LESSON}/ring`,
    }));
  });

  it('answers a ring and refuses an answer that is not the contract', async () => {
    const { call, request } = answering({ status: 'declined' });
    await expect(answerRing(call, { ringId: RING, answer: 'declined' })).resolves.toEqual({
      status: 'declined',
    });
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ path: `/me/rings/${RING}/answer`, body: { answer: 'declined' } }));
    const bad = answering({ status: 'maybe' });
    await expect(answerRing(bad.call, { ringId: RING, answer: 'joined' })).rejects.toThrow();
  });
});

describe('ring reads', () => {
  it('are keyed by their route and never served stale', () => {
    const { call } = answering({});
    const teacher = teacherRingStateQuery(call, LESSON);
    const family = familyRingStateQuery(call, { studentId: STUDENT, lessonId: LESSON });
    const ring = ringCallQuery(call, RING);
    expect([teacher.staleTime, family.staleTime, ring.staleTime]).toEqual([0, 0, 0]);
    expect(teacher.queryKey).not.toEqual(teacherRingStateQuery(call, STUDENT).queryKey);
    expect(family.queryKey).not.toEqual(teacher.queryKey);
  });

  it('read the call screen on its path', async () => {
    const { call, request } = answering(null);
    await ringCallQuery(call, RING).queryFn().catch(() => undefined);
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ method: 'GET', path: `/me/rings/${RING}` }));
  });
});

describe('ringTapOf', () => {
  const data = { kind: 'lesson_ring_call', ringId: RING, lessonId: LESSON, studentId: STUDENT };

  it('reads a ring push', () => {
    expect(ringTapOf(data)).toEqual(data);
  });

  it('is null for another kind, a bad id or no data', () => {
    expect(ringTapOf({ ...data, kind: 'lesson_attend_ring' })).toBeNull();
    expect(ringTapOf({ ...data, ringId: 'x' })).toBeNull();
    expect(ringTapOf(undefined)).toBeNull();
  });
});
