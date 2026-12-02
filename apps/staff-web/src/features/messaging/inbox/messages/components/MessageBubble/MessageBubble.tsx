import { cn } from '@ab/web-kit';
import { BubbleActions } from '@/features/messaging/inbox/messages/components/BubbleActions';
import { ReactionPill } from '@/features/messaging/inbox/messages/reactions/ReactionPill';
import { BUBBLE_ROW } from '@/features/messaging/inbox/messages/lib/bubble-side';
import { bubbleId } from '@/features/messaging/inbox/messages/lib/jump-to-message';
import { Content, SenderLine } from '@/features/messaging/inbox/messages/components/MessageContent';
import { TemplateButtons } from '@/features/messaging/inbox/messages/template/TemplateButtons';
import { useMessageBubble } from './use-message-bubble';
import type { MessageBubbleProps } from './MessageBubble.types';
import { BubbleFooter } from './BubbleFooter';
import { AdminLines } from './AdminLines';

// Below 900px (the full-screen chat on a sunk ground): ours mint, theirs white, each with its sharp
// tail corner at the top of its screen edge.
const TONE = {
  outbound:
    'bg-sunk max-shell:rounded-tr-sm max-shell:border max-shell:border-lapis/25 max-shell:bg-lapis-wash',
  inbound: 'border border-rule bg-raised max-shell:rounded-tl-sm',
} as const;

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
