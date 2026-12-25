import { defineWork, workKind } from '@/common/jobs/work';
import { reportPaperPayload } from './report-paper.schemas';

/** A lesson report's PDF and the family's message (R-REP-03). */
export const reportPaper = defineWork({
  kind: workKind.enum['report.paper'],
  lane: 'paper',
  reaches: 'inside',
  payload: reportPaperPayload,
  subject: (p) => p.report_id,
  key: (p) => `${p.report_id}:${String(p.round)}`,
  pausesMs: [10_000, 60_000],
  limitMs: 120_000,
});
