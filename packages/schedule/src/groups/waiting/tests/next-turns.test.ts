import { describe, expect, it } from 'vitest';
import { nextTurns } from '..';
import { aSeatAsk, aTurnsInput, aWaitingChild, MAN, WOMAN } from '../../testing';

const first = aWaitingChild('first', 1);
const second = aWaitingChild('second', 2);
const idsOf = (input: Parameters<typeof nextTurns>[0]) => nextTurns(input).map((t) => t.id);
const free = (count: number) => Array.from({ length: count }, () => new Set<string>());

describe('nextTurns: who gets the place that is free now', () => {
  it('the child who asked first, whatever the order of the rows', () => {
    const turns = nextTurns(aTurnsInput({ waiting: [second, first] }));
    expect(turns).toStrictEqual([{ id: 'first', kind: 'offered' }]);
  });

  it('two who asked in the same second keep one fixed order', () => {
    const [a, b] = [aWaitingChild('a', 1), aWaitingChild('b', 1)];
    expect(idsOf(aTurnsInput({ waiting: [b, a] }))).toStrictEqual(['a']);
    expect(idsOf(aTurnsInput({ waiting: [a, b] }))).toStrictEqual(['a']);
  });

  it('as many as places are free, and nobody without one', () => {
    const waiting = [first, second];
    expect(idsOf(aTurnsInput({ waiting, places: free(5) }))).toStrictEqual(['first', 'second']);
    expect(idsOf(aTurnsInput({ waiting, places: [] }))).toStrictEqual([]);
  });

  it('the places that are handed in decide, not the numbers of the group', () => {
    const { group } = aSeatAsk().full().build();
    expect(idsOf(aTurnsInput({ waiting: [first], group }))).toStrictEqual(['first']);
    expect(idsOf(aTurnsInput({ waiting: [first], group, places: [] }))).toStrictEqual([]);
  });

  it('nobody waits: nobody is asked', () => {
    expect(nextTurns(aTurnsInput({ waiting: [] }))).toStrictEqual([]);
  });
});

describe('nextTurns: a child who had this place already waits for the one after it', () => {
  const waiting = [first, second];

  it('this place goes to the next child', () => {
    expect(idsOf(aTurnsInput({ waiting, places: [new Set(['first'])] }))).toStrictEqual(['second']);
    expect(idsOf(aTurnsInput({ waiting: [first], places: [new Set(['first'])] }))).toEqual([]);
  });

  it('another place that is free is hers', () => {
    const places = [new Set(['first']), new Set<string>()];
    expect(idsOf(aTurnsInput({ waiting, places }))).toStrictEqual(['first', 'second']);
    expect(idsOf(aTurnsInput({ waiting: [first], places }))).toStrictEqual(['first']);
  });

  it('no place stays empty while somebody waits who may have it, in any order of the places', () => {
    const [had, fresh] = [new Set(['second']), new Set<string>()];
    for (const places of [
      [had, fresh],
      [fresh, had],
    ])
      expect(idsOf(aTurnsInput({ waiting, places }))).toStrictEqual(['first', 'second']);
  });

  it('never two places for one child', () => {
    expect(idsOf(aTurnsInput({ waiting: [first], places: free(2) }))).toStrictEqual(['first']);
  });
});

describe('nextTurns: only a child who may have the seat', () => {
  it.each([
    ['without gender in the file', { gender: null }],
    ['a boy, and the group is for girls', { gender: 'male' }],
    ['of another age', { age: 12 }],
    ['who has another lesson at that hour', { isStudentBusy: true }],
  ] as const)('a child %s is passed by, and stays on the list', (_, over) => {
    const waiting = [aWaitingChild('unfit', 0, over), first];
    for (const isRuleOn of [true, false])
      expect(idsOf(aTurnsInput({ waiting, isRuleOn }))).toStrictEqual(['first']);
  });

  it('nobody once late joining is over, or while the teacher takes no more children', () => {
    const waiting = [first];
    expect(idsOf(aTurnsInput({ waiting, nextLessonNo: 3 }))).toStrictEqual(['first']);
    expect(idsOf(aTurnsInput({ waiting, nextLessonNo: 4 }))).toStrictEqual([]);
    const teacher = { ...WOMAN, isApproved: false };
    expect(idsOf(aTurnsInput({ waiting, teacher }))).toStrictEqual([]);
  });

  it('nobody in a mixed group that goes beyond the age of sitting together', () => {
    const group = { ...aTurnsInput({}).group, gender: 'mixed' as const, ageTo: 9 };
    const turnsUntil = (mixedUntilAge: number) =>
      idsOf(aTurnsInput({ waiting: [first], group, mixedUntilAge }));
    expect(turnsUntil(9)).toStrictEqual(['first']);
    expect(turnsUntil(8)).toStrictEqual([]);
  });
});

describe('a girl and a man’s group: never paired by themselves', () => {
  const group = aTurnsInput({}).group;
  const mixed = { group: { ...group, gender: 'mixed' as const }, mixedUntilAge: 9, teacher: MAN };
  const boy = aWaitingChild('boy', 1, { gender: 'male' });
  const boy2 = aWaitingChild('boy2', 2, { gender: 'male' });
  const girl = aWaitingChild('girl', 0);

  it('the academy allows it: her turn is a question to the office, and it takes the place', () => {
    const waiting = [girl, boy];
    expect(nextTurns(aTurnsInput({ ...mixed, waiting, isRuleOn: false }))).toStrictEqual([
      { id: 'girl', kind: 'asked' },
    ]);
  });

  it('the rule is on: the place goes to the next child, she stays on the list', () => {
    const waiting = [girl, boy];
    expect(nextTurns(aTurnsInput({ ...mixed, waiting, isRuleOn: true }))).toStrictEqual([
      { id: 'boy', kind: 'offered' },
    ]);
  });

  it('the first offers of a next group with a man: boys are offered, girls are not', () => {
    const kinds = (isRuleOn: boolean) =>
      nextTurns(
        aTurnsInput({ ...mixed, waiting: [boy, girl, boy2], places: free(3), isRuleOn }),
      ).map((t) => [t.id, t.kind]);
    expect(kinds(true)).toStrictEqual([
      ['boy', 'offered'],
      ['boy2', 'offered'],
    ]);
    expect(kinds(false)).toStrictEqual([
      ['girl', 'asked'],
      ['boy', 'offered'],
      ['boy2', 'offered'],
    ]);
  });
});
