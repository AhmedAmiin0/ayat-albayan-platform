import { linkAmountProblem, minLinkAmount } from '@ab/shared';
import { badRequest } from '@/common/http/errors';

interface AgreedAmount {
  amount: number;
  currency: string;
}

interface QuotedPrice {
  afterDiscount: number;
  currency: string;
}

/** Any agreed amount > 0 (no sales floor): only the admin's discount cap applies. */
export function assertAgreedAmount(
  agreed: AgreedAmount,
  quote: QuotedPrice,
  maxDiscountPct: number | null,
): void {
  if (agreed.currency !== quote.currency) {
    throw badRequest('currency_mismatch', { currency: quote.currency });
  }
  const reference = quote.afterDiscount;
  const problem = linkAmountProblem({ amount: agreed.amount, reference, maxDiscountPct });
  if (!problem) return;
  const min = minLinkAmount(reference, maxDiscountPct);
  throw badRequest(problem, { min, currency: quote.currency });
}
