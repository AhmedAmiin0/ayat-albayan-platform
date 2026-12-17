import type { ChannelCard, ChannelMessageView } from '@ab/shared';

export interface ChannelCardRowProps {
  message: ChannelMessageView;
  card: ChannelCard;
  tz: string;
  /** The thread's one ticking clock: today's cards show only their time. */
  now: Date;
}
