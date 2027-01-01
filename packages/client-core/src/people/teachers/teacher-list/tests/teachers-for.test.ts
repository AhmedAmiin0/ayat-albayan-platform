import { describe, expect, it } from 'vitest';
import { teachersFor } from '../teachers-for-all';

describe('teachersFor: whose list is asked (R-OPEN)', () => {
  it('a child on file is asked by its id: the file knows the gender', () => {
    expect(teachersFor({ id: 's1', gender: 'female' })).toEqual({ studentId: 's1' });
  });

  it('a file without a gender is asked with the one a form is giving it', () => {
    const child = { id: 's1', named: 'female' } as const;
    expect(teachersFor(child)).toEqual({ studentId: 's1', studentGender: 'female' });
  });

  it('a new child is asked by what the form says', () => {
    expect(teachersFor({ gender: 'female' })).toEqual({ studentGender: 'female' });
  });

  it.each([{}, { gender: null }, { gender: '' as const }])('asks nothing for %o', (child) => {
    expect(teachersFor(child)).toEqual({});
  });
});
