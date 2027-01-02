import type { ReportFormResponse } from '@ab/shared';

export interface SendProblemsProps {
  /** The form's own check before sending (a reports.error key). */
  problem: string | null;
  /** An API refusal or no connection. */
  error: unknown;
  block: ReportFormResponse['submit_block'];
}
