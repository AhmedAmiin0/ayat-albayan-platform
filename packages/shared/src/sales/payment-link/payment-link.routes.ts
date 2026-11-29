import { defineRoute, id } from '@ab/core';
import { z } from 'zod';
import {
  paymentLinkCreateSchema,
  paymentLinkForPackageSchema,
  paymentLinkListSchema,
  paymentLinkQuoteSchema,
} from './schemas';
import {
  paymentLinkQuoteViewSchema,
  paymentLinkViewSchema,
  publicPaymentLinkSchema,
} from './view.schemas';

const access = { permissions: ['self.sales_money'], tags: ['sales'] } as const;

/** Stripe payment links (docs/30), written once for the api and its clients. */
export const paymentLinkRoutes = {
  quote: defineRoute({
    method: 'POST',
    path: '/sales/payment-links/quote',
    body: paymentLinkQuoteSchema,
    response: paymentLinkQuoteViewSchema,
    ...access,
  }),
  create: defineRoute({
    method: 'POST',
    path: '/sales/payment-links',
    body: paymentLinkCreateSchema,
    response: paymentLinkViewSchema,
    ...access,
  }),
  /** 404 subscription_not_found; 409 not_unpaid, already_paid, subscription_cancelled or open_link_exists. */
  forPackage: defineRoute({
    method: 'POST',
    path: '/sales/payment-links/for-package',
    body: paymentLinkForPackageSchema,
    response: paymentLinkViewSchema,
    ...access,
  }),
  list: defineRoute({
    method: 'GET',
    path: '/sales/payment-links',
    query: paymentLinkListSchema,
    response: z.array(paymentLinkViewSchema),
    ...access,
  }),
  cancel: defineRoute({
    method: 'POST',
    path: '/sales/payment-links/:id/cancel',
    params: z.object({ id: id() }),
    response: paymentLinkViewSchema,
    ...access,
  }),
};

/** The public pay link (docs/30): the api serves it, the pay page reads it as JSON. */
export const payPageRoutes = {
  /** The link as JSON for an `Accept: application/json` caller, else the pay page's HTML. */
  page: defineRoute({
    method: 'GET',
    path: '/pay/:token',
    params: z.object({ token: z.string() }),
    response: z.union([publicPaymentLinkSchema, z.string()]),
    tags: ['stripe'],
    isPublic: true,
  }),
};
