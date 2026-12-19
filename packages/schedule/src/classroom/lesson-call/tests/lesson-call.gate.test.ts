import { describe, expect, it } from 'vitest';
import { lessonCallGate, nextRingSeq, ringsLeft } from '../lesson-call.gate';
import type { LessonCallGateInput } from '../lesson-call.types';

const lesson = { starts_at: '2026-12-18T10:00:00.000Z', ends_at: '2026-12-18T10:30:00.000Z' };
const open: LessonCallGateInput = {
  enabled: true,
  lesson,
  now: new Date('2026-12-18T10:05:00.000Z'),
  joinWindow: { opensBeforeMin: 15, closesAfterMin: 120 },
  calleeInRoom: false,
  used: 0,
  max: 2,
};
const gate = (patch: Partial<LessonCallGateInput>) => lessonCallGate({ ...open, ...patch });

describe('lessonCallGate', () => {
  it('lets a ring start when every check holds', () => {
    expect(gate({})).toBeNull();
  });

  it('refuses everything while the switch is off, before any other check', () => {
    expect(gate({ enabled: false, calleeInRoom: true, used: 2 })).toBe('call_disabled');
  });

  it.each([
    ['16 minutes before the start', '2026-12-18T09:44:00.000Z'],
    ['one second after the end', '2026-12-18T10:30:01.000Z'],
  ])('refuses outside the lesson window: %s', (_label, now) => {
    expect(gate({ now: new Date(now) })).toBe('call_window_closed');
  });

  it('allows the exact edges of the lesson window', () => {
    expect(gate({ now: new Date('2026-12-18T09:45:00.000Z') })).toBeNull();
    expect(gate({ now: new Date('2026-12-18T10:30:00.000Z') })).toBeNull();
  });

  it('refuses while the configurable join window is still shut, so Answer never lands early', () => {
    const late = { opensBeforeMin: 5, closesAfterMin: 120 };
    expect(gate({ now: new Date('2026-12-18T09:50:00.000Z'), joinWindow: late })).toBe(
      'call_window_closed',
    );
    expect(gate({ now: new Date('2026-12-18T09:55:00.000Z'), joinWindow: late })).toBeNull();
  });

  it('refuses a lesson ended for everyone', () => {
    const ended = { ...lesson, room_ended_at: '2026-12-18T10:04:00.000Z' };
    expect(gate({ lesson: ended })).toBe('call_window_closed');
  });

  it('refuses when the other side is already in the room, before the limit', () => {
    expect(gate({ calleeInRoom: true, used: 2 })).toBe('already_in_room');
  });

  it('refuses the third ring of the day', () => {
    expect(gate({ used: 1 })).toBeNull();
    expect(gate({ used: 2 })).toBe('daily_limit');
    expect(gate({ used: 3, max: 3 })).toBe('daily_limit');
  });
});

describe('ringsLeft', () => {
  it.each([
    [0, 2, 2],
    [1, 2, 1],
    [2, 2, 0],
    [5, 2, 0],
  ])('%i used of %i → %i left', (used, max, left) => {
    expect(ringsLeft(used, max)).toBe(left);
  });
});

describe('nextRingSeq', () => {
  it('numbers the rings of a day from 1 up to the max, then none', () => {
    expect(nextRingSeq(0, 2)).toBe(1);
    expect(nextRingSeq(1, 2)).toBe(2);
    expect(nextRingSeq(2, 2)).toBeNull();
  });
});
