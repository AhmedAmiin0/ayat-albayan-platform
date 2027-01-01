import type { PortalLessonFile } from '@ab/shared';

export interface LessonFileRowProps {
  file: PortalLessonFile;
  studentId: string;
  /** A picture (opened in the app) or a PDF (opened in the phone's own app). */
  onOpen: (fileId: string) => void;
}
