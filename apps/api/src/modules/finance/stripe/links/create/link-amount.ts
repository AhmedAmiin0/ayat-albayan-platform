import { isLinkCurrency, linkAmountProblem, minLinkAmount } from '@ab/shared';
import { badRequest } from '@/common/http/errors';
import { loadEnv } from '@/config/env/env';
import type { ReferencePrice as LinkPrice } from '@ab/money';

interface Asked {
  amount: number;
  currency: string;
}

function amountProblem(asked: Asked, price: LinkPrice, maxDiscountPct: number | null) {
  const { reference, currency } = price;
  const checks = [
    ['currency_not_supported', !isLinkCurrency(currency)],
    ['currency_mismatch', asked.currency !== currency],
    ['discount_too_large', linkAmountProblem({ amount: asked.amount, reference, maxDiscountPct })],
  ] as const;
  return checks.find(([, bad]) => bad)?.[0] ?? null;
}

/**
 * 400 when a link cannot carry this amount: the package currency is not a link currency, the
 * amount is in another one, or it is below the admin's cap (any amount > 0 without a cap).
 */
export function assertLinkAmount(asked: Asked, price: LinkPrice): void {
  const maxDiscountPct = loadEnv().STRIPE_MAX_DISCOUNT_PCT ?? null;
  const problem = amountProblem(asked, price, maxDiscountPct);
  const min = minLinkAmount(price.reference, maxDiscountPct);
  if (problem) throw badRequest(problem, { min, currency: price.currency });
}
