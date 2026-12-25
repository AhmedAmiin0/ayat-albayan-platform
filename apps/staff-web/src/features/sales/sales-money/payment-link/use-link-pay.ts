import { linkPrice, useLinkTarget } from '@ab/client-core';
import { parseAmount } from '@ab/money';
import { minLinkAmount } from '@ab/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { createPaymentLink } from '@/features/sales/payment-links';
import { paymentLinkKeys } from '@/features/sales/keys';
import { useLinkAmount } from './use-link-amount';
import type { LinkExtra, LinkPayOpts } from './use-link-pay.types';
import { useLinkQuote } from './use-link-quote';

/**
 * One clientRequestId per form; the API makes the unpaid package with the link, or the link
 * pays the student's open unpaid package as it is (docs/30).
 */
export function useLinkPay({ studentId, pricing, onCreated }: LinkPayOpts) {
  const queryClient = useQueryClient();
  const [requestId] = useState(() => crypto.randomUUID());
  const { quote, priced } = useLinkQuote(studentId, pricing);
  const create = useMutation({
    mutationFn: createPaymentLink,
    onSuccess: async (link) => {
      await queryClient.invalidateQueries({ queryKey: paymentLinkKeys.all });
      await onCreated(link);
    },
  });
  const q = quote.data;
  const target = useLinkTarget(studentId, q);
  const price = q ? linkPrice(q, target.pkg) : null;
  const key = `${studentId}|${JSON.stringify(pricing)}|${target.value}`;
  const cap = q?.max_discount_pct ?? null;
  const amount = useLinkAmount({ key, price, maxDiscountPct: cap });
  const minAmount = price ? minLinkAmount(price.reference, cap) : null;
  const sendable = create.isPending ? null : priced;
  return {
    quote,
    target,
    price,
    original: q?.original,
    minAmount,
    amount: amount.text,
    amountError: amount.error,
    ready: sendable !== null,
    create,
    custom: amount.custom,
    setAmount: amount.set,
    toggle: amount.toggle,
    submit: (extra: LinkExtra) => {
      amount.tried();
      const agreed = parseAmount(amount.text);
      if (!sendable || !price || amount.problem || agreed === null) return;
      const pays = target.pkg ? { subscriptionId: target.pkg.id } : {};
      const body = { ...sendable, amount: agreed, ...pays };
      create.mutate({ ...body, currency: price.currency, clientRequestId: requestId, ...extra });
    },
  };
}

export type LinkPay = ReturnType<typeof useLinkPay>;
