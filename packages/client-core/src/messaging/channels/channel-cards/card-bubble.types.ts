import type { ChannelCard } from '@ab/shared';

/** What a chat card bubble takes, the same on web and phone. */
export interface ChannelCardBubbleProps {
  card: ChannelCard;
  /** The viewer's zone: every time on the card reads in it. */
  tz: string;
  /** When the card arrived, on the viewer's clock. */
  time: string;
  /** The teacher's answer to a reschedule request; absent for anyone else (no buttons). */
  onAccept?: (() => void) | undefined;
  onDecline?: (() => void) | undefined;
  /** Opens the invited meeting; absent → no button. */
  onOpen?: (() => void) | undefined;
  /** An answer on its way: both answers wait. */
  pending?: boolean | undefined;
}
