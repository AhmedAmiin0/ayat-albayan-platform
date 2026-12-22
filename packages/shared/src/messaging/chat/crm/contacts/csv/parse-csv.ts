import { z } from 'zod';
import { CRM_IMPORT_MAX_COLUMNS, CRM_IMPORT_MAX_ROWS } from '../contracts';
import {
  CSV_DELIMITERS,
  csvDelimiterSchema,
  type CsvDelimiter,
  type CsvFailure,
} from './csv.schemas';
import type { CsvParsed } from './csv.types';

// RFC 4180 with the line endings and delimiters spreadsheets write (docs/77 «Import»). One
// sticky regex reads a field and what ends it, so a 5,000-row file is read in one linear pass.
const QUOTED = '"([^"]*(?:""[^"]*)*)"';
const QUOTED_ANYWHERE = new RegExp(QUOTED, 'g');
const HEADER_LINE = new RegExp(`^((?:${QUOTED}|[^"\\r\\n])*)[\\s\\S]*$`);

const IN_CLASS = z
  .record(csvDelimiterSchema, z.string())
  .readonly()
  .decode({ ',': ',', ';': ';', '\t': '\\t' });

const tokenOf = (delimiter: CsvDelimiter): RegExp => {
  const d = IN_CLASS[delimiter];
  return new RegExp(`(?:${QUOTED}|([^${d}"\\r\\n][^${d}\\r\\n]*)?)(${d}|\\r\\n|\\n|\\r|$)`, 'y');
};

/** The delimiter used most in the header line outside quotes; a comma on a tie. */
function detectDelimiter(text: string): CsvDelimiter {
  const line = text.replace(HEADER_LINE, '$1').replace(QUOTED_ANYWHERE, '');
  const count = (d: CsvDelimiter): number => line.split(d).length;
  return CSV_DELIMITERS.reduce<CsvDelimiter>((best, d) => (count(d) > count(best) ? d : best), ',');
}

const cellOf = (match: RegExpExecArray): string => match[1]?.replace(/""/g, '"') ?? match[2] ?? '';

/** Every record of the text, or null when a field breaks the quoting rules. */
function readRecords(text: string, delimiter: CsvDelimiter): string[][] | null {
  const token = tokenOf(delimiter);
  const records: string[][] = [];
  const record: string[] = [];
  while (token.lastIndex < text.length) {
    const match = token.exec(text);
    if (match === null) return null;
    record.push(cellOf(match));
    if (match[3] !== delimiter) records.push(record.splice(0));
  }
  // A text ending in a delimiter closes one more empty cell; else this is a blank, dropped below.
  records.push([...record, '']);
  return records;
}

/** No cell holds anything: an empty line, or one of separators only (an empty Excel row). */
const isBlank = (record: readonly string[] | undefined): boolean =>
  record?.every((cell) => cell === '') ?? false;

function withoutTrailingBlanks(records: string[][]): string[][] {
  while (isBlank(records[records.length - 1])) records.pop();
  return records;
}

const fit = (record: readonly string[], width: number): string[] =>
  Array.from({ length: width }, (_, i) => record[i] ?? '');

interface Records {
  header: readonly string[];
  data: readonly string[][];
}

/** Checked in order: the first that holds refuses the file. */
const REFUSALS: readonly (readonly [(r: Records) => boolean, CsvFailure])[] = [
  [(r) => r.data.length === 0, 'empty_file'],
  [(r) => r.header.length > CRM_IMPORT_MAX_COLUMNS, 'too_many_columns'],
  [(r) => r.data.length > CRM_IMPORT_MAX_ROWS, 'too_many_rows'],
];

function shaped(records: string[][], delimiter: CsvDelimiter): CsvParsed {
  const [first = [], ...data] = withoutTrailingBlanks(records);
  const header = first.map((cell) => cell.trim());
  const refusal = REFUSALS.find(([holds]) => holds({ header, data }));
  if (refusal !== undefined) return { ok: false, code: refusal[1] };
  return { ok: true, header, rows: data.map((r) => fit(r, header.length)), delimiter };
}

/** The header and data rows of a CSV text; a binary or badly quoted file is not CSV. */
export function parseCsv(input: string): CsvParsed {
  const text = input.replace(/^\uFEFF/, '');
  const delimiter = detectDelimiter(text);
  const records = text.includes('\u0000') ? null : readRecords(text, delimiter);
  return records === null ? { ok: false, code: 'not_csv' } : shaped(records, delimiter);
}
