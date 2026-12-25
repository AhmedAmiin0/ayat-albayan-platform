import { describe, expect, it } from 'vitest';
import { visitChoices } from '..';
import {
  aFullVisitLesson,
  aVisitInput,
  aVisitLesson,
  MAN,
  somePlaces,
  weekOf,
  WOMAN,
} from '../../testing';

const other = aVisitLesson('other');
const idsOf = (input: Parameters<typeof visitChoices>[0]) => visitChoices(input).map((c) => c.id);

describe('visitChoices: one visit to another group of the course after a missed lesson', () => {
  it('a lesson to come, in another group, with a place', () => {
    expect(visitChoices(aVisitInput({ lessons: [other] }))).toStrictEqual([
      { id: 'other', kind: 'offered' },
    ]);
  });

  it('soonest first', () => {
    const later = aVisitLesson('later', { startsAt: weekOf(4) });
    expect(idsOf(aVisitInput({ lessons: [later, other] }))).toStrictEqual(['other', 'later']);
  });

  it('never the own group, a lesson that has begun or one without a place', () => {
    const own = aVisitLesson('own', { groupId: 'own-group' });
    const begun = aVisitLesson('begun', { startsAt: weekOf(2) });
    const full = aFullVisitLesson('full');
    expect(idsOf(aVisitInput({ lessons: [own, begun, full], now: weekOf(2) }))).toStrictEqual([]);
  });

  it('never the last place when it is kept for another child', () => {
    const places = somePlaces({ most: 3, open: 2, kept: 1 });
    expect(idsOf(aVisitInput({ lessons: [aVisitLesson('x', { group: { places } })] }))).toEqual([]);
  });

  it('the visits of the seat are used up', () => {
    expect(idsOf(aVisitInput({ lessons: [other], used: 1, most: 1 }))).toStrictEqual([]);
    expect(idsOf(aVisitInput({ lessons: [other], used: 1, most: 2 }))).toStrictEqual(['other']);
    expect(idsOf(aVisitInput({ lessons: [other], used: 0, most: 0 }))).toStrictEqual([]);
  });

  it.each([
    ['boys only', { gender: 'boys' }],
    ['mixed, and the academy does not mix', { gender: 'mixed' }],
    ['another age', { ageFrom: 12, ageTo: 14 }],
  ] as const)('a group the child does not fit: %s', (_, group) => {
    expect(idsOf(aVisitInput({ lessons: [aVisitLesson('x', { group })] }))).toStrictEqual([]);
  });

  it('a mixed group only when it ends at the age of sitting together', () => {
    const lessons = [aVisitLesson('x', { group: { gender: 'mixed', ageTo: 9 } })];
    expect(idsOf(aVisitInput({ lessons, mixedUntilAge: 9 }))).toStrictEqual(['x']);
    expect(idsOf(aVisitInput({ lessons, mixedUntilAge: 8 }))).toStrictEqual([]);
  });

  it('a lesson at an hour the child is busy, or of a teacher who takes no more children', () => {
    const busy = aVisitLesson('busy', { isStudentBusy: true });
    const paused = aVisitLesson('paused', { teacher: { ...WOMAN, isApproved: false } });
    expect(idsOf(aVisitInput({ lessons: [busy, paused] }))).toStrictEqual([]);
  });

  it('late joining does not close a visit', () => {
    const lessons = [aVisitLesson('x', { group: { joinUntil: 0 } })];
    expect(idsOf(aVisitInput({ lessons }))).toStrictEqual(['x']);
  });
});

describe('visitChoices: a child whose gender is not in the file', () => {
  it('finds no lesson', () => {
    const child = { gender: null, age: 8 };
    expect(idsOf(aVisitInput({ lessons: [other], child, isRuleOn: false }))).toStrictEqual([]);
  });
});

describe('visitChoices: a girl and a man’s group', () => {
  const mixed = { gender: 'mixed', ageTo: 8 } as const;
  const lessons = [aVisitLesson('man', { teacher: MAN, group: mixed }), other];

  it('is only found for the office, and only while the academy allows it', () => {
    expect(visitChoices(aVisitInput({ lessons, mixedUntilAge: 8, isRuleOn: false }))).toStrictEqual(
      [
        { id: 'man', kind: 'asked' },
        { id: 'other', kind: 'offered' },
      ],
    );
    expect(idsOf(aVisitInput({ lessons, mixedUntilAge: 8, isRuleOn: true }))).toStrictEqual([
      'other',
    ]);
  });
});
