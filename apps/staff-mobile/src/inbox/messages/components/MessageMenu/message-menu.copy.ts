import type { MessageView } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import { copyToClipboard } from '@/core/lib/clipboard';
import type { CopyRequest } from '@/inbox/messages/copy-download/chat-tools';
import type { ChatActions } from '@/inbox/thread/hooks/chat-actions';

export const copyRequestOf = (m: MessageView): CopyRequest => ({
  title: t.inbox.copy.label,
  text: m.body ?? '',
});

/**
 * One tap copies and says so; a clipboard that fails falls back to the selectable sheet, where
 * the OS selection copies (`later` runs it once the menu has closed).
 */
export function copyNow(
  m: MessageView,
  actions: Pick<ChatActions, 'say' | 'showCopy'>,
  later: (run: () => void) => void,
): void {
  const req = copyRequestOf(m);
  const done = () => actions.say({ text: t.inbox.copy.done });
  const byHand = () => later(() => actions.showCopy(req));
  (copyToClipboard(req.text) ? done : byHand)();
}
