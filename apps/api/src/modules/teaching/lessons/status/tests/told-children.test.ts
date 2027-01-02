import { describe, expect, it } from 'vitest';
import { halfToldLesson, lessonRow, OTHER_CHILD, STUDENT_ID } from '@/modules/teaching/lessons/lessons.fakes';
import {
  settledWith,
  toldChildren,
  untoldIds,
  wholeOpen,
} from '@/modules/teaching/lessons/status/told-children';

describe('toldChildren: whose own report was sent while the lesson waits for the others', () => {
  it('names the child with the sent report, and the others apart', () => {
    const lesson = halfToldLesson();
    expect(toldChildren(lesson).map((s) => s.student_id)).toEqual([STUDENT_ID]);
    expect(untoldIds(lesson)).toEqual([OTHER_CHILD]);
  });

  it('nobody on a closed lesson, one without a sent report, or in a group course', () => {
    const group = { byday: [0], counted_on: 'seat' };
    const nobody = [
      lessonRow(),
      halfToldLesson('absent', { status: 'completed' }),
      halfToldLesson('absent', { rule: group }),
    ];
    expect(nobody.map(toldChildren)).toEqual([[], [], []]);
  });

  it('a change of the whole rule leaves it where it is', () => {
    const plain = lessonRow();
    expect(wholeOpen([plain, halfToldLesson()])).toEqual([plain]);
  });
});

describe('settledWith: the outcome of the others beside what the sent report says', () => {
  it.each([
    ['absent', 'completed', 'completed'],
    ['absent', 'excused', 'no_show'],
    ['absent', 'no_show', 'no_show'],
    ['excused', 'no_show', 'no_show'],
    ['excused', 'excused', 'excused'],
    ['late', 'no_show', 'late'],
    ['late', 'completed', 'completed'],
  ] as const)('one %s, the others %s → %s', (said, to, status) => {
    expect(settledWith(to, halfToldLesson(said))).toBe(status);
  });
});
