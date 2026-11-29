import { z } from 'zod';

/** Why a new package's start is refused (409 for the first, 400 for the others). */
export const RENEWAL_REFUSALS = [
  'duplicate_open_package',
  'renewal_overlaps_current',
  'used_before_on_renewal',
] as const;
export const renewalRefusalSchema = z.enum(RENEWAL_REFUSALS);
export type RenewalRefusal = z.infer<typeof renewalRefusalSchema>;
