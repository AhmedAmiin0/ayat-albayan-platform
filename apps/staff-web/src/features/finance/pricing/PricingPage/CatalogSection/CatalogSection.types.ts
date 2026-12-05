import type { Selection } from '@/features/finance/pricing/api';

export interface CatalogSectionProps {
  /** The calculator's settled choice: its country and duration pick the prices. */
  asked: Selection;
}
