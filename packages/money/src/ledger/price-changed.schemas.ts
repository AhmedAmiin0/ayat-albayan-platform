import { z } from 'zod';
import { quoteResponseSchema } from '../pricing';

/** 409 on POST /subscriptions: a newer price version moved the price off the expectedPrice. */
export const priceChangedSchema = z.object({
  code: z.literal('price_changed'),
  quote: quoteResponseSchema,
});
export type PriceChanged = z.infer<typeof priceChangedSchema>;
