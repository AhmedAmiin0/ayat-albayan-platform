import type { RingRefusal } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { refusalOf } from '@/modules/teaching/student-recordings/lesson-ring/lesson-ring.rules';
import type { RingFacts } from '@/modules/teaching/student-recordings/lesson-ring/lesson-ring.types';
import { aRing, NOW } from './lesson-ring.builder';

const ok: RingFacts = {
  direction: 'teacher_to_family',
  on: true,
  windowOpen: true,
  platform: true,
  group: false,
  hasCallee: true,
  calleeInside: false,
  rings: [],
  now: NOW,
};

/** Every failing fact at once: refusalOf names the first in its direction's order. */
const allBad = (direction: RingFacts['direction']): RingFacts => ({
  direction,
  on: false,
  windowOpen: false,
  platform: false,
  group: true,
  hasCallee: false,
  calleeInside: true,
  rings: [aRing().build(), aRing().second().build()],
  now: NOW,
});

/** Fixes the facts one by one, in order, recording each refusal on the way. */
function order(start: RingFacts, fixes: readonly Partial<RingFacts>[]): (RingRefusal | null)[] {
  const steps = fixes.reduce<RingFacts[]>(
    (done, fix) => [...done, { ...(done.at(-1) ?? start), ...fix }],
    [start],
  );
  return steps.map((facts) => refusalOf(facts));
}

const FIXES = [
  { on: true },
  { windowOpen: true },
  { platform: true },
  { group: false },
  { hasCallee: true },
  { calleeInside: false },
  { rings: [aRing().missed().build(), aRing().missed().second().build()] },
  { rings: [] },
];

describe('refusalOf', () => {
  it('lets a ring through when nothing refuses it', () => {
    expect(refusalOf(ok)).toBeNull();
    expect(refusalOf({ ...ok, direction: 'family_to_teacher' })).toBeNull();
  });

  it('checks the teacher ring in its order, never for a group lesson', () => {
    expect(order(allBad('teacher_to_family'), FIXES)).toEqual([
      ...['ring_off', 'outside_window', 'not_platform', 'no_callee', 'no_callee'],
      ...['callee_in_room', 'already_ringing', 'ring_limit', null],
    ]);
  });

  it('checks the family ring in its order, refusing a group lesson', () => {
    expect(order(allBad('family_to_teacher'), FIXES)).toEqual([
      ...['ring_off', 'outside_window', 'not_platform', 'group_lesson', 'no_callee'],
      ...['callee_in_room', 'already_ringing', 'ring_limit', null],
    ]);
  });

  it('allows the second ring once the first has stopped ringing', () => {
    expect(refusalOf({ ...ok, rings: [aRing().answered('declined').build()] })).toBeNull();
    expect(refusalOf({ ...ok, rings: [aRing().build()] })).toBe('already_ringing');
  });
});
