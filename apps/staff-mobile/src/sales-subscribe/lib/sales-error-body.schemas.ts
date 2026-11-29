import { z } from 'zod';
import { refusalBodySchema } from '@/core/lib/http/refusal-body.schemas';

/** A refusal that may name the package's currency (currency_mismatch). */
export const salesErrorBodySchema = refusalBodySchema.extend({
  currency: z.string().optional().catch(undefined),
});
export type SalesErrorBody = z.infer<typeof salesErrorBodySchema>;
