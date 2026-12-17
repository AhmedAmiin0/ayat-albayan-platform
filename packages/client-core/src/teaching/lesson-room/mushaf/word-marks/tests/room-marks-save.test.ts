import { describe, expect, it } from 'vitest';
import { batchKey, marksBody, studentsOf } from '../room-marks-save';

const MARKS = [
  { word: '1:1:2', kind: 'mistake', ayah: '1:1' },
  { word: '2:2:1', kind: 'note', ayah: '2:2' },
] as const;

describe('the room marks as one save', () => {
  it('sends each word with its kind only', () => {
    expect(marksBody([...MARKS])).toEqual([
      { word: '1:1:2', kind: 'mistake' },
      { word: '2:2:1', kind: 'note' },
    ]);
  });

  it('keeps one idempotency key per student and set of marks, so a second press saves once', () => {
    const keys = new Map<string, string>();
    let n = 0;
    const make = () => `00000000-0000-4000-8000-00000000000${(n += 1)}`;
    const first = batchKey(keys, { student: 's-1', marks: [...MARKS], make });
    expect(batchKey(keys, { student: 's-1', marks: [...MARKS], make })).toBe(first);
    expect(batchKey(keys, { student: 's-2', marks: [...MARKS], make })).not.toBe(first);
    expect(batchKey(keys, { student: 's-1', marks: [MARKS[0]], make })).not.toBe(first);
  });

  it('offers the report form students as the save picks them, none before the form is read', () => {
    const entries = [{ student: { id: 's-1', name: 'سارة', extra: 1 } }];
    expect(studentsOf({ entries })).toEqual([{ id: 's-1', name: 'سارة' }]);
    expect(studentsOf(undefined)).toEqual([]);
  });
});
