import { z } from 'zod';
import { clientRequestId, localDate } from '@ab/core';
import type { PaymentMethod } from '@ab/catalog';
import {
  CURRENCY_ISOS,
  currencyIso,
  LESSONS_USED_BEFORE_MAX,
  moneyAmount,
  subscriptionPricingSchema,
  type PaymentCreate,
} from '@ab/money';

// Stripe payment link (docs/30-stripe-test.md, FEATURE_STRIPE); strict, unknown fields are 400.

export const PAYMENT_LINK_KINDS = ['new', 'renewal'] as const;
export const paymentLinkKindSchema = z.enum(PAYMENT_LINK_KINDS);
export type PaymentLinkKind = z.infer<typeof paymentLinkKindSchema>;
export const PAYMENT_LINK_STATUSES = ['open', 'paid', 'expired', 'cancelled'] as const;
export const paymentLinkStatusSchema = z.enum(PAYMENT_LINK_STATUSES);
export type PaymentLinkStatus = z.infer<typeof paymentLinkStatusSchema>;
/**
 * The package currencies a link may carry: every catalog currency (KWD / OMR in Stripe's
 * thousandths, toStripeAmount). The API refuses any other before a package is made (400
 * currency_not_supported). Migration 20261115000100 holds the same list in
 * payment_links_currency_check; a new catalog currency needs a migration first (its test pins it).
 */
export const PAYMENT_LINK_CURRENCIES = CURRENCY_ISOS;
type PaymentLinkCurrency = (typeof PAYMENT_LINK_CURRENCIES)[number];
const linkCurrencySchema = z.enum(PAYMENT_LINK_CURRENCIES);

/** Whether a payment link can be made in this package currency. */
export const isLinkCurrency = (currency: string): currency is PaymentLinkCurrency =>
  linkCurrencySchema.safeParse(currency).success;

/** POST /sales/payment-links/quote: the calculator price shown as the reference (any student). */
export const paymentLinkQuoteSchema = z.strictObject({
  studentId: z.uuid(),
  pricing: subscriptionPricingSchema,
});

/** The agreed amount is free, > 0, at most settings max_discount_pct below the calculator price. */
export const paymentLinkCreateSchema = z.strictObject({
  studentId: z.uuid(),
  /** Optional: the API stores 'renewal' once the student has a priced package, else 'new'. */
  kind: paymentLinkKindSchema.optional(),
  pricing: subscriptionPricingSchema,
  startsOn: localDate.optional(),
  alreadyStarted: z.boolean().optional(),
  /** Only with alreadyStarted (salesStartsOn); every lesson but one at most. */
  lessonsUsedBefore: z.int().min(0).max(LESSONS_USED_BEFORE_MAX).optional(),
  /** students.teacher_id once the link is made, as POST /sales/subscriptions. */
  teacherId: z.uuid().optional(),
  amount: moneyAmount,
  currency: currencyIso,
  clientRequestId,
});

/**
 * POST /sales/payment-links/for-package: a card link for a package that already exists, unpaid and
 * with no open link. It takes the package's own price, currency, lessons and duration, so it sends
 * no pricing, amount or currency.
 */
export const paymentLinkForPackageSchema = z.strictObject({
  subscriptionId: z.uuid(),
  clientRequestId,
});

/** GET /sales/payment-links?status=: her links, newest first. */
export const paymentLinkListSchema = z.object({ status: paymentLinkStatusSchema.optional() });

export type PaymentLinkQuote = z.output<typeof paymentLinkQuoteSchema>;
export type PaymentLinkCreate = z.output<typeof paymentLinkCreateSchema>;
export type PaymentLinkForPackage = z.output<typeof paymentLinkForPackageSchema>;

/** What PaymentsService records: a form's payment, or one only the platform writes (method 'card'). */
export type PaymentWrite = Omit<PaymentCreate, 'method'> & { method: PaymentMethod };
