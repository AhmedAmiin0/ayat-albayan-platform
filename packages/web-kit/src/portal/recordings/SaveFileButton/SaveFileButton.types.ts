import type { PortalLessonFile } from '@ab/shared';

export interface SaveFileButtonProps {
  studentId: string;
  file: PortalLessonFile;
  size?: 'sm' | undefined;
  /** The file's name for a screen reader, in a list where each row has the same button. */
  about?: string | undefined;
}
