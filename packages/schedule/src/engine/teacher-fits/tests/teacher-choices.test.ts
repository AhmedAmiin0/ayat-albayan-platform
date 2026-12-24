import { describe, expect, it } from 'vitest';
import { teacherChoices } from '../teacher-choices';

const AMAL = { id: 'amal', gender: 'female' } as const;
const BADR = { id: 'badr', gender: 'male' } as const;
const DINA = { id: 'dina', gender: 'female' } as const;
const EID = { id: 'eid', gender: 'male' } as const;
const teachers = [BADR, AMAL, EID, DINA];

const namesFor = (over: Partial<Omit<Parameters<typeof teacherChoices>[0], 'teachers'>>) =>
  teacherChoices({ teachers, student: 'female', hers: [], ruleOn: true, ...over }).map((t) => t.id);

describe('teacherChoices for a girl', () => {
  it('holds only women while the rule is on, in the order they came', () => {
    expect(namesFor({})).toEqual(['amal', 'dina']);
  });

  it('puts the man who teaches her already first', () => {
    expect(namesFor({ hers: ['eid'] })).toEqual(['eid', 'amal', 'dina']);
  });

  it('puts women before men while the rule is off, her man of today still first', () => {
    expect(namesFor({ ruleOn: false })).toEqual(['amal', 'dina', 'badr', 'eid']);
    expect(namesFor({ ruleOn: false, hers: ['eid'] })).toEqual(['eid', 'amal', 'dina', 'badr']);
  });

  it('keeps her woman teacher of today in her place', () => {
    expect(namesFor({ hers: ['dina'] })).toEqual(['amal', 'dina']);
  });

  it('is empty when no woman is there', () => {
    expect(teacherChoices({ teachers: [BADR], student: 'female', hers: [], ruleOn: true })).toEqual(
      [],
    );
  });
});

describe('teacherChoices for everybody else', () => {
  it.each(['male', null] as const)('leaves the list of a %s student as it came', (student) => {
    expect(namesFor({ student })).toEqual(['badr', 'amal', 'eid', 'dina']);
    expect(namesFor({ student, hers: ['eid'], ruleOn: false })).toEqual([
      'badr',
      'amal',
      'eid',
      'dina',
    ]);
  });
});
