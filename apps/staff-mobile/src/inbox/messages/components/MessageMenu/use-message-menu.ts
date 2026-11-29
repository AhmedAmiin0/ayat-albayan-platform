import { bubbleSide, useHideRights, useMeActor } from '@ab/mobile-kit';
import { useChatActions } from '@/inbox/thread/hooks/chat-actions';
import { quoteOf, quoteText } from '@/inbox/messages/hooks/quote-text';
import { bubbleOffers } from '@/inbox/messages/hooks/bubble-offers';
import { useThreadMode } from '@/inbox/thread/hooks/thread-mode';
import { menuHandlers } from './message-menu.helpers';
import type { HeldMenu, MessageMenuProps } from './MessageMenu.types';

/** What the held message offers, by the same rules as the bubble (bubbleOffers). */
export function useMessageMenu(props: MessageMenuProps): { held: HeldMenu | null } {
  const actions = useChatActions();
  const teacher = useThreadMode().kind === 'teacher';
  const rights = useHideRights();
  const me = useMeActor();
  const m = props.message;
  if (m === null) return { held: null };
  const { enabled, canSend } = actions;
  const offers = bubbleOffers(m, { enabled, teacher, react: actions.reactable(m), ...rights, me });
  const ours = m.direction === 'outbound';
  return {
    held: {
      m,
      offers,
      ours,
      side: bubbleSide(ours).outer,
      quote: quoteText(quoteOf(m)),
      canSend,
      replyClosed: offers.reply && !canSend,
      on: menuHandlers({ m, actions, props }),
    },
  };
}
