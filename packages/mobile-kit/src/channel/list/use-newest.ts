import {
  type ChannelRef,
  type ChannelRow,
  isPending,
  onShowNewest,
  unreadBand,
} from '@ab/client-core';
import type { ChannelMessageView } from '@ab/shared';
import { type RefObject, useEffect, useState } from 'react';
import type { FlatList, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

/** Less than the height of any row: past it the newest message may be off the screen. */
const AT_NEWEST = 24;

type ListRef = RefObject<FlatList<ChannelRow> | null>;

interface NewestInput {
  refs: ChannelRef;
  listRef: ListRef;
  /** Oldest first. */
  messages: readonly ChannelMessageView[];
}

const scrollToNewest = (listRef: ListRef): void =>
  listRef.current?.scrollToOffset({ offset: 0, animated: true });

/**
 * The newest message that was on the reader's screen (`seen`, the API's time of it: a pending
 * row's is the phone's clock), whether someone wrote after it, and the way to the newest: the
 * button's press, or a tapped notice of this chat.
 */
export function useNewest({ refs, listRef, messages }: NewestInput) {
  const sent = messages.filter((m) => !isPending(m));
  const newest = sent.at(-1)?.created_at;
  // The list opens on the newest message and tells of no scroll until it is moved.
  const [atNewest, setAtNewest] = useState(true);
  const [seen, setSeen] = useState(newest);
  if (atNewest && seen !== newest) setSeen(newest);
  const { audience, studentId } = refs;
  useEffect(
    () => onShowNewest({ audience, studentId }, () => scrollToNewest(listRef)),
    [audience, studentId, listRef],
  );
  return {
    seen,
    arrived: unreadBand(sent, seen ?? null) !== null,
    go: () => scrollToNewest(listRef),
    onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) =>
      setAtNewest(e.nativeEvent.contentOffset.y <= AT_NEWEST),
  };
}
