import { Module } from '@nestjs/common';
import { ReceivablesModule } from '@/modules/finance/receivables/receivables.module';
import { ExportsController } from './exports.controller';
import { ExportsRepo } from './exports.repo';
import { ExportsService } from './exports.service';
import { FinanceExportsController } from './finance-exports.controller';
import { FinanceExportsRepo } from './finance-exports.repo';

/**
 * CSV exports: students, lessons, payments, payouts (R-RPT-03, R-TCH-04), and the finance files
 * (expenses, teacher ledger, receivables).
 * Owner: Phase 3 builder B4 (docs/11-phase3-contracts.md §1).
 */
@Module({
  imports: [ReceivablesModule],
  controllers: [ExportsController, FinanceExportsController],
  providers: [ExportsService, ExportsRepo, FinanceExportsRepo],
})
export class ExportsModule {}
