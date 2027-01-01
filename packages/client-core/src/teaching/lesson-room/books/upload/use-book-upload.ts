import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { bookKeys, type RoomBookList } from '../pages';
import { failureOf, refusalOf, uploadOwnBook } from './book-upload';
import { withSentBook } from './sent-book';
import type {
  BookSendStage,
  BookUpload,
  BookUploadInput,
  BookUploadState,
  PickedFile,
} from './book-upload.types';

/**
 * The upload line of the sheet: a file that is not a PDF or is over the size setting is refused
 * before its bytes are read; an accepted one is hashed, sent, then processing until the render
 * job ends it, and the list is read again.
 */
export function useBookUpload(input: BookUploadInput): BookUpload {
  const client = useQueryClient();
  const [refused, setRefused] = useState<BookUploadState | null>(null);
  const [stage, setStage] = useState<BookSendStage>('hashing');
  const [progress, setProgress] = useState(0);
  const send = useMutation({
    mutationFn: (file: PickedFile) =>
      uploadOwnBook(input, file, { onStage: setStage, onProgress: setProgress }),
    onSuccess: (book) => {
      for (const queryKey of [bookKeys.lesson.all, bookKeys.meeting.all]) {
        client.setQueriesData<RoomBookList>({ queryKey }, (list) => withSentBook(book, list));
        void client.invalidateQueries({ queryKey });
      }
    },
  });
  const STATES: Readonly<Record<typeof send.status, BookUploadState>> = {
    idle: 'idle',
    pending: stage,
    success: send.data?.audience === 'chosen' ? 'library' : 'processing',
    error: failureOf(send.error),
  };
  const start = (file: PickedFile) => {
    setStage('hashing');
    setProgress(0);
    send.mutate(file);
  };
  return {
    state: refused ?? STATES[send.status],
    progress,
    pick: (file) => {
      const refusal = refusalOf(file, input.maxMb);
      setRefused(refusal);
      if (refusal === null) start(file);
    },
    reset: () => {
      setRefused(null);
      send.reset();
    },
  };
}
