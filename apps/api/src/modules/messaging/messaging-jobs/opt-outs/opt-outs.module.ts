import { Global, Module } from '@nestjs/common';
import { DbMarketingAllowed } from './marketing-allowed.db.adapter';
import { MARKETING_ALLOWED, MARKETING_STOPS } from '@/common/rules/marketing';
import { OptOutsRepo } from './opt-outs.repo';
import { OptOutsService } from './opt-outs.service';

/**
 * The marketing stop list: MarketingAllowed and MarketingStops (common/marketing), global so the
 * sender, the webhook and the CRM routes inject the tokens without importing this module.
 */
@Global()
@Module({
  providers: [
    OptOutsRepo,
    OptOutsService,
    DbMarketingAllowed,
    { provide: MARKETING_ALLOWED, useExisting: DbMarketingAllowed },
    { provide: MARKETING_STOPS, useExisting: OptOutsService },
  ],
  exports: [MARKETING_ALLOWED, MARKETING_STOPS],
})
export class OptOutsModule {}
