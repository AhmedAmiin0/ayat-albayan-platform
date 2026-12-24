import type { Gender } from '@ab/catalog';
import { describe, expect, it } from 'vitest';
import { type GroupGender, mayMixAtAge, seatRefusals } from '..';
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
    const ask = aSeatAsk().group({ gender: 'mixed', ageFrom: null, ageTo: null }).child({ age });
    const refusals = seatRefusals(ask.with({ mixedUntilAge: until }).build());
    expect(refusals).toStrictEqual(expected ? [] : ['group_not_mixed']);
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
