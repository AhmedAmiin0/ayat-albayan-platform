import type { ChannelPage } from '@ab/shared';
import type { ChannelRef } from '@ab/web-kit/components/channel/api';

export interface Props {
  /** The heading ('' = none: the page around it names the chat). */
  title: string;
  pages: readonly ChannelPage[];
  refs: ChannelRef;
  tz: string;
  now: Date;
}
