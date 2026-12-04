import type { PageSize } from '@/inbox/messages/photo/PdfPreview/pdf-card.types';

export interface PdfThumbProps {
  id: string;
  uri: string;
  /** When the signed URL last changed. */
  version: number;
  height: number;
  onLoad: (source: PageSize, uri: string) => void;
  onError: () => void;
}
