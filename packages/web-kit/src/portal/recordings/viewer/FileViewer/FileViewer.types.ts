import type { PortalLessonFile } from '@ab/shared';

export interface Props {
  studentId: string;
  /** The lesson's files: the viewer steps through its pictures and PDFs. */
  files: readonly PortalLessonFile[];
  /** The one tapped. */
  openId: string;
  onClose: () => void;
}
