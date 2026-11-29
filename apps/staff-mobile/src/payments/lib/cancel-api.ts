import { salesPackageCancelCalls } from '@ab/client-core';
import { apiFetch, apiSend } from '@ab/mobile-kit';

const packageCancel = salesPackageCancelCalls({ apiFetch, apiSend });

/** GET /sales/packages/:id/cancel: why a cancel is refused, and the booked lessons it takes. */
export const packageCancelCheck = (subscriptionId: string) => packageCancel.check(subscriptionId);

/** POST /subscriptions/:id/cancel (admin): the package and `cancelled_lessons`. */
export const adminCancelPackage =
  (subscriptionId: string) => (body: { reason?: string; lessons?: number }) =>
  apiSend('POST', `/subscriptions/${subscriptionId}/cancel`, body);
