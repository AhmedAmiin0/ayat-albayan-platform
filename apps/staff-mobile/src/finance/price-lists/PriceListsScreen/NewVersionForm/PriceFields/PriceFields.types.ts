import type { PriceDraft } from '@/finance/price-lists/price-draft';
import type { PriceTable } from '@ab/money';

export interface PriceFieldsProps {
  /** The table the fields are laid out from (the copied version). */
  table: PriceTable;
  draft: PriceDraft;
  /** Keys whose text is not a price. */
  invalid: ReadonlySet<string>;
  onChange: (key: string, text: string) => void;
}
