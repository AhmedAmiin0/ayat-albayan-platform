import type { ReportFormEntry } from '@ab/shared';
import type { ReactNode } from 'react';

export interface GroupReportProps {
  /** The lesson's students. */
  entries: readonly ReportFormEntry[];
  /** The student whose row was pressed to come here. */
  openOn?: string | undefined;
  /** With two or more students: whose form is open now, so that the address can follow. */
  onOpen?: ((studentId: string) => void) | undefined;
  /** The teacher's zone, for the time until which a report can be corrected. */
  tz: string;
  /** One student's own form. */
  children: (entry: ReportFormEntry) => ReactNode;
}
