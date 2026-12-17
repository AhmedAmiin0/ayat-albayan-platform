import { Injectable } from '@nestjs/common';
import { pdfAssets, PdfRenderer } from '@/modules/reporting/report-pdf';
import type { PriceListPdfModel } from './price-list-pdf.types';
import { priceListHtml } from './template';

/** The price list's model as PDF bytes, through the lesson report's renderer. */
@Injectable()
export class PriceListPdfPrinter {
  private rendering = 0;

  constructor(private readonly renderer: PdfRenderer) {}

  print(model: PriceListPdfModel): Promise<Uint8Array> {
    return this.render(priceListHtml(model, pdfAssets()));
  }

  /**
   * A staff click now and then does not need the browser resident between lists; it closes only
   * once no other list is printing on it.
   */
  private async render(html: string): Promise<Uint8Array> {
    this.rendering += 1;
    try {
      return await this.renderer.render(html);
    } finally {
      this.rendering -= 1;
      if (this.rendering === 0) await this.renderer.close();
    }
  }
}
