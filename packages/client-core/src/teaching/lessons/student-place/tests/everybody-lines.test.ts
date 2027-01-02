import { describe, expect, it } from 'vitest';
import { everybodyLines, wayOff } from '..';

const WORDS = {
  cancel: 'cancelled for {names}',
  move: 'moved for {names}',
  button: 'use the button',
  office: 'ask the office',
  separator: '، ',
};
const TWO = [{ name: 'سارة' }, { name: 'ليان' }];

describe('everybodyLines: whom a cancel or a move concerns', () => {
  it('several students: all their names, then the way to take only one off', () => {
    expect(everybodyLines(WORDS, { students: TWO, kind: 'cancel', way: 'button' })).toEqual([
      'cancelled for سارة، ليان',
      'use the button',
    ]);
    expect(everybodyLines(WORDS, { students: TWO, kind: 'move', way: 'office' })).toEqual([
      'moved for سارة، ليان',
      'ask the office',
    ]);
  });

  it('no way to take one off: only whom it concerns', () => {
    const lines = everybodyLines(WORDS, { students: TWO, kind: 'move', way: null });
    expect(lines).toEqual(['moved for سارة، ليان']);
  });

  it('one student, or nobody: nothing', () => {
    const one = { students: TWO.slice(0, 1), kind: 'cancel', way: 'button' } as const;
    expect(everybodyLines(WORDS, one)).toEqual([]);
    expect(everybodyLines(WORDS, { ...one, students: [] })).toEqual([]);
  });
});

describe('wayOff: how one student is taken off', () => {
  const NOW = new Date('2027-02-01T10:00:00.000Z');
  const seat = (id: string) => ({ id, attendance: null, report: null });
  const placed = {
    ...{ starts_at: '2027-02-01T14:00:00.000Z', ends_at: '2027-02-01T14:45:00.000Z' },
    ...{ status: 'scheduled' as const, rule_id: null, teacher: { id: 't1' } },
    students: [seat('s1'), seat('s2')],
  };

  it('whoever may book has the button, anybody else asks the office', () => {
    expect(wayOff(placed, { now: NOW, canBook: true })).toBe('button');
    expect(wayOff(placed, { now: NOW, canBook: false })).toBe('office');
    expect(wayOff(undefined, { now: NOW, canBook: true })).toBe('office');
  });

  it('a lesson that began, or a makeup: nobody is taken off', () => {
    const began = new Date('2027-02-01T14:00:00.000Z');
    expect(wayOff(placed, { now: began, canBook: true })).toBeNull();
    expect(wayOff({ ...placed, makeup: true }, { now: NOW, canBook: false })).toBeNull();
  });
});
