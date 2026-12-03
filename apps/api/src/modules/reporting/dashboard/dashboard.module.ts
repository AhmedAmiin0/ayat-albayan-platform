import { Module } from '@nestjs/common';
import { FxModule } from '@/modules/finance/fx/fx.module';
import { DashboardController } from './dashboard.controller';
import { DashboardRepo } from './dashboard.repo';
import { DashboardService } from './dashboard.service';
import { DashboardSettings } from './dashboard.settings';
import { FinanceRepo } from './finance/finance.repo';
import { FinanceService } from './finance/finance.service';
import { FxConverter } from './finance/fx-converter';
import { WorkRepo } from './work/work.repo';

/**
 * Dashboard summary: funnel, lessons, pending reports, unpaid, teacher load, finance by month and
 * source (R-RPT-01/02), and the admin's work queue. Owner: Phase 3 builder B4 (docs/11 §1).
 */
@Module({
  imports: [FxModule],
  controllers: [DashboardController],
  providers: [
    DashboardService,
    DashboardRepo,
    DashboardSettings,
    FinanceService,
    FinanceRepo,
    WorkRepo,
    FxConverter,
  ],
  exports: [FxConverter],
})
export class DashboardModule {}
