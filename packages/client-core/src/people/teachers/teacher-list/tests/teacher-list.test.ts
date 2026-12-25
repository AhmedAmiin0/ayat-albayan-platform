import type { TeacherCard } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import { cardTag, mayPreselect, stillListed, teacherListKind } from '../teacher-list';

const woman = (over: TeacherCard = {}): TeacherCard => ({ gender: 'female', ...over });
const man = (over: TeacherCard = {}): TeacherCard => ({ gender: 'male', ...over });
const ONLY = { girl_list: 'women_only' } as const;
const FIRST = { girl_list: 'women_first' } as const;
const hers = man({ ...ONLY, current_man: true });

describe('teacherListKind: the line above a list of teachers (R-OPEN)', () => {
  it('is what the server says on the cards', () => {
    expect(teacherListKind([hers, woman(ONLY)])).toBe('women_only');
    expect(teacherListKind([woman(FIRST), man(FIRST)])).toBe('women_first');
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

describe('cardTag', () => {
  it('names the man who teaches her today, whatever the rule says', () => {
    expect(cardTag(hers)).toBe('hers');
    expect(cardTag(man({ ...FIRST, current_man: true }))).toBe('hers');
  });

  it('while men may teach girls too, each card says woman or man', () => {
    expect([woman(FIRST), man(FIRST)].map(cardTag)).toEqual(['woman', 'man']);
  });

  it('a list of women only, and every other list, needs no word on its cards', () => {
    expect([woman(ONLY), man(), woman(), {}].map(cardTag)).toEqual([null, null, null, null]);
  });
});

describe('mayPreselect: a man is never chosen beforehand for a girl', () => {
  it.each([hers, man(FIRST), man(ONLY)])('not %o', (card) => {
    expect(mayPreselect(card)).toBe(false);
  });

  it.each([woman(ONLY), woman(FIRST), man(), {}])('but %o', (card) => {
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
