import { Injectable } from '@nestjs/common';
import type { ObjectRef } from '@/common/storage/store/routing';
import { StorageService } from '@/common/storage/storage.service';
import { PriceListPdfPrinter } from '@/modules/finance/pricing/list-pdf/price-list-pdf.printer';
import { CACHE_BUCKET, cachePath } from './cache.paths';
import type { DeliveredPdf, PdfDelivery } from './cache.types';

const PDF = 'application/pdf';

/**
 * Each price list PDF is printed once per key and stored at price-lists/cache/{key}.pdf; every
 * send gets a server-side copy at its own chat path, which the chat's file send reads (docs/71
 * Part 4). A key changes with anything printed, so a stale PDF is never copied.
 */
@Injectable()
export class PriceListPdfCache {
  constructor(
    private readonly printer: PriceListPdfPrinter,
    private readonly storage: StorageService,
  ) {}

  async deliver(job: PdfDelivery): Promise<DeliveredPdf> {
    const cached = { bucket: CACHE_BUCKET, path: this.storage.storedPathFor(cachePath(job.key)) };
    const from = (await this.storage.exists(cached)) ? cached : await this.fill(cached, job);
    const to = { bucket: CACHE_BUCKET, path: job.to };
    const path = await this.storage.copy({ from, to });
    const signed = { ...to, path, download: job.filename };
    const { url } = await this.storage.signedDownload(signed);
    return { path, url };
  }

  private async fill(ref: ObjectRef, job: PdfDelivery): Promise<ObjectRef> {
    const body = await this.printer.print(job.model());
    const path = await this.storage.upload({ ...ref, body, contentType: PDF });
    return { ...ref, path };
  }
}
