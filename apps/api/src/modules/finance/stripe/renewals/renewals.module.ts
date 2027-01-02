import { Module } from '@nestjs/common';
import { PaymentLinksModule } from '@/modules/finance/stripe/links';
import { SubscriptionsModule } from '@/modules/finance/subscriptions';
import { PackageRenewalsJob } from './package-renewals.job';
import { RenewalBuild, RenewalPackage, RenewalPayDeps } from './pay';
import { RenewalPreviewService } from './preview/renewal-preview.service';
import { RenewalsController } from './renewals.controller';
import {
  RenewalLinks,
  RenewalMessagesRepo,
  RenewalNotices,
  RenewalQuotes,
  RenewalSender,
  RenewalTemplates,
  RenewalTexts,
} from './send';
import { RenewalFactsService, RenewalsRepo } from './store';

/** The message a finished package causes, its payment link, and the list an admin reads first. */
@Module({
  imports: [PaymentLinksModule, SubscriptionsModule],
  controllers: [RenewalsController],
  providers: [
    ...[PackageRenewalsJob, RenewalsRepo, RenewalFactsService],
    ...[RenewalQuotes, RenewalSender, RenewalNotices, RenewalTemplates, RenewalTexts],
    ...[RenewalLinks, RenewalMessagesRepo],
    ...[RenewalPackage, RenewalBuild, RenewalPayDeps, RenewalPreviewService],
  ],
  exports: [RenewalPackage],
})
export class RenewalsModule {}
