import { MessageBubble } from '@/features/messaging/inbox/messages/components/MessageBubble';
import { HiddenBubble } from '@/features/messaging/inbox/messages/hide/HiddenBubble';
import { CallEntry } from '@/features/messaging/calls';
import { waitsForTemplate } from '@/features/messaging/inbox/messages/components/MessageLog/log-items';
import { Day } from '@/features/messaging/inbox/messages/components/MessageLog/Day';
import type { LogEntryProps } from './LogEntry.types';

/** A day mark, a call, a hidden message or a message bubble. */
export function LogEntry({ item, now, corrected, waitingKeys, canCall }: LogEntryProps) {
  if (item.kind === 'day') return <Day label={item.label} />;
  if (item.kind === 'call') return <CallEntry call={item.call} canCall={canCall} />;
  if (item.message.hidden) return <HiddenBubble message={item.message} />;
  return (
    <MessageBubble
      message={item.message}
      now={now}
      correctedBy={corrected.get(item.message.id)}
      waitingTemplate={waitsForTemplate(item.message, waitingKeys)}
    />
  );
}
