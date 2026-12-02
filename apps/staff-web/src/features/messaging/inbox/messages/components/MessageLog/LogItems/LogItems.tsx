import { itemKey } from '@/features/messaging/inbox/messages/components/MessageLog/log-items';
import { LogEntry } from '@/features/messaging/inbox/messages/components/MessageLog/LogEntry';
import type { LogItemsProps } from './LogItems.types';

/** minmax(0,1fr): a long unbroken link never widens the column past the chat. */
export function LogItems({ items, ...entry }: LogItemsProps) {
  return (
    <ol className="grid grid-cols-[minmax(0,1fr)] gap-2.5">
      {items.map((item) => (
        <LogEntry key={itemKey(item)} item={item} {...entry} />
      ))}
    </ol>
  );
}
