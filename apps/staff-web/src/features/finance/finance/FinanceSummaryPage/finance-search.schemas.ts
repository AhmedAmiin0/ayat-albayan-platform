import { z } from 'zod';

export const FINANCE_TABS = ['month', 'category', 'exports'] as const;
export const financeTabSchema = z.enum(FINANCE_TABS);
export type FinanceTab = z.infer<typeof financeTabSchema>;

/** `?year=` (this year when absent) and `?tab=` (by month when absent); the rest is dropped. */
export const financeSearch = z.object({
  year: z
    .string()
    .regex(/^\d{4}$/)
    .optional()
    .catch(undefined),
  tab: financeTabSchema.optional().catch(undefined),
});
export type FinanceSearch = z.infer<typeof financeSearch>;
