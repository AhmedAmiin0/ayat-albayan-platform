import type { ReportFormEntry } from '@ab/shared';
import type { ReactNode, RefObject } from 'react';
import type { ScrollView } from 'react-native';

export interface GroupReportProps {
  /** The lesson's students, two or more. */
  entries: readonly ReportFormEntry[];
  /** The student whose row was pressed to come here. */
  openOn?: string | undefined;
  /** The page's scroll: a form that opens by itself starts at its top. */
  scroll: RefObject<ScrollView | null>;
  /** One student's own form. */
  children: (entry: ReportFormEntry) => ReactNode;
}
