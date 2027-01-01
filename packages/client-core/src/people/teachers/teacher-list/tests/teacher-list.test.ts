import type { TeacherCard } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import { mayPreselect, stillListed, teacherListKind } from '../teacher-list';

const woman = (over: TeacherCard = {}): TeacherCard => ({ gender: 'female', ...over });
const man = (over: TeacherCard = {}): TeacherCard => ({ gender: 'male', ...over });
const ONLY = { girl_list: 'women_only' } as const;
const hers = man({ ...ONLY, current_man: true });

describe('teacherListKind: the line above a list of teachers (R-OPEN)', () => {
  it('is what the server says on the cards', () => {
    expect(teacherListKind([hers, woman(ONLY)])).toBe('women_only');
  });

  it('is an ordinary list for everybody else, also from an older server', () => {
    expect(teacherListKind([man(), woman()])).toBe('ordinary');
    expect(teacherListKind([{}])).toBe('ordinary');
  });

  it('an empty list says that no woman is there only when it was asked for a girl', () => {
    expect(teacherListKind([], 'female')).toBe('nobody');
    expect(teacherListKind([], 'male')).toBe('ordinary');
    expect(teacherListKind([], null)).toBe('ordinary');
  });

  it('says nothing before the list is there', () => {
    expect(teacherListKind(undefined, 'female')).toBe('ordinary');
  });
});

describe('mayPreselect: no man beforehand for a girl while only women teach girls', () => {
  it.each([hers, man(ONLY)])('not %o', (card) => {
    expect(mayPreselect(card)).toBe(false);
  });

  it.each([woman(ONLY), man(), {}])('but %o', (card) => {
    expect(mayPreselect(card)).toBe(true);
  });
});

describe('stillListed: a teacher picked before the list changed', () => {
  const MAN = { id: 'man' };
  const WOMAN = { id: 'woman' };

  it('is nobody once the list no longer holds the teacher', () => {
    expect([stillListed('man', [WOMAN]), stillListed('man', [])]).toEqual(['', '']);
  });

  it('stands while the list holds the teacher, or was not read', () => {
    expect([stillListed('man', [WOMAN, MAN]), stillListed('man', undefined)]).toEqual([
      'man',
      'man',
    ]);
  });

  it('nobody picked stays nobody', () => {
    expect([stillListed('', [WOMAN]), stillListed('', undefined)]).toEqual(['', '']);
  });
});
