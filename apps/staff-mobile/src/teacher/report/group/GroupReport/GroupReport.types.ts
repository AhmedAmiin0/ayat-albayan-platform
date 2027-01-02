import type { ReportFormEntry } from '@ab/shared';
import type { ReactNode, RefObject } from 'react';
import type { ScrollView } from 'react-native';

export interface GroupReportProps {
  /** The lesson's students. */
  entries: readonly ReportFormEntry[];
  /** The student whose row was pressed to come here. */
  openOn?: string | undefined;
  /** Under the title: how old a saved form is, offline. */
  subtitle?: string | undefined;
  back: () => void;
  /** The teacher's zone, for the time until which a report can be corrected. */
  tz: string;
  /** The page's scroll: a form that opens by itself starts at its top. */
  scroll: RefObject<ScrollView | null>;
  /** One student's own form. */
  children: (entry: ReportFormEntry) => ReactNode;
}
