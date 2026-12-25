import { routePath } from '@ab/core';
import type { QuoteResponse, SubscriptionPricing, SubscriptionView } from '@ab/money';
import { subscriptionRoutes } from '@ab/shared';
import { keepPreviousData, skipToken, useQuery, useQueryClient } from '@tanstack/react-query';
import { call, pathKey } from '@ab/mobile-kit';
import { subscriptionKeys } from '@/core/lib/keys';
import { usePackageSave } from '@/subscribe/package-save';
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

/** The student and the pricing on the form. */
export type NewPackage = Pick<SubscribeInput, 'studentId'> & {
  pricing: SubscriptionPricing | null;
};

/** POST /subscriptions; the student's packages are not on this screen. */
export function useCreateSubscription(form: NewPackage) {
  const client = useQueryClient();
  return usePackageSave<SubscribeInput, SubscriptionView>({
    ...form,
    form: 'package',
    save: (input, clientRequestId) =>
      call<SubscriptionView>({
        method: 'POST',
        path: routePath(subscriptionRoutes.create),
        body: { ...input, notes: null, clientRequestId },
      }),
    effects: {
      onError: (error, { input }) => {
        const fresh = priceChangedQuote(error);
        if (fresh === null) return;
        client.setQueryData(subscriptionKeys.quote(input.studentId, input.pricing), fresh);
      },
      onSettled: (_data, _error, { input }) => {
        // The lists only: a refused price keeps the fresh quote set above.
        const lists = [[...pathKey('/subscriptions'), 'list'], pathKey('/receivables')];
        for (const key of [['threads'], ['leads'], ['students', input.studentId], ...lists])
          void client.invalidateQueries({ queryKey: key });
      },
    },
  });
}
