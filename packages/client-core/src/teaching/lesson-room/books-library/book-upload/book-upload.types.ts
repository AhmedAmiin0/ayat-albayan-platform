import type { SignedUpload } from '@ab/shared';
import type { SlotUploadResult, UploadFile } from '../../../../core/http';
import type { BookLibraryCalls } from '../book-library.types';
import type { BookUploadStage } from './book-upload.schemas';
import type { Sha256 } from './sha256.port';

/** A picked PDF, whatever picked it; its bytes are read only once it passed the checks. */
export interface PickedBook {
  name: string;
  mime: string;
  size: number;
  read: () => Promise<ArrayBuffer>;
}

export interface BookUploadDeps {
  api: Pick<BookLibraryCalls, 'uploadUrl' | 'uploaded'>;
  /** The app's slot upload (slotUploader over its storage client). */
  upload: (signed: SignedUpload, file: UploadFile) => Promise<SlotUploadResult>;
  sha256: Sha256;
}

export interface BookUploadInput {
  title: string;
  file: PickedBook;
  /** settings.books_max_mb. */
  maxMb: number;
  onStage?: (stage: BookUploadStage) => void;
}
