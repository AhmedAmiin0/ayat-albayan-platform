import type { ReactNode } from 'react';
import type { SendProblemsProps } from '@/features/reporting/reports/send/SendProblems';

export interface StudentBarProps {
  /** The send button. */
  children: ReactNode;
  /** Saving the draft, and when it was saved. */
  draft?: ReactNode;
  /** What becomes of the report once it is sent. */
  hint?: string | undefined;
  /** Why it was not sent, where the bar says it. */
  problems: SendProblemsProps;
}
