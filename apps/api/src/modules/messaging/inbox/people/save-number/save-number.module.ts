import { Module } from '@nestjs/common';
import { InboxSharedModule } from '@/modules/messaging/inbox/inbox-shared.module';
import { LeadsModule } from '@/modules/sales/leads';
import { SaveNumberController } from './save-number.controller';
import { SaveNumberService } from './save-number.service';

@Module({
  imports: [InboxSharedModule, LeadsModule],
  controllers: [SaveNumberController],
  providers: [SaveNumberService],
})
export class SaveNumberModule {}
