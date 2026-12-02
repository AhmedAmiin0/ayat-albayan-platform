import type { MessageView } from '@ab/shared';
import { cn, type Clock } from '@ab/web-kit';
import { BubbleActions } from '@/features/messaging/inbox/messages/components/BubbleActions';
import { DeliveryTicks } from '@/features/messaging/inbox/messages/components/DeliveryTicks';
import { ReactionPill } from '@/features/messaging/inbox/messages/reactions/ReactionPill';
import { clockText, fullTime } from '@/features/messaging/inbox/format';
import { BUBBLE_ROW } from '@/features/messaging/inbox/messages/lib/bubble-side';
import { bubbleId } from '@/features/messaging/inbox/messages/lib/jump-to-message';
import { LineBadge } from '@/features/messaging/inbox/shared/LineBadge';
import { MessageActions } from '@/features/messaging/inbox/messages/components/MessageActions';
import { Content, SenderLine } from '@/features/messaging/inbox/messages/components/MessageContent';
import {
  canRetry,
  canSendByHand,
  deliveryTitle,
  isHandedOff,
} from '@/features/messaging/inbox/messages/lib/message-notes';
import { TemplateButtons } from '@/features/messaging/inbox/messages/template/TemplateButtons';
import {
  hasWhatsAppLine,
  WhatsAppSendLine,
} from '@/features/messaging/inbox/messages/whatsapp-send';
import { CorrectedMark } from '@/features/messaging/inbox/messages/hide/CorrectedMark';
import { useMessageBubble } from './use-message-bubble';
import type { MessageBubbleProps } from './MessageBubble.types';

// Below 900px (the full-screen chat on a sunk ground): ours mint, theirs white, each with its sharp
// tail corner at the top of its screen edge.
const TONE = {
  outbound:
    'bg-sunk max-shell:rounded-tr-sm max-shell:border max-shell:border-lapis/25 max-shell:bg-lapis-wash',
  inbound: 'border border-rule bg-raised max-shell:rounded-tl-sm',
} as const;

interface FooterProps {
  m: MessageView;
  correctedBy: string | undefined;
  clock: Clock;
}

function BubbleFooter({ m, correctedBy, clock }: FooterProps) {
  return (
    <footer className="mt-1.5 flex flex-wrap items-center justify-end gap-2 text-2xs text-ink-3">
      <LineBadge line={m.line} />
      {correctedBy && <CorrectedMark correction={correctedBy} />}
      <time dateTime={m.created_at} title={fullTime(m.created_at, clock)} className="tabular-nums">
        {/* The day separators are hidden from screen readers: they hear the full date here. */}
        <span aria-hidden="true">{clockText(m.created_at, clock)}</span>
        <span className="sr-only">{fullTime(m.created_at, clock)}</span>
      </time>
      {m.direction === 'outbound' && (
        <DeliveryTicks status={m.status} errorCode={m.error_code} times={deliveryTitle(m, clock)} />
      )}
    </footer>
  );
}

const hasActions = (m: MessageView): boolean => canRetry(m) || canSendByHand(m) || isHandedOff(m);

/** The admin's send actions and WhatsApp line; every viewer sees the reactions. */
function AdminLines({ m, now }: { m: MessageView; now: Date }) {
  return (
    <>
      {hasActions(m) && <MessageActions message={m} />}
      {hasWhatsAppLine(m) && <WhatsAppSendLine message={m} now={now} />}
    </>
  );
}

type BubbleState = ReturnType<typeof useMessageBubble>;

function bubbleClass(b: BubbleState, failed: boolean): string {
  return cn(
    'min-w-0 max-w-[min(85%,560px)] rounded-lg px-3.5 py-2.5 text-sm',
    // WhatsApp's buttons span the bubble: a template with buttons is never a sliver.
    b.rows && 'min-w-[min(85%,260px)] overflow-hidden pb-0',
    TONE[b.side],
    b.bare && 'border-0 bg-transparent px-0 max-shell:border-0 max-shell:bg-transparent',
    failed && 'shadow-[inset_0_0_0_1px_var(--color-act)]',
  );
}

/** Ours on the right and theirs on the left in both languages, as WhatsApp (R-MSG-05). */
export function MessageBubble(props: MessageBubbleProps) {
  const { message: m, now, correctedBy } = props;
  const b = useMessageBubble(props);
  const actions = <BubbleActions message={m} menu={b.menu} onMenu={b.setMenu} />;
  return (
    <li
      id={bubbleId(m.id)}
      data-message-id={m.id}
      tabIndex={-1}
      className={cn(
        'group flex items-start gap-1 rounded-lg transition-colors duration-500 data-[flash]:bg-lapis-wash motion-reduce:transition-none',
        BUBBLE_ROW[b.side],
      )}
    >
      {b.outbound && actions}
      <article onContextMenu={b.onContextMenu} className={bubbleClass(b, m.status === 'failed')}>
        <div className={cn(correctedBy && 'opacity-60')}>
          <Content message={m} />
          <SenderLine message={m} />
        </div>
        <BubbleFooter m={m} correctedBy={correctedBy} clock={b.clock} />
        {m.template && <TemplateButtons buttons={m.template.buttons} />}
        <div className={cn(b.rows && 'pb-2.5 empty:hidden')}>
          {b.notes.map((note) => (
            <p key={note} className="mt-1 text-2xs text-ink-2">
              {note}
            </p>
          ))}
          {b.admin && <AdminLines m={m} now={now} />}
          <ReactionPill message={m} outbound={b.outbound} />
        </div>
      </article>
      {!b.outbound && actions}
    </li>
  );
}
