import { Injectable } from '@nestjs/common';
import { ReportPdfJob } from '@/modules/reporting/report-pdf';
import { ReportsQueries } from '@/modules/reporting/reports/shared/reports.queries';
import { ReportPdfQueue } from './report-pdf.queue';

/** Makes sure a submitted report without a PDF state is `pending`, then kicks ReportPdfJob. */
@Injectable()
export class PendingPdfQueue extends ReportPdfQueue {
  constructor(
    private readonly queries: ReportsQueries,
    private readonly job: ReportPdfJob,
  ) {
    super();
  }

  async enqueue(reportId: string): Promise<void> {
    await this.queries.requestPdf(reportId);
    // Single-flight and never throws; a kick during a run queues one more pass.
    void this.job.kick();
  }
}
