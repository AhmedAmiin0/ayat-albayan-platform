import { DURATIONS, PACKAGE_SIZES } from '@ab/catalog';
import { quoteSchema } from '@ab/money';
import { z } from 'zod';
import { PAYMENT_LINK_STATUSES, paymentLinkKindSchema, paymentLinkStatusSchema } from './schemas';

/** What the family was quoted, in the package's own currency, when the card charges SAR. */
export const linkOriginalSchema = z.object({ amount: z.number().positive(), currency: z.string() });
export type LinkOriginal = z.infer<typeof linkOriginalSchema>;

/** One payment link as its assistant (or an admin) sees it; the token appears only in `url`. */
export const paymentLinkViewSchema = z.object({
  id: z.string(),
  /** https://<api>/pay/<token>: what she sends in the chat. */
  url: z.string(),
  kind: paymentLinkKindSchema,
  status: paymentLinkStatusSchema,
  amount: z.number(),
  currency: z.string(),
  /** The calculator price of the package when the link was made. */
  reference_price: z.number(),
  student: z.object({ id: z.string(), code: z.string(), name: z.string() }),
  subscription_id: z.string().nullable(),
  /** null = a custom lesson count. */
  package: z.enum(PACKAGE_SIZES).nullable(),
  lessons: z.number(),
  duration: z.literal(DURATIONS),
  expires_at: z.string(),
  paid_at: z.string().nullable(),
  created_at: z.string(),
  /** Optional: an older API sends none. null = charged in the currency it was quoted in. */
  original: linkOriginalSchema.nullish(),
});
export type PaymentLinkView = z.infer<typeof paymentLinkViewSchema>;

/** A student's package a link can pay as it is: unpaid, nothing paid, no open link on it. */
export const openUnpaidPackageSchema = z.object({
  id: z.string(),
  package: z.enum(PACKAGE_SIZES).nullable(),
  duration: z.literal(DURATIONS),
  lessons_total: z.number(),
  starts_on: z.string(),
  price: z.number(),
  currency: z.string(),
});
export type OpenUnpaidPackage = z.infer<typeof openUnpaidPackageSchema>;

/**
 * POST /sales/payment-links/quote: the price she tells the family and the admin's cap. Never the fx
 * internals or the quote source (docs/16).
 */
export const paymentLinkQuoteViewSchema = z.object({
  quote: quoteSchema.pick({
    package: true,
    lessons: true,
    duration: true,
    currency: true,
    discount: true,
    afterDiscount: true,
    perLesson: true,
  }),
  /** settings max_discount_pct; null = no cap. */
  max_discount_pct: z.number().nullable(),
  /** The lowest amount allowed; null = anything above 0. */
  min_amount: z.number().nullable(),
  /** The currency this quote was converted to SAR from (a card cannot charge it); else null. */
  converted_from: z.string().nullable(),
  /** The calculator price in the original currency when converted; optional for an older API. */
  original: linkOriginalSchema.nullish(),
  /**
   * The student's open unpaid packages, newest first: a link may pay one instead of a new one.
   * An older API sends none, so a newer client reads that as no package.
   */
  open_packages: z.array(openUnpaidPackageSchema).default([]),
});
export type PaymentLinkQuoteView = z.infer<typeof paymentLinkQuoteViewSchema>;

/** A link's status on its public page: `processing` is an async payment still pending. */
export const publicLinkStatusSchema = z.enum([...PAYMENT_LINK_STATUSES, 'processing']);
export type PublicLinkStatus = z.infer<typeof publicLinkStatusSchema>;

/** GET /pay/:token (public): no personal data beyond the first name. */
export const publicPaymentLinkSchema = z.object({
  status: publicLinkStatusSchema,
  first_name: z.string(),
  amount: z.number(),
  currency: z.string(),
  package: z.enum(PACKAGE_SIZES).nullable(),
  lessons: z.number(),
  /** The server's Stripe key is a sandbox one: the page says it is a test (live: no notice). */
  sandbox: z.boolean(),
  /** Optional: an older API sends none. null = charged in the currency it was quoted in. */
  original: linkOriginalSchema.nullish(),
});
export type PublicPaymentLink = z.infer<typeof publicPaymentLinkSchema>;
