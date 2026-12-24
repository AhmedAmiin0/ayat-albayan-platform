import { describe, expect, it } from 'vitest';
import { nextTurns, turnKind } from '..';
import { aTurnsInput, aWaitingChild } from '../../testing';

const first = aWaitingChild('first', 1);
const second = aWaitingChild('second', 2);
const girl = aWaitingChild('girl', 0, { suitsTeacher: false });

describe('nextTurns: who gets the place that is free now', () => {
  it('the child who asked first, whatever the order of the rows', () => {
    const turns = nextTurns(aTurnsInput({ waiting: [second, first] }));
    expect(turns).toStrictEqual([{ id: 'first', kind: 'offered' }]);
  });

  it('two who asked in the same second keep one fixed order', () => {
    const [a, b] = [aWaitingChild('a', 1), aWaitingChild('b', 1)];
    expect(nextTurns(aTurnsInput({ waiting: [b, a] }))).toStrictEqual(
      nextTurns(aTurnsInput({ waiting: [a, b] })),
    );
    expect(nextTurns(aTurnsInput({ waiting: [b, a] }))[0]?.id).toBe('a');
  });

  it('as many as places are free, and nobody without one', () => {
    const waiting = [first, second];
    expect(nextTurns(aTurnsInput({ waiting, free: 5 })).map((t) => t.id)).toStrictEqual([
      'first',
      'second',
    ]);
    expect(nextTurns(aTurnsInput({ waiting, free: 0 }))).toStrictEqual([]);
    expect(nextTurns(aTurnsInput({ waiting, free: -1 }))).toStrictEqual([]);
  });

  it('a child who had this place already is passed over, once', () => {
    const waiting = [first, second];
    const passedOver = new Set(['first']);
    expect(nextTurns(aTurnsInput({ waiting, passedOver }))[0]?.id).toBe('second');
    expect(nextTurns(aTurnsInput({ waiting }))[0]?.id).toBe('first');
  });

  it('nobody waits: nobody is asked', () => {
    expect(nextTurns(aTurnsInput({ waiting: [] }))).toStrictEqual([]);
  });
});

describe('a girl and a man’s group: never paired by themselves', () => {
  it('the academy allows it: her turn is a question to the office, and it takes the place', () => {
    const waiting = [girl, first];
    expect(nextTurns(aTurnsInput({ waiting, isRuleOn: false }))).toStrictEqual([
      { id: 'girl', kind: 'asked' },
    ]);
  });

  it('the rule is on: the place goes to the next child, she stays on the list', () => {
    const waiting = [girl, first];
    expect(nextTurns(aTurnsInput({ waiting, isRuleOn: true }))).toStrictEqual([
      { id: 'first', kind: 'offered' },
    ]);
  });

  it('the first offers of a next group with a man: boys are offered, girls are not', () => {
    const waiting = [first, girl, second];
    const kinds = (isRuleOn: boolean) =>
      nextTurns(aTurnsInput({ waiting, free: 3, isRuleOn })).map((t) => [t.id, t.kind]);
    expect(kinds(true)).toStrictEqual([
      ['first', 'offered'],
      ['second', 'offered'],
    ]);
    expect(kinds(false)).toStrictEqual([
      ['girl', 'asked'],
      ['first', 'offered'],
      ['second', 'offered'],
    ]);
  });

  it.each([
    [true, true, 'offered'],
    [true, false, 'offered'],
    [false, false, 'asked'],
    [false, true, null],
  ])('suits the teacher %s, rule on %s: %s', (suitsTeacher, isRuleOn, expected) => {
    expect(turnKind(suitsTeacher, isRuleOn)).toBe(expected);
  });
});
