import { Module } from '@nestjs/common';
import { ReportsSharedModule } from '@/modules/reporting/reports/shared';
import { ReportHistoryRepo } from './report-history.repo';
import { ReportHistoryService } from './report-history.service';

/** A student's report history, grade series and the pending list (R-REP-04). */
@Module({
  imports: [ReportsSharedModule],
  providers: [ReportHistoryRepo, ReportHistoryService],
  exports: [ReportHistoryRepo, ReportHistoryService],
})
export class ReportHistoryModule {}
