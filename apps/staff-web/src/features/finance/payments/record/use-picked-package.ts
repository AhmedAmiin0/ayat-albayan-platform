import type { PaymentKind } from '@ab/catalog';
import { useState } from 'react';
import type { SubscriptionView } from '@/features/finance/subscriptions';
import { requestIdOf } from './request-ids';

/**
 * The package on the form, with the id its payment goes out with: held from the moment it is
 * picked, so that a save of it answered meanwhile is told to this form and not booked again.
 */
export function usePickedPackage(first: SubscriptionView | null, kind: PaymentKind) {
  const withId = (picked: SubscriptionView | null) => ({
    picked,
    requestId: picked ? requestIdOf(picked.id, `${kind} ${picked.paid}`) : '',
  });
  const [held, setHeld] = useState(() => withId(first));
  return { ...held, setPicked: (sub: SubscriptionView | null) => setHeld(withId(sub)) };
}
