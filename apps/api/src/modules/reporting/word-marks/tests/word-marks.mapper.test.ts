import { describe, expect, it } from 'vitest';
import { toSaved, toWordMarksList } from '@/modules/reporting/word-marks/word-marks.mapper';
import { STUDENT } from '@/modules/reporting/word-marks/word-marks.fakes';

describe('word marks mapper', () => {
  it('lists stored rows as the report form reads them', () => {
    const rows = [{ student_id: STUDENT, word: '1:1:1', kind: 'mistake' }];
    expect(toWordMarksList(rows)).toEqual({ marks: rows });
  });

  it('refuses a stored kind the contract does not know (a 500, never a silent drop)', () => {
    expect(() => toWordMarksList([{ student_id: STUDENT, word: '1:1:1', kind: 'shade' }])).toThrow();
  });

  it("reads the save function's single row; no row is an error", () => {
    expect(toSaved([{ saved: 3, replayed: true }])).toEqual({ saved: 3, replayed: true });
    expect(() => toSaved([])).toThrow();
    expect(() => toSaved(null)).toThrow();
  });
});
