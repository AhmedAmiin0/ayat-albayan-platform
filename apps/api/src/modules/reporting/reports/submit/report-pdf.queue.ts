/**
 * "report.submitted" → the PDF builder (R-REP-03). The submit transaction already wrote
 * pdf_status = 'pending', the durable queue the PDF job claims (docs/11 §5); `enqueue` is called
 * after the commit (and after an admin retry) so the job starts now instead of at its next
 * poll. Must be idempotent and must never disturb a render in flight.
 */
export abstract class ReportPdfQueue {
  abstract enqueue(reportId: string): Promise<void>;
}
