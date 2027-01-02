import type { HeldState } from '@ab/client-core';
import type { ReportFormResponse } from '@ab/shared';

export interface SendProblemsProps {
  /** The form's own check before sending (a reports.error key). */
  problem: string | null;
  /** An API refusal or no connection. */
  error: unknown;
  block: ReportFormResponse['submit_block'];
  /** What became of words the server does not have. */
  held?: Pick<HeldState, 'late' | 'overtaken'> | undefined;
}
