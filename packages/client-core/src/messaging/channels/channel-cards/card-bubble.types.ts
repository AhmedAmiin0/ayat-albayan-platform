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

type RequestCard = Extract<ChannelCard, { type: 'reschedule_request' }>;
type InviteCard = Extract<ChannelCard, { type: 'meeting_invite' }>;

/**
 * What a thread's viewer may do with its cards, passed down to every card row: the teacher's
 * answers to a request, the family's open on an invite. Absent handlers: no buttons.
 */
export interface ChannelCardActions {
  onAccept?: ((card: RequestCard) => void) | undefined;
  onDecline?: ((card: RequestCard) => void) | undefined;
  onOpen?: ((card: InviteCard) => void) | undefined;
  /** The request whose answer is on its way: both its answers wait. */
  pendingRequestId?: string | null | undefined;
}

/** The action props one card bubble gets. */
export type CardBubbleActions = Pick<
  ChannelCardBubbleProps,
  'onAccept' | 'onDecline' | 'onOpen' | 'pending'
>;

export interface CardActionContext {
  actions?: ChannelCardActions | undefined;
  /** Requests a later answer card in the thread already closed. */
  answered: ReadonlySet<string>;
}
