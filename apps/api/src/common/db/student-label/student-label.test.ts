import { describe, expect, it } from 'vitest';
import { studentIdLabel, studentLabel } from './student-label';

describe('studentLabel', () => {
  it('keeps the code and name of a full student', () => {
    expect(studentLabel({ id: 's1', code: 'AB-1001', name: 'x' })).toEqual({
      code: 'AB-1001',
      name: 'x',
    });
  });

  it('reads a missing student or a missing part as empty', () => {
    expect(studentLabel(null)).toEqual({ code: '', name: '' });
    expect(studentLabel(undefined)).toEqual({ code: '', name: '' });
    expect(studentLabel({ code: null, name: 'x' })).toEqual({ code: '', name: 'x' });
  });
});

describe('studentIdLabel', () => {
  it('adds the id', () => {
    expect(studentIdLabel({ id: 's1', code: 'AB-1001', name: 'x' })).toEqual({
      id: 's1',
      code: 'AB-1001',
      name: 'x',
    });
  });

  it('falls back to the given id, else empty, when the id is missing', () => {
    expect(studentIdLabel(null, 'f1')).toEqual({ id: 'f1', code: '', name: '' });
    expect(studentIdLabel({ code: 'AB-1001', name: 'x' })).toEqual({
      id: '',
      code: 'AB-1001',
      name: 'x',
    });
  });
});
