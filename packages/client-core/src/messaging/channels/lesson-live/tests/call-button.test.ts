import { describe, expect, it } from 'vitest';
import { callButtonState } from '../call-button';

const LESSON = 'a1111111-1111-4111-8111-111111111111';
const NEXT = {
  lesson_id: LESSON,
  starts_at: '2026-12-18T10:00:00.000Z',
  ends_at: '2026-12-18T10:30:00.000Z',
  opens_at: '2026-12-18T09:45:00.000Z',
  closes_at: '2026-12-18T10:30:00.000Z',
  state: 'early' as const,
};
const MIN = 60_000;
const at = (server_now: string, elapsedMs = 0) => ({
  window: { next: NEXT, server_now },
  elapsedMs,
});

describe('callButtonState', () => {
  it('loading until the window is read', () => {
    expect(callButtonState({ window: undefined, elapsedMs: 0 })).toEqual({ kind: 'loading' });
  });

  it('disabled with no lesson ahead', () => {
    const none = { window: { next: null, server_now: NEXT.starts_at }, elapsedMs: 0 };
    expect(callButtonState(none)).toEqual({ kind: 'disabled', reason: 'no_lesson' });
  });

  it('disabled before the window, with the next lesson’s time to show', () => {
    expect(callButtonState(at('2026-12-18T09:00:00.000Z'))).toEqual({
      kind: 'disabled',
      reason: 'before_window',
      lessonId: LESSON,
      startsAt: NEXT.starts_at,
      opensAt: NEXT.opens_at,
    });
  });

  it('enabled inside the window, edges included', () => {
    for (const now of [NEXT.opens_at, '2026-12-18T10:10:00.000Z', NEXT.closes_at]) {
      expect(callButtonState(at(now))).toEqual({
        kind: 'enabled',
        lessonId: LESSON,
        endsAt: NEXT.ends_at,
      });
    }
  });

  it('opens by itself as time passes from the server clock, without a refetch', () => {
    expect(callButtonState(at('2026-12-18T09:44:00.000Z', 59_000)).kind).toBe('disabled');
    expect(callButtonState(at('2026-12-18T09:44:00.000Z', MIN)).kind).toBe('enabled');
  });

  it('closes after the end: no lesson to call until the next read', () => {
    expect(callButtonState(at('2026-12-18T10:30:00.000Z', 1000))).toEqual({
      kind: 'disabled',
      reason: 'no_lesson',
    });
  });
});
