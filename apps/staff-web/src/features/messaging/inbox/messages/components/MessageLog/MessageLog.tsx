import { correctionsOf, type CallView, type MessageView, type ThreadLesson } from '@ab/shared';
import type { ReactNode } from 'react';
import { windowEnd } from '@ab/client-core';
import { useRef, useState } from 'react';
import { Button, t, useNow } from '@ab/web-kit';
import { withDays, type LogItem } from '@/features/messaging/inbox/messages/lib/day-groups';
import { JumpToLatest } from '@/features/messaging/inbox/messages/components/JumpToLatest';
import { MessageBubble } from '@/features/messaging/inbox/messages/components/MessageBubble';
import { HiddenBubble } from '@/features/messaging/inbox/messages/hide/HiddenBubble';
import { CallEntry, useCallsEnabled, WithThreadCalls } from '@/features/messaging/calls';
import { useLastOwnSend } from '@/features/messaging/inbox/composer/lib/own-send';
import { isNearBottom } from '@/features/messaging/inbox/messages/lib/stick-to-bottom';
import { logNow } from '@/features/messaging/inbox/messages/lib/log-now';
import { ReplyActionsProvider } from '@/features/messaging/inbox/messages/reply-actions';
import { useAnchorScroll, type LogAnchor }
  from '@/features/messaging/inbox/messages/lib/use-anchor-scroll';
import { NoteBubble, useLogNotes } from '@/features/messaging/inbox/threads/crm';

export interface MessageLogProps {
  /** The chat's number: her own last send in it (own-send) snaps the log down. */
  phone: string;
  /** Oldest → newest. */
  messages: MessageView[];
  hasMore: boolean;
  loadingOlder: boolean;
  onOlder: () => void;
  /** Template keys not approved on Meta yet (their queued rows wait). */
  waitingKeys: ReadonlySet<string>;
  /**
   * From 900px (`shell`) the log fills its column with the reply box pinned under it; a side
   * panel never stacks under it (docs/66 §2). `phone` (< 900px): the full-screen chat, where the
   * log fills the room between the header and the composer.
   */
  fill?: 'shell' | 'phone';
  /** May this user call from this chat: its call entries (docs/28) then call back when tapped. */
  canCall?: boolean;
  /** The family's next open lessons for the reply notes' actions; none means no actions. */
  lessons?: readonly ThreadLesson[];
  /** The window around a search hit (docs/37) is never pinned and always offers the newest. */
  anchor?: LogAnchor | undefined;
}

const BOX = {
  shell: 'min-h-[240px] shell:min-h-0 shell:flex-1 shell:overflow-y-auto shell:overscroll-contain shell:pe-1',
  phone: 'min-h-0 flex-1 overflow-y-auto overscroll-contain bg-sunk px-2.5 py-3',
};

/** Hidden from screen readers: each bubble's <time> reads its full date instead. */
function Day({ label }: { label: string }) {
  return (
    <li className="flex justify-center py-1" aria-hidden="true">
      <span className="rounded-full border border-rule bg-raised px-2.5 py-0.5 text-2xs font-semibold text-ink-3">{label}</span>
    </li>
  );
}

interface EntryContext {
  now: Date;
  canCall: boolean;
  corrected: ReadonlyMap<string, string>;
  waitingKeys: ReadonlySet<string>;
}

/** One log row: a day, a call, an internal note (never selectable), a hidden or a shown bubble. */
function entryOf(item: LogItem, c: EntryContext): ReactNode {
  if (item.kind === 'day') return <Day key={item.key} label={item.label} />;
  if (item.kind === 'call') {
    return <CallEntry key={item.call.id} call={item.call} canCall={c.canCall} />;
  }
  if (item.kind === 'note') return <NoteBubble key={item.note.id} note={item.note} />;
  const m = item.message;
  if (m.hidden) return <HiddenBubble key={m.id} message={m} />;
  const waiting = m.status === 'queued' && !!m.template_key && c.waitingKeys.has(m.template_key);
  const fix = c.corrected.get(m.id);
  return (
    <MessageBubble key={m.id} message={m} now={c.now} correctedBy={fix} waitingTemplate={waiting} />
  );
}

