import type { MessageView } from '@ab/shared';
import { useState, type MouseEvent } from 'react';
import { useClock } from '@ab/web-kit';
import { useHasBubbleActions } from '@/features/messaging/inbox/messages/components/BubbleActions';
import { outboundNotes } from '@/features/messaging/inbox/messages/lib/message-notes';
import { stickerOrGif } from '@/features/messaging/inbox/messages/sticker/StickerMedia';
import { useInboxMode } from '@/features/messaging/inbox/shared/mode';
import type { MessageBubbleProps } from './MessageBubble.types';

/** Some of the bubble's text is selected with the mouse. */
function selectedIn(el: HTMLElement): boolean {
  const sel = window.getSelection();
  return Boolean(sel && !sel.isCollapsed && sel.toString().trim() && el.contains(sel.anchorNode));
}

/** A right-click opens the bubble's menu, unless it has none. */
function useBubbleMenu(m: MessageView) {
  const [menu, setMenu] = useState(false);
  const acts = useHasBubbleActions(m);
  const open = (e: MouseEvent<HTMLElement>) => {
    // Text selected in this bubble (partial copy): the browser's own menu copies it.
    if (selectedIn(e.currentTarget)) return;
    e.preventDefault();
    setMenu(true);
  };
  return { menu, setMenu, onContextMenu: acts ? open : undefined };
}

export function useMessageBubble({ message: m, waitingTemplate, now }: MessageBubbleProps) {
  const outbound = m.direction === 'outbound';
  const clock = useClock();
  const mode = useInboxMode();
  return {
    ...useBubbleMenu(m),
    outbound,
    side: m.direction,
    clock,
    notes: outboundNotes(m, { waitingTemplate, now, clock }),
    admin: mode === 'admin',
    // A sticker has no bubble around it, as WhatsApp; its time and ticks stay.
    bare: stickerOrGif(m, mode === 'teacher') === 'sticker',
    // A template's buttons (WhatsApp): attached right under the time, the rest below them.
    rows: Boolean(m.template?.buttons.length),
  };
}
