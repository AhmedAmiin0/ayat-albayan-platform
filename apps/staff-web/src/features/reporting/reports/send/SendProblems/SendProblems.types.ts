import type { ReportFormResponse } from '@ab/shared';

export interface SendProblemsProps {
  /** The form's own check before sending (a reports.error key). */
  problem: string | null;
  /** The API's refusal of the last send. */
  error: unknown;
  block: ReportFormResponse['submit_block'];
}
