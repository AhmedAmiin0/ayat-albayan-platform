import { minLinkAmount, type PaymentLinkQuoteView } from '@ab/shared';
import type { Mock } from 'vitest';
import { linkView } from '@/features/sales/sales/money/links/link.fixture';
import { SALES_QUOTE } from '@/features/sales/sales-money/sales-money-fixture';

// Test fixtures, not app code: quotes and the link, answered by path.

export const LINK_QUOTE: PaymentLinkQuoteView = {
  quote: SALES_QUOTE,
  max_discount_pct: 10,
  min_amount: minLinkAmount(SALES_QUOTE.afterDiscount, 10),
  converted_from: null,
  open_packages: [],
};
export const CREATED = linkView({ amount: 270, reference_price: SALES_QUOTE.afterDiscount });

export function answer(apiSend: Mock, quote: PaymentLinkQuoteView = LINK_QUOTE) {
  const replies = new Map<string, unknown>([
    ['/sales/payment-links/quote', quote],
    ['/sales/subscriptions/quote', SALES_QUOTE],
  ]);
  apiSend.mockImplementation(async (_method: string, path: string) => replies.get(path) ?? CREATED);
}
