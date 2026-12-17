import {
  bookUploadProblem,
  type BookUploadProblem,
  type BookUploadStage,
  type PickedBook,
} from '@ab/client-core';
import { BOOK_TITLE_MAX } from '@ab/shared';
import { t } from '@ab/web-kit';

const d = t.bookLibrary.uploadDialog;

/** The file's name without «.pdf», as the first title (the admin may change it). */
export const titleFromName = (name: string): string =>
  name
    .replace(/\.pdf$/i, '')
    .trim()
    .slice(0, BOOK_TITLE_MAX);

export const pickedBook = (file: File): PickedBook => ({
  name: file.name,
  mime: file.type,
  size: file.size,
  read: () => file.arrayBuffer(),
});

/** The upload mutation's state, as TanStack gives it. */
interface Sending {
  isError: boolean;
  isPending: boolean;
  isSuccess: boolean;
  error: Error | null;
}

interface SendingInput {
  maxMb: number;
  refused: BookUploadProblem | null;
  stage: BookUploadStage | null;
  send: Sending;
}

const failureOf = (send: Sending): BookUploadProblem | null =>
  send.isError ? bookUploadProblem(send.error) : null;

const progressOf = ({ stage, send }: SendingInput): string | null =>
  stage === null || send.isError ? null : d.stage[stage];

/** What the dialog says about the file: why it was refused, or where its upload is. */
export function sendingView(input: SendingInput) {
  const problem = input.refused ?? failureOf(input.send);
  return {
    problem: problem === null ? null : d.problem[problem].replace('{n}', String(input.maxMb)),
    progress: progressOf(input),
    hint: d.hint.replace('{n}', String(input.maxMb)),
    done: input.send.isSuccess,
    busy: input.send.isPending,
    pickOff: input.send.isPending || input.send.isSuccess,
  };
}

/** Upload needs a title and an accepted file, once. */
export const sendBlocked = (file: File | null, title: string, sending: boolean): boolean =>
  file === null || title.trim() === '' || sending;
