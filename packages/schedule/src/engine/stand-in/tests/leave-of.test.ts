import { describe, expect, it } from 'vitest';
import { leaveOf } from '../leave-of';
import { span } from './teacher.builder';

const lesson = span('2027-01-18T14:00:00Z', '2027-01-18T15:00:00Z');
const leave = (id: string, start: string, end: string) => ({ id, ...span(start, end) });

describe('leaveOf: a lesson is in a leave when the two overlap at all (docs/81 §5)', () => {
  it.each([
    ['around it', '2027-01-17T21:00:00Z', '2027-01-20T21:00:00Z', 'a'],
    ['ending inside it', '2027-01-17T21:00:00Z', '2027-01-18T14:01:00Z', 'a'],
    ['starting inside it', '2027-01-18T14:59:00Z', '2027-01-20T21:00:00Z', 'a'],
    ['ending as it starts', '2027-01-17T21:00:00Z', '2027-01-18T14:00:00Z', undefined],
    ['starting as it ends', '2027-01-18T15:00:00Z', '2027-01-20T21:00:00Z', undefined],
  ])('a leave %s', (...[, start, end, expected]) => {
    expect(leaveOf(lesson, [leave('a', start, end)])?.id).toBe(expected);
  });

  it('lists a lesson of two leaves under the earlier, in one order for a tie', () => {
    const early = leave('early', '2027-01-16T00:00:00Z', '2027-01-19T00:00:00Z');
    const late = leave('late', '2027-01-18T00:00:00Z', '2027-01-21T00:00:00Z');
    expect(leaveOf(lesson, [late, early])?.id).toBe('early');
    const twin = { ...early, id: 'also' };
    expect([leaveOf(lesson, [early, twin])?.id, leaveOf(lesson, [twin, early])?.id]).toEqual([
      'also',
      'also',
    ]);
  });
});
