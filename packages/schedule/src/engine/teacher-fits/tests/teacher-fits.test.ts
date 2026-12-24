import type { Gender } from '@ab/catalog';
import { describe, expect, it } from 'vitest';
import { teacherFits } from '../teacher-fits';
import type { TeacherMatch } from '../teacher-fits.types';

const MAN_AND_GIRL: TeacherMatch = {
  teacher: 'male',
  student: 'female',
  ruleOn: true,
  chosenBy: 'person',
  isHers: false,
};
const fits = (over: Partial<TeacherMatch>) => teacherFits({ ...MAN_AND_GIRL, ...over });

const OTHER_PAIRS: [Gender | null, Gender | null][] = [
  ['female', 'female'],
  ['female', 'male'],
  ['male', 'male'],
  ['female', null],
  ['male', null],
  [null, 'female'],
  [null, null],
];

describe('teacherFits: a man and a girl', () => {
  it('is refused while the rule is on, whoever chose him', () => {
    expect(fits({})).toBe(false);
    expect(fits({ chosenBy: 'itself' })).toBe(false);
  });

  it('is let through while the rule is off only when a person chose him', () => {
    expect(fits({ ruleOn: false })).toBe(true);
    expect(fits({ ruleOn: false, chosenBy: 'itself' })).toBe(false);
  });

  it('is let through for the man who teaches her already, never by itself', () => {
    expect(fits({ isHers: true })).toBe(true);
    expect(fits({ isHers: true, chosenBy: 'itself' })).toBe(false);
    expect(fits({ isHers: true, chosenBy: 'itself', ruleOn: false })).toBe(false);
  });
});

describe('teacherFits: every other pair', () => {
  it.each(OTHER_PAIRS)('a %s teacher and a %s student fit under every rule', (teacher, student) => {
    for (const ruleOn of [true, false])
      for (const chosenBy of ['person', 'itself'] as const)
        expect(fits({ teacher, student, ruleOn, chosenBy })).toBe(true);
  });
});
