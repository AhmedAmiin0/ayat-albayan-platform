import { describe, expect, it } from 'vitest';
import { requestOf } from '@/common/jobs/work';
import { reportPaper } from '@/modules/reporting/report-pdf/paper/report-paper.work';
import { PAYLOAD } from '@/modules/reporting/report-pdf/paper/testing/report-paper.world';

describe('report.paper: the row that ask_report_paper writes in SQL', () => {
  // e2e/tests/platform/work-items-report-paper.sql.spec.ts expects the same row from the trigger.
  it('subject = the report, key = report:round', () => {
    expect(requestOf(reportPaper, PAYLOAD)).toEqual({
      kind: 'report.paper',
      subject: PAYLOAD.report_id,
      key: `${PAYLOAD.report_id}:1`,
      payload: PAYLOAD,
    });
  });

  it('a payload with anything else in it is refused', () => {
    expect(reportPaper.payload.safeParse({ ...PAYLOAD, name: 'x' }).success).toBe(false);
  });
});
