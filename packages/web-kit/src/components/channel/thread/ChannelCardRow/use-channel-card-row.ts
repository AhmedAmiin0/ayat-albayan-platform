import { channelTimeText } from '@ab/client-core';
import { useClock } from '@ab/web-kit/lib/clock';
import type { ChannelCardRowProps } from './ChannelCardRow.types';

/** When the card arrived, on the viewer's clock (as a bubble's time). */
export function useChannelCardRow({ message, tz, now }: ChannelCardRowProps): string {
  const clock = useClock();
  return channelTimeText({ iso: message.created_at, tz, now, ...clock });
}
