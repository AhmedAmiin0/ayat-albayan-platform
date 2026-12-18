import { bookFileProblem, type BookUploadProblem, type BookUploadStage } from '@ab/client-core';
import { BOOK_TITLE_MAX } from '@ab/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { usePublicConfig } from '@ab/web-kit';
import { bookWrites } from '@/features/teaching/classroom/books-library/api';
import { pickedBook, sendBlocked, sendingView, titleFromName } from './upload-dialog.helpers';

/** Title and PDF, checked here before anything is sent, then hashed, uploaded and processing. */
export function useUploadDialog() {
  const maxMb = usePublicConfig().books_max_mb;
  const upload = useMutation(bookWrites(useQueryClient()).upload);
  const [title, setTitle] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [refused, setRefused] = useState<BookUploadProblem | null>(null);
  const [stage, setStage] = useState<BookUploadStage | null>(null);
  return {
    ...sendingView({ maxMb, refused, stage, send: upload }),
    title,
    titleMax: BOOK_TITLE_MAX,
    accept: 'application/pdf',
    fileName: file?.name ?? null,
    blocked: sendBlocked(file, title, upload.isPending),
    setTitle,
    pick: (next: File) => {
      const why = bookFileProblem({ mime: next.type, size: next.size }, maxMb);
      setRefused(why);
      setFile(why === null ? next : null);
      setTitle((now) => now || titleFromName(next.name));
      upload.reset();
    },
    submit: () =>
      file && upload.mutate({ title, file: pickedBook(file), maxMb, onStage: setStage }),
  };
}
