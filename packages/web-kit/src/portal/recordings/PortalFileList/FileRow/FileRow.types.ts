import type { PortalLessonFile } from '@ab/shared';

export interface FileRowProps {
  studentId: string;
  file: PortalLessonFile;
  /** Shows the file in the page viewer. */
  onOpen: () => void;
}

export interface FileActionProps extends FileRowProps {
  size: 'sm';
  /** The file's title, so a screen reader can tell the rows' buttons apart. */
  about: string;
}
