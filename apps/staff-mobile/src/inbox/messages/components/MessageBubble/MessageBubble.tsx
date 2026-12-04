import { BubbleShell, SwipeReply } from '@ab/mobile-kit';
import { ReactionPill } from '@/inbox/messages/reactions/ReactionPill';
import { BubbleBody } from './BubbleBody';
import type { MessageBubbleProps } from './MessageBubble.types';
import { useMessageBubble } from './use-message-bubble';

export function MessageBubble(props: MessageBubbleProps) {
  const b = useMessageBubble(props);
  if (!b.has)
    return (
      <>
        <BubbleShell {...b.shell}>
          <BubbleBody {...b.part} />
        </BubbleShell>
        <ReactionPill {...b.pill} />
      </>
    );
  return (
    <SwipeReply onReply={b.swipe}>
      <BubbleShell {...b.shell} onLongPress={b.hold}>
        <BubbleBody {...b.part} />
      </BubbleShell>
      <ReactionPill {...b.pill} />
    </SwipeReply>
  );
}
