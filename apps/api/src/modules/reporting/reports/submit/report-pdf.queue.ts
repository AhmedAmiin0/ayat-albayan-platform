import { Inject, Injectable } from '@nestjs/common';
import { WORK_QUEUE, type WorkQueue } from '@/common/jobs/work';
import { ReportPdfJob } from '@/modules/reporting/report-pdf/report-pdf.job';
import { ReportsRepo } from '@/modules/reporting/reports/shared/reports.repo';

/**
 * "report.submitted" → the PDF builder (R-REP-03). The submit transaction already wrote
 * pdf_status = 'pending' and, through its trigger, the work item report.paper; `enqueue` is called
 * after the commit (and after an admin retry) so the paper starts now instead of at the next look.
 * Must be idempotent and must never disturb a render in flight.
 */
export abstract class ReportPdfQueue {
  abstract enqueue(reportId: string): Promise<void>;
}

/** Makes sure a submitted report without a PDF state is `pending`, then has it looked for. */
@Injectable()
export class PendingPdfQueue extends ReportPdfQueue {
  constructor(
    private readonly queries: ReportsRepo,
    private readonly job: ReportPdfJob,
    @Inject(WORK_QUEUE) private readonly work: WorkQueue,
  ) {
    super();
  }

  async enqueue(reportId: string): Promise<void> {
    await this.queries.requestPdf(reportId);
    // Both ways, neither throws: the one WORK_OFF switches off sleeps, and during a roll the copies
    // of the api and the worker may not agree yet on which one that is.
    void this.work.look('paper');
    void this.job.kick();
  }
}
