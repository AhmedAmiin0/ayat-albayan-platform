import type { PortalLessonFile } from '@ab/shared';

export interface ViewerActionsProps {
  studentId: string;
  file: PortalLessonFile;
  /** The file's link once minted (the tab opens it as is). */
  url: string | undefined;
}
