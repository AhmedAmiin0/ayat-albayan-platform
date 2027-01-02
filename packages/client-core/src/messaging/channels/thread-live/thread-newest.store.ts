import { createStore } from 'zustand/vanilla';
import type { ChannelRef } from '../channels.types';
import { threadOf } from './thread-live.store';
import type { ThreadNewestState } from './thread-live.types';

const threadNewest = createStore<ThreadNewestState>()(() => ({ asked: {} }));

const askedIn = (state: ThreadNewestState, ref: ChannelRef): number =>
  state.asked[threadOf(ref)] ?? 0;

/**
 * A notice of this thread was opened. A thread already on the screen is not opened a second time,
 * so its list is asked to go to the newest message; one that opens now starts there by itself.
 */
export const showNewest = (ref: ChannelRef): void =>
  threadNewest.setState((s) => ({ asked: { ...s.asked, [threadOf(ref)]: askedIn(s, ref) + 1 } }));

/** Runs `go` at each ask for this thread from now on, until the returned stop. */
export const onShowNewest = (ref: ChannelRef, go: () => void): (() => void) =>
  threadNewest.subscribe((now, was) => {
    if (askedIn(now, ref) !== askedIn(was, ref)) go();
  });
