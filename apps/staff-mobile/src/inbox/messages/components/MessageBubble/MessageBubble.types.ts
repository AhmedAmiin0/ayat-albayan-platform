import type { MessageView } from '@ab/shared';
import type { useSmallText } from '@ab/mobile-kit';
import type { GestureResponderEvent } from 'react-native';
import type { useBubbleActions } from '@/inbox/messages/hooks/bubble-actions';
import type { bubbleFlags } from './bubble-view';

export interface MessageBubbleProps {
  message: MessageView;
  phone: string;
  /** A tap on its quote: MessageList scrolls to the original. */
  onJump?: (id: string) => void;
  /** Just jumped to: a mint edge for a moment. */
  highlight?: boolean;
}

export interface BubbleViewer {
  admin: boolean;
  /** The sales tree has no thread mode: the actions' endpoints need messages.manage. */
  manages: boolean;
}

/** What the bubble's parts read, worked out once by useMessageBubble. */
export interface BubblePartProps {
  message: MessageView;
  phone: string;
  onJump?: ((id: string) => void) | undefined;
  touch: ReturnType<typeof useBubbleActions>;
  small: ReturnType<typeof useSmallText>;
  flags: ReturnType<typeof bubbleFlags>;
  onLongPress: ((e?: GestureResponderEvent) => void) | undefined;
  onFailed: (() => void) | undefined;
}

export interface MediaLineProps {
  label: string;
  url: string | null;
  file: boolean;
}
