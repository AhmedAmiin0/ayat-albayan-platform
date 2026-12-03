import type { ChannelAttachmentView } from '@ab/shared';

export interface Props {
  file: ChannelAttachmentView & { url: string };
  /** The caption under the photo ('' = none): the viewer's title. */
  caption: string;
}
