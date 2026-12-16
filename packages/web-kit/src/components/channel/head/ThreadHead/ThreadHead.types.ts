import type { ChannelRef } from '@ab/client-core';
import type { ChannelPage } from '@ab/shared';

export interface ThreadHeadProps {
  /** The heading ('' = none: the page around it names the chat). */
  title: string;
  pages: readonly ChannelPage[];
  refs: ChannelRef;
  tz: string;
  now: Date;
}
