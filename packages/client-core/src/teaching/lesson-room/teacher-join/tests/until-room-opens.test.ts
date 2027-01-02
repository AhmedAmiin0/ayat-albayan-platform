import type { TeacherJoinTarget } from '@ab/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../../core/http';
import { answeringCall } from '../../../../core/http/testing/answering-call';
import { stillAwaited, teacherJoinTargetQueryOptions } from '..';

const lesson_id = '7f0c2b9e-6f4a-4c1d-9a51-2f3c8e1d4b60';
const page = { where: 'external', lesson_id, url: 'https://app.example/classroom/1' } as const;
const waiting: TeacherJoinTarget = { ...page, opens_at: '2026-11-06T11:45:00.000Z' };
const room: TeacherJoinTarget = { where: 'classroom', lesson_id, url: null };
const SECOND = 1_000;

const offline = new TypeError('Network request failed');

/** A link's read as its query holds it: the last answer, and the failures since or before it. */
const read = (data?: TeacherJoinTarget, error: Error | null = null, errorUpdateCount = 1) => ({
  data,
  error,
  errorUpdateCount: error ? errorUpdateCount : 0,
});
/** In how many ms an open link screen asks again. */
const asksIn = (...state: Parameters<typeof read>) =>
  teacherJoinTargetQueryOptions(
    answeringCall(room).call,
    'AbCdEf12_3.sig-nature_9',
  ).refetchInterval({ state: read(...state) });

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

  it('never once the way in is known, or before an answer', () => {
    expect([asksIn(room), asksIn(page), asksIn(undefined)]).toEqual([false, false, false]);
  });
});

describe('nobody answers, and the last answer was «not yet»', () => {
  beforeEach(() => void vi.useFakeTimers({ now: new Date('2026-11-06T11:45:20Z') }));
  afterEach(() => void vi.useRealTimers());

  it.each([
    ['no connection', offline],
    ['a 503', new ApiError(503)],
  ])('%s: asked again every 15 seconds, and the answer still stands', (_why, error) => {
    expect(asksIn(waiting, error)).toBe(15 * SECOND);
    expect(stillAwaited(read(waiting, error))).toBe(true);
  });

  it('before the hour the wait goes on to it, and never longer than an hour', () => {
    vi.setSystemTime(new Date('2026-11-06T11:44:00Z'));
    expect(asksIn(waiting, offline)).toBe(61 * SECOND);
    vi.setSystemTime(new Date('2026-10-01T08:00:00Z'));
    expect(asksIn(waiting, offline)).toBe(3_600 * SECOND);
  });

  it('five times, then its reader is asked', () => {
    expect(asksIn(waiting, offline, 5)).toBe(15 * SECOND);
    expect(asksIn(waiting, offline, 6)).toBe(false);
    expect(stillAwaited(read(waiting, offline, 6))).toBe(false);
  });

  it.each([404, 403, 429])('a refusal (%i) is an answer: it ends the wait at once', (status) => {
    expect(asksIn(waiting, new ApiError(status))).toBe(false);
    expect(stillAwaited(read(waiting, new ApiError(status)))).toBe(false);
  });

  it('a first read that failed had no answer to stand, nor has a way in known since', () => {
    expect([asksIn(undefined, offline), asksIn(room, offline)]).toEqual([false, false]);
    expect(stillAwaited(read(undefined, offline))).toBe(false);
    expect(stillAwaited(read(waiting))).toBe(false);
  });
});
