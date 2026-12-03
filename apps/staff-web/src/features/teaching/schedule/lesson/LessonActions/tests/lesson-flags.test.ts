import { describe, expect, it } from 'vitest';
import { lesson } from '@/features/teaching/schedule/lesson/lesson-fixture';
import {
  isConfirmable,
  isJoinable,
} from '@/features/teaching/schedule/lesson/LessonActions/lesson-flags';

const WIN = { opensBeforeMin: 10, closesAfterMin: 15 };

describe('isConfirmable', () => {
  const pending = lesson({ status: 'scheduled' });

  it('offers the confirm when it is required and allowed for an admin', () => {
    const allowed = { ...pending, allowed_events: [...pending.allowed_events, 'confirm' as const] };
    expect(isConfirmable(allowed, { required: true, teacher: false })).toBe(true);
  });

  it('hides it while no confirmation is required', () => {
    const allowed = { ...pending, allowed_events: [...pending.allowed_events, 'confirm' as const] };
    expect(isConfirmable(allowed, { required: false, teacher: false })).toBe(false);
  });

  it('hides it from the teacher', () => {
    const allowed = { ...pending, allowed_events: [...pending.allowed_events, 'confirm' as const] };
    expect(isConfirmable(allowed, { required: true, teacher: true })).toBe(false);
  });

  it('hides it when the lesson does not allow it', () => {
    const blocked = { ...pending, allowed_events: [] };
    expect(isConfirmable(blocked, { required: true, teacher: false })).toBe(false);
  });
});

describe('isJoinable', () => {
  const l = lesson({ status: 'scheduled', starts_at: '2026-10-03T13:00:00.000Z', minutes: 30 });

  it('is true for an open lesson inside its window', () => {
    expect(isJoinable(l, new Date('2026-10-03T13:05:00.000Z'), WIN)).toBe(true);
  });

  it('is false before the window opens', () => {
    expect(isJoinable(l, new Date('2026-10-03T12:00:00.000Z'), WIN)).toBe(false);
  });

  it('is false for a lesson that is no longer open', () => {
    const held = lesson({
      status: 'completed',
      starts_at: '2026-10-03T13:00:00.000Z',
      minutes: 30,
    });
    expect(isJoinable(held, new Date('2026-10-03T13:05:00.000Z'), WIN)).toBe(false);
  });
});
