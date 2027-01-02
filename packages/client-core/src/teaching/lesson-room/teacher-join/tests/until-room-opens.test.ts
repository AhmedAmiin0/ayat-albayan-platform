import type { TeacherJoinTarget } from '@ab/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { answeringCall } from '../../../../core/http/testing/answering-call';
import { teacherJoinTargetQueryOptions } from '../teacher-join.query-options';

const lesson_id = '7f0c2b9e-6f4a-4c1d-9a51-2f3c8e1d4b60';
const page = { where: 'external', lesson_id, url: 'https://app.example/classroom/1' } as const;
const waiting: TeacherJoinTarget = { ...page, opens_at: '2026-11-06T11:45:00.000Z' };
const room: TeacherJoinTarget = { where: 'classroom', lesson_id, url: null };
const SECOND = 1_000;

/** In how many ms an open link screen asks again. */
const asksIn = (data: TeacherJoinTarget | undefined, status: 'success' | 'error' = 'success') => {
  const query = teacherJoinTargetQueryOptions(answeringCall(room).call, 'AbCdEf12_3.sig-nature_9');
  return query.refetchInterval({ state: { data, status } });
};

describe('a link pressed before its room opens is asked about again', () => {
  beforeEach(() => void vi.useFakeTimers({ now: new Date('2026-11-06T11:44:00Z') }));
  afterEach(() => void vi.useRealTimers());

  it('a second after the hour it was told', () => {
    expect(asksIn(waiting)).toBe(61 * SECOND);
  });

  it('every five seconds while the server still says not yet, its clock behind this phone’s', () => {
    vi.setSystemTime(new Date('2026-11-06T11:45:20Z'));
    expect(asksIn(waiting)).toBe(5 * SECOND);
  });

  it('weeks ahead: within the hour, as no timer holds more than 24 days', () => {
    vi.setSystemTime(new Date('2026-10-01T08:00:00Z'));
    expect(asksIn(waiting)).toBe(3_600 * SECOND);
  });

  it('never once the way in is known, before an answer, or after a read that failed', () => {
    expect([asksIn(room), asksIn(page), asksIn(undefined)]).toEqual([false, false, false]);
    expect(asksIn(waiting, 'error')).toBe(false);
  });
});
