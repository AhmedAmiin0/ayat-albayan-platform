import type { ChannelCard, ChannelMessageView } from '@ab/shared';

export interface ChannelCardRowProps {
  message: ChannelMessageView;
  card: ChannelCard;
  /** The thread's zone and clock (useNow): today's cards show only their time. */
  clock: { tz: string; now: Date };
}
