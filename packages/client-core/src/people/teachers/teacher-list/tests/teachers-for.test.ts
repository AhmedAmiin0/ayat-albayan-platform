import { describe, expect, it } from 'vitest';
import { isForGirl, teachersFor } from '../teachers-for-all';

describe('teachersFor: whose list is asked (R-OPEN)', () => {
  it('a child on file is asked by its id: the file knows the gender', () => {
    expect(teachersFor({ id: 's1', gender: 'female' })).toEqual({ studentId: 's1' });
  });

  it('a new child is asked by what the form says', () => {
    expect(teachersFor({ gender: 'female' })).toEqual({ studentGender: 'female' });
  });

  it.each([{}, { gender: null }, { gender: '' as const }])('asks nothing for %o', (child) => {
    expect(teachersFor(child)).toEqual({});
  });
});

describe('isForGirl', () => {
  it('is true once one of the children is known to be a girl', () => {
    expect(isForGirl([{ id: 's1' }, { id: 's2', gender: 'female' }])).toBe(true);
    expect(isForGirl([{ id: 's1' }, { gender: 'male' }, { gender: '' }])).toBe(false);
    expect(isForGirl([])).toBe(false);
  });
});
