import { useQuery } from '@tanstack/react-query';
import { t } from '@ab/web-kit';
import { bookTextQuery } from '@/features/teaching/classroom/books-library/api';
import type { ReadDialogProps } from './ReadDialog.types';

export function useReadDialog({ book }: ReadDialogProps) {
  return {
    title: t.bookLibrary.typed.readTitle.replace('{title}', book.title),
    text: useQuery(bookTextQuery(book.id)),
  };
}
