import { z } from 'zod';

export const KeepStep = z.enum(['record', 'compare']);

/** The names of one read and the check sum of what stood under each. */
export const Sums = z.record(z.string(), z.hash('sha256'));

/** What `record` writes and `compare` reads back. */
const KeepRecord = z.strictObject({
  version: z.literal(1),
  /** The sum of what was watched: another version of the program may watch something else. */
  watched: z.hash('sha256'),
  sums: Sums.refine((sums) => Object.keys(sums).length > 0),
});

export const Rows = z.array(z.record(z.string(), z.json()));

export const Answer = z.record(z.string(), z.json());

/** A cell that tells one row from another. */
export const KeyCell = z.union([z.string(), z.number(), z.boolean()]);

/** An object, not a list: what has keys to put in order. */
export const Parts = z.record(z.string(), z.unknown());

const decodeJson: (text: string) => unknown = JSON.parse;

/** The record as it was kept: a text cut short is no JSON, so it is refused like a wrong one. */
export const RecordText = z
  .string()
  .transform((text, ctx) => {
    try {
      return decodeJson(text);
    } catch {
      ctx.addIssue({ code: 'custom', message: 'not JSON' });
      return z.NEVER;
    }
  })
  .pipe(KeepRecord);
