import type { PortalStudent } from '@ab/shared';
import type { OpenReport } from '@ab/web-kit/portal/report/ReportView';

export interface Props {
  student: PortalStudent;
  lessonId: string;
  onOpenReport: (report: OpenReport) => void;
  onBack: () => void;
}
