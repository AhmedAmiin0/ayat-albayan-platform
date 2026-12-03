import type { QuoteResponse } from '@/finance/pricing/use-quote';

export interface PriceBlockProps {
  quote: QuoteResponse;
  money: (n: number) => string;
}
