import { describe, expect, it } from 'vitest';
import { parseCsv } from '..';

const ok = (header: string[], rows: string[][], delimiter = ',') => ({
  ok: true,
  header,
  rows,
  delimiter,
});

describe('parseCsv: blank lines', () => {
  it('ignores trailing empty lines but keeps a blank line inside the data', () => {
    expect(parseCsv('a,b\n1,2\n\n3,4\n\r\n\n')).toEqual(
      ok(
        ['a', 'b'],
        [
          ['1', '2'],
          ['', ''],
          ['3', '4'],
        ],
      ),
    );
  });

  it('drops trailing lines of separators only, as a spreadsheet saves empty rows', () => {
    expect(parseCsv('a,b\n1,2\n,\n,\r\n')).toEqual(ok(['a', 'b'], [['1', '2']]));
    expect(parseCsv('a;b;c\n1;2;3\n;;\n')).toEqual(ok(['a', 'b', 'c'], [['1', '2', '3']], ';'));
  });

  it('keeps a line of separators inside the data, and a trailing one with a space', () => {
    expect(parseCsv('a,b\n,\n1,2\n , \n')).toEqual(
      ok(
        ['a', 'b'],
        [
          ['', ''],
          ['1', '2'],
          [' ', ' '],
        ],
      ),
    );
  });

  it('refuses a file whose only data lines are separators as empty', () => {
    expect(parseCsv('a,b\n,\n,,\n')).toEqual({ ok: false, code: 'empty_file' });
  });
});
