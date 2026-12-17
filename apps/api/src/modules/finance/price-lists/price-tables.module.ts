import { Module } from '@nestjs/common';
import { PriceListsRepo } from './price-lists.repo';
import { PriceTables } from './price-tables';

/**
 * The one PriceTables of this API copy (its cache), shared by pricing, subscriptions and the
 * domain-events handler that resets it; no routes, so EventsModule can import it.
 */
@Module({
  providers: [PriceListsRepo, PriceTables],
  exports: [PriceListsRepo, PriceTables],
})
export class PriceTablesModule {}
