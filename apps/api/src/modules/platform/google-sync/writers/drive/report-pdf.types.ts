import type { GoogleClient } from '@/modules/platform/google-sync/google-client.port';
import type { SyncItem } from '@/modules/platform/google-sync/sync/google-items.types';
import type { ReportSource } from '@/modules/platform/google-sync/sync/google-sync.source.repo';

/** A report whose PDF is rendered, at its local lesson date. */
export interface ReadyPdf {
  item: SyncItem;
  src: ReportSource;
  pdfPath: string;
  date: string;
}

/** A ready PDF bound for its student's Drive folder under its final name and hash. */
export interface PdfUpload extends ReadyPdf {
  google: GoogleClient;
  folderId: string;
  name: string;
  hash: string;
}
