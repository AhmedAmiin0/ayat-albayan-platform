import { createStore } from 'zustand/vanilla';
import type { ChannelRef } from '../channels.types';
import type { ThreadLiveState } from './thread-live.types';

/** Which threads' sockets are joined, for a read beside the thread that its events refresh. */
export const threadLive = createStore<ThreadLiveState>()(() => ({ joined: {} }));

const threadOf = ({ audience, studentId }: ChannelRef): string => `${audience}:${studentId}`;

export const joinedIn = (state: ThreadLiveState, ref: ChannelRef): number =>
  state.joined[threadOf(ref)] ?? 0;

/**
 * One socket's reporter: told each status, it counts the socket once while it is joined, and
 * answers whether that changed.
 */
export function joinTracker(ref: ChannelRef): (live: boolean) => boolean {
  let counted = false;
  return (live) => {
    if (live === counted) return false;
    counted = live;
    threadLive.setState((s) => ({
      joined: { ...s.joined, [threadOf(ref)]: joinedIn(s, ref) + (live ? 1 : -1) },
    }));
    return true;
  };
}