/** Stays pinned to the newest unless scrolled up; her own send always snaps to the bottom. */
export function MessageLog({ lessons, ...props }: MessageLogProps) {
  // The chat's WhatsApp calls (docs/28), at their time among the messages; nothing asked while calls are off.
  const log = useCallsEnabled() ? <WithThreadCalls phone={props.phone}>{(calls) => <LogView {...props} calls={calls} />}</WithThreadCalls> : <LogView {...props} />;
  return lessons ? <ReplyActionsProvider phone={props.phone} lessons={lessons}>{log}</ReplyActionsProvider> : log;
}

function LogView({ phone, messages, hasMore, loadingOlder, onOlder, waitingKeys, fill = 'shell', canCall = false, calls, anchor }: MessageLogProps & { calls?: readonly CallView[] | undefined }) {
  const box = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);
  const newest = messages.at(-1)?.id;
  const mine = useLastOwnSend(phone);
  // Her send recorded before its row arrived, or (a poll first) after: either way the log follows it.
  const own = !!newest && newest === mine;
  // The newest id she had seen when she scrolled up; null while pinned at the bottom.
  const [awayAt, setAwayAt] = useState<string | null>(null);
  const [prev, setPrev] = useState({ newest, own });
  if (newest !== prev.newest || own !== prev.own) {
    setPrev({ newest, own });
    if (own) setAwayAt(null);
  }
  const shows = (id: string) => messages.some((m) => m.id === id);
  useAnchorScroll({ boxRef: box, pinnedRef: pinned, newest, own, anchor, shows });
  const jump = () => {
    const el = box.current;
    if (el) el.scrollTop = el.scrollHeight;
    pinned.current = true;
    setAwayAt(null);
  };
  // A ticking clock never older than the newest row, so a just-after-midnight row reads as today.
  const stamps = [messages.at(-1)?.created_at, ...(calls ?? []).map((c) => c.started_at)];
  const now = logNow(useNow(), stamps);
  const from = hasMore ? (messages[0]?.created_at ?? null) : null;
  const to = anchor ? windowEnd(messages) : null; // a window's later calls belong to later days
  const notes = useLogNotes();
  const items: LogItem[] = withDays(messages, now, { list: calls ?? [], from, to, notes });
  const seen = awayAt === null ? -1 : messages.findIndex((m) => m.id === awayAt);
  const unseen = seen < 0 ? 0 : messages.length - 1 - seen;
  const corrected = correctionsOf(messages);

  return (
    <div
      ref={box}
      className={BOX[fill]}
      onScroll={(e) => {
        const near = isNearBottom(e.currentTarget);
        pinned.current = near;
        if (near && awayAt !== null) setAwayAt(null);
        else if (!near && awayAt === null) setAwayAt(newest ?? '');
      }}
    >
      {hasMore && (
        <div className="mb-3 flex justify-center">
          <Button size="sm" variant="ghost" disabled={loadingOlder} onClick={onOlder}>
            {loadingOlder ? t.common.loading : t.inbox.loadOlder}
          </Button>
        </div>
      )}
      <div role="log" aria-label={t.messages.log}>
        {/* minmax(0,1fr): a long unbroken link never widens the column past the chat (it scrolled sideways). */}
        <ol className="grid grid-cols-[minmax(0,1fr)] gap-2.5">
          {items.map((item) => entryOf(item, { now, canCall, corrected, waitingKeys }))}
        </ol>
      </div>
      {(anchor !== undefined || awayAt !== null) && (
        <JumpToLatest count={anchor ? 0 : unseen} onJump={anchor?.onNewest ?? jump} />
      )}
    </div>
  );
}
