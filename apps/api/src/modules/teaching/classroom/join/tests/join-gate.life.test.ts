import { describe, expect, it } from 'vitest';
import { rejoinLife } from '@/modules/teaching/classroom/join/join-gate';

const LESSON = { ends_at: '2026-12-18T10:30:00.000Z' };
const WIN = { opensBeforeMin: 15, closesAfterMin: 120 };
const at = (iso: string) => ({ now: new Date(iso), win: WIN });

describe('rejoinLife: how long a token taken after the end may connect', () => {
  it('until the classroom window close, never the default four hours', () => {
    expect(rejoinLife(LESSON, at('2026-12-18T10:40:00Z'))).toEqual({ ttlSeconds: 110 * 60 });
    expect(rejoinLife(LESSON, at('2026-12-18T12:29:59.500Z'))).toEqual({ ttlSeconds: 0 });
  });

  it('inside the lesson window, and at the end itself, the lifetime is left as it was', () => {
    expect(rejoinLife(LESSON, at('2026-12-18T10:00:00Z'))).toEqual({});
    expect(rejoinLife(LESSON, at('2026-12-18T10:30:00Z'))).toEqual({});
  });

  it('a window closing at the end leaves nothing to connect for', () => {
    const now = new Date('2026-12-18T10:31:00Z');
    const life = rejoinLife(LESSON, { now, win: { opensBeforeMin: 15, closesAfterMin: 0 } });
    expect(life).toEqual({ ttlSeconds: -60 });
  });
});
