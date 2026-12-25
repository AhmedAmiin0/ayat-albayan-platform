import { packageKey, requestIdFor, salesSubscribeCalls } from '@ab/client-core';
import type { SubscriptionCancel, SubscriptionPricing } from '@ab/money';
import {
  keepPreviousData,
  skipToken,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useState } from 'react';
import { call } from '@ab/mobile-kit';
import { requestId } from '@/core/lib/http/request-id';
import { refreshFamily, withOpenPackage } from '@/sales-subscribe/lib/family';
import { salesKeys } from '@/core/lib/keys';

const subscribe = salesSubscribeCalls(call);

/**
 * POST /sales/subscriptions/quote: the price she tells the family (no fx details). Keyed by its
 * body; without a pricing (no length chosen) nothing is asked and no earlier price stays.
 */
export function useSalesQuote(
  studentId: string,
  pricing: SubscriptionPricing | null,
  bind: { phone?: string } = {},
) {
  return useQuery({
    queryKey: salesKeys.quote(studentId, pricing, bind),
    queryFn:
      studentId && pricing ? () => subscribe.quote({ studentId, pricing, ...bind }) : skipToken,
    placeholderData: pricing ? keepPreviousData : undefined,
  });
}

interface SalesSubscribeInput {
  studentId: string;
  pricing: SubscriptionPricing;
  /** Local YYYY-MM-DD, only with subscriptions.set_start_date (else the API's default day). */
  startsOn?: string;
  /** Sent only when on. */
  alreadyStarted?: true;
  /** Only with alreadyStarted and only above 0. */
  lessonsUsedBefore?: number;
  /** Omitted means no teacher yet. */
  teacherId?: string;
  /** The chat's phone for a child not hers (chatBinding, sales.renew_any). */
  phone?: string;
  /** Omitted means the quote's price. */
  customPrice?: number;
}

/**
 * Rule 8: one clientRequestId per student and pricing on this screen, so a retry replays the
 * package already made and a sibling's save after a lost answer is never the first child's.
 */
export function useSalesCreateSubscription(phone: string) {
  const client = useQueryClient();
  const [idFor] = useState(() => requestIdFor(requestId));
  return useMutation({
    mutationKey: ['sales', 'subscriptions', 'create'],
    mutationFn: (input: SalesSubscribeInput) =>
      subscribe.create({ ...input, clientRequestId: idFor(packageKey(input)) }),
    onSuccess: (sub) => {
      client.setQueryData(salesKeys.family(phone), (f: Parameters<typeof withOpenPackage>[0]) =>
        withOpenPackage(f, sub),
      );
    },
    onSettled: () => refreshFamily(client, phone),
  });
}

/** Cancels her own student's unused package made by mistake. */
export const cancelSalesPackage = (subscriptionId: string) => (body: SubscriptionCancel) =>
  subscribe.cancel({ subscriptionId, body });
