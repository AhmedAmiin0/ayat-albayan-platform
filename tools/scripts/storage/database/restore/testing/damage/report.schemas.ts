import { z } from 'zod';
import { differenceKindSchema } from '../../compare/index.ts';

const lineSchema = z.string().regex(/^[a-z_]+=\d+$/);

const linesSchema = z
  .array(lineSchema)
  .min(1)
  .transform((lines) => lines.map((line) => line.split('=')))
  .refine((pairs) => new Set(pairs.map(([key]) => key)).size === pairs.length);

/** The file REPORT of compare.sh: `kind=number`, one to a line. */
export const reportSchema = z
  .string()
  .transform((text) => text.split('\n').filter(Boolean))
  .pipe(linesSchema)
  .transform((pairs): unknown => Object.fromEntries(pairs))
  .pipe(z.partialRecord(differenceKindSchema, z.coerce.number()));
