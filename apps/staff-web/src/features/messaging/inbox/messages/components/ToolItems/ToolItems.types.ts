import type { MessageView } from '@ab/shared';
import type { IconName } from '@ab/web-kit';
import type { BubbleOffers } from '@/features/messaging/inbox/messages/lib/bubble-offers';
import type { BubbleTools } from '@/features/messaging/inbox/messages/lib/use-bubble-tools';

export interface ToolItemsProps {
  message: MessageView;
  offers: Pick<BubbleOffers, 'copy' | 'forward' | 'download'>;
  tools: Pick<BubbleTools, 'copy' | 'download'>;
  onForward: (m: MessageView) => void;
  /** Wraps a pick so the menu closes before it runs. */
  pick: (run: () => void) => () => void;
  className: string;
}

export interface ToolItem {
  key: string;
  shown: boolean;
  icon: IconName;
  text: string;
  label?: string;
  run: () => void;
}
