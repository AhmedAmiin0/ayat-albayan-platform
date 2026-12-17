import { Module } from '@nestjs/common';
import { FxModule } from '@/modules/finance/fx';
import { PriceListsModule, PriceTablesModule } from '@/modules/finance/price-lists';
import { PdfRenderer } from '@/modules/reporting/report-pdf';
import {
  PriceListPdf,
  PriceListPdfCache,
  PriceListPdfCacheCleanup,
  PriceListPdfCacheJob,
  PriceListPdfPrinter,
  PriceListPdfSettings,
} from './list-pdf';
import { PricingController } from './pricing.controller';
import { PricingService } from './pricing.service';

@Module({
  // The price versions' own routes ride with the calculator's (docs/71 Part 4).
  imports: [FxModule, PriceTablesModule, PriceListsModule],
  controllers: [PricingController],
  providers: [
    PricingService,
    PdfRenderer,
    PriceListPdf,
    PriceListPdfSettings,
    PriceListPdfPrinter,
    PriceListPdfCache,
    PriceListPdfCacheCleanup,
    PriceListPdfCacheJob,
  ],
  // Subscriptions (Phase 3, R-SUB-01) price a package with the same quote as /pricing.
  exports: [PricingService],
})
export class PricingModule {}
