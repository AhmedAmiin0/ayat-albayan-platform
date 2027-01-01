import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { bookingKindOf, isSingleLesson, refineBookingKind } from '../booking-extras';

describe('bookingKindOf / isSingleLesson', () => {
  it.each([
    [{}, 'package'],
    [{ package: 'trial' }, 'trial'],
    [{ package: '8' }, 'package'],
    [{ kind: 'makeup' }, 'makeup'],
    [{ kind: 'makeup', package: '8' }, 'makeup'],
    [{ kind: 'trial', package: 'trial' }, 'trial'],
  ] as const)('%j → %s', (req, kind) => {
    expect(bookingKindOf(req)).toBe(kind);
  });

  it('only a package repeats', () => {
    const single = (['trial', 'makeup', 'package'] as const).map(isSingleLesson);
    expect(single).toEqual([true, true, false]);
  });
});

type Body = Parameters<typeof refineBookingKind>[0];

const LESSON = '1b7c6a52-6a7e-4b38-9a3f-1c2d3e4f5a99';
const problems = (body: Body): [string, string][] => {
  const parsed = z.custom<Body>().superRefine(refineBookingKind).safeParse(body);
  return (parsed.error?.issues ?? []).map((i) => [i.path.join('.'), i.message]);
};

// The whole booking body goes through the same rules in @ab/shared.
describe('refineBookingKind', () => {
  it('a trial has the trial package, a package any other one', () => {
    expect(problems({ package: 'trial' })).toEqual([]);
    expect(problems({ kind: 'trial', package: '8' })).toEqual([['package', 'trial_package']]);
    expect(problems({ package: '8' })).toEqual([]);
    expect(problems({})).toEqual([['package', 'package_size']]);
    expect(problems({ kind: 'package', package: 'trial' })).toEqual([['package', 'package_size']]);
  });

  it('a makeup names the missed lesson and one student who is already here', () => {
    const makeup: Body = { kind: 'makeup', makeupOfLessonId: LESSON, studentIds: ['a'] };
    const one = [['studentIds', 'makeup_one_student']];
    expect(problems(makeup)).toEqual([]);
    expect(problems({ kind: 'makeup', studentIds: ['a'] })).toEqual([
      ['makeupOfLessonId', 'makeup_lesson_required'],
    ]);
    expect(problems({ ...makeup, studentIds: ['a', 'b'] })).toEqual(one);
    expect(problems({ ...makeup, studentIds: undefined })).toEqual(one);
    expect(problems({ ...makeup, leadId: 'x' })).toEqual(one);
    expect(problems({ ...makeup, newStudent: {} })).toEqual(one);
  });

  it('only a makeup replaces a missed lesson', () => {
    expect(problems({ package: '8', makeupOfLessonId: LESSON })).toEqual([
      ['makeupOfLessonId', 'makeup_only'],
    ]);
  });
});
