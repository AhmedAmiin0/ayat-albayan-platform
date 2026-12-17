import type { PriceTable } from '@ab/money';

export interface PublishDraft {
  data: PriceTable;
  /** As typed; blank sends no note. */
  note: string;
  /** The version the form copied; a newer one published meanwhile refuses the publish. */
  basedOn: string;
}
