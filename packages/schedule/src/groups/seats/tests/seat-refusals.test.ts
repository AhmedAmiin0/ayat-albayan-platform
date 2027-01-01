import { describe, expect, it } from 'vitest';
import { isAllowedWithReason, SEAT_REFUSALS, seatRefusals } from '..';
import { aSeatAsk } from '../../testing';

describe('seatRefusals: place, gender, age and joining late', () => {
  it('a girl of the right age gets a free place in a group of girls', () => {
    expect(seatRefusals(aSeatAsk().build())).toStrictEqual([]);
  });

  it('no place left: group_full', () => {
    expect(seatRefusals(aSeatAsk().full().build())).toStrictEqual(['group_full']);
  });

  it('the place that is offered to this child is hers, in a full group too', () => {
    const ask = aSeatAsk().places({ most: 3, open: 2, kept: 1 });
    expect(seatRefusals(ask.build())).toStrictEqual(['group_full']);
    expect(seatRefusals(ask.child({ hasOffer: true }).build())).toStrictEqual([]);
  });

  it('an offer gives no place that seats have taken since', () => {
    const ask = aSeatAsk().places({ most: 3, open: 3, kept: 1 }).child({ hasOffer: true });
    expect(seatRefusals(ask.build())).toStrictEqual(['group_full']);
  });

  it('a child who sits in the group already: already_seated', () => {
    const ask = aSeatAsk().child({ isSeated: true });
    expect(seatRefusals(ask.build())).toStrictEqual(['already_seated']);
  });

  it('the teacher and the child may not be paired: gender_rule', () => {
    expect(seatRefusals(aSeatAsk().with({ mayPair: false }).build())).toStrictEqual([
      'gender_rule',
    ]);
  });
});

describe('seatRefusals: what the caller looked up', () => {
  it.each([
    ['another lesson of the child at that time', { isStudentBusy: true }, 'student_busy'],
    ['a teacher who takes no more children', { isTeacherApproved: false }, 'teacher_not_approved'],
  ])('%s', (_, facts, expected) => {
    expect(seatRefusals(aSeatAsk().with(facts).build())).toStrictEqual([expected]);
  });
});

describe('seatRefusals: joining late', () => {
  it.each([
    ['before the first lesson', 1, []],
    ['at the last lesson of late joining', 3, []],
    ['one lesson later', 4, ['join_closed']],
    ['no lesson left', null, ['join_closed']],
  ])('%s', (_, nextLessonNo, expected) => {
    const ask = aSeatAsk().group({ joinUntil: 3 }).with({ nextLessonNo });
    expect(seatRefusals(ask.build())).toStrictEqual(expected);
  });

  it('a child who moves here from another group may come later, while a lesson is left', () => {
    const moved = aSeatAsk().group({ joinUntil: 3 }).with({ isNewcomer: false });
    expect(seatRefusals(moved.with({ nextLessonNo: 6 }).build())).toStrictEqual([]);
    expect(seatRefusals(moved.with({ nextLessonNo: null }).build())).toStrictEqual(['join_closed']);
  });
});

describe('seatRefusals: age', () => {
  const ask = aSeatAsk().group({ ageFrom: 7, ageTo: 9 });

  it.each([
    [6, ['age_outside']],
    [7, []],
    [9, []],
    [10, ['age_outside']],
    [null, ['age_outside']],
  ])('a child of %s in a group from 7 to 9', (age, expected) => {
    expect(seatRefusals(ask.child({ age }).build())).toStrictEqual(expected);
  });

  it.each([
    [{ ageFrom: 7, ageTo: null }, 40, []],
    [{ ageFrom: 7, ageTo: null }, 6, ['age_outside']],
    [{ ageFrom: 7, ageTo: null }, null, ['age_outside']],
    [{ ageFrom: null, ageTo: 9 }, 3, []],
    [{ ageFrom: null, ageTo: 9 }, 10, ['age_outside']],
    [{ ageFrom: null, ageTo: 9 }, null, ['age_outside']],
  ])('one open end: %o, a child of %s', (ages, age, expected) => {
    expect(seatRefusals(aSeatAsk().group(ages).child({ age }).build())).toStrictEqual(expected);
  });

  it('a group for every age asks no age', () => {
    const open = aSeatAsk().group({ ageFrom: null, ageTo: null }).child({ age: null });
    expect(seatRefusals(open.build())).toStrictEqual([]);
  });
});

describe('seatRefusals: the first reason is the one to say', () => {
  it('a full group says first why the child does not fit: no waiting list for her', () => {
    const ask = aSeatAsk().full().child({ gender: 'male' });
    expect(seatRefusals(ask.build())).toStrictEqual(['group_not_mixed', 'group_full']);
  });

  it('the order they are said in: about the child, then the group, a full one last', () => {
    expect(SEAT_REFUSALS).toStrictEqual([
      'already_seated',
      'gender_missing',
      'group_not_mixed',
      'gender_rule',
      'age_outside',
      'join_closed',
      'teacher_not_approved',
      'student_busy',
      'group_full',
    ]);
  });
});

describe('isAllowedWithReason: what the office may pass with a reason', () => {
  it('of all refusals the age alone', () => {
    const passed = SEAT_REFUSALS.filter((refusal) => isAllowedWithReason([refusal]));
    expect(passed).toStrictEqual(['age_outside']);
  });

  it('never together with another refusal, and nothing to pass without one', () => {
    expect(isAllowedWithReason(['age_outside', 'group_full'])).toBe(false);
    expect(isAllowedWithReason([])).toBe(false);
  });
});
