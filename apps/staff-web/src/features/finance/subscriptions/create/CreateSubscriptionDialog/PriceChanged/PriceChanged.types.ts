import type { QuoteResponse } from '@ab/money';

export interface PriceChangedProps {
  /** The quote at the newest price, from the 409 reply. */
  quote: QuoteResponse;
  busy: boolean;
  onConfirm: () => void;
}
