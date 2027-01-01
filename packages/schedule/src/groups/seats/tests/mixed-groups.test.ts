import type { Gender } from '@ab/catalog';
import { describe, expect, it } from 'vitest';
import { type GroupGender, isAllowedWithReason, mayMixAtAge, seatRefusals } from '..';
import { aSeatAsk } from '../../testing';

const refusalsOf = (gender: GroupGender, child: Gender | null) =>
  seatRefusals(aSeatAsk().group({ gender }).child({ gender: child }).build());

describe('boys and girls in one group: a question of the age alone', () => {
  it.each([
    ['girls', 'female', []],
    ['girls', 'male', ['group_not_mixed']],
    ['boys', 'male', []],
    ['boys', 'female', ['group_not_mixed']],
  ] as const)('a group of %s and a child who is %s', (group, child, expected) => {
    expect(refusalsOf(group, child)).toStrictEqual(expected);
  });

  it('a child without gender in the file gets no seat, in any group', () => {
    for (const group of ['girls', 'boys'] as const) {
      expect(refusalsOf(group, null)).toStrictEqual(['gender_missing']);
    }
    const mixed = aSeatAsk().group({ gender: 'mixed' }).with({ mixedUntilAge: 12 });
    expect(seatRefusals(mixed.child({ gender: null }).build())).toStrictEqual(['gender_missing']);
  });

  it.each([
    [0, 8, false],
    [0, 0, false],
    [8, 8, true],
    [8, 7, true],
    [8, 9, false],
    [8, null, false],
  ])('mixed until %s, a child of %s: %s', (until, age, expected) => {
    expect(mayMixAtAge(age, until)).toBe(expected);
  });

  it.each([
    [8, 8, []],
    [9, 8, ['group_not_mixed']],
    [14, 8, ['group_not_mixed']],
    [null, 8, ['group_not_mixed']],
  ])('mixed until 8: a group up to %s takes a child of %s: %o', (ageTo, age, expected) => {
    const ask = aSeatAsk().group({ gender: 'mixed', ageFrom: null, ageTo }).child({ age });
    expect(seatRefusals(ask.with({ mixedUntilAge: 8 }).build())).toStrictEqual(expected);
  });

  it('a reason written for the age never seats an older child in a mixed group', () => {
    const ask = aSeatAsk().group({ gender: 'mixed', ageTo: 8 }).child({ age: 10 });
    const refusals = seatRefusals(ask.with({ mixedUntilAge: 8 }).build());
    expect(refusals).toStrictEqual(['group_not_mixed', 'age_outside']);
    expect(isAllowedWithReason(refusals)).toBe(false);
  });

  it('a group is judged by its oldest age: mixed until 8 allows 6 to 8, not 6 to 9', () => {
    expect(mayMixAtAge(aSeatAsk().group({ ageTo: 8 }).build().group.ageTo, 8)).toBe(true);
    expect(mayMixAtAge(aSeatAsk().group({ ageTo: 9 }).build().group.ageTo, 8)).toBe(false);
  });

  it('the rule for girls does not open or close a mixed group: both reasons stand apart', () => {
    const mixed = aSeatAsk().group({ gender: 'mixed' });
    const paired = (mayPair: boolean, mixedUntilAge: number) =>
      seatRefusals(mixed.with({ mayPair, mixedUntilAge }).build());
    expect(paired(true, 0)).toStrictEqual(['group_not_mixed']);
    expect(paired(false, 0)).toStrictEqual(['group_not_mixed', 'gender_rule']);
    expect(paired(true, 12)).toStrictEqual([]);
    expect(paired(false, 12)).toStrictEqual(['gender_rule']);
  });
});
