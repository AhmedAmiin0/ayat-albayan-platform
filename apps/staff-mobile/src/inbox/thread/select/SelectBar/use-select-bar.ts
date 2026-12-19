import { counted } from '@ab/core';
import { useSelection } from '@ab/client-core';
import { canForward } from '@ab/shared';
import { locale, t } from '@ab/mobile-kit';
import { useQueryClient } from '@tanstack/react-query';
import { copyToClipboard } from '@/core/lib/clipboard';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import { useChatActions } from '@/inbox/thread/hooks/chat-actions';
import { type ThreadCache, threadKey, threadMessages } from '@/inbox/thread/hooks/thread-cache';
import { messageSelection } from '@/inbox/thread/select/message-selection';
import { pickedOf, selectionText } from '@/inbox/thread/select/select-copy';

const end = () => messageSelection.getState().clear();

/** Copy or forward the picks, then the selection ends. */
export function useSelectBar() {
  const phone = useSelection(messageSelection, (s) => s.phone);
  const ids = useSelection(messageSelection, (s) => s.ids);
  const actions = useChatActions();
  const client = useQueryClient();
  const clock = { tz: useViewerTz(), cycle: useClockCycle(), locale };
  const picked = () =>
    pickedOf(threadMessages(client.getQueryData<ThreadCache>(threadKey(phone ?? ''))), ids);
  const copy = () => {
    const text = selectionText(picked(), { contact: actions.threadName ?? '', clock });
    end();
    const done = () => actions.say({ text: t.inbox.copy.done });
    const byHand = () => actions.showCopy({ title: t.inbox.copy.label, text });
    (copyToClipboard(text) ? done : byHand)();
  };
  return {
    count: counted(t.inbox.select.count, ids.length),
    cancel: end,
    copy,
    forward: () => {
      actions.forwardMany(picked().filter(canForward));
      end();
    },
  };
}
