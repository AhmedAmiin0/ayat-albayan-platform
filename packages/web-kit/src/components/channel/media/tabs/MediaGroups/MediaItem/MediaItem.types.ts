import type { ChannelMediaItem } from '@ab/shared';

export interface MediaItemProps {
  item: ChannelMediaItem;
  /** A signed link failed (expired): the tab reads again for fresh links. */
  onStale?: (() => void) | undefined;
}
