import type { MessageView } from '@ab/shared';
import type { ReactNode } from 'react';

export interface PdfPreviewProps {
  message: MessageView;
  phone: string;
  kind: string;
  /** The card takes the touch, so it also opens the bubble menu. */
  onLongPress?: () => void;
  /** Today's opener, for a 4xx only: a PDF with no preview (422), a bad request (400). */
  fallback: ReactNode;
}
