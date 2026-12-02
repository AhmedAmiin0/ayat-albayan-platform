import type { LogItem } from '@/features/messaging/inbox/messages/lib/day-groups';

export interface LogEntryProps {
  item: LogItem;
  now: Date;
  corrected: ReadonlyMap<string, string>;
  waitingKeys: ReadonlySet<string>;
  canCall: boolean;
}
