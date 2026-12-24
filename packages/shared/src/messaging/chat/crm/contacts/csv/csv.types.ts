import type { CsvDelimiter, CsvEncoding, CsvFailure } from './csv.schemas';

export interface CsvDecoded {
  text: string;
  encoding: CsvEncoding;
}

/** Every row has the header's width; `rows` are the data rows only. */
export type CsvParsed =
  | { ok: true; header: string[]; rows: string[][]; delimiter: CsvDelimiter }
  | { ok: false; code: CsvFailure };
