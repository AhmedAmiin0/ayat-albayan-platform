import { packageKey, requestIdFor } from '@ab/client-core';
import { routePath } from '@ab/core';
import type { QuoteResponse, SubscriptionPricing, SubscriptionView } from '@ab/money';
import { subscriptionRoutes } from '@ab/shared';
import {
  keepPreviousData,
  skipToken,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { call, pathKey } from '@ab/mobile-kit';
import { requestId } from '@/core/lib/http/request-id';
import { subscriptionKeys } from '@/core/lib/keys';
import { priceChangedQuote } from '@/subscribe/price-changed';

/**
 * A POST keyed by its body; save stays off until the shown price is the current one. Without a
 * pricing (no length chosen) nothing is asked and no earlier price stays.
 */
export function useSubscriptionQuote(studentId: string, pricing: SubscriptionPricing | null) {
  return useQuery({
    queryKey: subscriptionKeys.quote(studentId, pricing),
    queryFn:
      studentId && pricing
        ? () =>
            call<QuoteResponse>({
              method: 'POST',
              path: routePath(subscriptionRoutes.quote),
              body: { studentId, pricing },
            })
        : skipToken,
    placeholderData: pricing ? keepPreviousData : undefined,
  });
}

export interface SubscribeInput {
  studentId: string;
  pricing: SubscriptionPricing;
  /** Local YYYY-MM-DD, picked from the day chips. */
  startsOn: string;
  /** Only with a past startsOn, only above 0. */
  lessonsUsedBefore?: number;
  /** The package price; omitted means the quote's. */
  customPrice?: number;
  /** The quote's afterDiscount on screen when the user tapped save. */
  expectedPrice?: number;
}

/**
 * Idempotent (rule 8): one clientRequestId per student and pricing on the open screen, re-sent by
 * every retry and every save that changes only the rest, so the API stores one package for it; a
 * sibling or another price is a new package. A second tap joins the save in flight.
 */
export function useCreateSubscription() {
  const client = useQueryClient();
  const inflight = useRef<Promise<SubscriptionView> | null>(null);
  const [idFor] = useState(() => requestIdFor(requestId));

  function save(input: SubscribeInput): Promise<SubscriptionView> {
    return call<SubscriptionView>({
      method: 'POST',
      path: routePath(subscriptionRoutes.create),
      body: {
        ...input,
        notes: null,
        clientRequestId: idFor(packageKey(input)),
      },
    });
  }

  return useMutation({
    mutationKey: ['subscriptions', 'create'],
    mutationFn: (input: SubscribeInput) =>
      (inflight.current ??= save(input).finally(() => {
        inflight.current = null;
      })),
    onError: (error, input) => {
      const fresh = priceChangedQuote(error);
      if (fresh === null) return;
      client.setQueryData(subscriptionKeys.quote(input.studentId, input.pricing), fresh);
    },
    onSettled: (_data, _error, input) => {
      // The lists only: a refused price keeps the fresh quote set above.
      const lists = [[...pathKey('/subscriptions'), 'list'], pathKey('/receivables')];
      for (const key of [['threads'], ['leads'], ['students', input.studentId], ...lists])
        void client.invalidateQueries({ queryKey: key });
    },
  });
}
