import type { ChannelAttachmentView } from '@ab/shared';

export interface Props {
  file: ChannelAttachmentView & { url: string };
}
