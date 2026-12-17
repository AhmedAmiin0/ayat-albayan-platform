import type { Tables } from '@ab/db';
import type { PriceTable } from '@ab/money';
import type { PriceListVersion } from '@ab/shared';

/** A published version as the API prices from it: `data` already read by priceTableSchema. */
export type PriceListRow = PriceListVersion;

export interface PublishPriceListInput {
  data: PriceTable;
  note?: string | null;
  actorId: string;
  requestId: string;
  /** The version the draft was copied from; a newer one answers 409 price_list_stale. */
  basedOn: string;
}

/** What a student's plan reads: the student exists, and the version it is pinned to, if any. */
export interface StudentPin {
  id: string;
  price_list_id: string | null;
}

/** A stored version as read: `data` still unchecked JSON. */
export type PriceListRecord = Pick<
  Tables<'price_lists'>,
  'id' | 'version' | 'data' | 'published_at' | 'created_by' | 'note'
>;
