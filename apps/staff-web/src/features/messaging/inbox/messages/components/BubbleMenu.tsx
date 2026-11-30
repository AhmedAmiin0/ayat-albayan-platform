import type { MessageView } from '@ab/shared';
import { cn } from '@ab/web-kit';
import { useChatActions } from '@/features/messaging/inbox/shared/chat-actions';
import type { BubbleOffers } from '@/features/messaging/inbox/messages/lib/bubble-offers';
import type { BubbleTools } from '@/features/messaging/inbox/messages/lib/use-bubble-tools';
import { ReactionRow } from '@/features/messaging/inbox/messages/reactions/ReactionRow';
import { HideItems } from '@/features/messaging/inbox/messages/hide/HideItems';
import { WhatsAppSendItem } from '@/features/messaging/inbox/messages/whatsapp-send';
import { focusFirstButtonOnMount } from '@/lib/dom/mount-refs';
import { ReplyItem } from './ReplyItem';
import { ToolItems } from './ToolItems';

export interface BubbleMenuProps {
  message: MessageView;
  /** Opens toward the chat's middle: leftward for ours (on the right), rightward for theirs. */
  outbound: boolean;
  /** Closes the menu and puts focus back on its trigger (before the pick runs). */
  onClose: () => void;
  offers: BubbleOffers;
  tools: Pick<BubbleTools, 'copy' | 'download'>;
  onHide?: () => void;
}

const item =
  'flex min-h-11 w-full items-center gap-2 rounded-sm px-3 text-start text-sm text-ink hover:bg-sunk aria-disabled:cursor-not-allowed aria-disabled:opacity-45 sm:min-h-9';

/** Plain buttons like MoreMenu, no ARIA menu roles; the first takes focus and Esc closes. */
export function BubbleMenu(props: BubbleMenuProps) {
  const { message: m, outbound, onClose, offers, tools, onHide } = props;
  const actions = useChatActions();
  const blocked = actions.replyBlocked;
  const pick = (run: () => void) => () => {
    onClose();
    run();
  };
  return (
    <div
      ref={focusFirstButtonOnMount}
      className={cn(
        'absolute top-full z-30 mt-1 grid w-max min-w-44 gap-0.5 rounded-md border border-rule bg-card p-1.5 shadow-pop',
        outbound ? 'right-0' : 'left-0',
      )}
    >
      {offers.react && (
        <ReactionRow message={m} onReact={(e) => pick(() => actions.react(m, e))()} />
      )}
      {offers.reply && (
        <ReplyItem blocked={blocked} onReply={pick(() => actions.reply(m))} className={item} />
      )}
      <ToolItems
        message={m}
        offers={offers}
        tools={tools}
        onForward={actions.forward}
        pick={pick}
        className={item}
      />
      {offers.whatsapp && <WhatsAppSendItem message={m} pick={pick} className={item} />}
      <HideItems
        offers={offers}
        onPick={pick(() => onHide?.())}
        onEdit={blocked ? undefined : pick(() => actions.edit(m))}
        blocked={blocked}
      />
    </div>
  );
}
