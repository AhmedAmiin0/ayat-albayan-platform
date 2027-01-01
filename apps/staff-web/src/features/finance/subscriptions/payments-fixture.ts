import type { PaymentRecorded, PaymentView } from '@ab/money';
import type { QueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { meQuery } from '@ab/web-kit';
import { createQueryClient } from '@/lib/query';
import { signedIn } from '@/test/signed-in';
import { PAYMENT } from './money-fixture';

const sent = z.looseObject({
  clientRequestId: z.uuid(),
  subscriptionId: z.string(),
  amount: z.number(),
  currency: z.string(),
});

/** POST /payments as the API answers it: a known clientRequestId gets the first payment again. */
export function paymentsServer() {
  const byId = new Map<string, PaymentView>();
  return {
    /** The answer says whether an earlier send of the id booked it. */
    book: (body: unknown): PaymentRecorded => {
      const { clientRequestId, subscriptionId, amount, currency } = sent.parse(body);
      const first = { ...PAYMENT, subscription_id: subscriptionId, amount, currency };
      const booked = byId.get(clientRequestId) ?? first;
      const replayed = byId.has(clientRequestId);
      byId.set(clientRequestId, booked);
      return { ...booked, replayed };
    },
    booked: () => [...byId.values()].map((p) => `${p.subscription_id}: ${p.amount}`),
  };
}

/** The app's own client, its retries and network mode included, with a signed-in admin. */
export function appClient(...permissions: Parameters<typeof signedIn>): QueryClient {
  const client = createQueryClient();
  const me = signedIn(...permissions).getQueryData(meQuery.queryKey) ?? null;
  client.setQueryData(meQuery.queryKey, me);
  return client;
}
