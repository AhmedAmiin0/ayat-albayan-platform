import type { ChannelMediaGroup, ChannelMediaTab } from '@ab/shared';

export interface MediaGroupsProps {
  groups: readonly ChannelMediaGroup[];
  tab: ChannelMediaTab;
  /** The viewer's zone: a lesson's start reads in it. */
  tz: string;
  /** A signed link failed (expired): read the tab again for fresh links. */
  onStale?: (() => void) | undefined;
}

/** A group with its heading in the viewer's words, zone and clock. */
export interface HeadedGroup {
  group: ChannelMediaGroup;
  heading: string;
}
