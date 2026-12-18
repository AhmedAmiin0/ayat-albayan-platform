import type { SignedUpload } from '@ab/shared';
import type { Call, SlotUploadResult, UploadFile } from '../../../../core/http';

/** The app's upload to a signed slot (slotUploader over its own storage client). */
export type BookSlotUpload = (signed: SignedUpload, file: UploadFile) => Promise<SlotUploadResult>;

export interface BookUploadDeps {
  call: Call;
  upload: BookSlotUpload;
}

/** What the browser's file picker hands over (a File). */
export interface PickedFile {
  name: string;
  size: number;
  arrayBuffer(): Promise<ArrayBuffer>;
}

/** The sheet's upload line: idle, on its way, then processing (the render job) or why it failed. */
export type BookUploadState = 'idle' | 'busy' | 'processing' | 'too_large' | 'not_pdf' | 'failed';

export interface BookUploadInput extends BookUploadDeps {
  /** settings.books_max_mb. */
  maxMb: number;
}

export interface BookUpload {
  state: BookUploadState;
  pick: (file: PickedFile) => void;
}
