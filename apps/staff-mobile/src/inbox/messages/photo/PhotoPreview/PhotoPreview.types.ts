import type { MessageView } from '@ab/shared';
import type { PhotoBox } from '@/inbox/messages/photo/media-problem';

export interface PhotoPreviewProps {
  message: MessageView;
  phone: string;
  box: PhotoBox;
  kind: string;
  /** The thumbnail takes the touch, so it also opens the bubble menu. */
  onLongPress?: () => void;
}
