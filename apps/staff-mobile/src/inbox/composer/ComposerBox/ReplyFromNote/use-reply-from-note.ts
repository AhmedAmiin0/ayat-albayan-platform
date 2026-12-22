import { useServerNow } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import type { WindowHintProps } from '@/inbox/composer/ComposerBox/ComposerBox.types';
import { useNoteStyle } from '@/inbox/shared/note-style';
import { useChatActions } from '@/inbox/thread/hooks/chat-actions';
import { sendState } from '@/inbox/thread/hooks/chat-window';

/**
 * docs/12 §13.10: only while the window is open; after it the text is held on the chat number.
 * Not for a correction: it leaves from its original's number.
 */
export function useReplyFromNote({ thread }: WindowHintProps) {
  const style = useNoteStyle();
  const { open } = sendState(thread, useServerNow());
  const correcting = useChatActions().editing !== null;
  const text = t.inbox.line.replyFrom.replace('{line}', t.enums.waLine.notifications);
  const shown = open && !correcting && thread?.reply_line === 'notifications';
  return { shown, text, style };
}
