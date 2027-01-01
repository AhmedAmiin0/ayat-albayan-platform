import type { BookFailure } from '@ab/shared';

/** bookRoom.upload of the i18n bundles: the line's and the own-upload rows' words. */
export interface UploadWords {
  busy: string;
  processing: string;
  library: string;
  too_large: string;
  not_pdf: string;
  not_teacher: string;
  failed: string;
  hashing: string;
  preparing: string;
  bookFailed: string;
  otherFailure: string;
}

/** bookApi.failure of the i18n bundles: each render job reason. */
export type FailureWords = Readonly<Record<Exclude<BookFailure, 'other'>, string>>;

export interface LineWords {
  words: UploadWords;
  maxMb: number;
  /** The share hashed, 0 to 1. */
  progress: number;
}
