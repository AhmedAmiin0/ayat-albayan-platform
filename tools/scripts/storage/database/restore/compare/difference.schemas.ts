import { z } from 'zod';

/** What went wrong, for the reader of the log and for the keys of the file REPORT. */
export const differenceKindSchema = z.enum([
  'rows',
  'counters',
  'links',
  'rights',
  'policies',
  'row_security',
  'triggers',
  'link_rules',
  'structure',
  'outside',
]);

/** `extra`: only the restored database has it. */
export const faultSchema = z.enum(['missing', 'extra', 'different']);

export type DifferenceKind = z.infer<typeof differenceKindSchema>;
export type Fault = z.infer<typeof faultSchema>;
