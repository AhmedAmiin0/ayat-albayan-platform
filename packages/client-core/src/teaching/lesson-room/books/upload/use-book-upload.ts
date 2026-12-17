import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { bookKeys } from '../pages';
import { failureOf, tooLarge, uploadOwnBook } from './book-upload';
import type { BookUpload, BookUploadInput, BookUploadState, PickedFile } from './book-upload.types';

/**
 * The «رفع ملف PDF» line of the sheet: a file over the size setting is refused at once; an
 * uploaded one is processing until the render job makes it ready, and the list is read again.
 */
export function useBookUpload(input: BookUploadInput): BookUpload {
  const client = useQueryClient();
  const [refused, setRefused] = useState(false);
  const send = useMutation({
    mutationFn: (file: PickedFile) => uploadOwnBook(input, file),
    onSuccess: () => client.invalidateQueries({ queryKey: bookKeys.lesson.all }),
  });
  const STATES: Readonly<Record<typeof send.status, BookUploadState>> = {
    idle: 'idle',
    pending: 'busy',
    success: 'processing',
    error: failureOf(send.error),
  };
  return {
    state: refused ? 'too_large' : STATES[send.status],
    pick: (file) => {
      const over = tooLarge(file.size, input.maxMb);
      setRefused(over);
      if (!over) send.mutate(file);
    },
  };
}
