import type { HeldState } from '@ab/client-core';
import type { ReportFormResponse, ReportView } from '@ab/shared';
import type { ReactNode } from 'react';
import type { useFormMode } from '@/teacher/report/hooks/use-form-mode';

/** What both report footers read from their entry hook. */
interface SendState {
  report: ReportView;
  mode: Pick<ReturnType<typeof useFormMode>, 'mode' | 'startEdit'>;
  problem: string | null;
  submit: { error: unknown; isPending: boolean };
  held: Pick<HeldState, 'late' | 'overtaken'>;
}

export interface FooterHeadProps {
  s: SendState;
  block: ReportFormResponse['submit_block'];
  tz: string;
  /** The state of a sent report. */
  children: ReactNode;
}
