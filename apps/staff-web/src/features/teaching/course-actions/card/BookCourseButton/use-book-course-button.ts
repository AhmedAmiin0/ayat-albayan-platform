import type { CourseCardView } from '@ab/shared';
import { useState } from 'react';
import { usePermissions } from '@/features/people/auth';
import type { BookCourseButtonProps, BookCourseButtonView } from './BookCourseButton.types';

/** A package whose course is not booked yet (docs/75): the empty card leads to its days. */
const awaitsCourse = (card: CourseCardView | undefined): boolean =>
  Boolean(card?.subscriptionId) && card?.course === null;

export function useBookCourseButton({ card, tree }: BookCourseButtonProps): BookCourseButtonView {
  const books = usePermissions().can('booking.write');
  const [open, setOpen] = useState(false);
  return {
    shown: books && tree === 'admin' && awaitsCourse(card),
    open,
    onOpen: () => setOpen(true),
    onClose: () => setOpen(false),
  };
}
