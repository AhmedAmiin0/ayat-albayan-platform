import { Inject, Module, type OnModuleInit } from '@nestjs/common';
import { WorkModule, WorkTakers } from '@/common/jobs/work';
import { ShortLinksModule } from '@/modules/platform/short-links';
import { ReportFeedbackLink } from './feedback-link';
import { PaperBellListener, ReportPaperRepo, ReportPaperTaker } from './paper';
import { PdfRenderer } from './render/pdf-renderer';
import { ReportPdfJob } from './report-pdf.job';
import { ReportPdfPublisher } from './report-pdf.publisher';
import { ReportPdfRepo } from './report-pdf.repo';
import { ReportPdfSettings } from './report-pdf.settings';
import { ReportPdfSource } from './report-pdf.source';
import { ReportReadyRepo } from './ready/report-ready.repo';

/**
 * HTML template → Chromium PDF → reports bucket → queued report_ready message (R-REP-03,
 * docs/11-phase3-contracts.md §1, §5). paper/ takes the reports from work_items; ReportPdfJob is
 * the way before it and prints only while WORK_OFF names report.paper.
 */
@Module({
  imports: [ShortLinksModule, WorkModule],
  providers: [
    ReportPdfRepo,
    ReportPdfSettings,
    ReportPdfSource,
    PdfRenderer,
    ReportFeedbackLink,
    ReportReadyRepo,
    ReportPdfPublisher,
    ReportPdfJob,
    ReportPaperRepo,
    ReportPaperTaker,
    PaperBellListener,
  ],
  exports: [ReportPdfJob],
})
export class ReportPdfModule implements OnModuleInit {
  constructor(
    @Inject(WorkTakers) private readonly takers: WorkTakers,
    @Inject(ReportPaperTaker) private readonly paper: ReportPaperTaker,
  ) {}

  onModuleInit(): void {
    this.takers.register(this.paper);
  }
}
