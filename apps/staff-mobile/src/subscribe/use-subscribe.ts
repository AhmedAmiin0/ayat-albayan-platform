import { routePath } from '@ab/core';
import type { QuoteResponse, SubscriptionPricing, SubscriptionView } from '@ab/money';
import { subscriptionRoutes } from '@ab/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { call } from '@ab/mobile-kit';
import { requestId } from '@/core/lib/http/request-id';
import { subscriptionKeys } from '@/core/lib/keys';

/** A POST keyed by its body; save stays off until the shown price is the current one. */
export function useSubscriptionQuote(studentId: string, pricing: SubscriptionPricing) {
  return useQuery({
    queryKey: subscriptionKeys.quote(studentId, pricing),
    queryFn: () =>
      call<QuoteResponse>({
        method: 'POST',
        path: routePath(subscriptionRoutes.quote),
        body: { studentId, pricing },
      }),
    placeholderData: keepPreviousData,
    enabled: studentId !== '',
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
}

/** Idempotent (rule 8): the same body keeps its clientRequestId; a second tap joins the save. */
export function useCreateSubscription() {
  const client = useQueryClient();
  const inflight = useRef<Promise<SubscriptionView> | null>(null);
  const request = useRef<{ body: string; id: string } | null>(null);

  function save(input: SubscribeInput): Promise<SubscriptionView> {
    const body = JSON.stringify(input);
    if (request.current?.body !== body) request.current = { body, id: requestId() };
    return call<SubscriptionView>({
      method: 'POST',
      path: routePath(subscriptionRoutes.create),
      body: {
        ...input,
        notes: null,
        clientRequestId: request.current.id,
      },
    });
  }

  return useMutation({
    mutationKey: ['subscriptions', 'create'],
    mutationFn: (input: SubscribeInput) =>
      (inflight.current ??= save(input).finally(() => {
        inflight.current = null;
      })),
    onSettled: (_data, _error, input) => {
      for (const key of [['threads'], ['leads'], ['students', input.studentId]])
        void client.invalidateQueries({ queryKey: key });
    },
  });
}
