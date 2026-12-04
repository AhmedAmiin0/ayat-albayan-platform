import type { ImageLoadEventData } from 'react-native';

export interface PdfThumbProps {
  id: string;
  uri: string;
  /** When the signed URL last changed. */
  version: number;
  height: number;
  onLoad: (source: ImageLoadEventData['source'], uri: string) => void;
  onError: () => void;
}
