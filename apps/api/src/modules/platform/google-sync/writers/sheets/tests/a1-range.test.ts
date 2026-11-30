import { describe, expect, it } from 'vitest';
import { colLetter, parseA1, rowOf } from '@/modules/platform/google-sync/writers/sheets/a1-range';

describe('parseA1', () => {
  it('reads a closed range, an open-ended range and a single cell', () => {
    expect(parseA1('D5:F5')).toEqual({ col: 3, row: 5, endCol: 5, endRow: 5 });
    expect(parseA1('A2:M')).toEqual({ col: 0, row: 2, endCol: 12, endRow: null });
    expect(parseA1('G5')).toEqual({ col: 6, row: 5, endCol: 6, endRow: 5 });
  });

  it('drops the sheet name and treats an empty end as the start cell', () => {
    expect(parseA1('Sheet1!AA1')).toEqual({ col: 26, row: 1, endCol: 26, endRow: 1 });
    expect(parseA1('B3:')).toEqual({ col: 1, row: 3, endCol: 1, endRow: 3 });
  });

  it('rejects a start or an end that is not a cell reference', () => {
    expect(() => parseA1('')).toThrow('bad range ');
    expect(() => parseA1('a1')).toThrow('bad range a1');
    expect(() => parseA1('A1:5')).toThrow('bad range A1:5');
  });

  it('gives the first row of an append and the letters of a column', () => {
    expect(rowOf('Sheet1!A7:M7')).toBe(7);
    expect(rowOf('C:C')).toBeNull();
    expect(colLetter(0)).toBe('A');
    expect(colLetter(27)).toBe('AB');
  });
});
