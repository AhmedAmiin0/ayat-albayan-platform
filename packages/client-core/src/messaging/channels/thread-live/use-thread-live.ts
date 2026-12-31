import { useStore } from 'zustand';
import type { ChannelRef } from '../channels.types';
import { joinedIn, threadLive } from './thread-live.store';

/** The thread's socket is joined, so its cards' events arrive. */
export const useThreadLive = (ref: ChannelRef): boolean =>
  useStore(threadLive, (state) => joinedIn(state, ref) > 0);
