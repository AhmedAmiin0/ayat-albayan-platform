import type { ChannelAttachmentView } from '@ab/shared';

export interface Props {
  id: string;
  file: ChannelAttachmentView & { url: string };
}
