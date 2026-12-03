import type { PortalLessonAssets, PortalStudent } from '@ab/shared';
import type { OpenReport } from '@ab/web-kit/portal/report/ReportView';

export interface Props {
  view: PortalLessonAssets;
  student: PortalStudent;
  onOpenReport: (report: OpenReport) => void;
}
