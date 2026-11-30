import { useClockCycle } from '@/core/lib/clock';
import { deviceTimeZone } from '@/inbox/messages/hooks/message-text';
import { followUpLines } from '@/inbox/qualification/lib/follow-up-text';
import type { FollowUpLinesProps } from './FollowUpLines.types';

export function useFollowUpLines({ lead, total }: FollowUpLinesProps): string[] {
  const cycle = useClockCycle();
  return followUpLines(lead, total, { tz: deviceTimeZone(), cycle });
}
