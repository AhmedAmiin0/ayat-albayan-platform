import { Module } from '@nestjs/common';
import { BroadcastAccessModule } from '@/modules/messaging/messaging-jobs/broadcasts/access';
import { BroadcastReportController } from './broadcast-report.controller';
import { BroadcastReportService } from './broadcast-report.service';

@Module({
  imports: [BroadcastAccessModule],
  controllers: [BroadcastReportController],
  providers: [BroadcastReportService],
})
export class BroadcastReportModule {}
