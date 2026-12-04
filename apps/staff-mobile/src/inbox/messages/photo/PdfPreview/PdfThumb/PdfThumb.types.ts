import type { imageRatio } from '@ab/mobile-kit';

export interface PdfThumbProps {
  id: string;
  uri: string;
  /** When the signed URL last changed. */
  version: number;
  height: number;
  onLoad: (source: Parameters<typeof imageRatio>[0], uri: string) => void;
  onError: () => void;
}
