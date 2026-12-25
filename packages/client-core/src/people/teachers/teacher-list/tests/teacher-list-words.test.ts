import type { TeacherCard } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import {
  nobodyPicked,
  otherTeachersNote,
  teacherFieldHint,
  teacherListNote,
  teacherWithTag,
} from '../teacher-list-words';

const words = {
  listNote: 'NOTE',
  nobody: 'NOBODY',
  hersNote: 'HERS NOTE',
  hersStays: 'HERS STAYS',
  hers: 'HERS',
  woman: 'WOMAN',
  man: 'MAN',
};
const woman: TeacherCard = { gender: 'female', girl_list: 'women_only' };
const hers: TeacherCard = { gender: 'male', girl_list: 'women_only', current_man: true };
const free: TeacherCard = { gender: 'male', girl_list: 'women_first' };

describe('the line above a list of teachers (R-OPEN)', () => {
  it('says why only women stand there, or that no woman is free', () => {
    expect(teacherListNote('women_only', words)).toBe('NOTE');
    expect(teacherListNote('nobody', words)).toBe('NOBODY');
  });

  it.each(['women_first', 'ordinary'] as const)('says nothing over %s', (kind) => {
    expect(teacherListNote(kind, words)).toBeUndefined();
  });
});

describe('teacherWithTag: one line of a plain select', () => {
  it('sets the tag behind the name', () => {
    expect(teacherWithTag({ name: 'Omar', card: hers, words })).toBe('Omar · HERS');
    expect(teacherWithTag({ name: 'Omar', card: free, words })).toBe('Omar · MAN');
  });

  it('is the name alone without a tag', () => {
    expect(teacherWithTag({ name: 'Noor', card: woman, words })).toBe('Noor');
  });
});

describe('teacherFieldHint: the line under a plain select', () => {
  it('is the note, and what holds for the man who teaches her today', () => {
    expect(teacherFieldHint([woman], words)).toBe('NOTE');
    expect(teacherFieldHint([hers, woman], words)).toBe('NOTE HERS NOTE');
  });

  it('while men may teach girls too, says only what holds for her man', () => {
    expect(teacherFieldHint([{ ...free, current_man: true }], words)).toBe('HERS NOTE');
  });

  it('says that no woman is free only for a girl', () => {
    expect(teacherFieldHint([], words, 'female')).toBe('NOBODY');
    expect(teacherFieldHint([], words)).toBeUndefined();
  });

  it('is absent for everybody else and before the list is there', () => {
    expect(teacherFieldHint([{}], words)).toBeUndefined();
    expect(teacherFieldHint(undefined, words, 'female')).toBeUndefined();
  });
});

describe('nobodyPicked: the first line of a select where leaving it changes nothing', () => {
  it('says that the man who teaches her today stays, not that she has no teacher', () => {
    expect(nobodyPicked([hers, woman], { words, none: 'NONE' })).toBe('HERS STAYS');
  });

  it('is the page’s own word for everybody else and before the list is there', () => {
    expect(nobodyPicked([woman], { words, none: 'NONE' })).toBe('NONE');
    expect(nobodyPicked(undefined, { words, none: 'NONE' })).toBe('NONE');
  });
});

describe('otherTeachersNote: over the teachers a course can move to', () => {
  const said = (others: TeacherCard[], made?: 'women_only' | 'women_first' | null) =>
    otherTeachersNote(others, { made, words, none: 'NO OTHER' });

  it('says why only women stand there', () => {
    expect(said([woman], 'women_only')).toBe('NOTE');
    expect(said([free], 'women_first')).toBeUndefined();
    expect(said([{}])).toBeUndefined();
  });

  it('with nobody left it says that no woman is free, but only while the rule is on', () => {
    expect(said([], 'women_only')).toBe('NOBODY');
    expect([said([], 'women_first'), said([], null), said([])]).toEqual([
      'NO OTHER',
      'NO OTHER',
      'NO OTHER',
    ]);
  });
});
