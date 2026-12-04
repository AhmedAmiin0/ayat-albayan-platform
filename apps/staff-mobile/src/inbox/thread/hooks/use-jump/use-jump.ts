import { type RefObject, useRef } from 'react';
import type { FlatList } from 'react-native';
import { t } from '@ab/mobile-kit';
import { useChatActions } from '@/inbox/thread/hooks/chat-actions';
import { seekOlder } from './jump-seek';
import { useIndexRetry } from './use-index-retry';
import type { OlderPages } from './use-jump.types';
import { useLit } from './use-lit';
import { usePendingJump } from './use-pending-jump';

/**
 * A tap on a quote: the inverted list scrolls to the original (centred) and lights it up a moment.
 * Older than the loaded pages: older pages load (as the top of the list does) until it is there,
 * then the list goes to it once it renders; not found: the chat says so; a page that fails stops
 * the search with the load error.
 */
export function useJump<T extends { id: string }>(
  list: RefObject<FlatList<T> | null>,
  rows: readonly T[],
  older: OlderPages,
) {
  const { say } = useChatActions();
  const { lit, light } = useLit();
  const retry = useIndexRetry(list);
  // Each jump (and a cancel) starts a new generation: an older seek still paging stops quietly.
  const generation = useRef(0);
  const missing = (text: string = t.inbox.reply.notFound) => say({ text });
  const go = (index: number, id: string) => {
    retry.reset();
    list.current?.scrollToIndex({ index, animated: true, viewPosition: 0.5 });
    light(id);
  };
  const pending = usePendingJump(rows, go);

  /** Stops a seek still paging (the chat search closed): it never scrolls away afterwards. */
  const cancel = () => {
    generation.current += 1;
    pending.clear();
  };

  /** `notFound`: what the chat says when it is not there (a quote's original by default). */
  const jump = (id: string, notFound?: string) => {
    cancel();
    const gen = generation.current;
    const index = rows.findIndex((r) => r.id === id);
    if (index >= 0) {
      go(index, id);
      return;
    }
    if (!older.hasNextPage) {
      missing(notFound);
      return;
    }
    void seekOlder({
      fetchNextPage: older.fetchNextPage,
      id,
      isStale: () => generation.current !== gen,
      found: () => pending.wait(id),
      failed: () => say({ text: t.common.error }),
      missing: () => missing(notFound),
    }).catch(() => missing(notFound));
  };

  return { lit, jump, cancel, onScrollToIndexFailed: retry.onScrollToIndexFailed };
}
