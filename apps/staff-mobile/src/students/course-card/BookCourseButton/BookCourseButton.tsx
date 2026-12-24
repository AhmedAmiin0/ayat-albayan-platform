import { Button, t } from '@ab/mobile-kit';
import type { BookCourseButtonProps } from './BookCourseButton.types';
import { useBookCourseButton } from './use-book-course-button';

/** The course card's way on when the package has no lesson days yet. */
export function BookCourseButton(props: BookCourseButtonProps) {
  const book = useBookCourseButton(props);
  if (!book.shown) return null;
  return <Button label={t.booking.bookCourseDays} onPress={book.open} />;
}
