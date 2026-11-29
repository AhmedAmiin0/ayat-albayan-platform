import { linkAmountProblem } from '@ab/shared';
import { useState } from 'react';
import { t } from '@ab/web-kit';
import type { LinkAmountOpts } from './use-link-pay.types';

type Price = LinkAmountOpts['price'];

const positive = (text: string, amount: number) =>
  text.trim() !== '' && Number.isFinite(amount) && amount > 0;

/** The amount's problem, as text: > 0, and not below the admin's cap (linkAmountProblem). */
function amountProblem(text: string, price: Price, maxDiscountPct: number | null) {
  const amount = Number(text);
  if (!price) return null;
  if (!positive(text, amount)) return t.paymentLinks.web.amountPositive;
  const problem = linkAmountProblem({ amount, reference: price.reference, maxDiscountPct });
  return problem ? t.paymentLinks.error[problem] : null;
}

const typedFor = (typed: { key: string; text: string } | null, key: string) =>
  typed?.key === key ? typed.text : null;

/** The agreed amount: the reference price unless a custom one is on and typed for this `key`. */
export function useLinkAmount({ key, price, maxDiscountPct }: LinkAmountOpts) {
  const [typed, setTyped] = useState<{ key: string; text: string } | null>(null);
  const [custom, setCustomOn] = useState(false);
  const [tried, setTried] = useState(false);
  const text = (custom ? typedFor(typed, key) : null) ?? String(price?.reference ?? '');
  const problem = amountProblem(text, price, maxDiscountPct);
  return {
    text,
    custom,
    problem,
    error: tried ? problem : null,
    set: (value: string) => setTyped({ key, text: value }),
    tried: () => setTried(true),
    /** Toggling either way restarts the amount from the reference price. */
    toggle: {
      on: custom,
      onChange: (on: boolean) => {
        setCustomOn(on);
        setTyped(null);
      },
    },
  };
}
