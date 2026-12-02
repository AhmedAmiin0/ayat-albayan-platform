import type { PortalLessonFile } from '@ab/shared';

export interface Props {
  studentId: string;
  /** The sent report: its PDF is the list's first file. */
  reportId: string | null;
  files: readonly PortalLessonFile[];
}
