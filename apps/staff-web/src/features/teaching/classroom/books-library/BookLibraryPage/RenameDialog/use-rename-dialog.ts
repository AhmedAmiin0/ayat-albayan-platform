import { BOOK_TITLE_MAX, bookTitleSchema } from '@ab/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { t } from '@ab/web-kit';
import { bookWrites } from '@/features/teaching/classroom/books-library/api';
import type { RenameDialogProps } from './RenameDialog.types';

/** A new title, trimmed and checked as the API checks it; old reports keep the old one. */
export function useRenameDialog({ book, onClose }: RenameDialogProps) {
  const save = useMutation(bookWrites(useQueryClient()).patch);
  const [title, setTitle] = useState(book.title);
  const [tried, setTried] = useState(false);
  const parsed = bookTitleSchema.safeParse(title);
  return {
    title,
    titleMax: BOOK_TITLE_MAX,
    error: tried && !parsed.success ? t.common.required : undefined,
    saveFailed: save.isError,
    busy: save.isPending,
    setTitle,
    submit: () => {
      setTried(true);
      if (!parsed.success) return;
      save.mutate({ id: book.id, body: { title: parsed.data } }, { onSuccess: onClose });
    },
  };
}
