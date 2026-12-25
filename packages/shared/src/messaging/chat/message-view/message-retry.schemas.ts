import { z } from 'zod';

/** Why a staff retry of a failed message is refused (409 code), checked in this order. */
export const RETRY_REFUSALS = [
  'not_retryable',
  'auto_off',
  'expired',
  'stale',
  'uncertain_checking',
  'broadcast_row',
] as const;
export const retryRefusalSchema = z.enum(RETRY_REFUSALS);
export type RetryRefusal = z.infer<typeof retryRefusalSchema>;
