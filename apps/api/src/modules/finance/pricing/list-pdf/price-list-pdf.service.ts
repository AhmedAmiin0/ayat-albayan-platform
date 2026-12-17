import type { PriceList } from '@ab/money';
import type { PriceListPdfResponse } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { ar } from '@/common/infra/i18n/server-text';
import { PriceTables } from '@/modules/finance/price-lists';
import { PricingService } from '@/modules/finance/pricing/pricing.service';
import { PriceListPdfCache, priceListPdfKey } from './cache';
import { priceListPdfModel } from './price-list-pdf.model';
import { PriceListPdfSettings } from './price-list-pdf.settings';
import type { PriceListPdfInput } from './price-list-pdf.types';
import { TEMPLATE_VERSION } from './template';

/**
 * Where a chat file of this actor and request lives (out/{actor}/{request}/…), so the chat's own
 * file send queues it; one fixed name, so a retried request lands on the same object.
 */
const pdfPath = (actorId: string, requestId: string): string =>
  `out/${actorId}/${requestId}/price-list.pdf`;

/** ASCII, so every WhatsApp client shows it as sent. */
const fileName = (list: PriceList): string =>
  `ayat-albayan-prices-${(list.country ?? list.currency).toLowerCase()}.pdf`;

/**
 * A country's whole price list as a branded PDF (docs/08 §3b): priced by PricingService.list from
 * the current price list version, the same list the quote sheet shows, printed once per key.
 */
@Injectable()
export class PriceListPdf {
  constructor(
    private readonly pricing: PricingService,
    private readonly tables: PriceTables,
    private readonly settings: PriceListPdfSettings,
    private readonly cache: PriceListPdfCache,
  ) {}

  async create(input: PriceListPdfInput): Promise<PriceListPdfResponse> {
    const { clientRequestId, ...choice } = input.body;
    const [row, contact] = await Promise.all([this.tables.current(), this.settings.contact()]);
    // The FX date is part of a USD list's key, so the list is priced before the cache is read.
    const list = await this.pricing.list(choice, row);
    const parts = { listId: row.id, choice, list, contact, template: TEMPLATE_VERSION };
    const key = priceListPdfKey({ ...parts, text: ar.pricing });
    const filename = fileName(list);
    const model = () => priceListPdfModel(list, { country: choice.country, contact });
    const to = pdfPath(input.actorId, clientRequestId);
    const { path, url } = await this.cache.deliver({ key, to, filename, model });
    return { path, url, filename };
  }
}
