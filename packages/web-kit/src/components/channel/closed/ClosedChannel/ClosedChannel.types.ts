import type { ChannelClosedReason } from '@ab/shared';

export interface Props {
  label: string;
  /** The heading above the card ('' = none). */
  name: string;
  /** ChannelPage.closed_reason; absent = before the subscription (closedReasonKey). */
  reason?: ChannelClosedReason | null | undefined;
}
