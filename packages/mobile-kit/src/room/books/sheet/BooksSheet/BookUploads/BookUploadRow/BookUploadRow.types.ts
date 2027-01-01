import type { LessonRoomBookList } from '@ab/shared';
import type { BookUploadPorts } from '../../../../room';

export interface BookUploadRowProps {
  ports: BookUploadPorts;
  /** The sheet's list: once it names the own uploads, their rows say how each is doing. */
  list: LessonRoomBookList | undefined;
  /** Say that the file joins the academy's library: until its own row speaks (saysToLibrary). */
  toLibrary: boolean;
}
