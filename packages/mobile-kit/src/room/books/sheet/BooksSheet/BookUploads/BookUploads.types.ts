import type { LessonRoomBookList, OwnPendingBook } from '@ab/shared';
import type { BookUploadPorts } from '../../../room';

export interface BookUploadsProps {
  /** Null unless this teacher may upload here (books.upload_own, a lesson of our classroom). */
  uploads: BookUploadPorts | null;
  own: readonly OwnPendingBook[];
  list: LessonRoomBookList | undefined;
}
