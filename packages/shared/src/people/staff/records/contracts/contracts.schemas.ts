import { hasAnyValue, id, localDate, partialOf } from '@ab/core';
import { z } from 'zod';
import { LAST_DAY_STATES } from '../../papers';

export const CONTRACT_KINDS = ['open', 'fixed', 'trial'] as const;
export const contractKindSchema = z.enum(CONTRACT_KINDS);
export type ContractKind = z.infer<typeof contractKindSchema>;

/** What the pay is counted by; the amount is never here. */
export const CONTRACT_PAID_BY = ['lesson', 'month'] as const;
export const contractPaidBySchema = z.enum(CONTRACT_PAID_BY);
export type ContractPaidBy = z.infer<typeof contractPaidBySchema>;

export const CONTRACT_STATES = ['upcoming', ...LAST_DAY_STATES] as const;
export const contractStateSchema = z.enum(CONTRACT_STATES);
export type ContractState = z.infer<typeof contractStateSchema>;

const fields = z.object({
  kind: contractKindSchema,
  /** null: not said. */
  paid_by: contractPaidBySchema.nullable(),
  from_day: localDate,
  until_day: localDate.nullable(),
  trial_until: localDate.nullable(),
  notice_days: z.int().min(0).max(365).nullable(),
  registered_no: z.string().trim().min(1).max(60).nullable(),
  registered_on: localDate.nullable(),
});

/** A contract's dates and how it is paid; the amount needs staffpay.read and is never here. */
export const staffContractSchema = fields.extend({
  id: id(),
  state: contractStateSchema,
  days_left: z.int().nullable(),
});
export type StaffContract = z.infer<typeof staffContractSchema>;

type Fields = z.infer<typeof fields>;
const endsAfterStart = (c: Fields): boolean => c.until_day === null || c.until_day >= c.from_day;
const triesAfterStart = (c: Fields): boolean =>
  c.trial_until === null || c.trial_until >= c.from_day;
const hasNeededEnd = (c: Fields): boolean => c.kind !== 'fixed' || c.until_day !== null;

/**
 * POST /hr/staff/:id/contracts, also a renewal: 409 contract_overlap. The api checks a patched
 * contract against this whole schema too, since a patch alone cannot tell.
 */
export const staffContractCreateSchema = fields
  .refine(hasNeededEnd, { message: 'until_day_required', path: ['until_day'] })
  .refine(endsAfterStart, { message: 'end_before_start', path: ['until_day'] })
  .refine(triesAfterStart, { message: 'end_before_start', path: ['trial_until'] });
export type StaffContractCreate = z.infer<typeof staffContractCreateSchema>;

export const staffContractPatchSchema = partialOf(fields).refine(hasAnyValue, {
  message: 'empty_update',
});
export type StaffContractPatch = z.infer<typeof staffContractPatchSchema>;
