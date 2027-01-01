import type { SignedUpload } from '@ab/shared';
import type { Call, SlotUploadResult, UploadFile } from '../../../../core/http';
import type { Sha256 } from '../../books-library/book-upload';

/** The app's upload to a signed slot (slotUploader over its own storage client). */
export type BookSlotUpload = (signed: SignedUpload, file: UploadFile) => Promise<SlotUploadResult>;

export interface BookUploadDeps {
  call: Call;
  upload: BookSlotUpload;
  /** The digest of the version: Web Crypto by default; a phone passes its chunked one. */
  sha256?: Sha256 | undefined;
}

/** What a picker hands over: the browser's File, or the phone's picked document. */
export interface PickedFile {
  name: string;
  size: number;
  /** The picker's MIME type. */
  type: string;
  arrayBuffer(): Promise<ArrayBuffer>;
}

/** An accepted file on its way: hashed, then sent. */
export type BookSendStage = 'hashing' | 'busy';

/**
 * The sheet's upload line: idle, hashing, sending, then processing (the render job) or why it
 * was refused or failed.
 */
export type BookUploadState =
  | 'idle'
  | BookSendStage
  | 'processing'
  /** Sent as a library book: a lesson has it only once it is given to a teacher. */
  | 'library'
  | 'too_large'
  | 'not_pdf'
  | 'not_teacher'
  | 'failed';

export interface BookUploadSteps {
  onStage: (stage: BookSendStage) => void;
  onProgress: (done: number) => void;
}

export interface BookUploadInput extends BookUploadDeps {
  /** settings.books_max_mb. */
  maxMb: number;
}

export interface BookUpload {
  state: BookUploadState;
  /** The share of the file hashed, 0 to 1, while hashing. */
  progress: number;
  pick: (file: PickedFile) => void;
  /** Drops what the last file left on the line (a refusal, a failure). */
  reset: () => void;
}
