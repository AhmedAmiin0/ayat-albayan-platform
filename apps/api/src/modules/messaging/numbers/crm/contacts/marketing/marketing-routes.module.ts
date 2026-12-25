import { Module } from '@nestjs/common';
import { CrmContactsAccessModule } from '@/modules/messaging/numbers/crm/contacts/access';
import { CrmMarketingController } from './crm-marketing.controller';
import { CrmMarketingService } from './crm-marketing.service';
import { MarketingPeopleRepo } from './marketing-people.repo';
import { MeMarketingController } from './me-marketing.controller';
import { MeMarketingService } from './me-marketing.service';

/** GET/PUT /crm/contacts/:id/marketing and /me/marketing (MarketingStops is global). */
@Module({
  imports: [CrmContactsAccessModule],
  controllers: [CrmMarketingController, MeMarketingController],
  providers: [CrmMarketingService, MeMarketingService, MarketingPeopleRepo],
})
export class MarketingRoutesModule {}
