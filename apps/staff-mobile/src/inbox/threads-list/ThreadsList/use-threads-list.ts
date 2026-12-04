import type { ThreadView } from '@ab/shared';
import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { useTreeBase } from '@/core/nav/tree-base';
import { clockAt } from '@/inbox/shared/format';
import type { ChatChoice } from '@/inbox/lists/components/ChatListChips';
import { useThreadMode } from '@/inbox/thread/hooks/thread-mode';
import { choiceQuery } from '@/inbox/threads-list/chat-filter';
import { useThreadRow } from '@/inbox/threads-list/ThreadRow';
import { useSearchSections } from '@/inbox/threads-list/message-hits';
import { useChoiceRows, useThreadList } from '@/inbox/threads-list/use-thread-list';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import { useToday } from '@/core/lib/time/use-today';

/** «Last updated» once a refresh failed over a list already shown. */
const staleLine = (stale: boolean, at: string): string | undefined =>
  stale ? t.mobile.lastUpdated.replace('{time}', at) : undefined;

export const keyOf = (th: ThreadView) => th.phone_e164;

export function useThreadsList() {
  const cycle = useClockCycle();
  const tz = useViewerTz();
  const mode = useThreadMode();
  const base = useTreeBase();
  const [search, setSearch] = useState('');
  const [choice, setChoice] = useState<ChatChoice>('all');
  const list = useThreadList({ search, ...choiceQuery(choice), live: true });
  const { rows, seeking } = useChoiceRows(list, choice === 'waiting');
  const today = useToday();
  const hits = useSearchSections({ q: search, mode, base, now: today, chats: rows.items.length });
  const loaded = list.data !== undefined;
  return {
    base,
    search,
    setSearch,
    choice,
    setChoice,
    list,
    rows,
    hits,
    loaded,
    quiet: list.isPending || seeking || hits.found,
    subtitle: staleLine(list.isError && loaded, clockAt(list.dataUpdatedAt, cycle, tz)),
    admin: mode.kind === 'admin',
    // One clock for the whole list (not a timer per row), new only at midnight.
    renderItem: useThreadRow(mode, base, today),
  };
}
