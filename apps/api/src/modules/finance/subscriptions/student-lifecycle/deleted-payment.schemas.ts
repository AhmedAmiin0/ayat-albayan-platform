import { z } from 'zod';

/** The deleted payment row a revert reads; other columns pass through. */
export const deletedPaymentSchema = z.looseObject({
  id: z.string(),
  kind: z.string(),
  amount: z.union([z.number(), z.string()]),
});
export type DeletedPayment = z.infer<typeof deletedPaymentSchema>;
