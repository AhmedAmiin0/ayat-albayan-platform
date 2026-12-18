import { describe, expect, it } from 'vitest';
import {
  assertConfirmed,
  assertNotMoved,
  assertTeacherMayCancel,
  assertTeacherMayChange,
} from '@/modules/teaching/lessons/teacher-me/teacher-lesson.rules';

const now = new Date('2026-11-11T12:00:00Z');
const code = (fn: () => void): string | null => {
  try {
    fn();
    return null;
  } catch (e) {
    const res = (e as { getResponse?: () => unknown }).getResponse?.();
    return (res as { code?: string } | undefined)?.code ?? (e as Error).name;
  }
};

describe('assertTeacherMayCancel (docs/46 D3)', () => {
  it('an open lesson ahead passes', () => {
    expect(code(() => assertTeacherMayCancel({ status: 'confirmed', starts_at: '2026-11-11T13:00:00Z' }, now))).toBeNull();
  });

  it('started → lesson_started; closed → invalid_transition', () => {
    expect(code(() => assertTeacherMayCancel({ status: 'scheduled', starts_at: '2026-11-11T12:00:00Z' }, now))).toBe('lesson_started');
    expect(code(() => assertTeacherMayCancel({ status: 'completed', starts_at: '2026-11-12T12:00:00Z' }, now))).toBe('invalid_transition');
  });
});

describe('assertConfirmed', () => {
  it('ok passes; every other outcome throws', () => {
    expect(code(() => assertConfirmed('ok'))).toBeNull();
    expect(code(() => assertConfirmed('started'))).toBe('lesson_started');
    expect(code(() => assertConfirmed('closed'))).toBe('lesson_closed');
    expect(code(() => assertConfirmed('not_owner'))).not.toBeNull();
    expect(code(() => assertConfirmed('not_found'))).not.toBeNull();
  });
});

describe('assertNotMoved (docs/76 §5)', () => {
  const start = '2026-12-21T12:00:00+00:00';
  it('no time named, or the same instant in any offset, passes', () => {
    expect(code(() => assertNotMoved(start, undefined))).toBeNull();
    expect(code(() => assertNotMoved(start, '2026-12-21T12:00:00.000Z'))).toBeNull();
    expect(code(() => assertNotMoved(start, '2026-12-21T15:00:00+03:00'))).toBeNull();
  });

  it('a lesson moved since the time named → lesson_moved', () => {
    expect(code(() => assertNotMoved(start, '2026-12-21T11:00:00.000Z'))).toBe('lesson_moved');
  });
});

describe('assertTeacherMayChange (docs/72 Part 7 item 1)', () => {
  const event = 'reschedule' as const;
  const refusal = (status: 'scheduled' | 'completed', startsAt: string) => {
    try {
      assertTeacherMayChange({ status, starts_at: startsAt }, { now, event });
      return null;
    } catch (e) {
      return (e as { getResponse: () => unknown }).getResponse();
    }
  };

  it('names the move in a closed lesson refusal', () => {
    expect(refusal('completed', '2026-11-12T12:00:00Z')).toMatchObject({
      code: 'invalid_transition',
      from: 'completed',
      event,
    });
  });

  it('refuses a past lesson by the server clock and lets an upcoming one through', () => {
    expect(refusal('scheduled', '2026-11-11T11:00:00Z')).toMatchObject({ code: 'lesson_started' });
    expect(refusal('scheduled', '2026-11-11T12:00:01Z')).toBeNull();
  });
});
