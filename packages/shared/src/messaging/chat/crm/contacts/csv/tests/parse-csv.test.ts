import { describe, expect, it } from 'vitest';
import { CRM_IMPORT_MAX_COLUMNS, CRM_IMPORT_MAX_ROWS } from '../../contracts';
import { parseCsv } from '..';

const ok = (header: string[], rows: string[][], delimiter = ',') => ({
  ok: true,
  header,
  rows,
  delimiter,
});

describe('parseCsv: delimiters', () => {
  it('reads a comma file', () => {
    expect(parseCsv('name,phone\nx,1\n')).toEqual(ok(['name', 'phone'], [['x', '1']]));
  });

  it('reads a semicolon file (Arabic Excel)', () => {
    expect(parseCsv('a;b\n1,5;2')).toEqual(ok(['a', 'b'], [['1,5', '2']], ';'));
  });

  it('reads a tab file', () => {
    expect(parseCsv('a\tb\n1\t2')).toEqual(ok(['a', 'b'], [['1', '2']], '\t'));
  });

  it('picks the most frequent delimiter of the header and comma on a tie', () => {
    expect(parseCsv('a;b;c,d\n1;2;3,4')).toMatchObject({ delimiter: ';' });
    expect(parseCsv('a;b,c\n1;2,3')).toMatchObject({ delimiter: ',' });
    expect(parseCsv('a\tb;c\n1')).toMatchObject({ delimiter: ';' });
    expect(parseCsv('a,b\tc\td\n1')).toMatchObject({ delimiter: '\t' });
  });

  it('counts delimiters outside quotes only', () => {
    expect(parseCsv('"a;b;c",d\n1,2')).toEqual(ok(['a;b;c', 'd'], [['1', '2']]));
  });

  it('reads a one-column file with no delimiter', () => {
    expect(parseCsv('phone\n1\n2')).toEqual(ok(['phone'], [['1'], ['2']]));
  });
});

describe('parseCsv: quotes and line breaks', () => {
  it('reads quoted fields with doubled quotes, delimiters and line breaks', () => {
    const text = 'a,b\n"say ""hi""","x,\r\ny"\n';
    expect(parseCsv(text)).toEqual(ok(['a', 'b'], [['say "hi"', 'x,\r\ny']]));
  });

  it('reads an empty quoted field and a quote inside an unquoted field', () => {
    expect(parseCsv('a,b\n"",5"x')).toEqual(ok(['a', 'b'], [['', '5"x']]));
  });

  it('reads CRLF, LF and CR line endings', () => {
    expect(parseCsv('a\r\n1\n2\r3\r\n')).toEqual(ok(['a'], [['1'], ['2'], ['3']]));
  });

  it('trims header cells and drops a BOM left in the text', () => {
    expect(parseCsv('\uFEFF name , phone \n1,2')).toEqual(ok(['name', 'phone'], [['1', '2']]));
  });

  it('keeps data cells as written', () => {
    expect(parseCsv('a\n 1 ')).toEqual(ok(['a'], [[' 1 ']]));
  });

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

  it('keeps a trailing line of empty cells as a row', () => {
    expect(parseCsv('a,b\n1,2\n,\n')).toEqual(
      ok(
        ['a', 'b'],
        [
          ['1', '2'],
          ['', ''],
        ],
      ),
    );
  });

  it('drops a BOM only at the very start', () => {
    expect(parseCsv('a\n\uFEFFx')).toEqual(ok(['a'], [['\uFEFFx']]));
  });

  it('keeps a trailing empty cell after a last delimiter', () => {
    expect(parseCsv('a,b\n1,')).toEqual(ok(['a', 'b'], [['1', '']]));
  });

  it('pads short rows and truncates long rows to the header width', () => {
    expect(parseCsv('a,b,c\n1\n1,2,3,4')).toEqual(
      ok(
        ['a', 'b', 'c'],
        [
          ['1', '', ''],
          ['1', '2', '3'],
        ],
      ),
    );
  });
});

describe('parseCsv: refusals', () => {
  it.each(['', '\n\n', '\r\n', '\uFEFF', 'name,phone', 'name,phone\r\n\r\n'])(
    'refuses %j as an empty file',
    (text) => {
      expect(parseCsv(text)).toEqual({ ok: false, code: 'empty_file' });
    },
  );

  it.each([
    ['an unterminated quote', 'a,b\n"open,2\n3,4'],
    ['text after a closing quote', 'a,b\n"x"y,2'],
    ['a NUL byte (a binary file)', 'a,b\n1,\u00002'],
  ])('refuses %s as not CSV', (_, text) => {
    expect(parseCsv(text)).toEqual({ ok: false, code: 'not_csv' });
  });

  it('accepts the most columns and refuses one more', () => {
    const header = (n: number) => Array.from({ length: n }, (_, i) => `c${i}`).join(',');
    expect(parseCsv(`${header(CRM_IMPORT_MAX_COLUMNS)}\n1`)).toMatchObject({ ok: true });
    expect(parseCsv(`${header(CRM_IMPORT_MAX_COLUMNS + 1)}\n1`)).toEqual({
      ok: false,
      code: 'too_many_columns',
    });
  });

  it('(within the 1 s timeout) reads 5,000 data rows fast and refuses 5,001', () => {
    const file = (n: number) => `name,phone\n${'x,+966500000101\n'.repeat(n)}`;
    const parsed = parseCsv(file(CRM_IMPORT_MAX_ROWS));
    expect(parsed).toMatchObject({ ok: true });
    expect(parsed.ok && parsed.rows.length).toBe(CRM_IMPORT_MAX_ROWS);
    expect(parseCsv(file(CRM_IMPORT_MAX_ROWS + 1))).toEqual({ ok: false, code: 'too_many_rows' });
  }, 1000);

  it('reads one very long quoted cell', () => {
    const long = 'ب'.repeat(500_000);
    expect(parseCsv(`a\n"${long}"`)).toEqual(ok(['a'], [[long]]));
  });
});
