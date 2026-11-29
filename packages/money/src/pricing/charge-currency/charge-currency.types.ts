import type { CurrencyIso } from '../currency';
import type { QuoteResponse } from '../quote/quote.schemas';

/** What a card link's package keeps of the quote it was converted from (price_source). */
export interface ConvertedFrom {
  currency: CurrencyIso;
  quote: QuoteResponse;
  usd_per_unit: number;
  sar_per_usd: number;
}

/** A quote in the currency the card is charged in; converted_from is set when it was converted. */
export type ChargeQuote = QuoteResponse & { converted_from?: ConvertedFrom };
