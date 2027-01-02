import type { ReportFormEntry } from '@ab/shared';
import type { ReactNode } from 'react';

export interface GroupReportProps {
  /** The lesson's students, two or more. */
  entries: readonly ReportFormEntry[];
  /** The student whose row was pressed to come here. */
  openOn?: string | undefined;
  /** One student's own form. */
  children: (entry: ReportFormEntry) => ReactNode;
}
