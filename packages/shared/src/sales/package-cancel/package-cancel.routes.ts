import { defineRoute, id } from '@ab/core';
import { subscriptionCancelSchema, type SubscriptionCancel } from '@ab/money';
import { z } from 'zod';
import {
  salesPackageCancelCheckSchema,
  salesPackageCancelledSchema,
} from '../student/package-cancel';

const ACCESS = { permissions: ['subscriptions.stop'], tags: ['sales'] } as const;
/** Any-of: whoever may cancel (the admin or an assistant's own student) reads the count first. */
const CHECK_ACCESS = {
  permissions: ['subscriptions.stop', 'subscriptions.write', 'self.sales_money'],
  tags: ['sales'],
} as const;
const byId = z.object({ id: id() });

/** A request without a JSON body cancels with no reason. */
export const packageCancelBodySchema = z.preprocess(
  (value: SubscriptionCancel | null | undefined) => value ?? {},
  subscriptionCancelSchema,
);

/** The assistant cancels any student's unused package (subscriptions.stop, never .write). */
export const salesPackageCancelRoutes = {
  /** Why the POST would answer 409 (its code), or null; 404 subscription_not_found. */
  check: defineRoute({
    ...CHECK_ACCESS,
    method: 'GET',
    path: '/sales/packages/:id/cancel',
    params: byId,
    response: salesPackageCancelCheckSchema,
  }),
  /** 409 already_cancelled, has_payments, has_lessons, has_commission or course_unattributed. */
  cancel: defineRoute({
    ...ACCESS,
    method: 'POST',
    path: '/sales/packages/:id/cancel',
    params: byId,
    body: packageCancelBodySchema,
    response: salesPackageCancelledSchema,
  }),
};
