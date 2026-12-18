import { Module } from '@nestjs/common';
import { SubscriptionsSharedModule } from '@/modules/finance/subscriptions/shared';
import { StartBack } from './start-back';
import { StartDateEditController } from './start-date-edit.controller';
import { StartDateEditRepo } from './start-date-edit.repo';
import { StartDateEdit } from './start-date-edit.service';

/** The admin's start-date edit, and the booking's move back to the first lesson (StartBack). */
@Module({
  imports: [SubscriptionsSharedModule],
  controllers: [StartDateEditController],
  providers: [StartDateEdit, StartDateEditRepo, StartBack],
  exports: [StartBack],
})
export class StartDateEditModule {}
