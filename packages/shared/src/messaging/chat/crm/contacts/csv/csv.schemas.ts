import { z } from 'zod';

/** The delimiters a CSV may use (docs/77-crm-contacts-plan «Import»). */
export const CSV_DELIMITERS = [',', ';', '\t'] as const;
export const csvDelimiterSchema = z.enum(CSV_DELIMITERS);
export type CsvDelimiter = z.infer<typeof csvDelimiterSchema>;

/** Why an uploaded file is refused before any row is read; the upload route answers 400. */
export const CSV_FAILURES = ['empty_file', 'too_many_rows', 'too_many_columns', 'not_csv'] as const;
export const csvFailureSchema = z.enum(CSV_FAILURES);
export type CsvFailure = z.infer<typeof csvFailureSchema>;

/** UTF-8 with or without a BOM, else the code page Arabic Excel saves in. */
export const CSV_ENCODINGS = ['utf-8', 'windows-1256'] as const;
export const csvEncodingSchema = z.enum(CSV_ENCODINGS);
export type CsvEncoding = z.infer<typeof csvEncodingSchema>;
