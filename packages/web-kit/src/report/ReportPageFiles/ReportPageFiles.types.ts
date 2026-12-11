import type { ReportPageView } from '@ab/shared';

export interface ReportPageFilesProps {
  view: ReportPageView;
  /** `?file=`: the file a link in the report PDF points at. */
  file?: string;
}
