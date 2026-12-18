import type { LessonBook, LessonBookList } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { bookLibraryQuery } from '@/features/teaching/classroom/books-library/api';

const isEmpty = (data: LessonBookList): boolean => data.books.length === 0;

/** The list and which dialog is open: upload, or assign / rename for one book. */
export function useBookLibraryPage() {
  const list = useQuery(bookLibraryQuery);
  const [uploading, setUploading] = useState(false);
  const [assigning, setAssigning] = useState<LessonBook | null>(null);
  const [renaming, setRenaming] = useState<LessonBook | null>(null);
  return {
    list,
    isEmpty,
    uploading,
    assigning,
    renaming,
    openUpload: () => setUploading(true),
    closeUpload: () => setUploading(false),
    assign: setAssigning,
    closeAssign: () => setAssigning(null),
    rename: setRenaming,
    closeRename: () => setRenaming(null),
  };
}
