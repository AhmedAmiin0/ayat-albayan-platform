import type { RouteOwner as CardTree } from '@ab/catalog';
import type { CourseCardView } from '@ab/shared';

export interface BookCourseButtonProps {
  studentId: string;
  /** The admin's card; undefined while it loads. */
  card: CourseCardView | undefined;
  /** Only the admin's file books here; an assistant books from her chat. */
  tree: CardTree;
}

export interface BookCourseButtonView {
  shown: boolean;
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
}
