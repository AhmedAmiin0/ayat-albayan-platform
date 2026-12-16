import type { PriceListResponse } from '@ab/money';
import type { PriceListQueryParams } from '@ab/shared';
import type {
  PdfFooterContact,
  PriceListPdfModel,
} from '@/modules/finance/pricing/list-pdf/price-list-pdf.types';

/** Everything a printed price list depends on: two PDFs with the same parts are the same file. */
export interface PdfKeyParts {
  /** The published price list version the prices come from. */
  listId: string;
  choice: PriceListQueryParams;
  /** The FX rate's date is part of a USD list's prices. */
  list: Pick<PriceListResponse, 'currency' | 'fx'>;
  contact: PdfFooterContact;
  template: string;
  /** The printed words: ar.json `pricing` with the admins' overrides, which change at runtime. */
  text: unknown;
}

export interface PdfDelivery {
  key: string;
  /** The chat file path the copy lands on. */
  to: string;
  /** The save-as name of the signed link. */
  filename: string;
  /** Built only when the cache has no PDF for the key. */
  model: () => PriceListPdfModel;
}

export interface DeliveredPdf {
  path: string;
  url: string;
}
