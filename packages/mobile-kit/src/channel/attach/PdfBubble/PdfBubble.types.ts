import type { ChannelAttachmentView } from '@ab/shared';

export interface PdfBubbleProps {
  file: ChannelAttachmentView;
  url: string;
  /** The message's menu. */
  onLongPress?: () => void;
}
