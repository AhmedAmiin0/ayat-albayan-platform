import { type RefObject, useEffect, useEffectEvent, useReducer, useRef, useState } from 'react';
import type { FlatList } from 'react-native';
import { t } from '@ab/mobile-kit';
import { useChatActions } from './chat-actions';
import { threadMessages } from './thread-cache';
import type { useThread } from './use-thread';

/** How long the original stays lit after a jump to it (ms). */
export const LIT_MS = 1600;
/** How many older pages a jump loads looking for the original before it gives up. */
export const JUMP_PAGES = 10;

interface IndexFailed {
  index: number;
  averageItemLength: number;
}

/** No jump under way: an id and an index no row has. */
const NOWHERE = { id: '', index: -1 };

/** The thread query's older pages: whether there are more, and how to load the next one. */
type OlderPages = Pick<ReturnType<typeof useThread>, 'hasNextPage' | 'fetchNextPage'>;

/**
 * A tap on a quote: the inverted list scrolls to the original (centred) and lights it up a moment.
 * A row not laid out yet: jump near it by the average row height, then once more exactly. Older
 * than the loaded pages: older pages load (as the top of the list does) until it is there, then the
 * list goes to it once it renders; no more pages, or JUMP_PAGES without it: the chat says so; a
 * page that fails stops the search with the load error. While the row is lit the list follows it: a
 * note or a call that joins the rows meanwhile moves it to another index.
 */
export function useJump<T extends { id: string }>(
  list: RefObject<FlatList<T> | null>,
  rows: readonly T[],
  older: OlderPages,
) {
  const { say } = useChatActions();
  const [lit, setLit] = useState<string | null>(null);
  // The original found on an older page: gone to once that page renders (a render is forced).
  const pending = useRef<string | null>(null);
  const [, rerender] = useReducer((n: number) => n + 1, 0);
  // Where the last jump went; it counts only while that row is lit.
  const aimed = useRef(NOWHERE);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const retried = useRef(false);
  // Each jump (and a cancel) starts a new generation: an older seek still paging stops quietly.
  const generation = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const missing = (text: string = t.inbox.reply.notFound) => say({ text });

  const go = (index: number, id: string) => {
    retried.current = false;
    aimed.current = { id, index };
    list.current?.scrollToIndex({ index, animated: true, viewPosition: 0.5 });
    setLit(id);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setLit(null), LIT_MS);
  };
  const reach = useEffectEvent(() => {
    const still = lit === aimed.current.id ? lit : '';
    const id = pending.current ?? still;
    const index = rows.findIndex((r) => r.id === id);
    if (index < 0 || index === aimed.current.index) return;
    pending.current = null;
    go(index, id);
  });
  useEffect(() => reach(), [rows]);

  const seek = async (id: string, notFound: string, gen: number) => {
    for (let n = 0; n < JUMP_PAGES; n += 1) {
      // Shares a page already loading (the top of the list) instead of cancelling it.
      const page = await older.fetchNextPage({ cancelRefetch: false });
      if (generation.current !== gen) return undefined;
      // A page that failed (fetchNextPage does not throw): stop, it is not «not found».
      if (page.isFetchNextPageError) return say({ text: t.common.error });
      if (threadMessages(page.data).some((m) => m.id === id)) {
        pending.current = id;
        return rerender();
      }
      if (!page.hasNextPage) break;
    }
    missing(notFound);
  };

  /** `notFound`: what the chat says when it is not there (a quote's original by default). */
  const jump = (id: string, notFound?: string) => {
    generation.current += 1;
    pending.current = null;
    aimed.current = NOWHERE;
    const gen = generation.current;
    const index = rows.findIndex((r) => r.id === id);
    if (index >= 0) return go(index, id);
    if (!older.hasNextPage) return missing(notFound);
    void seek(id, notFound ?? t.inbox.reply.notFound, gen).catch(() => missing(notFound));
  };

  const onScrollToIndexFailed = ({ index, averageItemLength }: IndexFailed) => {
    list.current?.scrollToOffset({ offset: averageItemLength * index, animated: false });
    if (retried.current) return;
    retried.current = true;
    setTimeout(() => {
      const now = aimed.current === NOWHERE ? index : aimed.current.index;
      list.current?.scrollToIndex({ index: now, animated: true, viewPosition: 0.5 });
    }, 120);
  };

  /** Stops a seek still paging (the chat search closed): it never scrolls away afterwards. */
  const cancel = () => {
    generation.current += 1;
    pending.current = null;
    aimed.current = NOWHERE;
  };

  return { lit, jump, cancel, onScrollToIndexFailed };
}
