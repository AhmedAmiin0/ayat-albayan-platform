import { PACKAGE_SIZES, SUBSCRIPTION_STATUSES } from '@ab/catalog';
import { listSortShape, pageQuery } from '@ab/core';
import { quoteResponseSchema, SUBSCRIPTION_SORT_KEYS, subscriptionPricingSchema } from '@ab/money';
import { z } from 'zod';

/** GET /subscriptions (R-NFR-08): paid=partial means unpaid packages with at least one payment. */
export const subscriptionListQuerySchema = z.object({
  ...pageQuery({ size: 25 }),
  status: z.enum(SUBSCRIPTION_STATUSES).optional(),
  studentId: z.uuid().optional(),
  paid: z.enum(['partial']).optional(),
  student: z.string().trim().min(1).max(100).optional(),
  package: z.enum(PACKAGE_SIZES).optional(),
  ...listSortShape(SUBSCRIPTION_SORT_KEYS),
});
export type SubscriptionListQuery = z.infer<typeof subscriptionListQuerySchema>;
export type SubscriptionListQueryInput = z.input<typeof subscriptionListQuerySchema>;

/** POST /subscriptions/quote: the price the create would store, for its dialog (never typed). */
export const subscriptionQuoteSchema = z.object({
  studentId: z.uuid(),
  pricing: subscriptionPricingSchema,
});
export type SubscriptionQuote = z.output<typeof subscriptionQuoteSchema>;

/** The 409 of a create that finds the same package already open and unpaid (docs/65 DATA-5). */
export const duplicateOpenPackageSchema = z.object({
  code: z.literal('duplicate_open_package'),
  id: z.uuid(),
});

/** The 409 of a create whose expectedPrice is no longer the price: the quote to show instead. */
export const priceChangedSchema = z.object({
  code: z.literal('price_changed'),
  quote: quoteResponseSchema,
});

/** The 400 of a start before the current package ends: the first day and the package in the way. */
export const renewalOverlapSchema = z.object({
  code: z.literal('renewal_overlaps_current'),
  from: z.string(),
  id: z.uuid().optional(),
  status: z.enum(['active', 'unpaid', 'paused']).optional(),
  until: z.string().optional(),
});
export type RenewalOverlap = z.infer<typeof renewalOverlapSchema>;
