import { correctionsOf, type MessageView } from '@ab/shared';
import { useRef, useState, type UIEvent } from 'react';
import { useNow } from '@ab/web-kit';
import { useLastOwnSend } from '@/features/messaging/inbox/composer/lib/own-send';
import { isNearBottom } from '@/features/messaging/inbox/messages/lib/stick-to-bottom';
import { logNow } from '@/features/messaging/inbox/messages/lib/log-now';
import { useAnchorScroll } from '@/features/messaging/inbox/messages/lib/use-anchor-scroll';
import { logItems, logStamps, unseenCount } from './log-items';
import type { LogViewProps } from './MessageLog.types';

/** Her own send snaps the log down: recorded before its row arrived or (a poll first) after. */
function useAwayAt(phone: string, messages: readonly MessageView[]) {
  const newest = messages.at(-1)?.id;
  const mine = useLastOwnSend(phone);
  const own = !!newest && newest === mine;
  // The newest id she had seen when she scrolled up; null while pinned at the bottom.
  const [awayAt, setAwayAt] = useState<string | null>(null);
  const [prev, setPrev] = useState({ newest, own });
  if (newest !== prev.newest || own !== prev.own) {
    setPrev({ newest, own });
    if (own) setAwayAt(null);
  }
  return { newest, own, awayAt, setAwayAt };
}

export function useLogView(p: LogViewProps) {
  const box = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);
  const { newest, own, awayAt, setAwayAt } = useAwayAt(p.phone, p.messages);
  const shows = (id: string) => p.messages.some((m) => m.id === id);
  useAnchorScroll({ boxRef: box, pinnedRef: pinned, newest, own, anchor: p.anchor, shows });
  const jump = () => {
    const el = box.current;
    if (el) el.scrollTop = el.scrollHeight;
    pinned.current = true;
    setAwayAt(null);
  };
  const onScroll = (e: UIEvent<HTMLDivElement>) => {
    const near = isNearBottom(e.currentTarget);
    pinned.current = near;
    if (near && awayAt !== null) setAwayAt(null);
    else if (!near && awayAt === null) setAwayAt(newest ?? '');
  };
  // A ticking clock never older than the newest row, so a just-after-midnight row reads as today.
  const now = logNow(useNow(), logStamps(p.messages, p.calls));
  return {
    box,
    now,
    jump,
    onScroll,
    awayAt,
    items: logItems({ ...p, now }),
    unseen: unseenCount(p.messages, awayAt),
    corrected: correctionsOf(p.messages),
  };
}
