import { instant } from '@ab/core';
import { z } from 'zod';

/** Who wrote a marketing stop (message_opt_outs.source and ended_source). */
const OPT_OUT_SOURCES = ['button', 'word', 'family', 'staff', 'meta', 'import'] as const;
export const optOutSourceSchema = z.enum(OPT_OUT_SOURCES);
export type OptOutSource = z.infer<typeof optOutSourceSchema>;

/**
 * Whether marketing messages may reach a person: stopped while any of their addresses has an open
 * stop, since its time and with the kind of source; never a name or a number.
 */
export const marketingStateSchema = z.object({
  allowed: z.boolean(),
  since: instant.nullable(),
  source: optOutSourceSchema.nullable(),
});
export type MarketingState = z.infer<typeof marketingStateSchema>;

/** Staff: allowing again a person who stopped by themselves needs a note why (422 without). */
export const crmMarketingSetSchema = z.object({
  allowed: z.boolean(),
  note: z.string().trim().min(1).max(500).optional(),
});
export type CrmMarketingSet = z.infer<typeof crmMarketingSetSchema>;

export const meMarketingSetSchema = z.object({ allowed: z.boolean() });
export type MeMarketingSet = z.infer<typeof meMarketingSetSchema>;
