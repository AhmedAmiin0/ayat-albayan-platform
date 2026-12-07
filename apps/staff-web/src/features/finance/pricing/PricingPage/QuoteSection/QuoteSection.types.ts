import type { UseQueryResult } from '@tanstack/react-query';
import type { QuoteResponse } from '@/features/finance/pricing/api';

export interface QuoteSectionProps {
  quote: UseQueryResult<QuoteResponse>;
  /** The shown quote is for an older choice than the one on screen. */
  stale: boolean;
}
