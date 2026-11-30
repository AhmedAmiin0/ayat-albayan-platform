import { routePath } from '@ab/core';
import { salesPackageCancelCalls } from '@ab/client-core';
import { subscriptionRoutes } from '@ab/shared';
import { call } from '@ab/mobile-kit';

const packageCancel = salesPackageCancelCalls(call);

/** GET /sales/packages/:id/cancel: why a cancel is refused, and the booked lessons it takes. */
export const packageCancelCheck = (subscriptionId: string) => packageCancel.check(subscriptionId);

/** POST /subscriptions/:id/cancel (admin): the package and `cancelled_lessons`. */
export const adminCancelPackage =
  (subscriptionId: string) => (body: { reason?: string; lessons?: number }) =>
    call({
      method: 'POST',
      path: routePath(subscriptionRoutes.cancel, { id: subscriptionId }),
      body,
    });
