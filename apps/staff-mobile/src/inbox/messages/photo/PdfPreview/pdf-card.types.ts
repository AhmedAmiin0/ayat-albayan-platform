import type { ThreadPdfPage } from '@ab/shared';

export interface PdfCardInput {
  doc: ThreadPdfPage | null;
  error: Error | null;
  fetching: boolean;
  /** The thumb failed again after its one re-sign. */
  noThumb: boolean;
  /** The uri whose image has finished loading. */
  loaded: string | null;
}

/** A loaded image's natural size. */
export interface PageSize {
  width: number;
  height: number;
}
