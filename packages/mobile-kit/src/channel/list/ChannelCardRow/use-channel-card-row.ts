import { channelTimeText } from '@ab/client-core';
import { useClockCycle } from '../../../lib/clock/clock-store/clock-store';
import { locale } from '../../../lib/i18n/locale';
import type { ChannelCardRowProps } from './ChannelCardRow.types';

/** When the card arrived, on the viewer's clock (as a bubble's time). */
export function useChannelCardRow({ message, clock }: ChannelCardRowProps): string {
  const cycle = useClockCycle();
  return channelTimeText({ iso: message.created_at, ...clock, locale, cycle });
}
