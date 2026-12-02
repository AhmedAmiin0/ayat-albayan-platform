import type { MessageView } from '@ab/shared';
import type { LogItem } from '@/features/messaging/inbox/messages/lib/day-groups';
import { MessageBubble } from '@/features/messaging/inbox/messages/components/MessageBubble';
import { HiddenBubble } from '@/features/messaging/inbox/messages/hide/HiddenBubble';
import { CallEntry } from '@/features/messaging/calls';
import type { LogItemsProps } from './MessageLog.types';

/** Hidden from screen readers: each bubble's <time> reads its full date instead. */
function Day({ label }: { label: string }) {
  return (
    <li className="flex justify-center py-1" aria-hidden="true">
      <span className="rounded-full border border-rule bg-raised px-2.5 py-0.5 text-2xs font-semibold text-ink-3">
        {label}
      </span>
    </li>
  );
}

const waitsForTemplate = (m: MessageView, waitingKeys: ReadonlySet<string>): boolean =>
  m.status === 'queued' && !!m.template_key && waitingKeys.has(m.template_key);

/** minmax(0,1fr): a long unbroken link never widens the column past the chat. */
export function LogItems({ items, now, corrected, waitingKeys, canCall }: LogItemsProps) {
  const bubble = (m: MessageView) =>
    m.hidden ? (
      <HiddenBubble key={m.id} message={m} />
    ) : (
      <MessageBubble
        key={m.id}
        message={m}
        now={now}
        correctedBy={corrected.get(m.id)}
        waitingTemplate={waitsForTemplate(m, waitingKeys)}
      />
    );
  const mark = (item: Exclude<LogItem, { kind: 'message' }>) =>
    item.kind === 'day' ? (
      <Day key={item.key} label={item.label} />
    ) : (
      <CallEntry key={item.call.id} call={item.call} canCall={canCall} />
    );
  return (
    <ol className="grid grid-cols-[minmax(0,1fr)] gap-2.5">
      {items.map((item) => (item.kind === 'message' ? bubble(item.message) : mark(item)))}
    </ol>
  );
}
