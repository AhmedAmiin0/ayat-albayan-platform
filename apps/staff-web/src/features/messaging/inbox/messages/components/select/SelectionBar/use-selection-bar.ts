import { counted } from '@ab/core';
import { canForward, copyMessages, type ForwardResponse } from '@ab/shared';
import { useState } from 'react';
import { t, useClock, useViewerTz } from '@ab/web-kit';
import { useChatActions } from '@/features/messaging/inbox/shared/chat-actions';
import { useInboxMode } from '@/features/messaging/inbox/shared/mode';
import { forwardSummary } from '@/features/messaging/inbox/messages/forward/forward-summary';
import { copyText } from '@/features/messaging/inbox/messages/lib/save-file';
import { useSelection } from '@/features/messaging/inbox/messages/components/select/select-context';
import { copyOf } from './selection-bar.helpers';

const COPIED = { info: t.inbox.copy.done, error: t.inbox.copy.failed } as const;

/** Copy as one text, forward through today's path, or leave; each ends the mode with a toast. */
export function useSelectionBar() {
  const selection = useSelection();
  const { chat } = useChatActions();
  const mode = useInboxMode();
  const clock = { ...useClock(), tz: useViewerTz() };
  const [forwarding, setForwarding] = useState(false);
  const picked = [...selection.picked.values()];
  const forwardable = picked.filter(canForward);
  const copy = () => {
    const text = copyMessages(
      picked.map((m) => copyOf(m, chat)),
      {
        clock,
        mediaLabel: t.inbox.media.other,
      },
    );
    void copyText(text).then((ok) => {
      const tone = ok ? 'info' : 'error';
      selection.finish({ text: COPIED[tone], tone });
    });
  };
  const forwarded = (res: ForwardResponse, names: ReadonlyMap<string, string | null>) => {
    const all = res.results.every((r) => r.sent);
    const said = forwardSummary(res, names, mode);
    selection.finish(all ? { text: t.crm.inbox.select.forwarded, tone: 'info' } : said);
  };
  return {
    on: selection.on,
    phone: chat.phone,
    count: counted(t.inbox.select.count, picked.length),
    empty: picked.length === 0,
    forwardable,
    forwarding,
    copy,
    openForward: () => setForwarding(true),
    closeForward: () => setForwarding(false),
    forwarded,
    cancel: () => selection.finish(),
  };
}
