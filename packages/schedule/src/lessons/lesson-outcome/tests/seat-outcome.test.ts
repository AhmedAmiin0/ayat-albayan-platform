import { describe, expect, it } from 'vitest';
import type { LessonStatus } from '@ab/catalog';
import type { OutcomeClock } from '../lesson-outcome';
import { childrenTaught, decideSeatOutcome } from '../seat-outcome';

const ENDS = '2026-11-03T16:00:00Z';
const clock = (now: string, graceMin = 30): OutcomeClock => ({
  now: new Date(now),
  graceMs: graceMin * 60_000,
  since: new Date('2026-11-03T00:00:00Z'),
});
const AFTER = clock('2026-11-03T16:30:00Z');
const lesson = (held: boolean, status: LessonStatus = 'scheduled') => ({
  status,
  ends_at: ENDS,
  held,
});

const teacher = { role: 'teacher', studentId: null };
const child = { role: 'guest', studentId: 's1' };

describe('childrenTaught: the children who came into a room with the teacher in it', () => {
  it('needs both sides', () => {
    expect(childrenTaught([teacher, child])).toEqual(['s1']);
    expect(childrenTaught([teacher])).toEqual([]);
    expect(childrenTaught([child, { role: 'guest', studentId: 's2' }])).toEqual([]);
    expect(childrenTaught([])).toEqual([]);
  });

  it('names a child who came in twice once', () => {
    const second = { role: 'guest', studentId: 's2' };
    expect(childrenTaught([child, second, teacher, child])).toEqual(['s1', 's2']);
  });

  it.each([
    ['a parent watching without the child', { role: 'guardian', studentId: null }],
    ['a parent who watches with a link of the child', { role: 'guardian', studentId: 's1' }],
    ['a guest whose link is for no student', { role: 'guest', studentId: null }],
    ['the office', { role: 'admin', studentId: null }],
  ])('%s is no child', (_who, visitor) => {
    expect(childrenTaught([teacher, visitor])).toEqual([]);
  });

  it('the office in the teacher’s place is no teacher', () => {
    expect(childrenTaught([{ role: 'admin', studentId: null }, child])).toEqual([]);
  });
});

describe('decideSeatOutcome (a lesson of a group course)', () => {
  it('held in the room → completed, whatever anybody confirmed', () => {
    expect(decideSeatOutcome(lesson(true), AFTER)).toBe('completed');
    expect(decideSeatOutcome(lesson(true, 'confirmed'), AFTER)).toBe('completed');
  });

  it('not seen held → left open for the group report, never a no-show for all of them', () => {
    expect(decideSeatOutcome(lesson(false), AFTER)).toBe('unresolved');
    expect(decideSeatOutcome(lesson(false, 'confirmed'), AFTER)).toBe('unresolved');
  });

  it('waits for the grace, and skips what is closed or ended before the cutoff', () => {
    expect(decideSeatOutcome(lesson(true), clock('2026-11-03T16:29:59Z'))).toBe('wait');
    expect(decideSeatOutcome(lesson(true, 'cancelled_by_teacher'), AFTER)).toBe('skip');
    const before = { ...lesson(true), ends_at: '2026-11-02T23:59:59Z' };
    expect(decideSeatOutcome(before, AFTER)).toBe('skip');
  });
});
