import { PRICE_TABLE_V1, priceList, type PriceListResponse } from '@ab/money';
import type { PriceListQueryParams } from '@ab/shared';
import { vi } from 'vitest';
import type { StorageService } from '@/common/storage/storage.service';
import type { PriceListRow, PriceTables } from '@/modules/finance/price-lists';
import { aPriceListRow } from '@/modules/finance/price-lists/testing';
import type { PricingService } from '@/modules/finance/pricing/pricing.service';
import { PriceListPdfCache } from '@/modules/finance/pricing/list-pdf/cache/price-list-pdf.cache';
import { PriceListPdf } from '@/modules/finance/pricing/list-pdf/price-list-pdf.service';
import type { PriceListPdfSettings } from '@/modules/finance/pricing/list-pdf/price-list-pdf.settings';
import { PriceListPdfPrinter } from '@/modules/finance/pricing/list-pdf/price-list-pdf.printer';
import type { PdfRenderer } from '@/modules/reporting/report-pdf';

interface Ref {
  path: string;
}

/** The renderer and an in-memory wa-media bucket, for tests without Chromium or a bucket. */
export function pdfFakes() {
  const bytes = new TextEncoder().encode('%PDF-1.7 fake');
  const objects = new Map<string, Uint8Array>();
  const found = (path: string): Uint8Array => {
    const body = objects.get(path);
    if (!body) throw new Error(`storage copy failed: ${path} missing`);
    return body;
  };
  return {
    bytes,
    objects,
    renderer: {
      render: vi.fn(async (_html: string) => bytes),
      close: vi.fn(async () => undefined),
    },
    storage: {
      storedPathFor: vi.fn((path: string) => path),
      exists: vi.fn(async (ref: Ref) => objects.has(ref.path)),
      upload: vi.fn(async (ref: Ref & { body: Uint8Array }) => {
        objects.set(ref.path, ref.body);
        return ref.path;
      }),
      copy: vi.fn(async (input: { from: Ref; to: Ref }) => {
        objects.set(input.to.path, found(input.from.path));
        return input.to.path;
      }),
      signedDownload: vi.fn(async () => ({ url: 'https://files.test/p', expires_at: 'x' })),
    },
  };
}

export const REQUEST = '7f0c2b9e-6f4a-4c1d-9a51-2f3c8e1d4b60';
export const CONTACT = { whatsapp: '+000 00 000 0000', site: 'example.test' };

/** PriceListPdf over the fakes: pricing prices from the row it is given, as the real one does. */
export function pdfHarness() {
  const f = pdfFakes();
  const list = vi.fn((q: PriceListQueryParams, row?: PriceListRow): Promise<PriceListResponse> =>
    Promise.resolve({ ...priceList({ ...q, table: row?.data ?? PRICE_TABLE_V1 }), fx: null }),
  );
  const current = vi.fn((): Promise<PriceListRow> => Promise.resolve(aPriceListRow().build()));
  const contact = vi.fn(() => Promise.resolve(CONTACT));
  const printer = new PriceListPdfPrinter(f.renderer as unknown as PdfRenderer);
  const cache = new PriceListPdfCache(printer, f.storage as unknown as StorageService);
  const pdf = new PriceListPdf(
    { list } as unknown as PricingService,
    { current } as unknown as PriceTables,
    { contact } as unknown as PriceListPdfSettings,
    cache,
  );
  return { ...f, pdf, list, current, contact, render: f.renderer.render };
}

export const pdfBody = (discount: number) => ({
  country: 'QA',
  students: 1,
  discount,
  rounding: 'down' as const,
  clientRequestId: REQUEST,
});
