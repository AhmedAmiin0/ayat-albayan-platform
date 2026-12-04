import { linkPrice, useLinkTarget } from '@ab/client-core';
import { minLinkAmount, type PaymentLinkCreate, type PaymentLinkView } from '@ab/shared';
import type { SubscriptionPricing } from '@ab/money';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { refreshFamily } from '@/core/lib/money/sales-family';
import { useCreateLink, useLinkQuote } from './link-api';
import { checkAmount } from './link-text';

/** What the subscribe form adds: the start day, the used lessons, the teacher (API: the kind). */
type LinkExtra = Omit<
  PaymentLinkCreate,
  'studentId' | 'pricing' | 'amount' | 'currency' | 'clientRequestId' | 'kind' | 'subscriptionId'
>;

interface LinkPayInput {
  /** Empty while online payment is not picked: nothing is fetched. */
  studentId: string;
  pricing: SubscriptionPricing;
  /** The chat: its family refetches once the link (and its unpaid package) exists. */
  phone: string;
}

type Quote = ReturnType<typeof useLinkQuote>;
type Price = ReturnType<typeof linkPrice>;

const pricedOf = (quote: Quote) =>
  quote.isSuccess && !quote.isPlaceholderData ? quote.data : undefined;

function useLinkPricing(studentId: string, pricing: SubscriptionPricing) {
  const quote = useLinkQuote(studentId, pricing);
  const priced = pricedOf(quote);
  const target = useLinkTarget(studentId, priced);
  const price = priced ? linkPrice(priced, target.pkg) : null;
  return { quote, priced, target, price, cap: priced?.max_discount_pct ?? null };
}

/** With a custom amount off, always the reference price; a typed amount counts only when on. */
const amountTextOf = (typedText: string | null, price: Price | null): string =>
  typedText ?? String(price?.reference ?? '');

const checkOf = (text: string, price: Price | null, cap: number | null) =>
  price ? checkAmount(text, { reference: price.reference, maxDiscountPct: cap }) : null;

function useLinkAmount({ price, cap }: ReturnType<typeof useLinkPricing>, key: string) {
  const [typed, setTyped] = useState<{ key: string; text: string } | null>(null);
  const [custom, setCustomOn] = useState(false);
  const [tried, setTried] = useState(false);
  const typedText = custom && typed?.key === key ? typed.text : null;
  const amountText = amountTextOf(typedText, price);
  return {
    amountText,
    custom,
    check: checkOf(amountText, price, cap),
    tried,
    setTried,
    setAmount: (text: string) => setTyped({ key, text }),
    /** On or off, the amount starts again from the reference price. */
    setCustom: (on: boolean) => {
      setCustomOn(on);
      setTyped(null);
    },
  };
}

/**
 * Online payment (docs/30): a link with a new package, or for the student's open unpaid one. A
 * custom amount must be > 0 and not below the admin's minimum for that price.
 */
export function useLinkPay({ studentId, pricing, phone }: LinkPayInput) {
  const client = useQueryClient();
  const [link, setLink] = useState<PaymentLinkView | null>(null);
  const pricedLink = useLinkPricing(studentId, pricing);
  const { quote, priced, target, price, cap } = pricedLink;
  const key = `${studentId}|${JSON.stringify(pricing)}|${target.value}`;
  const amount = useLinkAmount(pricedLink, key);
  const { check } = amount;
  const create = useCreateLink();
  const submit = (extra: LinkExtra) => {
    amount.setTried(true);
    if (!price || !check?.ok) return;
    const pays = target.pkg ? { subscriptionId: target.pkg.id } : {};
    const body = { studentId, pricing, amount: check.amount, currency: price.currency, ...pays };
    const onSuccess = (made: PaymentLinkView) => {
      setLink(made);
      refreshFamily(client, phone);
    };
    create.mutate({ ...body, ...extra }, { onSuccess });
  };
  return {
    quote,
    priced,
    target,
    price,
    minAmount: price ? minLinkAmount(price.reference, cap) : null,
    amountText: amount.amountText,
    custom: amount.custom,
    setAmount: amount.setAmount,
    setCustom: amount.setCustom,
    amountError: amount.tried && check?.ok === false ? check.error : undefined,
    create,
    error: create.error,
    reset: create.reset,
    submit,
    link,
  };
}

export type LinkPay = ReturnType<typeof useLinkPay>;
