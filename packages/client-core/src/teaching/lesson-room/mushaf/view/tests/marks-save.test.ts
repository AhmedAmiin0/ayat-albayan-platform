import { describe, expect, it } from 'vitest';
import {
  canSaveMarks,
  chosenStudent,
  nothingToSave,
  shownStatus,
  studentChoices,
} from '../marks-save';

const MARK = { word: '1:1:1', kind: 'mistake', ayah: '1:1' } as const;
const ONE = [{ id: 's-1', name: 'A' }];
const TWO = [...ONE, { id: 's-2', name: 'B' }];
const save = async () => undefined;

describe('the room marks save', () => {
  it('saves to the only student, else to the picked one', () => {
    expect(chosenStudent(ONE, null)).toBe('s-1');
    expect(chosenStudent(TWO, null)).toBeNull();
    expect(chosenStudent(TWO, 's-2')).toBe('s-2');
    expect(studentChoices(ONE)).toEqual([]);
    expect(studentChoices(TWO)).toEqual([
      { value: 's-1', label: 'A' },
      { value: 's-2', label: 'B' },
    ]);
  });

  it('offers a save only with a handler and students, and only with marks and a student', () => {
    expect(canSaveMarks(save, ONE)).toBe(true);
    expect(canSaveMarks(null, ONE)).toBe(false);
    expect(canSaveMarks(save, [])).toBe(false);
    expect(nothingToSave([], 's-1')).toBe(true);
    expect(nothingToSave([MARK], null)).toBe(true);
    expect(nothingToSave([MARK], 's-1')).toBe(false);
  });

  it('says saved only while the marks and the student are still what was saved', () => {
    const now = { studentId: 's-1', marks: [MARK] };
    expect(shownStatus('success', { last: now, now })).toBe('success');
    expect(shownStatus('success', { last: { ...now, studentId: 's-2' }, now })).toBe('idle');
    expect(shownStatus('success', { last: { ...now, marks: [] }, now })).toBe('idle');
    expect(shownStatus('success', { last: undefined, now })).toBe('idle');
    expect(shownStatus('error', { last: undefined, now })).toBe('error');
  });
});
