import { courseAwaited } from '@ab/client-core';
import { useState } from 'react';
import { usePermissions } from '@/features/people/auth';
import type { BookCourseButtonProps, BookCourseButtonView } from './BookCourseButton.types';


export function useBookCourseButton({ card, tree }: BookCourseButtonProps): BookCourseButtonView {
  const books = usePermissions().can('booking.write');
  const [open, setOpen] = useState(false);
  return {
    shown: books && tree === 'admin' && courseAwaited(card),
    open,
    onOpen: () => setOpen(true),
    onClose: () => setOpen(false),
  };
}
