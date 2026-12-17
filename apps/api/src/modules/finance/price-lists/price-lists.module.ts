import { Module } from '@nestjs/common';
import { RateLimitRepo } from '@/common/http/rate-limit.repo';
import { SalesModule } from '@/modules/sales/sales';
import { PriceListsController } from './price-lists.controller';
import { PricePlans } from './price-plans';
import { PriceTablesModule } from './price-tables.module';
import { PublicPricingController } from './public-pricing.controller';
import { PublicPricingLimit } from './public-pricing.limit';

/** Versioned price lists (docs/71 Part 4, R-SUB-01): the admin routes and the website's read. */
@Module({
  imports: [PriceTablesModule, SalesModule],
  controllers: [PriceListsController, PublicPricingController],
  providers: [PricePlans, PublicPricingLimit, RateLimitRepo],
})
export class PriceListsModule {}
