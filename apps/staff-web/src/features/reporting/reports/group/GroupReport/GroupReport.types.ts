import type { ReportFormEntry } from '@ab/shared';
import type { ReactNode } from 'react';

export interface GroupReportProps {
  /** The lesson's students. */
  entries: readonly ReportFormEntry[];
  /** The student whose row was pressed to come here. */
  openOn?: string | undefined;
  /** The teacher's zone, for the time until which a report can be corrected. */
  tz: string;
  /** One student's own form. */
  children: (entry: ReportFormEntry) => ReactNode;
}
