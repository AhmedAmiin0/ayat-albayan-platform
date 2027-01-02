import { z } from 'zod';
import { linkOriginalSchema } from '../view.schemas';

/** What today says about a finished package, in the order of the checks; the first one wins. */
export const renewalVerdictSchema = z.enum([
  'came_back',
  'renewed',
  'left',
  'already_written',
  'paused',
  'maybe_written',
  'unpaid_package',
  'owes',
  'sent_file',
  'opted_out',
  'says_paid',
  'said_no',
  'lesson_open',
  'not_ready',
  'price',
  'send',
]);
export type RenewalVerdict = z.infer<typeof renewalVerdictSchema>;

/** Why the assistant is asked to follow a renewal up (paymentLinks.auto.why). */
export const renewalWhySchema = z.enum([
  'price',
  'owes',
  'unpaid_package',
  'paused',
  'maybe_written',
  'opted_out',
  'lesson_open',
  'not_ready',
  'not_delivered',
  'no_answer',
  'sent_file',
  'sent_voice',
  'says_paid',
  'said_no',
  'in_talk',
  'came_back',
  'part_paid',
  'paid_twice',
  'unpaid',
  'pay_failed',
]);
export type RenewalWhy = z.infer<typeof renewalWhySchema>;

/** What stands in the way of every renewal message (paymentLinks.auto.preview.problems). */
export const renewalProblemSchema = z.enum([
  'payments_off',
  'link_template',
  'finished_template',
  'messages_off',
]);
export type RenewalProblem = z.infer<typeof renewalProblemSchema>;

/** One finished package in the list an admin reads before the rule is switched on. */
export const renewalPreviewRowSchema = z.object({
  subscription_id: z.string(),
  student: z.object({ id: z.string(), name: z.string() }),
  ended_at: z.string(),
  verdict: renewalVerdictSchema,
  last_price: z.number(),
  last_currency: z.string(),
  /** Today's price, what the card is charged; null when none was asked for or it was refused. */
  amount: z.number().nullable(),
  currency: z.string().nullable(),
  /** What the family is quoted when the card charges another currency. */
  original: linkOriginalSchema.nullable(),
  /** The message as the family would read it, with a sample address; null without a price. */
  text: z.string().nullable(),
});
export type RenewalPreviewRow = z.infer<typeof renewalPreviewRowSchema>;

export const renewalPreviewSchema = z.object({
  problems: z.array(renewalProblemSchema),
  rows: z.array(renewalPreviewRowSchema),
  /** Every package that finished in that time, also those the list has no room for. */
  total: z.number().int(),
});
export type RenewalPreview = z.infer<typeof renewalPreviewSchema>;
