import { salesSubscribeCalls } from '@ab/client-core';
import type { AskedPackage } from '@ab/client-core/money-save';
import type { SubscriptionCancel, SubscriptionPricing } from '@ab/money';
import type { SalesFamilyStudent, SalesMoneySubscriptionView } from '@ab/shared';
import { keepPreviousData, skipToken, useQuery, useQueryClient } from '@tanstack/react-query';
import { call } from '@ab/mobile-kit';
import { refreshFamily, withOpenPackage } from '@/sales-subscribe/lib/family';
import { salesKeys } from '@/core/lib/keys';
import { useNewPackage } from '@/subscribe';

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
  /** That price as the form shows it: the answer is compared with it, it is not sent. */
  expectedPrice?: number;
}

interface SalesNewPackage {
  phone: string;
  studentId: string;
  /** The picked child, with the packages the family still owes for it. */
  child: Pick<SalesFamilyStudent, 'open'> | undefined;
  /** What the form would ask for as it stands; null while it cannot ask. */
  entered: AskedPackage | null;
  onSaved?: (sub: SalesMoneySubscriptionView) => void;
}

/** POST /sales/subscriptions: the new package is in the family's list before that is read again. */
export function useSalesCreateSubscription(form: SalesNewPackage) {
  const { phone, studentId, child, entered, onSaved } = form;
  const client = useQueryClient();
  return useNewPackage<SalesSubscribeInput, SalesMoneySubscriptionView>({
    form: 'sales-package',
    studentId,
    known: child?.open,
    entered,
    save: ({ expectedPrice: _shown, ...input }, clientRequestId) =>
      subscribe.create({ ...input, clientRequestId }),
    effects: {
      onSuccess: (sub) => {
        if (sub.status === 'cancelled') return;
        client.setQueryData(salesKeys.family(phone), (f: Parameters<typeof withOpenPackage>[0]) =>
          withOpenPackage(f, sub),
        );
      },
      onSettled: () => refreshFamily(client, phone),
    },
    onAnswer: onSaved,
  });
}

/** Cancels her own student's unused package made by mistake. */
export const cancelSalesPackage = (subscriptionId: string) => (body: SubscriptionCancel) =>
  subscribe.cancel({ subscriptionId, body });
