import type { PriceTable } from '@ab/money';

export interface PublishDraft {
  data: PriceTable;
  /** As typed; blank sends no note. */
  note: string;
}
