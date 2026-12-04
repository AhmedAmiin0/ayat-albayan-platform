import type { GestureResponderEvent } from 'react-native';
import { useHolds, useSmallText, bubbleSide } from '@ab/mobile-kit';
import { holdTop, useBubbleActions } from '@/inbox/messages/hooks/bubble-actions';
import { useBubbleChatActions } from '@/inbox/thread/hooks/chat-actions';
import { useThreadMode } from '@/inbox/thread/hooks/thread-mode';
import type { MessageBubbleProps } from './MessageBubble.types';
import { bubbleBox, bubbleFlags } from './bubble-view';

export function useMessageBubble({
  message: m,
  phone,
  onJump,
  highlight = false,
}: MessageBubbleProps) {
  const touch = useBubbleActions(m);
  const hold = (e?: GestureResponderEvent) => touch.openMenu(holdTop(e));
  const { openReactors, openFailed } = useBubbleChatActions();
  const mode = useThreadMode().kind;
  const manages = useHolds('messages.manage');
  const small = useSmallText();
  const flags = bubbleFlags(m, { admin: mode === 'admin', manages });
  const outer = bubbleSide(flags.ours).outer;
  const part = {
    message: m,
    phone,
    onJump,
    touch,
    small,
    flags,
    onLongPress: touch.has ? hold : undefined,
    onFailed: flags.stuck ? () => openFailed(m) : undefined,
  };
  return {
    part,
    hold,
    has: touch.has,
    swipe: touch.swipe,
    pill: {
      message: m,
      side: outer === 'start' ? ('start' as const) : ('end' as const),
      onPress: () => openReactors(m),
    },
    shell: {
      ours: flags.ours,
      highlight,
      style: bubbleBox(m, mode === 'teacher'),
      testID: `bubble-${m.id}`,
    },
  };
}
