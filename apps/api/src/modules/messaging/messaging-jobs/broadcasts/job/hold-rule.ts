import { holdReasonSchema, type HoldReason } from '@ab/shared';
import { z } from 'zod';

/** Of the last finished rows (at least this many), this share failed: hold (rule 10). */
const MIN_ROWS = 20;
const FAIL_SHARE = 0.1;

/** Meta's codes that hold a campaign at once. */
const BY_CODE = z.record(z.string(), holdReasonSchema).readonly().decode({
  '131048': 'spam_limit',
  '131042': 'no_balance',
  '190': 'token',
  '132015': 'template_paused',
});

const factsSchema = z.object({
  finished_rows: z.int().nonnegative(),
  failed_rows: z.int().nonnegative(),
  codes: z.array(z.string()),
});

/** One campaign of the slice's answer, as the hold rule reads it. */
export const holdInputSchema = z.object({
  sender_gone: z.boolean().optional(),
  hold: factsSchema.optional(),
});
type HoldInput = z.input<typeof holdInputSchema>;

const failRate = (f: z.infer<typeof factsSchema>): boolean =>
  f.finished_rows >= MIN_ROWS && f.failed_rows >= f.finished_rows * FAIL_SHARE;

/** Why the job holds a running campaign now, or null: no hold is lifted by the campaign. */
export function holdReasonOf(input: HoldInput): HoldReason | null {
  if (input.sender_gone === true) return 'sender_gone';
  const facts = input.hold;
  if (facts === undefined) return null;
  const coded = facts.codes.map((code) => BY_CODE[code]).find((r) => r !== undefined);
  return coded ?? (failRate(facts) ? 'fail_rate' : null);
}
